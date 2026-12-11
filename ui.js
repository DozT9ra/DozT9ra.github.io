/* --- 9raSmart: one saved session per account, one active pointer on this device --- */
window.S9S=(function(){
  var MAP='pay_sessions',ACT='pay_active',MIR='pay_session';
  function rd(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
  function wr(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function key(s){return String((s&&(s.email||s.key))||'account').toLowerCase()}
  function map(){var m=rd(MAP);if(!m||typeof m!=='object'){m={};var o=rd(MIR);if(o&&o.token){m[key(o)]={token:o.token,email:o.email||key(o),username:o.username||'',role:o.role||'',at:Date.now()};wr(MAP,m);wr(ACT,key(o))}}return m}
  function sync(){var m=map(),o=rd(MIR);if(o&&o.token){var f=false;Object.keys(m).forEach(function(k){if(m[k].token===o.token)f=true});if(!f){m[key(o)]={token:o.token,email:o.email||key(o),username:o.username||'',role:o.role||'',at:Date.now()};wr(MAP,m);wr(ACT,key(o))}}return m}
  function activeKey(){var m=map(),k=rd(ACT);if(k&&m[k])return k;var ks=Object.keys(m);return ks.length?ks[0]:null}
  function active(){var m=map(),k=activeKey();return k&&m[k]?m[k]:null}
  function mirror(){var s=active();wr(MIR,s?{token:s.token,email:s.email,username:s.username||'',role:s.role}:null);return s}
  function list(){var m=map();return Object.keys(m).map(function(k){return {key:k,email:m[k].email||k,username:m[k].username||'',role:m[k].role||'',token:m[k].token}})}
  function clean(){try{sessionStorage.removeItem('9s_ok')}catch(e){}}
  function save(s){if(!s||!s.token)return null;var m=map(),k=key(s);m[k]={token:s.token,email:s.email||k,username:s.username||'',role:s.role||'',at:Date.now()};wr(MAP,m);wr(ACT,k);mirror();clean();return k}
  function setActive(k){var m=map();if(!m[k])return false;wr(ACT,k);mirror();clean();return true}
  function drop(k){var m=map();k=k||activeKey();if(!k||!m[k]){mirror();return false}delete m[k];wr(MAP,Object.keys(m).length?m:null);var ks=Object.keys(m);wr(ACT,ks.length?ks[0]:null);mirror();clean();return true}
  function dropToken(t){var m=map();Object.keys(m).forEach(function(k){if(m[k].token===t)delete m[k]});wr(MAP,Object.keys(m).length?m:null);var ks=Object.keys(m);wr(ACT,ks.length?ks[0]:null);mirror();clean()}
  sync();mirror();
  return {list:list,active:active,activeKey:activeKey,save:save,setActive:setActive,drop:drop,dropToken:dropToken,mirror:mirror};
})();
/* 9raSmart access gate: content pages open only with a valid pupil/teacher session. */
(function(){
  var p=(location.pathname.split('/').pop()||'index.html').toLowerCase();
  var PUBLIC=['index.html','home-preview.html','doroos.html','1-join.html','test.html','directeur.html','teachers.html','page.html','6-admin.html','4-admin.html','hub.html','404.html'];
  if(PUBLIC.indexOf(p)>-1) return;
  var de=document.documentElement;
  de.style.visibility='hidden';
  var U='https://gcsopaaztaksghkaoqvm.supabase.co',K='sb_publishable_yh-wYfzGW120dnYZm9Bj3Q_OxOIYHjU';
  function out(){try{sessionStorage.removeItem('9s_ok')}catch(e){} location.replace('./doroos.html')}
  function show(){de.style.visibility=''}
  var s=null;try{s=(window.S9S&&S9S.active())||JSON.parse(localStorage.getItem('pay_session')||'null')}catch(e){}
  if(!s||!s.token){out();return}
  try{var ok=JSON.parse(sessionStorage.getItem('9s_ok')||'null');if(ok&&ok.t===s.token&&Date.now()-ok.at<600000){show();return}}catch(e){}
  fetch(U+'/rest/v1/rpc/my_lessons',{method:'POST',headers:{'Content-Type':'application/json','apikey':K,'Authorization':'Bearer '+K,'Content-Profile':'pay','Accept-Profile':'pay'},body:JSON.stringify({p_token:s.token})})
   .then(function(r){return r.json()})
   .then(function(d){
     if(d&&d.ok){try{sessionStorage.setItem('9s_ok',JSON.stringify({t:s.token,at:Date.now()}))}catch(e){} show()}
     else{try{if(window.S9S)S9S.dropToken(s.token);else localStorage.removeItem('pay_session')}catch(e){} out()}
   })
   .catch(function(){out()});
  setTimeout(function(){if(de.style.visibility==='hidden')out()},8000);
})();

(function(){var d=document;if(d.getElementById('s9p'))return;
var css=[
'body[dir=ltr],html[lang=fr] body{font-family:Cairo,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}',
/* chunky buttons */
'.btn.p,.hb1,#b1{box-shadow:0 5px 0 #b45a02,0 12px 20px rgba(223,113,2,.22)!important;transition:transform .08s,box-shadow .08s}',
'.btn.p:active,.hb1:active,#b1:active{transform:translateY(4px);box-shadow:0 1px 0 #b45a02!important}',
'.btn.s,.hb2,#b2{box-shadow:0 4px 0 #e6d3b5!important;transition:transform .08s,box-shadow .08s}',
'.btn.s:active,.hb2:active,#b2:active{transform:translateY(3px);box-shadow:0 1px 0 #e6d3b5!important}',
/* headline highlight */
'h1 em{font-style:normal;background:linear-gradient(transparent 68%,#f8dcb8 68%);padding:0 4px;border-radius:4px}',
/* pills */
'.qb a{border-bottom:3px solid #06204f;transition:transform .08s}.qb a:active{transform:translateY(2px)}',
'.badge,.hbadge{box-shadow:0 3px 0 #ece3cb}',
/* cards */
'.blk,.sec{border-radius:24px!important;box-shadow:0 8px 24px rgba(11,42,107,.07)!important}',
'.opt{transition:transform .1s,box-shadow .1s}',
/* hub level cards */
'a.opt,button.opt{border-radius:20px;border-bottom-width:3px;box-shadow:0 4px 14px rgba(11,42,107,.05)}',
/* qcm pages */
'header{position:relative;overflow:hidden}header::before{content:"";position:absolute;inset-inline-end:-40px;top:-50px;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.08);pointer-events:none}header::after{content:"";position:absolute;inset-inline-end:40px;bottom:-60px;width:90px;height:90px;border-radius:50%;background:rgba(223,113,2,.25);pointer-events:none}',
'.q{border-radius:20px;box-shadow:0 4px 14px rgba(11,42,107,.06)}',
'.q .opt,.q .o{border:1.5px solid #e3e8f1;border-bottom-width:3px;border-radius:14px;padding:11px 14px;background:#fff}',
'.q .opt:not(:disabled):active,.q .o:active{transform:translateY(2px)}',
'.acts button{border-bottom-width:3px;border-radius:14px}.tabs button{border-radius:14px;border-bottom-width:3px}',
'.score .badge{box-shadow:0 3px 0 #001a47}',
/* lab cards */
'.c{display:flex!important;align-items:center;gap:12px;border-radius:20px!important;border-bottom:3px solid #dbe4f5!important;transition:transform .1s}.c:active{transform:translateY(2px)}.c i{flex:none;width:46px;height:46px;border-radius:14px;background:#eef3ff;display:flex!important;align-items:center;justify-content:center}.c b{font-size:15px!important;line-height:1.45}',
/* fab */
'#s9wa{position:fixed;right:14px;bottom:16px;z-index:99998;width:56px;height:56px;border-radius:50%;background:#25d366;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #1a9c4c,0 10px 20px rgba(0,0,0,.2);text-decoration:none}#s9wa:active{transform:translateY(3px);box-shadow:0 1px 0 #1a9c4c}#s9wa svg{width:30px;height:30px;fill:#fff}',
/* director card */
'.pdc{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #e2e8f4;border-bottom-width:3px;border-radius:18px;padding:10px 14px;margin:0 auto 14px;max-width:360px;box-shadow:0 4px 14px rgba(11,42,107,.06);color:#0f1b3a;text-decoration:none;transition:transform .1s}',
'.pdc:active{transform:translateY(2px)}',
'.pdc img{width:52px;height:52px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 2.5px #DF7102;flex:none}',
'.pdc .pdt{flex:1;min-width:0;text-align:start}',
'.pdc .pdt i{display:block;font-size:12px;color:#8a93a8;font-weight:600}',
'.pdc .pdt b{display:block;font-size:15.5px;color:#012D76}',
'.pdc .pdl2{display:flex;align-items:center;gap:3px;color:#DF7102;font-size:13px;font-weight:700;flex:none}',
'[dir=rtl] .pdc .pdl2 svg{transform:scaleX(-1)}',
'html[data-t=dark] .pdc{background:#18233a;border-color:#2c3a58}',
'#s9pd{margin:14px auto 4px}',
/* level tabs */
'.lvt{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:4px 16px 2px}',
'.lvt a{background:#fff;border:1px solid #e2e8f4;border-bottom-width:3px;border-radius:999px;padding:8px 18px;color:#012D76;font-weight:700;font-size:14.5px;text-decoration:none;transition:transform .1s}',
'.lvt a:active{transform:translateY(2px)}',
'html[data-t=dark] .lvt a{background:#18233a;border-color:#2c3a58;color:#cfe0ff}',
'.tlink{display:block;text-align:center;margin-top:12px;color:#5b6785;font-size:13.5px;font-weight:700;text-decoration:none}',
'.tlink u{text-decoration:underline}',
/* feature cards */
'.fcg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}',
'.fc{background:#fff;border:1px solid #e3e8f1;border-bottom-width:3px;border-radius:16px;padding:13px 12px;text-decoration:none;color:inherit;display:block;transition:transform .1s}',
'.fc:active{transform:translateY(2px)}',
'.fc .fi{width:42px;height:42px;border-radius:13px;background:#eef3ff;display:flex;align-items:center;justify-content:center;font-size:20px}',
'.fc b{display:block;color:#012D76;font-size:14.5px;margin:8px 0 2px}',
'.fc small{color:#5b6785;font-size:12.5px;line-height:1.5;display:block}',
'html[data-t=dark] .fc{background:#18233a;border-color:#2c3a58}',
'html[data-t=dark] .fc b{color:#cfe0ff}',
/* lessons sample */
'.sls .slh{display:flex;align-items:center;justify-content:space-between;gap:8px}',
'.sls .slh b{color:#012D76;font-size:16px}',
'.sls .sln{background:#e8f6ee;color:#12703c;border-radius:999px;padding:3px 11px;font-size:12.5px;font-weight:700;flex:none}',
'.sls a.sl{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #e3e8f1;border-radius:14px;padding:11px 13px;margin-top:8px;text-decoration:none;color:#13203b;font-weight:600;font-size:14px;transition:transform .1s}',
'.sls a.sl:active{transform:translateY(2px)}',
'.sls a.sl .ck{margin-inline-start:auto;flex:none}',
'.sls a.all{justify-content:center;color:#DF7102;font-weight:700;border-style:dashed}',
'html[data-t=dark] .sls a.sl{background:#18233a;border-color:#2c3a58;color:#e8eefb}',
/* big CTA card */
'.cta2{position:relative;overflow:hidden;background:linear-gradient(135deg,#012D76,#0a4aa8);border-radius:26px;color:#fff;text-align:center;padding:26px 18px 22px;margin:18px 16px}',
'.cta2::before{content:"";position:absolute;inset-inline-end:-40px;top:-50px;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.08)}',
'.cta2::after{content:"";position:absolute;inset-inline-start:-30px;bottom:-60px;width:120px;height:120px;border-radius:50%;background:rgba(223,113,2,.25)}',
'.cta2 img{width:84px;height:84px;border-radius:50%;background:#fff;padding:6px;box-shadow:0 6px 16px rgba(0,0,0,.25)}',
'.cta2 .pill{position:relative;display:inline-block;background:rgba(255,255,255,.16);border-radius:999px;padding:4px 14px;font-size:12.5px;font-weight:700;margin-top:12px}',
'.cta2 h2{position:relative;font-size:24px;margin:8px 0 6px;color:#fff}',
'.cta2 p{position:relative;opacity:.92;font-size:14.5px;margin:0 0 14px}',
'.cta2 .chips{position:relative;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px}',
'.cta2 .chips span{background:rgba(255,255,255,.14);border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:600}',
/* rich footer */
'.ftr{background:#012D76;color:#dce6f7;margin:26px 0 0;padding:24px 18px 20px;border-radius:26px 26px 0 0}',
'.ftr .fr1{display:flex;align-items:center;gap:10px;margin-bottom:16px}',
'.ftr .fr1 img{width:40px;height:40px;border-radius:50%;background:#fff;padding:3px}',
'.ftr .fr1 b{color:#fff;font-size:18px}',
'.ftr .fr1 .wa2{margin-inline-start:auto;width:44px;height:44px;border-radius:50%;background:#25d366;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 #1a9c4c;flex:none}',
'.ftr .fr1 .wa2 svg{width:24px;height:24px;fill:#fff}',
'.ftr .cols{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px}',
'.ftr h4{color:#fff;font-size:14px;margin:8px 0 4px}',
'.ftr a.fl{display:block;color:#c9d6ee;text-decoration:none;font-size:13.5px;padding:4px 0}',
'.ftr .fin{border-top:1px solid rgba(255,255,255,.15);margin-top:16px;padding-top:12px;font-size:12.5px;color:#9fb2d4;text-align:center}',
'.ftr .fin .crew{display:block;margin-top:5px;color:#8ba0c6}',
/* desktop layout */
'@media (min-width:960px) and (hover:hover) and (pointer:fine){'
+'.wrap{max-width:1080px}'
+'header.top{max-width:1080px;text-align:start;padding:46px 28px 0;min-height:620px}'
+'header.top .pdc{margin-inline:0}'
+'header.top .qb{justify-content:flex-start;gap:10px}'
+'header.top .divider{display:none}'
+'header.top img.art{position:absolute;top:60px;inset-inline-end:8px;width:min(46%,500px);margin:0;border-radius:20px}'
+'header.top h1,header.top .sub{max-width:52%;text-align:start;margin-inline:0}'
+'header.top .cta{max-width:52%;margin:20px 0 0;flex-direction:row;flex-wrap:wrap}'
+'header.top .cta .btn{flex:none;width:auto;padding-inline:26px}'
+'.lvt{max-width:1080px}'
+'main.list{max-width:1080px;margin:0 auto}'
+'.blk,.sec{max-width:1024px;margin:26px auto 0;padding:22px 26px}'
+'.fcg{grid-template-columns:repeat(4,1fr)}'
+'.cta2{max-width:1024px;margin:26px auto 0;padding:34px 26px 30px}'
+'.end{max-width:1024px}'
+'.ftr{border-radius:0;margin-top:44px;padding:30px 24px 24px}'
+'.ftr .fr1,.ftr .cols,.ftr .fin{max-width:1080px;margin-inline:auto}'
+'.ftr .cols{grid-template-columns:repeat(3,1fr)}'
+'.menu{grid-template-columns:1fr 1fr}'
+'.cards{grid-template-columns:repeat(3,1fr);max-width:1080px;margin-inline:auto}'
+'main{max-width:920px;margin-inline:auto}'
+'#s9wa{right:26px;bottom:26px}'
+'}'
].join('\n');
var s=d.createElement('style');s.id='s9p';s.textContent=css;(d.head||d.documentElement).appendChild(s);
var p=location.pathname;
if(/(^\/$|\/index\.html$|hub\.html$|teachers\.html$|1-join\.html$)/.test(p)){
 function mk(){var a=d.createElement('a');a.id='s9wa';a.href='https://wa.me/212693929716';a.target='_blank';a.rel='noopener';
  a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.3.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4 0 .2 0 .8-.2 1.4z"/></svg>';
  function lab(){a.setAttribute('aria-label',d.documentElement.lang=='fr'?'Demander un code sur WhatsApp':'طلب كود عبر واتساب');a.title=a.getAttribute('aria-label')}
  lab();new MutationObserver(lab).observe(d.documentElement,{attributes:true,attributeFilter:['lang']});d.body.appendChild(a)}
 if(d.body)mk();else d.addEventListener('DOMContentLoaded',mk)}
if(/hub\.html$/.test(p)){
 var tries=0;
 function hd(){var t=d.getElementById('s9pd');if(t)return;var w=d.querySelector('.wrap');if(!w){if(++tries<15)return setTimeout(hd,400);return}
  var a=d.createElement('div');a.id='s9pd';a.className='pdc';
  a.innerHTML='<img src="./ayoub.jpg" alt="أيوب بنعبيد" width="52" height="52"><span class="pdt"><i>مدير المشروع</i><b>أيوب بنعبيد</b></span><span class="pdl2"><i>كلمة المدير</i><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  w.parentNode.insertBefore(a,w)}
 if(d.readyState=='loading')d.addEventListener('DOMContentLoaded',function(){setTimeout(hd,300)});else setTimeout(hd,300)}
})();
(function(){var d=document,r=d.documentElement;if(d.getElementById("bd"))return;
var s=d.createElement("style");s.textContent='html[data-t=dark]{filter:invert(1) hue-rotate(180deg);background:#fff}html[data-t=dark] img,html[data-t=dark] video,html[data-t=dark] canvas,html[data-t=dark] iframe{filter:invert(1) hue-rotate(180deg)}#nbtn{position:fixed;bottom:12px;left:12px;z-index:99999;width:34px;height:34px;border-radius:50%;border:1px solid #c9a24b;background:#fff;color:#0b2a6b;font:700 16px system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.2);opacity:.9;padding:0;line-height:1}';
d.head.appendChild(s);
function th(t){if(t=="dark")r.setAttribute("data-t","dark");else r.removeAttribute("data-t");b.textContent=t=="dark"?"\u2600":"\u263E";try{localStorage.setItem("9s_theme",t)}catch(e){}}
var b=d.createElement("button");b.id="nbtn";b.type="button";b.setAttribute("aria-label","Mode nuit / الوضع الليلي");b.onclick=function(){th(r.getAttribute("data-t")=="dark"?"light":"dark")};
function add(){d.body.appendChild(b);var t;try{t=localStorage.getItem("9s_theme")}catch(e){}th(t=="dark"?"dark":"light")}
if(d.body)add();else d.addEventListener("DOMContentLoaded",add)})();

(function(){var d=document;function go(){var g=d.getElementById("langs");if(!g)return;var ar=/اللغة العربية|التربية الإسلامية|الفلسفة|الاجتماعيات/.test(d.title);var p;try{p=localStorage.getItem("9s_lang")}catch(e){}
var want=ar?"ar":(p=="ar"||p=="da"?"ar":"fr");var cur=d.documentElement.lang;var b=g.querySelector('[data-l="'+want+'"]');if(b&&cur!=want)b.click();
if(!ar)g.addEventListener("click",function(e){var l=e.target&&e.target.dataset&&e.target.dataset.l;if(l)try{localStorage.setItem("9s_lang",l)}catch(x){}})}
if(d.readyState=="loading")d.addEventListener("DOMContentLoaded",function(){setTimeout(go,0)});else setTimeout(go,0)})();

;(function(){var s=document.createElement("script");s.src="./nav.js?v=9n6";document.head.appendChild(s)})();
;(function(){var d=document;function go(){var t=d.title;if(/Math[ée]matiques|Physique-Chimie|رياضيات/.test(t)&&!/primaire|ابتدائي|Concours/i.test(t)){var s=d.createElement("script");s.src="./calc.js?v=1";d.head.appendChild(s)}}if(d.readyState=="loading")d.addEventListener("DOMContentLoaded",go);else go()})();
;(function(){var d=document;if(!d.querySelector('link[href*="moroc.css"]')){var l=d.createElement("link");l.rel="stylesheet";l.href="./moroc.css?v=6";d.head.appendChild(l)}})();

/* --- doroos.html: several accounts on one device, one active at a time --- */
(function(){
  function byId(id){return document.getElementById(id)}
  window.sess=function(){try{return window.S9S.active()}catch(e){return null}};
  window.saveSess=function(s){try{window.S9S.save(s)}catch(e){} setTimeout(paint,60)};
  window.logout=function(){
    var s=null;try{s=window.S9S.active()}catch(e){}
    var done=false;
    function fin(){if(done)return;done=true;try{window.S9S.drop()}catch(e){} location.reload()}
    if(s&&s.token){
      try{
        fetch('https://gcsopaaztaksghkaoqvm.supabase.co/rest/v1/rpc/revoke_session',{method:'POST',headers:{'Content-Type':'application/json','apikey':'sb_publishable_yh-wYfzGW120dnYZm9Bj3Q_OxOIYHjU','Authorization':'Bearer sb_publishable_yh-wYfzGW120dnYZm9Bj3Q_OxOIYHjU','Content-Profile':'pay','Accept-Profile':'pay'},body:JSON.stringify({p_token:s.token})}).then(fin,fin);
        setTimeout(fin,3000);return;
      }catch(e){}
    }
    fin();
  };
  function addOpen(){
    var c=byId('loginCard'); if(!c) return;
    c.style.display='block';
    var e=byId('email'),k=byId('code'),m=byId('loginMsg');
    if(e)e.value=''; if(k)k.value=''; if(m)m.textContent='';
    try{c.scrollIntoView({behavior:'smooth',block:'center'})}catch(x){}
    if(e)setTimeout(function(){try{e.focus()}catch(x){}},450);
  }
  window.addAccount=addOpen;
  function paint(){
    var o=byId('outBtn'); if(!o) return;
    var b=byId('swBtn');
    if(!b){b=document.createElement('button');b.id='swBtn';b.type='button';b.className='out';b.textContent='⇄';
      b.title='تبديل الحساب / Changer de compte';b.onclick=function(){swOpen()};o.parentNode.insertBefore(b,o)}
    var a=byId('addBtn');
    if(!a){a=document.createElement('button');a.id='addBtn';a.type='button';a.className='out';a.textContent='+';
      a.title='إضافة حساب / Ajouter un compte';a.onclick=addOpen;o.parentNode.insertBefore(a,o)}
    var n=0;try{n=window.S9S.list().length}catch(e){}
    b.style.display=n>1?'':'none';
    a.style.display=(o.style.display!=='none')?'':'none';
  }
  window.paintSwitcher=paint;
  function swOpen(){
    var L=[];try{L=window.S9S.list()}catch(e){}
    if(L.length<2)return;
    var cur=null;try{cur=window.S9S.activeKey()}catch(e){}
    var o=document.createElement('div');
    o.style.cssText='position:fixed;inset:0;background:rgba(11,42,107,.45);z-index:99999;display:flex;align-items:flex-end;justify-content:center';
    var h='<div style="background:#fff;border-radius:22px 22px 0 0;width:100%;max-width:520px;padding:18px 16px 26px;direction:rtl;font-family:Cairo,system-ui,sans-serif">'
      +'<b style="display:block;margin-bottom:4px;color:#0b2a6b;font-size:16px">تبديل الحساب</b>'
      +'<small style="display:block;margin-bottom:12px;color:#5b6b88">Changer de compte</small>';
    L.forEach(function(x){
      h+='<button type="button" data-k="'+x.key+'" style="display:flex;width:100%;align-items:center;gap:10px;background:'+(x.key===cur?'#eef3ff':'#fff')+';border:1px solid #e1e9f7;border-radius:14px;padding:12px;margin-bottom:8px;font:inherit;text-align:right;cursor:pointer">'
        +'<span style="flex:1;min-width:0"><b style="display:block;color:#0b2a6b;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+(x.username||x.email)+'</b>'
        +'<small style="color:#5b6b88">'+(x.role==='teacher'?'أستاذ · enseignant':'تلميذ · élève')+'</small></span>'
        +(x.key===cur?'<span style="color:#1a56c4;font-weight:800">✓</span>':'<span style="color:#b9c6dd;font-weight:800">›</span>')+'</button>';
    });
    h+='<button type="button" id="swAdd" style="width:100%;background:#fff;border:1px dashed #c7d6ee;border-radius:14px;padding:12px;margin-bottom:8px;font:inherit;color:#1a56c4;cursor:pointer">＋ إضافة حساب · Ajouter un compte</button>';
    h+='<button type="button" id="swX" style="width:100%;background:none;border:0;color:#5b6b88;font:inherit;padding:12px;cursor:pointer">إغلاق · Fermer</button></div>';
    o.innerHTML=h;document.body.appendChild(o);
    o.querySelectorAll('button[data-k]').forEach(function(btn){btn.onclick=function(){try{window.S9S.setActive(btn.getAttribute('data-k'))}catch(e){} location.reload()}});
    var xa=o.querySelector('#swAdd');if(xa)xa.onclick=function(){o.remove();addOpen()};
    var xx=o.querySelector('#swX');if(xx)xx.onclick=function(){o.remove()};
  }
  function start(){
    if(!byId('outBtn'))return;
    paint();setTimeout(paint,600);setTimeout(paint,1600);setTimeout(paint,3000);
    var o=byId('outBtn');
    if(o&&o.parentNode){try{new MutationObserver(function(){paint()}).observe(o.parentNode,{attributes:true,childList:true})}catch(e){}}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
;(function(){try{var s=document.createElement("style");s.textContent=".top .brand{display:inline-flex;align-items:center;gap:7px;background:#fff;border-radius:999px;padding:3px 4px 3px 12px;color:#0b2a6b;text-decoration:none;font-weight:800}.top .brand img{height:30px;width:30px;border-radius:50%;background:transparent;padding:0}";document.head.appendChild(s)}catch(e){}})();
