const CACHE='bluefire-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=='GET')return;
 const cdn=u.host==='cdn.jsdelivr.net';
 if(!cdn&&u.origin!==location.origin)return; // Supabase e Discord sempre direto da rede
 const chave=r.mode==='navigate'?'/':r;
 const rede=()=>fetch(r).then(res=>{if(res.ok){const c=res.clone();e.waitUntil(caches.open(CACHE).then(x=>x.put(chave,c)))}return res});
 // bibliotecas: cache primeiro; jogo: rede primeiro, para receber atualizações
 e.respondWith(cdn?caches.match(chave).then(c=>c||rede()):rede().catch(()=>caches.match(chave)));
});
