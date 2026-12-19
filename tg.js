/* Bastion Cipher · Telegram notifications (settings block + sheet). Needs cloud.js (Supabase). */
(function(){
var FN='https://ohjofgwqealafhdmroxh.supabase.co/functions/v1/telegram';
var TOPICS=[
 ['ideas','Инвестиционные идеи','Новые идеи из скринера: флаги у точки входа и откаты к поддержке.'],
 ['trades','Мои сделки и идеи','Цена дошла до стопа, цели или зоны входа по вашим позициям и «Моим идеям».'],
 ['digest','Ежедневный дайджест и новости','Режим рынка, макро и новости перед открытием рынка США.'],
 ['sectors','Ротация секторов','Сектор стал лидером, ушёл на откат или развернулся со дна.'],
 ['screener','Скринер','Лидеры, флаги и откаты после каждой торговой сессии.'],
 ['calendar','Календарь недели','В воскресенье: события недели и итоги по секторам.']];
var st={row:null,bot:null,loaded:false,busy:false,poll:null};
function $(i){return document.getElementById(i)}
function sb(){return window.bcCloud&&window.bcCloud.sb}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function toast2(t){if(typeof window.toast==='function')window.toast(t);else{var d=document.createElement('div');d.className='tgToast';d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove()},2600)}}
function on(k){return !(st.row&&st.row.prefs&&st.row.prefs[k]===false)}
function css(){if($('tgcss'))return;var s=document.createElement('style');s.id='tgcss';s.textContent=
'.tgcard{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:14px;padding:12px 14px;cursor:pointer;font:inherit}'+
'.tgcard .tgi{width:40px;height:40px;border-radius:12px;background:#2AABEE;display:grid;place-items:center;flex:none}.tgcard .tgi svg{width:22px;height:22px;fill:#fff}'+
'.tgcard .tgm{flex:1;min-width:0}.tgcard .tgm b{display:block}.tgcard .tgm small{display:block;color:var(--mut);font-size:13px;line-height:1.35}.tgcard>i{font-style:normal;color:var(--mut);font-size:20px}'+
'#tgS .shin{max-width:520px}.tgk{font:700 12px/1 var(--uf),sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--mut)}'+
'.tgst{display:flex;align-items:center;gap:12px;background:var(--soft);border-radius:14px;padding:12px 14px;margin:14px 0 6px}.tgst .e{font-size:22px}.tgst .m{flex:1;min-width:0}.tgst .m b{display:block;font-size:16px}.tgst .m small{display:block;color:var(--mut);font-size:13px;line-height:1.35}.tgst .m b{line-height:1.3}'+
'.tgst button,.tglink{background:none;border:0;color:var(--cob);font:600 14px var(--uf),sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:6px 0}'+
'.tgrow{display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:1px solid var(--line)}.tgrow:last-child{border-bottom:0}.tgrow .m{flex:1}.tgrow .m b{display:block;font-weight:600}.tgrow .m small{color:var(--mut);font-size:13px;line-height:1.35;display:block}'+
'.tgsw{position:relative;width:50px;height:30px;flex:none}.tgsw input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer;z-index:1}.tgsw span{position:absolute;inset:0;border-radius:99px;background:var(--track);transition:.2s}.tgsw span:after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:.2s}'+
'.tgsw input:checked+span{background:var(--fill)}.tgsw input:checked+span:after{transform:translateX(20px)}.tgsw input:focus-visible+span{outline:2px solid var(--cob);outline-offset:2px}'+
'.tgbtn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;border:0;border-radius:14px;background:#2AABEE;color:#fff;font:700 16px var(--uf),sans-serif;cursor:pointer;margin:6px 0 2px}.tgbtn svg{width:20px;height:20px;fill:#fff}'+
'.tgToast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#1A2233;color:#fff;padding:10px 16px;border-radius:12px;z-index:99}';
document.head.appendChild(s)}
var PLANE='<svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.8.8l-4.8-3.6-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.4 13.1l-4.7-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3z"/></svg>';

function mount(){
 if($('tgBlock')||!$('lang'))return;
 var anchor=$('lang').closest('.row2');anchor=anchor&&anchor.previousElementSibling;if(!anchor)return;
 css();
 var h=document.createElement('h2');h.textContent='Уведомления';
 var b=document.createElement('button');b.type='button';b.id='tgBlock';b.className='tgcard';
 b.innerHTML='<span class="tgi">'+PLANE+'</span><span class="tgm"><b>Telegram</b><small id="tgSum">Идеи, дайджест, скринер, стопы и цели</small></span><i>›</i>';
 anchor.parentNode.insertBefore(h,anchor);anchor.parentNode.insertBefore(b,anchor);
 b.addEventListener('click',open);
 var sh=document.createElement('div');sh.className='sheet';sh.id='tgS';sh.hidden=true;
 sh.innerHTML='<div class="shin" role="dialog" aria-modal="true" aria-labelledby="tgH"><div style="display:flex;align-items:flex-start;gap:8px"><div style="flex:1"><div class="tgk">Уведомления</div><b id="tgH" style="display:block;font-size:26px;margin-top:6px">Telegram</b></div><button class="rdb" type="button" id="tgX" aria-label="Закрыть">×</button></div><div id="tgB"></div></div>';
 document.body.appendChild(sh);
 sh.addEventListener('click',function(e){if(e.target===sh||e.target.closest('#tgX'))close()});
 sh.addEventListener('change',function(e){var c=e.target.closest('[data-tgk]');if(c)setPref(c.dataset.tgk,c.checked)});
 sh.addEventListener('click',function(e){var a=e.target.closest('[data-tga]');if(!a)return;var k=a.dataset.tga;
  if(k==='link')link();else if(k==='test')test();else if(k==='off')unlink()});
 load().then(summary);
}
function summary(){var s=$('tgSum');if(!s)return;
 if(st.row&&st.row.chat_id){var n=TOPICS.filter(function(t){return on(t[0])}).length;s.textContent='Подключено'+(st.row.tg_name?': '+st.row.tg_name:'')+' · включено '+n+' из '+TOPICS.length}
 else s.textContent='Не подключено · идеи, дайджест, скринер, стопы и цели'}
