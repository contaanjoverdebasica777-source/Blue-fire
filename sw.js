// Blue Fire: baixa de novo só o arquivo que mudou
const CAIXA='bluefire-v2';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==CAIXA)await caches.delete(k);
  await clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||req.headers.has('range'))return;
  const u=new URL(req.url),cdn=u.host==='cdn.jsdelivr.net';
  if(!cdn&&u.origin!==location.origin)return; // Supabase e Discord sempre direto da rede
  const chave=req.mode==='navigate'?'/':req.url;
  // bibliotecas: usa o que já está salvo
  if(cdn){e.respondWith(caches.match(chave).then(c=>c||fetch(req).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(CAIXA).then(x=>x.put(chave,k)))}return r})));return}
  e.respondWith((async()=>{
    const caixa=await caches.open(CAIXA),salvo=await caixa.match(chave),h={};
    if(salvo){
      const tag=salvo.headers.get('etag'),data=salvo.headers.get('last-modified');
      if(tag)h['If-None-Match']=tag;
      else if(data)h['If-Modified-Since']=data;
    }
    try{
      // pergunta ao servidor se mudou; 304 = não mudou, usa o salvo
      const r=await fetch(req.url,{headers:h,cache:'no-store',credentials:'same-origin'});
      if(r.status===304&&salvo)return salvo;
      if(r.status===200){
        const copia=r.clone();
        e.waitUntil(caixa.put(chave,copia).catch(()=>{}));
      }
      return r.redirected?new Response(r.body,r):r;
    }catch(erro){
      if(salvo)return salvo;
      throw erro;
    }
  })());
});
