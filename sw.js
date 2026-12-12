// This worker caches only public app files in the current deployment's own path.
const prefix='roicy-learn:'+self.registration.scope+':'
const current=prefix+'5291c94910061942'
const assets=['index.html','manifest.webmanifest','src/icon-192.png','src/icon-512.png']
const urls=assets.map(asset=>new URL(asset,self.registration.scope).href)
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(current).then(cache=>cache.addAll(urls)).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==current).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return
 const url=new URL(event.request.url)
 url.search=''
 const href=url.href===self.registration.scope?urls[0]:url.href
 if(!urls.includes(href))return
 event.respondWith(caches.open(current).then(cache=>cache.match(href)).then(response=>response||fetch(event.request)))
})
