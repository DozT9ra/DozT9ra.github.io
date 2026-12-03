/* 9raSmart lab kit: measurement table, graph, my experiments, print (B/W), share, teacher mode */
(function(){
var $=function(s,r){return (r||document).querySelector(s)};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function store(){try{return JSON.parse(localStorage.getItem('9s_exps')||'[]')}catch(e){return[]}}
function put(a){try{localStorage.setItem('9s_exps',JSON.stringify(a))}catch(e){}}
function graph(cfg,rows,bw){
 var xi=cfg.x,yi=cfg.y;if(xi==null||rows.length<1)return '';
 var pts=rows.map(function(r){return[+r[xi],+r[yi]]}).filter(function(p){return isFinite(p[0])&&isFinite(p[1])}).sort(function(a,b){return a[0]-b[0]});
 if(!pts.length)return '';
 var W=360,H=210,L=44,B=34,T=12,Rr=14,xs=pts.map(function(p){return p[0]}),ys=pts.map(function(p){return p[1]});
 var x0=Math.min.apply(0,xs),x1=Math.max.apply(0,xs),y0=Math.min(0,Math.min.apply(0,ys)),y1=Math.max.apply(0,ys);
 if(x0==x1){x0-=1;x1+=1}if(y0==y1){y1=y0+1}
 var sx=function(v){return L+(v-x0)/(x1-x0)*(W-L-Rr)},sy=function(v){return H-B-(v-y0)/(y1-y0)*(H-B-T)};
 var col=bw?'#000':'#2d6ae3',g='';
 for(var i=0;i<=4;i++){var gy=H-B-i*(H-B-T)/4,gv=y0+i*(y1-y0)/4;g+='<line x1="'+L+'" y1="'+gy+'" x2="'+(W-Rr)+'" y2="'+gy+'" stroke="'+(bw?'#999':'#e3e9f6')+'"/><text x="'+(L-4)+'" y="'+(gy+4)+'" font-size="10" text-anchor="end" fill="'+(bw?'#000':'#6a7a99')+'">'+(+gv.toFixed(2))+'</text>';
  var gx=L+i*(W-L-Rr)/4,xv=x0+i*(x1-x0)/4;g+='<text x="'+gx+'" y="'+(H-B+14)+'" font-size="10" text-anchor="middle" fill="'+(bw?'#000':'#6a7a99')+'">'+(+xv.toFixed(2))+'</text>'}
 var d=pts.map(function(p,i){return(i?'L':'M')+sx(p[0]).toFixed(1)+' '+sy(p[1]).toFixed(1)}).join('');
 var dots=pts.map(function(p){return '<circle cx="'+sx(p[0]).toFixed(1)+'" cy="'+sy(p[1]).toFixed(1)+'" r="4" fill="'+(bw?'#fff':col)+'" stroke="'+col+'" stroke-width="2"/>'}).join('');
 return '<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto"><line x1="'+L+'" y1="'+(H-B)+'" x2="'+(W-Rr)+'" y2="'+(H-B)+'" stroke="'+(bw?'#000':'#5b6b88')+'"/><line x1="'+L+'" y1="'+T+'" x2="'+L+'" y2="'+(H-B)+'" stroke="'+(bw?'#000':'#5b6b88')+'"/>'+g+(pts.length>1?'<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2"'+(bw?' stroke-dasharray="5 3"':'')+'/>':'')+dots+'<text x="'+((L+W)/2)+'" y="'+(H-4)+'" font-size="11" text-anchor="middle" fill="'+(bw?'#000':'#13294f')+'">'+esc(cfg.cols[xi].l)+'</text><text x="12" y="'+(H/2)+'" font-size="11" text-anchor="middle" transform="rotate(-90 12 '+(H/2)+')" fill="'+(bw?'#000':'#13294f')+'">'+esc(cfg.cols[yi].l)+'</text></svg>';
}
function table(cfg,rows,del){
 var h='<table class="lkt"><thead><tr><th>#</th>'+cfg.cols.map(function(c){return '<th>'+esc(c.l)+'</th>'}).join('')+(del?'<th></th>':'')+'</tr></thead><tbody>';
 rows.forEach(function(r,i){h+='<tr><td>'+(i+1)+'</td>'+r.map(function(v){return '<td>'+esc(v)+'</td>'}).join('')+(del?'<td><button class="lkx" data-i="'+i+'" aria-label="حذف">×</button></td>':'')+'</tr>'});
 return h+(rows.length?'':'<tr><td colspan="'+(cfg.cols.length+2)+'" style="text-align:center;color:#8a97b0">لا توجد قياسات بعد · Aucune mesure</td></tr>')+'</tbody></table>'}
function report(cfg,rows,meta){
 var h='<div class="lkrep"><h1>9raSmart · المختبر</h1><h2>'+esc(cfg.title)+'</h2><p>'+esc(meta.date)+(meta.name?' · '+esc(meta.name):'')+'</p>'+(meta.teacher?'<p><b>تعليمات الأستاذ / Consigne :</b> '+esc(meta.teacher)+'</p>':'')+table(cfg,rows,false)+graph(cfg,rows,true)+(meta.note?'<p><b>ملاحظات / Observations :</b> '+esc(meta.note)+'</p>':'')+'<p style="font-size:11px">محتوى تدريبي لم يُراجَع مع الكتاب المدرسي أو الأستاذ · Contenu d\'entraînement, non vérifié avec le manuel ou l\'enseignant.</p></div>';
 return h}
function printHTML(cfg,rows,meta){var d=document.createElement('div');d.id='lkpr';d.innerHTML=report(cfg,rows,meta);document.body.appendChild(d);document.body.classList.add('lkprinting');setTimeout(function(){window.print();setTimeout(function(){document.body.classList.remove('lkprinting');d.remove()},400)},50)}
function shareText(cfg,rows,meta){return '9raSmart · '+cfg.title+'\n'+cfg.cols.map(function(c){return c.l}).join(' | ')+'\n'+rows.map(function(r){return r.join(' | ')}).join('\n')+(meta.note?'\n'+meta.note:'')+'\n'+location.origin+'/lab.html'}
window.LabKit={init:function(cfg){
 var rows=[],main=$('main');
 var fbBox=document.createElement('div');fbBox.className='card lkfb';fbBox.style.display='none';
 var first=main.querySelector('.card');if(first&&first.parentNode)first.parentNode.insertBefore(fbBox,first.nextSibling);else main.appendChild(fbBox);
 function fbTick(){if(!cfg.fb)return;var r;try{r=cfg.fb()}catch(e){r=null}
  if(!r){fbBox.style.display='none';return}
  var k=r.t||'info';fbBox.style.display='';fbBox.className='card lkfb lkfb-'+k;
  fbBox.innerHTML='<b>'+(k=='ok'?'✔ ':k=='bad'?'✖ ':'ℹ ')+(k=='ok'?'صحيح · Correct':k=='bad'?'تصحيح · Correction':'تلميح · Indice')+'</b><p>'+r.m+'</p>'}
 if(cfg.fb)setInterval(fbTick,400);
 if(cfg.quiz){var q=document.createElement('div');q.className='card lkq';var h='<h2>تنبّأ ثم تحقّق · Prédis, puis vérifie</h2>';
  cfg.quiz.forEach(function(it,qi){h+='<div class="lkqi" data-q="'+qi+'"><p class="lkqq">'+it.q+'</p><div class="seg">'+it.o.map(function(o,oi){return '<button data-o="'+oi+'">'+o+'</button>'}).join('')+'</div><div class="lkqa"></div></div>'});
  q.innerHTML=h+'<p class="note">أسئلة تدريبية لم تُراجَع مع الكتاب أو الأستاذ · Questions d\'entraînement, non vérifiées avec le manuel ou l\'enseignant.</p>';
  main.appendChild(q);
  q.querySelectorAll('.lkqi').forEach(function(box){var it=cfg.quiz[+box.dataset.q];box.querySelectorAll('button').forEach(function(b){b.onclick=function(){var ok=+b.dataset.o==it.a;box.querySelectorAll('button').forEach(function(x){x.classList.remove('on','lkbad','lkgood')});b.classList.add(ok?'lkgood':'lkbad');box.querySelector('.lkqa').innerHTML=ok?'<p class="lkg">✔ أحسنت · Bravo. '+it.why+'</p>':'<p class="lkb">✖ ليس هذا · Pas tout à fait. '+it.hint+'</p>'}})})}
 if(cfg.cols){var p=document.createElement('div');p.className='card lkp';
 p.innerHTML='<h2>جدول القياسات · Tableau de mesures</h2><div class="seg"><button id="lkAdd" class="on">＋ تسجيل القياس · Enregistrer la mesure</button><button id="lkC">مسح · Effacer</button></div><div style="overflow:auto;margin-top:10px" id="lkT"></div><div id="lkG"></div><div id="lkM" class="note"></div>';
 main.appendChild(p);
 function draw(){$('#lkT').innerHTML=table(cfg,rows,true);$('#lkG').innerHTML=graph(cfg,rows,false);document.querySelectorAll('.lkx').forEach(function(b){b.onclick=function(){rows.splice(+b.dataset.i,1);draw()}})}
 function msg(t){$('#lkM').textContent=t}
 $('#lkAdd').onclick=function(){var r=cfg.row();if(!r){msg('لا يمكن تسجيل القياس الآن · Mesure impossible pour le moment.');return}rows.push(r);draw();msg('تم التسجيل ✓ · Mesure enregistrée ('+rows.length+')')};
 $('#lkC').onclick=function(){rows=[];draw();msg('')};
 draw()}},
 graph:graph,table:table};
})();

