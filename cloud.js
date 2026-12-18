/* Bastion Cipher — вход и облако (Supabase). Даёт приложению тот же API, что window.claude в Claude. */
(function(){
'use strict';
var SB_URL='https://ohjofgwqealafhdmroxh.supabase.co',SB_KEY='sb_publishable_f_X8HKZWGP9jgbm4rBHoXw_Zff4ZbqR';
var BUCKET='files',TBL='docs',TEN_YEARS=315360000;
if(window.claude||!window.supabase||!window.supabase.createClient)return;

/* ссылка из письма: #access_token=…&type=signup|recovery|magiclink  или  #error=… */
var urlAuth=null,urlErr=null;
(function(){var h=location.hash.slice(1);if(!/(^|&)(access_token|error)=/.test(h))return;
 var p=new URLSearchParams(h);
 if(p.get('access_token'))urlAuth={a:p.get('access_token'),r:p.get('refresh_token'),t:p.get('type')};
 else urlErr=p.get('error_description')||p.get('error')||'Ссылка не сработала';
 history.replaceState(null,'',location.pathname+location.search+'#today')})();

var sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:'bc_auth'}});
var uid=null,email='',meta={},readyRes,ready=new Promise(function(r){readyRes=r});
function err(e){var x=new Error(e&&e.message||'cloud');x.code=/quota|limit|size/i.test(x.message)?'quota_exceeded':(e&&e.code)||'cloud';return x}

/* ---------- данные: docs(user_id, path, data) ---------- */
var subs=[];
function emit(sub,force){
 var p=sub.col?listCol(sub.path):getDoc(sub.path);
 return p.then(function(v){var k=JSON.stringify(v);if(!force&&k===sub.last)return;sub.last=k;
  try{sub.cb(sub.col?colSnap(v):docSnap(v))}catch(e){console.error(e)}})
 .catch(function(e){if(!sub.failed&&sub.ecb){sub.failed=true;try{sub.ecb(err(e))}catch(_){}}})}
function refreshAll(){if(!uid||document.hidden)return;subs.forEach(function(s){emit(s)})}
setInterval(refreshAll,45000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)refreshAll()});
addEventListener('online',refreshAll);
function docSnap(row){return{exists:!!row,id:null,data:function(){return row?JSON.parse(JSON.stringify(row.data)):undefined},metadata:{fromCache:false}}}
function colSnap(rows){return{size:rows.length,empty:!rows.length,metadata:{fromCache:false},
 docs:rows.map(function(r){var d=r.data;return{id:r.path.slice(r.path.lastIndexOf('/')+1),exists:true,data:function(){return JSON.parse(JSON.stringify(d))}}})}}
function getDoc(path){return sb.from(TBL).select('path,data').eq('user_id',uid).eq('path',path).maybeSingle().then(function(r){if(r.error)throw r.error;return r.data})}
function listCol(path){var pre=path+'/',out=[];
 function page(from){return sb.from(TBL).select('path,data').eq('user_id',uid).like('path',pre.replace(/[\\%_]/g,'\\$&')+'%').order('path').range(from,from+999)
  .then(function(r){if(r.error)throw r.error;out=out.concat(r.data||[]);return(r.data||[]).length===1000?page(from+1000):out})}
 return page(0).then(function(rows){return rows.filter(function(x){return x.path.indexOf('/',pre.length)<0})})}
function touch(path){var parent=path.slice(0,path.lastIndexOf('/'));subs.forEach(function(s){if(s.path===path||(s.col&&s.path===parent))s.last=null})}
function docRef(path){return{path:path,id:path.slice(path.lastIndexOf('/')+1),
 collection:function(n){return colRef(path+'/'+n)},
 set:function(data){return sb.from(TBL).upsert({user_id:uid,path:path,data:JSON.parse(JSON.stringify(data==null?{}:data)),updated_at:new Date().toISOString()},{onConflict:'user_id,path'})
  .then(function(r){if(r.error)throw err(r.error);touch(path)})},
 get:function(){return getDoc(path).then(docSnap)},
 delete:function(){return sb.from(TBL).delete().eq('user_id',uid).eq('path',path).then(function(r){if(r.error)throw err(r.error);touch(path)})},
 onSnapshot:function(cb,ecb){var s={path:path,col:false,cb:cb,ecb:ecb,last:null};subs.push(s);emit(s,true);return function(){subs=subs.filter(function(x){return x!==s})}}}}
