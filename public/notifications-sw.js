// A part of the service worker (importScripts in vite.config.ts): a press on a
// notification brings the planner to the front with the entry it is about.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data?.path ?? '/';
  const { scope } = self.registration;
  const open = async () => {
    const pages = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    });
    const page = pages.find(({ url }) => url.startsWith(scope));
    if (!page) return self.clients.openWindow(new URL(`.${path}`, scope).href);
    // Without a reload: something may be half typed there.
    page.postMessage({ type: 'open-path', path });
    return page.focus();
  };
  event.waitUntil(open());
});
