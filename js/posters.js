/* Twelve gig posters, 400 by 600, each drawn as a different kind of print. Pure string builders. */
(function () {
  'use strict';
  var T = Math.PI * 2, cos = Math.cos, sin = Math.sin;
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function rep(n, f) { var o = ''; for (var i = 0; i < n; i++) o += f(i); return o; }
  function f1(n) { return Math.round(n * 10) / 10; }
  function t(x, y, size, str, font, fill, extra) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-family="' + font + '" fill="' + fill + '" ' + (extra || '') + '>' + str + '</text>'; }
  var MID = 'text-anchor="middle"', BS = "'Big Shoulders',sans-serif", BODY = "'Schibsted Grotesk',sans-serif";
  function fit(x, y, w, size, str, font, fill) { return t(x, y, size, str, font, fill, 'textLength="' + w + '" lengthAdjust="spacingAndGlyphs"'); }

  var P = {
    /* letterpress wood type, two inks on gold stock */
    'salt-lick': function (d) {
      var ink = '#7c2318', blue = '#1d3b63';
      var poles = rep(6, function (i) {
        var s = Math.pow(0.66, i), x = 330 - i * 46 + i * i * 2.4, b = 402 - i * 6, h = 190 * s;
        return '<g stroke="' + blue + '" fill="' + blue + '"><path d="M' + x + ' ' + b + 'V' + f1(b - h) + '" stroke-width="' + f1(9 * s) + '"/><path d="M' + f1(x - 34 * s) + ' ' + f1(b - h * .9) + 'h' + f1(68 * s) + 'M' + f1(x - 26 * s) + ' ' + f1(b - h * .78) + 'h' + f1(52 * s) + '" stroke-width="' + f1(6 * s) + '"/>' +
          rep(4, function (k) { return '<circle cx="' + f1(x + (-30 + k * 20) * s) + '" cy="' + f1(b - h * .94) + '" r="' + f1(4 * s) + '"/>'; }) + '</g>';
      });
      var wires = rep(4, function (k) { return '<path d="M400 ' + (186 + k * 11) + 'Q360 ' + (238 + k * 8) + ' ' + (300 + k * 20) + ' ' + (222) + ' Q' + (300 + k * 8) + ' 268 ' + (268 + k * 13) + ' 284Q200 340 168 366" fill="none" stroke="' + blue + '" stroke-width="1.4"/>'; });
      var rays = rep(26, function (i) { var a = Math.PI + i * Math.PI / 25, b = a + .05; return '<path d="M120 396L' + f1(120 + cos(a) * 320) + ' ' + f1(396 + sin(a) * 320) + 'L' + f1(120 + cos(b) * 320) + ' ' + f1(396 + sin(b) * 320) + 'Z" fill="' + ink + '" opacity=".3"/>'; });
      return '<rect width="400" height="600" fill="#e7b549"/><svg x="18" y="176" width="364" height="230" viewBox="18 176 364 230">' + rays + '<circle cx="120" cy="396" r="62" fill="' + ink + '"/>' + wires + poles +
        '<path d="M18 384 Q80 376 150 388T300 384 382 390V406H18Z" fill="' + ink + '"/>' + rep(28, function (i) { return '<path d="M' + (24 + i * 13) + ' 400l3 -' + (9 + (i * 7) % 11) + ' 3 ' + (9 + (i * 7) % 11) + '" fill="' + ink + '"/>'; }) + '</svg>' +
        '<rect x="10" y="10" width="380" height="580" fill="none" stroke="' + ink + '" stroke-width="5"/><rect x="18" y="18" width="364" height="564" fill="none" stroke="' + ink + '" stroke-width="1.5"/>' +
        fit(34, 56, 332, 28, 'One night of honky tonk', "'Rye',serif", blue) + fit(30, 122, 340, 72, 'SALT LICK', "'Rye',serif", ink) + fit(30, 170, 340, 46, 'TELEGRAPH', "'Rye',serif", ink) +
        '<path d="M18 406H382" stroke="' + ink + '" stroke-width="4"/>' + fit(34, 440, 332, 24, 'PEDAL STEEL AND UPRIGHT BASS', BS, blue) +
        rep(13, function (i) { return '<path transform="translate(' + (38 + i * 27) + ' 462) scale(.8)" d="M0-9 2.6-3 9-2.8 4 1.4 5.8 8 0 4.2-5.8 8-4 1.4-9-2.8-2.6-3Z" fill="' + ink + '"/>'; }) +
        fit(34, 524, 332, 52, d, "'Rye',serif", ink) + fit(34, 568, 332, 26, 'QUARTER INCH HALL, 8 PM', BS, blue);
    },
    /* art nouveau, two swans make the frame */
    swans: function (d) {
      function swan(flip) {
        return '<g transform="' + (flip ? 'translate(400 0) scale(-1 1)' : '') + '"><path d="M22 420C26 350 96 352 88 290C82 240 40 226 44 172C47 130 92 108 124 128C142 139 150 158 172 166C152 176 134 172 122 166C104 156 84 164 82 184C80 212 136 238 136 304C136 340 122 356 128 372C160 352 190 372 196 420Z" fill="#f4faf4"/>' +
          '<path d="M172 166C152 176 134 172 122 166L127 152C140 158 152 166 172 166Z" fill="#ef7c42"/><path d="M124 150l10 9-16 3Z" fill="#0e3a40"/><circle cx="106" cy="141" r="4" fill="#0e3a40"/>' +
          rep(6, function (i) { return '<path d="M' + (40 + i * 9) + ' ' + (414 - i * 2) + 'C' + (54 + i * 9) + ' ' + (372 + i * 3) + ' ' + (96 + i * 8) + ' ' + (362 + i * 5) + ' ' + (150 + i * 6) + ' ' + (388 + i * 4) + '" fill="none" stroke="#9cc9bd" stroke-width="3"/>'; }) + '</g>';
      }
      var water = rep(9, function (i) { var y = 420 + i * 12; return '<path d="M0 ' + y + rep(8, function (k) { return 'q12.5 ' + (k % 2 ? 9 : -9) + ' 25 0t25 0'; }) + '" fill="none" stroke="' + (i % 2 ? '#79b5ac' : '#cfe7dc') + '" stroke-width="' + (5 - i * .35) + '"/>'; });
      var reeds = rep(7, function (i) { var x = 150 + i * 17, h = 120 + (i * 53) % 90; return '<path d="M' + x + ' 424Q' + (x + (i - 3) * 5) + ' ' + (424 - h / 2) + ' ' + (x + (i - 3) * 9) + ' ' + (424 - h) + '" stroke="#e8c35a" stroke-width="3" fill="none"/><ellipse cx="' + (x + (i - 3) * 9) + '" cy="' + (418 - h) + '" rx="5" ry="17" fill="#b3582d"/>'; });
      return '<rect width="400" height="600" fill="#12474f"/><circle cx="200" cy="250" r="120" fill="#f2b5a0"/>' + rep(5, function (i) { return '<circle cx="200" cy="250" r="' + (128 + i * 9) + '" fill="none" stroke="#f2b5a0" stroke-width="' + (4 - i * .7) + '"/>'; }) +
        reeds + '<rect y="414" width="400" height="186" fill="#0e3a40"/>' + swan(0) + swan(1) + water +
        t(200, 62, 30, 'The Municipal', "'Limelight',serif", '#f4faf4', MID) + fit(52, 112, 296, 58, 'SWANS', "'Limelight',serif", '#f2b5a0') +
        '<path d="M60 536q140 -26 280 0v44q-140 20 -280 0z" fill="#12474f"/>' + t(200, 558, 25, d, "'Limelight',serif", '#e8c35a', MID) + t(200, 580, 17, 'Quarter Inch Hall, eight o’clock', "'Limelight',serif", '#f4faf4', MID);
    },
    /* linocut, one black block on red */
    grackle: function (d) {
      var r = rng(91);
      var cuts = rep(120, function (i) { var a = i / 120 * T + r() * .03, a0 = 150 + r() * 40, b0 = 230 + r() * 230; return '<path d="M' + f1(200 + cos(a) * a0) + ' ' + f1(280 + sin(a) * a0) + 'L' + f1(200 + cos(a + .006) * b0) + ' ' + f1(280 + sin(a + .006) * b0) + '" stroke="#17100f" stroke-width="' + f1(1.5 + r() * 4) + '" stroke-linecap="round"/>'; });
      var feathers = rep(7, function (row) { return rep(8 - row, function (k) { var x = 196 + k * 18 + row * 11, y = 262 + row * 21 + k * 7; return '<path d="M' + x + ' ' + y + 'q18 4 24 24q-20 2 -24 -24" fill="none" stroke="#f3ece4" stroke-width="2"/><path d="M' + (x + 4) + ' ' + (y + 6) + 'l12 12" stroke="#f3ece4" stroke-width="1.2"/>'; }); });
      return '<rect width="400" height="600" fill="#d63a2b"/>' + cuts +
        '<path d="M60 196C92 190 104 176 120 166C152 142 208 148 226 190C244 226 316 244 342 320C352 350 350 372 372 420C380 440 396 470 400 500L352 462C346 486 340 490 330 500L318 452C300 470 270 474 244 462C196 440 158 392 156 320C154 286 160 258 150 236C128 232 88 214 60 196Z" fill="#17100f"/>' +
        '<path d="M60 196C96 206 124 208 150 214" stroke="#d63a2b" stroke-width="2.5" fill="none"/><circle cx="168" cy="184" r="15" fill="#f5d24a"/><circle cx="166" cy="184" r="7" fill="#17100f"/><circle cx="163" cy="181" r="2" fill="#fff"/>' +
        rep(9, function (i) { return '<path d="M' + (190 + i * 4) + ' ' + (166 + i * 9) + 'q' + (8 - i) + ' 8 2 18" stroke="#f3ece4" stroke-width="1.6" fill="none"/>'; }) + feathers +
        rep(6, function (i) { return '<path d="M' + (318 + i * 8) + ' ' + (400 + i * 6) + 'l' + (12 + i * 4) + ' 62" stroke="#f3ece4" stroke-width="1.8"/>'; }) +
        '<path d="M214 446l-8 54m0 0l-26 14m26 -14l-2 22m2 -22l22 12M262 466l2 36m0 0l-22 16m22 -16l2 20m-2 -20l24 10" stroke="#17100f" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M0 520Q100 506 200 518T400 512V600H0Z" fill="#17100f"/>' +
        '<path d="M0 0H400V112Q300 130 200 118T0 124Z" fill="#17100f"/>' + fit(20, 92, 360, 86, 'Grackle', "'UnifrakturCook',serif", '#f3ece4') + t(380, 152, 46, 'Court', "'UnifrakturCook',serif", '#f3ece4', 'text-anchor="end" stroke="#17100f" stroke-width="10" paint-order="stroke"') +
        t(22, 558, 32, d, "'UnifrakturCook',serif", '#f5d24a') + t(22, 584, 20, 'Nine sharp, Quarter Inch Hall, bring ears', BS, '#f3ece4', 'font-weight="700"');
    },
    /* mid-century jazz sleeve */
    odile: function (d) {
      var keys = rep(12, function (i) { return '<rect x="' + (i * 34) + '" y="452" width="32" height="76" fill="#f7f8f5"/>' + ([0, 1, 3, 4, 5].indexOf(i % 7) >= 0 ? '<rect x="' + (i * 34 + 22) + '" y="452" width="22" height="46" fill="#14213a"/>' : ''); });
      return '<rect width="400" height="600" fill="#2f62ad"/><rect x="0" y="0" width="132" height="600" fill="#f7f8f5"/><rect x="132" y="156" width="268" height="104" fill="#f0a63a"/><rect x="132" y="360" width="268" height="92" fill="#14213a"/>' +
        // trumpet, laid on the bias
        '<g transform="translate(196 300) rotate(-24)"><g fill="none" stroke="#14213a" stroke-width="13"><path d="M-232 0H98"/><path d="M-120 0C-150 0 -150 58 -120 58H40C72 58 72 0 40 0"/></g><g fill="none" stroke="#f6cf6a" stroke-width="8"><path d="M-232 0H98"/><path d="M-120 0C-150 0 -150 58 -120 58H40C72 58 72 0 40 0"/></g>' +
        '<path d="M92 -7C140 -10 166 -34 178 -72C190 -24 190 24 178 72C166 34 140 10 92 7Z" fill="#f6cf6a" stroke="#14213a" stroke-width="4"/><ellipse cx="180" cy="0" rx="11" ry="72" fill="#c98f2a" stroke="#14213a" stroke-width="4"/><ellipse cx="181" cy="0" rx="4" ry="30" fill="#14213a"/>' +
        '<path d="M-250 -8h14l8 4v8l-8 4h-14z" fill="#f6cf6a" stroke="#14213a" stroke-width="3"/>' +
        rep(3, function (i) { var x = -66 + i * 34; return '<rect x="' + (x - 11) + '" y="-16" width="22" height="84" rx="4" fill="#f6cf6a" stroke="#14213a" stroke-width="4"/><path d="M' + x + ' -16v-22" stroke="#14213a" stroke-width="6"/><ellipse cx="' + x + '" cy="-40" rx="11" ry="5" fill="#f7f8f5" stroke="#14213a" stroke-width="3"/><path d="M' + (x - 5) + ' -8v68" stroke="#fff3cf" stroke-width="3"/>'; }) + '</g>' +
        '<rect y="452" width="400" height="148" fill="#14213a"/>' + keys +
        t(148, 62, 66, 'odile', BS, '#f7f8f5', 'font-weight="900" letter-spacing="-1"') + t(148, 122, 66, 'fontaine', BS, '#f7f8f5', 'font-weight="900" letter-spacing="-1"') + t(148, 148, 25, 'quartet', BS, '#f0a63a', 'font-weight="700"') +
        t(20, 60, 18, 'trumpet', BODY, '#14213a', 'font-weight="700"') + t(20, 82, 18, 'piano', BODY, '#14213a', 'font-weight="700"') + t(20, 104, 18, 'bass', BODY, '#14213a', 'font-weight="700"') + t(20, 126, 18, 'drums', BODY, '#14213a', 'font-weight="700"') +
        t(20, 564, 34, d, BS, '#f0a63a', 'font-weight="900"') + t(20, 588, 20, 'Two sets from 7:30, Quarter Inch Hall', BS, '#f7f8f5', 'font-weight="600"');
    },
    /* carnival offset print, giant bell */
    tuba: function (d) {
      var rings = rep(7, function (i) { return '<ellipse cx="200" cy="262" rx="' + (176 - i * 23) + '" ry="' + (166 - i * 22) + '" fill="' + ['#f3c431', '#d99a1c', '#f7d766', '#c9821a', '#f3c431', '#a8620f', '#5a2e0a'][i] + '"/>'; });
      var flags = rep(9, function (i) { return '<path d="M' + (i * 46 - 4) + ' ' + (18 + 8 * sin(i)) + 'h44l-22 44z" fill="' + ['#e0472f', '#f4f7f1', '#2c8f6a'][i % 3] + '"/>'; });
      var r = rng(7);
      return '<rect width="400" height="600" fill="#1c6f56"/>' + rep(36, function (i) { var a = i / 36 * T; return '<path d="M200 262L' + f1(200 + cos(a) * 480) + ' ' + f1(262 + sin(a) * 480) + 'L' + f1(200 + cos(a + .087) * 480) + ' ' + f1(262 + sin(a + .087) * 480) + 'Z" fill="#268a6b"/>'; }) + flags +
        '<path d="M200 300C330 330 372 420 340 500C318 552 220 560 190 500C166 450 214 410 250 440" fill="none" stroke="#7a450c" stroke-width="54"/><path d="M200 300C330 330 372 420 340 500C318 552 220 560 190 500C166 450 214 410 250 440" fill="none" stroke="#e7ae27" stroke-width="44"/><path d="M214 290C340 322 382 420 350 494" fill="none" stroke="#fbe391" stroke-width="7"/>' + rings +
        '<ellipse cx="156" cy="186" rx="54" ry="22" transform="rotate(-36 156 186)" fill="#fff3bf" opacity=".75"/>' +
        '<defs><path id="tubaArc" d="M48 262a152 143 0 0 1 304 0"/><path id="tubaArc2" d="M66 262a134 126 0 0 0 268 0"/></defs><text font-size="40" font-family="\'Chango\',sans-serif" fill="#8f2415" ' + MID + '><textPath href="#tubaArc" startOffset="50%">TUBA REPAIR</textPath></text><text font-size="32" font-family="\'Chango\',sans-serif" fill="#8f2415" ' + MID + '><textPath href="#tubaArc2" startOffset="50%" dy="20">SOCIETY</textPath></text>' +
        // the wrench and the note popping out of the bell
        '<g transform="translate(200 258) rotate(38)"><path d="M-9 -20h18v96q-9 10 -18 0z" fill="#dfe6e8" stroke="#22333a" stroke-width="4"/><path d="M-30 -62c-4 22 8 40 30 42c22 -2 34 -20 30 -42l-16 22h-28z" fill="#dfe6e8" stroke="#22333a" stroke-width="4"/><path d="M-3 0v62" stroke="#8b9aa0" stroke-width="3"/></g>' +
        rep(46, function () { return '<rect x="' + f1(r() * 400) + '" y="' + f1(60 + r() * 400) + '" width="7" height="12" fill="' + ['#e0472f', '#f4f7f1', '#f3c431', '#7cc6b0'][Math.floor(r() * 4)] + '" transform="rotate(' + f1(r() * 90) + ' ' + f1(r() * 400) + ' 300)"/>'; }) +
        '<path d="M0 500L400 470V600H0Z" fill="#e0472f"/>' + t(22, 556, 46, d, "'Chango',sans-serif", '#f4f7f1', 'transform="rotate(-4 22 556)" textLength="350" lengthAdjust="spacingAndGlyphs"') + t(24, 588, 22, 'Parade in at eight, Quarter Inch Hall', BS, '#f4f7f1', 'font-weight="700"');
    },
    /* psychedelic, three warm inks */
    moth: function (d) {
      function wing(f) {
        var bands = ['#f4d9a8', '#d94f2b', '#f2a73b', '#4b5a1e', '#f4d9a8', '#d94f2b', '#4b1a1e'];
        return '<g transform="' + (f ? 'translate(400 0) scale(-1 1)' : '') + '">' +
          bands.map(function (c, i) { var s = 1 - i * .125; return '<path transform="translate(' + f1(200 - 200 * s + 0) + ' ' + f1(270 * (1 - s)) + ') scale(' + s + ')" d="M200 270C186 180 96 132 10 148C22 190 8 226 40 262C64 288 130 300 200 290Z" fill="' + c + '"/><path transform="translate(' + f1(200 * (1 - s)) + ' ' + f1(290 * (1 - s)) + ') scale(' + s + ')" d="M200 280C140 290 70 306 58 366C52 400 84 408 98 440C130 436 176 396 200 310Z" fill="' + bands[(i + 2) % 7] + '"/>'; }).join('') +
          [0, 1, 2, 3].map(function (i) { return '<circle cx="104" cy="206" r="' + (30 - i * 8) + '" fill="' + ['#4b1a1e', '#f2a73b', '#4b1a1e', '#f4d9a8'][i] + '"/><circle cx="118" cy="352" r="' + (22 - i * 6) + '" fill="' + ['#4b1a1e', '#f4d9a8', '#d94f2b', '#4b1a1e'][i] + '"/>'; }).join('') + '</g>';
      }
      var swirl = rep(18, function (i) { return '<path d="M' + (-60 + i * 30) + ' 0C' + (40 + i * 30) + ' 150 ' + (-150 + i * 30) + ' 300 ' + (-30 + i * 30) + ' 430S' + (20 + i * 30) + ' 560 ' + (-40 + i * 30) + ' 620" fill="none" stroke="' + (i % 2 ? '#c93f6b' : '#e4773d') + '" stroke-width="16"/>'; });
      return '<rect width="400" height="600" fill="#b32e56"/>' + swirl + wing(0) + wing(1) +
        '<path d="M200 208C218 236 220 330 200 408C180 330 182 236 200 208Z" fill="#4b1a1e"/>' + rep(8, function (i) { return '<path d="M' + (188 + i * .6) + ' ' + (280 + i * 14) + 'q12 8 ' + (24 - i * 1.2) + ' 0" stroke="#f2a73b" stroke-width="3.4" fill="none"/>'; }) +
        '<g stroke="#4b1a1e" fill="none" stroke-width="4"><path d="M196 214C180 180 160 160 138 156M204 214C220 180 240 160 262 156"/>' + rep(8, function (i) { var u = i / 8; return '<path d="M' + f1(194 - u * 50) + ' ' + f1(206 - u * 46) + 'l-12 ' + f1(2 - u * 10) + 'M' + f1(206 + u * 50) + ' ' + f1(206 - u * 46) + 'l12 ' + f1(2 - u * 10) + '" stroke-width="2.4"/>'; }) + '</g>' +
        '<circle cx="192" cy="222" r="6" fill="#f4d9a8"/><circle cx="208" cy="222" r="6" fill="#f4d9a8"/>' +
        '<defs><path id="mA" d="M16 136C90 50 150 130 200 96S330 40 388 128"/><path id="mB" d="M20 482C100 420 150 520 210 474S330 440 384 486"/></defs>' +
        '<text font-size="78" font-family="\'Shrikhand\',serif" fill="#f4d9a8" stroke="#4b1a1e" stroke-width="10" paint-order="stroke" ' + MID + '><textPath href="#mA" startOffset="50%" textLength="330" lengthAdjust="spacingAndGlyphs">Moth Radio</textPath></text>' +
        '<path d="M0 500Q100 470 200 506T400 498V600H0Z" fill="#4b1a1e"/>' + t(200, 554, 36, d, "'Shrikhand',serif", '#f2a73b', MID) + t(200, 584, 20, 'Nine o’clock, Quarter Inch Hall', "'Shrikhand',serif", '#f4d9a8', MID);
    },
    /* a school late slip, stamped */
    'late-slip': function (d) {
      var TW = "'Special Elite',monospace", pen = '#22489c', ink = '#4a2430';
      function row(y, a, b) { return t(44, y, 17, a, TW, ink) + '<path d="M' + (a.length * 10 + 48) + ' ' + (y + 5) + 'H356" stroke="' + ink + '" stroke-width="1.2"/>' + t(a.length * 10 + 58, y - 1, 27, b, "'Nanum Pen Script',cursive", pen); }
      function check(y, s, on) { return '<rect x="46" y="' + (y - 14) + '" width="16" height="16" fill="none" stroke="' + ink + '" stroke-width="1.6"/>' + (on ? '<path d="M48 ' + (y - 8) + 'l6 8l18 -26" fill="none" stroke="' + pen + '" stroke-width="3.4" stroke-linecap="round"/>' : '') + t(78, y, 18, s, TW, ink); }
      return '<rect width="400" height="600" fill="#46695a"/>' + rep(40, function (i) { return '<path d="M' + ((i * 97) % 400) + ' ' + ((i * 61) % 600) + 'q' + (20 + i % 30) + ' ' + (i % 9 - 4) + ' ' + (60 + i) + ' 0" stroke="#5a7d6d" stroke-width="3" fill="none" opacity=".6"/>'; }) +
        '<g transform="rotate(2.4 200 300)"><rect x="30" y="34" width="348" height="540" fill="#30493f" opacity=".5"/><path d="M24 26H376V566H24Z" fill="#f7bfca"/>' + rep(18, function (i) { return '<path d="M24 ' + (186 + i * 21) + 'H376" stroke="#e795a6" stroke-width="1"/>'; }) + '<path d="M24 26H376V54H24Z" fill="#eda4b3"/>' + rep(17, function (i) { return '<circle cx="' + (36 + i * 20.5) + '" cy="40" r="5" fill="#46695a"/>'; }) +
        t(44, 98, 46, 'TARDY SLIP', TW, ink, 'textLength="312" lengthAdjust="spacingAndGlyphs"') + t(44, 128, 17, 'Stand-up, six comics, one bell', TW, ink) + '<path d="M44 142H356M44 146H356" stroke="' + ink + '" stroke-width="1.6"/>' +
        row(180, 'Pupil', 'you and two friends') + row(222, 'Date', d) + row(264, 'Arrived', 'after the host did') + t(44, 306, 17, 'Reason given', TW, ink) +
        check(338, 'Bus', 0) + check(368, 'Other bus', 1) + check(398, 'Dog, imaginary', 1) + check(428, 'Was in the bathroom', 0) + check(458, 'Working on five minutes', 1) +
        t(44, 504, 17, 'Report to', TW, ink) + t(148, 503, 29, 'the Hall, 8 pm', "'Nanum Pen Script',cursive", pen) + '<path d="M140 510H356" stroke="' + ink + '" stroke-width="1.2"/><path d="M220 548c10 -28 22 -20 16 -4s18 -24 24 -8s16 -18 24 -4s30 -10 44 -8" fill="none" stroke="' + pen + '" stroke-width="2.6"/>' +
        '<g transform="rotate(-17 284 384)" opacity=".86"><rect x="206" y="348" width="166" height="72" rx="6" fill="none" stroke="#c4231d" stroke-width="6"/><rect x="214" y="356" width="150" height="56" rx="3" fill="none" stroke="#c4231d" stroke-width="2"/>' + t(289, 401, 44, 'FUNNY', TW, '#c4231d', MID + ' textLength="134" lengthAdjust="spacingAndGlyphs"') + '</g></g>';
    },
    /* halftone portrait, two ink overprint */
    nadia: function (d) {
      var dots = rep(26, function (j) { return rep(22, function (i) { var x = i * 19 + (j % 2 ? 9.5 : 0), y = j * 15 + 120, q = Math.hypot((x - 275) / 210, (y - 330) / 260), r = Math.max(0, 7.5 * (q - .35)); return r > .7 ? '<circle cx="' + x + '" cy="' + y + '" r="' + f1(Math.min(8.4, r)) + '"/>' : ''; }); });
      return '<rect width="400" height="600" fill="#f0c9b4"/><g fill="#e98264">' + dots + '</g>' +
        '<path d="M46 540C30 330 60 176 206 170C352 166 384 330 362 540Z" fill="#243a73"/><path d="M96 330C96 250 140 232 200 232S312 250 312 336C312 430 270 500 204 500S96 430 96 330Z" fill="#f7e0d0"/>' +
        '<path d="M204 500C150 500 96 430 96 330C120 420 160 470 214 472C262 474 296 436 308 372C302 446 262 500 204 500Z" fill="#e98264" opacity=".55"/>' +
        '<path d="M84 330C84 226 130 206 204 206S326 226 324 336C312 306 300 284 290 262C262 290 190 300 108 282C98 296 92 310 84 330Z" fill="#243a73"/>' + rep(9, function (i) { return '<path d="M' + (116 + i * 20) + ' ' + (214 - Math.abs(4 - i) * -2) + 'q-6 34 ' + (-14 + i * 3) + ' ' + (62 - i) + '" stroke="#4f66a6" stroke-width="2.2" fill="none"/>'; }) +
        // glasses with a microphone reflected in each lens
        ['148', '258'].map(function (x) { return '<circle cx="' + x + '" cy="346" r="46" fill="#cfe6ea" stroke="#b5261e" stroke-width="13"/><g transform="translate(' + x + ' 350)"><rect x="-4" y="0" width="8" height="38" fill="#243a73"/><circle r="15" cy="-12" fill="#243a73"/><path d="M-12 -18h24M-14 -11h28M-11 -4h22M-6 -25v26M4 -26v27" stroke="#cfe6ea" stroke-width="1.8"/></g><path d="M' + (x - 32) + ' 326q10 -18 26 -22" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>'; }).join('') +
        '<path d="M194 342q10 -9 20 0M102 340L70 328M304 340l32 -12" stroke="#b5261e" stroke-width="11" fill="none"/><path d="M204 378q-16 30 4 32q8 0 12 -4" stroke="#c9694d" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M164 444q42 -16 78 4q-34 22 -78 -4Z" fill="#b5261e"/><path d="M166 444q38 2 74 4" stroke="#6f120d" stroke-width="3"/>' +
        '<circle cx="98" cy="414" r="11" fill="#f0c431" stroke="#243a73" stroke-width="3"/><circle cx="314" cy="414" r="11" fill="#f0c431" stroke="#243a73" stroke-width="3"/>' +
        fit(22, 78, 356, 70, 'NADIA QUILL', "'Alfa Slab One',serif", '#243a73') + fit(22, 112, 356, 30, 'Adult Supervision', "'Alfa Slab One',serif", '#b5261e') +
        '<rect y="512" width="400" height="88" fill="#b5261e"/>' + t(200, 558, 38, d, "'Alfa Slab One',serif", '#f7e0d0', MID) + t(200, 586, 21, '7:30 pm, Quarter Inch Hall', BS, '#f7e0d0', MID + ' font-weight="700"');
    },
    /* lithographed menu cover, fish on a plate */
    lakefront: function (d) {
      var check = rep(13, function (j) { return rep(10, function (i) { return (i + j) % 2 ? '<rect x="' + i * 40 + '" y="' + (j * 40 + 100) + '" width="40" height="40" fill="#8fb7cf"/>' : ''; }); });
      var scales = rep(7, function (j) { return rep(13, function (i) { return '<path d="M' + (112 + i * 15 + (j % 2 ? 7 : 0)) + ' ' + (292 + j * 13) + 'q9 6 0 13" fill="none" stroke="#56707c" stroke-width="1.5"/>'; }); });
      return '<rect width="400" height="600" fill="#f3f8fa"/>' + check + '<ellipse cx="204" cy="346" rx="186" ry="178" fill="#2b4a5a" opacity=".25"/><ellipse cx="200" cy="336" rx="184" ry="176" fill="#fff" stroke="#24566e" stroke-width="3"/><ellipse cx="200" cy="336" rx="168" ry="160" fill="none" stroke="#24566e" stroke-width="7"/><ellipse cx="200" cy="336" rx="132" ry="126" fill="#f3f8fa" stroke="#c9dbe4" stroke-width="3"/>' +
        '<path d="M30 340C80 258 220 252 300 322L366 276C358 316 358 364 370 404L300 354C224 420 82 420 30 340Z" fill="#c8a24d"/><path d="M30 340C80 258 220 252 300 322C220 306 110 310 30 340Z" fill="#7d6a35"/><svg x="96" y="262" width="210" height="152" viewBox="96 262 210 152">' + scales + '</svg><path d="M30 340C80 258 220 252 300 322L366 276C358 316 358 364 370 404L300 354C224 420 82 420 30 340Z" fill="none" stroke="#24363d" stroke-width="4"/>' +
        '<path d="M106 290q20 46 0 98" stroke="#24363d" stroke-width="3.5" fill="none"/><circle cx="70" cy="326" r="11" fill="#fff" stroke="#24363d" stroke-width="3"/><circle cx="70" cy="326" r="4.6" fill="#24363d"/><path d="M32 344q20 8 34 2" stroke="#24363d" stroke-width="3" fill="none"/><path d="M140 276q42 -42 92 -10M170 396q20 24 50 8M122 340q30 -12 46 12q-30 14 -46 -12" fill="#e3c67f" stroke="#24363d" stroke-width="3"/>' + rep(6, function (i) { return '<path d="M318 ' + (322 + i * 6) + 'l42 ' + (-28 + i * 13) + '" stroke="#24363d" stroke-width="1.6"/>'; }) +
        // lemon, dill
        '<g transform="translate(284 438)"><circle r="31" fill="#f1c634" stroke="#24363d" stroke-width="3"/><circle r="25" fill="#fdf0a6"/>' + rep(8, function (i) { return '<path d="M0 0L' + f1(cos(i * T / 8) * 23) + ' ' + f1(sin(i * T / 8) * 23) + '" stroke="#f1c634" stroke-width="3"/>'; }) + '</g><g stroke="#3d7a3b" fill="none" stroke-width="3"><path d="M96 452q40 -20 86 -14"/>' + rep(9, function (i) { return '<path d="M' + (104 + i * 9) + ' ' + (449 - i) + 'l' + (i % 2 ? 8 : 5) + ' ' + (i % 2 ? -20 : 18) + 'm-3 ' + (i % 2 ? 9 : -8) + 'l8 ' + (i % 2 ? -5 : 5) + '" stroke-width="2"/>'; }) + '</g>' +
        '<rect width="400" height="150" fill="#24566e"/><path d="M0 150' + rep(10, function () { return 'q20 18 40 0'; }) + 'V120H0Z" fill="#24566e"/>' + fit(34, 78, 332, 62, 'Lakefront', "'Yeseva One',serif", '#f1c634') + t(200, 130, 46, 'Supper', "'Yeseva One',serif", '#f3f8fa', MID) +
        '<rect x="40" y="522" width="320" height="64" fill="#24566e"/>' + t(200, 552, 28, d, "'Yeseva One',serif", '#f1c634', MID) + t(200, 577, 18, 'Four courses, sit down 5:30', "'Yeseva One',serif", '#f3f8fa', MID);
    },
    /* deco cabaret bill, steamer from above */
    dumpling: function (d) {
      function dumpling(x, y, r, hat) {
        return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><ellipse cx="3" cy="8" rx="38" ry="30" fill="#4a1714" opacity=".35"/><path d="M-38 6C-36 -24 -14 -34 0 -34S36 -24 38 6C38 30 -38 30 -38 6Z" fill="#f8eedd" stroke="#4a1714" stroke-width="3"/>' + rep(9, function (i) { var a = -1 + i * .25; return '<path d="M' + f1(sin(a) * 7) + ' -25Q' + f1(sin(a) * 22) + ' -22 ' + f1(sin(a) * 34) + ' ' + f1(-6 + Math.abs(a) * 8) + '" stroke="#c9ae8b" stroke-width="2.4" fill="none"/>'; }) + '<circle cx="-11" cy="4" r="3.6" fill="#4a1714"/><circle cx="11" cy="4" r="3.6" fill="#4a1714"/><path d="M-7 12q7 7 14 0" stroke="#4a1714" stroke-width="2.6" fill="none"/>' +
          (hat === 1 ? '<path d="M-22 -30h44v6h-44zM-14 -62h28v34h-28z" fill="#4a1714"/><path d="M-14 -38h28v6h-28z" fill="#e24a32"/>' : hat === 2 ? '<path d="M0 22l-18 -9v18zM0 22l18 -9v18z" fill="#e24a32" stroke="#4a1714" stroke-width="2"/><circle cy="22" r="4" fill="#4a1714"/>' : '<path d="M10 -30q18 -44 34 -38q-4 26 -26 42z" fill="#2c9c94" stroke="#4a1714" stroke-width="2"/>') + '</g>';
      }
      return '<rect width="400" height="600" fill="#6d1620"/>' + rep(15, function (i) { var x = i * 28.6; return '<path d="M' + f1(x) + ' 0H' + f1(x + 14) + 'L' + f1(200 + (x + 14 - 200) * 1.2) + ' 600H' + f1(200 + (x - 200) * 1.2) + 'Z" fill="#861d28"/>'; }) +
        '<path d="M0 0H400V30Q300 66 200 30T0 30Z" fill="#e0a43b"/>' + rep(34, function (i) { return '<path d="M' + (i * 12 + 2) + ' ' + f1(34 + 13 * Math.abs(sin(i * .37))) + 'v16" stroke="#e0a43b" stroke-width="4"/>'; }) +
        '<circle cx="206" cy="354" r="176" fill="#3b0b10" opacity=".5"/><circle cx="200" cy="344" r="174" fill="#a8702f" stroke="#4a1714" stroke-width="4"/>' + rep(48, function (i) { var a = i / 48 * T; return '<path d="M' + f1(200 + cos(a) * 152) + ' ' + f1(344 + sin(a) * 152) + 'L' + f1(200 + cos(a) * 172) + ' ' + f1(344 + sin(a) * 172) + '" stroke="#7a4c1b" stroke-width="3"/>'; }) + '<circle cx="200" cy="344" r="152" fill="#d7a860" stroke="#4a1714" stroke-width="4"/>' + rep(13, function (i) { var y = 208 + i * 23, w = Math.sqrt(Math.max(0, 148 * 148 - (y - 344) * (y - 344))); return '<path d="M' + f1(200 - w) + ' ' + y + 'H' + f1(200 + w) + '" stroke="#b27f38" stroke-width="5"/>'; }) +
        dumpling(200, 258, 0, 1) + dumpling(112, 320, -14, 2) + dumpling(288, 318, 12, 3) + dumpling(156, 426, -6, 3) + dumpling(250, 424, 8, 2) +
        '<g fill="none" stroke="#f8eedd" stroke-width="5" opacity=".8" stroke-linecap="round"><path d="M60 250q-24 -30 0 -56t0 -54M340 250q24 -30 0 -56t0 -54"/></g>' +
        fit(26, 122, 348, 56, 'DUMPLING', "'Monoton',serif", '#f8eedd') + fit(56, 164, 288, 38, 'CABARET', "'Monoton',serif", '#e0a43b') +
        '<path d="M200 520L390 538V596H10V538Z" fill="#e0a43b"/>' + t(200, 566, 34, d, BS, '#4a1714', MID + ' font-weight="900"') + t(200, 588, 19, 'Twelve dumplings, three acts, 5:30 pm', BS, '#4a1714', MID + ' font-weight="700"');
    },
    /* workshop drawing, exploded jack plug */
    solder: function (d) {
      var w = '#eef6fb', ST = "'Big Shoulders Stencil',sans-serif";
      return '<rect width="400" height="600" fill="#2d6a8e"/>' + rep(20, function (i) { return '<path d="M' + i * 20 + ' 0V600" stroke="#4480a3" stroke-width="' + (i % 5 ? .6 : 1.4) + '"/>'; }) + rep(30, function (i) { return '<path d="M0 ' + i * 20 + 'H400" stroke="#4480a3" stroke-width="' + (i % 5 ? .6 : 1.4) + '"/>'; }) +
        '<g transform="translate(262 0)" fill="#2d6a8e" stroke="' + w + '" stroke-width="2.6" stroke-linejoin="round">' +
        // tip, ring of insulator, sleeve, shell, strain relief, cable
        '<path d="M0 58C10 66 14 76 14 84L9 94H-9L-14 84C-14 76 -10 66 0 58Z"/><path d="M-12 104h24v9h-24z" fill="' + w + '"/><path d="M-13 123h26v76h-26z"/><path d="M-13 136h26M-5 123v76" stroke-width="1"/><path d="M-30 210h60v12h-60zM-24 222h48v20h-48z"/>' + rep(5, function (i) { return '<path d="M-24 ' + (225 + i * 4) + 'h48" stroke-width="1"/>'; }) + '<path d="M-9 252h18v34l-5 10h-8l-5 -10zM9 262h16v12h-16"/><path d="M-30 310h60l4 92q-34 12 -68 0z"/>' + rep(9, function (i) { return '<path d="M' + (-26 + i * 6.5) + ' 314l' + f1(-1 + i * .3) + ' 88" stroke-width="1"/>'; }) + '<path d="M-20 416h40l-8 62h-24z"/>' + rep(6, function (i) { return '<path d="M' + (-18 + i * 1.2) + ' ' + (424 + i * 9) + 'h' + (36 - i * 2.4) + '" stroke-width="1.4"/>'; }) + '<path d="M-9 490C-9 540 -40 560 -110 556S-220 566 -270 600M9 490C9 560 -30 580 -108 576S-200 586 -240 604" fill="none"/><path d="M0 40V600" stroke-dasharray="10 5 2 5" stroke-width="1" fill="none"/></g>' +
        // iron
        '<g transform="translate(214 352) rotate(-146)" fill="#e39a35" stroke="#16384c" stroke-width="3"><path d="M16 -5h60v10h-60L0 0z" fill="#d5dde1"/><path d="M76 -9h18v18h-18z" fill="#9aa8ae"/><path d="M94 -13q50 -8 96 0q8 13 0 26q-46 8 -96 0z"/><path d="M110 -10v20M122 -11v22M134 -12v24" stroke-width="2"/></g><g stroke="' + w + '" stroke-width="2" fill="none" opacity=".9"><path d="M222 330q-10 -20 4 -34t-2 -34"/><path d="M236 334q-8 -16 4 -28"/></g>' +
        [[84, 'tip'], [108, 'insulator'], [160, 'sleeve'], [232, 'collar'], [272, 'solder lug'], [360, 'shell'], [448, 'strain relief']].map(function (a) { return '<path d="M300 ' + a[0] + 'h16" stroke="' + w + '" stroke-width="1.4"/>' + t(320, a[0] + 5, 16, a[1], ST, w, 'font-weight="600"'); }).join('') +
        t(24, 74, 62, 'SOLDER', ST, w, 'font-weight="900" textLength="190" lengthAdjust="spacingAndGlyphs"') + t(24, 118, 40, 'YOUR OWN', ST, w, 'font-weight="900" textLength="190" lengthAdjust="spacingAndGlyphs"') + t(24, 172, 58, 'CABLE', ST, '#f0b04a', 'font-weight="900" textLength="150" lengthAdjust="spacingAndGlyphs"') +
        '<rect x="16" y="432" width="186" height="104" fill="#2d6a8e" stroke="' + w + '" stroke-width="2"/><path d="M16 466H202M16 500H202" stroke="' + w + '" stroke-width="1.4"/>' + t(26, 457, 21, d, ST, '#f0b04a', 'font-weight="800"') + t(26, 491, 20, 'Bench class, 6:30 pm', ST, w, 'font-weight="600"') + t(26, 525, 20, 'Quarter Inch Hall', ST, w, 'font-weight="600"');
    },
    /* Swiss grid, knobs and faders */
    desk: function (d) {
      var r = rng(33);
      var knobs = rep(4, function (j) { return rep(5, function (i) { var x = 52 + i * 74, y = 226 + j * 62, a = -2.3 + r() * 4.6, c = (i + j) % 4 === 0 ? '#e23b28' : '#15181c'; return '<circle cx="' + x + '" cy="' + y + '" r="24" fill="' + c + '"/><circle cx="' + x + '" cy="' + y + '" r="17" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/><path d="M' + x + ' ' + y + 'L' + f1(x + sin(a) * 21) + ' ' + f1(y - cos(a) * 21) + '" stroke="#fff" stroke-width="5"/>' + rep(11, function (k) { var b = -2.35 + k * .47; return '<path d="M' + f1(x + sin(b) * 27) + ' ' + f1(y - cos(b) * 27) + 'L' + f1(x + sin(b) * 31) + ' ' + f1(y - cos(b) * 31) + '" stroke="#15181c" stroke-width="1.4"/>'; }); }); });
      var faders = rep(10, function (i) { var x = 34 + i * 37, h = [30, 62, 18, 84, 50, 8, 70, 38, 92, 56][i]; return '<rect x="' + (x - 2.5) + '" y="452" width="5" height="120" fill="#15181c"/>' + rep(7, function (k) { return '<path d="M' + (x + 8) + ' ' + (458 + k * 18) + 'h7" stroke="#15181c" stroke-width="1.4"/>'; }) + '<rect x="' + (x - 11) + '" y="' + (546 - h) + '" width="22" height="34" fill="' + (i === 8 ? '#e23b28' : '#fff') + '" stroke="#15181c" stroke-width="2.4"/><path d="M' + (x - 11) + ' ' + (563 - h) + 'h22" stroke="#15181c" stroke-width="2.4"/>'; });
      return '<rect width="400" height="600" fill="#eceff0"/><rect width="400" height="188" fill="#e23b28"/>' + t(22, 66, 50, 'First night', BODY, '#fff', 'font-weight="800" letter-spacing="-2"') + t(22, 116, 50, 'on the desk', BODY, '#fff', 'font-weight="800" letter-spacing="-2"') + t(22, 152, 18, d + ', 6:30 pm', BODY, '#fff', 'font-weight="700"') + t(22, 174, 18, 'Lighting class, Quarter Inch Hall', BODY, '#fff', 'font-weight="700"') + knobs + '<path d="M0 438H400" stroke="#15181c" stroke-width="3"/>' + faders;
    }
  };

  window.Posters = {
    svg: function (act, dateText) {
      return '<svg viewBox="0 0 400 600" role="img" aria-label="Poster for ' + act.title + '">' + P[act.id](dateText) + '<rect width="400" height="600" filter="url(#grain)" opacity=".16" style="mix-blend-mode:multiply"/></svg>';
    }
  };
})();
