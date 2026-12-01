// Train Navi風 のサービスワーカー
// 更新したときは、下の VERSION を書き換えると、古いキャッシュが消えて新しい版に切り替わる
const VERSION="v1";
const CACHE="train-navi-"+VERSION;
const CORE=["./","./index.html","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./icons/apple-touch-icon.png"];

self.addEventListener("install",e=>{
 e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});

self.addEventListener("activate",e=>{
 e.waitUntil(
  caches.keys()
   .then(keys=>Promise.all(keys.filter(k=>k.startsWith("train-navi-")&&k!==CACHE).map(k=>caches.delete(k))))
   .then(()=>self.clients.claim())
 );
});

self.addEventListener("fetch",e=>{
 const req=e.request;
 if(req.method!=="GET")return;
 if(new URL(req.url).origin!==location.origin)return;   // 他のサイトへの通信には触れない
 if(req.mode==="navigate"){
  // ページ本体：電波があれば最新を取りに行き(更新がすぐ反映される)、なければ保存しておいたものを出す
  e.respondWith(
   fetch(req,{cache:"no-cache"}).then(res=>{
    if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put("./index.html",copy))}
    return res;
   }).catch(()=>caches.match("./index.html").then(r=>r||caches.match("./")))
  );
  return;
 }
 // 画像などのファイル：保存してあればそれを出し、裏で最新に更新する
 e.respondWith(
  caches.match(req).then(hit=>{
   const net=fetch(req).then(res=>{
    if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}
    return res;
   }).catch(()=>hit);
   return hit||net;
  })
 );
});
