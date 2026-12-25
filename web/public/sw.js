// Keeps the site working without signal: fresh when online, the last copy when not.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  const key = request.mode === 'navigate' ? new URL('./', location).href : request
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone()
          event.waitUntil(caches.open('cilantro').then((cache) => cache.put(key, copy)))
        }
        return response
      })
      .catch(async () => (await caches.match(key)) ?? Response.error()),
  )
})
