const CACHE_NAME='xo-playbook-v2.0.0';
const ROOT=new URL('./',self.location.href);
const APP_SHELL=['./index.html','./manifest.json','./icon-192.png','./icon-512.png','./apple-touch-icon.png',
 './xo-launch.css','./xo-drafts.mjs','./editor-tools.css','./editor-playback.mjs','./playbook-extras.css',
 './xo-gameday.css','./xo-gameday.mjs','./demo.html','./xo-demo.css','./xo-demo.mjs'].map(p=>new URL(p,ROOT).href);
const SDK_ROOT='https://www.gstatic.com/firebasejs/11.0.1/';
const SDK_FILES=new Set(['app','firestore','storage','auth'].map(x=>SDK_ROOT+'firebase-'+x+'.js'));

self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE_NAME);
 await cache.addAll(APP_SHELL.map(url=>new Request(url,{cache:'reload'})));
 // An unavailable CDN must not prevent installing the app shell or public demo.
 await Promise.allSettled([...SDK_FILES].map(url=>cache.add(new Request(url,{mode:'cors',cache:'reload',credentials:'omit'}))));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith('xo-playbook-')&&k!==CACHE_NAME).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET')return;
 const url=new URL(request.url), index=new URL('index.html',ROOT), demo=new URL('demo.html',ROOT);
 const sdk=SDK_FILES.has(url.href);
 if(!sdk&&url.origin!==ROOT.origin)return;
 if(request.mode==='navigate'&&(url.pathname===ROOT.pathname||url.pathname===index.pathname||url.pathname===demo.pathname)){
  const fallback=url.pathname===demo.pathname?demo.href:index.href;
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   try {
    const response=await fetch(request);
    if(response.ok)await cache.put(fallback,response.clone()).catch(()=>{});
    if(response.ok||response.status<500)return response;
   } catch{}
   return await cache.match(fallback)||Response.error();
  })());return;
 }
 if(sdk||APP_SHELL.includes(url.href))event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  const local=await cache.match(request);
  if(local)return local;
  const res=await fetch(request);
  if(res.ok)await cache.put(request,res.clone()).catch(()=>{});
  return res;
 })());
});
