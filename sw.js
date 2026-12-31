/* Audio: ambil dari simpanan dulu. Halaman: internet dulu, simpanan bila putus. */
const VERSI='36b29d3c';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function potong(req,res){
  const m=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||''); if(!m) return res;
  const buf=await res.arrayBuffer(), n=buf.byteLength;
  let a=m[1]?+m[1]:n-+m[2], b=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;
  return new Response(buf.slice(a,b+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':`bytes ${a}-${b}/${n}`,'Content-Length':String(b-a+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
  const req=e.request, url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==location.origin) return;
  e.respondWith((async()=>{
    const c=await caches.open('rb-isi-7'), key=url.pathname;
    if(key.endsWith('.mp3')){
      const hit=await c.match(key);
      return hit?potong(req,hit):fetch(req);
    }
    try{
      const res=await fetch(req);
      if(res.ok&&res.status===200) c.put(key,res.clone()).catch(()=>{});
      return res;
    }catch(err){
      const hit=await c.match(key)||(req.mode==='navigate'&&url.pathname.endsWith('/')&&await c.match(key+'index.html'));
      if(hit) return hit;
      throw err;
    }
  })());
});
