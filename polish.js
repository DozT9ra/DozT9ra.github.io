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
'#s9wa{position:fixed;right:14px;bottom:16px;z-index:99998;width:56px;height:56px;border-radius:50%;background:#25d366;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #1a9c4c,0 10px 20px rgba(0,0,0,.2);text-decoration:none}#s9wa:active{transform:translateY(3px);box-shadow:0 1px 0 #1a9c4c}#s9wa svg{width:30px;height:30px;fill:#fff}'
].join('\n');
var s=d.createElement('style');s.id='s9p';s.textContent=css;(d.head||d.documentElement).appendChild(s);
var p=location.pathname;
if(/(^\/$|\/index\.html$|hub\.html$|teachers\.html$|1-join\.html$)/.test(p)){
 function mk(){var a=d.createElement('a');a.id='s9wa';a.href='https://wa.me/212693929716';a.target='_blank';a.rel='noopener';
  a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.3.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4 0 .2 0 .8-.2 1.4z"/></svg>';
  function lab(){a.setAttribute('aria-label',d.documentElement.lang=='fr'?'Demander un code sur WhatsApp':'طلب كود عبر واتساب');a.title=a.getAttribute('aria-label')}
  lab();new MutationObserver(lab).observe(d.documentElement,{attributes:true,attributeFilter:['lang']});d.body.appendChild(a)}
 if(d.body)mk();else d.addEventListener('DOMContentLoaded',mk)}
})();
