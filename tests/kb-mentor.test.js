const test=require('node:test');const assert=require('node:assert');
test('mentor KB folder registers in both languages with valid lessons',()=>{
  global.window={KB:[{k:'psy',L:[]}],KB_RU:[{k:'psy',L:[]}]};
  delete require.cache[require.resolve('../kb.mentor.js')];
  require('../kb.mentor.js');
  for(const arr of [window.KB,window.KB_RU]){
    const f=arr.find(x=>x.k==='mentor');assert.ok(f,'folder present');
    assert.strictEqual(arr.filter(x=>x.k==='mentor').length,1);
    assert.ok(f.L.length>=17);
    for(const l of f.L){assert.ok(l.t&&l.t.length>3);assert.ok(l.b.length>200);assert.ok(!/undefined/.test(l.b),l.t)}
  }
  // private wish-list items must not leak into the public app
  const all=window.KB.find(x=>x.k==='mentor').L.map(l=>l.b).join(' ');
  for(const w of ['PRADO','BMW','Lixiang','iPhone']) assert.ok(!all.includes(w),w);
});
test('every mentor lesson links an existing PDF; photo links exist',()=>{
  const fs=require('node:fs'),path=require('node:path');
  global.window={KB:[],KB_RU:[]};delete require.cache[require.resolve('../kb.mentor.js')];require('../kb.mentor.js');
  const f=window.KB.find(x=>x.k==='mentor');
  f.L.forEach((l,i)=>{const links=[...l.b.matchAll(/href="(kb\/mentor\/[^"]+)"/g)].map(m=>m[1]);
    assert.ok(links.some(x=>x.endsWith('.pdf')),'pdf link in lesson '+i);
    for(const x of links)assert.ok(fs.existsSync(path.join(__dirname,'..',x)),x)});
});
