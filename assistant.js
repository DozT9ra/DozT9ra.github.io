/* 9raSmart pupil assistant widget — floating chat on pupil pages.
   Integration: <script src="./assistant.js?v=1"></script> before </body> in doroos.html and page.html.
   Talks only to the assistant edge function; the pupil session token never leaves the site origin. */
(function () {
  if (window.__n9assistant) return;
  window.__n9assistant = true;
  var SUPA_URL = 'https://gcsopaaztaksghkaoqvm.supabase.co';
  var SUPA_KEY = 'sb_publishable_yh-wYfzGW120dnYZm9Bj3Q_OxOIYHjU';

  function sess() { try { return JSON.parse(localStorage.getItem('pay_session') || 'null'); } catch (e) { return null; } }
  function ar() { try { return localStorage.getItem('9s_lang') === 'ar'; } catch (e) { return false; } }
  function T(k) {
    var t = {
      btn: ar() ? 'المساعد الذكي' : 'Assistant intelligent',
      title: ar() ? 'مساعد 9raSmart الذكي' : 'Assistant 9raSmart',
      hello: ar() ? 'سلام! أنا مساعدك الذكي. اسألني أي سؤال عن دروسك.' : "Salut ! Je suis ton assistant. Pose-moi une question sur tes leçons.",
      ph: ar() ? 'اكتب سؤالك هنا…' : 'Écris ta question ici…',
      send: ar() ? 'أرسل' : 'Envoyer',
      login: ar() ? 'سجل الدخول أولا بالبريد والرمز.' : "Connecte-toi d'abord avec ton e-mail et ton code.",
      limit: ar() ? 'وصلت للحد اليومي من الأسئلة. عد غدا!' : "Tu as atteint la limite du jour. Reviens demain !",
      busy: ar() ? 'المساعد مشغول الآن، جرب بعد قليل.' : "L'assistant est occupé, réessaie dans un moment.",
      blocked: ar() ? 'ما نقدرش نجاوب على هذا السؤال. جرب سؤالا عن الدروس.' : "Je ne peux pas répondre à cette question. Essaie une question sur les leçons.",
      err: ar() ? 'حدث خطأ. أعد المحاولة.' : 'Une erreur est survenue. Réessaie.',
      left: ar() ? 'سؤالا متبقيا اليوم' : 'questions restantes aujourd\'hui'
    };
    return t[k];
  }

  var css = document.createElement('style');
  css.textContent =
    '#n9aBtn{position:fixed;right:14px;bottom:14px;z-index:9998;display:flex;align-items:center;gap:8px;' +
    'background:linear-gradient(135deg,#ffd94d,#f5b301);color:#0b2a6b;border:0;border-radius:99px;padding:12px 18px;' +
    'font:800 15px Cairo,system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 26px rgba(11,42,107,.35)}' +
    '#n9aBtn:hover{transform:translateY(-1px)}' +
    '#n9aBox{position:fixed;right:14px;bottom:76px;z-index:9999;width:min(370px,calc(100vw - 28px));' +
    'max-height:min(560px,calc(100dvh - 100px));display:none;flex-direction:column;background:#fff;border-radius:20px;' +
    'box-shadow:0 18px 50px rgba(11,42,107,.35);overflow:hidden;font-family:Cairo,system-ui,sans-serif}' +
    '#n9aBox.on{display:flex}' +
    '#n9aBox .hd{background:#0b2a6b;color:#fff;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;font-weight:800;font-size:15px}' +
    '#n9aBox .hd b{display:flex;align-items:center;gap:8px}' +
    '#n9aBox .hd button{background:none;border:0;color:#fff;font-size:17px;cursor:pointer;line-height:1}' +
    '#n9aLog{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f4f6fb}' +
    '#n9aLog .m{max-width:86%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.65;white-space:pre-wrap;word-break:break-word}' +
    '#n9aLog .u{align-self:flex-end;background:#0b2a6b;color:#fff;border-end-end-radius:4px}' +
    '#n9aLog .b{align-self:flex-start;background:#fff;color:#1b2430;border-end-start-radius:4px;box-shadow:0 3px 10px rgba(11,42,107,.08)}' +
    '#n9aLog .b.wr{color:#b91c1c}' +
    '#n9aFt{display:flex;gap:8px;padding:10px;border-top:1px solid #e6eaf3;background:#fff}' +
    '#n9aFt input{flex:1;border:1.5px solid #d5dceb;border-radius:12px;padding:9px 11px;font:600 14px Cairo,system-ui,sans-serif;outline:none}' +
    '#n9aFt input:focus{border-color:#2f7bff}' +
    '#n9aFt button{background:#0b2a6b;color:#fff;border:0;border-radius:12px;padding:0 16px;font:800 14px Cairo,system-ui,sans-serif;cursor:pointer}' +
    '#n9aLeft{padding:0 12px 8px;font-size:11.5px;color:#7a869c;background:#fff}';
  document.head.appendChild(css);

  var btn = document.createElement('button');
  btn.id = 'n9aBtn';
  btn.innerHTML = '<img src="./3-owl192.png" alt="" style="width:22px;height:22px"><span>' + T('btn') + '</span>';

  var box = document.createElement('div');
  box.id = 'n9aBox';
  box.dir = ar() ? 'rtl' : 'ltr';
  box.innerHTML =
    '<div class="hd"><b><img src="./3-owl192.png" alt="" style="width:24px;height:24px"> ' + T('title') + '</b><button type="button" aria-label="close">✕</button></div>' +
    '<div id="n9aLog"></div>' +
    '<div id="n9aFt"><input maxlength="500" placeholder="' + T('ph') + '"><button type="button">' + T('send') + '</button></div>' +
    '<div id="n9aLeft" style="display:none"></div>';
  btn.style.display = 'none';
  document.body.appendChild(btn);
  document.body.appendChild(box);

  var log = box.querySelector('#n9aLog');
  var inp = box.querySelector('input');
  var history = [];

  function add(cls, txt) {
    txt = String(txt).replace(/\*\*/g, '');
    var d = document.createElement('div');
    d.className = 'm ' + cls;
    d.textContent = txt;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }
  function currentPage() {
    try { return new URLSearchParams(location.search).get('p') || null; } catch (e) { return null; }
  }

  function ask() {
    var q = inp.value.trim();
    if (!q) return;
    inp.value = '';
    add('u', q);
    var s = sess();
    if (!s || !s.token) { add('b wr', T('login')); return; }
    var thinking = add('b', '…');
    fetch(SUPA_URL + '/functions/v1/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPA_KEY },
      body: JSON.stringify({ token: s.token, question: q, page: currentPage(), history: history.slice(-4) })
    }).then(function (r) { return r.json(); }).then(function (d) {
      thinking.remove();
      if (d && d.ok) {
        add('b', d.answer);
        history.push({ q: q, a: d.answer });
        if (typeof d.remaining === 'number') {
          var L = box.querySelector('#n9aLeft');
          L.style.display = 'block';
          L.textContent = d.remaining + ' ' + T('left');
        }
      } else {
        var e = d && d.error;
        add('b wr', e === 'limit' ? T('limit') : e === 'busy' ? T('busy') : e === 'blocked' ? T('blocked') : e === 'no_session' ? T('login') : T('err'));
      }
    }).catch(function () { thinking.remove(); add('b wr', T('err')); });
  }

  btn.onclick = function () {
    box.classList.toggle('on');
    if (box.classList.contains('on') && !log.children.length) { add('b', T('hello')); inp.focus(); }
  };
  box.querySelector('.hd button').onclick = function () { box.classList.remove('on'); };
  box.querySelector('#n9aFt button').onclick = ask;
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') ask(); });

  /* Only logged-in pupils see the assistant; re-checked so login/logout without reload works. */
  function pupilOk() {
    if (/[?&]r=teacher/.test(location.search)) return false;
    var s = sess();
    return !!(s && s.token && s.role !== 'teacher' && s.role !== 'admin');
  }
  function sync() {
    var on = pupilOk();
    btn.style.display = on ? 'flex' : 'none';
    if (!on) box.classList.remove('on');
  }
  sync();
  setInterval(sync, 2000);
})();