function colRef(path){return{path:path,
 doc:function(id){return docRef(path+'/'+id)},
 get:function(){return listCol(path).then(colSnap)},
 onSnapshot:function(cb,ecb){var s={path:path,col:true,cb:cb,ecb:ecb,last:null};subs.push(s);emit(s,true);return function(){subs=subs.filter(function(x){return x!==s})}}}}
var DB={doc:docRef,collection:colRef};

/* ---------- файлы: bucket files/<uid>/… ---------- */
var ASSETS={upload:function(file){
 var ext=((file.name||'').match(/\.([a-z0-9]{1,5})$/i)||[,''])[1].toLowerCase()||(String(file.type).split('/')[1]||'bin').replace('jpeg','jpg');
 var p=uid+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+'.'+ext.replace(/[^a-z0-9]/g,'');
 return sb.storage.from(BUCKET).upload(p,file,{contentType:file.type||'application/octet-stream',upsert:false}).then(function(r){if(r.error)throw err(r.error);
  return sb.storage.from(BUCKET).createSignedUrl(p,TEN_YEARS)}).then(function(r){if(r.error)throw err(r.error);
  return{id:p,url:r.data.signedUrl,sizeBytes:file.size,contentType:file.type}})}};

/* ---------- window.claude ---------- */
window.claude={cloud:'supabase',use:function(name){
 if(name==='db')return ready.then(function(u){return u?DB:null});
 if(name==='user')return ready.then(function(u){return u?{id:function(){return Promise.resolve(u)},email:function(){return Promise.resolve(email)}}:null});
 if(name==='assets')return ready.then(function(u){return u?ASSETS:null});
 return Promise.resolve(null)}};
window.bcCloud={sb:sb,signOut:signOut};

function start(s){if(uid)return;uid=s.user.id;email=s.user.email||'';meta=s.user.user_metadata||{};readyRes(uid);hideGate();paintUser();
 if(!meta.full_name)setTimeout(function(){openProfile(true)},900)}
function local(){readyRes(null);hideGate();paintUser()}
function signOut(){sb.auth.signOut().finally(function(){
 Object.keys(localStorage).forEach(function(k){if(/^bc_/.test(k)&&k!=='bc_ui'&&k!=='bc_lang')localStorage.removeItem(k)});location.replace(location.pathname+'#today');location.reload()})}
sb.auth.onAuthStateChange(function(ev,s){if(ev==='PASSWORD_RECOVERY')showGate('newpass');if(ev==='SIGNED_OUT'&&uid)location.reload()});

