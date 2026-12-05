// iProledge Manuals - quiz, copy button, section search, and the study game:
// XP, levels, streaks, chapter badges, progress, bottom bar and a free sign-up after 3 sections.
// No dependencies. Everything is saved in this browser only (localStorage).
(function () {
  var KEY = 'ipl_m', USER = 'ipl_user', FREE = 3, SNOOZE = 3;
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var S = store.get(KEY) || {};
  S.xp = S.xp || 0; S.read = S.read || {}; S.q = S.q || {}; S.badges = S.badges || []; S.streak = S.streak || 0;
  function save() { store.set(KEY, S); }
  function user() { var u = store.get(USER); return u && u.phone ? u : null; }
  function readCount() { var n = 0; for (var a in S.read) n += S.read[a].length; return n; }
  function day(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---- levels -----------------------------------------------------------
  var LEVELS = [[0, 'Fresher'], [50, 'Reader'], [150, 'Scholar'], [300, 'Section Hunter'], [500, 'Case Law Pro'], [800, 'Topper'], [1200, 'Legend']];
  function level(xp) {
    var i = 0; while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
    var next = LEVELS[i + 1];
    return { n: i + 1, name: LEVELS[i][1], from: LEVELS[i][0], to: next ? next[0] : null };
  }

  // ---- effects ----------------------------------------------------------
  function pop(text, x, y) {
    var p = h('div', 'xp-pop', esc(text));
    p.style.left = (x || innerWidth / 2) + 'px'; p.style.top = (y || innerHeight / 2) + 'px';
    document.body.appendChild(p); setTimeout(function () { p.remove(); }, 1300);
  }
  function confetti(n) {
    if (calm) return;
    var box = h('div', 'confetti'), cols = ['#EE8201', '#F2C031', '#183262', '#2fb36d', '#e5484d', '#5b8def'];
    for (var i = 0; i < (n || 70); i++) {
      var c = h('i');
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
      c.style.animationDelay = Math.random() * .4 + 's'; c.style.animationDuration = 1.6 + Math.random() * 1.4 + 's';
      box.appendChild(c);
    }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 3400);
  }
  var toastBox;
  function toast(icon, title, line) {
    if (!toastBox) { toastBox = h('div', 'toasts'); toastBox.setAttribute('aria-live', 'polite'); document.body.appendChild(toastBox); }
    var t = h('div', 'toast', '<span class="t-ic">' + icon + '</span><div><b>' + esc(title) + '</b>' + (line ? '<span>' + esc(line) + '</span>' : '') + '</div>');
    toastBox.appendChild(t); setTimeout(function () { t.classList.add('out'); }, 3600); setTimeout(function () { t.remove(); }, 4100);
  }

  // ---- XP + HUD ---------------------------------------------------------
  var hud, bar, ART = document.querySelector('article.content[data-act]');
  function drawHud(bump) {
    if (!hud) {
      var nav = document.querySelector('.nav'); if (!nav) return;
      hud = h('button', 'hud'); hud.type = 'button'; hud.setAttribute('aria-label', 'My progress');
      hud.addEventListener('click', openProgress);
      nav.insertBefore(hud, nav.firstChild);
    }
    hud.innerHTML = '<span class="hud-xp">⚡ <b>' + S.xp + '</b><span class="hud-u"> XP</span></span>' + (S.streak ? '<span class="hud-st">🔥 <b>' + S.streak + '</b></span>' : '');
    if (bump && !calm) { hud.classList.remove('bump'); void hud.offsetWidth; hud.classList.add('bump'); }
  }
  function addXP(n, text, x, y) {
    var before = level(S.xp);
    S.xp += n; save();
    pop('+' + n + ' XP' + (text ? ' · ' + text : ''), x, y);
    drawHud(true); drawBar();
    var after = level(S.xp);
    if (after.n > before.n) {
      setTimeout(function () { confetti(90); toast('🏆', 'Level up! You are now a ' + after.name, 'Level ' + after.n + ' · keep going'); }, 500);
    }
  }
  function streakTick() {
    var t = day(Date.now());
    if (S.last === t) return;
    S.streak = S.last === day(Date.now() - 864e5) ? S.streak + 1 : 1;
    S.last = t; save(); drawHud(true);
    if (S.streak >= 2) toast('🔥', S.streak + '-day streak!', 'Come back tomorrow to keep it alive.');
  }

  // ---- modal ------------------------------------------------------------
  function modal(html, cls) {
    var wrap = h('div', 'mm ' + (cls || ''));
    wrap.innerHTML = '<div class="mm-card" role="dialog" aria-modal="true"><button type="button" class="mm-x" aria-label="Close">×</button>' + html + '</div>';
    document.body.appendChild(wrap); document.body.classList.add('mm-open');
    wrap.addEventListener('click', function (e) { if (e.target === wrap || e.target.classList.contains('mm-x')) close(wrap); });
    function onKey(e) { if (e.key === 'Escape') { close(wrap); document.removeEventListener('keydown', onKey); } }
    document.addEventListener('keydown', onKey);
    setTimeout(function () { wrap.classList.add('in'); }, 20);
    return wrap;
  }
  function close(m) { m.classList.remove('in'); document.body.classList.remove('mm-open'); setTimeout(function () { m.remove(); }, 200); }

  // ---- progress panel ---------------------------------------------------
  function openProgress() {
    var L = level(S.xp), u = user();
    var pct = L.to ? Math.round((S.xp - L.from) / (L.to - L.from) * 100) : 100;
    var badges = S.badges.length ? S.badges.map(function (b) { return '<li>🏅 ' + esc(b) + '</li>'; }).join('') : '<li class="muted">Finish every section of a chapter to earn your first badge.</li>';
    var body = '<p class="m-kick">My progress</p><h2>Level ' + L.n + ' · ' + esc(L.name) + '</h2>' +
      '<div class="lv"><i style="width:' + pct + '%"></i></div><p class="muted small">' + (L.to ? (L.to - S.xp) + ' XP to the next level' : 'Top level reached!') + '</p>' +
      '<div class="m-stats"><div><b>' + S.xp + '</b><span>XP</span></div><div><b>' + S.streak + '</b><span>day streak</span></div><div><b>' + readCount() + '</b><span>sections read</span></div></div>' +
      '<h3>Badges</h3><ul class="m-badges">' + badges + '</ul>' +
      '<p class="muted small">How to earn: +5 XP for each section you read, +10 for each quiz answer you get right, +25 for a chapter badge.</p>' +
      (u ? '<p class="muted small">Signed in as ' + esc(u.name || u.phone) + '. Progress is saved on this device.</p>'
         : '<button type="button" class="btn m-save">Save my progress - free</button>');
    var m = modal(body);
    var b = m.querySelector('.m-save'); if (b) b.addEventListener('click', function () { close(m); setTimeout(function () { openGate('save'); }, 220); });
  }

  // ---- sign-up gate -----------------------------------------------------
  function send(kind, u) {
    var ep = document.body.dataset.lead; if (!ep) return;
    var body = new URLSearchParams({ kind: kind, name: u.name || '', phone: u.phone, email: '', city: u.city || '', stage: u.stage || '',
      course: ART ? ART.dataset.actName : 'Manuals', score: S.xp + ' XP', seconds: readCount() + ' read', page: location.href, at: new Date().toISOString() });
    try { fetch(ep, { method: 'POST', mode: 'no-cors', body: body }); } catch (e) {}
  }
  function openGate(why) {
    if (user() || document.querySelector('.mm')) return;
    var n = readCount();
    var head = why === 'quiz' ? 'Unlock the answer 🔓' : why === 'save' ? 'Save your progress 🎉' : 'You are on a roll! 🎉';
    var html = '<p class="m-kick">Free · takes 10 seconds</p><h2>' + head + '</h2>' +
      '<p class="g-line">You have earned <b>' + S.xp + ' XP</b> and read <b>' + n + ' section' + (n === 1 ? '' : 's') + '</b>. Sign up free to keep it.</p>' +
      '<ul class="g-perks"><li>✅ Save your XP, level and 🔥 streak</li><li>✅ See the answer and reason for every quiz</li><li>✅ Earn chapter badges</li></ul>' +
      '<div class="g-tabs" role="tablist"><button type="button" class="on" data-t="up">Sign up</button><button type="button" data-t="in">I already signed up</button></div>' +
      '<form class="g-form" data-t="up" novalidate>' +
      '<label>Your name<input name="nm" autocomplete="name" required maxlength="60"></label>' +
      '<label>Mobile number<input name="ph" type="tel" inputmode="numeric" autocomplete="tel-national" required maxlength="10" placeholder="10-digit mobile"></label>' +
      '<label>Preparing for<select name="st"><option>CA Foundation</option><option>CA Intermediate</option><option>CS Executive</option><option>CMA Foundation</option><option>Other / just reading</option></select></label>' +
      '<p class="g-err" hidden></p><button class="btn g-go" type="submit">Save my progress</button></form>' +
      '<form class="g-form" data-t="in" hidden novalidate>' +
      '<label>Mobile number you signed up with<input name="ph" type="tel" inputmode="numeric" autocomplete="tel-national" required maxlength="10" placeholder="10-digit mobile"></label>' +
      '<p class="g-err" hidden></p><button class="btn g-go" type="submit">Continue</button></form>' +
      '<p class="g-small">We only use your number to send iProledge study updates. No spam.</p>' +
      '<button type="button" class="g-later">Maybe later</button>';
    var m = modal(html, 'gate');
    m.querySelectorAll('.g-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        m.querySelectorAll('.g-tabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
        m.querySelectorAll('.g-form').forEach(function (f) { f.hidden = f.dataset.t !== b.dataset.t; });
      });
    });
    m.querySelector('.g-later').addEventListener('click', function () { S.snooze = readCount() + SNOOZE; save(); close(m); });
    m.querySelectorAll('.g-form').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var err = f.querySelector('.g-err'), phone = (f.elements.ph.value || '').replace(/\D/g, '').slice(-10);
        var name = f.elements.nm ? f.elements.nm.value.trim() : '';
        if (f.dataset.t === 'up' && name.length < 2) { err.textContent = 'Please enter your name.'; err.hidden = false; return; }
        if (!/^[6-9]\d{9}$/.test(phone)) { err.textContent = 'Please enter a valid 10-digit mobile number.'; err.hidden = false; return; }
        var old = store.get(USER) || {};
        var u = { name: name || old.name || '', phone: phone, stage: f.elements.st ? f.elements.st.value : (old.stage || ''), city: old.city || '', email: old.email || '' };
        store.set(USER, u);
        send(f.dataset.t === 'up' ? 'manual-signup' : 'manual-login', u);
        close(m);
        unlockAll();
        confetti(110);
        setTimeout(function () { addXP(50, 'welcome bonus'); toast('🎉', 'Welcome' + (u.name ? ', ' + u.name.split(' ')[0] : '') + '!', 'Your progress is saved. Keep the streak going.'); }, 300);
      });
    });
  }
  function gateDue() { return !user() && readCount() >= FREE && readCount() >= (S.snooze || 0); }
  function locked() { return !user() && readCount() >= FREE; }
  function unlockAll() { document.querySelectorAll('.why-lock').forEach(function (b) { var w = b.nextElementSibling; b.remove(); if (w) w.hidden = false; }); }

  // ---- quiz -------------------------------------------------------------
  var combo = 0;
  document.querySelectorAll('.q').forEach(function (q, qi) {
    var key = ART ? ART.dataset.act + '/' + ART.dataset.sec + '/' + qi : null;
    q.querySelectorAll('.opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ok = btn.dataset.ok === '1';
        q.querySelectorAll('.opt').forEach(function (b) { b.disabled = true; if (b.dataset.ok === '1') b.classList.add('right'); });
        if (!ok) { btn.classList.add('wrong'); if (!calm) { q.classList.add('shake'); setTimeout(function () { q.classList.remove('shake'); }, 500); } }
        var why = q.querySelector('.why');
        if (why) {
          if (locked()) {
            var lk = h('button', 'why-lock', '🔒 Sign up free to see the reason');
            lk.type = 'button'; lk.addEventListener('click', function () { openGate('quiz'); });
            why.parentNode.insertBefore(lk, why);
          } else why.hidden = false;
        }
        var r = btn.getBoundingClientRect();
        if (ok) {
          combo++;
          var tag = combo >= 2 ? '🔥 ' + combo + ' in a row' : 'correct';
          if (key && !S.q[key]) { S.q[key] = 1; addXP(10, tag, r.left + r.width / 2, r.top); }
          else pop(combo >= 2 ? tag : 'Correct!', r.left + r.width / 2, r.top);
          if (combo === 3 || combo === 5) confetti(40);
        } else {
          combo = 0;
          if (key && !S.q[key]) { S.q[key] = 2; save(); }
          pop('Not quite', r.left + r.width / 2, r.top);
        }
      });
    });
  });

  // ---- section page: read credit, chapter badge, bottom bar -------------
  function actRead(a) { return (S.read[a] || []).length; }
  function drawBar() {
    if (!bar || !ART) return;
    var done = actRead(ART.dataset.act), tot = +ART.dataset.total || 1;
    bar.querySelector('.bb-n').textContent = done + '/' + tot + ' read';
    bar.querySelector('.bb-fill').style.width = Math.min(100, Math.round(done / tot * 100)) + '%';
  }
  if (ART) {
    var A = ART.dataset.act, N = ART.dataset.sec;
    S.read[A] = S.read[A] || [];
    var credited = S.read[A].indexOf(N) !== -1;
    S.lastSec = { act: A, sec: N, url: location.pathname }; save();

    bar = h('div', 'bbar');
    bar.innerHTML = '<div class="bb-in"><div class="bb-l"><span class="bb-t">' + esc(ART.dataset.actName) + ' · <span class="bb-n"></span></span><span class="bb-track"><i class="bb-fill"></i></span></div>' +
      '<a class="bb-next" href="' + esc(ART.dataset.next) + '"><span class="bb-nx">Next</span><b>' + esc(ART.dataset.nextLabel) + '</b><em>→</em></a></div>';
    document.body.appendChild(bar); document.body.classList.add('has-bbar');
    drawBar();

    var wasRead = credited;
    function credit() {
      if (credited) return; credited = true;
      S.read[A].push(N); save();
      streakTick();
      addXP(5, 'section read', innerWidth / 2, innerHeight - 110);
      var secs = (ART.dataset.chSecs || '').split(',');
      var all = secs.every(function (s) { return S.read[A].indexOf(s) !== -1; });
      var badge = ART.dataset.actName + ' · ' + ART.dataset.ch;
      if (all && secs.length > 1 && S.badges.indexOf(badge) === -1) {
        S.badges.push(badge); save();
        setTimeout(function () { confetti(120); toast('🏅', ART.dataset.ch + ' complete!', ART.dataset.chTitle + ' · +25 XP bonus'); addXP(25, 'chapter badge'); }, 900);
      }
      if (actRead(A) === +ART.dataset.total) setTimeout(function () { confetti(160); toast('👑', 'You finished the whole ' + ART.dataset.actName + '!', '+100 XP'); addXP(100, 'Act complete'); }, 1800);
      if (gateDue()) setTimeout(function () { openGate('roll'); }, 2500);
    }
    // credit after 15 seconds on the page, or soon after scrolling past the bare text
    setTimeout(credit, 15000);
    var end = document.querySelector('.bare');
    if (end && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (!e.isIntersecting && e.boundingClientRect.bottom < 0) { io.disconnect(); setTimeout(credit, 1500); } });
      });
      io.observe(end);
    }
    if (wasRead && gateDue()) setTimeout(function () { openGate('roll'); }, 6000);
  }

  // ---- act home: progress + ticks ---------------------------------------
  var mp = document.querySelector('.mprog[data-act]');
  if (mp) {
    var a = mp.dataset.act, list = S.read[a] || [], tot = +mp.dataset.total;
    document.querySelectorAll('.sec-list li[data-n]').forEach(function (li) { if (list.indexOf(li.dataset.n) !== -1) li.classList.add('done'); });
    if (list.length) {
      var pct = Math.round(list.length / tot * 100), last = S.lastSec && S.lastSec.act === a ? S.lastSec : null;
      mp.innerHTML = '<div class="mp-top"><b>' + list.length + ' of ' + tot + ' sections read</b><span>' + pct + '%</span></div><div class="mp-track"><i style="width:' + pct + '%"></i></div>' +
        (last ? '<a class="btn mp-go" href="' + esc(last.url) + '">Continue from Section ' + esc(last.sec) + ' →</a>' : '');
    } else {
      mp.innerHTML = '<p class="mp-start">⚡ Earn XP for every section you read and every quiz you get right. Read 3 sections free, then save your progress.</p><a class="btn mp-go" href="section-1/">Start with Section 1 →</a>';
    }
    mp.hidden = false;
  }
  // hub: progress on each manual card
  document.querySelectorAll('.card[data-act]').forEach(function (c) {
    var done = (S.read[c.dataset.act] || []).length, tot = +c.dataset.total;
    if (!done || !tot) return;
    var p = h('span', 'card-prog', '<span class="cp-track"><i style="width:' + Math.round(done / tot * 100) + '%"></i></span><em>' + done + '/' + tot + ' read</em>');
    c.insertBefore(p, c.querySelector('.card-go'));
  });

  drawHud(false);

  // ---- copy bare text ----------------------------------------------------
  document.querySelectorAll('.copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var el = document.getElementById(btn.dataset.copy);
      if (!el) return;
      var hh = document.querySelector('.sec-head h1');
      var text = (hh ? hh.innerText.replace(/\s+/g, ' ') + '\n\n' : '') + el.innerText + '\n\n' + location.href;
      var done = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy text'; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {});
    });
  });

  // ---- act page search ---------------------------------------------------
  var q = document.getElementById('q');
  if (q) {
    var items = Array.prototype.slice.call(document.querySelectorAll('.sec-list li[data-s]'));
    var empty = document.getElementById('q-empty');
    q.addEventListener('input', function () {
      var v = q.value.trim().toLowerCase();
      var shown = 0;
      items.forEach(function (li) {
        var hit = !v || li.dataset.s.indexOf(v) !== -1 || li.dataset.s.split(' ')[0] === v;
        li.hidden = !hit;
        if (hit) shown++;
      });
      document.querySelectorAll('.sec-list .li-sub').forEach(function (li) { li.hidden = !!v; });
      document.querySelectorAll('.chap').forEach(function (ch) {
        var list = ch.querySelector('.sec-list');
        ch.hidden = !!v && (!list || !list.querySelector('li[data-s]:not([hidden])'));
      });
      if (empty) empty.hidden = shown > 0;
    });
  }
})();
