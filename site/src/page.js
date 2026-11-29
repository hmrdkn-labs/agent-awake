// Agent Awake page script: header surface, the strain-log charts, and the Copy control. The page reads fully without it.
(function () {
  document.documentElement.classList.add('js');
  var top = document.getElementById('top'), sentinel = document.getElementById('sentinel');
  if (top && sentinel && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { top.classList.toggle('solid', !e[0].isIntersecting); }).observe(sentinel);
  }
})();

// Strain-log charts: pointer or arrow keys read one minute of the log into a polite live readout. No motion.
(function () {
  var GAP = 600;
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function scrub(name) {
    var box = document.querySelector('[data-scrub="' + name + '"]');
    var json = document.getElementById(name + '-data');
    var out = document.getElementById(name + '-readout');
    if (!box || !json || !out) return;
    var svg = box.querySelector('svg');
    var cursor = svg.querySelector('.cursor');
    var d = JSON.parse(json.textContent);
    var rows = d.rows, span = d.t1 - d.t0, idx = 0;
    out.hidden = false;

    function clock(t) {
      var x = new Date((d.t0 + t) * 1000);
      return pad(x.getUTCHours()) + ':' + pad(x.getUTCMinutes());
    }
    function xOf(t) { return d.l + (t / span) * d.w; }
    function yn(v, a, b) { return v ? a : b; }
    function put(x, text) {
      cursor.setAttribute('x1', x.toFixed(1));
      cursor.setAttribute('x2', x.toFixed(1));
      cursor.removeAttribute('hidden');
      if (out.textContent !== text) out.textContent = text;
    }
    function showRow(i) {
      idx = i;
      var r = rows[i];
      put(xOf(r[0]), clock(r[0]) + ' UTC. Battery ' + r[1].toFixed(1) + ' °C, ' + r[2] + '%. ' +
        'Agent ' + yn(r[3], 'running', 'not running') + '. Lid-closed mode ' + yn(r[4], 'on', 'off') + '. ' +
        'Heat hold ' + yn(r[5], 'on', 'off') + '. Lid ' + yn(r[6], 'closed', 'open') + '. ' +
        'On ' + yn(r[7], 'battery power', 'mains power') + '.');
    }
    function at(xs) {
      var t = Math.max(0, Math.min(span, ((xs - d.l) / d.w) * span));
      var i = 0;
      while (i < rows.length - 1 && rows[i + 1][0] <= t) i++;
      var next = rows[i + 1];
      if (next && next[0] - rows[i][0] > GAP && t > rows[i][0] + 60) {
        idx = t - rows[i][0] < next[0] - t ? i : i + 1;
        put(xOf(t), 'No log rows from ' + clock(rows[i][0]) + ' to ' + clock(next[0]) + ' UTC, over 10 minutes (sleep inferred).');
        return;
      }
      showRow(next && next[0] - t < t - rows[i][0] ? i + 1 : i);
    }
    function fromPointer(e) {
      var r = svg.getBoundingClientRect();
      at(((e.clientX - r.left) * d.vb) / r.width);
    }
    svg.addEventListener('pointermove', fromPointer);
    svg.addEventListener('pointerdown', fromPointer);
    box.addEventListener('focus', function () { showRow(idx); });
    box.addEventListener('keydown', function (e) {
      var step = { ArrowLeft: -1, ArrowRight: 1, PageUp: -10, PageDown: 10 }[e.key];
      var i = idx;
      if (step) i += step;
      else if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = rows.length - 1;
      else return;
      e.preventDefault();
      var to = Math.max(0, Math.min(rows.length - 1, i));
      var from = idx;
      var gapAt = -1;
      for (var j = Math.min(from, to); j < Math.max(from, to); j++) {
        if (rows[j + 1][0] - rows[j][0] > GAP) gapAt = j;
      }
      showRow(to);
      if (gapAt >= 0) {
        out.textContent = 'No log rows from ' + clock(rows[gapAt][0]) + ' to ' + clock(rows[gapAt + 1][0]) + ' UTC, over 10 minutes (sleep inferred). ' + out.textContent;
      }
      var px = (xOf(rows[idx][0]) * svg.getBoundingClientRect().width) / d.vb;
      if (px < box.scrollLeft + 24) box.scrollLeft = Math.max(0, px - 48);
      else if (px > box.scrollLeft + box.clientWidth - 24) box.scrollLeft = px - box.clientWidth + 48;
    });
  }

  scrub('night');
})();

// Copy button for the Homebrew command. The command stays selectable without this script.
(function () {
  var btn = document.getElementById('copy-btn');
  var note = document.getElementById('copy-note');
  if (!btn || !note) return;
  var src = document.getElementById(btn.getAttribute('data-target'));
  if (!src) return;
  btn.hidden = false;
  var timer;

  function done(ok) {
    clearTimeout(timer);
    btn.textContent = ok ? 'Copied' : 'Select it';
    btn.setAttribute('data-state', ok ? 'copied' : 'failed');
    note.textContent = ok ? 'Command copied.' : 'Copying failed. Select the command and copy it.';
    timer = setTimeout(function () {
      btn.textContent = 'Copy';
      btn.removeAttribute('data-state');
      note.textContent = '';
    }, 2400);
  }

  function select() {
    var range = document.createRange();
    range.selectNodeContents(src);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  btn.addEventListener('click', function () {
    var text = src.textContent.trim();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { select(); done(false); });
    } else {
      select();
      done(false);
    }
  });
})();
