/* CV Agent phone - service worker: האפליקציה נפתחת גם בלי רשת (הקבצים שהורדו נשמרים בנפרד ב-Cache "cvp-files") */
const V="cvp-shell-1.10.22";
const SHELL=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-192.png","icon-maskable-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("cvp-shell")&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin)return; // GitHub API - תמיד מהרשת (הדף מטפל בשמירה)
  e.respondWith(fetch(e.request).then(r=>{const cp=r.clone(); caches.open(V).then(c=>c.put(e.request,cp)); return r;}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))));
});
