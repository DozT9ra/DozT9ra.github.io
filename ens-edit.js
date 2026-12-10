/* 9raSmart - teacher editing layer (test build)
   Runs on a jodadat page after the sheet is rendered.
   - restores the signed-in teacher's own saved copy (pay.overrides), sanitised
   - full text editing of his copy, his school logo, school/teacher name, school season
   - saves it against his account only; the base sheet in storage is never modified
   - prints / exports the copy he sees (A4, same DOM, same pagination)
   Nothing is applied to pupils; a pupil never receives another account's copy. */
(function () {
  var SUPA_URL = 'https://gcsopaaztaksghkaoqvm.supabase.co';
  var SUPA_KEY = 'sb_publishable_yh-wYfzGW120dnYZm9Bj3Q_OxOIYHjU';
  var PAGE = new URLSearchParams(location.search).get('p');
  var sess = null;
  try { sess = (window.S9S && window.S9S.active()) || JSON.parse(localStorage.getItem('pay_session') || 'null'); } catch (e) {}
  if (!sess || !sess.token || !PAGE) return;
  var TOKEN = sess.token;

  var SEASON_DEFAULT = '2026/2027';
  var MAX_LOGO = 300000;
  var wrap = document.querySelector('.wrap');
  if (!wrap) return;
  var state = { logo: null, name: '', tname: '', season: SEASON_DEFAULT, role: null };

  function rpc(fn, body) {
    return fetch(SUPA_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json', 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY,
        'Content-Profile': 'pay', 'Accept-Profile': 'pay'
      },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
  }

  /* ---------- sanitiser: allowlist only ---------- */
  var TAGS = { DIV: 1, SPAN: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, P: 1, H2: 1, H3: 1, H4: 1,
    TABLE: 1, THEAD: 1, TBODY: 1, TFOOT: 1, TR: 1, TD: 1, TH: 1, UL: 1, OL: 1, LI: 1, IMG: 1,
    SMALL: 1, HR: 1, SUP: 1, SUB: 1, BDI: 1, SECTION: 1, HEADER: 1, FOOTER: 1, DL: 1, DT: 1, DD: 1 };
  var PROPS = ('display max-height max-width object-fit white-space margin margin-top margin-bottom ' +
    'margin-left margin-right padding padding-top padding-bottom padding-left padding-right color ' +
    'background background-color border border-radius border-top border-bottom border-collapse font-size ' +
    'font-weight font-style text-align text-decoration vertical-align width height line-height list-style').split(' ');
  var PROPS_OK = {}; PROPS.forEach(function (p) { PROPS_OK[p] = 1; });

  function cleanStyle(v) {
    if (!v || /url\s*\(|expression|javascript:|@import|behavior/i.test(v)) return '';
    return v.split(';').map(function (d) {
      var i = d.indexOf(':'); if (i < 0) return '';
      var p = d.slice(0, i).trim().toLowerCase(), val = d.slice(i + 1).trim();
      if (!PROPS_OK[p] || /[<>"\\]/.test(val)) return '';
      return p + ':' + val;
    }).filter(Boolean).join(';');
  }
  function okImgSrc(v) { return /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=\s]+$/.test(v || ''); }

  function sanitize(root) {
    var all = root.querySelectorAll('*');
    for (var i = all.length - 1; i >= 0; i--) {
      var el = all[i], tag = el.tagName.toUpperCase();
      if (!TAGS[tag]) { if (el.parentNode) el.parentNode.removeChild(el); continue; }
      var attrs = [].slice.call(el.attributes);
      for (var j = 0; j < attrs.length; j++) {
        var a = attrs[j], n = a.name.toLowerCase(), v = a.value;
        if (n === 'class' || n === 'dir' || n === 'lang' || n === 'colspan' || n === 'rowspan' || n === 'data-ed') continue;
        if (n === 'style') { var s = cleanStyle(v); if (s) el.setAttribute('style', s); else el.removeAttribute('style'); continue; }
        if (tag === 'IMG' && n === 'src' && okImgSrc(v)) continue;
        if (tag === 'IMG' && (n === 'alt' || n === 'width' || n === 'height')) continue;
        el.removeAttribute(a.name);
      }
      if (tag === 'IMG' && !okImgSrc(el.getAttribute('src') || '')) el.removeAttribute('src');
    }
    return root;
  }

  /* ---------- dom ---------- */
  function sheets() { return [].slice.call(document.querySelectorAll('.sheet')); }
  function isAr(el) { return (el.getAttribute('dir') || '') === 'rtl' || (el.getAttribute('lang') || '') === 'ar'; }

  function ensureSeason(sheet, val) {
    var s = sheet.querySelector('.season');
    if (!s) {
      s = document.createElement('div');
      s.className = 'season'; s.setAttribute('data-ed', '');
      var brand = sheet.querySelector('.brand');
      if (brand && brand.parentNode) brand.parentNode.insertBefore(s, brand.nextSibling);
      else sheet.insertBefore(s, sheet.firstChild);
    }
    s.textContent = (isAr(sheet) ? 'الموسم الدراسي : ' : 'Année scolaire : ') + val;
  }
  function ensureOrg(sheet, val) {
    var box = sheet.querySelector('.brand .l');
    if (!box) return;
    var o = box.querySelector('.orgname');
    if (!o) { o = document.createElement('div'); o.className = 'orgname'; o.setAttribute('data-ed', ''); box.appendChild(o); }
    o.textContent = val || '';
    o.style.display = val ? '' : 'none';
  }
  function applyLogo(sheet, dataUrl) {
    var imgs = sheet.querySelectorAll('.schoolLogo');
    for (var i = 0; i < imgs.length; i++) {
      if (dataUrl && okImgSrc(dataUrl)) { imgs[i].src = dataUrl; imgs[i].style.display = 'inline-block'; }
      else { imgs[i].removeAttribute('src'); imgs[i].style.display = 'none'; }
    }
  }
  function fillTeacherCell(sheet, name) {
    if (!name) return;
    var tds = sheet.querySelectorAll('table.meta td.k');
    for (var i = 0; i < tds.length; i++) {
      if (/الأستاذ|Enseignant/i.test(tds[i].textContent)) {
        var v = tds[i].nextElementSibling;
        if (!v) continue;
        var cur = v.textContent.trim();
        if (!cur || cur === state.name) v.textContent = name;
      }
    }
  }
  function applyAll() {
    sheets().forEach(function (sh) {
      ensureSeason(sh, state.season);
      ensureOrg(sh, state.name);
      applyLogo(sh, state.logo);
      fillTeacherCell(sh, state.tname || state.name);
    });
  }

  function restore(html) {
    var box = document.createElement('div');
    box.innerHTML = html;
    sanitize(box);
    var nodes = [].slice.call(box.children).filter(function (n) { return n.classList && n.classList.contains('sheet'); });
    if (!nodes.length) return false;
    var eb = document.getElementById('edbtn');
    var bar = eb ? eb.parentElement : wrap.querySelector('.noprint:not(.top)');
    sheets().forEach(function (s) { if (s.parentNode) s.parentNode.removeChild(s); });
    nodes.forEach(function (n) { wrap.insertBefore(n, bar || null); });
    return true;
  }
  function collect() {
    return sheets().map(function (s) { return s.outerHTML; }).join('\n');
  }

  /* ---------- styles ---------- */
  var st = document.createElement('style');
  st.textContent = [
    '.season{font-size:12px;font-weight:700;color:#0b2a6b;background:#eef2ff;border-radius:8px;padding:4px 10px;display:inline-block;margin:2px 0 8px}',
    '.brand .l .orgname{font-size:13px;font-weight:800;color:#0b2a6b;margin-top:4px}',
    '#ens-ctl{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 6px}',
    '#ens-ctl input[type=text]{border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;font-size:12px;font-family:inherit;width:132px}',
    '#ens-ctl button{border:0;border-radius:10px;padding:9px 14px;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit;background:linear-gradient(135deg,#2563eb,#1a46b8);color:#fff}',
    '#ens-msg{font-size:12px;font-weight:700;color:#16a34a}',
    '.sheet[contenteditable=true]{outline:1px dashed #c7d2fe;outline-offset:2px}',
    '@media print{@page{size:A4;margin:10mm}html,body{background:#fff!important}body{padding:0!important}.noprint,.top{display:none!important}.wrap{max-width:none;padding:0;margin:0}.sheet{box-shadow:none!important;border:0!important;border-radius:0!important;page-break-after:always;break-after:page;padding:0!important;margin:0!important}.sheet:last-child{page-break-after:auto;break-after:auto}}'
  ].join('\n');
  document.head.appendChild(st);

  /* ---------- boot ---------- */
  rpc('my_override', { p_token: TOKEN, p_page: PAGE }).then(function (d) {
    if (!d || !d.ok) return;
    state.role = d.role;
    state.logo = okImgSrc(d.logo) ? d.logo : null;
    state.name = d.name || '';
    state.season = (d.season && d.season.trim()) || SEASON_DEFAULT;
    if (d.html) restore(d.html);
    applyAll();
    if (d.role !== 'teacher') return;
    wireBar(!!d.saved);
  }).catch(function () {});

  function wireBar(saved) {
    var eb = document.getElementById('edbtn');
    var bar = eb ? eb.parentElement : wrap.querySelector('.noprint:not(.top)');
    if (!bar) return;
    var ctl = document.createElement('span');
    ctl.id = 'ens-ctl'; ctl.dir = 'rtl';
    ctl.innerHTML =
      '<input type="text" id="ens-org" placeholder="اسم المؤسسة / École">' +
      '<input type="text" id="ens-tname" placeholder="الأستاذ(ة) / Enseignant">' +
      '<input type="text" id="ens-season" placeholder="الموسم الدراسي">' +
      '<button id="ens-save">💾 حفظ</button>' +
      '<span id="ens-msg">' + (saved ? 'نسختك الخاصة محفوظة' : '') + '</span>';
    bar.appendChild(ctl);
    ctl.querySelector('#ens-org').value = state.name || '';
    ctl.querySelector('#ens-season').value = state.season || SEASON_DEFAULT;
    ctl.querySelector('#ens-tname').value = state.tname || '';
    ctl.querySelector('#ens-org').addEventListener('input', function () { state.name = this.value; applyAll(); });
    ctl.querySelector('#ens-tname').addEventListener('input', function () { state.tname = this.value; applyAll(); });
    ctl.querySelector('#ens-season').addEventListener('input', function () { state.season = this.value; applyAll(); });
    ctl.querySelector('#ens-save').addEventListener('click', save);

    /* the sheet's own Modifier now edits the whole copy, and its logo picker feeds the saved copy */
    window.toggleEdit = function (btn) {
      var on = sheets()[0] && sheets()[0].getAttribute('contenteditable') === 'true';
      sheets().forEach(function (sh) { sh.setAttribute('contenteditable', on ? 'false' : 'true'); });
      if (btn) btn.textContent = on ? '✏️ Modifier' : '✔ Terminer';
      document.body.classList.toggle('editing', !on);
    };
    window.setLogo = function (inp) {
      var f = inp.files && inp.files[0]; if (!f) return;
      if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) { msg('الشعار يجب أن يكون صورة PNG أو JPG', false); return; }
      if (f.size > 800000) { msg('حجم الصورة كبير جدا', false); return; }
      var fr = new FileReader();
      fr.onload = function () {
        if (!okImgSrc(fr.result) || fr.result.length > MAX_LOGO) { msg('الشعار مرفوض', false); return; }
        state.logo = fr.result; applyAll(); msg('الشعار جاهز - اضغط حفظ');
      };
      fr.readAsDataURL(f);
    };
  }

  function msg(t, ok) {
    var m = document.getElementById('ens-msg');
    if (!m) return;
    m.textContent = t;
    m.style.color = ok === false ? '#dc2626' : '#16a34a';
  }

  function save() {
    var clean = document.createElement('div');
    clean.innerHTML = collect();
    sanitize(clean);
    var html = [].slice.call(clean.children).map(function (n) { return n.outerHTML; }).join('\n');
    msg('جارٍ الحفظ…');
    rpc('save_override', {
      p_token: TOKEN, p_page: PAGE, p_logo: state.logo, p_name: state.name,
      p_html: html, p_season: state.season
    }).then(function (r) {
      if (r && r.ok) msg('تم حفظ نسختك الخاصة');
      else msg('لم يتم الحفظ: ' + ((r && r.error) || 'خطأ'), false);
    }).catch(function () { msg('لم يتم الحفظ: تعذر الاتصال', false); });
  }
})();
