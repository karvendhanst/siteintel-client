// The Vercel app and DuckDNS API are different sites. Keep the HttpOnly
// session on the app origin, including when older VITE_* URLs are configured.
export const useAppProxy = import.meta.env.VITE_APP_PROXY === 'true' || window.location.hostname.endsWith('.pages.dev') || window.location.hostname === 'siteintelapp.vercel.app';
export const apiBase = useAppProxy ? '/v1' : (import.meta.env.VITE_API_BASE_URL || '/v1').replace(/\/$/, '');
export const auditBase = useAppProxy ? '/api/site-audit' : (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') + '/api/site-audit';
