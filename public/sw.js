const VERSION='landtax-v1'
const FILES=['/','/manifest.webmanifest','/icon-192.png','/icon-512.png','/apple-touch-icon.png']
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(VERSION)
  await cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys()
  await Promise.all(names.filter(n=>n.startsWith('landtax-')&&n!==VERSION).map(n=>caches.delete(n)))
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const req=event.request
 const url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin)return
 const key=url.pathname==='/index.html'?'/':url.pathname
 if(!FILES.includes(key))return
 const cache=caches.open(VERSION)
 const saved=cache.then(c=>c.match(key))
 const fresh=fetch(req,{cache:'no-cache'})
 event.waitUntil((async()=>{
  try{
   const res=await fresh
   if(res.status===200&&!res.redirected&&(!key.endsWith('.png')||res.headers.get('content-type')==='image/png')){
    const copy=res.clone()
    await (await cache).put(key,copy)
   }
  }catch{}
 })())
 event.respondWith((async()=>{
  try{
   const res=await Promise.race([fresh,new Promise(resolve=>setTimeout(()=>resolve(null),2500))])
   if(res&&res.ok)return res
  }catch{}
  return (await saved)||fresh
 })())
})
