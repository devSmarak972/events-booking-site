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

export function createRoom(canvas, bill) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x2a1626, 0.004);
  const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 60);
  const R = rng(1871);
  // same colour and finish, same material: fewer draw calls after baking
  const pool = {};
  const std = (color, o) => { const make = () => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8 }, o)); if (o && o.map) return make(); const k = color + JSON.stringify(o || 0); return pool[k] || (pool[k] = make()); };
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
  // side columns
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
  const CW = 5.3, CS = 150, CH = 8;
  const hung = velvet.clone(); hung.color.set(0xffffff); hung.emissiveMap = null; hung.map = tex(8, 512, (g) => { g.fillStyle = '#0f6b55'; g.fillRect(0, 0, 8, 512); g.fillStyle = '#0b5544'; g.fillRect(0, 462, 8, 3); g.fillStyle = '#e0a83e'; g.fillRect(0, 474, 8, 16); for (let i = 0; i < 4; i++) g.fillRect(i * 2, 492, 1, 18); });
  function makeHalf(side) { const g = new THREE.PlaneGeometry(CW, 5.6, CS, CH); const m = new THREE.Mesh(g, hung); m.frustumCulled = false; m.position.set(0, 3.86, -2.16); m.userData = { side, u: Float32Array.from({ length: g.attributes.position.count }, (_, i) => g.attributes.position.getX(i) / CW + .5), y0: Float32Array.from({ length: g.attributes.position.count }, (_, i) => g.attributes.position.getY(i)) }; scene.add(m); return m; }
  const halves = [makeHalf(-1), makeHalf(1)];
  let lastCurtain = -1;
  function setCurtain(o, t) {
    const key = o * 1000 + Math.round(t * 8) * .0001;
    if (key === lastCurtain) return; lastCurtain = key;
    halves.forEach((m) => {
      const P = m.geometry.attributes.position, { side, u, y0 } = m.userData;
      for (let i = 0; i < P.count; i++) {
        const uu = u[i], k = clamp((y0[i] + 2.8) / 5.6);
        const inner = mix(0, 4.35, o * (1 - k * .06)); // the leading edge lags at the top
        const x = side < 0 ? mix(-CW, -inner, uu) : mix(inner, CW, uu);
        const amp = mix(.12, .15, o), n = 26;
        P.setXYZ(i, x, y0[i], Math.sin(uu * n * 1.9 + k * .5) * amp + Math.sin(uu * 9 + t * 1.1) * .05 * (1 - k));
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
  [[-3.6, 1.9], [3.6, 1.9]].forEach(([x, z]) => { add(cyl(.012, .012, 1, 5), black, x, 7.5, z); add(cyl(.1, .16, .16, 14), gold, x, 7.0, z); const m = add(new THREE.SphereGeometry(.26, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffe9bf, toneMapped: false }), x, 6.7, z); globes.push(m); });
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
  add(box(1.5, 2.7, .12), std(0x1a7a62), 7.25, 1.35, -1.5); add(box(.5, .06, .1), steel, 7.1, 1.2, -1.4);

  /* ---------- backline ---------- */
  const st = new THREE.Group(); st.position.set(0, 1.06, 0); scene.add(st);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const grille = tex(128, 128, (g) => { g.fillStyle = '#4a3a2c'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) if ((i + j) % 2) { g.fillStyle = '#6a563f'; g.fillRect(i * 2, j * 2, 2, 2); } });
  function amp(x, z, ry, s) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); st.add(g); add(box(1, .95, .45), black, 0, .5, 0, g); add(box(.86, .6, .02), lam(0xffffff, { map: grille }), 0, .42, .235, g); add(box(.86, .16, .02), std(0xd9c8a0), 0, .84, .235, g); for (let i = 0; i < 6; i++) { const k = add(cyl(.028, .028, .05, 10), black, -.33 + i * .12, .84, .26, g); k.rotation.x = Math.PI / 2; } add(new THREE.SphereGeometry(.025, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4a30 }), .37, .84, .25, g); return g; }
  const amps = [amp(-3.3, -5, .25, 1.1), amp(3.2, -5, -.25, 1.25)];
  function cable(pts, color) { add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), 70, .022, 6), std(color, { roughness: .5 }), 0, 0, 0, st); }
  // every run ends in something: an amp, a monitor, or the stage box at the side
  const sbox = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); st.add(g); add(box(.62, .2, .34), black, 0, .1, 0, g); add(box(.66, .03, .38), steel, 0, .21, 0, g); for (let i = 0; i < 8; i++) { const j = add(cyl(.026, .026, .02, 12), steel, -.23 + (i % 4) * .155, .06 + Math.floor(i / 4) * .085, .175, g); j.rotation.x = Math.PI / 2; } };
  sbox(-4.35, -2.5); sbox(4.35, -2.5);
  cable([[-3.3, .12, -5], [-3.3, .03, -4.6], [-3, .03, -4.2], [-3.7, .03, -3.5], [-4.6, .03, -3.1], [-4.4, .05, -2.5]], 0xe23b28);
  cable([[3.2, .12, -5], [3.2, .03, -4.55], [3.6, .03, -4], [3.1, .03, -3.4], [4.2, .03, -3], [4.4, .05, -2.5]], 0xf0b04a);
  cable([[.05, .03, -1.95], [.4, .02, -1.6], [1.1, .02, -1.75], [2, .02, -1.5], [3.1, .02, -2], [3.8, .02, -1.8], [4.3, .05, -2.4]], 0x2f8ab0);
  cable([[-2.6, .05, -1.0], [-3, .02, -1.5], [-3.5, .02, -1.3], [-3.9, .02, -1.9], [-4.3, .05, -2.4]], 0x2c8f6a);
  function micStand(x, z, h, bare) { add(cyl(.0085, .0085, h * .55, 10), steel, x, h * .725, z, st); add(cyl(.013, .013, h * .48, 10), black, x, h * .24, z, st); add(cyl(.022, .022, .07, 12), black, x, h * .47, z, st); add(cyl(.17, .2, .05, 20), black, x, .03, z, st); if (bare) return; const m = add(cyl(.026, .02, .18, 10), black, x, h + .04, z - .05, st); m.rotation.x = 1.2; add(new THREE.SphereGeometry(.052, 14, 10), steel, x, h + .07, z - .15, st); }
  micStand(0, -1.95, 1.42, true);
  [-2.6, 0, 2.6].forEach((x) => { const g = new THREE.Group(); g.position.set(x, 0, -.95); st.add(g); const m = add(box(.75, .36, .4), black, 0, .18, 0, g); m.rotation.x = .5; });
  // drums on a riser
  const kit = new THREE.Group(); kit.position.set(.35, .3, -5.2); st.add(kit);
  add(box(2.7, .57, 1.9), std(0x5c231d), 0, -.005, 0, kit); add(box(2.74, .035, 1.94), std(0x8a5a36), 0, .29, 0, kit); for (let i = 0; i < 9; i++) add(box(.05, .5, .02), std(0x431712), -1.28 + i * .32, 0, .955, kit); add(box(2.74, .06, 1.94), black, 0, -.27, 0, kit);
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
    const g = new THREE.Group(); g.position.set(x, o.y || 0, z); o.parent.add(g);
    const skinM = std(o.skin, { roughness: .7 }), top = std(o.top), leg = std(o.leg), hair = std(o.hair);
    const hip = o.seat ? .55 : .92, sh = hip + .52;
    [-1, 1].forEach((s) => { const k = V(s * (o.seat ? .28 : .13), o.seat ? .5 : .48, o.seat ? .34 : .05), f = V(s * (o.seat ? .3 : .17), .05, o.seat ? .32 : 0); limb(V(s * .1, hip, 0), k, .1, .075, leg, g); limb(k, f, .075, .05, leg, g); const shoe = add(box(.1, .08, .24), black, f.x, .04, f.z + .06, g); });
    // shirt tucked into a waistband, hips that join the legs
    const hips = add(new THREE.SphereGeometry(.165, 18, 12), leg, 0, hip - .01, 0, g); hips.scale.set(1.13, .8, .86);
    const torso = add(new THREE.LatheGeometry([[0, 0], [.148, 0], [.152, .1], [.17, .26], [.182, .4], [.165, .5], [.1, .56], [.05, .59], [0, .6]].map(([r, y]) => new THREE.Vector2(r, y)), 24), top, 0, hip + .06, 0, g); torso.scale.set(1.1, 1, .78);
    const belt = add(cyl(.163, .163, .045, 24), black, 0, hip + .075, 0, g); belt.scale.set(1.1, 1, .8); add(box(.05, .04, .02), gold, 0, hip + .075, .132, g);
    limb(V(-.17, sh, 0), V(.17, sh, 0), .085, .085, top, g); limb(V(0, sh, 0), V(0, sh + .12, 0), .05, .05, skinM, g);
    const head = new THREE.Group(); head.position.set(0, sh + .25, .02); g.add(head);
    const h = add(new THREE.SphereGeometry(.125, 20, 16), skinM, 0, 0, 0, head); h.scale.set(.9, 1.15, 1);
    const hr = add(new THREE.SphereGeometry(.138, 20, 14, 0, 6.3, 0, 1.75), hair, 0, .02, -.02, head); hr.rotation.x = -.45; hr.scale.set(.96, 1.15, 1.02);
    [-1, 1].forEach((s) => { add(new THREE.SphereGeometry(.017, 8, 8), black, s * .045, .015, .118, head); const brow = add(box(.05, .012, .012), hair, s * .045, .05, .12, head); brow.rotation.z = s * -.1; });
    const mouth = add(new THREE.SphereGeometry(.026, 10, 8), std(0x7a2d2a), 0, -.06, .108, head); mouth.scale.set(1.1, .7, .5);
    if (o.long) add(new THREE.CapsuleGeometry(.11, .2, 4, 10), hair, 0, -.13, -.07, head);
    if (o.hat) { add(cyl(.24, .24, .02, 24), std(o.hat), 0, .1, 0, head); add(cyl(.12, .14, .13, 18), std(o.hat), 0, .16, 0, head); }
    o.hands.forEach(([e, w], i) => { const s = i ? 1 : -1; limb(V(s * .19, sh, 0), V(...e), .068, .06, top, g); { const a0 = V(...e), b0 = V(...w), cuff = a0.clone().lerp(b0, .32); limb(a0, cuff, .06, .052, top, g); limb(cuff, b0, .04, .034, skinM, g); } add(new THREE.SphereGeometry(.05, 10, 8), skinM, ...w, g); });
    g.userData.head = head; return g;
  }
  function guitar(g, color, len) { const b = new THREE.Group(); b.position.set(.02, 1.08, .24); b.rotation.z = .28; g.add(b); const s = new THREE.Shape(); s.moveTo(-.3, 0); s.bezierCurveTo(-.34, .24, -.1, .22, -.02, .13); s.bezierCurveTo(.06, .2, .2, .2, .2, .06); s.bezierCurveTo(.17, 0, .17, -.02, .2, -.08); s.bezierCurveTo(.2, -.2, .06, -.2, -.02, -.14); s.bezierCurveTo(-.1, -.24, -.34, -.24, -.3, 0); add(new THREE.ExtrudeGeometry(s, { depth: .06, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }), std(color, { roughness: .25 }), 0, 0, 0, b); add(box(len, .06, .03), std(0x5a3318), .2 + len / 2, 0, .07, b); add(box(.14, .09, .03), std(0x5a3318), .24 + len, .01, .07, b); add(cyl(.05, .05, .02, 14), black, .02, 0, .08, b).rotation.x = Math.PI / 2; }
  function upright(bassist) { const b = new THREE.Group(); b.position.set(0, 0, .3); b.rotation.x = -.08; b.rotation.z = .08; bassist.add(b); const s = new THREE.Shape(); s.moveTo(0, .12); s.bezierCurveTo(.42, .1, .38, .5, .22, .58); s.bezierCurveTo(.18, .66, .3, .72, .28, .86); s.bezierCurveTo(.24, 1.04, .08, 1.04, 0, 1.12); s.bezierCurveTo(-.08, 1.04, -.24, 1.04, -.28, .86); s.bezierCurveTo(-.3, .72, -.18, .66, -.22, .58); s.bezierCurveTo(-.38, .5, -.42, .1, 0, .12); add(new THREE.ExtrudeGeometry(s, { depth: .16, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), std(0x9a4e20, { roughness: .3 }), 0, 0, -.1, b); add(box(.06, .95, .05), std(0x26140c), 0, 1.5, .09, b); add(new THREE.TorusGeometry(.06, .025, 8, 16), std(0x7a3a16), 0, 2, .06, b); add(box(.16, .05, .03), std(0xd9b070), 0, .58, .1, b); add(cyl(.01, .01, .16, 6), steel, 0, .06, 0, b); for (let i = 0; i < 4; i++) add(cyl(.004, .004, 1.5, 4), steel, -.022 + i * .015, 1.2, .13, b); }
  // trumpet, tuba, fiddle, keys: what the bill says is what stands on the stage
  const brass = std(0xe2b23c, { metalness: .7, roughness: .25 }), wood = std(0x9a4e20, { roughness: .3 });
  const cone = (r1, r2, h, n = 24) => new THREE.CylinderGeometry(r1, r2, h, n, 1, true);
  function trumpet(g) { const b = new THREE.Group(); b.position.set(0, 1.63, .15); b.rotation.x = Math.PI / 2 + .12; g.add(b); brass.side = THREE.DoubleSide; add(cyl(.011, .011, .42, 10), brass, 0, .24, 0, b); add(cone(.016, .022, .05), brass, 0, .02, 0, b); add(cone(.1, .012, .16), brass, 0, .52, 0, b); add(new THREE.TorusGeometry(.1, .008, 6, 26), brass, 0, .6, 0, b).rotation.x = Math.PI / 2; add(cyl(.01, .01, .24, 8), brass, 0, .26, .09, b); [.14, .38].forEach((y, k) => { const c = add(new THREE.TorusGeometry(.045, .01, 8, 16, Math.PI), brass, 0, y, .045, b); c.rotation.set(0, Math.PI / 2, k ? 0 : Math.PI); }); for (let i = 0; i < 3; i++) { const v = add(cyl(.018, .018, .13, 12), brass, 0, .22 + i * .045, .03, b); v.rotation.x = Math.PI / 2; add(cyl(.016, .016, .012, 12), steel, 0, .22 + i * .045, -.05, b).rotation.x = Math.PI / 2; } }
  function tuba(g) { brass.side = THREE.DoubleSide; const b = new THREE.Group(); b.position.set(0, 1.2, 0); b.rotation.z = -.2; g.add(b); add(new THREE.TorusGeometry(.42, .055, 10, 36), brass, 0, 0, .03, b).rotation.x = .3; add(new THREE.TorusGeometry(.36, .04, 10, 36), brass, 0, 0, .12, b).rotation.x = .25; const p = add(cone(.1, .06, .55), brass, -.3, .62, -.1, b); const bell = add(new THREE.LatheGeometry([[.1, 0], [.12, .1], [.18, .2], [.3, .28], [.36, .3]].map(([x, y]) => new THREE.Vector2(x, y)), 30), brass, -.3, .9, -.05, b); bell.rotation.x = .9; }
  function fiddle(g, k) { const b = new THREE.Group(); b.position.set(-.17, 1.5, .2); b.rotation.set(1.25, .3, .9); b.scale.setScalar(k); g.add(b); const sh = new THREE.Shape(); sh.absellipse(0, 0, .1, .18, 0, 6.3); add(new THREE.ExtrudeGeometry(sh, { depth: .05, bevelSize: .01, bevelThickness: .01, bevelSegments: 2 }), wood, 0, 0, 0, b); add(box(.03, .3, .03), black, 0, .28, .06, b); const bow = add(cyl(.006, .006, .6, 6), std(0xe8c890), .1, .06, .1, b); bow.rotation.z = 1.35; }
  function keys(g, tall) { const b = new THREE.Group(); b.position.set(0, 0, .62); g.add(b); const c = std(tall ? 0x7a3a1c : 0x8a5228, { roughness: .25 }); add(box(1.5, tall ? 1.15 : .84, .34), c, 0, tall ? .575 : .42, .28, b); add(box(1.5, .1, .34), c, 0, .68, 0, b); [-.7, .7].forEach((x) => add(box(.09, .66, .12), c, x, .33, -.1, b)); add(box(1.34, .02, .16), std(0xf7f4ea, { roughness: .2 }), 0, .74, -.06, b); for (let i = 0; i < 22; i++) if ([2, 6].indexOf(i % 7) < 0) add(box(.028, .022, .09), black, -.63 + i * .06, .755, -.03, b); if (tall) { add(box(.6, .32, .02), std(0xf7f1e6), 0, .98, .09, b).rotation.x = -.2; add(box(1.54, .05, .4), c, 0, 1.17, .28, b); } add(box(.7, .06, .34), black, 0, .48, -.6, b); [-.3, .3].forEach((x) => add(box(.05, .48, .05), black, x, .24, -.6, b)); }
  const LOOK = [{ skin: 0xb9785a, top: 0xf0efe6, leg: 0x2c3f6b, hair: 0x1f1412 }, { skin: 0xe3b08e, top: 0xd8452f, leg: 0x23222a, hair: 0x6b3a1a }, { skin: 0x6f4430, top: 0xe9c25a, leg: 0x2a2430, hair: 0x120c0b }, { skin: 0xd39b78, top: 0x2c8f6a, leg: 0x23222a, hair: 0x8f2a18 }, { skin: 0xe8b797, top: 0x3f6f9e, leg: 0x3a2a26, hair: 0xc79a52 }, { skin: 0x8d5a3f, top: 0xb5402e, leg: 0x1d2a3f, hair: 0x1d1311 }];
  const GTR = [[[-.4, 1.16, .1], [-.12, 1.0, .32]], [[.43, .98, .16], [.5, 1.19, .3]]], REST = [[[-.26, 1.16, .02], [-.2, .92, .12]], [[.26, 1.16, .02], [.2, .92, .12]]], HORNS = [[[-.3, 1.22, .18], [-.05, 1.55, .44]], [[.3, 1.22, .18], [.05, 1.57, .4]]];
  const LINEUPS = {
    odile: [['trumpet', -.84, -2.85], ['piano', -2.55, -3.5], ['bass', 1.75, -3.2], ['drums']],
    'salt-lick': [['hat', 0, -2.75], ['guitar', -1.75, -3.1], ['bass', 1.95, -3.2], ['organ', 3.5, -3.3], ['drums']],
    swans: [['voice', 0, -2.75], ['organ', -2.5, -3.4], ['fiddle', 1.3, -3], ['fiddle', 2.3, -3.3], ['bass', 3.3, -3.5, .78]],
    grackle: [['guitar', -1.7, -2.9], ['guitar', 1.7, -2.9], ['drums']],
    tuba: [['trumpet', 0, -2.75], ['trumpet', -1.3, -3], ['trumpet', 1.3, -3], ['trumpet', -2.5, -3.5], ['trumpet', 2.5, -3.5], ['tuba', -3.6, -4], ['tuba', 3.6, -4], ['tuba', -1.7, -4.2], ['drums']],
    moth: [['organ', -1.8, -3.1], ['guitar', 1.4, -3]],
    'late-slip': [['voice', 0, -2.75]], nadia: [['voice', 0, -2.75]],
    lakefront: [['piano', -.6, -3.2]], dumpling: [['magic', -.3, -2.75], ['dance', 1.7, -3]]
  };
  function lineup(id) {
    const L2 = { g: new THREE.Group(), ps: [], drums: false, loud: ['odile', 'salt-lick', 'grackle', 'moth'].indexOf(id) >= 0 }; st.add(L2.g);
    LINEUPS[id].forEach(([what, x, z, k], i) => {
      const look = LOOK[i % 6], seat = what === 'piano' || what === 'organ', o = Object.assign({ parent: L2.g, long: i % 2, hands: REST }, look);
      if (what === 'drums') Object.assign(o, { y: .58, seat: 1, long: 1 }, LOOK[3], { hands: [[[-.42, .86, .18], [-.4, .9, .5]], [[.42, .9, .18], [.36, 1.0, .5]]] });
      if (seat) Object.assign(o, { seat: 1, hands: [[[-.3, .84, .2], [-.22, .8, .5]], [[.3, .84, .2], [.2, .8, .52]]] });
      if (what === 'guitar' || what === 'hat') o.hands = GTR; if (what === 'hat') { o.hat = 0xe7b549; o.long = 1; } if (what === 'magic') { o.hat = 0x241f25; o.hands = [REST[0], [[.36, 1.36, .14], [.42, 1.62, .34]]]; o.top = 0x241f25; }
      if (what === 'trumpet') o.hands = HORNS; if (what === 'tuba') o.hands = [REST[0], [[.3, 1.16, .14], [.1, 1.2, .3]]]; if (what === 'dance') o.hands = [[[-.4, 1.3, 0], [-.66, 1.36, .06]], [[.4, 1.3, 0], [.62, 1.56, .06]]];
      if (what === 'fiddle') o.hands = [[[-.34, 1.24, .16], [-.22, 1.46, .42]], [[.34, 1.3, .12], [.1, 1.42, .34]]]; if (what === 'bass') o.hands = [[[-.44, 1.28, .12], [-.2, 1.05, .34]], [[.36, 1.5, .18], [.16, 1.7, .3]]]; if (what === 'voice') o.hands = [REST[0], [[.3, 1.2, .18], [.06, 1.46, .34]]];
      const p = player(what === 'drums' ? .35 : x, what === 'drums' ? -5.72 : z, o); p.userData.what = what; p.userData.ph = i * 1.3; p.userData.ry = 0;
      if (what === 'trumpet') trumpet(p); if (what === 'tuba') tuba(p); if (what === 'fiddle') fiddle(p, 1); if (what === 'bass') { upright(p); if (k) p.scale.setScalar(k); } if (what === 'guitar' || what === 'hat') guitar(p, what === 'hat' ? 0xe0a24a : [0x2f8ab0, 0xb3201a, 0x2c8f6a][i % 3], .58);
      if (seat) { keys(p, what === 'piano'); p.userData.ry = x < 1 ? 1.85 : -1.85; p.rotation.y = p.userData.ry; }
      if (what === 'drums') { L2.drums = true; L2.sticks = [-.4, .36].map((sx) => { const m = add(cyl(.012, .012, .42, 6), std(0xe8c890), sx, .94, .66, p); m.rotation.x = 1.3; return m; }); }
      L2.ps.push(p);
    });
    return L2;
  }
  const showL = lineup(bill.show), dayL = bill.day === bill.show ? showL : lineup(bill.day);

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
  const upG = mergeGeos([new THREE.SphereGeometry(.074, 10, 8), new THREE.CylinderGeometry(.045, .07, .3, 8).translate(0, .15, 0), new THREE.SphereGeometry(.047, 8, 6).translate(0, .3, 0)]);
  const foreG = mergeGeos([new THREE.SphereGeometry(.044, 8, 6), new THREE.CylinderGeometry(.027, .043, .27, 8).translate(0, .135, 0)]);
  const finger = (x, y, len, rot, r = .0125) => { const g = new THREE.CapsuleGeometry(r, len, 2, 5); g.translate(0, len / 2, 0); g.rotateZ(rot); return g.translate(x, y, 0); };
  const palm = () => new THREE.SphereGeometry(.05, 8, 7).scale(.9, 1.1, .5).translate(0, .045, 0);
  const openG = mergeGeos([palm(), finger(-.034, .08, .055, .2), finger(-.012, .09, .075, .06), finger(.012, .09, .07, -.06), finger(.034, .08, .055, -.22), finger(.042, .03, .06, -.95, .014)]);
  const fistG = mergeGeos([new THREE.SphereGeometry(.055, 8, 7).scale(.9, 1, .85).translate(0, .05, 0), finger(-.028, .08, .012, 0, .018), finger(0, .085, .012, 0, .018), finger(.028, .08, .012, 0, .018), finger(.035, .04, .03, .7, .015)]);
  const mk = (g, n) => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), n); m.frustumCulled = false; scene.add(m); return m; };
  // legs, hips and a bentwood chair, so nobody ends in mid-air
  const legG = mergeGeos([new THREE.CylinderGeometry(.085, .06, 1, 8).translate(0, -.5, 0)]), shoeG = new THREE.BoxGeometry(.11, .08, .25).translate(0, .04, -.05);
  const hipG = new THREE.SphereGeometry(.2, 12, 8).scale(1, .62, .78), thighG = mergeGeos([-1, 1].map((s) => new THREE.CapsuleGeometry(.085, .3, 4, 8).rotateX(Math.PI / 2).translate(s * .1, 0, -.2)));
  const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 18, r, 6);
  const chairG = mergeGeos([new THREE.CylinderGeometry(.23, .22, .04, 18).translate(0, .42, 0), ...[[-.17, .17], [.17, .17], [-.17, -.17], [.17, -.17]].map(([x, z]) => new THREE.CylinderGeometry(.02, .016, .42, 6).translate(x, .21, z)), new THREE.TorusGeometry(.18, .012, 6, 18).rotateX(Math.PI / 2).translate(0, .2, 0), tube([[-.19, .42, .19], [-.2, .72, .24], [-.13, .9, .27], [0, .95, .28], [.13, .9, .27], [.2, .72, .24], [.19, .42, .19]], .019), tube([[-.1, .42, .21], [-.11, .66, .24], [0, .78, .26], [.11, .66, .24], [.1, .42, .21]], .014)]);
  const iLeg = mk(legG, N * 2), iShoe = mk(shoeG, N * 2), iHip = mk(hipG, N), iThigh = mk(thighG, N), iChair = mk(chairG, N); iChair.material.color.set(0x6b3a20); iShoe.material.color.set(0x1c1518);
  const iT = mk(tG, N), iH = mk(hG, N), iHair = mk(hairG, N), iUp = mk(upG, N * 2), iFore = mk(foreG, N * 2), iOpen = mk(openG, N * 2), iFist = mk(fistG, N * 2); iOpen.material.side = THREE.DoubleSide;
  const people = [], col = new THREE.Color();
  const CLOTH = [0x1f4f63, 0xb5402e, 0xd9a441, 0x2d5d4c, 0x6e3550, 0xe6ded0, 0x2b3558, 0xc97a5e, 0x8a8f5a], SKIN = [0xe8b797, 0xc98a66, 0x8d5a3f, 0x5e3a2a, 0xf0c9ab], HAIR = [0x1d1311, 0x4a2a16, 0x8a4a1e, 0xc79a52, 0x2c2c33, 0x9a3324];
  for (let i = 0; i < N; i++) {
    const row = Math.floor(i / 13), x = (i % 13 - 6) * .88 + (row % 2 ? .44 : 0) + (R() - .5) * .36, z = 1.0 + row * .92 + (R() - .5) * .4;
    const seated = row < 4, lane = Math.abs(x) < .5 && row > 3;
    people.push({ x: x + (lane ? (x > 0 ? .7 : -.7) : 0), z, y: seated ? .42 : .86 + R() * .16, s: .93 + R() * .16, ph: R() * 6.3, sp: .8 + R() * .5, pose: Math.floor(R() * 8), lean: (R() - .5) * .16 });
    const shirt = CLOTH[Math.floor(R() * 9)]; iT.setColorAt(i, col.set(shirt)); const pants = [0x2c3350, 0x3b2c2c, 0x26302c, 0x4a4038, 0x1f1f28][i % 5]; iHip.setColorAt(i, col.set(pants)); iThigh.setColorAt(i, col.set(pants)); iLeg.setColorAt(i * 2, col.set(pants)); iLeg.setColorAt(i * 2 + 1, col.set(pants)); const sk = SKIN[Math.floor(R() * 5)]; iH.setColorAt(i, col.set(sk)); iHair.setColorAt(i, col.set(HAIR[Math.floor(R() * 6)]));
    [0, 1].forEach((k) => { iUp.setColorAt(i * 2 + k, col.set(shirt)); [iFore, iOpen, iFist].forEach((m) => m.setColorAt(i * 2 + k, col.set(sk))); });
  }
  const O = new THREE.Object3D(), M = new THREE.Matrix4();
  // upper arm xyz, forearm xyz, sway, bounce, fist. x is outward from the body, -z is toward the stage
  const DOWN = [.16, -1, .06, .02, -.8, -.55, 0, 0, 0], WAVE = [.5, .72, -.3, .02, 1, -.1, .14, 0, 0], HIGH = [.3, .9, -.2, .12, 1, -.1, .1, .1, 0], PUMP = [.5, .35, -.6, .05, 1, -.2, 0, .3, 1], CLAP = [.62, .55, -.4, -.62, .75, -.3, .06, 0, 0], HIP = [.75, -.65, .1, -.8, -.35, -.35, 0, 0, 1], CUP = [.35, -.6, -.5, -.1, .75, -.75, 0, .05, 1], HORN = [.65, .5, -.2, .35, .9, -.3, .1, .12, 0];
  const POSES = [[WAVE, WAVE], [PUMP, DOWN], [CLAP, CLAP], [DOWN, HIGH], [CUP, WAVE], [HIP, PUMP], [DOWN, DOWN], [HORN, CUP]];
  const u = V(0, 0, 0), f = V(0, 0, 0), e = V(0, 0, 0), UP = V(0, 1, 0), ONE = V(1, 1, 1), MIRROR = [V(-1, 1, 1), V(1, 1, 1)], Q = new THREE.Quaternion(), A = new THREE.Matrix4(), B = new THREE.Matrix4();
  function setCrowd(energy, t, walk, gap) {
    people.forEach((q, i) => {
      const beat = Math.abs(Math.sin(t * 3.1 * q.sp + q.ph)), y = q.y + beat * .13 * energy + energy * (q.y < .6 ? .4 : .03);
      const late = walk * (1 + q.ph * .25) * 9, zz = q.z + Math.max(0, late - 1.5), stand = late > 1.5 ? .45 : 0, seatY = q.y < .6;
      O.position.set(q.x + Math.sin(t * .7 + q.ph) * .04, y + (q.y < .6 ? stand : 0) + (stand ? Math.abs(Math.sin(t * 5 + q.ph)) * .04 : 0), zz); O.rotation.set(0, Math.sin(t * .4 + q.ph) * .2, q.lean + Math.sin(t * 1.5 * q.sp + q.ph) * .06 * (0.3 + energy)); O.scale.setScalar((gap && q.z > gap) || (late > 1.5 && zz > 9.2) || (walk > 0 && q.z > 7.6) ? 0 : q.s); O.updateMatrix(); iT.setMatrixAt(i, O.matrix);
      const size = O.scale.x, up2 = seatY ? clamp((O.position.y - .5) / .34) : 1;
      M.makeTranslation(0, .02, 0).premultiply(O.matrix); iHip.setMatrixAt(i, M);
      M.makeScale(1, 1, Math.max(.001, 1 - up2)).premultiply(O.matrix); iThigh.setMatrixAt(i, M);
      [-1, 1].forEach((s, k) => { const step = stand ? Math.sin(t * 5 + q.ph + k * Math.PI) * .12 : 0, lx = O.position.x + s * .1 * size, lz = O.position.z - (1 - up2) * .36 + step, ly = O.position.y + .02; A.compose(e.set(lx, ly, lz), Q.identity(), u.set(size, Math.max(.02, ly - .04), size)); iLeg.setMatrixAt(i * 2 + k, A); A.compose(e.set(lx, 0, lz), Q.identity(), u.set(size, size, size)); iShoe.setMatrixAt(i * 2 + k, A); });
      A.compose(e.set(q.x, 0, q.z + .02), Q.identity(), u.setScalar(seatY && !(gap && q.z > gap) ? 1 : 0)); iChair.setMatrixAt(i, A);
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
    [iT, iH, iHair, iUp, iFore, iOpen, iFist, iLeg, iShoe, iHip, iThigh, iChair].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  }

  /* ---------- ticket confetti ---------- */
  const CN = 260, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.17, .085), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .7 }), CN); conf.frustumCulled = false; scene.add(conf);
  const cs = []; for (let i = 0; i < CN; i++) { cs.push([(R() - .5) * 13, R(), -4 + R() * 6, R() * 6, .5 + R()]); conf.setColorAt(i, col.set([0xf2afa3, 0xe9b949, 0xa8cfb8, 0xa9c8dc, 0xfafaf5][i % 5])); }
  function setConfetti(k, t) { conf.visible = k > .001; if (!conf.visible) return; cs.forEach((c, i) => { const f = (c[1] + t * .09 * c[4]) % 1; O.position.set(c[0] + Math.sin(t + c[3]) * .4, 7.6 - f * 7.4, c[2]); O.rotation.set(t * 2 * c[4] + c[3], c[3] + t, t * 1.3); O.scale.setScalar(k); O.updateMatrix(); conf.setMatrixAt(i, O.matrix); }); conf.instanceMatrix.needsUpdate = true; }

  /* ---------- haze sheets ---------- */
  const hazeTex = tex(256, 128, (g, w, h) => { for (let i = 0; i < 70; i++) { const x = R() * w, y = h * .3 + R() * h * .4, r = 14 + R() * 34, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,235,220,.09)'); gr.addColorStop(1, 'rgba(255,235,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
  const haze = [-4.6, -1.8, 1, 3.4].map((z, i) => { const m = add(new THREE.PlaneGeometry(17, 4.6), new THREE.MeshBasicMaterial({ map: hazeTex, transparent: true, depthWrite: false, opacity: 0, color: [0xffb48a, 0xffc79a, 0xffa98c, 0xf7c9b0][i] }), 0, 2.4, z); m.renderOrder = 6; return m; });

  /* ---------- props for the rest of the day, in the same hall ---------- */
  const group = (x, y, z, p = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const chrome = std(0xc9ced2, { roughness: .28, metalness: .75 }), rubber = std(0x17151a, { roughness: .9 });
  function roadCase(x, z, w, h, d, color, label) {
    const g = group(x, 1.06, z); g.userData.x = x;
    const skin2 = std(color, { roughness: .55 }), y = .2 + h / 2;
    add(box(w, h, d), skin2, 0, y, 0, g);
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => {
      add(box(.06, h + .04, .06), chrome, a * w / 2, y, b * d / 2, g); add(box(w + .04, .06, .06), chrome, 0, y + a * h / 2, b * d / 2, g); add(box(.06, .06, d + .04), chrome, a * w / 2, y + b * h / 2, 0, g);
      const c = add(cyl(.09, .09, .07, 16), rubber, a * (w / 2 - .14), .09, b * (d / 2 - .12), g); c.rotation.z = Math.PI / 2; add(box(.1, .06, .1), chrome, a * (w / 2 - .14), .17, b * (d / 2 - .12), g);
      add(new THREE.SphereGeometry(.065, 10, 8), chrome, a * w / 2, y + h / 2, b * d / 2, g); add(new THREE.SphereGeometry(.065, 10, 8), chrome, a * w / 2, y - h / 2, b * d / 2, g);
    }));
    add(box(w + .03, .035, d + .03), chrome, 0, y + h * .14, 0, g);
    [-.27, .27].forEach((k) => { add(box(.14, .16, .02), chrome, k * w, y + h * .14, d / 2 + .012, g); add(box(.05, .1, .03), rubber, k * w, y + h * .14, d / 2 + .025, g); });
    const hd = add(new THREE.TorusGeometry(.1, .02, 8, 16, Math.PI), rubber, 0, y - h * .2, d / 2 + .02, g); hd.rotation.z = Math.PI;
    const lt = tex(256, 80, (c) => { c.fillStyle = '#f4e9a5'; c.fillRect(0, 0, 256, 80); c.fillStyle = '#1a0b18'; c.font = '800 52px "Big Shoulders",sans-serif'; c.textAlign = 'center'; c.fillText(label, 128, 58); });
    add(new THREE.PlaneGeometry(w * .42, w * .13), lam(0xffffff, { map: lt }), -w * .2, y - h * .12, d / 2 + .006, g).rotation.z = .04;
    return g;
  }
  const cases = [roadCase(-2.9, -1.5, 1.5, .8, .75, 0x2f6f8c, 'Bass amp'), roadCase(-.9, -1.75, 1.1, .6, .6, 0x8f2a20, 'Cables'), roadCase(1.1, -1.5, 1.3, 1.05, .7, 0x2b2730, 'Drums'), roadCase(3.1, -1.9, 1.2, .7, .65, 0xc88a2a, 'Mics')];
  const stacked = group(1.1, 1.06 + 1.28, -1.5); [0, 1, 2].forEach((i) => { const m = add(new THREE.TorusGeometry(.2 - i * .02, .03, 8, 26), std([0xe23b28, 0x2f8ab0, 0xf0b04a][i], { roughness: .5 }), -.3 + i * .3, .05, 0, stacked); m.rotation.x = Math.PI / 2; });
  // one cable across the stage, with its jack
  const cablePath = new THREE.CatmullRomCurve3([[-4.3, 1.14, -2.4], [-4.1, 1.09, -1.3], [-3.2, 1.1, -1.3], [-2, 1.1, -.75], [-1, 1.1, -1.4], [-.2, 1.1, -.9], [.6, 1.1, -1.3], [.35, 1.12, -1.75], [.03, 1.3, -1.92], [.02, 2.3, -1.9], [0, 2.5, -1.92]].map((q) => V(...q)));
  const cableM = add(new THREE.TubeGeometry(cablePath, 260, .013, 8), std(0xe23b28, { roughness: .45 }));
  const jack = group(0, 0, 0); add(cyl(.045, .03, .16, 12), rubber, 0, -.02, 0, jack); add(cyl(.05, .05, .16, 14), chrome, 0, .13, 0, jack); add(cyl(.026, .026, .2, 12), gold, 0, .3, 0, jack); add(new THREE.ConeGeometry(.026, .07, 12), gold, 0, .43, 0, jack);
  // microphone on its clip, big enough to look at
  const micG = group(0, 2.52, -1.95); (function () {
    add(cyl(.03, .03, .09, 12), rubber, 0, -.02, 0, micG); const body = group(0, .03, .02, micG); body.rotation.x = 1.15;
    add(cyl(.062, .036, .34, 20), std(0x2c2b31, { roughness: .4, metalness: .4 }), 0, -.02, 0, body); add(cyl(.085, .066, .06, 20), chrome, 0, .17, 0, body);
    const gt = tex(128, 128, (c) => { c.fillStyle = '#e1e5e7'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#767d82'; c.lineWidth = 2; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(i * 8, 0); c.lineTo(i * 8, 128); c.moveTo(0, i * 8); c.lineTo(128, i * 8); c.stroke(); } });
    gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(2, 1); add(new THREE.SphereGeometry(.105, 24, 18), std(0xffffff, { map: gt, roughness: .35, metalness: .5 }), 0, .26, 0, body); add(new THREE.TorusGeometry(.106, .012, 8, 28), chrome, 0, .26, 0, body).rotation.x = Math.PI / 2;
    add(box(.02, .06, .01), std(0xe23b28), 0, -.04, .052, body);
  })();
  // wedge with its meter, tipped back toward the singer's ears
  const wedge = group(1.0, 1.06, -.7); wedge.rotation.y = .3; const face = group(0, .34, 0, wedge); face.rotation.x = -.75;
  add(box(1.15, .62, .55), std(0x26242b, { roughness: .7 }), 0, 0, 0, face); add(box(1.02, .5, .01), lam(0xffffff, { map: grille }), 0, 0, .281, face);
  const coneM = add(new THREE.CylinderGeometry(.21, .1, .08, 26, 1, true), std(0x8a7060, { side: THREE.DoubleSide }), -.2, 0, .3, face); coneM.rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(.215, .026, 8, 28), rubber, -.2, 0, .33, face); const dust = add(new THREE.SphereGeometry(.075, 14, 10), std(0xb09684), -.2, 0, .29, face);
  add(box(.1, .46, .02), rubber, .36, 0, .285, face); const leds = []; for (let i = 0; i < 8; i++) leds.push(add(box(.06, .04, .02), new THREE.MeshBasicMaterial({ color: 0x5fc48a, toneMapped: false }), .36, -.19 + i * .054, .3, face));
  // ticket table at the back of the house
  const booth = group(2.2, 0, 10.6); add(box(2.4, .95, .7), lam(0xffffff, { map: apronFront }), 0, .48, 0, booth); add(box(2.6, .07, .9), barTop, 0, .98, 0, booth);
  const reel = group(-.45, 1.36, 0, booth); (function () {
    const rt = tex(256, 256, (c) => { c.fillStyle = '#f2afa3'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 22; i++) { c.strokeStyle = i % 2 ? '#d98f84' : '#e29f94'; c.lineWidth = 2; c.beginPath(); c.arc(128 + (i % 2), 128, 124 - i * 4.4, 0, 7); c.stroke(); } c.strokeStyle = '#7a2d3a'; c.lineWidth = 3; for (let i = 0; i < 18; i++) { c.beginPath(); c.moveTo(128 + Math.cos(i * .349) * 112, 128 + Math.sin(i * .349) * 112); c.lineTo(128 + Math.cos(i * .349) * 126, 128 + Math.sin(i * .349) * 126); c.stroke(); } });
    const d = add(cyl(.34, .34, .2, 40), std(0xe9a396), 0, 0, 0, reel); d.rotation.x = Math.PI / 2; [1, -1].forEach((s) => { const m = add(new THREE.CircleGeometry(.34, 40), lam(0xffffff, { map: rt, side: THREE.DoubleSide }), 0, 0, s * .102, reel); }); add(cyl(.09, .09, .24, 18), std(0xc9a36a), 0, 0, 0, reel).rotation.x = Math.PI / 2; add(cyl(.04, .04, .3, 12), rubber, 0, 0, 0, reel).rotation.x = Math.PI / 2;
  })();
  const tkit = group(0, 0, 0, booth); add(box(.06, .42, .06), chrome, -.45, 1.2, -.16, tkit); add(box(.06, .42, .06), chrome, -.45, 1.2, .16, tkit);
  const stripT = tex(512, 64, (c) => { c.fillStyle = '#f2afa3'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#7a2d3a'; c.font = '800 26px "Big Shoulders",sans-serif'; c.textAlign = 'center'; for (let i = 0; i < 4; i++) { c.fillText('ADMIT ONE', 64 + i * 128, 30); c.fillText('0447' + (i + 1), 64 + i * 128, 56); c.fillRect(i * 128, 0, 3, 64); } });
  stripT.wrapS = THREE.RepeatWrapping; (function () { const g = new THREE.PlaneGeometry(1.5, .19, 30, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u2 = P.getX(i) / 1.5 + .5; P.setXYZ(i, -.45 + u2 * 1.5, 1.7 - Math.min(1, u2 * 1.7) ** 2 * .67, P.getY(i)); } g.computeVertexNormals(); const m = add(g, lam(0xffffff, { map: stripT, side: THREE.DoubleSide }), 0, 0, 0, tkit); m.position.y = 0; })();
  (function () { add(box(.5, .16, .34), std(0x2b2730), 1.0, 1.09, -.1, booth); add(cyl(.03, .05, .3, 10), gold, -1, 1.16, -.2, booth); add(new THREE.SphereGeometry(.13, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffdfa0, toneMapped: false }), -1, 1.38, -.2, booth); })();
  // one prop on the ticket table for each house rule
  const rp = group(-.1, 1.02, .12, booth), RP = [];
  (function () {
    const card = (w, h, draw, ww, hh) => lam(0xffffff, { map: tex(ww, hh, draw) });
    const g = () => { const q = group(0, 0, 0, rp); RP.push(q); return q; };
    let q = g(); // ages: an ID card and a wristband
    const id = add(box(.74, .47, .016), [0, 0, 0, 0, 1, 0].map((f) => f ? card(1, 1, (c) => { c.fillStyle = '#dfe9ee'; c.fillRect(0, 0, 370, 236); c.fillStyle = '#24566e'; c.fillRect(0, 0, 370, 48); c.fillStyle = '#fff'; c.font = '800 34px "Big Shoulders",sans-serif'; c.fillText('PHOTO ID', 18, 37); c.fillStyle = '#b9cbd4'; c.fillRect(20, 66, 110, 146); c.fillStyle = '#8d5a3f'; c.beginPath(); c.arc(75, 118, 28, 0, 7); c.fill(); c.fillStyle = '#1d1311'; c.beginPath(); c.arc(75, 110, 30, 3.1, 6.3); c.fill(); c.fillStyle = '#b5402e'; c.beginPath(); c.ellipse(75, 212, 48, 58, 0, 3.14, 6.29); c.fill(); c.fillStyle = '#241127'; c.font = '700 27px "Big Shoulders",sans-serif'; c.fillText('Date of birth', 150, 98); c.font = '900 40px "Big Shoulders",sans-serif'; c.fillText('03 14 2001', 150, 140); c.fillStyle = '#7f9fb0'; c.fillRect(150, 166, 190, 10); c.fillRect(150, 186, 150, 10); }, 370, 236) : std(0xdfe9ee)), 0, .3, 0, q); id.rotation.x = -.16; add(cyl(.025, .025, .2, 10), chrome, 0, .1, -.12, q).rotation.x = .5; const band = add(new THREE.CylinderGeometry(.15, .15, .07, 32, 1, true), std(0xe9a020, { side: THREE.DoubleSide, roughness: .4 }), .52, .05, .12, q); band.rotation.z = .12;
    q = g(); // price: a tent card and coins
    const tent = add(box(.62, .42, .02), [0, 0, 0, 0, 1, 0].map((f) => f ? card(1, 1, (c) => { c.fillStyle = '#fff7e2'; c.fillRect(0, 0, 310, 210); c.strokeStyle = '#b3201a'; c.lineWidth = 12; c.strokeRect(12, 12, 286, 186); c.fillStyle = '#b3201a'; c.font = '900 84px "Big Shoulders",sans-serif'; c.textAlign = 'center'; c.fillText('ONE', 155, 98); c.fillText('PRICE', 155, 176); }, 310, 210) : std(0xfff7e2)), 0, .22, .06, q); tent.rotation.x = -.22; const tb = add(box(.62, .42, .02), std(0xe8dcc0), 0, .22, -.07, q); tb.rotation.x = .22; [[.48, 5], [.64, 3], [.56, 2]].forEach(([x, n], j) => { for (let i = 0; i < n; i++) add(cyl(.075, .075, .018, 26), j === 1 ? gold : chrome, x, .012 + i * .02, .1 + (j === 2 ? .17 : 0) + (i % 2) * .006, q); });
    q = g(); // changing your mind: a desk telephone
    const ph = std(0xb3201a, { roughness: .22 }); const base = add(new THREE.CylinderGeometry(.22, .36, .24, 4, 1), ph, 0, .13, 0, q); base.rotation.y = Math.PI / 4; base.scale.set(1.2, 1, .95); const dial = add(cyl(.15, .15, .03, 32), std(0xf7efe2, { roughness: .3 }), 0, .17, .19, q); dial.rotation.x = 1.08; for (let i = 0; i < 10; i++) { const a = .6 + i * .5; const h = add(cyl(.021, .021, .012, 12), rubber, 0, 0, 0, dial); h.position.set(Math.cos(a) * .105, .014, Math.sin(a) * .105); } add(cyl(.045, .045, .016, 18), gold, 0, .016, 0, dial); [-.2, .2].forEach((x) => add(box(.05, .1, .16), ph, x, .3, -.02, q)); const hs = add(new THREE.CapsuleGeometry(.045, .5, 6, 14), ph, 0, .37, -.02, q); hs.rotation.z = Math.PI / 2; [-.31, .31].forEach((x) => { const e1 = add(cyl(.075, .09, .1, 20), ph, x, .34, -.02, q); }); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, k) => V(-.36 - k * .006 + Math.cos(k * 1.25) * .025, .26 - k * .0042 + Math.sin(k * 1.25) * .025, .02 + k * .002))), 240, .008, 6), rubber, 0, 0, 0, q);
    q = g(); // access: the side door and its ramp
    add(box(.66, .9, .06), plaster, 0, .5, -.1, q); add(box(.52, .78, .04), std(0x0f5b4b, { roughness: .35 }), 0, .45, -.06, q); add(box(.2, .26, .01), new THREE.MeshBasicMaterial({ color: 0xffd488, toneMapped: false }), 0, .64, -.035, q); add(box(.08, .14, .012), chrome, .19, .42, -.034, q); add(box(1.1, .06, .3), std(0x8f8a86), 0, .03, 0, q); const rs = new THREE.Shape(); rs.moveTo(0, 0); rs.lineTo(.75, 0); rs.lineTo(0, .06); const ramp = add(new THREE.ExtrudeGeometry(rs, { depth: .5, bevelEnabled: false }), std(0xa39a94), 0, 0, 0, q); ramp.rotation.y = -Math.PI / 2; ramp.position.set(.25, 0, .15); [-.29, .29].forEach((x) => { add(cyl(.012, .012, .3, 8), chrome, x, .2, .12, q); add(cyl(.012, .012, .25, 8), chrome, x, .13, .6, q); const r2 = add(cyl(.012, .012, .5, 8), chrome, x, .3, .36, q); r2.rotation.x = Math.PI / 2 + .18; });
    q = g(); // volume: foam earplugs on a cord
    const foam = std(0xf07a2a, { roughness: .95 }), pg = new THREE.LatheGeometry([[0, 0], [.085, 0], [.088, .05], [.085, .16], [.072, .24], [.05, .29], [0, .305]].map(([x, y]) => new THREE.Vector2(x, y)), 26); [[-.2, .1, .35], [.2, .1, -.3]].forEach(([x, y, r], i) => { const m = add(pg, foam, x, 0, 0, q); m.rotation.set(.12, 0, r * .4); for (let k = 0; k < 14; k++) { const a = R() * 6.3, h = .03 + R() * .18; const d = add(new THREE.SphereGeometry(.007, 6, 5), std(0xc8581a), Math.sin(a) * .084, h, Math.cos(a) * .084, m); } }); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.2, .02, .06), V(-.3, .015, .25), V(0, .015, .36), V(.34, .015, .22), V(.2, .02, .06)]), 60, .011, 6), std(0x2f74b5), 0, 0, 0, q); const jar = add(cyl(.17, .15, .34, 26, true), std(0xeaf4f2, { roughness: .05, transparent: true, opacity: .36, side: THREE.DoubleSide }), .62, .18, -.1, q); for (let i = 0; i < 16; i++) { const m = add(pg, i % 2 ? foam : std(0xf0c431, { roughness: .95 }), .62 + (R() - .5) * .16, .03 + i * .014, -.1 + (R() - .5) * .16, q); m.scale.setScalar(.42); m.rotation.set(R() * 3, R() * 3, R() * 3); }
    q = g(); // late: an alarm clock past eight
    const bz = std(0x2c8f6a, { roughness: .25, metalness: .2 }), ck = add(cyl(.3, .3, .16, 40), bz, 0, .36, 0, q); ck.rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(.295, .03, 10, 44), gold, 0, .36, .08, q); const fc = add(new THREE.CircleGeometry(.275, 44), card(1, 1, (c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#241127'; c.font = '800 40px "Big Shoulders",sans-serif'; c.textAlign = 'center'; for (let i = 1; i < 13; i++) c.fillText(i, 128 + Math.sin(i * .5236) * 96, 142 - Math.cos(i * .5236) * 96); c.lineCap = 'round'; c.strokeStyle = '#241127'; c.lineWidth = 11; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.sin(4.28) * 52, 128 - Math.cos(4.28) * 52); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.sin(1.05) * 78, 128 - Math.cos(1.05) * 78); c.stroke(); c.fillStyle = '#b3201a'; c.beginPath(); c.arc(128, 128, 10, 0, 7); c.fill(); }, 256, 256), 0, .36, .083, q); [-.15, .15].forEach((x) => { const bell = add(new THREE.SphereGeometry(.11, 20, 10, 0, 6.3, 0, 1.57), gold, x * 1.15, .66, 0, q); bell.rotation.z = -x * 2.4; const f2 = add(cyl(.02, .028, .14, 10), gold, x * 1.2, .06, .02, q); f2.rotation.z = x * 2; }); add(cyl(.012, .012, .2, 8), gold, 0, .7, 0, q); add(new THREE.SphereGeometry(.03, 10, 8), gold, 0, .8, 0, q);
    RP.forEach((x) => x.scale.setScalar(.001));
  })();
  // the supper table
  const sup = group(0, 0, 7.2); (function () {
    const ct = tex(512, 512, (c) => { c.fillStyle = '#f7f1e6'; c.fillRect(0, 0, 512, 512); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) if ((i + j) % 2) { c.fillStyle = j % 2 ? '#d9745f' : '#e0897a'; c.fillRect(i * 32, j * 32, 32, 32); } c.globalAlpha = .1; for (let i = 0; i < 128; i++) { c.fillStyle = i % 2 ? '#fff' : '#5a1a14'; c.fillRect(i * 4, 0, 1, 512); c.fillRect(0, i * 4, 512, 1); } });
    const top = add(new THREE.CircleGeometry(1.4, 60), std(0xffffff, { map: ct, roughness: .85 }), 0, .78, 0, sup); top.rotation.x = -Math.PI / 2; const sk = add(new THREE.CylinderGeometry(1.4, 1.5, .62, 60, 1, true), std(0x7d2f28, { side: THREE.DoubleSide }), 0, .47, 0, sup);
    const gl = new THREE.MeshStandardMaterial({ color: 0xf2fbf9, roughness: .05, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide }), wineM = std(0x7a1420, { roughness: .12 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78, x = Math.cos(a) * 1.16, z = Math.sin(a) * 1.16; add(new THREE.LatheGeometry([[.001, 0], [.055, .002], [.05, .008], [.008, .016], [.006, .1], [.012, .118], [.045, .145], [.06, .185], [.058, .23], [.046, .275]].map(([r, y]) => new THREE.Vector2(r, y)), 40), gl, x, .785, z, sup); add(new THREE.LatheGeometry([[.001, .118], [.04, .146], [.055, .185], [.056, .205], [.001, .205]].map(([r, y]) => new THREE.Vector2(r, y)), 40), wineM, x, .785, z, sup); }
  })();
  const turn = group(0, .81, 0, sup), plates = []; (function () {
    const wt = tex(512, 512, (c) => { c.fillStyle = '#a86a36'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 46; i++) { c.strokeStyle = ['#8f5428', '#b9804a', '#9c6030'][i % 3]; c.lineWidth = 1 + R() * 5; c.beginPath(); c.ellipse(256 + R() * 8, 250, 4 + i * 6.2, 4 + i * 5.8, .2, 0, 7); c.stroke(); } });
    const d = add(cyl(.96, .92, .07, 60), std(0x8a5128, { roughness: .4 }), 0, 0, 0, turn); const t2 = add(new THREE.CircleGeometry(.95, 60), std(0xffffff, { map: wt, roughness: .35 }), 0, .037, 0, turn); t2.rotation.x = -Math.PI / 2;
    const china = std(0xfbfaf6, { roughness: .18 });
    for (let i = 0; i < 4; i++) {
      const a = -i * Math.PI / 2, p = group(Math.sin(a) * .58, .05, Math.cos(a) * .58, turn); plates.push(p);
      add(new THREE.LatheGeometry([[0, .004], [.2, .006], [.24, .018], [.33, .04], [.335, .046], [.32, .046], [.235, .028], [.19, .016], [0, .014]].map(([x, y]) => new THREE.Vector2(x, y)), 44), china, 0, 0, 0, p); china.side = THREE.DoubleSide;
      add(new THREE.TorusGeometry(.3, .006, 6, 44), std([0x24566e, 0xa8453f, 0x0f5b4b, 0xb3582d][i]), 0, .042, 0, p).rotation.x = Math.PI / 2;
    }
    const on = (i) => plates[i], put = (i, g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = add(g, m, x, y, z, on(i)); q.rotation.set(rx, ry, rz); return q; };
    // soup
    put(0, new THREE.LatheGeometry([[0, .01], [.16, .02], [.22, .08], [.225, .1], [.205, .1], [.15, .04]].map(([x, y]) => new THREE.Vector2(x, y)), 36), china, 0, .02, 0); put(0, cyl(.2, .19, .01, 36), std(0xe2c683, { roughness: .25 }), 0, .1, 0);
    put(0, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, k) => V(Math.cos(k * .42) * k * .004, 0, Math.sin(k * .42) * k * .004))), 100, .008, 5), std(0xfffaf0), 0, .107, 0);
    for (let k = 0; k < 9; k++) { const a = R() * 6.3, r = .03 + R() * .1; put(0, box(.03, .026, .03), std(0x7a4a25), Math.cos(a) * r, .115, Math.sin(a) * r, R(), R() * 3, R()); } for (let k = 0; k < 20; k++) { const a = R() * 6.3, r = R() * .17; put(0, cyl(.006, .006, .006, 6), std(0x5f9a3c), Math.cos(a) * r, .108, Math.sin(a) * r); }
    // whitefish, whole: head, gill, fins and a forked tail
    const fs = new THREE.Shape(); fs.moveTo(-.25, .005); fs.bezierCurveTo(-.2, .085, -.05, .1, .12, .035); fs.lineTo(.23, .1); fs.lineTo(.205, .01); fs.lineTo(.235, -.085); fs.lineTo(.12, -.025); fs.bezierCurveTo(-.04, -.085, -.2, -.07, -.25, .005);
    const fishM = std(0xe0c88e, { roughness: .3, metalness: .2 }), fishD = std(0x5f4a24, { roughness: .35, metalness: .4 }); put(1, new THREE.SphereGeometry(.15, 20, 12).scale(1.15, .16, .3), std(0xa88a4e, { roughness: .3, metalness: .25 }), -.06, .098, -.055, 0, .12, 0);
    put(1, new THREE.ExtrudeGeometry(fs, { depth: .03, bevelSize: .014, bevelThickness: .022, bevelSegments: 4, curveSegments: 20 }), fishM, 0, .05, -.02, -Math.PI / 2, 0, .12);
    const fishAt = (x, z) => [x * Math.cos(.12) + z * Math.sin(.12), z * Math.cos(.12) - x * Math.sin(.12) - .02];
    { const [x, z] = fishAt(-.2, -.02); put(1, new THREE.SphereGeometry(.02, 14, 10), std(0xfaf3dc), x, .096, z); put(1, new THREE.SphereGeometry(.011, 10, 8), rubber, x, .112, z); const [gx, gz] = fishAt(-.135, 0); put(1, new THREE.TorusGeometry(.055, .006, 6, 16, 2.4), fishD, gx, .104, gz, -Math.PI / 2, 0, -1.2); }
    for (let k = 0; k < 14; k++) { const [x, z] = fishAt(-.09 + (k % 7) * .03, k < 7 ? -.018 : .018); put(1, new THREE.TorusGeometry(.013, .0028, 4, 8, 3.1), fishD, x, .106, z, -Math.PI / 2, 0, -1.5); }
    for (let k = 0; k < 4; k++) { const [x, z] = fishAt(.15 + k * .016, -.03 + k * .02); put(1, new THREE.CapsuleGeometry(.003, .06, 2, 4), fishD, x, .1, z, Math.PI / 2, 0, 1.3 + k * .1); }
    for (let k = 0; k < 4; k++) put(1, cyl(.042, .042, .014, 20), std(0x8f1f4a, { roughness: .3 }), -.08 + k * .06, .045 + (k % 2) * .006, .155 - Math.abs(k - 1.5) * .012, .25, 0, .1);
    put(1, cyl(.05, .05, .014, 24), std(0xf1c634, { roughness: .35 }), .14, .05, -.14, .2); put(1, cyl(.04, .04, .016, 24), std(0xfdf0a6), .14, .051, -.14, .2); put(1, new THREE.SphereGeometry(.032, 12, 9), std(0xfffdf6), -.12, .05, -.16);
    // chop
    const cs2 = new THREE.Shape(); cs2.moveTo(-.04, .12); cs2.bezierCurveTo(.1, .15, .18, .06, .16, -.04); cs2.bezierCurveTo(.12, -.12, 0, -.12, -.06, -.06); cs2.bezierCurveTo(-.1, 0, -.1, .08, -.04, .12);
    put(2, new THREE.ExtrudeGeometry(cs2, { depth: .026, bevelSize: .026, bevelThickness: .012, bevelSegments: 3 }), std(0xe9cfa0, { roughness: .4 }), .02, .03, 0, -Math.PI / 2);
    put(2, new THREE.ExtrudeGeometry(cs2, { depth: .04, bevelSize: .016, bevelThickness: .016, bevelSegments: 3 }), std(0x9a5229, { roughness: .4 }), .02, .04, 0, -Math.PI / 2); for (let k = 0; k < 5; k++) put(2, new THREE.CapsuleGeometry(.006, .13, 2, 6), std(0x3a1a0c), -.03 + k * .04, .104, -.02, Math.PI / 2, 0, .35); put(2, new THREE.CapsuleGeometry(.016, .13, 3, 8), std(0xf0e6d2), -.14, .06, .02, Math.PI / 2, 0, 1.2);
    for (let k = 0; k < 6; k++) { const q = put(2, new THREE.SphereGeometry(.05, 10, 8, 0, 4), std(k % 2 ? 0xbcd58c : 0x8fb35e), -.13 + k * .05, .06, .15 - Math.abs(k - 2.5) * .014, k, k * 2, 0); q.scale.y = .7; } put(2, new THREE.SphereGeometry(.03, 10, 8), std(0xd9a42a), .18, .045, .1);
    // pie: a whole small one, crimped edge, lattice, cherries in the gaps, one slice cut out
    const crust = std(0xdc9f4c, { roughness: .5 }), crustD = std(0xb9742c, { roughness: .55 }), crustL = std(0xe8b565, { roughness: .5 }), fill = std(0xa50f22, { roughness: .18 }), CUT = 5.35;
    put(3, new THREE.CylinderGeometry(.235, .19, .085, 44, 1, false, .95, CUT), crustD, -.03, .075, 0); put(3, new THREE.CylinderGeometry(.205, .205, .02, 44, 1, false, .95, CUT), fill, -.03, .118, 0);
    for (let k = 0; k < 30; k++) { const a = .95 + k / 29 * CUT; const q = put(3, new THREE.SphereGeometry(.026, 10, 8), crust, -.03 + Math.sin(a) * .222, .124, Math.cos(a) * .222, 0, a, 0); q.scale.set(1, .8, 1.15); }
    for (let d = 0; d < 2; d++) for (let k = -2; k <= 2; k++) { const o = k * .078, half = Math.sqrt(.2 * .2 - o * o); for (let m = 0; m < 12; m++) { const u2 = -half + (m + .5) * half / 6, x = d ? u2 : o, z = d ? o : u2, a = (Math.atan2(x, z) + Math.PI * 2 - .95) % (Math.PI * 2); if (a < CUT - .06 && a > .04) put(3, box(d ? half / 6 + .012 : .044, .016, d ? .044 : half / 6 + .012), d ? crust : crustL, -.03 + x, .136 + (d ? .004 : 0), z); } }
    for (let k = 0; k < 26; k++) { const a = 1.05 + R() * (CUT - .2), r = .03 + R() * .15; put(3, new THREE.SphereGeometry(.019, 10, 8), fill, -.03 + Math.sin(a) * r, .126, Math.cos(a) * r); }
    for (let side = 0; side < 2; side++) for (let k = 0; k < 6; k++) { const a = side ? .95 + CUT : .95; put(3, new THREE.SphereGeometry(.024, 10, 8), fill, -.03 + Math.sin(a) * (.05 + k * .028), .085 + (k % 2) * .016, Math.cos(a) * (.05 + k * .028)); }
    { const van = std(0xf6e3b0, { roughness: .75 }), bump = new THREE.SphereGeometry(.07, 26, 20), P2 = bump.attributes.position; for (let k = 0; k < P2.count; k++) { const q = 1 + Math.sin(P2.getX(k) * 160) * Math.sin(P2.getY(k) * 130 + P2.getZ(k) * 150) * .035; P2.setXYZ(k, P2.getX(k) * q, P2.getY(k) * q, P2.getZ(k) * q); } bump.computeVertexNormals(); put(3, bump, van, .15, .1, .17); const sk2 = put(3, new THREE.TorusGeometry(.062, .018, 8, 22), van, .15, .065, .17, Math.PI / 2); put(3, cyl(.1, .11, .008, 26), std(0xfff0c8, { roughness: .2 }), .15, .046, .17); for (let k = 0; k < 14; k++) { const a = R() * 6.3, h = .3 + R() * 1.1; put(3, new THREE.SphereGeometry(.004, 5, 4), rubber, .15 + Math.cos(a) * Math.cos(h) * .07, .1 + Math.sin(h) * .07, .17 + Math.sin(a) * Math.cos(h) * .07); } }
    add(cyl(.14, .16, .04, 24), gold, 0, .05, 0, turn); add(cyl(.062, .055, .1, 18, true), std(0xeaf4f2, { roughness: .05, transparent: true, opacity: .4 }), 0, .115, 0, turn); add(cyl(.045, .045, .05, 18), std(0xf6ecd4), 0, .09, 0, turn);
  })();
  const flame = add(new THREE.SphereGeometry(.02, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false }), 0, .955, 0, sup); flame.scale.y = 1.6;
  (function () { // a fork, a knife and a spoon at each place
    const fl = (g, m) => { const q = new THREE.Mesh(m, chrome); g.add(q); return q; }, handle = () => new THREE.CapsuleGeometry(.008, .12, 4, 8).rotateX(Math.PI / 2).scale(1, .4, 1);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 2, at = (da) => { const g = group(Math.sin(a + da) * 1.16, .79, Math.cos(a + da) * 1.16, sup); g.rotation.y = a + da; return g; };
      let g = at(-.3); fl(g, handle()).position.z = .05; fl(g, new THREE.SphereGeometry(.02, 12, 8).scale(1, .3, 1.1)).position.z = -.035; for (let k = 0; k < 4; k++) fl(g, new THREE.CapsuleGeometry(.0028, .06, 2, 5).rotateX(Math.PI / 2)).position.set(-.014 + k * .0093, 0, -.085);
      g = at(.26); fl(g, handle()).position.z = .06; const bl = new THREE.Shape(); bl.moveTo(-.012, 0); bl.lineTo(.012, 0); bl.lineTo(.012, .1); bl.quadraticCurveTo(.01, .15, -.012, .155); fl(g, new THREE.ExtrudeGeometry(bl, { depth: .003, bevelEnabled: false }).rotateX(-Math.PI / 2)).position.z = -.005;
      g = at(.36); fl(g, handle()).position.z = .05; fl(g, new THREE.SphereGeometry(.027, 16, 10).scale(.85, .28, 1.3)).position.z = -.055;
    }
  })();
  // ghost light
  const ghost = group(0, 1.06, -1.6); add(cyl(.22, .26, .05, 24), black, 0, .03, 0, ghost); add(cyl(.02, .02, 1.5, 10), black, 0, .78, 0, ghost); add(cyl(.045, .04, .12, 12), gold, 0, 1.56, 0, ghost);
  const gbulb = add(new THREE.SphereGeometry(.1, 20, 16), new THREE.MeshBasicMaterial({ color: 0xfff0c4, toneMapped: false }), 0, 1.72, 0, ghost); gbulb.scale.y = 1.2;
  for (let i = 0; i < 4; i++) { const m = add(new THREE.TorusGeometry(.17, .008, 6, 28), gold, 0, 1.73, 0, ghost); m.rotation.y = i * Math.PI / 4; m.scale.y = 1.15; } [-.08, .08].forEach((y) => add(new THREE.TorusGeometry(.155, .008, 6, 28), gold, 0, 1.73 + y, 0, ghost).rotation.x = Math.PI / 2);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,226,160,.9)'); g.addColorStop(.25, 'rgba(255,200,120,.35)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); halo.position.set(0, 1.72, 0); halo.scale.setScalar(3.4); ghost.add(halo);
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .04, 0), V(.5, .03, .3), V(1.2, .03, -.1), V(2, .03, .4), V(3.4, .03, 0), V(6, .03, .2)]), 60, .02, 6), rubber, 0, 0, 0, ghost);

  /* ---------- the street ---------- */
  const ext = new THREE.Scene(); ext.background = tex(8, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#22406a'); g.addColorStop(.5, '#8a6a86'); g.addColorStop(.75, '#e8946a'); g.addColorStop(1, '#f6c08a'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  let mqTex; const train = group(13.5, 6.2, 0, ext), lits = [];
  (function () {
    const brick = (c1, c2) => { const t = tex(256, 256, (c) => { c.fillStyle = c2; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const k = R() * 26 - 13, v = new THREE.Color(c1); c.fillStyle = `rgb(${v.r * 255 + k},${v.g * 255 + k * .7},${v.b * 255 + k * .6})`; c.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
    const bt = brick(0xa8735f, '#7d5344'); bt.repeat.set(5, 4); const put = (g, m, x, y, z) => add(g, m, x, y, z, ext);
    put(box(14, 9, 1), lam(0xffffff, { map: bt }), 0, 4.5, -.5); put(box(14.6, .5, 1.5), plaster, 0, 9, -.4); for (let i = 0; i < 22; i++) put(box(.3, .3, .3), plaster, -7 + i * .667, 8.62, .15);
    const ped = new THREE.Shape(); ped.moveTo(-3.2, 0); ped.bezierCurveTo(-2.6, 1.9, 2.6, 1.9, 3.2, 0); put(new THREE.ExtrudeGeometry(ped, { depth: .6, bevelSize: .1, bevelThickness: .1, bevelSegments: 2 }), plaster, 0, 9.2, -.6);
    const glow = new THREE.MeshBasicMaterial({ color: 0xf5b45c, toneMapped: false }); lits.push(glow);
    const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.absarc(0, h, w, 0, Math.PI); return s; };
    [-5, -2.5, 0, 2.5, 5].forEach((x) => { put(new THREE.ExtrudeGeometry(arch(.82, 1.5), { depth: .18, bevelEnabled: false }), plaster, x, 5.6, 0); put(new THREE.ShapeGeometry(arch(.66, 1.45)), glow, x, 5.7, .2); put(box(.06, 2.1, .06), black, x, 6.6, .23); put(box(1.3, .06, .06), black, x, 6.5, .23); put(box(1.9, .16, .4), plaster, x, 5.5, .1); });
    const tile = std(0x0f5b4b, { roughness: .25 }); put(box(14.02, 3.2, .1), tile, 0, 1.6, .03); for (let i = 0; i < 28; i++) put(box(.03, 3.2, .12), std(0x0a4337), -7 + i * .52, 1.6, .03);
    const door = std(0x8a2e22, { roughness: .35 }); [-2.3, -1.15, 1.15, 2.3].forEach((x) => { put(box(1.06, 2.7, .14), door, x, 1.4, .14); put(box(.66, 1.6, .02), glow, x, 1.75, .22); put(cyl(.025, .025, .7, 8), gold, x + .4, 1.3, .28); }); put(box(5.9, .25, .3), gold, 0, 2.85, .2);
    put(cyl(.62, .62, 1.3, 24), std(0xe0a83e, { roughness: .35 }), 0, .65, .5); put(cyl(.66, .66, .08, 24), gold, 0, 1.3, .5); put(cyl(.58, .58, 1.15, 24, true), new THREE.MeshBasicMaterial({ color: 0x9a5a26, side: THREE.BackSide }), 0, 1.9, .5); put(new THREE.SphereGeometry(.09, 12, 10), glow, 0, 2.1, .3); (function () { const s2 = add(new THREE.LatheGeometry(torsoPts, 14), lam(0xb5402e), 0, 1.16, .58, ext); s2.scale.set(1.1, 1, .8); const h2 = add(new THREE.SphereGeometry(.13, 16, 12), lam(0xc98a66), 0, 1.97, .62, ext); h2.scale.y = 1.15; add(new THREE.SphereGeometry(.145, 14, 10, 0, 6.3, 0, 1.6), lam(0x2c1a14), 0, 2.0, .59, ext); })(); put(cyl(.635, .635, 1.15, 24, true), std(0xffe9c0, { roughness: .05, transparent: true, opacity: .1 }), 0, 1.9, .5); put(box(.5, .1, .25), gold, 0, 1.32, 1.06); put(cyl(.72, .62, .2, 24), gold, 0, 2.55, .5); for (let i = 0; i < 8; i++) put(box(.04, 1.15, .04), gold, Math.cos(i * .785 + .39) * .64, 1.9, .5 + Math.sin(i * .785 + .39) * .64);
    // marquee: a box over the sidewalk
    const red = std(0xb3201a, { roughness: .35 }); put(box(8.4, 1.75, 2.6), red, 0, 4.05, 1.4); put(box(8.6, .12, 2.8), gold, 0, 4.95, 1.4); put(box(8.6, .12, 2.8), gold, 0, 3.15, 1.4);
    mqTex = tex(1024, 192, () => {}); put(new THREE.PlaneGeometry(7.8, 1.46), new THREE.MeshBasicMaterial({ map: mqTex, toneMapped: false }), 0, 4.05, 2.72); const under = put(new THREE.PlaneGeometry(8.2, 2.4), new THREE.MeshBasicMaterial({ color: 0xffd68a, toneMapped: false }), 0, 3.08, 1.4); under.rotation.x = Math.PI / 2; lits.push(under.material);
    // blade sign with the name
    const bl = tex(256, 1024, (c) => { c.fillStyle = '#b3201a'; c.fillRect(0, 0, 256, 1024); c.strokeStyle = '#e9b949'; c.lineWidth = 12; c.strokeRect(10, 10, 236, 1004); c.fillStyle = '#fff3d6'; c.font = '900 118px "Big Shoulders",sans-serif'; c.textAlign = 'center'; 'QUARTER'.split('').forEach((ch, i) => c.fillText(ch, 128, 128 + i * 108)); c.font = '900 84px "Big Shoulders",sans-serif'; c.fillText('INCH', 128, 890); c.fillText('HALL', 128, 976); });
    put(box(1.5, 6, .5), red, 5.9, 6.6, 1.1); put(new THREE.PlaneGeometry(1.4, 5.8), new THREE.MeshBasicMaterial({ map: bl, toneMapped: false }), 5.9, 6.6, 1.37); [8.4, 4.8].forEach((y) => put(box(.1, .1, 1), black, 5.9, y, .4));
    const bg = new THREE.SphereGeometry(.07, 8, 6), pos = []; for (let i = 0; i < 44; i++) pos.push([-4.1 + i * .191, 4.85, 2.78], [-4.1 + i * .191, 3.25, 2.78]); for (let i = 0; i < 8; i++) pos.push([-4.12, 3.35 + i * .2, 2.78], [4.12, 3.35 + i * .2, 2.78]); for (let i = 0; i < 24; i++) pos.push([6.68, 3.75 + i * .25, 1.4], [5.12, 3.75 + i * .25, 1.4]);
    const bi = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ toneMapped: false }), pos.length); pos.forEach((q, i) => { bi.setMatrixAt(i, new THREE.Matrix4().makeTranslation(...q)); bi.setColorAt(i, col.set(0xffe2a0)); }); bi.frustumCulled = false; ext.add(bi); ext.userData.bulbs = bi;
    // the name on the pediment
    const pt = tex(1024, 256, (c) => { c.clearRect(0, 0, 1024, 256); c.fillStyle = '#7a2d24'; c.textAlign = 'center'; c.font = '900 150px "Big Shoulders",sans-serif'; c.fillText('QUARTER INCH', 512, 150); c.font = '800 74px "Big Shoulders",sans-serif'; c.fillText('HALL', 512, 226); });
    const pn = put(new THREE.PlaneGeometry(4.3, 1.08), new THREE.MeshLambertMaterial({ map: pt, transparent: true }), 0, 9.82, .12); pn.renderOrder = 2;
    // a parked car and one going by
    const car = (c1, x, z, ry) => { const g = group(x, -.27, z, ext), m = std(c1, { roughness: .25, metalness: .2 }), sh = new THREE.Shape(); g.rotation.y = ry; sh.moveTo(-2.1, .34); sh.lineTo(-2.12, .72); sh.quadraticCurveTo(-1.9, .84, -1.3, .86); sh.lineTo(-.78, 1.34); sh.quadraticCurveTo(0, 1.46, .7, 1.34); sh.lineTo(1.25, .9); sh.quadraticCurveTo(2, .84, 2.12, .66); sh.lineTo(2.1, .34); sh.lineTo(-2.1, .34); add(new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelSize: .06, bevelThickness: .08, bevelSegments: 3 }), m, 0, 0, -.75, g); const wn = new THREE.Shape(); wn.moveTo(-1.12, .9); wn.lineTo(-.72, 1.27); wn.lineTo(.62, 1.27); wn.lineTo(1.05, .92); wn.lineTo(-1.12, .9); [-.84, .84].forEach((zz) => { const w = add(new THREE.ShapeGeometry(wn), new THREE.MeshBasicMaterial({ color: 0x2c3a4c, side: THREE.DoubleSide }), 0, 0, zz, g); add(box(.07, .38, .02), m, -.06, 1.08, zz * 1.004, g); add(box(4.1, .05, .02), chrome, 0, .58, zz * 1.005, g); }); [-1.3, 1.3].forEach((wx) => [-.76, .76].forEach((wz) => { const w = add(cyl(.34, .34, .22, 24), rubber, wx, .34, wz, g); w.rotation.x = Math.PI / 2; const hb = add(cyl(.17, .17, .24, 18), chrome, wx, .34, wz, g); hb.rotation.x = Math.PI / 2; })); [-.55, .55].forEach((z2) => { add(new THREE.SphereGeometry(.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c0, toneMapped: false }), 2.1, .62, z2, g); add(box(.04, .12, .24), new THREE.MeshBasicMaterial({ color: 0xd8301f, toneMapped: false }), -2.17, .66, z2, g); }); return g; };
    car(0xc88a2a, 8.2, 7.4, Math.PI); ext.userData.cab = car(0xe0a83e, 0, 13.4, 0); add(box(.5, .2, .24), new THREE.MeshBasicMaterial({ color: 0xfff3c8, toneMapped: false }), 0, 1.55, 0, ext.userData.cab);
    for (let i = 0; i < 9; i++) put(box(.5, .012, 3.6), std(0xd8d2c8), -3.2 + i * .8, -.265, 9.4); put(cyl(.42, .42, .015, 28), std(0x2c2a30), 5.2, -.265, 11.4);
    const wet = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: tex(256, 256, (c) => { const g = c.createRadialGradient(128, 40, 0, 128, 60, 200); g.addColorStop(0, 'rgba(255,190,100,.75)'); g.addColorStop(1, 'rgba(255,140,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(R() * 256, R() * 256, 4 + R() * 40, 1 + R() * 2); } }) }); const wp = put(new THREE.PlaneGeometry(18, 13), wet, 0, -.25, 12); wp.rotation.x = -Math.PI / 2; [-9.5, 7.6].forEach((x) => { const q = put(new THREE.PlaneGeometry(5, 6), wet, x, -.245, 8.6); q.rotation.x = -Math.PI / 2; });
    // neighbours
    const nb = (x, w, h, c, d) => { const t = tex(256, 256, (g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,240,220,.4)'; g.fillRect(i * 64 + 12, j * 64 + 8, 40, 48); g.fillStyle = R() > .45 ? '#ffcf85' : '#33445c'; g.fillRect(i * 64 + 16, j * 64 + 12, 32, 40); g.fillStyle = c; g.fillRect(i * 64 + 30, j * 64 + 12, 4, 40); } for (let y = 0; y < 64; y++) { g.fillStyle = 'rgba(40,10,10,.07)'; g.fillRect(0, y * 4, 256, 1); } }); put(box(w, h, 6), lam(0xffffff, { map: t }), x, h / 2, -3 - d); put(box(w + .4, .4, 6.4), plaster, x, h, -3 - d); };
    nb(-11, 7, 7.4, '#8a5a48', 0); nb(-19, 8, 10, '#6f4a52', 1); nb(20, 7, 8, '#a67c52', 4); nb(24, 8, 12, '#7a5a5a', 2); nb(-30, 12, 14, '#5d5568', 14); nb(6, 10, 16, '#5d5568', 22); nb(-8, 9, 19, '#6a5a6c', 26); nb(20, 9, 18, '#5a5468', 24);
    const awn = std(0xe9b949); for (let i = 0; i < 7; i++) { const m = put(box(.9, .06, 1.4), i % 2 ? awn : plaster, -13.7 + i * .92, 2.9, .5); m.rotation.x = .4; }
    const gr = tex(256, 256, (c) => { c.fillStyle = '#6d6a70'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(${R() > .5 ? 255 : 0},${R() * 120},${R() * 120},.05)`; c.fillRect(R() * 256, R() * 256, 2, 2); } }); gr.wrapS = gr.wrapT = THREE.RepeatWrapping; gr.repeat.set(8, 4);
    put(box(60, .3, 6), std(0xa39a94, { map: gr }), 0, -.15, 2.5); for (let i = 0; i < 20; i++) put(box(.04, .02, 6), std(0x6f6762), -28 + i * 3, .005, 2.5); put(box(60, .24, .3), std(0xbdb3aa), 0, -.14, 5.6); const road = put(new THREE.PlaneGeometry(70, 30), lam(0x8a8490, { map: gr }), 0, -.28, 20); road.rotation.x = -Math.PI / 2; for (let i = 0; i < 10; i++) put(box(1.6, .01, .14), std(0xe0c060), -24 + i * 5, -.27, 11);
    // hydrant, lamp, bike rack
    const hy = std(0xb3201a, { roughness: .4 }); put(cyl(.16, .18, .6, 14), hy, -8, .3, 4.4); put(new THREE.SphereGeometry(.17, 14, 10), hy, -8, .62, 4.4); put(cyl(.07, .07, .56, 10), hy, -8, .42, 4.4).rotation.z = Math.PI / 2; [-9.5, 7.6].forEach((x) => { put(cyl(.07, .1, 5, 10), black, x, 2.5, 5); put(new THREE.SphereGeometry(.28, 16, 12), glow, x, 5.1, 5); }); for (let i = 0; i < 4; i++) put(new THREE.TorusGeometry(.4, .035, 8, 20, Math.PI), steel, 5.4 + i * .5, 0, 4.2).rotation.y = Math.PI / 2;
    // elevated line down the right hand side
    const iron = std(0x4b5a52, { roughness: .6, metalness: .3 }); [-18, -10, -2, 6].forEach((z) => { [12, 15].forEach((x) => { put(box(.4, 5.4, .4), iron, x, 2.7, z); put(box(.7, .3, .7), iron, x, .15, z); }); put(box(4, .6, .5), iron, 13.5, 5.2, z); }); [12, 15].forEach((x) => { put(box(.25, .8, 46), iron, x, 5.7, -6); for (let i = 0; i < 46; i++) { const m = put(box(.06, .06, 1), steel, x + (x < 13 ? -.14 : .14), 5.7, -28 + i); m.rotation.x = i % 2 ? .7 : -.7; } }); for (let i = 0; i < 60; i++) put(box(3.4, .1, .3), std(0x5c4636), 13.5, 6.12, -28 + i * .76); [12.8, 14.2].forEach((x) => put(box(.08, .1, 46), chrome, x, 6.2, -6));
    const ct = tex(512, 128, (c) => { c.fillStyle = '#cfd6d9'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#2f74b5'; c.fillRect(0, 80, 512, 12); c.fillStyle = '#c8342a'; c.fillRect(0, 94, 512, 5); for (let i = 0; i < 6; i++) { c.fillStyle = '#ffe0a0'; c.fillRect(24 + i * 82, 22, 54, 44); c.fillStyle = '#3a2f3a'; if (i % 2) { c.beginPath(); c.arc(52 + i * 82, 52, 9, 0, 7); c.fill(); c.fillRect(42 + i * 82, 56, 20, 10); } } for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(0, 102 + i * 2, 512, 1); } });
    for (let i = 0; i < 3; i++) { add(box(2.4, 2.2, 8), [0, 1].map(() => lam(0xffffff, { map: ct }))[0], 0, 1.3, i * -8.5, train); add(box(2.2, .2, 7.8), steel, 0, 2.45, i * -8.5, train); [-2.5, 2.5].forEach((z) => add(box(2, .5, 1.6), rubber, 0, .2, i * -8.5 + z, train)); } add(box(1.6, .9, .05), glow, 0, 1.6, 4.03, train);
    // people in line, each standing their own way
    const arms = [[[.3, 1.12, .1], [.14, 1.05, .28]], [[.28, 1.1, -.02], [.24, .84, .08]], [[.3, 1.1, .12], [.12, 1.42, .26]], [[.34, 1.12, 0], [.2, .92, .1]], [[.3, 1.3, .16], [.16, 1.62, .18]]];
    for (let i = 0; i < 9; i++) {
      const g = group(3.1 + i * .68 + R() * .16, 0, 2.5 + R() * .8, ext), top = lam(CLOTH[(i * 4) % 9]), leg = lam([0x23222a, 0x2c3f6b, 0x4a2f34, 0x3a3f36][i % 4]), sk = lam(SKIN[i % 5]), st2 = .1 + (i % 3) * .05; g.rotation.y = [-1.3, -.5, -1.9, .6, -1.5, -2.4, -1, -.2, -1.6][i]; g.scale.setScalar(.94 + R() * .14);
      [-1, 1].forEach((k) => { const knee = V(k * .12, .46, k * st2 * .7 + .04), ft = V(k * .15, .06, k * st2); limb(V(k * .1, .86, 0), knee, .1, .075, leg, g); limb(knee, ft, .075, .05, leg, g); add(box(.11, .08, .25), rubber, ft.x, .04, ft.z + .05, g); const [e1, w1] = arms[(i + (k > 0 ? 2 : 0)) % 5]; limb(V(k * .19, 1.36, 0), V(k * e1[0], e1[1], e1[2]), .07, .055, top, g); limb(V(k * e1[0], e1[1], e1[2]), V(k * w1[0], w1[1], w1[2]), .052, .036, top, g); add(new THREE.SphereGeometry(.05, 10, 8), sk, k * w1[0], w1[1], w1[2], g); });
      const tr = add(new THREE.CapsuleGeometry(.18, .34, 6, 14), top, 0, 1.12, 0, g); tr.scale.set(1.12, 1, .78); if (i % 3 === 0) { const ct2 = add(cyl(.2, .27, .5, 18, true), top, 0, .72, 0, g); ct2.material.side = THREE.DoubleSide; }
      const hd = group(0, 1.62, .02, g); hd.rotation.set(i % 4 === 2 ? .35 : 0, (R() - .5) * 1.2, (R() - .5) * .2); const hh = add(new THREE.SphereGeometry(.125, 18, 14), sk, 0, 0, 0, hd); hh.scale.y = 1.15; const hr = add(new THREE.SphereGeometry(.139, 16, 12, 0, 6.3, 0, 1.75), lam(HAIR[(i * 5) % 6]), 0, .02, -.02, hd); hr.rotation.x = -.45; if (i % 3 === 1) add(new THREE.CapsuleGeometry(.11, .18, 4, 10), lam(HAIR[(i * 5) % 6]), 0, -.12, -.07, hd); if (i % 4 === 3) { add(new THREE.SphereGeometry(.15, 14, 10, 0, 6.3, 0, 1.5), lam(0xd9a441), 0, .05, 0, hd); add(new THREE.SphereGeometry(.04, 8, 6), lam(0xfbf7ec), 0, .2, 0, hd); } [-1, 1].forEach((k) => add(new THREE.SphereGeometry(.016, 8, 6), rubber, k * .045, .015, .118, hd));
      if (i % 5 === 2) { const pn = add(box(.07, .13, .012), new THREE.MeshBasicMaterial({ color: 0xcfe6f2 }), .1, 1.45, .34, g); pn.rotation.x = -.5; }
    }
    ext.add(new THREE.HemisphereLight(0xb9b6e0, 0x6a4a44, 1.25)); const sun = new THREE.DirectionalLight(0xffb07a, .9); sun.position.set(-8, 6, 12); ext.add(sun); const mq = new THREE.PointLight(0xffcf8a, 16, 12, 1.4); mq.position.set(0, 2.7, 2.6); ext.add(mq);
    bake(ext, new Set([train, bi, ext.userData.cab])); bake(train, new Set()); bake(ext.userData.cab, new Set());
  })();
  function setMarquee(lines) { const c = mqTex.image.getContext('2d'); c.fillStyle = '#fffdf2'; c.fillRect(0, 0, 1024, 192); c.fillStyle = '#b8b5a4'; c.fillRect(0, 62, 1024, 3); c.fillRect(0, 126, 1024, 3); c.font = '800 56px "Big Shoulders",sans-serif'; c.textAlign = 'center'; lines.forEach((s, i) => { c.fillStyle = i ? '#17131c' : '#b3201a'; c.fillText(s, 512, 52 + i * 64, 980); }); mqTex.needsUpdate = true; }

  /* ---------- fewer draw calls: everything that never moves becomes one mesh per material ---------- */
  fixtures.forEach((x) => { bake(x.pivot, new Set([x.lens])); bake(x.root, new Set([x.root.children[2]])); });
  const acts = showL === dayL ? [showL] : [showL, dayL];
  acts.forEach((l) => l.ps.forEach((g) => { const h = g.userData.head; bake(h, new Set()); bake(g, new Set([h, ...(l.sticks || [])])); })); amps.forEach((g) => bake(g, new Set())); bake(kit, new Set(cymbals));
  cases.forEach((g) => bake(g, new Set())); bake(reel, new Set()); RP.forEach((x) => bake(x, new Set())); bake(booth, new Set([reel, rp, tkit])); plates.forEach((p) => bake(p, new Set())); bake(turn, new Set(plates)); bake(sup, new Set([turn, flame])); bake(ghost, new Set([gbulb, halo])); bake(micG, new Set()); bake(wedge, new Set([face])); bake(jack, new Set());
  bake(scene, new Set([...acts.map((l) => l.g), ...amps, kit, ...fixtures.map((x) => x.root), ...halves, ...globes, ...lampShades, ...cymbals, ...haze, drop, bulbI, conf, ...cases, stacked, cableM, jack, micG, wedge, booth, sup, ghost]));

  /* ---------- one state in, one picture out ---------- */
  let mode = 'show', target = 0, show = 0, px = 0, py = 0, tx = 0, ty = 0, intro = 0, frameNo = 0;
  let rule = 0, bare = false, onCrawl = null, crawl = 0; const levels = [.8, .35, .95, .6, .2, .7];
  const v1 = V(0, 0, 0), look = V(0, 0, 0), dir = V(0, 0, 0), q1 = new THREE.Quaternion(), down = V(0, -1, 0), warmFog = new THREE.Color(0xc98674), darkFog = new THREE.Color(0x24141f), tmp = V(0, 0, 0);
  function aim(x, ax, y, z) { dir.set(ax - x.root.position.x, y - x.root.position.y + .32, z - x.root.position.z).normalize(); x.pivot.quaternion.copy(q1.setFromUnitVectors(down, dir)); }
  function hall(s, t) {
    const { house, open, energy, hit, stageUp } = s, out = s.out;
    hemi.intensity = mix(.24, 1.9, house) + (s.fill || 0); hemi.color.setRGB(1, mix(.72, .93, house), mix(.62, .84, house));
    globes.forEach((g) => g.material.color.setRGB(mix(.34, 1, house), mix(.16, .9, house), mix(.1, .7, house)));
    lampShades.forEach((l, i) => { const k = .82 + .18 * Math.sin(t * 6 + i * 2) * Math.sin(t * 2.3 + i); l.material.color.setRGB(k, .68 * k, .34 * k); });
    if (mode === 'show') cloth.color.setHex(0xf6efe4).multiplyScalar(1 - out * .7);
    scene.fog.color.lerpColors(darkFog, warmFog, house); scene.fog.density = mix(.016, .004, house); renderer.setClearColor(scene.fog.color);
    bulbs.forEach((_, i) => { const on = (((i + Math.floor(t * 7)) % 3 === 0) ? 1 : .42) * intro * (s.bulbs === undefined ? 1 : s.bulbs); bulbI.setColorAt(i, bulbC.setRGB(on, .84 * on, .55 * on)); }); bulbI.instanceColor.needsUpdate = true;
    foot.position.set(...s.lamp[0]); foot.intensity = s.lamp[1]; foot.distance = s.lamp[2];
    if (open < .25) micG.visible = false; // closed curtain: no loose mic head shining in front of it
    setCurtain(open, t); const cur = mode === 'show' ? showL : dayL; acts.forEach((l) => { l.g.visible = l === cur && s.band && !bare; }); kit.visible = mode !== 'show' || (cur.drums && !bare); amps.forEach((g) => { g.visible = mode !== 'show' || (cur.loud && !bare); });
    wash.intensity = stageUp * (5 + energy * 2); drop.material.color.setScalar(.1 + stageUp * .5 + hit * .25 + (s.fill ? .5 : 0)); backLight.intensity = s.backL;
    const chase = Math.floor(t * 2.4 + show * 40);
    front.forEach((x, i) => {
      const on = s.front(i); x.level = mix(on * mix(1, (i + chase) % 2 ? 1 : .45, s.desk ? 0 : energy), .5 * on, hit);
      const a = t * .6 + i * .7 + show * 18, sx = mix(x.x * .6, Math.sin(a) * 3.6, energy * (1 - hit) * .8), tz = mix(-3.6, -3 + Math.cos(a * .8) * 1.4, energy);
      aim(x, mix(sx, 0, hit), 1.1, mix(tz, -2.3, hit));
    });
    back.forEach((x, i) => { const on = s.back(i), a = t * .5 + i * 1.05 + show * 22; x.level = on * (s.desk ? 1 : mix(.8, 1, Math.sin(t * 3 + i * 2) * .5 + .5)) + hit * .5; aim(x, x.x * 1.6 + Math.sin(a) * 3.2 * (1 - hit), mix(2.2 + Math.sin(a * .9) * 2.2, 5, hit), 7); });
    fixtures.forEach((x, i) => { const d = s.desk ? DESKGEL[i < 8 ? Math.floor(i * .75) : i - 8] : hit > .5 ? 0xffe6bd : energy > .2 ? GEL[(i + Math.floor(chase / 4)) % 8] : GEL[i % 8]; x.color.lerp(col.set(d), s.desk ? .3 : .06); x.mat.uniforms.c.value.copy(x.color); x.mat.uniforms.a.value = x.level * out * (i < 8 ? 1 : .5); x.mat.uniforms.t.value = t; x.pivot.children.forEach((c) => { if (c.material === x.mat) c.visible = x.level * out > .01; }); x.lens.material.color.copy(x.color).multiplyScalar(.15 + x.level * out * 1.6); });
    spots.forEach((l) => { l.intensity = front[3].level * out * 34; l.color.copy(front[3].color); });
    follow.intensity = s.follow; follow.target.position.set(Math.sin(t * .5) * .12, 2.2, -2.3);
    haze.forEach((h, i) => { h.material.opacity = s.haze; h.position.x = Math.sin(t * .08 + i * 2) * 1.6; h.position.y = 2 + i * .2 + Math.sin(t * .13 + i) * .3; });
    if (s.band) {
      const b = t * 6.2, e2 = .35 + energy * .65;
      cur.ps.forEach((p) => {
        const h = p.userData.head, w = p.userData.what, ph = p.userData.ph;
        if (w === 'drums') { h.rotation.set(.1, Math.sin(t * 1.7) * .4 * e2, Math.sin(b / 2) * .15); cur.sticks.forEach((k, i) => { k.rotation.x = 1.3 + Math.sin(b + i * Math.PI) * .5 * e2; }); return; }
        if (p.userData.ry) { h.rotation.set(.15 + Math.sin(b / 2 + ph) * .16 * e2, 0, 0); return; }
        p.rotation.y = (w === 'trumpet' ? (p.position.x > .5 ? -.75 : .75) : 0) + Math.sin(t * .7 + ph) * (w === 'trumpet' ? .03 : .16); p.position.y = Math.abs(Math.sin(b / 2 + ph)) * .025 * e2;
        if (w === 'trumpet') p.rotation.x = Math.sin(t * 1.1 + ph) * -.1 * e2; else h.rotation.set(Math.sin(b / 2 + ph) * .16 * e2, Math.sin(t * .9 + ph) * .2, 0);
      });
      cymbals.forEach((c, i) => { c.rotation.x = .25 + Math.sin(t * 9 + i) * .08 * energy; });
    }
    [iT, iH, iHair, iUp, iFore, iOpen, iFist, iLeg, iShoe, iHip, iThigh, iChair].forEach((m) => { m.visible = s.crowd > 0; });
    if (s.crowd > 0 && frameNo % 2 === 0) setCrowd(Math.max(energy, hit), t, s.walk || 0, s.gap || 0);
    setConfetti(s.confetti || 0, t);
  }
  const DESKGEL = [0xff8a3a, 0xff6a5a, 0xffd868, 0x6fbcff, 0xff8ab4, 0x8fe0a8];
  const props = (on) => { cloth.color.setHex(on === 'load' || on === 'line' || on === 'check' || on === 'ghost' ? 0x5c3c36 : 0xf6efe4); cases.forEach((c) => { c.visible = on === 'load' || on === 'line'; }); stacked.visible = on === 'load'; cableM.visible = jack.visible = on === 'line' || on === 'check'; micG.visible = true; micG.rotation.y = on === 'line' ? 0 : Math.PI + .5; micG.scale.setScalar(on === 'line' ? 1 : .62); wedge.visible = on === 'check'; booth.visible = on === 'doors' || on === 'rules'; reel.visible = tkit.visible = on === 'doors'; rp.visible = on === 'rules'; exm.visible = on !== 'rules'; sup.visible = on === 'supper'; ghost.visible = on === 'ghost'; };
  const none = () => 0;
  function showFrame(t) {
    const p = show, out = seg(p, .05, .2) * (1 - seg(p, .93, 1)), house = (1 - out) * intro, open = seg(p, .2, .42), energy = seg(p, .44, .62) * (1 - seg(p, .95, 1) * .35), hit = seg(p, .78, .86) * (1 - seg(p, .94, 1)), stageUp = seg(p, .26, .46) * (1 - seg(p, .965, 1) * .3);
    props('');
    hall({ house, out, open, energy, hit, stageUp, fill: seg(p, .95, 1) * .8, band: open > .01, crowd: 1, backL: seg(p, .34, .5) * 70 + hit * 90, follow: seg(p, .4, .46) * out * mix(34, 16, hit), haze: out * (.1 + stageUp * .16) * (1 - seg(p, .5, .78) * .6), confetti: hit * seg(p, .8, .84),
      lamp: house > .5 ? [[0, 6, 4.5], 52 * (house - .5), 22] : [[0, 1.5, .2], out * 12 * (1 - open * .65) * clamp((.5 - house) * 4), 9],
      front: (i) => seg(p, .33 + i * .014, .36 + i * .014), back: (i) => seg(p, .42 + i * .016, .45 + i * .016) }, t);
    const a = seg(p, .02, .34), c = seg(p, .42, .78), d = seg(p, .84, 1), tall = cam.aspect < 1 ? 1 : 0;
    v1.set(Math.sin(t * .12) * .18 + px * .7 + Math.sin(p * 9) * .7 * c, mix(mix(3.5, 3.2, a), 2.85, c) + py * .25 + d * .8, mix(mix(13.6, 11.6, a), 6.6, c) + d * 2.4);
    look.set(px * .3, mix(mix(3.5, 3.35, a), 2.95, c) + tall * .9, -3);
    cam.position.copy(v1); cam.lookAt(look); cam.rotation.z += Math.sin(t * .5) * .004 + Math.sin(p * 20) * .012 * energy;
  }
  // camera stops through the day: position, target
  const STOPS = [[0, [-.6, 2.7, 3.2], [.1, 1.75, -2]], [.17, [.9, 2.35, 2.4], [.3, 1.8, -2]], [.24, [1.05, 2.75, -.75], [0, 2.5, -1.95]], [.38, [.75, 2.7, -.6], [0, 2.5, -1.95]], [.46, [2.2, 2.45, 2.9], [-.1, 1.9, -2.6]], [.61, [1.4, 2.5, 3.1], [-.1, 1.9, -2.6]], [.67, [2.3, 1.9, 12.9], [1.75, 1.15, 9.4]], [.8, [1.9, 2.0, 13.1], [1.6, 1.25, 9.2]], [.88, [0, 3.1, 12.6], [0, 3.1, -3]], [1.02, [0, 3.1, 12.2], [0, 3.1, -3]], [1.16, [1.0, 2.5, 10.1], [0, .9, 6.5]], [1.72, [-.7, 2.5, 10.1], [0, .9, 6.5]], [1.8, [.1, 2.2, 9.7], [0, .86, 6.4]], [2.06, [0, 2.15, 9.6], [0, .86, 6.4]], [2.2, [0, 3.0, 11.8], [0, 1.5, -3]], [2.79, [0, 2.9, 10.8], [0, 1.5, -3]], [2.93, [2.1, 1.62, 12.9], [2.1, 1.3, 10.6]], [4, [2.1, 1.58, 12.75], [2.1, 1.3, 10.6]]];
  function follow2(list, s) { let i = 0; while (i < list.length - 2 && s > list[i + 1][0]) i++; const k = seg(s, list[i][0], list[i + 1][0]); v1.set(...list[i][1]).lerp(tmp.set(...list[i + 1][1]), k); look.set(...list[i][2]).lerp(tmp.set(...list[i + 1][2]), k); }
  function insideFrame(t) {
    const s = show, on = s < .2 ? 'load' : s < .42 ? 'line' : s < .62 ? 'check' : s < .84 ? 'doors' : s > 1.06 && s < 2.12 ? 'supper' : s > 2.83 ? 'rules' : '';
    props(on);
    cases.forEach((c, i) => { const k = seg(s, -.12 + i * .03, .08 + i * .04) ; c.position.x = c.userData.x + (1 - k) * (i < 2 ? -4 : 4) + (on === 'line' ? (i < 2 ? -2.6 : 2.6) : 0); c.rotation.y = (1 - k) * .6 + Math.sin(i * 3) * .12; });
    stacked.position.x = cases[2].position.x;
    if (cableM.visible) { const k = clamp((s - .2) / .16) * .995 + .004, n = Math.floor(k * 260); cableM.geometry.setDrawRange(0, n * 8 * 6); cablePath.getPointAt(k, tmp); jack.position.copy(tmp); cablePath.getTangentAt(k, dir); jack.quaternion.setFromUnitVectors(UP, dir); jack.visible = k < .97; }
    if (wedge.visible) { const b = Math.abs(Math.sin(t * 6)); dust.position.z = .29 + b * .05; leds.forEach((l, i) => { const lit = i < 3 + b * 5; l.material.color.set(lit ? (i > 6 ? 0xff4a30 : i > 4 ? 0xffb84a : 0x6fe09a) : 0x1c2a22); }); }
    reel.rotation.z = -s * 26; turn.rotation.y = mix(.3, 0, seg(s, 1, 1.1)) + [1, 2, 3].reduce((n, k) => n + seg(s, 1 + k * .22, 1.12 + k * .22), 0) * Math.PI / 2; flame.scale.y = 1.6 + Math.sin(t * 11) * .3;
    const deskOn = seg(s, 2.04, 2.2) * (1 - seg(s, 2.86, 2.98)), day = 1 - seg(s, .84, .98), house = on === 'supper' ? .8 * (1 - deskOn * .9) : on === 'rules' ? .85 * (1 - deskOn) : (1 - .93 * seg(s, .8, .85)) * (1 - deskOn * .96) , out = deskOn, open = s < .64 ? 1 : s < 1.06 ? 1 - seg(s, .64, .7) : seg(s, 2.01, 2.06);
    hall({ house: clamp(house), out: deskOn, open, energy: on === 'check' ? .5 : deskOn * .3, hit: 0, stageUp: Math.max(deskOn * .7, on === 'rules' ? .45 : 0), fill: s < .62 ? .55 : 0, band: on === 'check' || on === 'rules' || (deskOn > 0 && open > .02), crowd: s > .6 && on !== 'supper' && s < 2 ? 1 : deskOn > 0 || on === 'supper' ? 1 : 0, walk: s < .9 ? 1 - seg(s, .62, .84) : 0, gap: on === 'supper' ? 4.4 : on === 'rules' ? 8.4 : 0, backL: deskOn * 40, follow: on === 'supper' ? 26 * (1 - deskOn) : deskOn * 16, haze: deskOn * .16, bulbs: s < .62 ? .25 : 1, desk: deskOn > 0,
      lamp: on === 'rules' ? [[2.0, 2.6, 12], 7, 6] : on === 'supper' ? [[.2, 2.1, 7.3], 7, 6] : on === 'load' || on === 'line' || on === 'check' ? [[1.5, 4.6, 1.6], 26, 16] : s > .84 && s < 1.07 ? [[0, 1.5, .2], 13, 9] : [[0, 6, 4.5], 24 * house, 22], front: (i) => levels[Math.floor(i * .75)] * deskOn, back: (i) => levels[i] * deskOn }, t);
    if (rp.visible) RP.forEach((x, i) => { const k = x.scale.x + ((i === rule ? 1 : .001) - x.scale.x) * .22; x.scale.setScalar(k); x.visible = k > .02; x.rotation.y = Math.sin(t * .5) * .16 + (1 - k) * 2; });
    follow2(STOPS, s); v1.x += px * .25 + Math.sin(t * .2) * .05; v1.y += py * .1;
    if (cam.aspect < 1) { v1.lerp(look, s > 1.1 && s < 2.1 ? -.02 : s > 2.85 ? .16 : s > .2 && s < .42 ? -.12 : s < .62 ? -.04 : 0); const k = seg(s, 1.02, 1.14) * (1 - seg(s, 2.06, 2.18)); look.y = mix(look.y, .62, k); look.z = mix(look.z, 7, k); v1.y = mix(v1.y, 2.6, k); }
    cam.position.copy(v1); cam.lookAt(look);
  }
  const EXT = [[0, [-2.4, 2.4, 25], [0, 4.9, 0]], [.5, [1.2, 2, 22], [0, 4.7, 0]], [1, [.4, 2.1, 20.8], [0, 4.5, 0]]];
  function outFrame(t) {
    const s = show;
    if (s < 1) {
      ext.userData.cab.position.x = mix(-22, 24, (t * .06 + s * .8) % 1); train.position.z = mix(-60, 46, (t * .05 + s * 1.6) % 1); ext.userData.bulbs && [...Array(ext.userData.bulbs.count).keys()].forEach((i) => { const k = (i + Math.floor(t * 6)) % 3 ? .55 : 1; ext.userData.bulbs.setColorAt(i, bulbC.setRGB(k, .84 * k, .55 * k)); }); ext.userData.bulbs.instanceColor.needsUpdate = true;
      follow2(EXT, s); v1.x += px * .5; v1.y += py * .2; if (cam.aspect < 1) { v1.x = .4; v1.z -= 3 - s * 1.5; look.x = .9; } cam.position.copy(v1); cam.lookAt(look); return ext;
    }
    props('ghost'); micG.visible = false;
    hall({ house: 0, out: 0, open: 1, energy: 0, hit: 0, stageUp: .16, band: false, crowd: 0, backL: 0, follow: 0, haze: .08, bulbs: 0, lamp: [[0, 2.8, -1.3], 22 + Math.sin(t * 9) * Math.sin(t * 3.3) * 1.4, 22], front: none, back: none }, t);
    const k = seg(s, 1, 2); cam.position.set(px * .6 + mix(1.2, 0, k), mix(2, 2.7, k) + py * .2, mix(3, cam.aspect < 1 ? 5.6 : 7.6, k)); cam.lookAt(0, mix(2.5, cam.aspect < 1 ? 2 : 2.7, k), -2.2); return scene;
  }
  function frame(t) {
    frameNo++; px += (tx - px) * .05; py += (ty - py) * .05;
    let sc = scene; if (mode === 'show') showFrame(t); else if (mode === 'inside') insideFrame(t); else sc = outFrame(t);
    slide(mode === 'inside' ? (1 - seg(show, 2.06, 2.2)) * mix(1, -1.4, seg(show, .98, 1.14)) - seg(show, 2.8, 2.94) * 1.45 : mode === 'out' ? 1 - seg(show, .97, 1.03) : 1);
    renderer.render(sc, cam);
  }
  let size = [1, 1, [0, 0], false];
  function slide(k) { const [w, h, sh, tall] = size; cam.setViewOffset(w, h, tall ? 0 : w * sh[0] * k, tall ? h * sh[1] : 0, w, h); }
  function resize() {
    const host = canvas.parentNode, w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; const tall = cam.aspect < 1, hf = tall ? 46 : mode === 'show' ? 70 : 60;
    cam.fov = clamp(2 * Math.atan(Math.tan(hf * Math.PI / 360) / cam.aspect) * 180 / Math.PI, 34, tall ? 78 : 52);
    // the sign or the paper sits on the left (or, on a phone, at one end), so the picture moves over
    const shift = { show: [-.135, .0], inside: [-.15, .19], out: [-.18, .13] }[mode];
    size = [w, h, shift, tall]; cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  let running = false, raf = 0; const t0 = performance.now();
  // slow machine: draw fewer pixels rather than fewer frames
  let last = 0, slow = 0, ratio = renderer.getPixelRatio();
  function watch(n) { crawl = n - last > 130 && n - last < 1500 ? crawl + 1 : Math.max(0, crawl - 2); if (crawl > 25 && onCrawl) { crawl = 0; onCrawl(); return; } if (n - last > 26 && n - last < 400) slow++; else slow = Math.max(0, slow - 1); last = n; if (slow > 60 && ratio > 0.9) { slow = 0; ratio *= 0.75; renderer.setPixelRatio(ratio); resize(); } }
  function loop() { if (!running || renderer.getContext().isContextLost()) return; watch(performance.now()); show += (target - show) * .14; intro = Math.min(1, .55 + (performance.now() - t0) / 1600); frame((performance.now() - t0) / 1000 + 3); raf = requestAnimationFrame(loop); }
  resize();
  return {
    levels, setMarquee, setRule(n, now) { rule = n; if (now) RP.forEach((x, i) => x.scale.setScalar(i === n ? 1 : .001)); },
    mount(m, host) { if (host !== canvas.parentNode) host.prepend(canvas); if (m !== mode) { mode = m; show = target; } resize(); },
    setShow(p, jump) { target = p; if (jump) show = p; },
    pointer(x, y) { tx = x; ty = y; },
    onCrawl(f) { onCrawl = f; },
    kill() { this.run(false); removeEventListener('resize', resize); renderer.dispose(); },
    // the next two are used by tools/stills.py
    bare(on) { bare = on; }, project(x, y, z) { const q = new THREE.Vector3(x, y, z).project(cam); return [(q.x + 1) * 50, (1 - q.y) * 50]; },
    run(on) { if (on === running) return; running = on; if (on) loop(); else cancelAnimationFrame(raf); },
    still(m, host, p) { this.mount(m, host); show = target = p; intro = 1; frameNo = 1; setCrowd(0, 3, 0, 0); frame(3.6); frame(3.6); frame(3.6); return canvas; }
  };
}
