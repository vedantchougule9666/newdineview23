import { initializeApp, setLogLevel as setAppLogLevel } from 'firebase/app';
import { getFirestore, setLogLevel as setFirestoreLogLevel } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const QUOTA_FLAG_KEY = 'dineview_fs_write_quota_exhausted_at';
const QUOTA_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes cooldown before re-probing writes

let writeQuotaExhaustedInMemory = false;

export function isFirestoreWriteQuotaExhausted(): boolean {
  if (writeQuotaExhaustedInMemory) return true;
  if (typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(QUOTA_FLAG_KEY);
      if (raw) {
        const ts = Number(raw);
        if (!isNaN(ts) && Date.now() - ts < QUOTA_COOLDOWN_MS) {
          writeQuotaExhaustedInMemory = true;
          return true;
        }
        sessionStorage.removeItem(QUOTA_FLAG_KEY);
      }
    } catch {}
  }
  return false;
}

export function markFirestoreWriteQuotaExhausted(): void {
  writeQuotaExhaustedInMemory = true;
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem(QUOTA_FLAG_KEY, String(Date.now()));
    } catch {}
  }
}

// Intercept @firebase/firestore internal write-stream quota backoff logs so they trip the
// circuit breaker cleanly without polluting the runtime console with resource-exhausted errors.
if (typeof console !== 'undefined') {
  const origError = console.error.bind(console);
  const origWarn = console.warn.bind(console);

  const isFirestoreQuotaNoise = (args: unknown[]): boolean => {
    const text = args
      .map((a) => (typeof a === 'string' ? a : (a as any)?.message || String(a || '')))
      .join(' ');
    if (
      text.includes('resource-exhausted') ||
      text.includes('Quota limit exceeded') ||
      text.includes('Free daily write units') ||
      text.includes('Using maximum backoff delay to prevent overloading the backend')
    ) {
      markFirestoreWriteQuotaExhausted();
      return true;
    }
    return false;
  };

  console.error = (...args: unknown[]) => {
    if (isFirestoreQuotaNoise(args)) return;
    origError(...args);
  };

  console.warn = (...args: unknown[]) => {
    if (isFirestoreQuotaNoise(args)) return;
    origWarn(...args);
  };
}

try {
  setAppLogLevel('silent');
  setFirestoreLogLevel('silent');
} catch {}

const resolvedFirebaseConfig = {
  ...firebaseConfig,
  apiKey:
    (typeof import.meta !== 'undefined' &&
      (import.meta as any).env?.VITE_FIREBASE_API_KEY) ||
    firebaseConfig.apiKey,
};

const app = initializeApp(resolvedFirebaseConfig);
export const db = getFirestore(app, resolvedFirebaseConfig.firestoreDatabaseId || '(default)');

try {
  setAppLogLevel('silent');
  setFirestoreLogLevel('silent');
} catch {}

export const auth = getAuth(app);
auth.useDeviceLanguage();

/**
 * Executes a Firestore write operation with automatic circuit-breaking and timeout protection
 * when the free-tier database daily write quota is exhausted.
 */
export async function executeFirestoreWrite<T>(
  operation: () => Promise<T>,
  timeoutMs = 1800
): Promise<{ ok: boolean; result?: T }> {
  if (isFirestoreWriteQuotaExhausted()) {
    return { ok: false };
  }

  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    const outcome = await Promise.race([
      operation().then((res) => ({ status: 'resolved' as const, res })),
      new Promise<{ status: 'timeout' }>((resolve) => {
        timer = setTimeout(() => resolve({ status: 'timeout' }), timeoutMs);
      }),
    ]);

    if (timer) clearTimeout(timer);

    if (outcome.status === 'timeout') {
      return { ok: false };
    }
    return { ok: true, result: outcome.res };
  } catch (err: any) {
    if (timer) clearTimeout(timer);
    const msg = String(err?.code || err?.message || err || '');
    if (msg.includes('resource-exhausted') || msg.includes('Quota')) {
      markFirestoreWriteQuotaExhausted();
    }
    return { ok: false };
  }
}
