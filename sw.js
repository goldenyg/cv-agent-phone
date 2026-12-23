/* CV Agent phone - service worker: שומר רק את מעטפת האפליקציה. 1.10.45: סקירות וקו"ח לא נשמרים בטלפון */
const V="cvp-shell-1.10.46 (build 20261223-d)";  // 1.10.23: מוחלף בגרסה בכל העלאה מהמחשב (phonesync.phone_files) - גרסה חדשה = Cache חדש
const SHELL=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-192.png","icon-maskable-512.png","am-icon-192.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k==="cvp-files"||(k.startsWith("cvp-shell")&&k!==V)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("message",e=>{if(e.data==="skipWaiting")self.skipWaiting();});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin)return; // GitHub API - תמיד מהרשת (הדף מטפל בשמירה)
  if(u.pathname.endsWith("/version.json")){e.respondWith(fetch(e.request,{cache:"no-store"}).catch(()=>new Response("{}",{headers:{"Content-Type":"application/json"}})));return;} // בדיקת עדכון: תמיד מהרשת
  e.respondWith(fetch(e.request).then(r=>{const cp=r.clone(); caches.open(V).then(c=>c.put(e.request,cp)); return r;}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))));
});
/* ---------- 1.10.25: התראות (Web Push) - קופצות גם כשהאפליקציה סגורה.
   עם תוכן (מ-CV Agent במחשב / בענן): מוצגות כמו שהן. דחיפה ריקה (מהענן של AutoMail): מושכים את ההודעה האחרונה מהענן שלו. */
const CFG_CACHE="cvp-cfg";
async function cfgGet(k,d){try{const r=await (await caches.open(CFG_CACHE)).match("https://cvp.local/cfg/"+k);return r?await r.json():d;}catch(e){return d;}}
async function cfgSet(k,v){try{await (await caches.open(CFG_CACHE)).put("https://cvp.local/cfg/"+k,new Response(JSON.stringify(v)));}catch(e){}}
async function amFeed(){
  const accs=await cfgGet("am",[]), since=await cfgGet("amSince",0), out=[]; let top=since;
  for(const a of accs){try{const r=await fetch(a.url,{method:"POST",body:JSON.stringify({key:a.key,action:"m",params:{action:"feed",params:{since}}})});
    const j=await r.json(); (j.ok&&j.data&&j.data.items||[]).forEach(x=>{out.push(x);top=Math.max(top,x.ts||0);});}catch(e){}}
  await cfgSet("amSince",top); return out;
}
self.addEventListener("push",e=>{e.waitUntil((async()=>{
  let m=null; try{m=e.data?e.data.json():null;}catch(err){m=e.data?{title:"CV Agent",body:e.data.text()}:null;}
  let list=m?[m]:await amFeed();
  if(!list.length)list=[{title:"AutoMail",body:"יש עדכון חדש",url:"./#mail",tag:"automail"}];
  if(list.length>3)list=[{title:list[list.length-1].title,body:`ועוד ${list.length-1} עדכונים`,url:"./#mail",tag:"automail"}];
  for(const x of list)await self.registration.showNotification(x.title||"CV Agent",{body:x.body||"",tag:x.tag||undefined,renotify:!!x.tag,
    icon:/automail|am-/.test(x.tag||"")||/^AutoMail/.test(x.title||"")?"am-icon-192.png":"icon-192.png",badge:"icon-maskable-192.png",dir:"rtl",lang:"he",data:{url:x.url||"./"}});
})());});
self.addEventListener("notificationclick",e=>{e.notification.close(); const url=new URL((e.notification.data&&e.notification.data.url)||"./",self.registration.scope).href;
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(ws=>{const w=ws.find(x=>x.url.startsWith(self.registration.scope));
    if(w){w.navigate(url).catch(()=>{});return w.focus();} return clients.openWindow(url);}));});
self.addEventListener("pushsubscriptionchange",e=>{e.waitUntil(cfgSet("resub",true));}); // נרשם מחדש בפתיחה הבאה של האפליקציה
/* בדיקת עדכון ברקע (כרום באנדרואיד, אפליקציה מותקנת): גרסה חדשה -> התראה */
self.addEventListener("periodicsync",e=>{if(e.tag!=="cvp-check")return; e.waitUntil((async()=>{
  try{const v=await (await fetch("version.json",{cache:"no-store"})).json(), cur=V.replace("cvp-shell-","");
    if(v.version&&v.version!==cur&&v.version!==await cfgGet("notifiedVer","")){await cfgSet("notifiedVer",v.version);
      await self.registration.showNotification("CV Agent: גרסה חדשה "+v.version,{body:"פתח את האפליקציה ← עדכן עכשיו",tag:"cvp-update",icon:"icon-192.png",dir:"rtl",lang:"he",data:{url:"./"}});}}catch(err){}
})());});