/* 9raSmart lab language layer: FR (default) / AR, whole page, remembered */
(function(){
var K='9s_lang',lang=(function(){try{return localStorage.getItem(K)==='ar'?'ar':'fr'}catch(e){return 'fr'}})();
var EX={'Lâcher':'أفلت','Suspendre':'علّق','Lâcher / Suspendre':'أفلت / علّق','ions':'أيونات','électrons':'إلكترونات','brille':'يضيء','éteinte':'مطفأ','faible':'ضعيف','ouvert':'مفتوح','fermé':'مغلق','solide':'جسم صلب','liquide':'سائل','électrique':'كهربائية','Objet':'الجسم','Liquide':'السائل','Matériau':'المادة','État':'الحالة','Porteurs':'الحاملات','Récepteur':'المستقبِل','Énergie reçue':'الطاقة المستقبَلة','Énergie obtenue':'الطاقة المحصَّل عليها','U pile (V)':'U العمود (V)','Calibre C (V)':'الميزان C (V)','n (div)':'n (تدريجة)','U mesurée (V)':'U المقاسة (V)','T mesurée (s)':'T المقاسة (s)','T₀ calculée (s)':'T₀ المحسوبة (s)','Aluminium':'ألومنيوم','Fer':'حديد','Cuivre':'نحاس','Glace':'جليد','Bois (chêne)':'خشب (البلوط)','Bois':'خشب','Polystyrène':'بوليستيرين','Eau':'ماء','Eau de mer':'ماء البحر','Huile':'زيت','Glycérine':'غليسرين','Mercure':'زئبق','Graphite':'غرافيت','Plastique':'بلاستيك','Verre':'زجاج','Caoutchouc':'مطاط','Eau distillée':'ماء مقطر','Eau salée':'ماء مالح','Eau sucrée':'ماء مُحلّى بالسكر','Eau du robinet':'ماء الحنفية','Jus de citron':'عصير الليمون','Lampe':'مصباح','Moteur':'محرك','Électrolyseur':'محلل كهربائي','Résistance chauffante':'مقاومة مسخِّنة','pile':'عمود','lampe':'مصباح','Lancer':'ابدأ','Arrêter':'أوقف','Analogique':'تماثلي','Numérique':'رقمي','Branchement':'التركيب','. Le ':'. أما ','générateur':'المولّد','récepteur':'المستقبِل','K fermé':'K مغلق','K ouvert':'K مفتوح','Fermer K':'أغلق K','Ouvrir K':'افتح K','Ferme K':'أغلق K','électrons libres':'إلكترونات حرة','ions positifs et négatifs':'أيونات موجبة وسالبة','(solide)':'(جسم صلب)','(liquide)':'(سائل)','lumineuse':'ضوئية','mécanique':'ميكانيكية','chimique':'كيميائية','thermique (chaleur)':'حرارية (حرارة)','énergie électrique':'طاقة كهربائية','Pile : énergie chimique':'العمود: طاقة كيميائية'};
var SUB=[["Lampe : ","مصباح : "],["Moteur : ","محرك : "],["Électrolyseur : ","محلل كهربائي : "],["Résistance chauffante : ","مقاومة مسخِّنة : "],[" · Échelle N₀ = "," · عدد التدريجات N₀ = "],["lumineuse","ضوئية"],["mécanique","ميكانيكية"],["chimique","كيميائية"],
["Mesure de la tension avec le voltmètre","قياس التوتر بالفولطمتر"],["Le courant électrique dans les solides et les liquides","التيار الكهربائي في الأجسام الصلبة والسوائل"],["Conversions d'énergie dans un circuit","تحولات الطاقة في دارة كهربائية"],["Le pendule simple","النواس البسيط"],["La poussée d'Archimède","دافعة أرخميدس"],["Courant dans les solides et les liquides","التيار الكهربائي في الأجسام الصلبة والسوائل"],
["Tension de la pile (U réelle)","توتر العمود (U الحقيقي)"],["Type d'appareil","نوع الجهاز"],["Correct (+ sur V)","صحيح (+ على V)"],["Inversé (+ sur COM)","معكوس (+ على COM)"],["Calibre C = ","الميزان C = "],["Calibre C","الميزان C"],["Échelle N₀ = ","عدد التدريجات N₀ = "],["Lecture n = ","القراءة n = "],["Valeur affichée : ","القيمة المعروضة : "],["Mesure correcte","قياس صحيح"],
["Branchement inversé : l'aiguille est bloquée à 0 (elle risque d'être abîmée).","التركيب معكوس: المؤشر محتجز عند 0 (قد يتلف)."],["Calibre trop petit : l'aiguille est bloquée en fin d'échelle (100 div). Choisir un calibre plus grand.","الميزان صغير جدا: المؤشر عند نهاية السلم (100 تدريجة). اختر ميزانا أكبر."],["L'aiguille dévie peu : un calibre plus petit donnerait une lecture plus précise.","انحراف المؤشر ضعيف: ميزان أصغر يعطي قراءة أدق."],["Dépassement du calibre (OL) : choisir un calibre supérieur.","تجاوز الميزان (OL): اختر ميزانا أكبر."],["Branchement inversé : l'afficheur indique une valeur négative (","التركيب معكوس: الشاشة تعرض قيمة سالبة ("],[" V). Pas de danger pour un appareil numérique."," V). لا خطر على الجهاز الرقمي."],
["Rappel : le voltmètre se branche en dérivation, borne V côté (+) de la pile. Contenu d'entraînement, non vérifié avec le manuel ou l'enseignant.","تذكير: يُركَّب الفولطمتر على التوازي، والمدخل V جهة القطب (+) للعمود. محتوى تدريبي لم يُراجَع مع الكتاب المدرسي أو الأستاذ."],
["Contenu d'entraînement, non vérifié avec le manuel ou l'enseignant.","محتوى تدريبي لم يُراجَع مع الكتاب المدرسي أو الأستاذ."],["Questions d'entraînement, non vérifiées avec le manuel ou l'enseignant.","أسئلة تدريبية لم تُراجَع مع الكتاب المدرسي أو الأستاذ."],
["1. Choisir un solide","1. اختر جسما صلبا"],["2. Ou un liquide","2. أو سائلا"],["Porteurs de charges : ","حاملات الشحنة : "],
["K est ouvert : le circuit est ouvert, aucun courant (même avec un conducteur).","K مفتوح: الدارة مفتوحة فلا يمر تيار (حتى مع موصل)."],["Le courant passe faiblement : la lampe brille peu.","يمر التيار بشكل ضعيف: المصباح يضيء قليلا."],["Le courant ne passe pas : la lampe est éteinte.","لا يمر التيار: المصباح مطفأ."],["Le courant passe : la lampe brille.","يمر التيار: المصباح يضيء."],
["Eau pure : presque pas d'ions, elle ne conduit pratiquement pas le courant.","الماء النقي يكاد لا يحتوي على أيونات: فلا يوصل التيار تقريبا."],["Elle contient un peu de sels minéraux dissous (ions) : elle conduit faiblement, la lampe brille peu.","يحتوي على قليل من الأملاح المعدنية الذائبة (أيونات): فيوصل التيار بضعف والمصباح يضيء قليلا."],["Isolant : c'est pourquoi on l'utilise pour gainer les fils.","عازل: لذلك يُستعمل لتغليف الأسلاك."],["Isolant : pas de charges libres capables de se déplacer. La lampe reste éteinte.","عازل: لا توجد شحنات حرة قادرة على الحركة. المصباح يبقى مطفأ."],["Isolant : pas de charges libres. La lampe reste éteinte.","عازل: لا توجد شحنات حرة. المصباح يبقى مطفأ."],
["Le graphite (mine de crayon) n'est pas un métal mais il conduit : il contient des électrons mobiles.","الغرافيت (قلم الرصاص) ليس فلزا لكنه موصل: فيه إلكترونات متحركة."],["Le sel dissous donne des ions Na⁺ et Cl⁻ qui se déplacent : le courant est un déplacement d'ions.","الملح الذائب يعطي أيونات Na⁺ وCl⁻ تتحرك: التيار هو حركة أيونات."],["Le sucre se dissout en molécules neutres, sans ions : pas de courant.","السكر يذوب على شكل جزيئات متعادلة بلا أيونات: لا يمر تيار."],["Solution acide qui contient des ions : elle conduit le courant.","محلول حمضي يحتوي على أيونات: يوصل التيار."],["Métal : il contient des électrons libres qui se déplacent. Le courant est un déplacement d'électrons.","فلز: يحتوي على إلكترونات حرة تتحرك. التيار هو حركة إلكترونات."],["Métal : électrons libres, il conduit le courant.","فلز: إلكترونات حرة، فهو يوصل التيار."],
["Choisir le récepteur","اختر المستقبِل"],["L'interrupteur K est ouvert : pas de courant, aucune conversion d'énergie. Ferme K.","القاطع K مفتوح: لا تيار ولا تحول للطاقة. أغلق K."],["La lampe transforme l'énergie électrique en énergie lumineuse, mais une partie est perdue sous forme de chaleur.","المصباح يحوّل الطاقة الكهربائية إلى طاقة ضوئية، لكن جزءا منها يضيع على شكل حرارة."],["La résistance transforme toute l'énergie électrique reçue en chaleur : c'est l'effet Joule.","المقاومة تحوّل كل الطاقة الكهربائية المستقبَلة إلى حرارة: إنه مفعول جول."],["Le moteur transforme l'énergie électrique en énergie mécanique (rotation), avec un peu de chaleur.","المحرك يحوّل الطاقة الكهربائية إلى طاقة ميكانيكية (دوران) مع قليل من الحرارة."],["L'électrolyseur transforme l'énergie électrique en énergie chimique (décomposition de la solution), avec un peu de chaleur.","المحلل الكهربائي يحوّل الطاقة الكهربائية إلى طاقة كيميائية (تفكيك المحلول) مع قليل من الحرارة."],["La pile, elle, transforme de l'énergie chimique en énergie électrique : c'est le ","العمود يحوّل الطاقة الكيميائية إلى طاقة كهربائية: هو "],[" reçoit l'énergie électrique et la transforme."," يستقبل الطاقة الكهربائية ويحوّلها."],
["Angle initial θ₀ : ","الزاوية الابتدائية θ₀ : "],["Longueur l :","الطول l :"],["Masse m :","الكتلة m :"],["Période mesurée :","الدور المقاس :"],["Formule (petits angles) : ","العلاقة (زوايا صغيرة) : "],["La période ne dépend pas de la masse. Elle augmente avec la longueur. Pour de petits angles (θ₀ ≤ 20° environ), elle ne dépend presque pas de l'angle.","الدور لا يتعلق بالكتلة، ويزداد مع الطول. من أجل زوايا صغيرة (θ₀ ≤ 20° تقريبا) لا يتعلق تقريبا بالزاوية."],["g = 9,8 m/s². ","g = 9,8 m/s². "],
["Volume V : ","الحجم V : "],["Lâcher / Suspendre","أفلت / علّق"],["Suspendre au dynamomètre","علّق في الربيعة"],["Poids P = ρₒ·V·g = ","الوزن P = ρₒ·V·g = "],["Poussée Π = ρₗ·V","الدافعة Π = ρₗ·V"],["Poids apparent P","الوزن الظاهري P"],["Π < P : l'objet coule (il est plus dense que le liquide).","Π < P : الجسم يغرق (كثافته أكبر من كثافة السائل)."],["Π = P : l'objet flotte (masse volumique de l'objet < celle du liquide).","Π = P : الجسم يطفو (كتلته الحجمية أقل من كتلة السائل الحجمية)."],["Π est le poids du liquide déplacé. Elle ne dépend pas du matériau de l'objet, seulement du liquide et du volume immergé.","Π هي وزن السائل المزاح. لا تتعلق بمادة الجسم بل بالسائل وبالحجم المغمور فقط."],[" (objet entièrement immergé)"," (الجسم مغمور كليا)"],[" (objet qui flotte : "," (الجسم يطفو: "],[" % immergé)"," % مغمور)"],["g = 9,8 N/kg. Les masses volumiques sont des valeurs usuelles arrondies. ","g = 9,8 N/kg. الكتل الحجمية قيم تقريبية معتادة. "],
["Plonge un objet dans un liquide et compare son poids et la poussée.","اغمر جسما في سائل وقارن بين وزنه والدافعة."]
].sort(function(a,b){return b[0].length-a[0].length});
var AR=/[\u0600-\u06FF]/,LA=/[A-Za-zÀ-ÿ]/;
function frOf(t){if(t.indexOf(' · ')<0)return t;var ps=t.split(' · ');if(!ps.some(function(p){return AR.test(p)})||!ps.some(function(p){return !AR.test(p)&&LA.test(p)}))return t;return ps.filter(function(p){return !AR.test(p)}).join(' · ')}
function arOf(t){var m=t.match(/^(\s*)([\s\S]*?)(\s*)$/),lead=m[1],c=m[2],tail=m[3];
 if(c.indexOf(' · ')>=0){var ps=c.split(' · ');var a=ps.filter(function(p){return AR.test(p)});if(a.length&&ps.some(function(p){return !AR.test(p)&&LA.test(p)}))return lead+a.join(' ')+tail}
 if(AR.test(c))return t;
 if(EX[c])return lead+EX[c]+tail;
 var mm=c.match(/^(.+?) \(([\d.,]+)\)$/);if(mm&&EX[mm[1]])return lead+EX[mm[1]]+' ('+mm[2]+')'+tail;
 var o=t;SUB.forEach(function(p){if(o.indexOf(p[0])>=0)o=o.split(p[0]).join(p[1])});
 if(o===t){var x=o.replace(/(\d) div\b/g,'$1 تدريجة');for(var k in EX){if(x==k)x=EX[k]}o=x}
 else o=o.replace(/(\d) div\b/g,'$1 تدريجة');
 Object.keys(EX).forEach(function(k){if(k.length>9&&o.indexOf(k)>=0)o=o.split(k).join(EX[k])});
 return o}
var M=new WeakMap(),busy=false;
function conv(n){var v=n.nodeValue;if(!v||!v.trim())return;var r=M.get(n);if(!r||r.out!==v)r={src:v};var o=lang=='ar'?arOf(r.src):frOf(r.src);r.out=o;M.set(n,r);if(o!==v)n.nodeValue=o}
function walk(root){if(root.nodeType==3){conv(root);return}if(root.nodeType!=1)return;var tg=root.tagName;if(tg=='SCRIPT'||tg=='STYLE')return;var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode&&n.parentNode.tagName;return p=='SCRIPT'||p=='STYLE'?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}}),a=[],x;while(x=w.nextNode())a.push(x);a.forEach(conv)}
function apply(){busy=true;var d=document.documentElement;d.lang=lang;d.dir=lang=='ar'?'rtl':'ltr';walk(document.body);var b=document.getElementById('lklang');if(b)b.textContent=lang=='ar'?'FR':'عربي';busy=false}
function mount(){if(!document.getElementById('lklang')){var b=document.createElement('button');b.id='lklang';b.type='button';b.setAttribute('aria-label','Langue / اللغة');b.onclick=function(){lang=lang=='ar'?'fr':'ar';try{localStorage.setItem(K,lang)}catch(e){}apply()};document.body.appendChild(b)}apply();
 new MutationObserver(function(ms){if(busy)return;busy=true;ms.forEach(function(m){if(m.type=='characterData')conv(m.target);else m.addedNodes.forEach(function(n){walk(n)})});busy=false}).observe(document.body,{childList:true,subtree:true,characterData:true})}
window.LabLang={get:function(){return lang},apply:apply};
if(document.readyState=='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
