/* The hall itself: a Three.js room seen from the back. setShow(p) takes 0 to 1 and puts every lamp, the curtain,
   the band, the crowd and the camera where that moment of the night needs them. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function mergeGeos(list) {
  const g = list.map((x) => x.index ? x.toNonIndexed() : x), out = new THREE.BufferGeometry();
  ['position', 'normal', 'uv'].forEach((name) => {
    const size = name === 'uv' ? 2 : 3, a = new Float32Array(g.reduce((n, x) => n + x.attributes.position.count * size, 0));
    let o = 0; g.forEach((x) => { a.set(x.attributes[name].array, o); o += x.attributes[name].array.length; });
    out.setAttribute(name, new THREE.BufferAttribute(a, size));
  });
  return out;
}
// Bakes every plain mesh under root into one mesh per material. Anything in keep, and what hangs under it, stays separate.
function bake(root, keep) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = [];
  (function walk(o) {
    o.children.forEach((c) => {
      if (keep.has(c)) return;
      if (c.isMesh && !c.isInstancedMesh && !c.material.transparent && !c.children.length) {
        if (!by.has(c.material)) by.set(c.material, []);
        by.get(c.material).push(c);
      }
      walk(c);
    });
  })(root);
  by.forEach((ms, mat) => {
    if (ms.length < 2) return;
    const m = new THREE.Mesh(mergeGeos(ms.map((c) => c.geometry.clone().applyMatrix4(inv.clone().multiply(c.matrixWorld)))), mat);
    ms.forEach((c) => gone.push(c)); m.frustumCulled = false; root.add(m); keep.add(m);
  });
  gone.forEach((c) => c.parent.remove(c));
}

export function createRoom(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x2a1626, 0.004);
  const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 60);
  const R = rng(1871);
  const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8 }, o));
  const lam = (color, o) => new THREE.MeshLambertMaterial(Object.assign({ color }, o));
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (a, b, h, n = 20, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);

  /* ---------- shell ---------- */
  const wallTex = tex(1024, 512, (g, w, h) => {
    g.fillStyle = '#dd8f7c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() > .5 ? '255,220,200' : '110,40,40'},${R() * .05})`; g.fillRect(R() * w, R() * h, 2 + R() * 26, 1 + R() * 5); }
    // stencilled frieze, plaster panels, tiled wainscot
    g.fillStyle = '#0f5b4b'; g.fillRect(0, 0, w, 34); g.fillStyle = '#e7b549';
    for (let x = 0; x < w; x += 32) { g.beginPath(); g.arc(x + 16, 17, 10, 0, 7); g.fill(); g.fillStyle = '#0f5b4b'; g.beginPath(); g.arc(x + 16, 17, 4, 0, 7); g.fill(); g.fillStyle = '#e7b549'; }
    for (let x = 0; x < w; x += 256) {
      g.strokeStyle = '#f3c6b4'; g.lineWidth = 9; g.strokeRect(x + 28, 70, 200, 250);
      g.strokeStyle = '#b5604f'; g.lineWidth = 3; g.strokeRect(x + 34, 76, 190, 240);
      g.strokeStyle = '#f3c6b4'; g.lineWidth = 4; g.strokeRect(x + 46, 88, 164, 214);
    }
    g.fillStyle = '#e8c9a0'; g.fillRect(0, 346, w, 12);
    for (let y = 0; y < 6; y++) for (let x = 0; x < 32; x++) { g.fillStyle = ['#0f5b4b', '#11675a', '#0c5244', '#146b58'][Math.floor(R() * 4)]; g.fillRect(x * 32 + 1, 360 + y * 26, 30, 24); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x * 32 + 3, 362 + y * 26, 26, 3); }
  });
  wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(2, 1);
  const wallMat = lam(0xffffff, { map: wallTex });
  [-1, 1].forEach((s) => { const m = add(new THREE.PlaneGeometry(22, 8), wallMat, s * 8.2, 4, 7); m.rotation.y = -s * Math.PI / 2; });
  const floorTex = tex(512, 512, (g, w, h) => {
    for (let x = 0; x < 16; x++) { let y = -R() * 200; while (y < h) { const l = 120 + R() * 160, k = R() * 30; g.fillStyle = `rgb(${120 + k},${74 + k * .7},${50 + k * .5})`; g.fillRect(x * 32, y, 31, l - 2); g.fillStyle = 'rgba(40,14,10,.25)'; for (let j = 0; j < 5; j++) g.fillRect(x * 32 + R() * 30, y, 1, l); y += l; } }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(4, 5);
  const floor = add(new THREE.PlaneGeometry(16.4, 22), std(0xffffff, { map: floorTex, roughness: 0.45 }), 0, 0, 7); floor.rotation.x = -Math.PI / 2;
  const ceilTex = tex(512, 512, (g, w) => {
    g.fillStyle = '#c9b9a6'; g.fillRect(0, 0, w, w);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = i * 64, y = j * 64; g.fillStyle = '#b3a18d'; g.fillRect(x + 3, y + 3, 58, 58); g.fillStyle = '#d9cab7'; g.fillRect(x + 9, y + 9, 46, 46); g.strokeStyle = '#a8967f'; g.lineWidth = 2; g.beginPath(); g.arc(x + 32, y + 32, 17, 0, 7); g.stroke(); g.beginPath(); g.arc(x + 32, y + 32, 8, 0, 7); g.stroke(); for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(x + 32, y + 32); g.lineTo(x + 32 + Math.cos(k * .785) * 17, y + 32 + Math.sin(k * .785) * 17); g.stroke(); } }
  });
  ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping; ceilTex.repeat.set(2, 2.6);
  const ceil = add(new THREE.PlaneGeometry(16.4, 22), lam(0xffffff, { map: ceilTex }), 0, 8, 7); ceil.rotation.x = Math.PI / 2;

  // proscenium: wall with an arched hole, plaster mouldings and bulbs
  const wallShape = new THREE.Shape(); wallShape.moveTo(-8.2, 0); wallShape.lineTo(8.2, 0); wallShape.lineTo(8.2, 8); wallShape.lineTo(-8.2, 8); wallShape.closePath();
  function archPath(P, w, base, spring, top) { P.moveTo(-w, base); P.lineTo(w, base); P.lineTo(w, spring); P.bezierCurveTo(w, top - .2, w * .55, top, 0, top); P.bezierCurveTo(-w * .55, top, -w, top - .2, -w, spring); P.closePath(); return P; }
  wallShape.holes.push(archPath(new THREE.Path(), 5, 1, 4.3, 6));
  const prosTex = tex(512, 256, (g, w, h) => { g.fillStyle = '#d98a76'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { g.strokeStyle = 'rgba(255,215,195,.5)'; g.lineWidth = 2; const X = x * 32 + (y % 2 ? 16 : 0), Y = y * 32; g.beginPath(); g.moveTo(X + 16, Y + 2); g.bezierCurveTo(X + 32, Y + 14, X + 20, Y + 24, X + 16, Y + 30); g.bezierCurveTo(X + 12, Y + 24, X, Y + 14, X + 16, Y + 2); g.stroke(); } });
  prosTex.wrapS = prosTex.wrapT = THREE.RepeatWrapping; prosTex.repeat.set(.14, .25);
  add(new THREE.ExtrudeGeometry(wallShape, { depth: 0.9, bevelEnabled: false, curveSegments: 24 }), lam(0xffffff, { map: prosTex }), 0, 0, -2.4);
  const gold = std(0xd9a13c, { roughness: 0.35, metalness: 0.45 });
  const plaster = std(0xf0dcc2, { roughness: 0.6 });
  [[5.28, 4.45, 6.3, .28, plaster, .18], [5.05, 4.32, 6.05, .12, gold, .34]].forEach(([w, sp, top, th, mat, d]) => {
    const s = archPath(new THREE.Shape(), w, 1, sp, top); s.holes.push(archPath(new THREE.Path(), w - th, 1.0, sp, top - th));
    add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 30 }), mat, 0, 0, -1.5);
  });
  // key block and side columns
  add(new THREE.TorusGeometry(0.5, 0.11, 10, 28), gold, 0, 6.34, -1.2); add(new THREE.SphereGeometry(0.36, 20, 16), plaster, 0, 6.34, -1.25);
  [-1, 1].forEach((s) => {
    add(cyl(.34, .38, 4.6, 18), plaster, s * 6.1, 3.1, -1.1); add(box(.95, .3, .95), gold, s * 6.1, 5.5, -1.1); add(box(1, .8, 1), plaster, s * 6.1, .5, -1.1);
    for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(.36, .05, 8, 24), gold, s * 6.1, 1.1 + i * 2.05, -1.1).rotation.x = Math.PI / 2;
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; add(cyl(.03, .03, 4.3, 6), gold, s * 6.1 + Math.cos(a) * .37, 3.1, -1.1 + Math.sin(a) * .37); }
  });
  const bulbs = [], bulbC = new THREE.Color(); let bulbI;
  (function () {
    const c = new THREE.CurvePath(), v = (x, y) => new THREE.Vector3(x, y, -1.02);
    c.add(new THREE.LineCurve3(v(-5.17, 1.2), v(-5.17, 4.4))); c.add(new THREE.CubicBezierCurve3(v(-5.17, 4.4), v(-5.17, 6), v(-2.85, 6.18), v(0, 6.18)));
    c.add(new THREE.CubicBezierCurve3(v(0, 6.18), v(2.85, 6.18), v(5.17, 6), v(5.17, 4.4))); c.add(new THREE.LineCurve3(v(5.17, 4.4), v(5.17, 1.2)));
    const pts = c.getSpacedPoints(54), g = new THREE.SphereGeometry(.07, 10, 8);
    pts.forEach((q) => { bulbs.push(q); });
    bulbI = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ toneMapped: false }), bulbs.length); bulbI.frustumCulled = false; scene.add(bulbI);
    bulbs.forEach((q, i) => bulbI.setMatrixAt(i, new THREE.Matrix4().makeTranslation(q.x, q.y, q.z)));
  })();

  /* ---------- stage ---------- */
  const plankTex = tex(512, 256, (g, w, h) => { for (let y = 0; y < 10; y++) { const k = R() * 14; g.fillStyle = `rgb(${58 + k},${40 + k},${36 + k})`; g.fillRect(0, y * 26, w, 25); } g.fillStyle = '#e6c03a'; g.fillRect(250, 120, 26, 5); g.fillRect(260, 110, 5, 26); g.fillStyle = '#d4483a'; g.fillRect(120, 150, 22, 4); g.fillRect(128, 142, 4, 22); });
  add(box(13, .12, 7.4), std(0xffffff, { map: plankTex, roughness: .35 }), 0, 1, -4.1);
  const apron = add(box(10.6, .12, 1.2), std(0xffffff, { map: plankTex, roughness: .35 }), 0, 1, -.9);
  const apronFront = tex(512, 64, (g, w, h) => { g.fillStyle = '#0f5b4b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.strokeStyle = '#e7b549'; g.lineWidth = 2; g.strokeRect(i * 32 + 4, 6, 24, 52); g.fillStyle = '#0b4639'; g.fillRect(i * 32 + 8, 10, 16, 44); } });
  add(box(10.6, 1, .1), lam(0xffffff, { map: apronFront }), 0, .48, -.3);
  for (let i = 0; i < 13; i++) { const m = add(new THREE.SphereGeometry(.13, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold, -4.8 + i * .8, 1.06, -.42); m.rotation.x = -.5; }
  // painted backdrop: the lake, the sun, the water cribs
  const dropTex = tex(1024, 512, (g, w, h) => {
    g.fillStyle = '#f0a36b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const a = Math.PI + i * Math.PI / 39; g.fillStyle = i % 2 ? '#f3b878' : '#e88c5e'; g.beginPath(); g.moveTo(w / 2, 330); g.arc(w / 2, 330, 900, a, a + Math.PI / 39); g.fill(); }
    g.fillStyle = '#fbe0a0'; g.beginPath(); g.arc(w / 2, 330, 150, 0, 7); g.fill();
    g.fillStyle = '#a8453f'; let x = 0; while (x < w) { const bw = 22 + R() * 40, bh = 30 + R() * 110; g.fillRect(x, 332 - bh, bw, bh); if (R() > .7) g.fillRect(x + bw / 2 - 2, 332 - bh - 34, 4, 34); x += bw; }
    g.fillStyle = '#2c6f7a'; g.fillRect(0, 330, w, 182);
    for (let i = 0; i < 260; i++) { g.fillStyle = R() > .6 ? '#f3c890' : R() > .5 ? '#1f5661' : '#3f8c92'; const y = 334 + R() * R() * 176; g.fillRect(R() * w, y, 20 + R() * 80, 2 + (y - 330) * .03); }
  });
  const drop = add(new THREE.PlaneGeometry(13, 6.4), lam(0xffffff, { map: dropTex }), 0, 4.1, -7.4);
  // wing legs
  const legMat = std(0x0c4a3d, { roughness: .95 });
  [-1, 1].forEach((s) => [-3.2, -5].forEach((z) => add(box(1.4, 6, .1), legMat, s * 5.9, 4, z)));

  /* ---------- curtain ---------- */
  const velvet = std(0x0f6b55, { roughness: .62, side: THREE.DoubleSide, emissive: 0x03221b });
  const CW = 5.3, CS = 90, CH = 6;
  function makeHalf(side) { const g = new THREE.PlaneGeometry(CW, 5.6, CS, CH); const m = new THREE.Mesh(g, velvet); m.position.set(0, 3.82, -1.95); m.userData = { side, u: Float32Array.from({ length: g.attributes.position.count }, (_, i) => g.attributes.position.getX(i) / CW + .5), y0: Float32Array.from({ length: g.attributes.position.count }, (_, i) => g.attributes.position.getY(i)) }; scene.add(m); return m; }
  const halves = [makeHalf(-1), makeHalf(1)];
  const trim = halves.map((h) => { const g = new THREE.PlaneGeometry(CW, .22, CS, 1); const m = new THREE.Mesh(g, std(0xe0a83e, { roughness: .5, side: THREE.DoubleSide, emissive: 0x2a1a04 })); m.userData = { side: h.userData.side, u: Float32Array.from({ length: g.attributes.position.count }, (_, i) => g.attributes.position.getX(i) / CW + .5), y0: Float32Array.from({ length: g.attributes.position.count }, (_, i) => g.attributes.position.getY(i)) }; m.position.set(0, 1.2, -1.91); scene.add(m); return m; });
  let lastCurtain = -1;
  function setCurtain(o, t) {
    const key = o * 1000 + Math.round(t * 8) * .0001;
    if (key === lastCurtain) return; lastCurtain = key;
    halves.concat(trim).forEach((m) => {
      const P = m.geometry.attributes.position, { side, u, y0 } = m.userData, isTrim = m.geometry.parameters.height < 1;
      for (let i = 0; i < P.count; i++) {
        const uu = u[i], k = isTrim ? 0 : clamp((y0[i] + 2.8) / 5.6);
        const inner = mix(0, 4.35, o * (1 - k * .06)); // the leading edge lags at the top
        const x = side < 0 ? mix(-CW, -inner, uu) : mix(inner, CW, uu);
        const amp = mix(.16, .34, o), n = 26;
        P.setXYZ(i, x, y0[i] + (isTrim ? 0 : 0), Math.sin(uu * n * 1.9 + k * .5) * amp + Math.sin(uu * 9 + t * 1.1) * .05 * (1 - k));
      }
      P.needsUpdate = true; m.geometry.computeVertexNormals();
    });
  }
  // swagged valance
  (function () {
    for (let i = 0; i < 5; i++) {
      const g = new THREE.PlaneGeometry(2.0, 1.3, 26, 10), P = g.attributes.position;
      for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), u = x, v = (0.65 - y) / 1.3; P.setXYZ(k, x, 0.3 - v * (1.12 - u * u * .72), .12 + Math.sin(v * 15) * .07 * (1 - u * u * .4) + (1 - u * u) * .16 * v); }
      g.computeVertexNormals();
      add(g, velvet, -3.94 + i * 1.97, 5.75, -1.75);
      const fr = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, k) => { const u = -1 + k / 5.5; return new THREE.Vector3(u, 0.3 - (1.12 - u * u * .72), .3 - u * u * .1); }));
      add(new THREE.TubeGeometry(fr, 24, .06, 6), gold, -3.94 + i * 1.97, 5.75, -1.75);
    }
  })();

  /* ---------- truss, par cans and beams ---------- */
  const black = std(0x1b1a1f, { roughness: .5, metalness: .3 }), steel = std(0xaab0b4, { roughness: .35, metalness: .7 });
  function truss(y, z, w) {
    [[0, 0], [.3, 0], [.15, .26]].forEach(([dz, dy]) => { const m = add(cyl(.035, .035, w, 8), steel, 0, y + dy, z + dz); m.rotation.z = Math.PI / 2; });
    for (let i = 0; i < w * 3; i++) { const m = add(cyl(.015, .015, .38, 5), steel, -w / 2 + i / 3 + .16, y + .13, z + .08 + (i % 2) * .14); m.rotation.z = i % 2 ? .6 : -.6; m.rotation.x = .5; }
  }
  truss(6.1, 1.2, 12); truss(5.5, -5.6, 9.6);
  const noise = new THREE.DataTexture(Uint8Array.from({ length: 64 * 64 * 4 }, () => R() * 255), 64, 64);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.magFilter = noise.minFilter = THREE.LinearFilter; noise.needsUpdate = true;
  const beamMat = (color) => new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) }, a: { value: 0 }, t: { value: 0 }, seed: { value: R() * 10 }, n2: { value: noise } },
    vertexShader: 'varying float l;varying vec3 n;varying vec3 v;varying vec3 w;void main(){l=1.-uv.y;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform vec3 c;uniform float a,t,seed;uniform sampler2D n2;varying float l;varying vec3 n,v,w;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.2);vec2 q=w.xy+w.z*.37;float s=.45+1.3*texture2D(n2,q*.055+vec2(t*.02+seed,-t*.01)).r*texture2D(n2,q*.14-vec2(t*.012,seed)).r;float f=pow(1.-l,1.5)*(.35+.65*smoothstep(0.,.05,l));gl_FragColor=vec4(c,a*e*s*f*1.7);}',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide // one wall of the cone, half the pixels
  });
  const fixtures = [];
  function parCan(x, y, z, color, len, rad) {
    const root = new THREE.Group(); root.position.set(x, y, z); scene.add(root);
    add(box(.07, .22, .07), black, 0, .02, 0, root); const yoke = add(new THREE.TorusGeometry(.24, .025, 6, 16, Math.PI), black, 0, -.3, 0, root); yoke.rotation.z = 0;
    const head = new THREE.Group(); head.position.y = -.32; root.add(head);
    const pivot = new THREE.Group(); head.add(pivot); pivot.rotation.x = 0; // -y is forward
    add(cyl(.12, .2, .46, 18), std(0x2a2a30, { metalness: .6, roughness: .35 }), 0, .02, 0, pivot); add(cyl(.215, .215, .05, 20), black, 0, -.21, 0, pivot);
    const lens = add(new THREE.CircleGeometry(.185, 20), new THREE.MeshBasicMaterial({ color }), 0, -.245, 0, pivot); lens.rotation.x = Math.PI / 2; lens.material.side = THREE.DoubleSide;
    [0, 1, 2, 3].forEach((k) => { const d = new THREE.Group(); d.position.y = -.24; d.rotation.y = k * Math.PI / 2; pivot.add(d); const f = add(box(.3, .2, .012), black, 0, -.1, .22, d); f.rotation.x = -.35; });
    const g = cyl(.16, rad, len, 40, true); g.translate(0, -len / 2, 0);
    const m = beamMat(color), beam = new THREE.Mesh(g, m); beam.position.y = -.24; beam.renderOrder = 5; pivot.add(beam);
    const f = { root, pivot, lens, mat: m, color: new THREE.Color(color), level: 0, x, z }; fixtures.push(f); return f;
  }
  const GEL = [0xffb35c, 0xff7d66, 0xffd98a, 0x8fc6e8, 0xffa9b8, 0xf7c46a, 0x9fd6b8, 0xff8f5a];
  const front = [], back = [];
  for (let i = 0; i < 8; i++) front.push(parCan(-5.2 + i * 1.486, 6.05, 1.3, GEL[i], 8, 1.15));
  for (let i = 0; i < 6; i++) back.push(parCan(-4.2 + i * 1.68, 5.45, -5.5, GEL[(i * 3 + 1) % 8], 13, 1.5));
  const spots = [0].map((i) => { const l = new THREE.SpotLight(0xffd0a0, 0, 24, .6, .7, 1); l.position.set(0, 6.4, 3); l.target.position.set(0, 1.4, -4); scene.add(l, l.target); return l; });
  const backLight = new THREE.SpotLight(0xffa070, 0, 30, .9, .8, 1); backLight.position.set(0, 5.6, -6.2); backLight.target.position.set(0, 1, 6); scene.add(backLight, backLight.target);
  const wash = new THREE.PointLight(0xff9a66, 0, 16, 1); wash.position.set(0, 4.5, -4.6); scene.add(wash);
  const foot = new THREE.PointLight(0xffc27a, 0, 9, 1.2); foot.position.set(0, 1.5, 0.2); scene.add(foot);
  const follow = new THREE.SpotLight(0xfff0d8, 0, 30, .13, .35, .6); follow.position.set(0, 7, 12); scene.add(follow, follow.target);
  const hemi = new THREE.HemisphereLight(0xfff0dc, 0x8a5a44, 2.2); scene.add(hemi);

  // globe pendants
  const globes = [];
  [[-4.6, 3], [4.6, 3], [-4.6, 7.4], [4.6, 7.4], [-2, 5.2], [2, 5.2]].forEach(([x, z]) => { add(cyl(.012, .012, 1.4, 5), black, x, 7.3, z); add(cyl(.1, .16, .16, 14), gold, x, 6.66, z); const m = add(new THREE.SphereGeometry(.34, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffe9bf, toneMapped: false }), x, 6.32, z); globes.push(m); });
  // sconces and framed bills down the side walls
  [-1, 1].forEach((s) => [1.2, 4.4, 7.6].forEach((z, i) => {
    add(box(.1, 1.5, 1.05), gold, s * 8.12, 4, z); const c = ['#e23b28', '#2f62ad', '#e7b549', '#12474f', '#f2b5a0', '#b32e56'][i + (s > 0 ? 3 : 0)];
    const t = tex(128, 192, (g) => { g.fillStyle = c; g.fillRect(0, 0, 128, 192); g.fillStyle = '#fff'; g.fillRect(14, 18, 100, 22); g.fillRect(14, 48, 70, 12); g.globalAlpha = .8; g.beginPath(); g.arc(64, 112, 40, 0, 7); g.fill(); g.fillStyle = '#241127'; g.beginPath(); g.arc(64, 112, 22, 0, 7); g.fill(); g.fillRect(14, 168, 100, 8); });
    add(box(.06, 1.36, .92), lam(0xffffff, { map: t }), s * 8.08, 4, z);
    const lamp = add(new THREE.SphereGeometry(.15, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false }), s * 7.95, 4.3, z + 1.55); globes.push(lamp); add(cyl(.1, .03, .24, 10), gold, s * 7.98, 4.08, z + 1.55);
  }));
  // bar on the left
  const barTop = std(0x6b2f22, { roughness: .3 });
  add(box(.9, 1.15, 8), lam(0xffffff, { map: apronFront }), -7.6, .58, 5.4); add(box(1.2, .1, 8.2), barTop, -7.5, 1.2, 5.4);
  const bottleG = cyl(.06, .07, .34, 8), neckG = cyl(.025, .03, .16, 8);
  const glass = [0x7c3a12, 0x1d5b3a, 0xc9d6d0, 0xc2541d, 0x43301a].map((c) => std(c, { roughness: .15, emissive: c, emissiveIntensity: .18 }));
  for (let j = 0; j < 2; j++) { add(box(.4, .05, 6.6), barTop, -8, 1.95 + j * .62, 5.4); for (let i = 0; i < 26; i++) { const m = glass[Math.floor(R() * 5)]; const z = 2.3 + i * .245; add(bottleG, m, -7.98, 2.15 + j * .62, z); add(neckG, m, -7.98, 2.39 + j * .62, z); } }
  
  // exit sign
  const ex = tex(128, 64, (g) => { g.fillStyle = '#b3201a'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#fff6ea'; g.font = '800 46px "Big Shoulders",sans-serif'; g.textAlign = 'center'; g.fillText('EXIT', 64, 48); });
  const exm = add(new THREE.PlaneGeometry(.8, .4), new THREE.MeshBasicMaterial({ map: ex }), 7.1, 3.2, -1.46);
  add(box(1.5, 2.7, .12), std(0x0c4a3d), 7.25, 1.35, -1.5); add(box(.5, .06, .1), steel, 7.1, 1.2, -1.4);

  /* ---------- backline ---------- */
  const st = new THREE.Group(); st.position.set(0, 1.06, 0); scene.add(st);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const grille = tex(128, 128, (g) => { g.fillStyle = '#4a3a2c'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) if ((i + j) % 2) { g.fillStyle = '#6a563f'; g.fillRect(i * 2, j * 2, 2, 2); } });
  function amp(x, z, ry, s) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); st.add(g); add(box(1, .95, .45), black, 0, .5, 0, g); add(box(.86, .6, .02), lam(0xffffff, { map: grille }), 0, .42, .235, g); add(box(.86, .16, .02), std(0xd9c8a0), 0, .84, .235, g); for (let i = 0; i < 6; i++) { const k = add(cyl(.028, .028, .05, 10), black, -.33 + i * .12, .84, .26, g); k.rotation.x = Math.PI / 2; } add(new THREE.SphereGeometry(.025, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4a30 }), .37, .84, .25, g); }
  amp(-3.3, -5, .25, 1.1); amp(3.2, -5, -.25, 1.25);
  function cable(pts, color) { add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), 70, .022, 6), std(color, { roughness: .5 }), 0, 0, 0, st); }
  cable([[-3.3, .3, -4.7], [-3, .03, -4.2], [-3.6, .03, -3.2], [-2.6, .03, -2.4], [-1.6, .03, -2.9], [-1.5, .4, -3], [-1.5, .95, -3]], 0xe23b28);
  cable([[3.2, .3, -4.7], [3.6, .03, -4], [2.7, .03, -3.3], [3.2, .03, -2.3], [2.1, .03, -2.5], [2, .6, -3.2], [2.05, .95, -3.2]], 0xf0b04a);
  cable([[.02, 1.2, -1.95], [.1, .03, -1.9], [.9, .03, -1.4], [1.6, .03, -1.9], [3, .03, -1.2], [4.6, .03, -1.6], [5.6, .03, -3]], 0x2f8ab0);
  cable([[-1.5, .03, -1.7], [-2.4, .03, -1.2], [-3.2, .03, -1.7], [-4.4, .03, -1.3], [-5.5, .03, -2.4]], 0x2c8f6a);
  function micStand(x, z, h) { add(cyl(.016, .016, h, 8), steel, x, h / 2, z, st); add(cyl(.17, .2, .05, 20), black, x, .03, z, st); const m = add(cyl(.026, .02, .18, 10), black, x, h + .04, z - .05, st); m.rotation.x = 1.2; add(new THREE.SphereGeometry(.052, 14, 10), steel, x, h + .07, z - .15, st); }
  micStand(0, -1.95, 1.42); micStand(-2.1, -2.3, 1.36);
  [-2.6, 0, 2.6].forEach((x) => { const g = new THREE.Group(); g.position.set(x, 0, -.95); st.add(g); const m = add(box(.75, .36, .4), black, 0, .18, 0, g); m.rotation.x = .5; });
  // drums on a riser
  const kit = new THREE.Group(); kit.position.set(0, 0, -5.2); st.add(kit);
  add(box(2.6, .3, 1.9), std(0x7a2d24), 0, .15, 0, kit); add(box(2.62, .03, 1.92), gold, 0, .29, 0, kit);
  const shell = std(0xd8452f, { roughness: .25, metalness: .2 }), skin = std(0xf7efe2);
  const bd = add(cyl(.36, .36, .4, 28), shell, 0, .68, .45, kit); bd.rotation.x = Math.PI / 2;
  const bdTex = tex(128, 128, (g) => { g.fillStyle = '#f7efe2'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#0f5b4b'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke(); g.fillStyle = '#0f5b4b'; g.font = '900 60px "Big Shoulders",sans-serif'; g.textAlign = 'center'; g.fillText('¼', 64, 86); });
  add(new THREE.CircleGeometry(.34, 28), lam(0xffffff, { map: bdTex }), 0, .68, .66, kit);
  [[-.3, 1.12, .38, .2], [.3, 1.12, .38, .22]].forEach(([x, y, z, r]) => { const m = add(cyl(r, r, .22, 22), shell, x, y, z, kit); m.rotation.x = .3; const k = add(cyl(r * .97, r * .97, .23, 22), skin, x, y, z, kit); k.rotation.x = .3; });
  add(cyl(.26, .26, .36, 22), shell, .75, .72, 0, kit); add(cyl(.22, .22, .13, 22), steel, -.6, .95, .1, kit);
  const cymbals = [[-.95, 1.55, .25, .3], [.95, 1.6, .3, .34], [-.85, 1.15, -.1, .22]].map(([x, y, z, r]) => { add(cyl(.012, .012, y - .3, 6), steel, x, (y + .3) / 2, z, kit); const m = add(cyl(r * .1, r, .05, 26), std(0xe2b23c, { metalness: .75, roughness: .25 }), x, y, z, kit); m.rotation.x = .25; return m; });

  // players, built from jointed limbs
  function limb(a, b, r1, r2, mat, g) { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, d.length(), 12), mat); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(m); const j = new THREE.Mesh(new THREE.SphereGeometry(r2, 10, 8), mat); j.position.copy(b); g.add(j); return m; }
  function player(x, z, o) {
    const g = new THREE.Group(); g.position.set(x, o.y || 0, z); st.add(g);
    const skinM = std(o.skin, { roughness: .7 }), top = std(o.top), leg = std(o.leg), hair = std(o.hair);
    const hip = o.seat ? .55 : .92, sh = hip + .52;
    [-1, 1].forEach((s) => { const k = V(s * (o.seat ? .28 : .13), o.seat ? .5 : .48, o.seat ? .34 : .05), f = V(s * (o.seat ? .3 : .17), .05, o.seat ? .32 : 0); limb(V(s * .1, hip, 0), k, .1, .075, leg, g); limb(k, f, .075, .05, leg, g); const shoe = add(box(.1, .08, .24), black, f.x, .04, f.z + .06, g); });
    const torso = add(new THREE.CapsuleGeometry(.17, .34, 6, 14), top, 0, hip + .27, 0, g); torso.scale.set(1.12, 1, .75);
    limb(V(-.17, sh, 0), V(.17, sh, 0), .085, .085, top, g); limb(V(0, sh, 0), V(0, sh + .12, 0), .05, .05, skinM, g);
    const head = new THREE.Group(); head.position.set(0, sh + .25, .02); g.add(head);
    const h = add(new THREE.SphereGeometry(.125, 20, 16), skinM, 0, 0, 0, head); h.scale.set(.9, 1.15, 1);
    const hr = add(new THREE.SphereGeometry(.138, 20, 14, 0, 6.3, 0, 1.75), hair, 0, .02, -.02, head); hr.rotation.x = -.45; hr.scale.set(.96, 1.15, 1.02);
    [-1, 1].forEach((s) => { add(new THREE.SphereGeometry(.017, 8, 8), black, s * .045, .015, .118, head); const brow = add(box(.05, .012, .012), hair, s * .045, .05, .12, head); brow.rotation.z = s * -.1; });
    const mouth = add(new THREE.SphereGeometry(.026, 10, 8), std(0x7a2d2a), 0, -.06, .108, head); mouth.scale.set(1.1, .7, .5);
    if (o.long) add(new THREE.CapsuleGeometry(.11, .2, 4, 10), hair, 0, -.13, -.07, head);
    if (o.hat) { add(cyl(.24, .24, .02, 24), std(o.hat), 0, .1, 0, head); add(cyl(.12, .14, .13, 18), std(o.hat), 0, .16, 0, head); }
    o.hands.forEach(([e, w], i) => { const s = i ? 1 : -1; limb(V(s * .2, sh, 0), V(...e), .065, .05, top, g); limb(V(...e), V(...w), .045, .035, skinM, g); add(new THREE.SphereGeometry(.05, 10, 8), skinM, ...w, g); });
    g.userData.head = head; return g;
  }
  function guitar(g, color, len) { const b = new THREE.Group(); b.position.set(.02, 1.08, .24); b.rotation.z = .28; g.add(b); const s = new THREE.Shape(); s.moveTo(-.3, 0); s.bezierCurveTo(-.34, .24, -.1, .22, -.02, .13); s.bezierCurveTo(.06, .2, .2, .2, .2, .06); s.bezierCurveTo(.17, 0, .17, -.02, .2, -.08); s.bezierCurveTo(.2, -.2, .06, -.2, -.02, -.14); s.bezierCurveTo(-.1, -.24, -.34, -.24, -.3, 0); add(new THREE.ExtrudeGeometry(s, { depth: .06, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }), std(color, { roughness: .25 }), 0, 0, 0, b); add(box(len, .06, .03), std(0x5a3318), .2 + len / 2, 0, .07, b); add(box(.14, .09, .03), std(0x5a3318), .24 + len, .01, .07, b); add(cyl(.05, .05, .02, 14), black, .02, 0, .08, b).rotation.x = Math.PI / 2; }
  const singer = player(0, -2.35, { skin: 0xb9785a, top: 0xf0efe6, leg: 0x2c3f6b, hair: 0x1f1412, long: 1, hat: 0xe7b549, hands: [[[-.42, 1.18, .12], [-.12, 1.02, .34]], [[.42, 1.22, .1], [.42, 1.2, .36]]] }); guitar(singer, 0xe0a24a, .55);
  const picker = player(-1.75, -3.1, { skin: 0xe3b08e, top: 0xd8452f, leg: 0x23222a, hair: 0x6b3a1a, hands: [[[-.4, 1.16, .1], [-.12, 1.0, .32]], [[.42, 1.22, .1], [.46, 1.24, .34]]] }); guitar(picker, 0x2f8ab0, .6);
  const bassist = player(1.95, -3.2, { skin: 0x6f4430, top: 0xe9c25a, leg: 0x2a2430, hair: 0x120c0b, hands: [[[-.44, 1.28, .12], [-.2, 1.05, .34]], [[.36, 1.5, .18], [.16, 1.7, .3]]] });
  (function () { const b = new THREE.Group(); b.position.set(0, 0, .3); b.rotation.x = -.08; b.rotation.z = .08; bassist.add(b); const s = new THREE.Shape(); s.moveTo(0, .12); s.bezierCurveTo(.42, .1, .38, .5, .22, .58); s.bezierCurveTo(.18, .66, .3, .72, .28, .86); s.bezierCurveTo(.24, 1.04, .08, 1.04, 0, 1.12); s.bezierCurveTo(-.08, 1.04, -.24, 1.04, -.28, .86); s.bezierCurveTo(-.3, .72, -.18, .66, -.22, .58); s.bezierCurveTo(-.38, .5, -.42, .1, 0, .12); add(new THREE.ExtrudeGeometry(s, { depth: .16, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), std(0x9a4e20, { roughness: .3 }), 0, 0, -.1, b); add(box(.06, .95, .05), std(0x26140c), 0, 1.5, .09, b); add(new THREE.TorusGeometry(.06, .025, 8, 16), std(0x7a3a16), 0, 2, .06, b); add(box(.16, .05, .03), std(0xd9b070), 0, .58, .1, b); add(cyl(.01, .01, .16, 6), steel, 0, .06, 0, b); for (let i = 0; i < 4; i++) add(cyl(.004, .004, 1.5, 4), steel, -.022 + i * .015, 1.2, .13, b); })();
  const drummer = player(0, -5.65, { y: .28, seat: 1, skin: 0xd39b78, top: 0x2c8f6a, leg: 0x23222a, hair: 0x8f2a18, long: 1, hands: [[[-.42, .86, .18], [-.4, .86, .5]], [[.42, .9, .18], [.36, .98, .5]]] });
  const sticks = [-.4, .36].map((x) => { const m = add(cyl(.012, .012, .42, 6), std(0xe8c890), x, .92, .66, drummer); m.rotation.x = 1.3; return m; });

  /* ---------- tables, lamps, crowd ---------- */
  const cloth = std(0xf6efe4), lampGlow = new THREE.MeshBasicMaterial({ color: 0xffc36b, toneMapped: false });
  const lampShades = [];
  [[-4.2, 1.6], [-1.4, 1.5], [1.6, 1.5], [4.3, 1.7], [-3, 3.5], [0, 3.6], [3.1, 3.5]].forEach(([x, z]) => {
    add(cyl(.5, .5, .04, 26), cloth, x, .76, z); const skirt = add(cyl(.5, .58, .36, 26, true), cloth, x, .58, z); skirt.material.side = THREE.DoubleSide; add(cyl(.04, .05, .7, 8), black, x, .36, z); add(cyl(.26, .28, .04, 18), black, x, .03, z);
    add(cyl(.02, .06, .16, 10), gold, x, .86, z); const s = add(cyl(.07, .13, .16, 16), lampGlow.clone(), x, 1.0, z); lampShades.push(s);
    [[.25, .1], [-.22, .16], [.05, -.28]].forEach(([a, b]) => { add(cyl(.035, .025, .13, 10), std(0xe8f0ee, { roughness: .05, transparent: true, opacity: .55 }), x + a, .85, z + b); });
  });
  // crowd: seen from behind, instanced
  const N = 118;
  const torsoPts = [[0, 0], [.17, 0], [.17, .3], [.2, .46], [.2, .52], [.13, .58], [.06, .61], [.055, .68], [0, .69]].map(([a, b]) => new THREE.Vector2(a, b));
  const tG = new THREE.LatheGeometry(torsoPts, 14); tG.scale(1.1, 1, .7);
  const hG = new THREE.SphereGeometry(.115, 14, 12); hG.scale(.92, 1.15, 1);
  const hairG = new THREE.SphereGeometry(.128, 14, 10, 0, 6.3, 0, 1.9); hairG.rotateX(.45); hairG.scale(1, 1.14, 1.04); hairG.translate(0, .012, .02);
  // arms: a sleeve to the elbow, a bare forearm, and a hand that is open or closed
  const upG = mergeGeos([new THREE.CylinderGeometry(.045, .07, .3, 8).translate(0, .15, 0), new THREE.SphereGeometry(.047, 8, 6).translate(0, .3, 0)]);
  const foreG = mergeGeos([new THREE.SphereGeometry(.044, 8, 6), new THREE.CylinderGeometry(.027, .043, .27, 8).translate(0, .135, 0)]);
  const finger = (x, y, len, rot, r = .0125) => { const g = new THREE.CapsuleGeometry(r, len, 2, 5); g.translate(0, len / 2, 0); g.rotateZ(rot); return g.translate(x, y, 0); };
  const palm = () => new THREE.SphereGeometry(.05, 8, 7).scale(.9, 1.1, .5).translate(0, .045, 0);
  const openG = mergeGeos([palm(), finger(-.034, .08, .055, .2), finger(-.012, .09, .075, .06), finger(.012, .09, .07, -.06), finger(.034, .08, .055, -.22), finger(.042, .03, .06, -.95, .014)]);
  const fistG = mergeGeos([new THREE.SphereGeometry(.055, 8, 7).scale(.9, 1, .85).translate(0, .05, 0), finger(-.028, .08, .012, 0, .018), finger(0, .085, .012, 0, .018), finger(.028, .08, .012, 0, .018), finger(.035, .04, .03, .7, .015)]);
  const mk = (g, n) => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), n); m.frustumCulled = false; scene.add(m); return m; };
  const iT = mk(tG, N), iH = mk(hG, N), iHair = mk(hairG, N), iUp = mk(upG, N * 2), iFore = mk(foreG, N * 2), iOpen = mk(openG, N * 2), iFist = mk(fistG, N * 2); iOpen.material.side = THREE.DoubleSide;
  const people = [], col = new THREE.Color();
  const CLOTH = [0x1f4f63, 0xb5402e, 0xd9a441, 0x2d5d4c, 0x6e3550, 0xe6ded0, 0x2b3558, 0xc97a5e, 0x8a8f5a], SKIN = [0xe8b797, 0xc98a66, 0x8d5a3f, 0x5e3a2a, 0xf0c9ab], HAIR = [0x1d1311, 0x4a2a16, 0x8a4a1e, 0xc79a52, 0x2c2c33, 0x9a3324];
  for (let i = 0; i < N; i++) {
    const row = Math.floor(i / 13), x = (i % 13 - 6) * .88 + (row % 2 ? .44 : 0) + (R() - .5) * .36, z = 1.0 + row * .92 + (R() - .5) * .4;
    const seated = row < 4, lane = Math.abs(x) < .5 && row > 3;
    people.push({ x: x + (lane ? (x > 0 ? .7 : -.7) : 0), z, y: seated ? .42 : .86 + R() * .16, s: .93 + R() * .16, ph: R() * 6.3, sp: .8 + R() * .5, pose: Math.floor(R() * 8), lean: (R() - .5) * .16 });
    const shirt = CLOTH[Math.floor(R() * 9)]; iT.setColorAt(i, col.set(shirt)); const sk = SKIN[Math.floor(R() * 5)]; iH.setColorAt(i, col.set(sk)); iHair.setColorAt(i, col.set(HAIR[Math.floor(R() * 6)]));
    [0, 1].forEach((k) => { iUp.setColorAt(i * 2 + k, col.set(shirt)); [iFore, iOpen, iFist].forEach((m) => m.setColorAt(i * 2 + k, col.set(sk))); });
  }
  const O = new THREE.Object3D(), M = new THREE.Matrix4();
  // upper arm xyz, forearm xyz, sway, bounce, fist. x is outward from the body, -z is toward the stage
  const DOWN = [.16, -1, .06, .02, -.8, -.55, 0, 0, 0], WAVE = [.5, .72, -.3, .02, 1, -.1, .14, 0, 0], HIGH = [.3, .9, -.2, .12, 1, -.1, .1, .1, 0], PUMP = [.5, .35, -.6, .05, 1, -.2, 0, .3, 1], CLAP = [.62, .55, -.4, -.62, .75, -.3, .06, 0, 0], HIP = [.75, -.65, .1, -.8, -.35, -.35, 0, 0, 1], CUP = [.35, -.6, -.5, -.1, .75, -.75, 0, .05, 1], HORN = [.65, .5, -.2, .35, .9, -.3, .1, .12, 0];
  const POSES = [[WAVE, WAVE], [PUMP, DOWN], [CLAP, CLAP], [DOWN, HIGH], [CUP, WAVE], [HIP, PUMP], [DOWN, DOWN], [HORN, CUP]];
  const u = V(0, 0, 0), f = V(0, 0, 0), e = V(0, 0, 0), UP = V(0, 1, 0), ONE = V(1, 1, 1), MIRROR = [V(-1, 1, 1), V(1, 1, 1)], Q = new THREE.Quaternion(), A = new THREE.Matrix4(), B = new THREE.Matrix4();
  function setCrowd(energy, t) {
    people.forEach((q, i) => {
      const beat = Math.abs(Math.sin(t * 3.1 * q.sp + q.ph)), y = q.y + beat * .13 * energy + energy * (q.z > 4.4 ? .05 : .32);
      O.position.set(q.x + Math.sin(t * .7 + q.ph) * .04, y, q.z); O.rotation.set(0, Math.sin(t * .4 + q.ph) * .2, q.lean + Math.sin(t * 1.5 * q.sp + q.ph) * .06 * (0.3 + energy)); O.scale.setScalar(q.s); O.updateMatrix(); iT.setMatrixAt(i, O.matrix);
      M.makeTranslation(0, .78, 0).premultiply(O.matrix); iH.setMatrixAt(i, M); iHair.setMatrixAt(i, M);
      const raise = clamp(energy * 1.5 - (q.ph / 6.3) * .5), pose = POSES[q.pose], w = Math.sin(t * 3.1 * q.sp + q.ph);
      [-1, 1].forEach((s, k) => {
        const a = pose[k], up = a === DOWN ? 0 : raise, n = i * 2 + k;
        u.set(mix(DOWN[0], a[0], up) + w * a[6] * up, mix(DOWN[1], a[1], up) + w * a[7] * up, mix(DOWN[2], a[2], up)).normalize();
        f.set(mix(DOWN[3], a[3], up) + w * a[6] * 2 * up, mix(DOWN[4], a[4], up), mix(DOWN[5], a[5], up)).normalize();
        u.x *= s; f.x *= s;
        A.compose(e.set(s * .2, .5, 0), Q.setFromUnitVectors(UP, u), ONE).premultiply(O.matrix); iUp.setMatrixAt(n, A);
        e.addScaledVector(u, .3); Q.setFromUnitVectors(UP, f);
        A.compose(e, Q, ONE).premultiply(O.matrix); iFore.setMatrixAt(n, A);
        e.addScaledVector(f, .27); const shut = a[8] && up > .4;
        A.compose(e, Q, shut ? ONE : MIRROR[k]).premultiply(O.matrix); B.makeScale(0, 0, 0);
        iOpen.setMatrixAt(n, shut ? B : A); iFist.setMatrixAt(n, shut ? A : B);
      });
    });
    [iT, iH, iHair, iUp, iFore, iOpen, iFist].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  }

  /* ---------- ticket confetti ---------- */
  const CN = 260, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.17, .085), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .7 }), CN); conf.frustumCulled = false; scene.add(conf);
  const cs = []; for (let i = 0; i < CN; i++) { cs.push([(R() - .5) * 13, R(), -4 + R() * 6, R() * 6, .5 + R()]); conf.setColorAt(i, col.set([0xf2afa3, 0xe9b949, 0xa8cfb8, 0xa9c8dc, 0xfafaf5][i % 5])); }
  function setConfetti(k, t) { conf.visible = k > .001; if (!conf.visible) return; cs.forEach((c, i) => { const f = (c[1] + t * .09 * c[4]) % 1; O.position.set(c[0] + Math.sin(t + c[3]) * .4, 7.6 - f * 7.4, c[2]); O.rotation.set(t * 2 * c[4] + c[3], c[3] + t, t * 1.3); O.scale.setScalar(k); O.updateMatrix(); conf.setMatrixAt(i, O.matrix); }); conf.instanceMatrix.needsUpdate = true; }

  /* ---------- haze sheets ---------- */
  const hazeTex = tex(256, 128, (g, w, h) => { for (let i = 0; i < 70; i++) { const x = R() * w, y = h * .3 + R() * h * .4, r = 14 + R() * 34, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,235,220,.09)'); gr.addColorStop(1, 'rgba(255,235,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
  const haze = [-4.6, -1.8, 1, 3.4].map((z, i) => { const m = add(new THREE.PlaneGeometry(17, 4.6), new THREE.MeshBasicMaterial({ map: hazeTex, transparent: true, depthWrite: false, opacity: 0, color: [0xffb48a, 0xffc79a, 0xffa98c, 0xf7c9b0][i] }), 0, 2.4, z); m.renderOrder = 6; return m; });

  /* ---------- fewer draw calls: everything that never moves becomes one mesh per material ---------- */
  fixtures.forEach((x) => { bake(x.pivot, new Set([x.lens])); bake(x.root, new Set([x.root.children[2]])); });
  const players = [singer, picker, bassist, drummer];
  players.forEach((g) => { const h = g.userData.head; bake(h, new Set()); bake(g, new Set([h, ...sticks])); });
  bake(scene, new Set([...players, ...fixtures.map((x) => x.root), ...halves, ...trim, ...globes, ...lampShades, ...cymbals, ...haze, drop, bulbI, conf]));

  /* ---------- the show ---------- */
  let target = 0, show = 0, px = 0, py = 0, tx = 0, ty = 0;
  const v1 = V(0, 0, 0), look = V(0, 0, 0), dir = V(0, 0, 0), q1 = new THREE.Quaternion(), down = V(0, -1, 0);
  function aim(f, x, y, z) { dir.set(x - f.root.position.x, y - f.root.position.y + .32, z - f.root.position.z).normalize(); q1.setFromUnitVectors(down, dir); f.pivot.quaternion.slerp(q1, 1); }
  const warmFog = new THREE.Color(0xc98674), darkFog = new THREE.Color(0x24141f);
  let intro = 0;
  function frame(t, k) {
    const p = show;
    const out = seg(p, .05, .2) * (1 - seg(p, .93, 1));                       // house lights down, then up again
    const house = (1 - out) * intro, open = seg(p, .2, .42), energy = seg(p, .44, .62) * (1 - seg(p, .95, 1) * .35);
    const c0 = seg(p, .5, .78), hit = seg(p, .78, .86) * (1 - seg(p, .94, 1));
    hemi.intensity = mix(.16, 1.9, house) + seg(p, .95, 1) * .8; hemi.color.setRGB(1, mix(.72, .93, house), mix(.62, .84, house));
    globes.forEach((g, i) => g.material.color.setRGB(mix(.34, 1, house), mix(.16, .9, house), mix(.1, .7, house)));
    lampShades.forEach((s, i) => { const f = .82 + .18 * Math.sin(t * 6 + i * 2) * Math.sin(t * 2.3 + i); s.material.color.setRGB(f, .68 * f, .34 * f); });
    scene.fog.color.lerpColors(darkFog, warmFog, house); scene.fog.density = mix(.016, .004, house);
    renderer.setClearColor(scene.fog.color);
    bulbs.forEach((b, i) => { const on = ((i + Math.floor(t * 7)) % 3 === 0) ? 1 : .42; bulbI.setColorAt(i, bulbC.setRGB(on * intro, .84 * on * intro, .55 * on * intro)); }); bulbI.instanceColor.needsUpdate = true;
    // one lamp does both jobs: chandelier while the house is up, footlights once it is out
    const fl = house > .5 ? 0 : 1; foot.position.set(0, fl ? 1.5 : 6, fl ? .2 : 4.5); foot.distance = fl ? 9 : 22;
    foot.intensity = fl ? out * 12 * (1 - open * .65) * clamp((.5 - house) * 4) : 52 * (house - .5);
    setCurtain(open, t); [singer, picker, bassist, drummer].forEach((m) => { m.visible = open > .01; });
    const stageUp = seg(p, .26, .46) * (1 - seg(p, .965, 1) * .3);
    wash.intensity = stageUp * (5 + energy * 2); drop.material.color.setScalar(.1 + stageUp * .5 + hit * .25);
    backLight.intensity = seg(p, .34, .5) * 70 + hit * 90;
    // which look is up
    const chase = Math.floor(t * 2.4 + p * 40);
    front.forEach((f, i) => {
      const on = seg(p, .33 + i * .014, .36 + i * .014);
      let lvl = on * mix(1, (i + chase) % 2 ? 1 : .45, energy);
      lvl = mix(lvl, .5, hit);
      const a = t * .6 + i * .7 + p * 18, sx = mix(f.x * .6, Math.sin(a) * 3.6, energy * (1 - hit) * .8), tz = mix(-3.6, -3 + Math.cos(a * .8) * 1.4, energy);
      aim(f, mix(sx, 0, hit), 1.1, mix(tz, -2.3, hit)); f.level = lvl;
    });
    back.forEach((f, i) => {
      const on = seg(p, .42 + i * .016, .45 + i * .016); const a = t * .5 + i * 1.05 + p * 22;
      f.level = on * mix(.8, 1, Math.sin(t * 3 + i * 2) * .5 + .5) + hit * .5;
      aim(f, f.x * 1.6 + Math.sin(a) * 3.2 * (1 - hit), mix(2.2 + Math.sin(a * .9) * 2.2, 5, hit), 7);
    });
    fixtures.forEach((f, i) => { const hue = energy > .2 ? GEL[(i + Math.floor(chase / 4)) % 8] : GEL[i % 8]; f.color.lerp(col.set(hit > .5 ? 0xffe6bd : hue), .06); const w = out; f.mat.uniforms.c.value.copy(f.color); f.mat.uniforms.a.value = f.level * w * (i < 8 ? 1.0 : .5); f.mat.uniforms.t.value = t; f.lens.material.color.copy(f.color).multiplyScalar(.15 + f.level * w * 1.6); });
    spots.forEach((l, i) => { l.intensity = front[i * 5].level * out * 34; l.color.copy(front[i * 4 + 1].color); });
    follow.intensity = seg(p, .4, .46) * out * mix(34, 16, hit); follow.target.position.set(Math.sin(t * .5) * .12, 2.2, -2.3);
    haze.forEach((h, i) => { h.material.opacity = out * (.1 + stageUp * .16) * (1 - c0 * .6); h.position.x = Math.sin(t * .08 + i * 2) * 1.6; h.position.y = 2 + i * .2 + Math.sin(t * .13 + i) * .3; });
    // players
    const b = t * 3.1 * 2, e = .35 + energy * .65;
    singer.rotation.y = Math.sin(t * .8) * .16; singer.position.y = Math.abs(Math.sin(b / 2)) * .03 * e; singer.userData.head.rotation.set(Math.sin(b / 2) * .12 * e, Math.sin(t * .9) * .2, 0);
    picker.rotation.set(Math.sin(b / 2) * .08 * e, .25 + Math.sin(t * .6) * .25, 0); picker.userData.head.rotation.x = .2 + Math.sin(b / 2) * .28 * e;
    bassist.rotation.y = -.25 + Math.sin(t * .7) * .1; bassist.userData.head.rotation.x = Math.sin(b / 2 + .6) * .2 * e;
    drummer.userData.head.rotation.set(.1, Math.sin(t * 1.7) * .4 * e, Math.sin(b / 2) * .15); sticks.forEach((s, i) => { s.rotation.x = 1.3 + Math.sin(b + i * Math.PI) * .5 * e; });
    cymbals.forEach((c, i) => { c.rotation.x = .25 + Math.sin(t * 9 + i) * .08 * energy; });
    if (k % 2 === 0) setCrowd(Math.max(energy, hit), t);
    setConfetti(hit * seg(p, .8, .84), t);
    // camera: from the back rail, over the heads, down to the lip
    const a = seg(p, .02, .34), c = seg(p, .42, .78), d = seg(p, .84, 1);
    px += (tx - px) * .05; py += (ty - py) * .05;
    const wide = clamp(cam.aspect, .5, 1.8);
    v1.set(Math.sin(t * .12) * .18 + px * .7 + Math.sin(p * 9) * .7 * c, mix(mix(3.5, 3.0, a), 2.75, c) + py * .25 + d * 1.2, mix(mix(13.4, 10.8, a), 5.6, c) + d * 2.6);
    look.set(px * .3, mix(mix(3.9, 3.35, a), 2.75, c) + (1.8 - wide) * .12, -3);
    cam.position.copy(v1); cam.lookAt(look); cam.rotation.z += Math.sin(t * .5) * .004 + Math.sin(p * 20) * .012 * energy;
    renderer.render(scene, cam);
  }
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    const hf = cam.aspect < 1 ? 46 : 62;                                         // keep the arch inside the frame on tall phones
    cam.fov = clamp(2 * Math.atan(Math.tan(hf * Math.PI / 360) / cam.aspect) * 180 / Math.PI, 34, 74); cam.updateProjectionMatrix();
  }
  resize(); addEventListener('resize', resize);
  let running = false, k = 0, raf = 0; const t0 = performance.now();
  // slow machine: draw fewer pixels rather than fewer frames
  let last = 0, slow = 0, ratio = renderer.getPixelRatio();
  function watch(n) { if (n - last > 26 && n - last < 400) slow++; else slow = Math.max(0, slow - 1); last = n; if (slow > 60 && ratio > 0.6) { slow = 0; ratio *= 0.75; renderer.setPixelRatio(ratio); resize(); } }
  function loop() { if (!running) return; watch(performance.now()); show += (target - show) * .14; intro += (1 - intro) * .03; frame((performance.now() - t0) / 1000 + 3, k++); raf = requestAnimationFrame(loop); }
  return {
    setShow(p) { target = p; },
    pointer(x, y) { tx = x; ty = y; },
    run(on) { if (on === running) return; running = on; if (on) loop(); else cancelAnimationFrame(raf); },
    still(p) { resize(); show = target = p; intro = 1; setCrowd(0, 3); frame(3.6, 0); frame(3.6, 0); }
  };
}
