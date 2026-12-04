/**
 * Centralized Customer Application URL Configuration.
 *
 * Official deployed customer application domain:
 * https://newdineview23.ai.studio/
 *
 * Future domain changes require updating only CANONICAL_CUSTOMER_APP_URL
 * (or setting VITE_CUSTOMER_APP_URL / VITE_APP_URL in environment variables).
 */
export const CANONICAL_CUSTOMER_APP_URL = 'https://newdineview23.ai.studio';

/**
 * Legacy or obsolete domains that must never override the active canonical customer URL.
 */
const OBSOLETE_CUSTOMER_HOSTS = new Set<string>([
  'dineview-1.ai.studio',
  'dineview-1-798649938852.asia-south1.run.app',
]);

export function isLocalOrPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1'
  ) {
    return true;
  }
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^169\.254\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  return false;
}

export function isAiStudioPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return /^(ais-dev-|ais-pre-).+\.run\.app$/i.test(host);
}

export function isObsoleteCustomerHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return OBSOLETE_CUSTOMER_HOSTS.has(host);
}

export function sanitizeCustomerAppOrigin(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed || trimmed.includes('MY_APP_URL')) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      !isLocalOrPrivateHost(parsed.hostname) &&
      !isAiStudioPreviewHost(parsed.hostname) &&
      !isObsoleteCustomerHost(parsed.hostname)
    ) {
      return parsed.origin.replace(/\/+$/, '');
    }
  } catch {}
  return null;
}

/**
 * Resolves the active customer application base URL (without trailing slash).
 * Precedence:
 * 1. Explicit env var (VITE_CUSTOMER_APP_URL, CUSTOMER_APP_URL, VITE_APP_URL, APP_URL) if valid and non-obsolete
 * 2. Official canonical customer application URL (https://newdineview23.ai.studio)
 */
export function getConfiguredCustomerAppUrl(envOverride?: string | null): string {
  const fromOverride = sanitizeCustomerAppOrigin(envOverride);
  if (fromOverride) return fromOverride;

  try {
    const metaEnv = (import.meta as any)?.env;
    if (metaEnv) {
      const candidate =
        sanitizeCustomerAppOrigin(metaEnv.VITE_CUSTOMER_APP_URL) ||
        sanitizeCustomerAppOrigin(metaEnv.CUSTOMER_APP_URL) ||
        sanitizeCustomerAppOrigin(metaEnv.VITE_APP_URL) ||
        sanitizeCustomerAppOrigin(metaEnv.APP_URL);
      if (candidate) return candidate;
    }
  } catch {}

  return CANONICAL_CUSTOMER_APP_URL;
}

/**
 * Builds a clean, canonical table QR ordering URL with no duplicate slashes:
 * e.g. https://newdineview23.ai.studio/?table=T01
 */
export function buildCustomerTableUrl(tableId: string, baseUrl?: string): string {
  const rawBase = (baseUrl || getConfiguredCustomerAppUrl()).trim().replace(/\/+$/, '');
  const cleanTableId = encodeURIComponent(tableId.trim().toUpperCase());
  return `${rawBase}/?table=${cleanTableId}`;
}
