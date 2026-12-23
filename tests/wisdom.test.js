const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const W=require('../core/wisdom.js');
test('cards go in series order, one per local day, then repeat',()=>{
  const ids=[];for(let i=0;i<7;i++)ids.push(W.CARDS[W.indexFor(new Date(2026,11,23+i,9))].id);
  assert.deepStrictEqual(ids,['lion','eagle','panther','fox','croc','bear','lion']);
});
test('card is stable within a day and valid before the start date',()=>{
  assert.strictEqual(W.indexFor(new Date(2026,11,24,0,1)),W.indexFor(new Date(2026,11,24,23,59)));
  assert.strictEqual(W.CARDS[W.indexFor(new Date(2026,11,22))].id,'bear');
});
test('pops once a day and never when switched off',()=>{
  const now=new Date(2026,11,24,9);
  assert.strictEqual(W.shouldPop({now,seen:null,off:false}),true);
  assert.strictEqual(W.shouldPop({now,seen:'2026-12-23',off:false}),true);
  assert.strictEqual(W.shouldPop({now,seen:'2026-12-24',off:false}),false);
  assert.strictEqual(W.shouldPop({now,seen:null,off:true}),false);
});
test('every card has a picture that is also cached offline, and translations',()=>{
  const root=path.join(__dirname,'..'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8'),tr=fs.readFileSync(path.join(root,'i18n.js'),'utf8');
  for(const c of W.CARDS){const f='wisdom/'+c.id+'.jpg';assert.ok(fs.existsSync(path.join(root,f)),f);assert.ok(sw.includes('"'+f+'"'),f);
    for(const s of [c.t,...c.l])assert.ok(tr.includes(JSON.stringify(s)+':['),s)}
});
