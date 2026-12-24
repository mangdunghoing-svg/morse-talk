/* 항상 최신 파일을 먼저 받고, 인터넷이 끊겼을 때만 저장본을 씁니다 */
const C='mt-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(k=>k.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const rid=e.notification.data;
  e.waitUntil(clients.matchAll({type:'window'}).then(w=>{if(w[0]){w[0].postMessage({open:rid});return w[0].focus()}return clients.openWindow('./#r='+rid)}));
});
