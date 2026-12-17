// Service worker for league alerts. It only shows notifications and opens the site when one is tapped.
// Every push is shown right away: Safari takes away permission from sites that receive pushes without showing them.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const safePath = (u) => (typeof u === "string" && u.startsWith("/") && !u.startsWith("//") ? u : "/");

self.addEventListener("push", (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {
    d = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(typeof d.title === "string" ? d.title : "Plainfield Fantasy", {
      body: typeof d.body === "string" ? d.body : "",
      tag: typeof d.tag === "string" ? d.tag : undefined,
      icon: "/icon",
      badge: "/icon",
      data: { url: safePath(d.url) },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(safePath(event.notification.data && event.notification.data.url), self.location.origin).href;
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const w of wins) {
        if (w.url.startsWith(self.location.origin) && "focus" in w) {
          try {
            await w.navigate(url);
          } catch {
            // Pages this worker does not control cannot be navigated; focusing is enough.
          }
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});
