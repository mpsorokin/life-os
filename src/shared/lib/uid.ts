// randomUUID есть только на https и localhost, а телефон в домашней сети
// открывает dev-сервер по http.
export const uid = (): string =>
  window.isSecureContext
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