function load(){var c=sb();if(!c)return Promise.resolve();
 return c.auth.getSession().then(function(x){if(!x.data||!x.data.session){st.row=null;st.loaded=true;return}
  return c.from('tg_links').select('chat_id,tg_name,prefs,code').maybeSingle().then(function(r){st.row=r.data||null;st.loaded=!r.error;st.err=r.error?r.error.message:''})}).catch(function(e){st.err=String(e)})}
function bot(){if(st.bot)return Promise.resolve(st.bot);
 return fetch(FN,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'info'})}).then(function(r){return r.json()}).then(function(j){st.bot=j.username||null;return st.bot}).catch(function(){return null})}
function render(){var B=$('tgB');if(!B)return;var r=st.row,h='';
 if(r&&r.chat_id)h+='<div class="tgst"><span class="e">✅</span><span class="m"><b>Подключено'+(r.tg_name?': '+esc(r.tg_name):'')+'</b><small>Уведомления приходят в Telegram.</small></span><button type="button" data-tga="test">Проверить</button></div>';
 else h+='<div class="tgst"><span class="e">🔕</span><span class="m"><b>Telegram не подключён</b><small>Нажмите кнопку, в Telegram откроется бот BASTION CIPHER. Нажмите там «Start».</small></span></div><button class="tgbtn" type="button" data-tga="link">'+PLANE+(st.poll?'Жду подтверждения в Telegram…':'Подключить Telegram')+'</button>';
 h+='<p class="f" style="margin:16px 0 0;color:var(--mut)">Что присылать</p>';
 TOPICS.forEach(function(t){h+='<label class="tgrow"><span class="m"><b>'+t[1]+'</b><small>'+t[2]+'</small></span><span class="tgsw"><input type="checkbox" data-tgk="'+t[0]+'"'+(on(t[0])?' checked':'')+' aria-label="'+t[1]+'"><span></span></span></label>'});
 h+='<p class="note" style="margin:10px 0 0">Время Алматы: дайджест ≈ 17:00, скринер и уровни ≈ 02:30 (ночью без звука), календарь в воскресенье ≈ 19:00.</p>';
 if(r&&r.chat_id)h+='<button class="tglink" type="button" data-tga="off" style="margin-top:12px">Отключить Telegram</button>';
 if(st.err)h+='<p class="note" style="color:var(--dn)">Нет связи с базой: '+esc(st.err)+'</p>';
 B.innerHTML=h}
function open(){$('tgS').hidden=false;render();load().then(function(){render();summary()})}
function close(){$('tgS').hidden=true;stopPoll()}
function prefs(){var p={};TOPICS.forEach(function(t){p[t[0]]=on(t[0])});return p}
function save(extra){var c=sb();if(!c)return Promise.reject('no cloud');var o=Object.assign({prefs:prefs(),updated_at:new Date().toISOString()},extra||{});
 return c.from('tg_links').upsert(o,{onConflict:'user_id'}).then(function(r){if(r.error)throw r.error})}
function setPref(k,v){st.row=st.row||{prefs:{}};st.row.prefs=Object.assign({},st.row.prefs||{});st.row.prefs[k]=!!v;
 save().then(function(){toast2(v?'Включено':'Выключено');summary()}).catch(function(e){toast2('Не сохранилось: '+(e.message||e))})}
function rnd(){var a=new Uint8Array(18);crypto.getRandomValues(a);return Array.from(a,function(b){return('0'+b.toString(16)).slice(-2)}).join('')}
function link(){if(st.busy)return;st.busy=true;var code=rnd();
 var w=window.open('about:blank','_blank');
 Promise.all([bot(),save({code:code})]).then(function(x){var u=x[0];if(!u){if(w)w.close();toast2('Бот ещё не настроен');return}
  var url='https://t.me/'+u+'?start='+code;if(w)w.location=url;else location.href=url;startPoll()})
 .catch(function(e){if(w)w.close();toast2('Ошибка: '+(e.message||e))}).then(function(){st.busy=false;render()})}
function startPoll(){stopPoll();var n=0;st.poll=setInterval(function(){if(++n>60){stopPoll();render();return}
 load().then(function(){if(st.row&&st.row.chat_id){stopPoll();render();summary();toast2('Telegram подключён')}})},3000);render()}
function stopPoll(){if(st.poll){clearInterval(st.poll);st.poll=null}}
function test(){var c=sb();c.auth.getSession().then(function(r){var t=r.data.session&&r.data.session.access_token;
 return fetch(FN,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({action:'test'})})}).then(function(r){return r.json()})
 .then(function(j){toast2(j.ok?'Отправлено, проверьте Telegram':'Не отправилось: '+(j.error||'ошибка'))}).catch(function(){toast2('Нет связи с ботом')})}
function unlink(){var c=sb();
 c.auth.getUser().then(function(r){return c.from('tg_links').delete().eq('user_id',r.data.user.id)}).then(function(){st.row=null;render();summary();toast2('Telegram отключён')})}
function boot(){if(!sb())return;mount();window.addEventListener('hashchange',mount)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(boot,0)});else setTimeout(boot,0);
window.bcTelegram={open:function(){mount();open()}};
})();
