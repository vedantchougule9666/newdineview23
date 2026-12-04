import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from 'react';
import { MENU_DATA, MenuCategory, MenuItem } from '../data/menu';
import { db, executeFirestoreWrite } from '../lib/firebase';
import { 
  collection, 
  doc, 
  query, 
  orderBy, 
  onSnapshot, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  getDoc 
} from 'firebase/firestore';

const BROADCAST_CHANNEL_NAME = 'dineview-menu';
const CUSTOM_EVENT_NAME = 'menu-updated';

const DEFAULT_POSITIONS: Record<string, number> = {
  'starters': 1,
  'main-courses': 2,
  'sides': 3,
  'bakery': 4,
  'desserts': 5,
  'drinks': 6,
  'beverages': 6,
};

function getCategoryPosition(categoryId: string, index: number = 0): number {
  return DEFAULT_POSITIONS[categoryId] ?? (index + 1);
}

/**
 * Ensures any newly added default categories or items in MENU_DATA (along with their
 * 3D/AR model URLs and local image assets) are merged into existing Firestore data.
 */
function mergeWithDefaultMenuData(loadedCategories: MenuCategory[]): {
  categories: MenuCategory[];
  needsSync: boolean;
} {
  if (!Array.isArray(loadedCategories) || loadedCategories.length === 0) {
    return { categories: getDevFallbackCategories(), needsSync: true };
  }

  let needsSync = false;
  const resultMap = new Map<string, MenuCategory>();

  for (const cat of loadedCategories) {
    resultMap.set(cat.id, {
      ...cat,
      items: Array.isArray(cat.items) ? [...cat.items] : [],
    });
  }

  for (const defaultCat of MENU_DATA) {
    const existingCat = resultMap.get(defaultCat.id);
    if (!existingCat) {
      needsSync = true;
      resultMap.set(defaultCat.id, {
        ...defaultCat,
        items: defaultCat.items.map((item) => ({
          ...item,
          available: item.available ?? true,
        })),
      });
    } else {
      const existingItems = [...existingCat.items];
      for (const defaultItem of defaultCat.items) {
        const idx = existingItems.findIndex((i) => i.id === defaultItem.id);
        if (idx === -1) {
          needsSync = true;
          existingItems.push({
            ...defaultItem,
            available: defaultItem.available ?? true,
          });
        } else {
          const current = existingItems[idx];
          const updated: MenuItem = { ...current };
          let itemChanged = false;

          if (defaultItem.modelUrl && current.modelUrl !== defaultItem.modelUrl) {
            updated.modelUrl = defaultItem.modelUrl;
            itemChanged = true;
          } else if (!defaultItem.modelUrl && current.modelUrl) {
            delete updated.modelUrl;
            itemChanged = true;
          }
          if (defaultItem.modelUrlAr && current.modelUrlAr !== defaultItem.modelUrlAr) {
            updated.modelUrlAr = defaultItem.modelUrlAr;
            itemChanged = true;
          } else if (!defaultItem.modelUrlAr && current.modelUrlAr) {
            delete updated.modelUrlAr;
            itemChanged = true;
          }
          if (defaultItem.iosSrc && current.iosSrc !== defaultItem.iosSrc) {
            updated.iosSrc = defaultItem.iosSrc;
            itemChanged = true;
          } else if (!defaultItem.iosSrc && current.iosSrc) {
            delete updated.iosSrc;
            itemChanged = true;
          }
          if (defaultItem.image.startsWith('/models/img/') && current.image !== defaultItem.image) {
            updated.image = defaultItem.image;
            itemChanged = true;
          }

          if (itemChanged) {
            needsSync = true;
            existingItems[idx] = updated;
          }
        }
      }
      resultMap.set(defaultCat.id, {
        ...existingCat,
        items: existingItems,
      });
    }
  }

  const orderedCategories = Array.from(resultMap.values()).sort(
    (a, b) => getCategoryPosition(a.id, 99) - getCategoryPosition(b.id, 99)
  );

  return { categories: orderedCategories, needsSync };
}

