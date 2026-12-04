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
'#s9pd{margin:14px auto 4px}'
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
