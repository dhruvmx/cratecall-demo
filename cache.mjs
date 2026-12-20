import fs from "node:fs";
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter((x) => fs.statSync("dist/" + x).isFile())
  .map((x) => "./" + x.replaceAll("\\", "/"));
fs.writeFileSync(
  "dist/sw.js",
  `const key='cratecall-'+${Date.now()};
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(["./", ...files])})).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cratecall-')&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===self.location.origin&&!e.request.url.includes('/api/'))e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)))}`,
);