export interface MenuContextType {
  categories: MenuCategory[];
  addMenuItem: (categoryId: string, item: MenuItem) => Promise<void>;
  updateMenuItem: (categoryId: string, itemId: string, item: Partial<MenuItem>) => Promise<void>;
  deleteMenuItem: (categoryId: string, itemId: string) => Promise<void>;
  toggleItemAvailability: (categoryId: string, itemId: string) => Promise<void>;
  
  addCategory: (category: MenuCategory) => Promise<void>;
  updateCategory: (categoryId: string, name: string) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  
  refreshMenu: () => Promise<void>;
  invalidateCache: () => void;
  broadcastUpdate: (updatedCategories: MenuCategory[]) => void;
}

const MenuContext = createContext<MenuContextType | undefined>(undefined);

// Dev / offline fallback categories (never stored in localStorage)
const getDevFallbackCategories = (): MenuCategory[] => {
  return MENU_DATA.map((cat, idx) => ({
    ...cat,
    position: getCategoryPosition(cat.id, idx),
    items: cat.items.map(item => ({ ...item, available: item.available ?? true }))
  }));
};

export function MenuProvider({ children }: { children: ReactNode }) {
  // Source of truth: live Firestore /menu/categories via onSnapshot;
  // Initialize with fallback in memory to avoid empty menu cards on slow network/offline
  const [categories, setCategories] = useState<MenuCategory[]>(() => {
    return getDevFallbackCategories();
  });

  const categoriesRef = useRef<MenuCategory[]>(categories);
  categoriesRef.current = categories;
  const isSyncingDefaultsRef = useRef(false);

  // Broadcast update helper for instant multi-tab / cross-window sync
  const broadcastUpdate = useCallback((updatedCategories: MenuCategory[]) => {
    // 1. BroadcastChannel 'dineview-menu'
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        bc.postMessage({ 
          type: 'menu-updated', 
          categories: updatedCategories, 
          timestamp: Date.now() 
        });
        bc.close();
      }
    } catch (e) {
      console.warn('[MenuContext] BroadcastChannel post error:', e);
    }

    // 2. CustomEvent 'menu-updated'
    try {
      window.dispatchEvent(
        new CustomEvent(CUSTOM_EVENT_NAME, { detail: updatedCategories })
      );
    } catch {}
  }, []);

  // Update in-memory state and dispatch real-time events without touching localStorage.dineview_menu
  const applyCategoriesUpdate = useCallback((newCategories: MenuCategory[], shouldBroadcast: boolean = true) => {
    setCategories(newCategories);
    if (shouldBroadcast) {
      broadcastUpdate(newCategories);
    }
  }, [broadcastUpdate]);

  // Invalidate cache
  const invalidateCache = useCallback(() => {
    try {
      sessionStorage.removeItem('dineview_menu_cache_tag');
    } catch {}
  }, []);

  // Re-fetch latest menu from Firestore /menu/categories (read-only; merges defaults in memory without writing to Firestore)
  const refreshMenu = useCallback(async () => {
    invalidateCache();

    // 1. Try reading direct /menu/categories doc first
    try {
      const catDoc = await getDoc(doc(db, 'menu', 'categories'));
      if (catDoc.exists()) {
        const d = catDoc.data();
        if (d?.categories && Array.isArray(d.categories) && d.categories.length > 0) {
          const { categories: merged } = mergeWithDefaultMenuData(d.categories);
          applyCategoriesUpdate(merged, true);
          return;
        }
      }
    } catch (err) {
      console.warn('[MenuContext] refreshMenu doc error:', err);
    }

    // 2. Fallback: query /menu ordered by position
    try {
      const menuQuery = query(collection(db, 'menu'), orderBy('position'));
      const snapshot = await getDocs(menuQuery);
      
      const fetchedCats: MenuCategory[] = [];
      snapshot.forEach((docSnap) => {
        if (docSnap.id === 'categories') {
          const d = docSnap.data();
          if (d?.categories && Array.isArray(d.categories) && fetchedCats.length === 0) {
            fetchedCats.push(...d.categories);
          }
        } else {
          const d = docSnap.data();
          if (d?.items && Array.isArray(d.items)) {
            fetchedCats.push({
              id: docSnap.id,
              name: d.name || docSnap.id,
              items: d.items
            });
          }
        }
      });

      if (fetchedCats.length > 0) {
        const { categories: merged } = mergeWithDefaultMenuData(fetchedCats);
        applyCategoriesUpdate(merged, true);
        return;
      }
    } catch (err) {
      console.warn('[MenuContext] refreshMenu query error:', err);
    }
  }, [invalidateCache, applyCategoriesUpdate]);

  // Read-only Firestore onSnapshot listener on /menu/categories (never triggers automatic Firestore writes on load)
  useEffect(() => {
    let isSubscribed = true;
    let bc: BroadcastChannel | null = null;

    // 1. Setup BroadcastChannel 'dineview-menu' listener
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        bc.onmessage = (event) => {
          if (event.data?.type === 'menu-updated' && Array.isArray(event.data?.categories)) {
            if (isSubscribed) {
              setCategories(event.data.categories);
            }
          }
        };
      } catch (e) {
        console.warn('[MenuContext] BroadcastChannel init error:', e);
      }
    }

    // 2. Setup CustomEvent 'menu-updated' listener
    const handleCustomEvent = (e: Event) => {
      const customEvent = e as CustomEvent<MenuCategory[]>;
      if (customEvent.detail && Array.isArray(customEvent.detail) && isSubscribed) {
        setCategories(customEvent.detail);
      }
    };
    window.addEventListener(CUSTOM_EVENT_NAME, handleCustomEvent);

    // 3. Setup single read-only Firestore onSnapshot listener on /menu/categories doc
    let unsubscribeCatDoc: (() => void) | null = null;

    try {
      const categoriesDocRef = doc(db, 'menu', 'categories');
      unsubscribeCatDoc = onSnapshot(
        categoriesDocRef,
        (docSnap) => {
          if (!isSubscribed) return;
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data?.categories && Array.isArray(data.categories) && data.categories.length > 0) {
              const { categories: merged } = mergeWithDefaultMenuData(data.categories);
              setCategories(merged);
              broadcastUpdate(merged);
              return;
            }
          }
          // If Firestore doc is empty, keep in-memory merged MENU_DATA without writing to Firestore
          if (categoriesRef.current.length === 0) {
            setCategories(getDevFallbackCategories());
          }
        },
        () => {
          // On offline or quota error, use in-memory MENU_DATA fallback cleanly
          if (categoriesRef.current.length === 0) {
            setCategories(getDevFallbackCategories());
          }
        }
      );
    } catch {
      if (categoriesRef.current.length === 0) {
        setCategories(getDevFallbackCategories());
      }
    }

    return () => {
      isSubscribed = false;
      if (bc) bc.close();
      window.removeEventListener(CUSTOM_EVENT_NAME, handleCustomEvent);
      if (unsubscribeCatDoc) unsubscribeCatDoc();
    };
  }, [broadcastUpdate]);

  // Admin Write Operations - Instant local update & non-blocking Firestore sync
  const persistCategoryDoc = async (categoryId: string, updatedCat: MenuCategory, allCats: MenuCategory[]) => {
    // 1. Instant local update & real-time broadcast
    applyCategoriesUpdate(allCats, true);

    // 2. Best-effort non-blocking write to Firestore (gracefully skips when daily write quota is exhausted)
    const pos = getCategoryPosition(categoryId, allCats.findIndex(c => c.id === categoryId));
    await executeFirestoreWrite(() =>
      Promise.all([
        setDoc(doc(db, 'menu', categoryId), {
          id: categoryId,
          name: updatedCat.name,
          position: pos,
          items: updatedCat.items,
          updatedAt: new Date().toISOString()
        }, { merge: true }),
        setDoc(doc(db, 'menu', 'categories'), {
          categories: allCats,
          position: 0,
          updatedAt: new Date().toISOString()
        }, { merge: true }),
      ])
    );
  };

  const addMenuItem = async (categoryId: string, item: MenuItem) => {
    const updated = categories.map(cat => {
      if (cat.id === categoryId) {
        return { 
          ...cat, 
          items: [...cat.items, { ...item, available: item.available ?? true }] 
        };
      }
      return cat;
    });
    const targetCat = updated.find(c => c.id === categoryId);
    if (targetCat) {
      await persistCategoryDoc(categoryId, targetCat, updated);
    }
  };

  const updateMenuItem = async (categoryId: string, itemId: string, updatedItem: Partial<MenuItem>) => {
    const updated = categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          items: cat.items.map(item => {
            if (item.id !== itemId) return item;
            const merged: MenuItem = { ...item, ...updatedItem };
            const nameChanged =
              typeof updatedItem.name === 'string' &&
              updatedItem.name.trim() !== (item.name || '').trim();
            const descChanged =
              typeof updatedItem.description === 'string' &&
              updatedItem.description.trim() !== (item.description || '').trim();

            if ((nameChanged || descChanged) && merged.translations) {
              merged.translations = {
                en: {
                  name: merged.name,
                  description: merged.description,
                },
              };
            }
            return merged;
          })
        };
      }
      return cat;
    });
    const targetCat = updated.find(c => c.id === categoryId);
    if (targetCat) {
      await persistCategoryDoc(categoryId, targetCat, updated);
    }
  };

  const deleteMenuItem = async (categoryId: string, itemId: string) => {
    const updated = categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          items: cat.items.filter(item => item.id !== itemId)
        };
      }
      return cat;
    });
    const targetCat = updated.find(c => c.id === categoryId);
    if (targetCat) {
      await persistCategoryDoc(categoryId, targetCat, updated);
    }
  };

  const toggleItemAvailability = async (categoryId: string, itemId: string) => {
    const updated = categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          items: cat.items.map(item => item.id === itemId ? { ...item, available: !item.available } : item)
        };
      }
      return cat;
    });
    const targetCat = updated.find(c => c.id === categoryId);
    if (targetCat) {
      await persistCategoryDoc(categoryId, targetCat, updated);
    }
  };

  const addCategory = async (category: MenuCategory) => {
    const updated = [...categories, category];
    await persistCategoryDoc(category.id, category, updated);
  };

  const updateCategory = async (categoryId: string, name: string) => {
    const updated = categories.map(cat => {
      if (cat.id === categoryId) {
        return { ...cat, name };
      }
      return cat;
    });
    const targetCat = updated.find(c => c.id === categoryId);
    if (targetCat) {
      await persistCategoryDoc(categoryId, targetCat, updated);
    }
  };

  const deleteCategory = async (categoryId: string) => {
    const updated = categories.filter(cat => cat.id !== categoryId);
    applyCategoriesUpdate(updated, true);

    await executeFirestoreWrite(() =>
      Promise.all([
        deleteDoc(doc(db, 'menu', categoryId)),
        setDoc(doc(db, 'menu', 'categories'), {
          categories: updated,
          position: 0,
          updatedAt: new Date().toISOString()
        }, { merge: true }),
      ])
    );
  };

  return (
    <MenuContext.Provider value={{
      categories,
      addMenuItem,
      updateMenuItem,
      deleteMenuItem,
      toggleItemAvailability,
      addCategory,
      updateCategory,
      deleteCategory,
      refreshMenu,
      invalidateCache,
      broadcastUpdate
    }}>
      {children}
    </MenuContext.Provider>
  );
}

export function useMenu() {
  const context = useContext(MenuContext);
  if (context === undefined) {
    throw new Error('useMenu must be used within a MenuProvider');
  }
  return context;
}
