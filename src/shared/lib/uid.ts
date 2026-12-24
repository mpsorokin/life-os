// randomUUID exists only on https and localhost, while a phone on the home
// network opens the dev server over http.
export const uid = (): string =>
  window.isSecureContext
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
