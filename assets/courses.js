// iProledge course explorer: unlock papers (XP), readiness check popup, sign-up gate for the result.
(function () {
  var dataEl = document.getElementById('cx-data');
  if (!dataEl) return;
  var D = JSON.parse(dataEl.textContent);
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var KEY = 'ipl_cx_' + D.slug, USER = 'ipl_user';
  var cards = [].slice.call(document.querySelectorAll('.px'));
  var levels = [].slice.call(document.querySelectorAll('.lv'));
  var saved = store.get(KEY) || { open: [], bonus: [] };
  var xp = 0;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pop(x, y, text) { var p = el('div', 'xp-pop', text); p.style.left = (x - 20) + 'px'; p.style.top = (y - 20) + 'px'; document.body.appendChild(p); setTimeout(function () { p.remove(); }, 950); }
  function toast(t) { var o = document.querySelector('.toast'); if (o) o.remove(); var e = el('div', 'toast', t); document.body.appendChild(e); setTimeout(function () { e.remove(); }, 2600); }
  function confetti(n) {
    var box = el('div', 'confetti'), cols = ['#EE8201', '#F2C031', '#183262', '#FF8D00', '#2f9e44', '#3b6fd8', '#d6336c'];
    for (var i = 0; i < n; i++) {
      var c = el('i'); c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
      c.style.animationDuration = (1.6 + Math.random() * 1.6) + 's'; c.style.animationDelay = (Math.random() * .4) + 's';
      c.style.transform = 'rotate(' + (Math.random() * 360) + 'deg)'; box.appendChild(c);
    }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 3800);
  }
  function buzz() { if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {} }

  // ---- unlock papers ----
  function refresh(animate) {
    var n = cards.filter(function (c) { return c.classList.contains('open'); }).length;
    xp = n * 10 + saved.bonus.length * 25 + (store.get(KEY + '_done') ? 50 : 0);
    document.getElementById('cx-open').textContent = n;
    document.getElementById('cx-fill').style.width = (n / cards.length * 100) + '%';
    var x = document.getElementById('cx-xp'); x.textContent = xp;
    if (animate) { x.parentNode.classList.remove('bump'); void x.offsetWidth; x.parentNode.classList.add('bump'); }
    levels.forEach(function (lv, i) {
      var all = [].slice.call(lv.querySelectorAll('.px')), done = all.every(function (c) { return c.classList.contains('open'); });
      lv.classList.toggle('done', done);
      if (done && animate && saved.bonus.indexOf(i) === -1) {
        saved.bonus.push(i); store.set(KEY, saved);
        toast('🏆 ' + lv.querySelector('h2').textContent + ' complete! +25 bonus XP'); confetti(60); refresh(false);
      }
    });
    if (animate && n === cards.length) { setTimeout(function () { toast('🔥 Every ' + D.course + ' paper unlocked. You know the whole map!'); confetti(140); }, 900); }
    return n;
  }
  cards.forEach(function (c, i) {
    var b = c.querySelector('.px-head');
    if (saved.open.indexOf(i) !== -1) { c.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    b.addEventListener('click', function (ev) {
      var first = !c.classList.contains('open') && saved.open.indexOf(i) === -1;
      var open = c.classList.toggle('open'); b.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!first) return;
      saved.open.push(i); store.set(KEY, saved); buzz();
      var r = b.getBoundingClientRect(); pop(ev.clientX || r.right - 30, ev.clientY || r.top, '+10 XP');
      var n = refresh(true);
      if (n === 3 && !store.get(KEY + '_done') && !asked()) {
        try { sessionStorage.setItem(KEY + '_asked', '1'); } catch (e) {}
        setTimeout(openCheck, 1100);
      }
    });
  });
  function asked() { try { return sessionStorage.getItem(KEY + '_asked'); } catch (e) { return null; } }
  refresh(false);

  // ---- readiness check modal ----
  var qm = document.getElementById('qm'), card = qm.querySelector('.qm-card');
  var answers = [], qi = 0, t0 = 0, lastFocus = null;
  var L = 'ABCD';

  function frame(label, inner) {
    card.innerHTML = '<div class="qm-top"><span id="qm-title">' + label + '</span><button class="qm-x" type="button" aria-label="Close">&times;</button></div><div class="qm-in">' + inner + '</div>';
    card.querySelector('.qm-x').onclick = closeCheck;
  }
  function openCheck() {
    lastFocus = document.activeElement; qm.hidden = false; document.body.style.overflow = 'hidden';
    if (store.get(KEY + '_done')) return showResult(store.get(KEY + '_done'), false);
    intro();
  }
  function closeCheck() { qm.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
  qm.addEventListener('click', function (e) { if (e.target === qm) closeCheck(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !qm.hidden) closeCheck(); });
  [].forEach.call(document.querySelectorAll('.cx-start'), function (b) { b.addEventListener('click', openCheck); });

  function intro() {
    frame('iProledge Readiness Assessment',
      '<div class="qm-seal">📝</div><h3>' + esc(D.course) + ' Readiness Check</h3>' +
      '<p>You have explored the ' + esc(D.course) + ' syllabus. Now see where you stand. Answer 5 questions taken from the topics you just read.</p>' +
      '<ul class="qm-facts"><li>5 questions</li><li>About 60 seconds</li><li>Free score report</li></ul>' +
      '<div class="qm-row"><button class="btn" type="button" id="qm-go">Begin assessment</button><button class="btn btn-line" type="button" id="qm-later">Later</button></div>');
    document.getElementById('qm-go').onclick = function () { answers = []; qi = 0; t0 = Date.now(); question(); };
    document.getElementById('qm-later').onclick = closeCheck;
    document.getElementById('qm-go').focus();
  }
  function question() {
    var q = D.q[qi], seg = '';
    for (var i = 0; i < D.q.length; i++) seg += '<i class="' + (i <= qi ? 'on' : '') + '"></i>';
    var opts = q.opts.map(function (o, j) { return '<button class="qm-opt" type="button" data-j="' + j + '"><b>' + L[j] + '</b><span>' + esc(o) + '</span></button>'; }).join('');
    frame(esc(D.course) + ' Readiness Assessment',
      '<div class="qm-meta"><span>Question ' + (qi + 1) + ' of ' + D.q.length + '</span><span id="qm-t"></span></div><div class="qm-seg">' + seg + '</div>' +
      '<p class="qm-q">' + esc(q.q) + '</p>' + opts);
    tick();
    [].forEach.call(card.querySelectorAll('.qm-opt'), function (b) {
      b.onclick = function () {
        [].forEach.call(card.querySelectorAll('.qm-opt'), function (x) { x.disabled = true; });
        b.classList.add('pick'); buzz(); answers[qi] = +b.dataset.j;
        setTimeout(function () { qi++; if (qi < D.q.length) question(); else crunch(); }, 380);
      };
    });
    card.querySelector('.qm-opt').focus();
  }
  function tick() { var t = document.getElementById('qm-t'); if (!t) return; var s = Math.round((Date.now() - t0) / 1000); t.textContent = '⏱ ' + s + 's'; setTimeout(tick, 1000); }
  function crunch() {
    var secs = Math.round((Date.now() - t0) / 1000);
    var score = answers.reduce(function (a, v, i) { return a + (v === D.q[i].ok ? 1 : 0); }, 0);
    var res = { score: score, answers: answers, secs: secs };
    frame('Evaluating', '<div class="qm-center"><div class="qm-spin"></div><h3>Evaluating your answers…</h3><p>Preparing your ' + esc(D.course) + ' score report.</p></div>');
    setTimeout(function () {
      if (store.get(USER)) { store.set(KEY + '_done', res); send(store.get(USER), res, 'returning'); showResult(res, true); }
      else gate(res);
    }, 1400);
  }

  // ---- sign-up / log-in gate ----
  function gate(res) {
    frame('Your report is ready',
      '<div class="qm-locked"><div class="big" aria-hidden="true">?/5</div><div class="lk"><span>🔒 Sign up to unlock your score</span></div></div>' +
      '<div class="qm-tabs" role="tablist"><button type="button" class="on" data-t="up">Sign up</button><button type="button" data-t="in">Log in</button></div>' +
      '<div id="qm-form"></div>');
    var tabs = card.querySelectorAll('.qm-tabs button');
    [].forEach.call(tabs, function (b) { b.onclick = function () { [].forEach.call(tabs, function (x) { x.classList.toggle('on', x === b); }); form(b.dataset.t, res); }; });
    form('up', res);
  }
  function form(kind, res) {
    var box = document.getElementById('qm-form');
    if (kind === 'up') {
      box.innerHTML = '<form class="qm-f" novalidate>' +
        '<label for="f-name">Full name</label><input id="f-name" name="name" autocomplete="name" required>' +
        '<div class="two"><div><label for="f-phone">Mobile number</label><input id="f-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="10-digit mobile" required></div>' +
        '<div><label for="f-city">City</label><input id="f-city" name="city" autocomplete="address-level2"></div></div>' +
        '<label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email">' +
        '<label for="f-stage">You are</label><select id="f-stage" name="stage"><option>In Class 11</option><option selected>In Class 12</option><option>Class 12 completed</option><option>Pursuing graduation</option><option>Graduate</option><option>Working professional</option></select>' +
        '<p class="qm-err" hidden></p><button class="btn" style="width:100%" type="submit">Unlock my result</button>' +
        '<p class="qm-fine">By signing up you agree that iProledge may call or WhatsApp you about ' + esc(D.course) + ' courses. We never share your number.</p></form>';
    } else {
      box.innerHTML = '<form class="qm-f" novalidate><label for="f-lphone">Registered mobile number</label><input id="f-lphone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="10-digit mobile" required>' +
        '<p class="qm-err" hidden></p><button class="btn" style="width:100%" type="submit">Log in &amp; see result</button></form>';
    }
    var f = box.querySelector('form'), err = box.querySelector('.qm-err');
    f.onsubmit = function (e) {
      e.preventDefault();
      var phone = (f.phone.value || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
      function bad(m) { err.textContent = m; err.hidden = false; }
      if (!/^[6-9]\d{9}$/.test(phone)) return bad('Please enter a valid 10-digit mobile number.');
      if (kind === 'in') {
        var u = store.get(USER);
        if (!u || u.phone !== phone) return bad('No account with this number on this device yet. Sign up instead, it takes 20 seconds.');
        store.set(KEY + '_done', res); send(u, res, 'login'); return showResult(res, true);
      }
      if (f.name.value.trim().length < 2) return bad('Please enter your name.');
      if (f.email.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value)) return bad('That email doesn\'t look right.');
      var user = { name: f.name.value.trim(), phone: phone, email: f.email.value.trim(), city: f.city.value.trim(), stage: f.stage.value };
      store.set(USER, user); store.set(KEY + '_done', res); send(user, res, 'signup'); showResult(res, true);
    };
    var first = box.querySelector('input'); if (first) first.focus();
  }
  function send(user, res, kind) {
    if (!D.endpoint) return;
    var body = new URLSearchParams({ kind: kind, name: user.name, phone: user.phone, email: user.email || '', city: user.city || '', stage: user.stage || '',
      course: D.course, score: res.score + '/5', seconds: res.secs, page: location.href, at: new Date().toISOString() });
    try { fetch(D.endpoint, { method: 'POST', mode: 'no-cors', body: body }); } catch (e) {}
  }

  // ---- result ----
  function tier(s) {
    if (s === 5) return ['🏆 Topper energy', 'A perfect score. You think like a ' + D.course + ' student already.'];
    if (s >= 3) return ['🚀 Strong start', 'You have the base. With the right guidance, ' + D.course + ' is well within reach.'];
    return ['🌱 Fresh start', 'Everyone starts here. The best time to begin ' + D.course + ' is before the basics feel hard.'];
  }
  function showResult(res, celebrate) {
    var u = store.get(USER) || {}, t = tier(res.score);
    var rev = D.q.map(function (q, i) {
      var ok = res.answers[i] === q.ok;
      return '<li class="' + (ok ? '' : 'x') + '"><b>' + (ok ? '✓ ' : '✗ ') + esc(q.q) + '</b><span>Answer: ' + esc(q.opts[q.ok]) + '. ' + esc(q.why) + '</span></li>';
    }).join('');
    var msg = encodeURIComponent('Hi iProledge, I scored ' + res.score + '/5 in the ' + D.course + ' readiness check. I want a free counselling session.');
    frame('Your ' + esc(D.course) + ' score report',
      '<div class="qm-score"><div class="big"><span id="qm-n">0</span><small>/5</small></div><span class="badge2">' + t[0] + '</span>' +
      '<p>' + (u.name ? esc(u.name.split(' ')[0]) + ', ' + esc(t[1].charAt(0).toLowerCase() + t[1].slice(1)) : esc(t[1])) + ' Finished in ' + res.secs + 's.</p></div>' +
      '<ul class="qm-rev">' + rev + '</ul>' +
      '<div class="qm-row"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/' + D.wa + '?text=' + msg + '">Book free counselling</a><button class="btn btn-line" type="button" id="qm-done">Keep exploring</button></div>');
    document.getElementById('qm-done').onclick = closeCheck;
    var n = 0, el2 = document.getElementById('qm-n');
    (function up() { el2.textContent = n; if (n < res.score) { n++; setTimeout(up, 220); } })();
    if (celebrate) { if (res.score >= 3) confetti(120); refresh(false); toast('+50 XP for finishing the check'); }
  }
})();
