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
 var rows=[],main=$('main'),p=document.createElement('div');p.className='card lkp';
 p.innerHTML='<h2>دفتر التجربة · Carnet d\'expérience</h2><div class="seg"><button id="lkAdd" class="on">＋ تسجيل القياس · Enregistrer la mesure</button></div><div style="overflow:auto;margin-top:10px" id="lkT"></div><div id="lkG"></div>'
 +'<label class="lkl">اسم التلميذ · Nom de l\'élève<input id="lkN" type="text" maxlength="40"></label><label class="lkl">ملاحظات · Observations<textarea id="lkO" rows="2" maxlength="300"></textarea></label>'
 +'<label class="lkl lkch"><input type="checkbox" id="lkTm"> وضع الأستاذ · Mode enseignant</label><label class="lkl" id="lkTw" style="display:none">تعليمات للتلاميذ · Consigne<textarea id="lkTc" rows="2" maxlength="300"></textarea></label>'
 +'<div class="seg" style="margin-top:8px"><button id="lkS">حفظ · Sauvegarder</button><button id="lkP">طباعة (أبيض/أسود) · Imprimer N&amp;B</button><button id="lkSh">مشاركة · Partager</button><button id="lkC">مسح · Effacer</button></div><div id="lkM" class="note"></div><p class="note"><a href="./myexp.html" style="color:#2d6ae3">تجاربي المحفوظة · Mes expériences ←</a></p>';
 main.appendChild(p);
 function meta(){return{date:new Date().toLocaleDateString('fr-FR'),name:$('#lkN').value,note:$('#lkO').value,teacher:$('#lkTm').checked?$('#lkTc').value:''}}
 function draw(){$('#lkT').innerHTML=table(cfg,rows,true);$('#lkG').innerHTML=graph(cfg,rows,false);document.querySelectorAll('.lkx').forEach(function(b){b.onclick=function(){rows.splice(+b.dataset.i,1);draw()}})}
 function msg(t){$('#lkM').textContent=t}
 $('#lkAdd').onclick=function(){var r=cfg.row();if(!r){msg('لا يمكن تسجيل القياس الآن · Mesure impossible pour le moment.');return}rows.push(r);draw();msg('تم التسجيل ✓ · Mesure enregistrée ('+rows.length+')')};
 $('#lkTm').onchange=function(){$('#lkTw').style.display=this.checked?'':'none'};
 $('#lkC').onclick=function(){rows=[];draw();msg('')};
 $('#lkP').onclick=function(){printHTML(cfg,rows,meta())};
 $('#lkS').onclick=function(){if(!rows.length){msg('سجّل قياسا أولا · Enregistre d\'abord une mesure.');return}var a=store(),m=meta();a.unshift({id:cfg.id,title:cfg.title,date:m.date,name:m.name,note:m.note,teacher:m.teacher,cols:cfg.cols,x:cfg.x,y:cfg.y,rows:rows,t:Date.now()});put(a.slice(0,40));msg('تم الحفظ في هذا الجهاز ✓ · Sauvegardé sur cet appareil')};
 $('#lkSh').onclick=function(){var t=shareText(cfg,rows,meta());if(navigator.share){navigator.share({title:cfg.title,text:t}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(t).then(function(){msg('تم نسخ النتيجة ✓ · Résultat copié')})}else msg(t)};
 draw()},
 graph:graph,table:table,report:report,store:store,put:put,print:printHTML};
})();
