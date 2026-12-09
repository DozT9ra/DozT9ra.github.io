/* 9raSmart scientific calculator. Self-contained, no network, no dependencies. */
(function(){
if(window.__s9calc)return;window.__s9calc=1;
var d=document,r=d.documentElement;
function FR(){return r.lang!=='ar'}
var T={
 title:['9raSmart Calcule','9raSmart Calcule'],
 open:['9raSmart Calcule','9raSmart Calcule'],
 close:['Fermer','إغلاق'],
 err:['Erreur','خطأ'],
 del:['Effacer le dernier caractère','حذف آخر رمز'],
 ac:['Tout effacer','مسح الكل'],
 deg:['Mode des angles : degrés','نمط الزوايا: درجات'],
 rad:['Mode des angles : radians','نمط الزوايا: راديان'],
 second:['Seconde fonction','الوظيفة الثانية']
};
function t(k){return T[k][FR()?0:1]}

/* ---------- evaluator ---------- */
var DEG=true;try{DEG=localStorage.getItem('9s_calc_deg')!=='0'}catch(e){}
var ANS=0;
function fail(){throw new Error('x')}
function tok(s){
 var a=[],i=0,m;
 while(i<s.length){
  var c=s[i];
  if(c===' '){i++;continue}
  if(/[0-9.]/.test(c)){
   m=/^(\d+\.?\d*|\.\d+)(E[+-]?\d+)?/.exec(s.slice(i));if(!m)fail();
   a.push({t:'n',v:parseFloat(m[0].replace('E','e'))});i+=m[0].length;continue}
  if(/[a-zA-Z]/.test(c)){
   var nm=['asin','acos','atan','sqrt','cbrt','tenp','sin','cos','tan','exp','Ans','log','ln','pi','e'],f=null;
   for(var q=0;q<nm.length;q++){if(s.substr(i,nm[q].length)===nm[q]){f=nm[q];break}}
   if(!f)fail();a.push({t:'i',v:f});i+=f.length;continue}
  if('+-*/^!%'.indexOf(c)>-1){a.push({t:'o',v:c});i++;continue}
  if(c==='('||c===')'){a.push({t:c});i++;continue}
  fail()}
 return a}
function fix(x){if(!isFinite(x))fail();if(Math.abs(x)<1e-14)return 0;return parseFloat(x.toPrecision(13))}
function rd(x){return DEG?x*Math.PI/180:x}
function bk(x){return DEG?x*180/Math.PI:x}
var F={
 sin:function(x){if(DEG&&x%180===0)return 0;return Math.sin(rd(x))},
 cos:function(x){if(DEG&&(x-90)%180===0)return 0;return Math.cos(rd(x))},
 tan:function(x){if(DEG){if(x%180===0)return 0;if((x-90)%180===0)fail()}return Math.tan(rd(x))},
 asin:function(x){if(x>1||x<-1)fail();return bk(Math.asin(x))},
 acos:function(x){if(x>1||x<-1)fail();return bk(Math.acos(x))},
 atan:function(x){return bk(Math.atan(x))},
 ln:function(x){if(x<=0)fail();return Math.log(x)},
 log:function(x){if(x<=0)fail();return Math.log10(x)},
 sqrt:function(x){if(x<0)fail();return Math.sqrt(x)},
 cbrt:function(x){return Math.cbrt(x)},
 exp:function(x){return Math.exp(x)},
 tenp:function(x){return Math.pow(10,x)}
};
function fact(n){if(n<0||n!==Math.floor(n)||n>170)fail();var p=1;for(var i=2;i<=n;i++)p*=i;return p}
function evaluate(s){
 var a=tok(s),p=0;
 function pk(){return a[p]}
 function expr(){var v=term();while(pk()&&pk().t==='o'&&(pk().v==='+'||pk().v==='-')){var o=a[p++].v,w=term();v=o==='+'?v+w:v-w}return v}
 function starts(x){return x&&(x.t==='n'||x.t==='('||x.t==='i')}
 function term(){var v=unary();
  for(;;){var x=pk();
   if(x&&x.t==='o'&&(x.v==='*'||x.v==='/')){p++;var w=unary();if(x.v==='*')v=v*w;else{if(w===0)fail();v=v/w}}
   else if(starts(x)){v=v*unary()}
   else break}
  return v}
 function unary(){var x=pk();if(x&&x.t==='o'&&(x.v==='-'||x.v==='+')){p++;var v=unary();return x.v==='-'?-v:v}return pow()}
 function pow(){var b=post(),x=pk();if(x&&x.t==='o'&&x.v==='^'){p++;var e=unary();var r2=Math.pow(b,e);if(!isFinite(r2)||isNaN(r2))fail();return r2}return b}
 function post(){var v=prim();for(;;){var x=pk();if(x&&x.t==='o'&&x.v==='!'){p++;v=fact(v)}else if(x&&x.t==='o'&&x.v==='%'){p++;v=v/100}else break}return v}
 function prim(){var x=a[p++];if(!x)fail();
  if(x.t==='n')return x.v;
  if(x.t==='('){var v=expr();if(pk()&&pk().t===')')p++;return v}
  if(x.t==='i'){
   if(x.v==='pi')return Math.PI;if(x.v==='e')return Math.E;if(x.v==='Ans')return ANS;
   if(F[x.v]){if(!pk()||pk().t!=='(')fail();p++;var w=expr();if(pk()&&pk().t===')')p++;return F[x.v](w)}
  }
  fail()}
 var v=expr();if(p<a.length)fail();return fix(v)}
function fmt(x){
 if(x===0)return '0';
 var ax=Math.abs(x);
 if(ax>=1e10||ax<1e-9){var e=x.toExponential(9).replace(/\.?0+e/,'e').replace('e+','\u00d710^').replace('e-','\u00d710^-');return e}
 return String(parseFloat(x.toPrecision(10)))}

/* ---------- UI ---------- */
var buf='',res='',justEq=false,shift=false,errored=false;
var SHOW=[['asin(','sin\u207b\u00b9('],['acos(','cos\u207b\u00b9('],['atan(','tan\u207b\u00b9('],['sqrt(','\u221a('],['cbrt(','\u221b('],['tenp(','10^('],['exp(','e^('],['pi','\u03c0'],['*','\u00d7'],['/','\u00f7'],['-','\u2212'],['E','\u1d07']];
function show(s){
 /* protect function names from the single-char replacements */
 var o=s;SHOW.forEach(function(p){o=o.split(p[0]).join(p[1])});return o}
var K=[
 [{l:'2nd',tg:'shift',c:'f'},{l:'DEG',tg:'deg',c:'f'},{l:'(',i:'('},{l:')',i:')'},{l:'\u232b',tg:'del',c:'f'}],
 [{l:'sin',i:'sin(',l2:'sin\u207b\u00b9',i2:'asin(',c:'f'},{l:'cos',i:'cos(',l2:'cos\u207b\u00b9',i2:'acos(',c:'f'},{l:'tan',i:'tan(',l2:'tan\u207b\u00b9',i2:'atan(',c:'f'},{l:'ln',i:'ln(',l2:'e\u02e3',i2:'exp(',c:'f'},{l:'log',i:'log(',l2:'10\u02e3',i2:'tenp(',c:'f'}],
 [{l:'x\u00b2',i:'^2',l2:'x\u00b3',i2:'^3',c:'f'},{l:'x\u02b8',i:'^',c:'f'},{l:'\u221a',i:'sqrt(',l2:'\u221b',i2:'cbrt(',c:'f'},{l:'\u03c0',i:'pi',c:'f'},{l:'e',i:'e',c:'f'}],
 [{l:'7',i:'7'},{l:'8',i:'8'},{l:'9',i:'9'},{l:'\u00f7',i:'/',c:'o'},{l:'AC',tg:'ac',c:'a'}],
 [{l:'4',i:'4'},{l:'5',i:'5'},{l:'6',i:'6'},{l:'\u00d7',i:'*',c:'o'},{l:'x!',i:'!',l2:'%',i2:'%',c:'f'}],
 [{l:'1',i:'1'},{l:'2',i:'2'},{l:'3',i:'3'},{l:'\u2212',i:'-',c:'o'},{l:'Ans',i:'Ans',c:'f'}],
 [{l:'0',i:'0'},{l:'.',i:'.'},{l:'EXP',i:'E',c:'f'},{l:'+',i:'+',c:'o'},{l:'=',tg:'eq',c:'e'}]
];
var css='#s9cb{position:fixed;left:12px;bottom:56px;z-index:99997;width:50px;height:50px;border-radius:50%;border:0;background:#012D76;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:0 4px 0 #001a47,0 10px 20px rgba(0,0,0,.22);-webkit-tap-highlight-color:transparent}'
+'#s9cb:active{transform:translateY(3px);box-shadow:0 1px 0 #001a47}#s9cb svg{width:28px;height:28px}'
+'#s9c{position:fixed;left:12px;bottom:114px;z-index:99997;width:332px;max-width:calc(100vw - 24px);max-height:calc(100vh - 130px);max-height:calc(100dvh - 130px);overflow:auto;background:#f6f8fc;border:1px solid #dbe4f5;border-radius:22px;box-shadow:0 14px 40px rgba(1,45,118,.28);padding:10px;direction:ltr;font-family:Cairo,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:none;color:#13203b;box-sizing:border-box}'
+'#s9c.on{display:block}#s9c *{box-sizing:border-box}'
+'#s9c .h{display:flex;align-items:center;justify-content:space-between;padding:2px 4px 8px;font-weight:700;color:#012D76;font-size:14px}'
+'#s9c .h button{border:0;background:#e3e8f1;color:#012D76;width:30px;height:30px;border-radius:50%;font-size:15px;cursor:pointer;line-height:1;padding:0}'
+'#s9c .dp{background:#0b1f4d;color:#fff;border-radius:14px;padding:8px 12px;min-height:84px;display:flex;flex-direction:column;justify-content:space-between;text-align:right;margin-bottom:10px}'
+'#s9c .ex{font-size:17px;min-height:24px;word-break:break-all;opacity:.92;max-height:46px;overflow:auto}'
+'#s9c .rs{font-size:30px;font-weight:700;line-height:1.2;color:#ffb866;min-height:36px;word-break:break-all}#s9c .rs.pv{color:#9db4e0;font-size:22px}'
+'#s9c .g{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}'
+'#s9c .g button{position:relative;height:42px;border:1px solid #e3e8f1;border-bottom-width:3px;border-radius:12px;background:#fff;color:#13203b;font:600 16px/1 inherit;font-family:inherit;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation}'
+'#s9c .g button:active{transform:translateY(2px)}'
+'#s9c .g .f{background:#eef3ff;color:#012D76;font-size:14px}#s9c .g .o{background:#fff3e3;color:#b45a02;font-size:20px}'
+'#s9c .g .a{background:#fde8e8;color:#b02a2a;font-size:15px}#s9c .g .e{background:#DF7102;border-color:#b45a02;color:#fff;font-size:22px}'
+'#s9c .g .on2{background:#012D76;color:#fff}'
+'html[data-t=dark] #s9c,html[data-t=dark] #s9cb{filter:invert(1) hue-rotate(180deg)}'
+'@media (max-width:520px){#s9c{left:8px;right:8px;width:auto;max-width:none;bottom:112px}#s9c .g button{height:44px}}';
var st=d.createElement('style');st.textContent=css;
var btn=d.createElement('button');btn.id='s9cb';btn.type='button';
btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="2.5" width="16" height="19" rx="3" fill="none" stroke="#fff" stroke-width="1.8"/><rect x="7" y="5.5" width="10" height="4" rx="1" fill="#ffb866"/><g fill="#fff"><circle cx="8.5" cy="13" r="1.2"/><circle cx="12" cy="13" r="1.2"/><circle cx="15.5" cy="13" r="1.2"/><circle cx="8.5" cy="17" r="1.2"/><circle cx="12" cy="17" r="1.2"/><circle cx="15.5" cy="17" r="1.2" fill="#ffb866"/></g></svg>';
var box=d.createElement('div');box.id='s9c';box.setAttribute('role','dialog');
var keys=[];
var h='<div class="h"><span id="s9ct"></span><button type="button" id="s9cx">\u2715</button></div><div class="dp"><div class="ex" id="s9ce"></div><div class="rs" id="s9cr"></div></div><div class="g">';
K.forEach(function(row){row.forEach(function(k){keys.push(k);h+='<button type="button" data-k="'+(keys.length-1)+'" class="'+(k.c||'')+'">'+k.l+'</button>'});});
h+='</div>';box.innerHTML=h;
var elE,elR,elT,elX,kb;
function label(){
 btn.setAttribute('aria-label',t('open'));btn.title=t('open');
 elT.textContent=t('title');elX.setAttribute('aria-label',t('close'));
 var bs=box.querySelectorAll('.g button');
 keys.forEach(function(k,i){var b=bs[i];
  if(k.tg==='shift')b.setAttribute('aria-label',t('second'));
  if(k.tg==='del')b.setAttribute('aria-label',t('del'));
  if(k.tg==='ac')b.setAttribute('aria-label',t('ac'));
  if(k.tg==='deg'){b.textContent=DEG?'DEG':'RAD';b.setAttribute('aria-label',DEG?t('deg'):t('rad'))}
 });
 if(errored){res=t('err')}
 paint()}
function paint(){
 elE.textContent=show(buf);
 var bs=box.querySelectorAll('.g button');
 keys.forEach(function(k,i){var b=bs[i];if(k.l2){b.textContent=shift?k.l2:k.l}if(k.tg==='shift')b.classList.toggle('on2',shift)});
 if(res!==''){elR.className='rs';elR.textContent=res;return}
 var pv='';
 if(buf&&/[0-9a-z)]$/.test(buf)&&/[-+*/^!%]|\(/.test(buf)){try{var v=evaluate(buf);pv=fmt(v)}catch(e){pv=''}}
 elR.className='rs pv';elR.textContent=pv}
function ins(s){
 if(errored){buf='';res='';errored=false}
 if(justEq){
  if(/^[-+*/^!%]/.test(s)||s==='^2'||s==='^3'){buf='Ans'}else{buf=''}
  justEq=false;res=''}
 else res='';
 buf+=s;paint()}
function eq(){
 if(!buf)return;
 try{var v=evaluate(buf);ANS=v;res=fmt(v);justEq=true;errored=false}
 catch(e){res=t('err');errored=true;justEq=false}
 paint()}
function del(){
 if(errored||justEq){buf='';res='';errored=false;justEq=false;paint();return}
 var m=/(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|ln\(|log\(|sqrt\(|cbrt\(|exp\(|tenp\(|Ans|pi)$/.exec(buf);
 buf=m?buf.slice(0,-m[0].length):buf.slice(0,-1);res='';paint()}
function ac(){buf='';res='';errored=false;justEq=false;paint()}
function press(i){
 var k=keys[i];
 if(k.tg==='shift'){shift=!shift;paint();return}
 if(k.tg==='deg'){DEG=!DEG;try{localStorage.setItem('9s_calc_deg',DEG?'1':'0')}catch(e){}label();return}
 if(k.tg==='del')return del();
 if(k.tg==='ac')return ac();
 if(k.tg==='eq')return eq();
 var s=(shift&&k.i2)?k.i2:k.i;
 if(shift){shift=false}
 ins(s)}
function setOpen(o){
 box.classList.toggle('on',o);
 if(o){label()}
}
function isOpen(){return box.classList.contains('on')}
function keydown(e){
 if(!isOpen())return;
 var tg=e.target&&e.target.tagName;
 if(e.key==='Escape'){setOpen(false);return}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||(e.target&&e.target.isContentEditable))return;
 var k=e.key,m={'x':'*','X':'*','*':'*','/':'/','+':'+','-':'-','^':'^','!':'!','%':'%','(':'(',')':')','.':'.',',':'.'};
 if(/^[0-9]$/.test(k)){ins(k);e.preventDefault()}
 else if(m[k]!==undefined){ins(m[k]);e.preventDefault()}
 else if(k==='Enter'||k==='='){eq();e.preventDefault()}
 else if(k==='Backspace'){del();e.preventDefault()}
 else if(k==='Delete'){ac();e.preventDefault()}}
/* ---------- per-lesson opt-in ----------
   The button only shows on a lesson listed here (page title -> lesson numbers as ordered in the lesson menu).
   A page can also opt a lesson in by putting data-calc on any element. */
var MAP=[
 ['Mathématiques - 1ère année collège',[1,5,6,15,17,18,19]],
 ['Mathématiques - 2e année collège',[1,2,4,10,12,13,14]],
 ['Exercices Mathématiques 3e année collège',[2,3,5,12]],
 ['تمارين رياضيات الثالثة إعدادي',[2,3,5,12]],
 ['Mathématiques - Tronc commun',[2]],
 ['Mathématiques - 1ère année Bac',[3,4]],
 ['Mathématiques - 2e année Bac',[1,2,4]],
 ['Physique-Chimie - 1ère année collège',[3,4,5,6,19,20]],
 ['Physique-Chimie - 2e année collège',[5,12,14,15]],
 ['Physique-Chimie - 3e année collège',[10,14,15,16,17]],
 ['Physique-Chimie - Tronc commun',[1,2,3]],
 ['Physique-Chimie - 1ère année Bac',[1,2,3]],
 ['Physique-Chimie - 2e année Bac',[1,2,3]]
];
function wanted(){
 if(/preview-calc/.test(location.pathname)||d.querySelector('[data-calc]'))return true;
 var ti=d.title,l=null;
 for(var i=0;i<MAP.length;i++){if(ti.indexOf(MAP[i][0])>-1){l=MAP[i][1];break}}
 if(!l)return false;
 var sel=d.getElementById('ls')||d.querySelector('select.lesson-select')||d.querySelector('select');
 if(!sel)return false;
 return l.indexOf(sel.selectedIndex+1)>-1}
function refresh(){var w=wanted();btn.style.display=w?'flex':'none';if(!w&&isOpen())setOpen(false)}
function mount(){
 if(!d.body)return;
 d.head.appendChild(st);d.body.appendChild(box);d.body.appendChild(btn);
 elE=box.querySelector('#s9ce');elR=box.querySelector('#s9cr');elT=box.querySelector('#s9ct');elX=box.querySelector('#s9cx');
 btn.onclick=function(){setOpen(!isOpen())};
 elX.onclick=function(){setOpen(false)};
 box.querySelector('.g').addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(b&&b.dataset.k!==undefined)press(+b.dataset.k)});
 d.addEventListener('keydown',keydown);
 new MutationObserver(label).observe(r,{attributes:true,attributeFilter:['lang']});
 label();refresh();d.addEventListener('change',refresh,true);setInterval(refresh,700)}
if(d.body)mount();else d.addEventListener('DOMContentLoaded',mount);
window.__s9calc={eval:function(s,deg){var o=DEG;DEG=deg!==false;try{return evaluate(s)}finally{DEG=o}},fmt:fmt};
})();