/* ---------- экран входа ---------- */
var css='#bcGate{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto;background:radial-gradient(1200px 600px at 10% 0%,#C7DAF5 0%,transparent 60%),radial-gradient(900px 500px at 100% 100%,#F1E3D3 0%,transparent 60%),#E8EDF4;font-family:Onest,Inter,system-ui,sans-serif;color:#14202E}'+
'#bcGate .gc{width:100%;max-width:400px;background:rgba(255,255,255,.72);border:1px solid rgba(255,255,255,.9);border-radius:28px;box-shadow:0 20px 50px rgba(20,32,46,.12);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);padding:30px 26px 22px}'+
'#bcGate .lg{display:flex;align-items:center;gap:12px;margin:0 0 22px}#bcGate .lg b{font:800 19px/1 Manrope,Onest,sans-serif;letter-spacing:.05em}#bcGate .lg small{display:block;font:500 12.5px/1.3 Onest,sans-serif;color:#5E6878;letter-spacing:0;margin-top:4px}'+
'#bcGate h1{font:700 24px/1.2 Onest,sans-serif;margin:0 0 6px}#bcGate p{margin:0 0 18px;color:#5E6878;font-size:14.5px;line-height:1.45}'+
'#bcGate .sg{display:flex;background:rgba(20,32,46,.06);border-radius:999px;padding:4px;margin:0 0 18px}#bcGate .sg button{flex:1;border:0;background:none;border-radius:999px;height:38px;font:600 14px Onest,sans-serif;color:#5E6878;cursor:pointer}#bcGate .sg button[aria-pressed=true]{background:#fff;color:#14202E;box-shadow:0 2px 8px rgba(20,32,46,.08)}'+
'#bcGate label{display:block;font:600 13px Onest,sans-serif;color:#5E6878;margin:0 0 6px}#bcGate input{width:100%;box-sizing:border-box;height:50px;border-radius:14px;border:1px solid #DCE3EC;background:#fff;padding:0 16px;font:500 16px Onest,sans-serif;color:#14202E;margin:0 0 14px;outline:none}#bcGate input:focus{border-color:#2F62E0;box-shadow:0 0 0 3px rgba(47,98,224,.15)}'+
'#bcGate .go{width:100%;height:52px;border:0;border-radius:999px;background:linear-gradient(180deg,#4A7BF0,#2F62E0);color:#fff;font:600 16px Onest,sans-serif;box-shadow:0 10px 22px rgba(44,95,219,.3);cursor:pointer;margin-top:4px}#bcGate .go:disabled{opacity:.6}'+
'#bcGate .lk{display:flex;justify-content:space-between;gap:10px;margin-top:16px;flex-wrap:wrap}#bcGate .lk button{border:0;background:none;color:#2F62E0;font:500 14px Onest,sans-serif;cursor:pointer;padding:6px 0}#bcGate .lk button.mu{color:#5E6878}'+
'#bcGate .ms{border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.4;margin:0 0 14px}#bcGate .ms.e{background:#FDECEE;color:#A3212E}#bcGate .ms.o{background:#E7F5EE;color:#17683F}'+
'#bcGate .ft{margin-top:18px;font-size:12.5px;color:#7A8494;text-align:center;line-height:1.45}'+
'.bcU{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.9);background:rgba(255,255,255,.7);color:#2F62E0;font:700 16px Onest,sans-serif;cursor:pointer;flex:none;box-shadow:0 4px 14px rgba(20,32,46,.06);margin-left:8px;text-transform:uppercase}.bcU.off{color:#5E6878;font-size:13px;width:auto;padding:0 14px;border-radius:999px}'+
'#bcMenu{position:fixed;z-index:9998;top:64px;right:14px;width:270px;background:rgba(255,255,255,.95);border:1px solid #E3E8EF;border-radius:20px;box-shadow:0 18px 40px rgba(20,32,46,.16);padding:16px;font-family:Onest,sans-serif;color:#14202E}#bcMenu b{display:block;font-size:15px;word-break:break-all}#bcMenu small{display:block;color:#5E6878;font-size:13px;margin:4px 0 14px}#bcMenu button{width:100%;height:44px;border-radius:999px;border:1px solid #E3E8EF;background:#fff;font:600 14.5px Onest,sans-serif;color:#C62F3A;cursor:pointer}';
css+='.bcU img{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block}.bcU.ph{padding:0;overflow:hidden}'+
'.bcU .ai{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;overflow:hidden}.bcU .nm{display:none}'+
'@media(min-width:600px){.bcU.wn{width:auto;max-width:300px;padding:0 16px 0 0!important;border-radius:999px;gap:10px;justify-content:flex-start;text-transform:none}.bcU.wn .ai{width:40px;height:40px;flex:none;background:linear-gradient(135deg,#5B7CFA,#4F46E5);color:#fff;font-size:15px;text-transform:uppercase}.bcU.wn.ph .ai{background:none}.bcU.wn .nm{display:block;font:600 14.5px/1 Onest,sans-serif;color:#14202E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px}}'+
'@media(min-width:1400px) and (max-width:1499px){.bcU.wn .nm{max-width:170px}}@media(min-width:1280px) and (max-width:1399px){.bcU.wn .nm{max-width:120px}}@media(min-width:1000px) and (max-width:1279px){.bcU.wn{width:40px;padding:0!important}.bcU.wn .nm{display:none}}'+
'#bcMenu .pf{display:flex;align-items:center;gap:12px;margin:0 0 10px}#bcMenu .av{width:56px;height:56px;border-radius:50%;flex:none;display:grid;place-items:center;background:linear-gradient(135deg,#5B7CFA,#4F46E5);color:#fff;font:700 22px Onest,sans-serif;overflow:hidden}#bcMenu .av img{width:100%;height:100%;object-fit:cover}#bcMenu .pf b{font-size:16px}#bcMenu .pf small{margin:2px 0 0;word-break:break-all}#bcMenu .ed{color:#2F62E0;margin-bottom:8px}'+
'#bcProf{position:fixed;inset:0;z-index:9999;background:rgba(20,32,46,.35);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Onest,sans-serif;color:#14202E}#bcProf .gc{width:100%;max-width:400px;background:#fff;border-radius:26px;padding:24px 22px 18px;box-shadow:0 24px 60px rgba(20,32,46,.25)}#bcProf h2{font:700 21px/1.2 Onest,sans-serif;margin:0 0 4px}#bcProf p{margin:0 0 18px;color:#5E6878;font-size:14px;line-height:1.45}'+
'#bcProf .avb{display:flex;align-items:center;gap:16px;margin:0 0 18px}#bcProf .av{width:84px;height:84px;border-radius:50%;flex:none;display:grid;place-items:center;background:linear-gradient(135deg,#5B7CFA,#4F46E5);color:#fff;font:700 32px Onest,sans-serif;overflow:hidden}#bcProf .av img{width:100%;height:100%;object-fit:cover}'+
'#bcProf .up{display:inline-flex;align-items:center;height:42px;padding:0 16px;border-radius:999px;border:1px solid #DCE3EC;background:#fff;font:600 14px Onest,sans-serif;color:#2F62E0;cursor:pointer}#bcProf .up input{display:none}#bcProf .rm{border:0;background:none;color:#5E6878;font:500 13px Onest,sans-serif;cursor:pointer;display:block;margin-top:6px;padding:0}#bcProf .rm[hidden]{display:none}'+
'#bcProf label.l{display:block;font:600 13px Onest,sans-serif;color:#5E6878;margin:0 0 6px}#bcProf input[type=text]{width:100%;box-sizing:border-box;height:50px;border-radius:14px;border:1px solid #DCE3EC;padding:0 16px;font:500 16px Onest,sans-serif;margin:0 0 16px;outline:none}#bcProf input[type=text]:focus{border-color:#2F62E0;box-shadow:0 0 0 3px rgba(47,98,224,.15)}'+
'#bcProf .row{display:flex;gap:10px}#bcProf .row button{flex:1;height:50px;border-radius:999px;font:600 15px Onest,sans-serif;cursor:pointer}#bcProf .sv{border:0;background:linear-gradient(180deg,#4A7BF0,#2F62E0);color:#fff;box-shadow:0 10px 22px rgba(44,95,219,.3)}#bcProf .cx{border:1px solid #DCE3EC;background:#fff;color:#14202E}#bcProf .ms{font-size:13.5px;color:#A3212E;margin:-6px 0 12px;min-height:0}'+
'.glhi b .bcnm{color:inherit}';
var st=document.createElement('style');st.id='bccloud';st.textContent=css;(document.head||document.documentElement).appendChild(st);

