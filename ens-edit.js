/* 9raSmart - teacher editing layer (test build)
   - applies the signed-in teacher's own saved copy of a jodadat page
   - lets him edit it (all text), set his school logo, school/teacher name, school season
   - saves it against his account only (pay.overrides), base sheet in storage never modified
   - exports the copy he sees as A4 PDF (browser print, same DOM, same pagination)
   Everything restored from the database goes through a strict allowlist sanitiser. */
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
  var state = { logo: null, name: '', season: SEASON_DEFAULT, role: null };

  function rpc(fn, body) {
    return fetch(SUPA_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
  }

  /* ---------- sanitiser: allowlist, nothing else survives ---------- */
  var TAGS = { DIV: 1, SPAN: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, P: 1, H2: 1, H3: 1, H4: 1,
    TABLE: 1, THEAD: 1, TBODY: 1, TFOOT: 1, TR: 1, TD: 1, TH: 1, UL: 1, OL: 1, LI: 1, IMG: 1,
    SMALL: 1, HR: 1, SUP: 1, SUB: 1, BDI: 1, SECTION: 1, HEADER: 1, FOOTER: 1, DL: 1, DT: 1, DD: 1, BR2: 0 };
  var PROPS = ('display max-height max-width object-fit white-space margin margin-top margin-bottom ' +
    'margin-left margin-right padding padding-top padding-bottom padding-left padding-right color ' +
    'background background-color border border-radius border-top border-bottom border-collapse font-size ' +
    'font-weight font-style text-align text-decoration vertical-align width height line-height list-style').split(' ');
  var PROPS_OK = {}; PROPS.forEach(function (p) { PROPS_OK[p] = 1; });

  function cleanStyle(v) {
    if (!v) return '';
    if (/url\s*\(|expression|javascript:|@import|behavior/i.test(v)) return '';
    return v.split(';').map(function (d) {
      var i = d.indexOf(':'); if (i < 0) return '';
      var p = d.slice(0, i).trim().toLowerCase(), val = d.slice(i + 1).trim();
      if (!PROPS_OK[p]) return '';
      if (/[<>"\\]/.test(val)) return '';
      return p + ':' + val;
    }).filter(Boolean).join(';');
  }
  function okImgSrc(v) { return /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=\s]+$/.test(v || ''); }

  function sanitize(root) {
    var all = root.querySelectorAll('*');
    for (var i = all.length - 1; i >= 0; i--) {
      var el = all[i];
      var tag = el.tagName.toUpperCase();
      if (!TAGS[tag] || !TAGS[tag]) { el.parentNode && el.parentNode.removeChild(el); continue; }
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

  /* ---------- dom helpers ---------- */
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

  /* replace the sheets with the teacher's saved copy (sanitised), keeping the page's own top bar */
  function restore(html) {
    var box = document.createElement('div');
    box.innerHTML = html;
    sanitize(box);
    var nodes = [].slice.call(box.children).filter(function (n) { return n.classList && n.classList.contains('sheet'); });
    if (!nodes.length) return false;
    sheets().forEach(function (s) { s.parentNode && s.parentNode.removeChild(s); });
    nodes.forEach(function (n) { wrap.appendChild(n); });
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
    'body.ens-editing{padding-bottom:112px}',
    '#ens-bar{position:fixed;inset-inline:0;bottom:0;z-index:9999;background:#fff;border-top:2px solid #fbbf24;box-shadow:0 -8px 24px rgba(11,42,107,.14);padding:8px 10px;display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;font-family:inherit}',
    '#ens-bar label{font-size:12px;font-weight:700;color:#0b2a6b;display:flex;flex-direction:column;gap:2px}',
    '#ens-bar input[type=text]{border:1px solid #cbd5e1;border-radius:8px;padding:5px 8px;font-size:13px;font-family:inherit;min-width:118px}',
    '#ens-bar input[type=file]{font-size:11px;max-width:148px}',
    '#ens-bar button{border:0;border-radius:10px;padding:9px 14px;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit;background:linear-gradient(135deg,#2563eb,#1a46b8);color:#fff}',
    '#ens-bar button.alt{background:#e5e7eb;color:#1f2937}',
    '#ens-msg{font-size:12px;font-weight:700;color:#16a34a}',
    '[contenteditable=true]{outline:1px dashed #c7d2fe;outline-offset:2px}',
    '[contenteditable=true]:focus{outline:2px solid #2563eb}',
    '@media print{@page{size:A4;margin:10mm}html,body{background:#fff!important}body{padding:0!important}#ens-bar,.top,.noprint{display:none!important}.wrap{max-width:none;padding:0;margin:0}.sheet{box-shadow:none!important;border:0!important;border-radius:0!important;page-break-after:always;break-after:page;padding:0!important;margin:0!important}.sheet:last-child{page-break-after:auto;break-after:auto}}'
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
    buildBar(!!d.saved);
  }).catch(function () {});

  function buildBar(saved) {
    document.body.classList.add('ens-editing');
    sheets().forEach(function (sh) { sh.setAttribute('contenteditable', 'true'); });
    var bar = document.createElement('div');
    bar.id = 'ens-bar'; bar.dir = 'rtl';
    bar.innerHTML =
      '<label>شعار المؤسسة<input type="file" id="ens-logo" accept="image/png,image/jpeg,image/webp"></label>' +
      '<label>اسم المؤسسة / الأستاذ<input type="text" id="ens-org"></label>' +
      '<label>الموسم الدراسي<input type="text" id="ens-season"></label>' +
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
      if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) { msg('الشعار يجب أن يكون صورة PNG أو JPG', false); return; }
      if (f.size > 600000) { msg('حجم الصورة كبير جدا (الحد 600 كيلوبايت)', false); return; }
      var fr = new FileReader();
      fr.onload = function () {
        if (!okImgSrc(fr.result) || fr.result.length > MAX_LOGO) { msg('الشعار مرفوض', false); return; }
        state.logo = fr.result; applyAll(); msg('الشعار جاهز - اضغط حفظ');
      };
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
