// iProledge Manuals - quiz, copy button, section search. No dependencies.
(function () {
  // quiz: click an option -> mark right/wrong, show the answer
  document.querySelectorAll('.q').forEach(function (q) {
    q.querySelectorAll('.opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        q.querySelectorAll('.opt').forEach(function (b) {
          b.disabled = true;
          if (b.dataset.ok === '1') b.classList.add('right');
        });
        if (btn.dataset.ok !== '1') btn.classList.add('wrong');
        var why = q.querySelector('.why');
        if (why) why.hidden = false;
      });
    });
  });

  // copy bare text
  document.querySelectorAll('.copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var el = document.getElementById(btn.dataset.copy);
      if (!el) return;
      var h = document.querySelector('.sec-head h1');
      var text = (h ? h.innerText.replace(/\s+/g, ' ') + '\n\n' : '') + el.innerText + '\n\n' + location.href;
      var done = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy text'; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {});
    });
  });

  // act page search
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