var gate=null,mode='in';
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function mark(){try{if(typeof logo==='function')return logo(40,'#5B4FD6','#3A2F99','#FF8A5C')}catch(e){}
 return '<svg width="40" height="40" viewBox="0 0 40 40"><path d="M20 3 36 14 30 36H10L4 14Z" fill="#5B4FD6"/><path d="M20 3 36 14 30 36H20Z" fill="#3A2F99"/><path d="M20 22 24 36H16Z" fill="#FF8A5C"/></svg>'}
function showGate(m,msg,ok){mode=m||mode;if(!document.body){document.addEventListener('DOMContentLoaded',function(){showGate(m,msg,ok)});return}
 if(!gate){gate=document.createElement('div');gate.id='bcGate';gate.setAttribute('role','dialog');gate.setAttribute('aria-modal','true');gate.setAttribute('aria-label','Вход в Bastion Cipher');document.body.appendChild(gate)}
 var T={in:['Вход','Войдите, чтобы ваши сделки, книги, привычки и фото были на всех устройствах.','Войти'],
  up:['Регистрация','Создайте аккаунт. Мы пришлём письмо, чтобы подтвердить почту.','Создать аккаунт'],
  reset:['Восстановить пароль','Пришлём ссылку на почту, по ней можно задать новый пароль.','Отправить ссылку'],
  newpass:['Новый пароль','Придумайте новый пароль, минимум 8 символов.','Сохранить пароль']}[mode];
 gate.innerHTML='<form class="gc" novalidate><div class="lg">'+mark()+'<div><b>BASTION CIPHER</b><small>Дневник трейдера</small></div></div>'+
  ((mode==='in'||mode==='up')?'<div class="sg"><button type="button" data-m="in" aria-pressed="'+(mode==='in')+'">Вход</button><button type="button" data-m="up" aria-pressed="'+(mode==='up')+'">Регистрация</button></div>':'')+
  '<h1>'+T[0]+'</h1><p>'+T[1]+'</p>'+(msg?'<div class="ms '+(ok?'o':'e')+'" role="status">'+esc(msg)+'</div>':'')+
  (mode==='up'?'<label for="bcN">Имя и фамилия</label><input id="bcN" type="text" autocomplete="name" maxlength="60" required>':'')+
  (mode!=='newpass'?'<label for="bcE">Почта</label><input id="bcE" type="email" autocomplete="email" inputmode="email" required>':'')+
  (mode!=='reset'?'<label for="bcP">Пароль</label><input id="bcP" type="password" minlength="8" autocomplete="'+(mode==='in'?'current-password':'new-password')+'" required>':'')+
  '<button class="go" type="submit">'+T[2]+'</button><div class="lk">'+
  (mode==='in'?'<button type="button" data-m="reset">Забыли пароль?</button>':mode==='up'?'':'<button type="button" data-m="in">← Ко входу</button>')+
  (mode!=='newpass'?'<button type="button" class="mu" data-local>Без входа, только это устройство</button>':'')+'</div>'+
  '<div class="ft">Данные видите только вы. Пароль хранится в зашифрованном виде.</div></form>';
 var f=gate.querySelector('form'),e=gate.querySelector('#bcE');if(e&&gate.dataset.em)e.value=gate.dataset.em;
 setTimeout(function(){var i=gate.querySelector('input');if(i&&matchMedia('(min-width:700px)').matches)i.focus()},50);
 gate.onclick=function(ev){var b=ev.target.closest('button');if(!b)return;if(b.dataset.m){keepEmail();showGate(b.dataset.m)}else if(b.hasAttribute('data-local'))local()};
 f.onsubmit=function(ev){ev.preventDefault();submit(f)}}
