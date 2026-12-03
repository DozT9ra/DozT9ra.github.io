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
