(function(){
if(document.getElementById('n9nav'))return;
if(/snap|scratch/i.test(location.pathname))return;
if(/\/(index\.html)?$/.test(location.pathname))return;
var WA='https://wa.me/212693929716';
var S={
fr:{home:'Accueil',p:'Primaire',m:'Collège',h:'Lycée',lg:'Langues',pg:'Programmation',lab:'Laboratoire',t:'Espace enseignants',d:'Connexion',st:'Élève',te:'Enseignant',dir:'Mot du directeur',co:'Connexion',ins:'Inscription',srch:'Rechercher une leçon ...',go:'Chercher',lvl:'Niveaux',more:'Pages',ct:'Contact',av:'Avis des utilisateurs',menu:'Menu',dark:'Mode nuit'},
ar:{home:'الرئيسية',p:'الابتدائي',m:'الإعدادي',h:'الثانوي',lg:'اللغات',pg:'البرمجة',lab:'المختبر',t:'فضاء الأساتذة',d:'الدخول',st:'تلميذ',te:'أستاذ',dir:'كلمة المدير',co:'لدي كود',ins:'اطلب كودك',srch:'قلب على درس ...',go:'قلب',lvl:'المستويات',more:'صفحات',ct:'تواصل معنا',av:'آراء المستخدمين',menu:'القائمة',dark:'الوضع الليلي'}};
function cur(){return document.documentElement.lang=='fr'?'fr':'ar'}
var css='#n9nav{position:sticky;top:0;z-index:999;background:#fff;box-shadow:0 2px 14px rgba(11,42,107,.08);font-family:Cairo,system-ui,sans-serif;direction:inherit}'
+'#n9nav *{box-sizing:border-box}'
+'.n9bar{max-width:1160px;margin:0 auto;display:flex;align-items:center;gap:18px;padding:8px 16px}'
+'.n9lg{display:flex;align-items:center;gap:8px;text-decoration:none;color:#0b2a6b;font-size:19px}'
+'.n9lg img{border-radius:50%}'
+'.n9bg{display:block;background:none;border:0;font-size:26px;color:#0b2a6b;cursor:pointer;margin-inline-start:auto;line-height:1;padding:4px 6px}'
+'.n9pnl{border-top:1px solid #e7ecf5;padding:14px 16px 16px;display:none;max-width:1160px;margin:0 auto}'
+'.n9pnl.on{display:block}'
+'.n9btns{display:flex;gap:10px;margin-bottom:12px;background:#0b2a6b;padding:10px;border-radius:18px}'
+'.n9btns a{flex:1;text-align:center;text-decoration:none;font-weight:800;font-size:15px;padding:13px;border-radius:12px}'
+'.n9btns .n9co2{background:#0b2a6b;color:#fff;border:2px solid #7fb3f0}'
+'.n9btns .n9ins2{background:#7fb3f0;color:#0b2a6b}'
+'.n9f{display:flex;gap:8px;margin-bottom:10px}'
+'.n9f input{flex:1;padding:11px 14px;border:2px solid #d7e0f0;border-radius:12px;font-family:inherit;font-size:15px}'
+'.n9f button{background:#f97316;color:#fff;border:0;border-radius:12px;width:52px;display:flex;align-items:center;justify-content:center;cursor:pointer}'
+'.n9tg{display:flex;gap:8px;margin-bottom:10px;align-items:stretch}'
+'.n9tg button{flex:1;height:44px;padding:0;display:flex;align-items:center;justify-content:center;border:2px solid #d7e0f0;border-radius:12px;background:#fff;font-family:system-ui,"Segoe UI",Tahoma,sans-serif;font-weight:700;font-size:17px;line-height:1;color:#12357a;cursor:pointer;overflow:visible}'
+'.n9tg button.on{background:#f97316;border-color:#f97316;color:#fff}'
+'#n9nav details{border-bottom:1px solid #eef2f9}'
+'#n9nav summary{cursor:pointer;font-weight:800;color:#0b2a6b;padding:12px 4px;list-style:none;display:flex;justify-content:space-between;align-items:center;font-size:15.5px}'
+'#n9nav summary::after{content:"⌄";font-size:18px;color:#f97316}'
+'#n9nav details[open] summary::after{transform:rotate(180deg)}'
+'#n9nav details a{display:block;padding:9px 14px;color:#12357a;text-decoration:none;font-weight:600;font-size:14.5px}';
function setLang(l){
 try{localStorage.setItem('9s_lang',l)}catch(x){}
 var b=document.querySelector('[data-l="'+l+'"]');
 if(b){b.click();return}
 location.reload();
}
function setTheme(t){
 var r=document.documentElement;
 if(t=='dark')r.setAttribute('data-t','dark');else r.removeAttribute('data-t');
 try{localStorage.setItem('9s_theme',t)}catch(x){}
 var n=document.getElementById('nbtn');if(n)n.textContent=t=='dark'?'\u2600':'\u263E';
 render(document.getElementById('n9nav'));
}
function render(h){
 var t=S[cur()];
 var p=h.querySelector('.n9pnl');
 var lg='fr';try{lg=localStorage.getItem('9s_lang')||'fr'}catch(x){}
 var th='light';try{th=localStorage.getItem('9s_theme')||'light'}catch(x){}
 p.innerHTML='<div class="n9btns"><a class="n9co2" href="./1-join.html">'+t.co+'</a><a class="n9ins2" href="'+WA+'" target="_blank" rel="noopener">'+t.ins+'</a></div>'
 +'<form class="n9f" action="./index.html" method="get"><input name="q" type="search" placeholder="'+t.srch+'" aria-label="'+t.srch+'"><button type="submit" aria-label="'+t.go+'"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></button></form>'
 +'<div class="n9tg"><button type="button" data-sl="ar" class="'+(lg=='ar'?'on':'')+'">ع</button><button type="button" data-sl="da" class="'+(lg=='da'?'on':'')+'">دج</button><button type="button" data-sl="fr" class="'+(lg=='fr'?'on':'')+'" style="font-size:15px">FR</button><button type="button" data-st="1" aria-label="'+t.dark+'" title="'+t.dark+'">'+(th=='dark'?'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/></svg>':'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>')+'</button></div>'
 +'<details><summary>'+t.d+'</summary><a href="./doroos.html">'+t.st+'</a><a href="./teachers.html">'+t.te+'</a></details>'
 +'<details><summary>'+t.lvl+'</summary><a href="./hub.html#p">'+t.p+'</a><a href="./hub.html#m">'+t.m+'</a><a href="./hub.html#h">'+t.h+'</a></details>'
 +'<details><summary>'+t.lg+'</summary><a href="./learn/">'+t.lg+'</a></details>'
 +'<details><summary>'+t.pg+'</summary><a href="./prog.html">'+t.pg+'</a></details>'
 +'<details><summary>'+t.more+'</summary><a href="./lab.html">'+t.lab+'</a><a href="./directeur.html">'+t.dir+'</a><a href="./index.html#reviews">'+t.av+'</a><a href="./index.html#contact">'+t.ct+'</a><a href="'+WA+'" target="_blank" rel="noopener">WhatsApp</a></details>';
 h.querySelector('.n9bg').setAttribute('aria-label',t.menu);
 p.querySelectorAll('[data-sl]').forEach(function(b){b.onclick=function(){setLang(b.getAttribute('data-sl'))}});
 p.querySelector('[data-st]').onclick=function(){var r=document.documentElement;setTheme(r.getAttribute('data-t')=='dark'?'light':'dark')};
}
function init(){
 var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 var h=document.createElement('header');h.id='n9nav';
 h.innerHTML='<div class="n9bar"><a class="n9lg" href="./index.html"><img src="./3-owl192.png" alt="9raSmart" width="34" height="34"><b>9raSmart</b></a><button class="n9bg" type="button" aria-expanded="false">☰</button></div><div class="n9pnl"></div>';
 document.body.insertBefore(h,document.body.firstChild);
 render(h);
 h.querySelector('.n9bg').addEventListener('click',function(){var p=h.querySelector('.n9pnl');var on=p.classList.toggle('on');this.setAttribute('aria-expanded',on?'true':'false');this.textContent=on?'✕':'☰'});
 new MutationObserver(function(){render(h)}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
if(document.body)init();else document.addEventListener('DOMContentLoaded',init);
})();