function keepEmail(){var e=gate&&gate.querySelector('#bcE');if(e)gate.dataset.em=e.value.trim()}
function hideGate(){if(gate){gate.remove();gate=null}}
function submit(f){var e=f.querySelector('#bcE'),p=f.querySelector('#bcP'),n=f.querySelector('#bcN'),b=f.querySelector('.go'),em=e?e.value.trim():'',pw=p?p.value:'',nm=n?n.value.trim().replace(/\s+/g,' '):'';keepEmail();
 if(n&&nm.length<2)return showGate(mode,'Напишите имя и фамилию.');
 if(e&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em))return showGate(mode,'Проверьте почту: похоже, в адресе ошибка.');
 if(p&&pw.length<8)return showGate(mode,'Пароль должен быть не короче 8 символов.');
 b.disabled=true;b.textContent='Подождите…';var back=location.origin+location.pathname;
 var q=mode==='in'?sb.auth.signInWithPassword({email:em,password:pw})
  :mode==='up'?sb.auth.signUp({email:em,password:pw,options:{emailRedirectTo:back,data:{full_name:nm}}})
  :mode==='reset'?sb.auth.resetPasswordForEmail(em,{redirectTo:back})
  :sb.auth.updateUser({password:pw});
 q.then(function(r){if(r.error)throw r.error;
  if(mode==='up'&&!r.data.session)return showGate('in','Готово! Откройте письмо от Supabase и нажмите ссылку, потом войдите здесь.',true);
  if(mode==='reset')return showGate('in','Ссылка отправлена на '+em+'. Откройте письмо.',true);
  if(mode==='newpass'){toast2('Пароль обновлён');}
  var s=r.data.session||null;if(s)start(s);else sb.auth.getSession().then(function(x){if(x.data.session)start(x.data.session)})})
 .catch(function(x){var m=String(x&&x.message||x);
  m=/Invalid login/i.test(m)?'Неверная почта или пароль.':/not confirmed/i.test(m)?'Почта ещё не подтверждена. Откройте письмо и нажмите ссылку.':/already registered|already been registered/i.test(m)?'Такая почта уже зарегистрирована. Войдите.':/rate limit|too many/i.test(m)?'Слишком много попыток. Подождите немного и попробуйте снова.':/fetch|network/i.test(m)?'Нет интернета. Проверьте связь.':m;
  showGate(mode,m)})}
