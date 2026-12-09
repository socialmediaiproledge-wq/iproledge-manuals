// iProledge Manuals - quiz, copy button, section search, and the study game:
// XP, levels, streaks, chapter badges, progress, bottom bar, the chapter card reader
// and a free sign-up after 3 minutes of reading.
// No dependencies. Everything is saved in this browser only (localStorage).
(function () {
  var KEY = 'ipl_m', USER = 'ipl_user', FREE_SECS = 180, SNOOZE_SECS = 120;
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var S = store.get(KEY) || {};
  S.xp = S.xp || 0; S.read = S.read || {}; S.q = S.q || {}; S.badges = S.badges || []; S.streak = S.streak || 0; S.t = S.t || 0;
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
  var hud, bar, ART = document.querySelector('article.content[data-act]'), RD = document.querySelector('.rd[data-act]');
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
    S.xp += n; save(); boardSync();
    pop('+' + n + ' XP' + (text ? ' · ' + text : ''), x, y);
    drawHud(true); drawBar();
    var after = level(S.xp);
    if (after.n > before.n) {
      setTimeout(function () { confetti(90); toast('🏆', 'Level up! You are now a ' + after.name, 'Level ' + after.n + ' · keep going'); }, 500);
    }
  }
  // ---- leaderboard sync (signed-up students only; the board shows first name + initial) ----
  var bTimer = null;
  function boardBody() {
    var u = user(); if (!u) return null;
    return new URLSearchParams({ phone: u.phone, name: u.name || '', xp: S.xp, course: u.stage || '' });
  }
  function boardSync(now) {
    var ep = document.body.dataset.board; if (!ep || !user() || S.bx === S.xp) return;
    clearTimeout(bTimer);
    bTimer = setTimeout(function () {
      var b = boardBody(); if (!b) return;
      S.bx = S.xp; save();
      try { fetch(ep, { method: 'POST', mode: 'no-cors', body: b, keepalive: true }); } catch (e) {}
    }, now ? 0 : 8000);
  }
  addEventListener('pagehide', function () { if (bTimer && S.bx !== S.xp) boardSync(true); });
  function streakTick() {
    var t = day(Date.now());
    if (S.last === t) return;
    S.streak = S.last === day(Date.now() - 864e5) ? S.streak + 1 : 1;
    S.best = Math.max(S.best || 0, S.streak);
    S.days = (S.days || []).concat(t).slice(-30);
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
    var L = level(S.xp), u = user(), reads = readCount();
    var pct = L.to ? Math.round((S.xp - L.from) / (L.to - L.from) * 100) : 100;
    var right = 0, tried = 0;
    for (var k in S.q) { tried++; if (S.q[k] === 1) right++; }
    var acc = tried ? Math.round(right / tried * 100) : 0;
    var nm = u && u.name ? u.name : 'Guest student';
    var ini = nm.split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
    var R = 52, C = 2 * Math.PI * R;
    // level ring
    var ring = '<svg class="pf-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + R + '" class="r-bg"/>' +
      '<circle cx="60" cy="60" r="' + R + '" class="r-fg" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-off="' + (C * (1 - pct / 100)).toFixed(1) + '"/></svg>' +
      '<div class="pf-av">' + (u && u.name ? esc(ini) : '🎓') + '</div><span class="pf-lvl">LV ' + L.n + '</span>';
    // last 7 days
    var days = S.days || [], wk = '';
    for (var i = 6; i >= 0; i--) {
      var d = new Date(Date.now() - i * 864e5), on = days.indexOf(day(d.getTime())) !== -1;
      wk += '<span class="wk' + (on ? ' on' : '') + (i === 0 ? ' today' : '') + '"><i>' + (on ? '🔥' : '') + '</i>' + 'SMTWTFS'.charAt(d.getDay()) + '</span>';
    }
    // manuals
    var acts = S.acts || {}, actHtml = '';
    Object.keys(acts).forEach(function (a) {
      var done = (S.read[a] || []).length, tot = acts[a].total || 1, p = Math.round(done / tot * 100);
      actHtml += '<a class="pf-act" href="' + esc(acts[a].url) + '"><span class="pa-n">' + esc(acts[a].name) + '</span><span class="pa-p">' + done + '/' + tot + '</span>' +
        '<span class="pa-track"><i data-w="' + p + '%"></i></span></a>';
    });
    // achievements
    var best = Math.max(S.best || 0, S.streak);
    var ach = [
      ['📖', 'First step', 'Read 1 section', reads >= 1],
      ['🎯', 'Sharpshooter', 'Get 10 quiz answers right', right >= 10],
      ['🔥', 'On fire', 'Keep a 3-day streak', best >= 3],
      ['📚', 'Bookworm', 'Read 25 sections', reads >= 25],
      ['💯', 'Perfectionist', '25 right answers', right >= 25],
      ['⚡', 'Power reader', 'Reach 500 XP', S.xp >= 500],
      ['🗓️', 'Unstoppable', 'Keep a 7-day streak', best >= 7],
      ['👑', 'Act finisher', 'Finish a whole Act', Object.keys(S.read).some(function (a) { return acts[a] && S.read[a].length >= acts[a].total; })]
    ];
    var got = 0, achHtml = ach.map(function (x) {
      if (x[3]) got++;
      return '<div class="ach' + (x[3] ? ' got' : '') + '" title="' + esc(x[2]) + '"><span class="ach-i">' + (x[3] ? x[0] : '🔒') + '</span><b>' + esc(x[1]) + '</b><em>' + esc(x[2]) + '</em></div>';
    }).join('');
    var chap = S.badges.map(function (b) { return '<div class="ach got ch"><span class="ach-i">🏅</span><b>' + esc(b.split(' · ')[1] || b) + '</b><em>' + esc(b.split(' · ')[0]) + '</em></div>'; }).join('');
    // next goal
    var goal = L.to ? 'Earn <b>' + (L.to - S.xp) + ' XP</b> to become a <b>' + esc(LEVELS[L.n][1]) + '</b>' : 'You reached the top level. Legend!';
    var R = document.body.dataset.root || '';
    var links = '<div class="pf-links"><a href="' + R + 'flashcards/">🃏 Flashcards</a><a href="' + R + 'leaderboard/">🏆 Leaderboard</a></div>' +
      (S.xp ? '<button type="button" class="btn pf-share">📸 Share my score card</button>' : '');
    var cont = S.lastSec ? '<a class="btn pf-go" href="' + esc(S.lastSec.url) + '">Continue from Section ' + esc(S.lastSec.sec) + ' →</a>' : '';

    var body =
      '<div class="pf-head"><div class="pf-ringbox">' + ring + '</div>' +
      '<div class="pf-who"><p class="pf-name">' + esc(nm) + '</p><p class="pf-title">' + esc(L.name) + '</p>' +
      '<div class="pf-bar"><i data-w="' + pct + '%"></i></div><p class="pf-next">' + (L.to ? S.xp + ' / ' + L.to + ' XP' : S.xp + ' XP') + '</p></div></div>' +
      '<div class="pf-body">' +
      '<div class="pf-stats">' +
        '<div class="ps ps-xp"><span>⚡</span><b data-n="' + S.xp + '">0</b><em>Total XP</em></div>' +
        '<div class="ps ps-st"><span>🔥</span><b data-n="' + S.streak + '">0</b><em>Day streak</em></div>' +
        '<div class="ps ps-rd"><span>📖</span><b data-n="' + reads + '">0</b><em>Sections read</em></div>' +
        '<div class="ps ps-ac"><span>🎯</span><b data-n="' + acc + '" data-s="%">0</b><em>Quiz accuracy</em></div>' +
      '</div>' +
      '<div class="pf-goal">🎯 ' + goal + '</div>' +
      '<h3>This week</h3><div class="pf-week">' + wk + '</div>' +
      (actHtml ? '<h3>My manuals</h3><div class="pf-acts">' + actHtml + '</div>' : '') +
      '<h3>Achievements <span class="pf-cnt">' + (got + S.badges.length) + ' unlocked</span></h3><div class="pf-ach">' + chap + achHtml + '</div>' +
      cont + links +
      (u ? '<p class="pf-foot">Signed in as ' + esc(u.name || u.phone) + ' · saved on this device</p>'
         : '<button type="button" class="btn pf-save">💾 Save my progress - free</button>') +
      '<p class="pf-how">+5 XP per section · +10 per right answer · +25 per chapter badge · +100 per Act</p>' +
      '</div>';
    var m = modal(body, 'pf');
    // animate: ring, bars, count-up
    setTimeout(function () {
      var fg = m.querySelector('.r-fg'); if (fg) fg.style.strokeDashoffset = fg.dataset.off;
      m.querySelectorAll('[data-w]').forEach(function (e) { e.style.width = e.dataset.w; });
      m.querySelectorAll('[data-n]').forEach(function (e) {
        var to = +e.dataset.n, suf = e.dataset.s || '', t0 = null;
        if (calm || !to) { e.textContent = to + suf; return; }
        requestAnimationFrame(function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 900); e.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(step); });
      });
    }, 120);
    var sh = m.querySelector('.pf-share'); if (sh) sh.addEventListener('click', function () { close(m); setTimeout(shareCard, 220); });
    var b = m.querySelector('.pf-save'); if (b) b.addEventListener('click', function () { close(m); setTimeout(function () { openGate('save'); }, 220); });
  }

  // ---- sign-up gate -----------------------------------------------------
  function send(kind, u) {
    var ep = document.body.dataset.lead; if (!ep) return;
    var body = new URLSearchParams({ kind: kind, name: u.name || '', phone: u.phone, email: '', city: u.city || '', stage: u.stage || '',
      course: (ART || RD) ? (ART || RD).dataset.actName : 'Manuals', score: S.xp + ' XP', seconds: Math.round(S.t / 60) + 'm ' + readCount() + 'r', page: location.href, at: new Date().toISOString() });
    try { fetch(ep, { method: 'POST', mode: 'no-cors', body: body }); } catch (e) {}
  }
  function openGate(why) {
    if (user() || document.querySelector('.mm')) return;
    var n = readCount();
    var mins = Math.max(1, Math.round(S.t / 60));
    var head = why === 'quiz' ? 'Unlock the answer 🔓' : why === 'save' ? 'Save your progress 🎉' : mins + ' minutes of focus! 🎉';
    var html = '<p class="m-kick">Free · takes 10 seconds</p><h2>' + head + '</h2>' +
      '<p class="g-line">You have studied <b>' + mins + ' min</b>, earned <b>' + S.xp + ' XP</b> and read <b>' + n + ' section' + (n === 1 ? '' : 's') + '</b>. Sign up free to keep it and keep reading.</p>' +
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
    m.querySelector('.g-later').addEventListener('click', function () { S.gateAt = S.t + SNOOZE_SECS; save(); close(m); });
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
  function gateDue() { return !user() && S.t >= Math.max(FREE_SECS, S.gateAt || 0) && !document.querySelector('.mm'); }
  function locked() { return !user() && S.t >= FREE_SECS; }
  // active reading time: counts only while the tab is visible and the reader did something in the last minute
  var lastAct = Date.now();
  ['scroll', 'click', 'touchstart', 'keydown', 'mousemove'].forEach(function (ev) { addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true }); });
  setInterval(function () {
    if (document.hidden || Date.now() - lastAct > 60000) return;
    S.t += 5; save();
    if (gateDue()) openGate('time');
  }, 5000);
  function unlockAll() { document.querySelectorAll('.why-lock').forEach(function (b) { var w = b.nextElementSibling; b.remove(); if (w) w.hidden = false; }); }

  // ---- quiz -------------------------------------------------------------
  var combo = 0;
  document.querySelectorAll('.q').forEach(function (q) {
    var host = q.closest('[data-sec]'), actEl = ART || RD;
    var key = host && actEl ? actEl.dataset.act + '/' + host.dataset.sec + '/' + Array.prototype.indexOf.call(host.querySelectorAll('.q'), q) : null;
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
  // credit one section as read; C carries the act / chapter data attributes
  function creditSec(C, N) {
    var A = C.dataset.act; S.read[A] = S.read[A] || [];
    if (S.read[A].indexOf(N) !== -1) return false;
    S.read[A].push(N); save();
    streakTick();
    addXP(5, 'section read', innerWidth / 2, innerHeight - 110);
    var secs = (C.dataset.chSecs || '').split(',');
    var all = secs.every(function (s) { return S.read[A].indexOf(s) !== -1; });
    var badge = C.dataset.actName + ' · ' + C.dataset.ch;
    if (all && secs.length > 1 && S.badges.indexOf(badge) === -1) {
      S.badges.push(badge); save();
      setTimeout(function () { confetti(120); toast('🏅', C.dataset.ch + ' complete!', C.dataset.chTitle + ' · +25 XP bonus'); addXP(25, 'chapter badge'); }, 900);
    }
    if (actRead(A) === +C.dataset.total) setTimeout(function () { confetti(160); toast('👑', 'You finished the whole ' + C.dataset.actName + '!', '+100 XP'); addXP(100, 'Act complete'); }, 1800);
    return true;
  }
  function drawBar() {
    if (!bar || !ART) return;
    var done = actRead(ART.dataset.act), tot = +ART.dataset.total || 1;
    bar.querySelector('.bb-n').textContent = done + '/' + tot + ' read';
    bar.querySelector('.bb-fill').style.width = Math.min(100, Math.round(done / tot * 100)) + '%';
  }
  if (ART) {
    var A = ART.dataset.act, N = ART.dataset.sec;
    S.read[A] = S.read[A] || [];
    S.acts = S.acts || {};
    S.acts[A] = { name: ART.dataset.actName, total: +ART.dataset.total, url: location.pathname.replace(/section-[^/]+\/?$/, '') };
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
      creditSec(ART, N);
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
  }

  // ---- chapter reader: one section card at a time --------------------------
  if (RD) {
    var RA = RD.dataset.act;
    S.read[RA] = S.read[RA] || []; S.acts = S.acts || {};
    S.acts[RA] = { name: RD.dataset.actName, total: +RD.dataset.total, url: location.pathname.replace(/chapter-[^/]+\/?$/, '') }; save();
    var cards = Array.prototype.slice.call(RD.querySelectorAll('.sc')), endc = RD.querySelector('.rd-end');
    var deck = RD.querySelector('.rd-deck'), fill = RD.querySelector('.rd-track i'), cnt = RD.querySelector('.rd-i');
    var bPrev = document.querySelector('.rd-prev'), bNext = document.querySelector('.rd-next'), mini = document.querySelector('.rd-mini-t');
    var idx = -1, shownAt = 0, tmr, L = cards.length;
    RD.classList.add('deck'); document.body.classList.add('has-rd');
    cards.forEach(function (c) { if (S.read[RA].indexOf(c.dataset.sec) !== -1) c.classList.add('done'); });
    function creditCard(i) { var c = cards[i]; if (c && creditSec(RD, c.dataset.sec)) c.classList.add('done'); }
    function show(i, dir, noScroll) {
      if (idx >= 0 && idx < L && Date.now() - shownAt >= 4000) creditCard(idx);
      idx = Math.max(0, Math.min(L, i));
      cards.forEach(function (c, k) { c.hidden = k !== idx; });
      endc.hidden = idx !== L;
      var cur = cards[idx] || endc;
      if (!calm && !noScroll) { cur.classList.remove('in-l', 'in-r'); void cur.offsetWidth; cur.classList.add(dir < 0 ? 'in-l' : 'in-r'); }
      cnt.textContent = Math.min(idx + 1, L);
      fill.style.width = Math.round(Math.min(idx + 1, L) / L * 100) + '%';
      bPrev.disabled = idx === 0;
      bNext.innerHTML = idx === L ? 'Next chapter <span aria-hidden="true">→</span>' : idx === L - 1 ? 'Finish 🏅' : 'Next <span aria-hidden="true">→</span>';
      if (idx < L) {
        var c = cards[idx];
        mini.textContent = 'S. ' + c.dataset.sec + ' · ' + c.querySelector('h2').textContent;
        history.replaceState(null, '', '#s-' + c.dataset.sec.toLowerCase());
        S.lastSec = { act: RA, sec: c.dataset.sec, url: location.pathname + '#s-' + c.dataset.sec.toLowerCase() }; save();
        shownAt = Date.now(); clearTimeout(tmr); tmr = setTimeout(function () { creditCard(idx); }, 12000);
      } else {
        mini.textContent = RD.dataset.ch + ' complete'; clearTimeout(tmr);
        confetti(80);
      }
      var top = deck.getBoundingClientRect().top + scrollY - 80;
      if (!noScroll && scrollY > top) scrollTo({ top: top, behavior: calm ? 'auto' : 'smooth' });
    }
    function go(d) { if (d > 0 && idx === L) { location.href = RD.dataset.nextCh; return; } show(idx + d, d); }
    bNext.addEventListener('click', function () { go(1); });
    bPrev.addEventListener('click', function () { go(-1); });
    addEventListener('keydown', function (e) {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '') || document.querySelector('.mm')) return;
      if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
    });
    var tx = 0, ty = 0;
    deck.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    deck.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1);
    }, { passive: true });
    function fromHash() {
      var hs = location.hash.replace('#s-', '').toUpperCase();
      for (var k = 0; k < L; k++) if (cards[k].dataset.sec.toUpperCase() === hs) return k;
      return -1;
    }
    addEventListener('hashchange', function () { var k = fromHash(); if (k >= 0 && k !== idx) show(k, 1); });
    var k0 = fromHash();
    if (k0 < 0) { k0 = 0; for (var j = 0; j < L; j++) if (!cards[j].classList.contains('done')) { k0 = j; break; } }
    show(k0, 1, true);
    if (location.hash) { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; addEventListener('load', function () { setTimeout(function () { scrollTo(0, 0); }, 0); }); }   // undo the browser jump to the card id: show the chapter header first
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
      mp.innerHTML = '<p class="mp-start">⚡ Earn XP for every section you read and every quiz you get right. Read free - after 3 minutes, save your progress in 10 seconds.</p><a class="btn mp-go" href="' + esc(mp.dataset.first || 'section-1/') + '">Start reading Chapter 1 →</a>';
    }
    mp.hidden = false;
  }
  // act home: progress ring on every chapter card
  var MP = document.querySelector('.mprog[data-act]');
  document.querySelectorAll('.chc[data-secs]').forEach(function (c) {
    if (!MP) return;
    var list = S.read[MP.dataset.act] || [], secs = c.dataset.secs.split(',');
    var done = secs.filter(function (s) { return list.indexOf(s) !== -1; }).length, p = Math.round(done / secs.length * 100);
    var fg = c.querySelector('.r-fg'), pc = c.querySelector('.chc-pct');
    if (pc) pc.textContent = p + '%';
    if (fg) { var C = +fg.getAttribute('stroke-dasharray'); setTimeout(function () { fg.style.strokeDashoffset = C * (1 - p / 100); }, 150); }
    if (done) c.classList.add('started');
    if (done === secs.length) c.classList.add('complete');
    var go = c.querySelector('.chc-go');
    if (go && done && done < secs.length) go.textContent = 'Continue · ' + done + '/' + secs.length + ' read →';
    if (go && done === secs.length) go.textContent = 'Completed 🏅 Read again →';
  });

  // hub: progress on each manual card
  document.querySelectorAll('.card[data-act],.pp-act[data-act]').forEach(function (c) {
    S.acts = S.acts || {};
    var hd = c.querySelector('h2');
    if (!S.acts[c.dataset.act] && hd) { S.acts[c.dataset.act] = { name: hd.textContent.replace(/^(Indian |The )/, '').replace(/, \d{4}$/, '').replace('Limited Liability Partnership', 'LLP'), total: +c.dataset.total, url: '/' + c.getAttribute('href') }; save(); }
    var done = (S.read[c.dataset.act] || []).length, tot = +c.dataset.total;
    if (!done || !tot) return;
    var p = h('span', 'card-prog', '<span class="cp-track"><i style="width:' + Math.round(done / tot * 100) + '%"></i></span><em>' + done + '/' + tot + ' read</em>');
    c.insertBefore(p, c.querySelector('.card-go,.pp-who'));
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
      document.querySelectorAll('.chc').forEach(function (ch) {
        var list = ch.querySelector('.sec-list'), det = ch.querySelector('details');
        ch.hidden = !!v && (!list || !list.querySelector('li[data-s]:not([hidden])'));
        if (det) det.open = !!v;
      });
      if (empty) empty.hidden = shown > 0;
    });
  }
  // ---- shareable score card (drawn on a canvas, shared as a PNG) ------------
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function fitFont(c, t, max, size, weight) { var s = size; do { c.font = weight + ' ' + s + 'px Poppins, sans-serif'; s -= 4; } while (c.measureText(t).width > max && s > 30); }
  function weekKey() { var d = new Date(Date.now() + 330 * 60000); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }
  function cardData() {
    var u = user(), L = level(S.xp), right = 0, tried = 0;
    for (var k in S.q) { tried++; if (S.q[k] === 1) right++; }
    var nm = u && u.name ? u.name.trim().split(/\s+/)[0] : 'Future Topper';
    nm = nm.charAt(0).toUpperCase() + nm.slice(1, 16);
    var rk = S.rank && S.rank.w === weekKey() ? S.rank : null;
    var line = rk ? '#' + rk.r + ' this week on the iProledge leaderboard'
      : (S.badges.length ? S.badges.length + ' chapter badge' + (S.badges.length === 1 ? '' : 's') + ' earned' : 'Studying law the smart way');
    return { name: nm, xp: S.xp, lvl: L.n, lvlName: L.name, streak: S.streak || 0, reads: readCount(), acc: tried ? Math.round(right / tried * 100) : 0, line: line, ic: rk ? '🏆' : (S.badges.length ? '🏅' : '📚') };
  }
  function drawCard(o, logo) {
    var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d'), EMO = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0D0D2B'); g.addColorStop(1, '#183262');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var r1 = c.createRadialGradient(W, 0, 0, W, 0, 760); r1.addColorStop(0, 'rgba(238,130,1,.55)'); r1.addColorStop(1, 'rgba(238,130,1,0)');
    c.fillStyle = r1; c.fillRect(0, 0, W, H);
    var r2 = c.createRadialGradient(0, H, 0, 0, H, 620); r2.addColorStop(0, 'rgba(242,192,49,.22)'); r2.addColorStop(1, 'rgba(242,192,49,0)');
    c.fillStyle = r2; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,255,255,.035)'; c.lineWidth = 3;
    for (var x = -H; x < W; x += 46) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + H * 0.47, 0); c.stroke(); }
    if (logo) c.drawImage(logo, 80, 74, 260, 91);
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#F2C031'; c.font = '800 30px Poppins, sans-serif'; c.fillText('MY LAW STUDY CARD', 80, 262);
    c.fillStyle = '#fff'; fitFont(c, o.name, W - 160, 112, '800'); c.fillText(o.name, 80, 380);
    c.font = '700 34px Poppins, sans-serif';
    var lt = 'Level ' + o.lvl + ' · ' + o.lvlName, lw = c.measureText(lt).width + 64;
    var pg = c.createLinearGradient(80, 0, 80 + lw, 0); pg.addColorStop(0, '#FF8D00'); pg.addColorStop(1, '#EE6A00');
    c.fillStyle = pg; roundRect(c, 80, 420, lw, 74, 37); c.fill();
    c.fillStyle = '#fff'; c.fillText(lt, 112, 470);
    c.font = '800 230px Poppins, sans-serif'; c.fillText(String(o.xp), 72, 760);
    var xw = c.measureText(String(o.xp)).width;
    c.fillStyle = '#F2C031'; c.font = '800 64px Poppins, sans-serif'; c.fillText('XP', 92 + xw, 760);
    var tiles = [['🔥', o.streak, 'day streak'], ['📖', o.reads, 'sections read'], ['🎯', o.acc + '%', 'quiz accuracy']];
    var tw = (W - 160 - 2 * 28) / 3;
    tiles.forEach(function (t, i) {
      var tx = 80 + i * (tw + 28), ty = 830;
      c.fillStyle = 'rgba(255,255,255,.09)'; roundRect(c, tx, ty, tw, 220, 34); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#fff'; c.font = '52px ' + EMO; c.fillText(t[0], tx + 30, ty + 78);
      c.font = '800 66px Poppins, sans-serif'; c.fillText(String(t[1]), tx + 30, ty + 158);
      c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '600 27px Poppins, sans-serif'; c.fillText(t[2], tx + 30, ty + 198);
    });
    c.fillStyle = '#fff'; c.font = '40px ' + EMO; c.fillText(o.ic, 80, 1132);
    fitFont(c, o.line, W - 230, 38, '700'); c.fillText(o.line, 140, 1130);
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(80, 1188, W - 160, 2);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '600 30px Poppins, sans-serif'; c.fillText('Free bare Acts, notes & flashcards', 80, 1252);
    c.fillStyle = '#F2C031'; c.font = '800 36px Poppins, sans-serif'; c.fillText('manuals.iproledge.com', 80, 1300);
    return cv;
  }
  function shareCard() {
    var o = cardData(), R = document.body.dataset.root || '';
    var url = 'https://manuals.iproledge.com/?ref=card';
    var text = 'I have earned ' + o.xp + ' XP' + (o.streak > 1 ? ' and a ' + o.streak + '-day streak' : '') + ' studying law on iProledge Manuals. Free bare Acts, notes and flashcards for CA, CS and CMA: ' + url;
    var m = modal('<p class="m-kick">Share your progress</p><h2>Your score card 📸</h2><div class="scd-prev"><span>Making your card…</span></div>' +
      '<div class="scd-btns"><button type="button" class="btn scd-share">Share</button><a class="btn scd-dl" download="iproledge-score-card.png">Download</a></div>' +
      '<a class="scd-wa" href="https://wa.me/?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener">Send the link on WhatsApp</a>' +
      (user() ? '' : '<p class="g-small">Sign up to put your own name on the card.</p>'), 'scard');
    var fontsP = (document.fonts && document.fonts.load ? Promise.all(['800 80px Poppins', '700 30px Poppins', '600 30px Poppins'].map(function (f) { return document.fonts.load(f); })) : Promise.resolve()).catch(function () {});
    var imgP = new Promise(function (res) { var logo = new Image(); logo.onload = function () { res(logo); }; logo.onerror = function () { res(null); }; logo.src = R + 'assets/logo-white.png'; });
    Promise.all([fontsP, imgP]).then(function (r) {
      drawCard(o, r[1]).toBlob(function (blob) {
        if (!blob) return;
        var href = URL.createObjectURL(blob);
        m.querySelector('.scd-prev').innerHTML = '<img alt="Score card: ' + esc(o.name) + ', ' + o.xp + ' XP" src="' + href + '">';
        m.querySelector('.scd-dl').href = href;
        var file = new File([blob], 'iproledge-score-card.png', { type: 'image/png' });
        var sb = m.querySelector('.scd-share');
        var canFile = !!(navigator.canShare && navigator.canShare({ files: [file] }));
        if (!canFile && !navigator.share) { sb.hidden = true; return; }
        sb.addEventListener('click', function () {
          navigator.share(canFile ? { files: [file], text: text } : { text: text, url: url }).then(function () {
            if (!S.shared) { S.shared = 1; save(); addXP(20, 'shared your card'); }
          }, function () {});
        });
      }, 'image/png');
    });
  }
  boardSync();
  window.IPL = { addXP: addXP, streakTick: streakTick, user: user, openGate: openGate, toast: toast, confetti: confetti,
    pop: pop, S: S, save: save, level: level, boardSync: boardSync, boardBody: boardBody, esc: esc, shareCard: shareCard, weekKey: weekKey };
})();
