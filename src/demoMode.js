// The demo has its own document, router basename, query cache and storage.
export const demoMode = /^\/demo(?:\/|$)/i.test(window.location.pathname);
