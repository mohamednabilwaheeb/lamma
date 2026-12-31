const C='lamma-21';
const F=['./','index.html','style.css','app.js','games.js','social.js','shoot.js','shoot-art.js','padel.js','padel-art.js','vendor/paho-mqtt-min.js','config.js','turn.js','questions.js','vendor/peerjs.min.js','manifest.webmanifest','icon-192.png','cards.webp','cardback.webp','padel/p0.webp','padel/p1.webp','padel/p2.webp','padel/p3.webp','padel/p4.webp','padel/p5.webp'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('lamma-')).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// النت الأول دايمًا (مع التأكد إن الملف آخر نسخة)، والمحفوظ بس لو مفيش نت
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l[0]?l[0].focus():clients.openWindow('./')))});
