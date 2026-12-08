/* iProledge Manuals - paper theme: dark mode switch + search across every Act */
(function () {
  var root = document.body.getAttribute('data-root') || '';
  var html = document.documentElement;

  // theme
  function setTheme(t) {
    if (t) html.dataset.theme = t; else delete html.dataset.theme;
    try { t ? localStorage.setItem('ipl_theme', t) : localStorage.removeItem('ipl_theme'); } catch (e) {}
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = isDark() ? '#12141c' : '#FAF7F0';
  }
  function isDark() {
    return html.dataset.theme === 'dark' || (!html.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  }
  document.querySelectorAll('.js-theme').forEach(function (b) {
    b.addEventListener('click', function () { setTheme(isDark() ? 'light' : 'dark'); });
  });

  // search
  var data = null, box, input, list, last = null;
  function load() {
    if (data) return Promise.resolve(data);
    return fetch(root + 'search.json').then(function (r) { return r.json(); }).then(function (d) { data = d; return d; });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function run() {
    var q = input.value.trim().toLowerCase();
    if (!data) { list.innerHTML = '<p class="ps-hint">Loading…</p>'; return; }
    if (!q) { list.innerHTML = '<p class="ps-hint">Type a section number (like <b>10</b> or <b>2(68)</b>) or a word (like <b>minor</b>, <b>auditor</b>, <b>partner</b>).</p>'; return; }
    var words = q.split(/\s+/), out = [];
    var num = q.replace(/^s(ec(tion)?)?\.?\s*/, '');
    for (var i = 0; i < data.length && out.length < 40; i++) {
      var r = data[i], n = r[1].toLowerCase(), hay = (r[0] + ' ' + r[1] + ' ' + r[2]).toLowerCase(), score = 0;
      if (n === num) score = 3;
      else if (words.every(function (w) { return hay.indexOf(w) > -1; })) score = 1 + (r[4] ? .5 : 0);
      if (score) out.push([score, r]);
    }
    out.sort(function (a, b) { return b[0] - a[0]; });
    list.innerHTML = out.length ? out.slice(0, 30).map(function (x) {
      var r = x[1];
      return '<a class="ps-r" href="' + root + r[3] + '"><span class="ps-n">S. ' + esc(r[1]) + '</span><span class="ps-t">' + esc(r[2]) + '<em>' + esc(r[0]) + (r[4] ? ' · notes' : '') + '</em></span></a>';
    }).join('') : '<p class="ps-hint">Nothing found. Try another word.</p>';
  }
  function open() {
    if (!box) {
      box = document.createElement('div');
      box.className = 'psearch';
      box.innerHTML = '<div class="ps-card" role="dialog" aria-modal="true" aria-label="Search all sections">' +
        '<div class="ps-top"><input type="search" placeholder="Search all 5 Acts: number or word" autocomplete="off"><button type="button" class="ps-x" aria-label="Close">Esc</button></div>' +
        '<div class="ps-list"></div></div>';
      document.body.appendChild(box);
      input = box.querySelector('input'); list = box.querySelector('.ps-list');
      input.addEventListener('input', run);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { var a = list.querySelector('a'); if (a) location.href = a.href; }
      });
      box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('.ps-x')) close(); });
    }
    last = document.activeElement;
    box.classList.add('on'); document.body.classList.add('mm-open');
    input.value = ''; run(); input.focus();
    load().then(run, function () { list.innerHTML = '<p class="ps-hint">Search could not load. Check your connection.</p>'; });
  }
  function close() {
    if (!box) return;
    box.classList.remove('on'); document.body.classList.remove('mm-open');
    if (last) last.focus();
  }
  document.querySelectorAll('.js-search').forEach(function (b) { b.addEventListener('click', open); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && box && box.classList.contains('on')) close();
    var t = e.target.tagName;
    if (e.key === '/' && t !== 'INPUT' && t !== 'TEXTAREA' && t !== 'SELECT' && !(box && box.classList.contains('on'))) { e.preventDefault(); open(); }
  });
})();
