/* 9raSmart - teacher editing layer (test build)
   Applies the signed-in teacher's private override to a jodadat page,
   lets him edit his copy, save it, and export it as A4 PDF.
   The base sheet in storage is never modified. */
(function () {
  var SUPA_URL = 'https://gcsopaaztaksghkaoqvm.supabase.co';
  var SUPA_KEY = 'sb_publishable_yh-wYfzGW120dnYZm9Bj3Q_OxOIYHjU';
  var PAGE = new URLSearchParams(location.search).get('p');
  var sess = null;
  try { sess = (window.S9S && window.S9S.active()) || JSON.parse(localStorage.getItem('pay_session') || 'null'); } catch (e) {}
  if (!sess || !sess.token || !PAGE) return;
  var TOKEN = sess.token;

  function rpc(fn, body) {
    return fetch(SUPA_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
  }

  var SEASON_DEFAULT = '2026/2027';
  var wrap = document.querySelector('.wrap');
  if (!wrap) return;
  var state = { logo: null, name: '', season: SEASON_DEFAULT, role: null };

  function sheets() { return [].slice.call(document.querySelectorAll('.sheet')); }
  function isAr(el) { return (el.getAttribute('dir') || '') === 'rtl' || (el.getAttribute('lang') || '') === 'ar'; }

  function ensureSeason(sheet, val) {
    var s = sheet.querySelector('.season');
    if (!s) {
      s = document.createElement('div');
      s.className = 'season';
      s.setAttribute('data-ed', '');
      var brand = sheet.querySelector('.brand');
      if (brand && brand.parentNode) brand.parentNode.insertBefore(s, brand.nextSibling);
      else sheet.insertBefore(s, sheet.firstChild);
    }
    s.textContent = (isAr(sheet) ? 'الموسم الدراسي : ' : 'Annee scolaire : ') + val;
    return s;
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
      imgs[i].src = dataUrl || '';
      imgs[i].style.display = dataUrl ? 'inline-block' : 'none';
    }
  }
  function fillTeacherCell(sheet, name) {
    if (!name) return;
    var tds = sheet.querySelectorAll('table.meta td.k');
    for (var i = 0; i < tds.length; i++) {
      if (/الأستاذ|Enseignant/i.test(tds[i].textContent)) {
        var v = tds[i].nextElementSibling;
        if (v && !v.textContent.trim()) v.textContent = name;
      }
    }
  }
  function applyAll() {
    sheets().forEach(function (sh) {
      ensureSeason(sh, state.season);
      ensureOrg(sh, state.name);
      applyLogo(sh, state.logo);
      fillTeacherCell(sh, state.name);
    });
  }

  var st = document.createElement('style');
  st.textContent = [
    '.season{font-size:12px;font-weight:700;color:#0b2a6b;background:#eef2ff;border-radius:8px;padding:4px 10px;display:inline-block;margin:2px 0 8px}',
    '.brand .l .orgname{font-size:13px;font-weight:800;color:#0b2a6b;margin-top:4px}',
    'body.ens-editing{padding-bottom:110px}',
    '#ens-bar{position:fixed;inset-inline:0;bottom:0;z-index:9999;background:#fff;border-top:2px solid #fbbf24;box-shadow:0 -8px 24px rgba(11,42,107,.14);padding:8px 10px;display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;font-family:inherit}',
    '#ens-bar label{font-size:12px;font-weight:700;color:#0b2a6b;display:flex;flex-direction:column;gap:2px}',
    '#ens-bar input[type=text]{border:1px solid #cbd5e1;border-radius:8px;padding:5px 8px;font-size:13px;font-family:inherit;min-width:120px}',
    '#ens-bar input[type=file]{font-size:11px;max-width:150px}',
    '#ens-bar button{border:0;border-radius:10px;padding:9px 14px;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit;background:linear-gradient(135deg,#2563eb,#1a46b8);color:#fff}',
    '#ens-bar button.alt{background:#e5e7eb;color:#1f2937}',
    '#ens-msg{font-size:12px;font-weight:700;color:#16a34a}',
    '[contenteditable=true]{outline:1px dashed #c7d2fe;outline-offset:2px}',
    '[contenteditable=true]:focus{outline:2px solid #2563eb}',
    '@media print{@page{size:A4;margin:10mm}body{background:#fff;padding:0!important}#ens-bar,.top,.noprint{display:none!important}.wrap{max-width:none;padding:0}.sheet{box-shadow:none;border:0;border-radius:0;page-break-after:always;padding:0;margin:0}.sheet:last-child{page-break-after:auto}}'
  ].join('\n');
  document.head.appendChild(st);

  rpc('my_override', { p_token: TOKEN, p_page: PAGE }).then(function (d) {
    if (!d || !d.ok) return;
    state.role = d.role;
    state.logo = d.logo || null;
    state.name = d.name || '';
    state.season = d.season || SEASON_DEFAULT;
    if (d.html) wrap.innerHTML = d.html;
    applyAll();
    if (d.role !== 'teacher') return;
    buildBar(d.saved);
  });

  function buildBar(saved) {
    document.body.classList.add('ens-editing');
    sheets().forEach(function (sh) { sh.setAttribute('contenteditable', 'true'); });
    var bar = document.createElement('div');
    bar.id = 'ens-bar'; bar.dir = 'rtl';
    bar.innerHTML =
      '<label>شعار المؤسسة<input type="file" id="ens-logo" accept="image/png,image/jpeg,image/webp"></label>' +
      '<label>اسم المؤسسة / الأستاذ<input type="text" id="ens-org" value=""></label>' +
      '<label>الموسم الدراسي<input type="text" id="ens-season" value=""></label>' +
      '<button id="ens-save">حفظ</button>' +
      '<button id="ens-pdf" class="alt">تصدير PDF</button>' +
      '<span id="ens-msg">' + (saved ? 'نسختك الخاصة محفوظة' : '') + '</span>';
    document.body.appendChild(bar);
    bar.querySelector('#ens-org').value = state.name || '';
    bar.querySelector('#ens-season').value = state.season || SEASON_DEFAULT;
    bar.querySelector('#ens-org').addEventListener('input', function () { state.name = this.value; applyAll(); });
    bar.querySelector('#ens-season').addEventListener('input', function () { state.season = this.value; applyAll(); });
    bar.querySelector('#ens-logo').addEventListener('change', function () {
      var f = this.files && this.files[0]; if (!f) return;
      var fr = new FileReader();
      fr.onload = function () { state.logo = fr.result; applyAll(); msg('الشعار جاهز - اضغط حفظ'); };
      fr.readAsDataURL(f);
    });
    bar.querySelector('#ens-save').addEventListener('click', save);
    bar.querySelector('#ens-pdf').addEventListener('click', function () { window.print(); });
  }

  function msg(t, ok) {
    var m = document.getElementById('ens-msg');
    if (!m) return;
    m.textContent = t;
    m.style.color = ok === false ? '#dc2626' : '#16a34a';
  }

  function save() {
    msg('جارٍ الحفظ…');
    rpc('save_override', {
      p_token: TOKEN, p_page: PAGE, p_logo: state.logo, p_name: state.name,
      p_html: wrap.innerHTML, p_season: state.season
    }).then(function (r) {
      if (r && r.ok) msg('تم حفظ نسختك الخاصة');
      else msg('لم يتم الحفظ: ' + ((r && r.error) || 'خطأ'), false);
    }).catch(function () { msg('لم يتم الحفظ: تعذر الاتصال', false); });
  }
})();
