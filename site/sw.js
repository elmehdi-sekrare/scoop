const P={"framerusercontent.com":"/static"},L=Object.entries(P).sort((a,b)=>b[1].length-a[1].length);
const local=p=>L.find(e=>p.startsWith(e[1]+"/"));
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest("SHA-1",new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,"0")).join("").slice(0,12);
async function mapUrl(u,body){let x;try{x=new URL(u,location.href)}catch(e){return null}let host,p;
 if(P[x.host]){host=x.host;p=x.pathname}
 else{const e=x.origin===location.origin&&local(x.pathname);if(!e)return null;host=e[0];p=x.pathname.slice(e[1].length)}
 const orig="https://"+host+p+x.search;
 if(!x.search&&!body&&host!=="fonts.googleapis.com")return{to:P[host]+p,orig};
 const bh=body?await sha(body):"";const tag="__"+await sha(x.search+bh);
 let d=decodeURIComponent(p).replace(/[<>:"|?*\\]/g,"_");if(d.endsWith("/"))d+="_index";
 const m=d.match(/(\.[^./]*)$/),ext=m?m[1]:host==="fonts.googleapis.com"?".css":"",base=m?d.slice(0,-ext.length):d;
 return{to:(P[host]+base+tag+ext).split("/").map((s,i)=>i?encodeURIComponent(s):s).join("/"),orig};}
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);
 if(u.host==="events.framer.com"||(u.host==="framer.com"&&u.pathname.startsWith("/edit"))){e.respondWith(new Response(null,{status:204}));return}
 if(e.request.method!=="GET")return;
 if(!(P[u.host]||(u.origin===location.origin&&local(u.pathname)&&u.search)))return;
 e.respondWith((async()=>{const m=await mapUrl(e.request.url,null);const r=await fetch(m.to).catch(()=>null);if(r&&r.ok)return r;return fetch(e.request)})());});