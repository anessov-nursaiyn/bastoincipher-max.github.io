/* Bastion Cipher offline cache */
const V='bastion-v43';
const FILES=["./", "index.html", "cloud.js", "tg.js", "i18n.js", "core/risk.js", "vendor/supabase.js", "covers/lynch.jpg", "kb.js", "kb.ru.js", "pdfjs/pdf.min.js", "pdfjs/pdf.worker.min.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "kb/f17_1.jpg", "kb/f18_1.jpg", "kb/f24_1.jpg", "kb/f29_1.jpg", "kb/f30_1.jpg", "kb/f30_2.jpg", "kb/f32_2.jpg", "kb/t04_1.jpg", "kb/t06_1.jpg", "kb/t06_2.jpg", "kb/t06_3.jpg", "kb/t07_1.jpg", "kb/t07_2.jpg", "kb/t08_1.jpg", "kb/t11_1.jpg", "kb/t12_1.jpg", "kb/t14_1.jpg", "kb/t15_1.jpg", "kb/t16_1.jpg", "kb/t16_2.jpg", "kb/t17_1.jpg", "kb/t19_1.jpg", "kb/t20_1.jpg", "kb/t20_2.jpg", "kb/t20_3.jpg", "kb/t20_4.jpg", "kb/t24_1.jpg", "kb/t25_1.jpg", "kb/t28_1.jpg", "kb/t29_1.jpg", "kb/t29_2.jpg", "kb/t30_1.jpg", "kb/t30_2.jpg", "kb/t31_1.jpg", "kb/t32_1.jpg", "kb/t33_1.jpg", "kb/t33_2.jpg", "kb/t33_3.jpg", "kb/u8404.jpg", "kb/u8405.jpg", "kb/u8406.jpg", "kb/u8451.jpg", "kb/u8452.jpg", "kb/u8453.jpg", "kb/u8454.jpg", "kb/u8455.jpg", "kb/u8456.jpg", "kb/u8488.jpg", "kb/u8489.jpg", "kb/u8490.jpg", "kb/u8491.jpg", "kb/u8493.jpg"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(u.origin===location.origin){e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));return}
 if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res})))}
});
