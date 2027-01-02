const id='albi-suite-11';
const offline=['/assets/offline-launch.js','/assets/offline.html','/assets/viaggio.html','/assets/viaggio.js','/assets/albi192.png','/assets/albi512.png','/manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(id).then(c=>c.addAll(offline)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('albi-')&&k!==id)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(u.origin!==location.origin||e.request.method!=='GET'||u.pathname.startsWith('/api/'))return;
 if(offline.includes(u.pathname))e.respondWith(caches.match(u.pathname).then(hit=>hit||fetch(e.request)));
 else if(e.request.mode==='navigate')e.respondWith((self.navigator.onLine===false?Promise.reject():fetch(e.request,{cache:'no-store'})).catch(()=>caches.match('/assets/offline.html')));
});
self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('ALBA · Hai un promemoria',{body:'Apri il centro notifiche per i dettagli.',icon:'/assets/albi192.png',tag:e.data?.json()?.id})));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.openWindow('/notifiche'))});
