// Une installation par chemin, sans intercepter les autres sites de la même origine.
const base = new URL(self.registration.scope);
const prefix = 'calcul-mental-' + base.pathname + '-';
const version = prefix + '1.1.0';
const index = new URL('./index.html',base);
const files = [
    './','./index.html','./style.css?v=1.1.0','./rules.js?v=1.1.0','./app.js?v=1.1.0',
    './manifest.json','./icon.svg','./icon-192.png','./icon-512.png'
].map(path => new URL(path,base).href);

self.addEventListener('install',event => {
    event.waitUntil((async () => {
        const cache = await caches.open(version);
        await cache.addAll(files.map(url => new Request(url,{cache:'reload'})));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate',event => {
    event.waitUntil((async () => {
        for (const key of await caches.keys()) {
            const previous = key.startsWith(prefix) && key !== version;
            if (previous || (base.pathname === '/' && key === 'calcul-mental-v1')) {
                await caches.delete(key);
            }
        }
        await self.clients.claim();
    })());
});

self.addEventListener('fetch',event => {
    const req = event.request;
    if (req.method !== 'GET' || !req.url.startsWith(base.href)) return;
    const url = new URL(req.url);
    // Conserver l'URL de navigation, y compris les raccourcis ?op=… hors connexion.
    const home = req.mode === 'navigate' && (url.pathname === base.pathname || url.pathname === index.pathname);
    if (!home && !files.includes(req.url)) return;
    event.respondWith((async () => {
        const cache = await caches.open(version);
        if (!home) return await cache.match(req) || fetch(req);
        try {
            const response = await fetch(req,{cache:'no-cache'});
            if (response.ok) return response;
            return await cache.match(index.href) || response;
        } catch {
            return await cache.match(index.href) || Response.error();
        }
    })());
});
