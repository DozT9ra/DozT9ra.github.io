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
  function rd(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
  function wr(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function mapS(){var m=rd('pay_sessions');return (m&&typeof m==='object')?m:{}}
  function activeS(){var m=mapS(),a=rd('pay_active');if(a&&m[a])return m[a];var ks=Object.keys(m);return ks.length?m[ks[0]]:null}
  function dropSess(t){var m=mapS();Object.keys(m).forEach(function(k){if(m[k].token===t)delete m[k]});wr('pay_sessions',Object.keys(m).length?m:null);var ks=Object.keys(m);wr('pay_active',ks.length?ks[0]:null);var k=ks.length?ks[0]:null;wr('pay_session',k?{token:m[k].token,email:m[k].email,username:m[k].username||'',role:m[k].role}:null);try{sessionStorage.removeItem('9s_ok')}catch(e){}}
  var s=null;try{s=activeS()||JSON.parse(localStorage.getItem('pay_session')||'null')}catch(e){}
  if(!s||!s.token){out();return}
  try{var ok=JSON.parse(sessionStorage.getItem('9s_ok')||'null');if(ok&&ok.t===s.token&&Date.now()-ok.at<600000){show();return}}catch(e){}
  fetch(U+'/rest/v1/rpc/my_lessons',{method:'POST',headers:{'Content-Type':'application/json','apikey':K,'Authorization':'Bearer '+K,'Content-Profile':'pay','Accept-Profile':'pay'},body:JSON.stringify({p_token:s.token})})
   .then(function(r){return r.json()})
   .then(function(d){
     if(d&&d.ok){try{sessionStorage.setItem('9s_ok',JSON.stringify({t:s.token,at:Date.now()}))}catch(e){} show()}
     else{try{dropSess(s.token)}catch(e){} out()}
   })
   .catch(function(){out()});
  setTimeout(function(){if(de.style.visibility==='hidden')out()},8000);
})();
