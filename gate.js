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
  var s=null;try{s=JSON.parse(localStorage.getItem('pay_session')||'null')}catch(e){}
  if(!s||!s.token){out();return}
  try{var ok=JSON.parse(sessionStorage.getItem('9s_ok')||'null');if(ok&&ok.t===s.token&&Date.now()-ok.at<600000){show();return}}catch(e){}
  fetch(U+'/rest/v1/rpc/my_lessons',{method:'POST',headers:{'Content-Type':'application/json','apikey':K,'Authorization':'Bearer '+K,'Content-Profile':'pay','Accept-Profile':'pay'},body:JSON.stringify({p_token:s.token})})
   .then(function(r){return r.json()})
   .then(function(d){
     if(d&&d.ok){try{sessionStorage.setItem('9s_ok',JSON.stringify({t:s.token,at:Date.now()}))}catch(e){} show()}
     else{try{localStorage.removeItem('pay_session')}catch(e){} out()}
   })
   .catch(function(){out()});
  setTimeout(function(){if(de.style.visibility==='hidden')out()},8000);
})();
