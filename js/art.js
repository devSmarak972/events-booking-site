/* Drawings used by the page: the seating plan and the ticket reel. */
(function () {
  'use strict';
  var T = Math.PI * 2, C = Math.cos, S = Math.sin, L = window.HallLogic;
  function rep(n, f) { var o = ''; for (var i = 0; i < n; i++) o += f(i); return o; }
  function f1(n) { return Math.round(n * 10) / 10; }
  var $ = function (s) { return document.querySelector(s); };

  /* ---------- seating plan ---------- */
  var tables = [];
  L.SEATS.forEach(function (s) { if (s.table && !tables[s.table]) tables[s.table] = s; });
  $('.plan-art').innerHTML = '<defs><radialGradient id="pl" cx=".56" cy=".1" r="1"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".75"/><stop offset=".55" stop-color="#ffd9a0" stop-opacity=".12"/><stop offset="1" stop-color="#3a1420" stop-opacity=".34"/></radialGradient><linearGradient id="pf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9794f"/><stop offset=".5" stop-color="#a8683f"/><stop offset="1" stop-color="#bd8056"/></linearGradient><radialGradient id="ptb" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e3cfc0"/></radialGradient><filter id="psh" x="-40%" y="-40%" width="190%" height="190%"><feDropShadow dx="3" dy="6" stdDeviation="4" flood-color="#2a0c10" flood-opacity=".5"/></filter></defs>' +
    '<rect x="6" y="6" width="988" height="748" fill="url(#pf)" stroke="#241127" stroke-width="10"/>' +
    '<g class="plan-floor">' + rep(38, function (i) { return '<path d="M' + (12 + i * 26) + ' 12V748" stroke="#8d5433" stroke-width="2"/>'; }) + '</g>' +
    '<path class="sight" d="" fill="#e9b949" opacity=".55"/>' +
    '<path d="M220 12H900V120Q560 186 220 120Z" fill="#4a2c2a"/>' + rep(13, function (i) { return '<path d="M' + (240 + i * 52) + ' 14V' + f1(116 + 28 * (1 - Math.pow((240 + i * 52 - 560) / 340, 2))) + '" stroke="#633d39" stroke-width="2"/>'; }) +
    '<path d="M220 12' + rep(14, function () { return 'q12 20 24 0t24 0'; }) + '" fill="none" stroke="#0f6b55" stroke-width="12"/>' +
    // drums, amps, mic, wedges and cable on the stage plan
    '<g stroke="#241127" stroke-width="2.5"><rect x="500" y="30" width="120" height="58" fill="#7a2d24"/><circle cx="560" cy="58" r="20" fill="#d8452f"/><circle cx="528" cy="50" r="12" fill="#f7efe2"/><circle cx="592" cy="50" r="14" fill="#f7efe2"/><circle cx="516" cy="76" r="11" fill="#e2b23c"/><circle cx="606" cy="76" r="12" fill="#e2b23c"/><rect x="330" y="36" width="60" height="30" fill="#2b2930"/><rect x="720" y="36" width="60" height="30" fill="#2b2930"/><path d="M430 128l56 8-4 22-56-10zM640 136l56-8 4 20-56 10z" fill="#2b2930"/></g><path d="M360 66c0 40-60 30-40 52s90 6 150 -4S556 100 560 92" fill="none" stroke="#f0b04a" stroke-width="3"/><path d="M750 66c10 30 60 20 50 44s-150 10-190 4" fill="none" stroke="#8fc6e8" stroke-width="3"/><circle cx="560" cy="92" r="7" fill="#e8ecec" stroke="#241127" stroke-width="2"/>' +
    '<text x="560" y="136" text-anchor="middle" class="plan-word" fill="#f7efe2">Stage</text>' +
    // bar
    '<path d="M12 190H104V660H12Z" fill="#0f5b4b"/><path d="M88 190H112V660H88Z" fill="#6b2f22"/>' + rep(17, function (i) { return '<circle cx="' + (34 + (i % 2) * 18) + '" cy="' + (212 + i * 26) + '" r="7" fill="' + ['#c2541d', '#e9b949', '#a8cfb8', '#f7efe2'][i % 4] + '"/>'; }) + '<text transform="translate(84 426) rotate(-90)" text-anchor="middle" class="plan-word" fill="#f7efe2">Bar</text>' +
    '<path d="M960 230h34v120h-34" fill="none" stroke="#241127" stroke-width="3"/><path d="M994 230A120 120 0 0 0 900 300" fill="none" stroke="#241127" stroke-width="2" stroke-dasharray="5 5"/><text transform="translate(982 548) rotate(-90)" class="plan-small">Side door, step-free</text>' +
    '<path d="M430 754h260" stroke="#e9b949" stroke-width="12"/><text x="240" y="628" class="plan-small">Front doors</text>' +
    tables.map(function (s) { return '<g class="plan-table" filter="url(#psh)"><circle cx="' + s.tx + '" cy="' + s.ty + '" r="30" fill="url(#ptb)"/><circle cx="' + s.tx + '" cy="' + s.ty + '" r="20" fill="none" stroke="#f2afa3" stroke-width="5" stroke-dasharray="4 4"/><circle cx="' + s.tx + '" cy="' + s.ty + '" r="13" fill="#e9b949"/><text x="' + s.tx + '" y="' + (s.ty + 7) + '" text-anchor="middle" class="plan-num">' + s.table + '</text></g>'; }).join('') +
    '<rect class="plan-light" x="11" y="11" width="978" height="738" fill="url(#pl)" style="mix-blend-mode:multiply" opacity=".8"/><ellipse class="plan-spot" cx="0" cy="0" rx="120" ry="100" fill="#fff2c8" opacity=".28"/><g class="plan-stand" transform="translate(250 640)"><rect x="-14" y="-6" width="640" height="84" fill="#f2d9c8" opacity=".92"/><g class="standers">' + rep(L.STANDING, function (i) { return '<g transform="translate(' + f1((i % 20) * 31.6 + 6 + (Math.floor(i / 20) % 2) * 9) + ' ' + (10 + Math.floor(i / 20) * 26) + ')"><ellipse rx="10" ry="6"/><circle r="5.4"/></g>'; }) + '</g></g>';

  window.RIG = { gels: ['#ff9a4a', '#ff7a6b', '#ffe08a', '#8fd0ff', '#ffa0c0', '#a8e6b8'], names: ['Amber', 'Rose', 'Straw', 'Steel', 'Pink', 'Mint'] };

  /* ---------- ticket reel ---------- */
  $('.reel').innerHTML = '<defs><radialGradient id="rl" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5a1028" stop-opacity=".55"/></radialGradient></defs><g class="reel-turn"><circle r="150" fill="#f2afa3" stroke="#241127" stroke-width="5"/>' + rep(18, function (i) { return '<circle cx="' + (i % 2) + '" r="' + (144 - i * 5) + '" fill="none" stroke="#d98f84" stroke-width="2"/>'; }) + rep(28, function (i) { var a = i / 28 * T; return '<path d="M' + f1(C(a) * 128) + ' ' + f1(S(a) * 128) + 'L' + f1(C(a) * 147) + ' ' + f1(S(a) * 147) + '" stroke="#7a2d3a" stroke-width="3"/>'; }) + '<circle r="48" fill="#c9a36a" stroke="#241127" stroke-width="5"/><circle r="24" fill="#241127"/><path d="M0 -46v20M0 46v-20" stroke="#8c6a38" stroke-width="7"/></g><circle r="150" fill="url(#rl)"/>';

})();