function toast2(t){try{if(typeof toast==='function')toast(t)}catch(e){}}

/* ---------- профиль: имя + аватар (user_metadata) ---------- */
function nm(){return (meta.full_name||'').trim()}
function initials(){var n=nm();if(n){var w=n.split(' ').filter(Boolean);return ((w[0]||'').charAt(0)+(w[1]||'').charAt(0)).toUpperCase()}return (email||'?').charAt(0).toUpperCase()}
function avHtml(){return meta.avatar_url?'<img src="'+esc(meta.avatar_url)+'" alt="">':esc(initials())}
function paintHi(){var b=document.querySelector('#glHi b');if(!b)return;var n=nm();var base=b.getAttribute('data-base')||b.textContent.split(',')[0];b.setAttribute('data-base',base);var want=n?base+', '+n:base;if(b.textContent!==want)b.textContent=want}
setInterval(paintHi,1500);
function paintUser(){if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',paintUser);return}
 var top=document.querySelector('header.top .topin');if(!top)return;var b=document.getElementById('bcU');
 if(!b){b=document.createElement('button');b.type='button';b.id='bcU';b.className='bcU';top.appendChild(b)}
 if(uid){b.className='bcU'+(meta.avatar_url?' ph':'')+(nm()?' wn':'');b.innerHTML='<span class="ai">'+avHtml()+'</span>'+(nm()?'<span class="nm">'+esc(nm())+'</span>':'');b.setAttribute('aria-label','Профиль: '+(nm()||email));b.title=nm()||email}
 else{b.className='bcU off';b.textContent='Войти';b.setAttribute('aria-label','Войти в аккаунт')}
 paintHi();
 b.onclick=function(){if(!uid){showGate('in');return}var m=document.getElementById('bcMenu');if(m){m.remove();return}
  m=document.createElement('div');m.id='bcMenu';
  m.innerHTML='<div class="pf"><div class="av">'+avHtml()+'</div><div style="min-width:0"><b>'+esc(nm()||'Без имени')+'</b><small>'+esc(email)+'</small></div></div><small>Данные сохраняются в облаке и видны на всех ваших устройствах.</small><button type="button" class="ed">Изменить профиль</button><button type="button" class="lo">Выйти</button>';
  document.body.appendChild(m);m.querySelector('.lo').onclick=signOut;m.querySelector('.ed').onclick=function(){m.remove();openProfile(false)};
  setTimeout(function(){document.addEventListener('click',function c(ev){if(!m.contains(ev.target)&&!b.contains(ev.target)){m.remove();document.removeEventListener('click',c)}})},0)}}
function cropAvatar(file){return new Promise(function(res,rej){var u=URL.createObjectURL(file),im=new Image();
 im.onload=function(){var z=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=400;
  c.getContext('2d').drawImage(im,(im.width-z)/2,(im.height-z)/2,z,z,0,0,400,400);URL.revokeObjectURL(u);c.toBlob(function(bl){bl?res(bl):rej(new Error('img'))},'image/jpeg',.88)};
 im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('img'))};im.src=u})}
