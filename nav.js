(function(){
if(document.getElementById('n9nav'))return;
if(/snap|scratch/i.test(location.pathname))return;
var WA='https://wa.me/212693929716';
var S={
fr:{home:'Accueil',p:'Primaire',m:'Collège',h:'Lycée',lg:'Langues',lab:'Laboratoire',t:'Espace enseignants',dir:'Mot du directeur',co:'Connexion',ins:'Inscription',srch:'Rechercher une leçon ...',go:'Chercher',lvl:'Niveaux',more:'Pages',ct:'Contact WhatsApp',menu:'Menu'},
ar:{home:'الرئيسية',p:'الابتدائي',m:'الإعدادي',h:'الثانوي',lg:'اللغات',lab:'المختبر',t:'فضاء الأساتذة',dir:'كلمة المدير',co:'عندي كود',ins:'اطلب كودك',srch:'قلب على درس ...',go:'قلب',lvl:'المستويات',more:'صفحات',ct:'تواصل واتساب',menu:'القائمة'}};
function cur(){return document.documentElement.lang=='fr'?'fr':'ar'}
var css='#n9nav{position:sticky;top:0;z-index:999;background:#fff;box-shadow:0 2px 14px rgba(11,42,107,.08);font-family:Cairo,system-ui,sans-serif;direction:inherit}'
+'#n9nav *{box-sizing:border-box}'
+'.n9bar{max-width:1160px;margin:0 auto;display:flex;align-items:center;gap:18px;padding:8px 16px}'
+'.n9lg{display:flex;align-items:center;gap:8px;text-decoration:none;color:#0b2a6b;font-size:19px}'
+'.n9lg img{border-radius:50%}'
+'.n9links{display:flex;gap:14px;flex:1;justify-content:center;flex-wrap:wrap}'
+'.n9links a{color:#12357a;text-decoration:none;font-weight:700;font-size:14.5px;white-space:nowrap}'
+'.n9links a:hover{color:#f97316}'
+'.n9cta{display:flex;gap:8px}'
+'.n9co,.n9ins{text-decoration:none;font-weight:800;font-size:14px;padding:7px 14px;border-radius:999px;white-space:nowrap}'
+'.n9co{color:#0b2a6b;border:2px solid #0b2a6b}'
+'.n9ins{background:#f97316;color:#fff;box-shadow:0 3px 0 #c2410c}'
+'.n9bg{display:none;background:none;border:0;font-size:26px;color:#0b2a6b;cursor:pointer;margin-inline-start:auto}'
+'.n9pnl{border-top:1px solid #e7ecf5;padding:12px 16px 16px;display:none}'
+'.n9pnl.on{display:block}'
+'.n9btns{display:flex;gap:10px;margin-bottom:12px}'
+'.n9btns a{flex:1;text-align:center;text-decoration:none;font-weight:800;font-size:15px;padding:12px;border-radius:14px}'
+'.n9btns .n9co2{background:#0b2a6b;color:#fff}'
+'.n9btns .n9ins2{background:#7fb3f0;color:#0b2a6b}'
+'.n9f{display:flex;gap:8px;margin-bottom:10px}'
+'.n9f input{flex:1;padding:11px 14px;border:2px solid #d7e0f0;border-radius:12px;font-family:inherit;font-size:15px}'
+'.n9f button{background:#f97316;color:#fff;border:0;border-radius:12px;padding:0 18px;font-size:17px;cursor:pointer}'
+'#n9nav details{border-bottom:1px solid #eef2f9}'
+'#n9nav summary{cursor:pointer;font-weight:800;color:#0b2a6b;padding:12px 4px;list-style:none;display:flex;justify-content:space-between;align-items:center;font-size:15.5px}'
+'#n9nav summary::after{content:"⌄";font-size:18px;color:#f97316}'
+'#n9nav details[open] summary::after{transform:rotate(180deg)}'
+'#n9nav details a{display:block;padding:9px 14px;color:#12357a;text-decoration:none;font-weight:600;font-size:14.5px}'
+'@media(max-width:940px){.n9links,.n9cta{display:none}.n9bg{display:block}}'
+'@media(min-width:941px){.n9pnl{display:none!important}}';
function render(h){
 var t=S[cur()];
 h.querySelector('.n9links').innerHTML='<a href="./index.html">'+t.home+'</a><a href="./hub.html#p">'+t.p+'</a><a href="./hub.html#m">'+t.m+'</a><a href="./hub.html#h">'+t.h+'</a><a href="./learn/">'+t.lg+'</a><a href="./lab.html">'+t.lab+'</a><a href="./teachers.html">'+t.t+'</a><a href="./index.html#pd">'+t.dir+'</a>';
 h.querySelector('.n9cta').innerHTML='<a class="n9co" href="./1-join.html">'+t.co+'</a><a class="n9ins" href="'+WA+'" target="_blank" rel="noopener">'+t.ins+'</a>';
 var p=h.querySelector('.n9pnl');
 p.innerHTML='<div class="n9btns"><a class="n9co2" href="./1-join.html">'+t.co+'</a><a class="n9ins2" href="'+WA+'" target="_blank" rel="noopener">'+t.ins+'</a></div>'
 +'<form class="n9f" action="./index.html" method="get"><input name="q" type="search" placeholder="'+t.srch+'" aria-label="'+t.srch+'"><button type="submit" aria-label="'+t.go+'">🔍</button></form>'
 +'<details><summary>'+t.lvl+'</summary><a href="./hub.html#p">'+t.p+'</a><a href="./hub.html#m">'+t.m+'</a><a href="./hub.html#h">'+t.h+'</a><a href="./learn/">'+t.lg+'</a></details>'
 +'<details><summary>'+t.more+'</summary><a href="./lab.html">'+t.lab+'</a><a href="./teachers.html">'+t.t+'</a><a href="./index.html#pd">'+t.dir+'</a><a href="'+WA+'" target="_blank" rel="noopener">'+t.ct+'</a></details>';
 h.querySelector('.n9bg').setAttribute('aria-label',t.menu);
}
function init(){
 var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 var h=document.createElement('header');h.id='n9nav';
 h.innerHTML='<div class="n9bar"><a class="n9lg" href="./index.html"><img src="./3-owl192.png" alt="9raSmart" width="34" height="34"><b>9raSmart</b></a><nav class="n9links"></nav><span class="n9cta"></span><button class="n9bg" type="button" aria-expanded="false">☰</button></div><div class="n9pnl"></div>';
 document.body.insertBefore(h,document.body.firstChild);
 render(h);
 h.querySelector('.n9bg').addEventListener('click',function(){var p=h.querySelector('.n9pnl');var on=p.classList.toggle('on');this.setAttribute('aria-expanded',on?'true':'false');this.textContent=on?'✕':'☰'});
 new MutationObserver(function(){render(h)}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
if(document.body)init();else document.addEventListener('DOMContentLoaded',init);
})();
