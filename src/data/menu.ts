import { DISH_TRANSLATIONS, DishTranslation } from './dishTranslations';
import { TRANSLATIONS as LOCALES_TRANSLATIONS } from '../locales';

export interface DietaryTag {
  id: string;
  label: string;
  color: string;
}

export const DIETARY_TAGS: Record<string, DietaryTag> = {
  v: { id: 'v', label: 'Vegetarian', color: 'bg-green-100 text-green-800 border-green-200' },
  vg: { id: 'vg', label: 'Vegan', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  gf: { id: 'gf', label: 'Gluten Free', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  df: { id: 'df', label: 'Dairy Free', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  n: { id: 'n', label: 'Contains Nuts', color: 'bg-orange-100 text-orange-800 border-orange-200' },
  spicy: { id: 'spicy', label: 'Spicy', color: 'bg-red-100 text-red-800 border-red-200' },
};

export interface MenuItemTranslation {
  name: string;
  description: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  calories: number;
  tags?: DietaryTag[];
  available?: boolean;
  maxPerOrder?: number;
  modelUrl?: string;
  modelUrlAr?: string;
  iosSrc?: string;
  translations?: Record<string, MenuItemTranslation>;
}

export interface MenuCategory {
  id: string;
  name: string;
  items: MenuItem[];
}

// Re-export full translations map for backwards compatibility
export const TRANSLATIONS = LOCALES_TRANSLATIONS;

export function getMenuItemName(item: MenuItem, lang: string): string {
  if (!item) return '';
  const baseName = item.name?.trim() || '';
  const defaultEnName = DISH_TRANSLATIONS[item.id]?.en?.name?.trim();
  const isCustomized = Boolean(baseName && defaultEnName && baseName !== defaultEnName);

  // English always prefers the live dish name (reflecting any Admin dashboard edits).
  if (!lang || lang === 'en') {
    return baseName || item.translations?.en?.name || defaultEnName || '';
  }

  // For other languages, only use static/cached translations when the dish hasn't been renamed.
  if (!isCustomized) {
    const embeddedEnName = item.translations?.en?.name?.trim();
    const embeddedMatches = !embeddedEnName || !baseName || embeddedEnName === baseName;
    if (embeddedMatches && item.translations?.[lang]?.name) {
      return item.translations[lang].name;
    }
    if (DISH_TRANSLATIONS[item.id]?.[lang]?.name) {
      return DISH_TRANSLATIONS[item.id][lang].name;
    }
  }

  return baseName || item.translations?.en?.name || defaultEnName || '';
}

export function getMenuItemDescription(item: MenuItem, lang: string): string {
  if (!item) return '';
  const baseDesc = item.description?.trim() || '';
  const defaultEnDesc = DISH_TRANSLATIONS[item.id]?.en?.description?.trim();
  const isCustomized = Boolean(baseDesc && defaultEnDesc && baseDesc !== defaultEnDesc);

  if (!lang || lang === 'en') {
    return baseDesc || item.translations?.en?.description || defaultEnDesc || '';
  }

  if (!isCustomized) {
    const embeddedEnDesc = item.translations?.en?.description?.trim();
    const embeddedMatches = !embeddedEnDesc || !baseDesc || embeddedEnDesc === baseDesc;
    if (embeddedMatches && item.translations?.[lang]?.description) {
      return item.translations[lang].description;
    }
    if (DISH_TRANSLATIONS[item.id]?.[lang]?.description) {
      return DISH_TRANSLATIONS[item.id][lang].description;
    }
  }

  return baseDesc || item.translations?.en?.description || defaultEnDesc || '';
}

export const MENU_DATA: MenuCategory[] = [
  {
    id: 'starters',
    name: 'starters',
    items: [
      {
        id: 's4',
        name: 'Burger',
        description: 'A premium Wagyu beef patty layered with aged cheddar, caramelized onions, and house-made truffle aioli on a toasted artisanal brioche bun.',
        price: 1800,
        calories: 850,
        image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=1999&auto=format&fit=crop',
        tags: [],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/burger.glb',
        modelUrlAr: '/models/ar/burger-ar.glb',
        iosSrc: '/models/ar/burger-ar.usdz',
        translations: DISH_TRANSLATIONS.s4,
      },
      {
        id: 's5',
        name: 'Steamed Veg Momos',
        description: 'Six soft steamed dumplings filled with seasoned vegetables and served with fresh cabbage and tomato garnish.',
        price: 129,
        calories: 260,
        image: '/models/img/momo.png',
        tags: [DIETARY_TAGS.v],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/ar/momo_food.glb',
        modelUrlAr: '/models/ar/momo_food.glb',
        translations: DISH_TRANSLATIONS.s5,
      },
      {
        id: 's1',
        name: 'Truffle Arancini',
        description: 'Crispy risotto balls infused with black truffle and parmesan, served with a roasted garlic aioli.',
        price: 1500,
        calories: 420,
        image: 'https://images.unsplash.com/photo-1541529086526-db283c563270?q=80&w=2070&auto=format&fit=crop',
        tags: [DIETARY_TAGS.v],
        translations: DISH_TRANSLATIONS.s1,
      },
      {
        id: 's2',
        name: 'Tuna Tartare',
        description: 'Fresh Ahi tuna, avocado, cucumber, and a soy-ginger dressing, accompanied by crisp wonton chips.',
        price: 1800,
        calories: 310,
        image: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?q=80&w=2069&auto=format&fit=crop',
        tags: [DIETARY_TAGS.df],
        translations: DISH_TRANSLATIONS.s2,
      },
      {
        id: 's3',
        name: 'Heirloom Tomato Bruschetta',
        description: 'Toasted artisanal sourdough topped with marinated heirloom tomatoes, fresh basil, and balsamic glaze.',
        price: 1200,
        calories: 250,
        image: 'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?q=80&w=2071&auto=format&fit=crop',
        tags: [DIETARY_TAGS.v, DIETARY_TAGS.vg],
        translations: DISH_TRANSLATIONS.s3,
      },
    ],
  },
  {
    id: 'main-courses',
    name: 'main-courses',
    items: [
      {
        id: 'm4',
        name: 'Spicy Thai Basil Chicken',
        description: 'Wok-tossed chicken breast with fresh basil, bell peppers, and chili, served over jasmine rice.',
        price: 2000,
        calories: 540,
        image: 'https://images.unsplash.com/photo-1564834724105-918b73d1b9e0?q=80&w=1976&auto=format&fit=crop',
        tags: [DIETARY_TAGS.spicy, DIETARY_TAGS.df],
        modelUrl: '/models/roasted-chicken.glb',
        modelUrlAr: '/models/ar/roasted-chicken-ar.glb',
        iosSrc: '/models/ar/roasted-chicken-ar.usdz',
        translations: DISH_TRANSLATIONS.m4,
      },
      {
        id: 'm5',
        name: 'Wood-Fired Margherita Pizza',
        description: 'San Marzano tomato sauce, fresh buffalo mozzarella, fresh basil, and extra virgin olive oil on a slow-fermented wood-fired crust.',
        price: 2200,
        calories: 780,
        image: 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?q=80&w=2070&auto=format&fit=crop',
        tags: [DIETARY_TAGS.v],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/pizza.glb',
        modelUrlAr: '/models/ar/pizza-ar.glb',
        iosSrc: '/models/ar/pizza-ar.usdz',
        translations: DISH_TRANSLATIONS.m5,
      },
      {
        id: 'm7',
        name: 'Turkish Adana Kebab Platter',
        description: 'Traditional Turkish-style grilled kebabs served with seasoned rice, crispy French fries, fresh salad, hummus, yogurt dip and warm flatbread.',
        price: 399,
        calories: 720,
        image: '/models/img/Grilled Kebab Feast with Dips-5.png',
        tags: [],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/ar/Grilled Kebab Feast with Dips-5.glb',
        modelUrlAr: '/models/ar/Grilled Kebab Feast with Dips-5.glb',
        translations: DISH_TRANSLATIONS.m7,
      },
      {
        id: 'm6',
        name: 'Special Fried Rice Platter',
        description: 'A delicious combination of golden vegetable fried rice, glazed meat pieces and grilled seafood, served as a complete meal.',
        price: 349,
        calories: 640,
        image: '/models/img/Glazed Meat, Seared Scallops and Fried Rice-4.png',
        tags: [],
        available: true,
        maxPerOrder: 20,
        translations: DISH_TRANSLATIONS.m6,
      },
      {
        id: 'm1',
        name: 'Pan-Seared Scallops',
        description: 'Jumbo sea scallops served over a bed of sweet corn puree, crispy pancetta, and micro-greens.',
        price: 3500,
        calories: 480,
        image: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?q=80&w=2070&auto=format&fit=crop',
        tags: [DIETARY_TAGS.gf],
        translations: DISH_TRANSLATIONS.m1,
      },
      {
        id: 'm2',
        name: 'Wagyu Ribeye Steak',
        description: '12oz Wagyu ribeye, perfectly marbled and grilled to order. Served with truffled mashed potatoes and asparagus.',
        price: 650,
        calories: 950,
        image: 'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=2069&auto=format&fit=crop',
        tags: [DIETARY_TAGS.gf],
        translations: DISH_TRANSLATIONS.m2,
      },
      {
        id: 'm3',
        name: 'Wild Mushroom Risotto',
        description: 'Creamy Arborio rice with a blend of wild forest mushrooms, finished with white truffle oil and aged parmesan.',
        price: 2500,
        calories: 620,
        image: 'https://images.unsplash.com/photo-1633504581786-316c8002b1b9?q=80&w=2070&auto=format&fit=crop',
        tags: [DIETARY_TAGS.v, DIETARY_TAGS.gf],
        translations: DISH_TRANSLATIONS.m3,
      },
      {
        id: 'm8',
        name: 'Gourmet Seeded Burger Platter with Fries',
        description: 'Artisanal seeded bun layered with a flame-grilled patty, smoked ham, melted cheddar, ripe tomato, and crisp lettuce, served on a wooden board with herbed fries and house ketchup.',
        price: 449,
        calories: 890,
        image: '/models/img/Gourmet Seeded Burger Platter with Fries.png',
        tags: [],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/ar/Gourmet Seeded Burger Platter with Fries.glb',
        modelUrlAr: '/models/ar/Gourmet Seeded Burger Platter with Fries.glb',
        iosSrc: '/models/ar/Gourmet Seeded Burger Platter with Fries.usdz',
        translations: DISH_TRANSLATIONS.m8,
      },
      {
        id: 'm9',
        name: 'Grilled Chicken Meal',
        description: 'Char-grilled spiced chicken leg garnished with fresh cilantro, accompanied by fragrant herbed zucchini rice, a fresh lime half, and savory tomato-chili dipping sauce.',
        price: 389,
        calories: 610,
        image: '/models/img/Chicken with Herbed Rice and Lime.png',
        tags: [DIETARY_TAGS.gf, DIETARY_TAGS.df],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/ar/Chicken with Herbed Rice and Lime.glb',
        modelUrlAr: '/models/ar/Chicken with Herbed Rice and Lime.glb',
        iosSrc: '/models/ar/Chicken with Herbed Rice and Lime.usdz',
        translations: DISH_TRANSLATIONS.m9,
      },
      {
        id: 'm10',
        name: 'Classic Double Burger Combo',
        description: 'Two signature sesame-seeded cheeseburgers stacked with juicy grilled patties, melted cheese, fresh tomato slices, and crisp lettuce, paired with a generous portion of golden seasoned fries.',
        price: 549,
        calories: 1120,
        image: '/models/img/Burgers and Golden Fries meal.png',
        tags: [],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/ar/Burgers and Golden Fries meal.glb',
        modelUrlAr: '/models/ar/Burgers and Golden Fries meal.glb',
        iosSrc: '/models/ar/Burgers and Golden Fries meal.usdz',
        translations: DISH_TRANSLATIONS.m10,
      },
      {
        id: 'm11',
        name: 'Classic American Breakfast Platter',
        description: 'Fluffy golden pancakes topped with melting butter and warm maple syrup, served alongside crispy streaky bacon, a sunny-side-up egg, fresh strawberries and blueberries, and a cup of freshly brewed black coffee.',
        price: 369,
        calories: 780,
        image: '/models/img/American Breakfast Platter.png',
        tags: [],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/ar/American Breakfast Platter.glb',
        modelUrlAr: '/models/ar/American Breakfast Platter.glb',
        translations: DISH_TRANSLATIONS.m11,
      },
    ],
  },
  {
    id: 'sides',
    name: 'slides',
    items: [
      {
        id: 'sd1',
        name: 'Roasted Brussels Sprouts',
        description: 'Caramelized with balsamic reduction and tossed with toasted almonds.',
        price: 850,
        calories: 180,
        image: 'https://images.unsplash.com/photo-1582515073490-39981397c445?q=80&w=2069&auto=format&fit=crop',
        tags: [DIETARY_TAGS.v, DIETARY_TAGS.vg, DIETARY_TAGS.gf, DIETARY_TAGS.n],
        translations: DISH_TRANSLATIONS.sd1,
      },
      {
        id: 'sd2',
        name: 'Pommes Frites',
        description: 'Thin-cut fries tossed in sea salt and rosemary, served with garlic aioli.',
        price: 750,
        calories: 380,
        image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?q=80&w=2070&auto=format&fit=crop',
        tags: [DIETARY_TAGS.v],
        translations: DISH_TRANSLATIONS.sd2,
      },
    ],
  },
  {
    id: 'bakery',
    name: 'bakery',
    items: [
      {
        id: 'b1',
        name: 'Chocolate Croissant',
        description: 'A golden, buttery and flaky croissant topped with rich chocolate sauce and served with an extra chocolate dip.',
        price: 149,
        calories: 380,
        image: '/models/img/Chocolate-Drizzled Croissant Delight-2.png',
        tags: [DIETARY_TAGS.v],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/ar/Chocolate-Drizzled Croissant Delight-2.glb',
        modelUrlAr: '/models/ar/Chocolate-Drizzled Croissant Delight-2.glb',
        translations: DISH_TRANSLATIONS.b1,
      },
    ],
  },
  {
    id: 'desserts',
    name: 'desserts',
    items: [
      {
        id: 'd3',
        name: 'Strawberry Delight Parfait',
        description: 'A refreshing layered dessert made with fresh strawberries, blueberries, vanilla cream, strawberry syrup and crispy wafer sticks, garnished with fresh mint.',
        price: 249,
        calories: 340,
        image: '/models/img/Strawberry Berry Parfait Delight-1.png',
        tags: [DIETARY_TAGS.v],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/ar/Strawberry Berry Parfait.glb',
        modelUrlAr: '/models/ar/Strawberry Berry Parfait.glb',
        translations: DISH_TRANSLATIONS.d3,
      },
      {
        id: 'd4',
        name: 'Classic Italian Tiramisu',
        description: 'A classic Italian dessert featuring layers of coffee-soaked sponge and smooth mascarpone cream, finished with cocoa powder and dark chocolate.',
        price: 229,
        calories: 450,
        image: '/models/img/Decadent Tiramisu with Chocolate Shards-3.png',
        tags: [DIETARY_TAGS.v],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/ar/Decadent Tiramisu with Chocolate Shards-3.glb',
        modelUrlAr: '/models/ar/Decadent Tiramisu with Chocolate Shards-3.glb',
        translations: DISH_TRANSLATIONS.d4,
      },
      {
        id: 'd1',
        name: 'Valrhona Chocolate Fondant',
        description: 'Rich molten chocolate cake served with Madagascar vanilla bean gelato and raspberry coulis.',
        price: 1500,
        calories: 650,
        image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?q=80&w=2070&auto=format&fit=crop',
        tags: [DIETARY_TAGS.v],
        translations: DISH_TRANSLATIONS.d1,
      },
      {
        id: 'd2',
        name: 'Classic Tiramisu',
        description: 'Espresso-soaked ladyfingers layered with light mascarpone cream and dusted with cocoa powder.',
        price: 1200,
        calories: 450,
        image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?q=80&w=2070&auto=format&fit=crop',
        tags: [DIETARY_TAGS.v],
        translations: DISH_TRANSLATIONS.d2,
      },
    ],
  },
  {
    id: 'drinks',
    name: 'drinks',
    items: [
      {
        id: 'dr1',
        name: 'Artisan Crafted Lemonade',
        description: 'Freshly squeezed lemons with a hint of lavender and sparkling water.',
        price: 650,
        calories: 120,
        image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?q=80&w=1976&auto=format&fit=crop',
        tags: [DIETARY_TAGS.v, DIETARY_TAGS.vg, DIETARY_TAGS.gf],
        translations: DISH_TRANSLATIONS.dr1,
      },
      {
        id: 'dr2',
        name: 'Signature Negroni',
        description: 'Gin, Campari, and sweet vermouth, garnished with an orange peel.',
        price: 1500,
        calories: 190,
        image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?q=80&w=2070&auto=format&fit=crop',
        tags: [DIETARY_TAGS.v, DIETARY_TAGS.vg],
        translations: DISH_TRANSLATIONS.dr2,
      },
      {
        id: 'dr3',
        name: 'Caramel Cream Frappé',
        description: 'Chilled blended coffee and rich caramel frappé served in a tall glass, crowned with swirled whipped cream, caramel drizzle, cocoa dusting, a crispy wafer roll, and fresh mint.',
        price: 219,
        calories: 390,
        image: '/models/img/Caramel Mint Frappé Delight.png',
        tags: [DIETARY_TAGS.v],
        available: true,
        maxPerOrder: 20,
        modelUrl: '/models/ar/Caramel Mint Frappé Delight.glb',
        modelUrlAr: '/models/ar/Caramel Mint Frappé Delight.glb',
        iosSrc: '/models/ar/Caramel Mint Frappé Delight.usdz',
        translations: DISH_TRANSLATIONS.dr3,
      },
    ],
  },
];