function openProfile(first){var old=document.getElementById('bcProf');if(old)old.remove();
 var pend={avatar:meta.avatar||'',avatar_url:meta.avatar_url||''};
 var w=document.createElement('div');w.id='bcProf';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-label','Профиль');
 w.innerHTML='<form class="gc" novalidate><h2>'+(first?'Добро пожаловать!':'Профиль')+'</h2><p>'+(first?'Напишите имя и добавьте фото, так приложение будет вашим.':'Имя и фото видны только вам, в шапке и в приветствии.')+'</p>'+
  '<div class="avb"><div class="av" id="bcPav"></div><div><label class="up">Загрузить фото<input type="file" accept="image/*" id="bcPf"></label><button type="button" class="rm" id="bcPrm">Убрать фото</button></div></div>'+
  '<label class="l" for="bcPn">Имя и фамилия</label><input type="text" id="bcPn" maxlength="60" autocomplete="name" placeholder="Например: Нурсайын Анесов">'+
  '<div class="ms" id="bcPms"></div><div class="row"><button type="button" class="cx">'+(first?'Позже':'Отмена')+'</button><button type="submit" class="sv">Сохранить</button></div></form>';
 document.body.appendChild(w);var n=w.querySelector('#bcPn');n.value=nm();
 function pav(){var a=w.querySelector('#bcPav');a.innerHTML=pend.avatar_url?'<img src="'+esc(pend.avatar_url)+'" alt="Аватар">':esc(initials());w.querySelector('#bcPrm').hidden=!pend.avatar_url}pav();
 w.querySelector('.cx').onclick=function(){w.remove()};
 w.querySelector('#bcPrm').onclick=function(){pend={avatar:'',avatar_url:''};pav()};
 w.querySelector('#bcPf').onchange=function(e){var f=e.target.files[0];e.target.value='';if(!f)return;var lab=w.querySelector('.up');lab.firstChild.textContent='Загрузка…';
  cropAvatar(f).then(function(bl){var p=uid+'/avatar-'+Date.now().toString(36)+'.jpg';
   return sb.storage.from(BUCKET).upload(p,bl,{contentType:'image/jpeg'}).then(function(r){if(r.error)throw r.error;return sb.storage.from(BUCKET).createSignedUrl(p,TEN_YEARS)})
   .then(function(r){if(r.error)throw r.error;pend={avatar:p,avatar_url:r.data.signedUrl};pav()})})
  .catch(function(){w.querySelector('#bcPms').textContent='Не удалось загрузить фото. Попробуйте другое.'})
  .finally(function(){lab.firstChild.textContent='Загрузить фото'})};
 w.querySelector('form').onsubmit=function(ev){ev.preventDefault();var v=n.value.trim().replace(/\s+/g,' ');
  if(v.length<2){w.querySelector('#bcPms').textContent='Напишите имя и фамилию.';return}
  var sv=w.querySelector('.sv');sv.disabled=true;sv.textContent='Сохраняю…';var oldAv=meta.avatar;
  sb.auth.updateUser({data:{full_name:v,avatar:pend.avatar,avatar_url:pend.avatar_url}}).then(function(r){if(r.error)throw r.error;
   meta=(r.data.user&&r.data.user.user_metadata)||meta;if(oldAv&&oldAv!==pend.avatar)sb.storage.from(BUCKET).remove([oldAv]).catch(function(){});
   w.remove();paintUser();toast2('Профиль сохранён')})
  .catch(function(){sv.disabled=false;sv.textContent='Сохранить';w.querySelector('#bcPms').textContent='Не сохранилось. Проверьте интернет.'})};
 setTimeout(function(){if(matchMedia('(min-width:700px)').matches)n.focus()},50)}
window.bcCloud.profile=function(){openProfile(false)};

/* ---------- старт ---------- */
(urlAuth?sb.auth.setSession({access_token:urlAuth.a,refresh_token:urlAuth.r}).then(function(r){return r.data}):sb.auth.getSession().then(function(r){return r.data}))
 .then(function(d){var s=d&&d.session;
  if(urlAuth&&urlAuth.t==='recovery'&&s){uid=null;showGate('newpass');window.__bcPend=s;return}
  if(s)start(s);else showGate('in',urlErr?('Ссылка не сработала: '+urlErr+'. Войдите или запросите письмо снова.'):'')})
 .catch(function(){showGate('in',urlErr||'')});
})();
