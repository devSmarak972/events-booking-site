/* Photographs of the 3D hall, taken by tools/stills.py. Shown when WebGL is missing, refused, lost or too slow.
   The band, the marquee words and the desk's beams are laid over them, so they still match the bill and the faders. */
(function () {
  'use strict';
  var DATA = window.STILLS, boxes = {}, bill = null, lines = [], tall = matchMedia('(max-aspect-ratio: 1/1)');
  var GELS = ['#ff8a3a', '#ff6a5a', '#ffd868', '#6fbcff', '#ff8ab4', '#8fe0a8'];
  // where each photograph takes over
  var CUTS = { show: [0, 0.1, 0.2, 0.36, 0.72], inside: [0, 0.2, 0.42, 0.62, 0.84, 1.05, 1.25, 1.5, 1.75, 2.04, 2.84], out: [0, 0.5, 1] };
  function esc(s) { return s.replace(/[&<>]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function make(box, set, id, act) {
    var d = DATA[set], el = document.createElement('div'), r = d.rects[id], m = d.marquee[id], h = '<img alt="" src="stills/' + set + '/' + id + '.webp">';
    el.className = 'still'; el.style.aspectRatio = d.w + ' / ' + d.h;
    if (r && act) h += '<img class="still-band" alt="" src="stills/' + set + '/' + id + '-' + act + '.webp" style="left:' + r[0] + '%;top:' + r[1] + '%;width:' + r[2] + '%;height:' + r[3] + '%">';
    if (m) h += '<svg viewBox="0 0 1024 192" preserveAspectRatio="none" style="left:' + m[0] + '%;top:' + m[1] + '%;width:' + m[2] + '%;height:' + m[3] + '%" font-family="Big Shoulders,sans-serif" font-weight="800" font-size="56" text-anchor="middle">' + lines.map(function (s, i) { return '<text x="512" y="' + (52 + i * 64) + '" fill="' + (i ? '#17131c' : '#b3201a') + '"' + (s.length > 34 ? ' textLength="980" lengthAdjust="spacingAndGlyphs"' : '') + '>' + esc(s) + '</text>'; }).join('') + '</svg>';
    if (d.lamps[id]) h += '<svg class="still-beams" viewBox="0 0 100 100" preserveAspectRatio="none"><defs>' + GELS.map(function (g, i) { return '<linearGradient id="sb' + set + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + g + '" stop-opacity=".95"/><stop offset="1" stop-color="' + g + '" stop-opacity="0"/></linearGradient>'; }).join('') + '</defs>' + d.lamps[id].map(function (p, i) { var x = p[0], y = p[1], s = p[2], aim = 50 + (x - 50) * 0.55 + p[3]; return '<path class="beam" d="M' + (x - s) + ' ' + y + 'L' + (aim - s * 5) + ' ' + p[4] + 'L' + (aim + s * 5) + ' ' + p[4] + 'L' + (x + s) + ' ' + y + 'Z" fill="url(#sb' + set + i + ')"/>'; }).join('') + '</svg>';
    el.innerHTML = h; box.el.appendChild(el);
    return el;
  }
  function paint() {
    var v = Array.prototype.map.call(document.querySelectorAll('.rig-desk input'), function (i) { return i.value / 100; });
    document.querySelectorAll('.still-beams').forEach(function (s) { s.querySelectorAll('.beam').forEach(function (b, i) { b.style.opacity = v[i]; }); });
  }
  window.Stills = {
    lines: lines,
    setup: function (b, l) { bill = b; window.Stills.lines = lines = l; document.querySelector('.rig-desk').addEventListener('input', paint); },
    hide: function () { Object.keys(boxes).forEach(function (k) { boxes[k].el.remove(); }); boxes = {}; },
    show: function (mode, host, p, rule) {
      var set = tall.matches ? 'm' : 'd', key = mode + set, box = boxes[key], cuts = CUTS[mode], n = 0;
      if (!DATA) return;
      Object.keys(boxes).forEach(function (k) { if (k.indexOf(mode) === 0 && k !== key) { boxes[k].el.remove(); delete boxes[k]; } });
      if (!box) { box = boxes[key] = { el: document.createElement('div'), made: {} }; box.el.className = 'stills'; box.el.setAttribute('aria-hidden', 'true'); host.appendChild(box.el); if (mode === 'show') host.insertBefore(box.el, host.querySelector('.board')); }
      cuts.forEach(function (c, i) { if (p >= c) n = i; });
      var id = mode === 'inside' && n === 10 ? 'rule' + rule : mode + n, from = cuts[n], to = n + 1 < cuts.length ? cuts[n + 1] : from + 1;
      if (!box.made[id]) {
        var el = box.made[id] = make(box, set, id, mode === 'show' ? bill.show : bill.day), img = el.querySelector('img');
        img.onload = img.onerror = function () { if (box.id === id) swap(box, id); };
      }
      if (box.id !== id) { box.id = id; if (box.made[id].querySelector('img').complete) swap(box, id); }
      // the picture keeps answering the scroll between changes
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { var k = Math.max(0, Math.min(1, (p - from) / (to - from))); box.el.style.transform = 'scale(' + (1.012 + k * 0.04) + ') translateY(' + (-k * 0.8) + '%)'; }
      paint();
    }
  };
  function swap(box, id) { Object.keys(box.made).forEach(function (k) { box.made[k].classList.toggle('on', k === id); }); }
})();
