/* iProledge Manuals - flashcards (spaced revision, saved in this browser) and the leaderboard. */
document.addEventListener('DOMContentLoaded', function () {
  var I = window.IPL || {};
  var esc = I.esc || function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var root = document.body.dataset.root || '';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= FLASHCARDS ================= */
  var decksEl = document.querySelector('.fc-decks');
  if (decksEl) {
    var FK = 'ipl_fc', GAPS = [0, 1, 3, 7, 16, 35], NEW_PER_DAY = 15, SESSION = 15;
    var F; try { F = JSON.parse(localStorage.getItem(FK)) || {}; } catch (e) { F = {}; }
    F.c = F.c || {}; F.nd = F.nd || {};          // c: id -> [box, dueDay]; nd: newDay -> count of new cards started
    function saveF() { var t = today(); Object.keys(F.nd).forEach(function (k) { if (+k < t - 7) delete F.nd[k]; }); try { localStorage.setItem(FK, JSON.stringify(F)); } catch (e) {} }
    function today() { return Math.floor((Date.now() + 330 * 60000) / 864e5); }   // IST day number
    var D = [], play = document.querySelector('.fc-play'), todayEl = document.querySelector('.fc-today');

    function stats(d) {
      var t = today(), due = 0, fresh = 0, known = 0;
      d.cards.forEach(function (c) {
        var s = F.c[c.id];
        if (!s) fresh++; else { if (s[1] <= t) due++; if (s[0] >= 3) known++; }
      });
      return { due: due, fresh: fresh, known: known, total: d.cards.length };
    }
    function newLeft() { return Math.max(0, NEW_PER_DAY - (F.nd[today()] || 0)); }

    function drawDecks() {
      var allDue = 0, allNew = 0;
      decksEl.innerHTML = D.map(function (d, i) {
        var s = stats(d); allDue += s.due; allNew += s.fresh;
        var pct = Math.round(s.known / s.total * 100);
        var ready = s.due + Math.min(s.fresh, newLeft());
        return '<button type="button" class="fc-deck" id="' + esc(d.slug) + '" data-i="' + i + '">' +
          '<span class="fc-deck-top"><b>' + esc(d.short) + '</b><span class="fc-pct">' + pct + '% known</span></span>' +
          '<span class="fc-deck-n">' + esc(d.name) + '</span>' +
          '<span class="fc-bar"><i style="width:' + pct + '%"></i></span>' +
          '<span class="fc-deck-meta">' + s.total + ' cards · ' + (s.due ? '<b>' + s.due + ' due</b> · ' : '') + s.fresh + ' new</span>' +
          '<span class="fc-deck-go">' + (ready ? 'Revise ' + Math.min(SESSION, ready) + ' cards →' : 'All done for today ✓') + '</span></button>';
      }).join('');
      decksEl.querySelectorAll('.fc-deck').forEach(function (b) { b.addEventListener('click', function () { start(D[+b.dataset.i]); }); });
      todayEl.hidden = false;
      var started = Object.keys(F.c).length;
      todayEl.innerHTML = allDue ? '<b>' + allDue + '</b> card' + (allDue === 1 ? '' : 's') + ' due today' : started ? '✓ All caught up. New cards are ready below.' : 'Pick an Act to start your first 15 cards.';
    }

    var q = [], cur = null, deck = null, done = 0, got = 0, xp = 0;
    function start(d) {
      deck = d; var t = today(), due = [], fresh = [];
      d.cards.forEach(function (c) { var s = F.c[c.id]; if (!s) fresh.push(c); else if (s[1] <= t) due.push(c); });
      due.sort(function (a, b) { return F.c[a.id][0] - F.c[b.id][0]; });
      fresh.sort(function (a, b) { return b.hot - a.hot; });   // exam favourites first
      q = due.concat(fresh.slice(0, newLeft())).slice(0, SESSION);
      if (!q.length) { if (I.toast) I.toast('✅', 'All done for today', 'Come back tomorrow for the next cards.'); return; }
      done = 0; got = 0; xp = 0;
      decksEl.hidden = true; todayEl.hidden = true; play.hidden = false; document.body.classList.add('fc-on');
      history.replaceState(null, '', '#' + d.slug);
      scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      next();
    }
    function next() {
      cur = q.shift();
      if (!cur) return finish();
      var n = done + q.length + 1;
      play.innerHTML =
        '<div class="fc-top"><button type="button" class="fc-quit">← ' + esc(deck.short) + '</button><span class="fc-count"><b>' + (done + 1) + '</b> / ' + n + '</span></div>' +
        '<div class="fc-track"><i style="width:' + Math.round(done / n * 100) + '%"></i></div>' +
        '<div class="fc-card" tabindex="0" role="button" aria-label="Show answer"><div class="fc-in">' +
          '<div class="fc-face fc-front"><p class="fc-k">' + esc(cur.ch) + ' · Section ' + esc(cur.n) + (cur.hot ? ' · <span>★ Asked often</span>' : '') + '</p>' +
            '<h2>' + esc(cur.t) + '</h2><p class="fc-ask">What does this section say?</p><p class="fc-tap">Tap to see the answer</p></div>' +
          '<div class="fc-face fc-back"><p class="fc-k">Section ' + esc(cur.n) + ' · ' + esc(cur.t) + '</p><p class="fc-s">' + esc(cur.s) + '</p>' +
            (cur.p.length ? '<ul>' + cur.p.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
            '<a class="fc-open" href="' + root + esc(cur.u) + '" target="_blank" rel="noopener">Open Section ' + esc(cur.n) + ' ↗</a></div>' +
        '</div></div>' +
        '<div class="fc-rate" hidden><p>How well did you know it?</p><div>' +
          '<button type="button" data-r="0" class="r0">Again<em>now</em></button>' +
          '<button type="button" data-r="1" class="r1">Hard<em>tomorrow</em></button>' +
          '<button type="button" data-r="2" class="r2">Knew it<em>' + gapLabel(cur) + '</em></button></div></div>';
      var card = play.querySelector('.fc-card');
      function flip() { if (card.classList.contains('on')) return; card.classList.add('on'); play.querySelector('.fc-rate').hidden = false; card.setAttribute('aria-label', 'Answer shown'); }
      card.addEventListener('click', function (e) { if (!e.target.closest('a')) flip(); });
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
      play.querySelectorAll('.fc-rate button').forEach(function (b) { b.addEventListener('click', function () { rate(+b.dataset.r, b); }); });
      play.querySelector('.fc-quit').addEventListener('click', back);
      card.focus({ preventScroll: true });
    }
    function gapLabel(c) {
      var s = F.c[c.id], box = Math.min((s ? s[0] : 0) + 1, GAPS.length - 1), g = GAPS[box];
      return g === 1 ? 'tomorrow' : 'in ' + g + ' days';
    }
    function rate(r, btn) {
      var t = today(), s = F.c[cur.id];
      if (!s) { F.nd[today()] = (F.nd[today()] || 0) + 1; s = [0, t]; }
      if (r === 0) { s = [0, t]; q.splice(Math.min(2, q.length), 0, cur); }
      else if (r === 1) { s = [Math.max(1, s[0]), t + 1]; }
      else { var b = Math.min(s[0] + 1, GAPS.length - 1); s = [b, t + GAPS[b]]; got++; }
      F.c[cur.id] = s; saveF();
      if (r > 0) done++;
      var add = r === 2 ? 3 : 1; xp += add;
      if (I.addXP) { var rc = btn.getBoundingClientRect(); I.addXP(add, r === 2 ? 'knew it' : 'revised', rc.left + rc.width / 2, rc.top); }
      if (I.streakTick) I.streakTick();
      next();
    }
    function finish() {
      var bonus = 10; xp += bonus;
      if (I.addXP) I.addXP(bonus, 'session done');
      if (I.confetti && !calm) I.confetti(90);
      play.innerHTML = '<div class="fc-end"><p class="fc-end-ic">🎉</p><h2>Session done!</h2>' +
        '<p>You revised <b>' + done + '</b> card' + (done === 1 ? '' : 's') + ' and knew <b>' + got + '</b>. +' + xp + ' XP.</p>' +
        '<div class="fc-end-btns"><button type="button" class="pp-btn fc-back">Back to decks</button><button type="button" class="pp-btn pp-btn-o fc-share">📸 Share my score</button><a class="pp-btn pp-btn-o" href="' + root + 'leaderboard/">See leaderboard</a></div></div>';
      play.querySelector('.fc-back').addEventListener('click', back);
      play.querySelector('.fc-share').addEventListener('click', function () { if (I.shareCard) I.shareCard(); });
    }
    function back() { document.body.classList.remove('fc-on'); play.hidden = true; decksEl.hidden = false; history.replaceState(null, '', location.pathname); drawDecks(); }

    fetch(decksEl.dataset.src).then(function (r) { return r.json(); }).then(function (d) {
      D = d; drawDecks();
      var h = location.hash.slice(1);
      if (h) { var el = document.getElementById(h); if (el) { el.classList.add('pick'); el.scrollIntoView({ block: 'center' }); } }
    }, function () { decksEl.innerHTML = '<p class="st-note">Could not load the cards. Check your connection and refresh.</p>'; });
  }

  /* ================= LEADERBOARD ================= */
  var lb = document.querySelector('.lb');
  if (lb) {
    var data = null, key = 'weekly', list = lb.querySelector('.lb-list'), meBox = lb.querySelector('.lb-me');
    var medal = ['🥇', '🥈', '🥉'];
    function draw() {
      var b = data[key], u = I.user && I.user();
      lb.querySelectorAll('.lb-tabs button').forEach(function (x) { x.classList.toggle('on', x.dataset.k === key); });
      if (!b.top.length) list.innerHTML = '<li class="lb-wait">' + (key === 'weekly' ? 'No one on the board this week yet. Be the first!' : 'The board is empty. Be the first!') + '</li>';
      else list.innerHTML = b.top.map(function (r, i) {
        return '<li class="' + (r.me ? 'me' : '') + (i < 3 ? ' top' : '') + '"><span class="lb-r">' + (i < 3 ? medal[i] : i + 1) + '</span>' +
          '<span class="lb-n">' + esc(r.n) + (r.me ? ' <em>You</em>' : '') + (r.c ? '<small>' + esc(r.c) + '</small>' : '') + '</span>' +
          '<span class="lb-x">' + r.v + '<small>XP</small></span></li>';
      }).join('');
      if (!u) {
        meBox.hidden = false;
        meBox.innerHTML = '<div><b>Join the board</b><span>Sign up free to see your name here. Your XP so far: ' + ((I.S && I.S.xp) || 0) + '.</span></div><button type="button" class="pp-btn lb-join">Sign up</button>';
        meBox.querySelector('.lb-join').addEventListener('click', function () {
          if (I.openGate) I.openGate('save');
          var t = setInterval(function () { if (I.user && I.user()) { clearInterval(t); setTimeout(load, 1500); } }, 800);
        });
      } else if (b.me) {
        meBox.hidden = false;
        meBox.innerHTML = '<div><b>You are #' + b.me.r + '</b><span>' + (key === 'weekly' ? 'this week' : 'all time') + ' · ' + b.me.v + ' XP · ' + b.total + ' students</span></div><button type="button" class="pp-btn lb-share">📸 Share my rank</button>';
        meBox.querySelector('.lb-share').addEventListener('click', function () { if (I.shareCard) I.shareCard(); });
      } else {
        meBox.hidden = false;
        meBox.innerHTML = '<div><b>Not on the ' + (key === 'weekly' ? 'weekly ' : '') + 'board yet</b><span>Read a section or revise a few flashcards to get on it.</span></div><a class="pp-btn" href="' + root + 'flashcards/">Start now</a>';
      }
    }
    function load() {
      var ep = lb.dataset.src, body = I.boardBody && I.boardBody();
      var req = body ? fetch(ep, { method: 'POST', body: body }) : fetch(ep);
      req.then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.ok) throw 0;
        data = d; if (body && I.S) { I.S.bx = I.S.xp; if (d.weekly && d.weekly.me && I.weekKey) I.S.rank = { r: d.weekly.me.r, w: I.weekKey() }; I.save && I.save(); }
        draw();
      }).catch(function () { list.innerHTML = '<li class="lb-wait">Could not load the board. Check your connection and refresh.</li>'; });
    }
    lb.querySelectorAll('.lb-tabs button').forEach(function (b) { b.addEventListener('click', function () { key = b.dataset.k; if (data) draw(); }); });
    load();
  }
});
