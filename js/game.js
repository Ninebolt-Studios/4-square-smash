/* Four Square Smash: first-person four square by Ninebolt Studios */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if (isTouch) document.body.classList.add('touch');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const approach = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const hex = c => '#' + c.toString(16).padStart(6, '0');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- save ---------- */
const SAVE = Object.assign({ coins: 0, color: 0, ball: 'classic', balls: ['classic'], wins: 0, games: 0, name: '', diff: 'normal', park: 'school', tutDone: false }, JSON.parse(localStorage.getItem('foursquare') || '{}'));
SAVE.set = Object.assign({ vol: 1, sens: 1, assist: isTouch, tsize: 1, gfx: 'high', invert: false }, SAVE.set || {});
const save = () => { try { localStorage.setItem('foursquare', JSON.stringify(SAVE)); } catch (e) {} try { cloudSoon(); } catch (e) {} };

/* ---------- content ---------- */
const COLORS = [0xff5a5f, 0xffc93c, 0x2ad4c8, 0x6fb7ff, 0xb67bff, 0x7ee36b, 0xff8fd0, 0xff9a3c, 0xf4f1e8, 0x4a5070, 0x00b894, 0xd63031, 0x6c5ce7, 0xfdcb6e, 0x8e5a3c, 0x1e272e];
const BALLS = {
  classic: { n: 'Classic red', c: 0xd8343c, p: 0 }, sky: { n: 'Sky blue', c: 0x3a8ff0, p: 200 }, lime: { n: 'Lime', c: 0x8fe33a, p: 300 },
  beach: { n: 'Beach ball', c: 0xffffff, stripes: [0xff5a5f, 0xffc93c, 0x2ad4c8], p: 600 }, gold: { n: 'Gold', c: 0xffc93c, metal: true, p: 1500 }, glow: { n: 'Neon glow', c: 0x46e0ff, glow: true, p: 2000 },
  hoops: { n: 'Hoops', c: 0xff7a1a, p: 400 }, gum: { n: 'Bubblegum', c: 0xff8fd0, p: 450 }, melon: { n: 'Watermelon', c: 0x2e9e4a, stripes: [0x9be36b], p: 700 },
  rainbow: { n: 'Rainbow', c: 0xff5a5f, stripes: [0xff9a3c, 0xffc93c, 0x7ee36b, 0x2ad4c8, 0x6c5ce7], p: 1200 }, midnight: { n: 'Midnight', c: 0x1e2a4a, metal: true, p: 1800 },
  lava: { n: 'Lava', c: 0xff4a1a, glow: true, p: 2600 }, ice: { n: 'Ice', c: 0xbfeaff, glow: true, p: 2600 },
  // playtime rewards: free once you've played this long (seconds)
  comet: { n: 'Comet', c: 0xf4f9ff, glow: true, play: 1800 }, galaxy: { n: 'Galaxy', c: 0x3a1a7a, stripes: [0x6c5ce7, 0x14102a], play: 7200 },
  diamond: { n: 'Diamond', c: 0x9ff0ff, glow: true, metal: true, play: 18000 }, sun: { n: 'Sun', c: 0xffd23f, glow: true, play: 43200 },
  // 🎄 free during the Christmas event, yours to keep
  xmas: { n: 'Ornament 🎄', c: 0xd8262e, stripes: [0xffc93c, 0x1e8a3a, 0xffc93c], xmas: true },
  ny27: { n: 'Midnight 🎆', c: 0x15161c, stripes: [0xffc93c, 0xf4f1e8, 0xffc93c], ny: true },
};
const DIFFS = { easy: { n: 'Easy', d: 'Chill bots', err: 0.3, speed: 3.4, react: 0.32, smash: 0.05 }, normal: { n: 'Normal', d: 'Fair fight', err: 0.17, speed: 4.1, react: 0.2, smash: 0.18 }, hard: { n: 'Hard', d: 'Playground legends', err: 0.08, speed: 4.7, react: 0.1, smash: 0.35 } };
const PARKS = {
  school: { n: 'Schoolyard', d: 'Sunny recess', skyTop: 0x4a9ae8, skyHor: 0xd8efff, fog: 0xcfe6f5, ground: '#5a5d66', sun: 1.5, hemi: 0.75, sunCol: 0xfff3dd },
  sunset: { n: 'Sunset Park', d: 'Golden hour', skyTop: 0x3a2a6a, skyHor: 0xffa060, fog: 0xe0a080, ground: '#5d5452', sun: 1.2, hemi: 0.55, sunCol: 0xffc08a },
  roof: { n: 'Rooftop Court', d: 'City lights at night', skyTop: 0x060a1c, skyHor: 0x2a2a5a, fog: 0x14163a, ground: '#3a3c48', sun: 0.45, hemi: 0.5, sunCol: 0xb9c8ff, night: true },
  beach: { n: 'Beach Boardwalk', d: 'Ocean breeze and palm trees', skyTop: 0x2a8ae8, skyHor: 0xbfe8ff, fog: 0xc8ecff, ground: '#b9a684', sun: 1.6, hemi: 0.8, sunCol: 0xfff0d0 },
};
const SQN = ['JOKER', 'JACK', 'QUEEN', 'KING'], SQICO = ['🃏', '🛡️', '👸', '👑'], SQCOL = [0xff5a5f, 0x2ad4c8, 0xb67bff, 0xffc93c];
const HALF = 4, SQC = [[2, 2], [-2, 2], [-2, -2], [2, -2]];
const RIVALS = ['Max', 'Zoe', 'Leo', 'Mia', 'Sam', 'Ava', 'Kai', 'Lily', 'Finn', 'Ruby', 'Theo', 'Ivy', 'Jax', 'Nora'];
const sqAt = (x, z) => (Math.abs(x) > HALF || Math.abs(z) > HALF) ? -1 : x >= 0 ? (z >= 0 ? 0 : 3) : (z >= 0 ? 1 : 2);
const homeOf = r => [SQC[r][0] * 1.42, SQC[r][1] * 1.42];

/* ---------- renderer ---------- */
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 600);
const hemi = new THREE.HemisphereLight(0xffffff, 0x556070, 0.75); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-14, 26, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006;
{ const c = sun.shadow.camera; c.left = c.bottom = -16; c.right = c.top = 16; c.near = 1; c.far = 80; } scene.add(sun); scene.add(sun.target);
scene.add(camera);
const gfxHi = () => SAVE.set.gfx !== 'fast';
function resize() { const dpr = Math.min(window.devicePixelRatio || 1, gfxHi() ? (isTouch ? 1.6 : 2) : 1); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.shadowMap.enabled = gfxHi(); }
addEventListener('resize', resize); resize();
const col = c => new THREE.Color(c).convertSRGBToLinear();
const loadJs = src => new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = src; sc.async = true; sc.onload = ok; sc.onerror = () => no(new Error('load')); document.head.appendChild(sc); });
function canvasTex(w, h, fn, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; }
const GLOW = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

/* ---------- particles ---------- */
function makePool(n, color, size, grav, drag, additive) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), ca = new Float32Array(n * 3), vel = new Float32Array(n * 3), life = new Float32Array(n), max = new Float32Array(n), c = new THREE.Color(color);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: GLOW, vertexColors: true, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending })); pts.frustumCulled = false; scene.add(pts);
  let head = 0, alive = 1; for (let i = 0; i < n; i++) pos[i * 3 + 1] = -999;
  return {
    emit(x, y, z, vx, vy, vz, l) { const i = head; head = (head + 1) % n; pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); life[i] = max[i] = l; alive = 1; },
    update(dt) { if (!alive) return; let any = 0; const dr = Math.exp(-drag * dt);
      for (let i = 0, o = 0; i < n; i++, o += 3) { if (life[i] <= 0) continue; life[i] -= dt; if (life[i] <= 0) { pos[o + 1] = -999; ca[o] = ca[o + 1] = ca[o + 2] = 0; continue; } any = 1;
        vel[o] *= dr; vel[o + 2] *= dr; vel[o + 1] = vel[o + 1] * dr - grav * dt; pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += vel[o + 2] * dt; const k = additive ? life[i] / max[i] : 1; ca[o] = c.r * k; ca[o + 1] = c.g * k; ca[o + 2] = c.b * k; }
      alive = any; geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; },
    clear() { life.fill(0); ca.fill(0); for (let i = 0; i < n; i++) pos[i * 3 + 1] = -999; alive = 1; }
  };
}
const dust = makePool(isTouch ? 120 : 220, 0xd8d2c4, 0.5, -0.3, 2.4, false), sparks = makePool(200, 0xffd86a, 0.35, 9, 0.8, true);
function burst(pool, x, y, z, n, sp, up, l) { for (let k = 0; k < n; k++) pool.emit(x, y, z, (Math.random() - .5) * sp, Math.random() * up, (Math.random() - .5) * sp, l * (0.6 + Math.random() * 0.6)); }

/* ---------- static mesh merging (performance) ---------- */
function concatGeo(gs) { const out = new THREE.BufferGeometry(); for (const name of ['position', 'normal', 'uv']) { if (!gs.every(g => g.attributes[name])) continue; const size = gs[0].attributes[name].itemSize; let n = 0; for (const g of gs) n += g.attributes[name].array.length; const arr = new Float32Array(n); let off = 0; for (const g of gs) { arr.set(g.attributes[name].array, off); off += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(arr, size)); } out.computeBoundingSphere(); return out; }
function mergeStatic(root) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map(), skip = new Set();
  root.traverse(o => { if (o.userData.keep) o.traverse(c => skip.add(c)); });
  root.traverse(o => { if (o === root || !o.isMesh || o.isInstancedMesh || skip.has(o) || Array.isArray(o.material) || o.material.transparent || !o.geometry.attributes.normal) return; const key = o.material.uuid + '|' + (o.geometry.attributes.uv ? 1 : 0) + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0); if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(o); });
  for (const list of buckets.values()) { if (list.length < 2) continue; const parts = list.map(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); return g; });
    const m = new THREE.Mesh(concatGeo(parts), list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; root.add(m); for (const o of list) o.parent.remove(o); parts.forEach(g => g.dispose()); }
}

/* ---------- the playground ---------- */
const world = new THREE.Group(); scene.add(world);
/* ---------- 🎄 Christmas event (Dec 14 – Jan 2, Central time): falling snow, decorated trees with presents, and a free holiday item that stays yours ---------- */
const XMAS = (() => { try { const q = new URLSearchParams(location.search).get('xmas'); if (q) return q === '1'; } catch (e) {} const d = new Date(Date.now() - 6 * 3600e3), m = d.getUTCMonth(), day = d.getUTCDate(); return (m === 11 && day >= 14) || (m === 0 && day <= 2); })();
const XM = (() => {
  const lit = [0xff3a4a, 0x3aff6a, 0xffd23f, 0x3ac8ff].map(c => new THREE.MeshBasicMaterial({ color: c })), base = lit.map(m => m.color.clone());
  const green = new THREE.MeshStandardMaterial({ color: 0x1e6a34, roughness: 0.85 }), trunk = new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.9 }), star = new THREE.MeshBasicMaterial({ color: 0xffe36a });
  const gift = [0xd02a2a, 0x2a8a3a, 0x3a6ad0, 0xf4f1e8, 0xb06aff].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })), ribbon = new THREE.MeshStandardMaterial({ color: 0xffc93c, roughness: 0.4, metalness: 0.4 });
  const snowM = new THREE.MeshStandardMaterial({ color: 0xf6f9ff, roughness: 0.8 }), coal = new THREE.MeshStandardMaterial({ color: 0x15161c }), carrot = new THREE.MeshStandardMaterial({ color: 0xff7a1a });
  const G = { cone: new THREE.ConeGeometry(1, 1, 9), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), orb: new THREE.SphereGeometry(1, 8, 6), ball: new THREE.SphereGeometry(1, 14, 10), box: new THREE.BoxGeometry(1, 1, 1), star: new THREE.OctahedronGeometry(1, 0) };
  const add = (g, geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); g.add(o); return o; };
  // a decorated tree with lights, a star and presents; s = scale (1 is about 6 units tall)
  function tree(s = 1, gifts = true) {
    const g = new THREE.Group(); add(g, G.cyl, trunk, 0, 0.4 * s, 0, 0.25 * s, 0.8 * s, 0.25 * s);
    for (let k = 0; k < 3; k++) { const r = (1.5 - k * 0.38) * s, h = 1.7 * s, y = (0.8 + k * 0.95) * s; add(g, G.cone, green, 0, y + h / 2, 0, r, h, r).castShadow = true;
      const n = 8 - k * 2; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + k; add(g, G.orb, lit[(i + k) % 4], Math.cos(a) * r * 0.72, y + h * 0.28, Math.sin(a) * r * 0.72, 0.1 * s); } }
    add(g, G.star, star, 0, 4.4 * s, 0, 0.26 * s, 0.34 * s, 0.12 * s).userData.spin = 1;
    if (gifts) for (let i = 0; i < 3; i++) { const w = (0.42 + (i % 2) * 0.2) * s, a = i * 2.1 + 0.5, b = new THREE.Group(); add(b, G.box, gift[(i * 2 + (s * 10 | 0)) % gift.length], 0, 0, 0, w);
      add(b, G.box, ribbon, 0, 0, 0, w * 1.03, w * 1.03, w * 0.18); add(b, G.box, ribbon, 0, 0, 0, w * 0.18, w * 1.03, w * 1.03); b.position.set(Math.cos(a) * 1.55 * s, w / 2, Math.sin(a) * 1.55 * s); b.rotation.y = a; g.add(b); }
    return g;
  }
  function snowman(s = 1) {
    const g = new THREE.Group(); add(g, G.ball, snowM, 0, 0.6 * s, 0, 0.6 * s).castShadow = true; add(g, G.ball, snowM, 0, 1.45 * s, 0, 0.42 * s); add(g, G.ball, snowM, 0, 2.1 * s, 0, 0.3 * s);
    for (const x of [-0.1, 0.1]) add(g, G.orb, coal, x * s, 2.18 * s, 0.26 * s, 0.04 * s); const n = add(g, G.cone, carrot, 0, 2.1 * s, 0.38 * s, 0.05 * s, 0.24 * s, 0.05 * s); n.rotation.x = Math.PI / 2;
    add(g, G.cyl, coal, 0, 2.42 * s, 0, 0.2 * s, 0.26 * s, 0.2 * s); add(g, G.cyl, coal, 0, 2.3 * s, 0, 0.32 * s, 0.03 * s, 0.32 * s); add(g, G.cyl, lit[0], 0, 1.78 * s, 0, 0.3 * s, 0.07 * s, 0.3 * s);
    return g;
  }
  // a present on its own (s = size)
  function present(s = 1, i = 0) { const b = new THREE.Group(); add(b, G.box, gift[i % gift.length], 0, s / 2, 0, s); add(b, G.box, ribbon, 0, s / 2, 0, s * 1.03, s * 1.03, s * 0.18); add(b, G.box, ribbon, 0, s / 2, 0, s * 0.18, s * 1.03, s * 1.03); return b; }
  // falling snow that wraps around the camera (in world space, so it doesn't move with you)
  let snow = null;
  function addSnow(range = 45, n = 1400, size = 0.3) {
    if (snow || typeof GLOW === 'undefined') return; const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() * 2 - 1) * range; p[i * 3 + 1] = Math.random() * range; p[i * 3 + 2] = (Math.random() * 2 - 1) * range; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    snow = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: GLOW, transparent: true, depthWrite: false, color: 0xffffff, opacity: 0.9 })); snow.frustumCulled = false; snow.userData.r = range; scene.add(snow);
  }
  let t = 0;
  function tick(dt, cam) {
    t += dt; lit.forEach((m, i) => m.color.copy(base[i]).multiplyScalar(0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.7))));
    if (!snow || !cam) return; const a = snow.geometry.attributes.position.array, r = snow.userData.r, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, r2 = r * 2;
    for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * (1.6 + (i % 7) * 0.25); a[i] += Math.sin(t * 0.8 + i) * dt * 0.5;
      if (a[i + 1] < cy - r * 0.5) a[i + 1] += r; else if (a[i + 1] > cy + r * 0.5) a[i + 1] -= r;
      if (a[i] < cx - r) a[i] += r2; else if (a[i] > cx + r) a[i] -= r2; if (a[i + 2] < cz - r) a[i + 2] += r2; else if (a[i + 2] > cz + r) a[i + 2] -= r2; }
    snow.geometry.attributes.position.needsUpdate = true;
  }
  return { tree, snowman, present, addSnow, tick, lit };
})();
// 🎆 New Year event: Dec 31 – Jan 2 (Central). ?ny=1 / ?ny=0 to force.
const NY = (() => { try { const q = new URLSearchParams(location.search).get('ny'); if (q) return q === '1'; } catch (e) {} const d = new Date(Date.now() - 6 * 3600e3), m = d.getUTCMonth(), day = d.getUTCDate(); return (m === 11 && day === 31) || (m === 0 && day <= 2); })();
const FW = (() => {
  const MAX = 1800, rp = new Float32Array(MAX * 3), pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3), base = new Float32Array(MAX * 3), life = new Float32Array(MAX), life0 = new Float32Array(MAX);
  for (let i = 0; i < MAX; i++) pos[i * 3 + 1] = -1e5;
  const PAL = [[1, 0.12, 0.22], [1, 0.72, 0.05], [0.15, 0.65, 1], [0.2, 1, 0.3], [0.75, 0.25, 1], [1, 0.4, 0.05], [1, 0.2, 0.75]];
  let pts = null, geo = null, head = 0, next = 0.6, R = 60, H = 40, S = 1, rockets = [], el = null, elT = 0, ctx = null;
  const take = () => { const i = head; head = (head + 1) % MAX; return i; };
  function spawn(x, y, z, vx, vy, vz, c, l) { const i = take(), j = i * 3; rp[j] = x; rp[j + 1] = y; rp[j + 2] = z; vel[j] = vx; vel[j + 1] = vy; vel[j + 2] = vz; base[j] = c[0]; base[j + 1] = c[1]; base[j + 2] = c[2]; life[i] = life0[i] = l; return i; }
  function boom(x, y, z) {
    const c = PAL[Math.random() * PAL.length | 0], c2 = Math.random() < 0.35 ? PAL[Math.random() * PAL.length | 0] : c, n = 60 + (Math.random() * 40 | 0), sp = (9 + Math.random() * 6) * S, ring = Math.random() < 0.25;
    for (let k = 0; k < n; k++) { let u = Math.random() * 2 - 1, a = Math.random() * 6.283; if (ring) u = (Math.random() - 0.5) * 0.12; const r = Math.sqrt(1 - u * u), s = sp * (ring ? 1 : 0.6 + Math.random() * 0.4); spawn(x, y, z, Math.cos(a) * r * s, u * s, Math.sin(a) * r * s, k % 2 ? c : c2, 1.3 + Math.random() * 0.9); }
    pop(0.05 + Math.random() * 0.03);
  }
  function pop(v) { try { if (!ctx) return; if (ctx.state !== 'running') return; const len = 0.35, b = ctx.createBuffer(1, ctx.sampleRate * len | 0, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = v; s.buffer = b; s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(); } catch (e) {} }
  const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _r = new THREE.Vector3();
  function launch(cam) { const d = R * (0.8 + Math.random() * 0.5); let x, y, z; if (cam && cam.isPerspectiveCamera) { cam.getWorldDirection(_f); _u.set(0, 1, 0).applyQuaternion(cam.quaternion); _r.crossVectors(_f, _u).normalize(); const vh = 2 * d * Math.tan(cam.fov * Math.PI / 360), vw = vh * (cam.aspect || 1.6), up = vh * (0.08 + Math.random() * 0.3), sd = vw * (Math.random() - 0.5) * 0.8; x = cam.position.x + _f.x * d + _u.x * up + _r.x * sd; y = cam.position.y + _f.y * d + _u.y * up + _r.y * sd; z = cam.position.z + _f.z * d + _u.z * up + _r.z * sd; } else { const a = Math.random() * 6.283; x = Math.cos(a) * d; z = Math.sin(a) * d; y = H; } const t = 0.9 + Math.random() * 0.2, rise = H * 0.6, vy = rise / t, i = spawn(x, y - rise, z, (Math.random() - 0.5) * 2 * S, vy, (Math.random() - 0.5) * 2 * S, [1, 0.85, 0.6], t + 0.3); rockets.push({ i, t, vy }); }
  function target() { const d = new Date(Date.now() - 6 * 3600e3), y = d.getUTCFullYear(), ny = d.getUTCMonth() === 11 ? y + 1 : y; return { ny, ms: Date.UTC(ny, 0, 1) + 6 * 3600e3 - Date.now() }; }
  function label() { if (!el) return; const { ny, ms } = target(); if (ms > 0) { const s = Math.ceil(ms / 1000), d = s / 86400 | 0, h = s % 86400 / 3600 | 0, m = s % 3600 / 60 | 0, ss = s % 60, p = n => String(n).padStart(2, '0'); el.textContent = '🎆 ' + ny + ' in ' + (d ? d + 'd ' : '') + (d || h ? h + 'h ' : '') + p(m) + 'm ' + p(ss) + 's'; el.classList.toggle('nyBig', s <= 60); } else { el.textContent = ms > -600e3 ? '🎉 HAPPY NEW YEAR ' + ny + '! 🎉' : '🎆 Happy New Year ' + ny + '!'; el.classList.toggle('nyBig', ms > -600e3); } }
  function init(scene, o = {}) {
    if (pts) return; R = o.r || R; H = o.h || H; S = o.s || S;
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
    const mat = new THREE.PointsMaterial({ size: o.size || 1.2, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, fog: false });
    pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    try { const st = document.createElement('style'); st.textContent = '#nyPill{position:fixed;left:50%;top:' + (o.top || 'calc(env(safe-area-inset-top,0px) + 6px)') + ';transform:translateX(-50%);z-index:60;pointer-events:none;padding:4px 12px;border-radius:999px;background:rgba(10,10,20,.62);color:#ffe08a;font:700 12px/1.3 system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap;box-shadow:0 0 14px rgba(255,200,80,.35);transition:font-size .3s}#nyPill.nyBig{font-size:20px;padding:8px 18px;top:18%;color:#fff;background:rgba(40,20,60,.7);box-shadow:0 0 30px rgba(255,90,200,.6)}'; document.head.appendChild(st); el = document.createElement('div'); el.id = 'nyPill'; document.body.appendChild(el); label(); addEventListener('pointerdown', () => { try { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (A) ctx = new A(); } if (ctx && ctx.state !== 'running') ctx.resume(); } catch (e) {} }, { passive: true }); } catch (e) {}
  }
  function tick(dt, cam) {
    if (!pts) return; dt = Math.min(dt, 0.05);
    if ((elT -= dt) <= 0) { elT = 0.25; label(); }
    const ms = target().ms, fin = ms <= 0 && ms > -600e3 || ms > 0 && ms < 10e3;
    if ((next -= dt) <= 0) { launch(cam); if (fin || Math.random() < 0.2) launch(cam); next = fin ? 0.15 + Math.random() * 0.2 : 0.5 + Math.random() * 1.1; }
    for (let k = rockets.length - 1; k >= 0; k--) { const r = rockets[k]; vel[r.i * 3 + 1] = r.vy / Math.pow(0.35, dt) + 5 * S * dt; if ((r.t -= dt) <= 0) { const j = r.i * 3; boom(rp[j], rp[j + 1], rp[j + 2]); life[r.i] = 0; pos[j + 1] = -1e5; rockets.splice(k, 1); } }
    const g = 5 * S * dt, drag = Math.pow(0.35, dt);
    for (let i = 0; i < MAX; i++) { const j = i * 3; if (life[i] <= 0) { if (pos[j + 1] > -1e4) pos[j + 1] = -1e5; continue; } life[i] -= dt; vel[j] *= drag; vel[j + 1] = vel[j + 1] * drag - g; vel[j + 2] *= drag; rp[j] += vel[j] * dt; rp[j + 1] += vel[j + 1] * dt; rp[j + 2] += vel[j + 2] * dt; const f = life[i] / life0[i]; if (life[i] <= 0 || f < 0.4 && Math.random() < 0.5) { pos[j + 1] = -1e5; continue; } pos[j] = rp[j]; pos[j + 1] = rp[j + 1]; pos[j + 2] = rp[j + 2]; col[j] = base[j]; col[j + 1] = base[j + 1]; col[j + 2] = base[j + 2]; }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  return { init, tick, boom, get live() { let n = 0; for (let i = 0; i < MAX; i++) if (life[i] > 0) n++; return n; } };
})();
try { window.__fw = FW; } catch (e) {}
let PARK = null;
function clearWorld() { for (const o of [...world.children]) { world.remove(o); o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); } }
function buildPark(id) {
  clearWorld(); const T = PARKS[id]; PARK = id;
  scene.fog = new THREE.Fog(T.fog, 40, 160); renderer.setClearColor(T.fog);
  hemi.intensity = T.hemi; hemi.color.set(T.night ? 0x8fa8ff : 0xffffff); sun.intensity = T.sun; sun.color.set(T.sunCol);
  const sky = canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, hex(T.skyTop)); gr.addColorStop(0.55, hex(T.skyHor)); gr.addColorStop(1, hex(T.fog)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  world.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false })));
  if (T.night) { const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 500; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.1 + 0.15, r = 350; p.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); world.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, fog: false }))); }
  // asphalt
  const asph = canvasTex(256, 256, (g, w, h) => { g.fillStyle = T.ground; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.12)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 40);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: asph, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; world.add(ground);
  // the court: four painted squares with names
  const court = canvasTex(1024, 1024, (g, w, h) => {
    const s = w / 2; const fills = SQCOL.map(c => { const k = new THREE.Color(c); return `rgba(${k.r * 255 | 0},${k.g * 255 | 0},${k.b * 255 | 0},.34)`; });
    // canvas x = world x, canvas y = world z (both -4..4 mapped to 0..w)
    const rects = [[s, s], [0, s], [0, 0], [s, 0]];
    rects.forEach(([x, y], r) => { g.fillStyle = fills[r]; g.fillRect(x, y, s, s); });
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.beginPath(); g.moveTo(s, 0); g.lineTo(s, h); g.moveTo(0, s); g.lineTo(w, s); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.82)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    rects.forEach(([x, y], r) => { g.save(); g.translate(x + s / 2, y + s / 2); g.rotate(Math.atan2(-(SQC[r][0]), SQC[r][1])); g.font = '900 70px "Arial Black", Impact, sans-serif'; g.fillText(SQN[r], 0, 40); g.font = '90px system-ui'; g.fillText(SQICO[r], 0, -60); g.restore(); });
    for (let i = 0; i < 2500; i++) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  });
  const ct = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), new THREE.MeshStandardMaterial({ map: court, roughness: 0.9, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); ct.rotation.x = -Math.PI / 2; ct.position.y = 0.01; ct.receiveShadow = true; world.add(ct);
  scenery(T, id);
  if (XMAS) { // 🎄 trees, snowmen and presents around the court
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2, d = 11.5 + (k % 2) * 2.5, o = k % 4 === 3 ? XM.snowman(1.1) : XM.tree(k % 2 ? 1.25 : 0.95); o.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); o.rotation.y = k * 1.3; world.add(o); }
    for (let k = 0; k < 10; k++) { const a = k * 0.63 + 0.2, d = 7 + (k % 3) * 1.3, pr = XM.present(0.35 + (k % 3) * 0.12, k); pr.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); pr.rotation.y = k; world.add(pr); } }
}
function scenery(T, id) {
  const g = new THREE.Group(), rnd = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col(c), roughness: 0.85 }, o || {}));
  const metal = M(0x8a8f98, { roughness: 0.4, metalness: 0.6 }), wood = M(0x8a5a34), leaf = M(0x3f9a46, { flatShading: true }), brick = M(id === 'roof' ? 0x3a3f55 : 0xb8644a);
  // fence around the yard
  const fenceTex = canvasTex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(200,205,215,.85)'; c.lineWidth = 2; for (let i = -64; i < 128; i += 12) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 64, 64); c.moveTo(i + 64, 0); c.lineTo(i, 64); c.stroke(); } }, 1);
  fenceTex.wrapS = fenceTex.wrapT = THREE.RepeatWrapping; fenceTex.repeat.set(12, 1.4);
  const fm = new THREE.MeshStandardMaterial({ map: fenceTex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.2, roughness: 0.6 });
  for (const [x, z, ry] of [[0, -18, 0], [0, 18, 0], [-18, 0, Math.PI / 2], [18, 0, Math.PI / 2]]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(36, 2.6), fm); f.position.set(x, 1.3, z); f.rotation.y = ry; f.userData.keep = true; g.add(f); for (let k = -18; k <= 18; k += 3) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 6), metal); if (ry) post.position.set(x, 1.35, k); else post.position.set(k, 1.35, z); g.add(post); } }
  // building (school / park house / city towers)
  if (id === 'roof') {
    const win = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#0a0c16'; c.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) { const r = Math.random(); c.fillStyle = r < .3 ? '#ffd88a' : r < .36 ? '#7adfff' : '#151a28'; c.fillRect(x, y, 5, 5); } });
    const tm = new THREE.MeshStandardMaterial({ map: win, emissiveMap: win, emissive: col(0xffffff), emissiveIntensity: 0.9, roughness: 0.6 });
    for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2 + rnd() * 0.2, d = 45 + rnd() * 50, w = 8 + rnd() * 12, h = 20 + rnd() * 60, t = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), tm); t.position.set(Math.cos(a) * d, h / 2 - 25, Math.sin(a) * d); g.add(t); }
    for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 6), metal); p.position.set(x, 3, z); g.add(p); const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xfff0c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 })); l.scale.set(4, 4, 1); l.position.set(x, 6.1, z); g.add(l); const pt = new THREE.PointLight(0xfff0c0, 0.6, 22); pt.position.set(x, 5.8, z); g.add(pt); }
  } else if (id === 'beach') { // 🏖️ Beach Boardwalk: ocean, sand, palms, lifeguard tower, umbrellas
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(400, 46), M(0xe8d29a, { roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.005, -41); g.add(sand);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 500), new THREE.MeshStandardMaterial({ color: col(0x1aa6c8), roughness: 0.2, metalness: 0.2 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.05, -314); g.add(sea);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(400, 3), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); foam.rotation.x = -Math.PI / 2; foam.position.set(0, 0.02, -64); g.add(foam); // the boardwalk runs along a sandbar, so there's sea on both sides
    for (const o of [sand, sea, foam]) { const c = o.clone(); c.position.z *= -1; g.add(c); }
    const plank = M(0xa07a4a); for (let i = 0; i < 40; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.15, 6), plank); p.position.set(-44 + i * 2.25, 0.08, -21.5); g.add(p); }
    const trunk = M(0x8a6a44), palmLeaf = M(0x3aa04a, { flatShading: true, side: THREE.DoubleSide }), lg = new THREE.ConeGeometry(0.5, 3, 4, 1, true); lg.translate(0, 1.5, 0); lg.rotateX(Math.PI / 2);
    for (let k = 0; k < 16; k++) { const a = rnd() * Math.PI * 2, d = 24 + rnd() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d - 6; const h = 5 + rnd() * 3, t = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, h, 6), trunk); t.position.set(x, h / 2, z); t.rotation.z = (rnd() - 0.5) * 0.3; t.castShadow = true; g.add(t);
      for (let j = 0; j < 6; j++) { const l = new THREE.Mesh(lg, palmLeaf); l.position.set(x, h, z); l.rotation.set(0.5, j / 6 * Math.PI * 2, 0, 'YXZ'); g.add(l); } }
    { const tw = new THREE.Group(), wM = M(0xf4f1e8), rM = M(0xd8343c); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 6), wM); l.position.set(sx * 1.1, 2, sz * 1.1); tw.add(l); }
      const hut = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 2.8), rM); hut.position.y = 4.9; tw.add(hut); const rf = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.2, 4), wM); rf.position.y = 6.4; rf.rotation.y = Math.PI / 4; tw.add(rf); tw.position.set(16, 0, -32); g.add(tw); }
    const umb = [0xff5a5f, 0xffc93c, 0x2ad4c8, 0xb67bff]; for (let k = 0; k < 8; k++) { const u = new THREE.Group(), x = -36 + k * 10 + rnd() * 3, z = -34 - rnd() * 14, p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), M(0xf4f1e8)); p.position.y = 1.3; u.add(p);
      const c = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.6, 12), M(umb[k % 4], { side: THREE.DoubleSide })); c.position.y = 2.7; u.add(c); const tw2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 1.8), M(umb[(k + 1) % 4])); tw2.position.set(0.9, 0.02, 0.4); u.add(tw2); u.position.set(x, 0, z); g.add(u); }
  } else {
    const winT = canvasTex(128, 64, (c, w, h) => { c.fillStyle = id === 'sunset' ? '#c97a5a' : '#c46a4c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1); for (let x = 8; x < w; x += 32) { c.fillStyle = '#e8eef4'; c.fillRect(x, 14, 20, 30); c.fillStyle = '#7fb6d8'; c.fillRect(x + 2, 16, 16, 26); } }, 1); winT.wrapS = THREE.RepeatWrapping; winT.repeat.set(5, 1);
    const sch = new THREE.Mesh(new THREE.BoxGeometry(30, 9, 8), [brick, brick, M(0x6a6f78), brick, new THREE.MeshStandardMaterial({ map: winT, roughness: 0.8 }), brick]); sch.position.set(0, 4.5, -24); sch.castShadow = true; g.add(sch);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(31, 0.6, 9), M(0x3a3f4a)); roof.position.set(0, 9.2, -24); g.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 0.2), M(0x2a5a8a)); door.position.set(0, 2, -19.9); g.add(door);
    // trees
    for (let k = 0; k < 22; k++) { const a = rnd() * Math.PI * 2, d = 22 + rnd() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z < -18 && Math.abs(x) < 18) continue; const s = 0.8 + rnd() * 0.9, tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 2.6 * s, 6), wood); tr.position.set(x, 1.3 * s, z); tr.castShadow = true; g.add(tr);
      const top = new THREE.Mesh(new THREE.IcosahedronGeometry(2 * s, 0), id === 'sunset' ? M(0xc98a3a, { flatShading: true }) : leaf); top.position.set(x, 3.6 * s, z); top.castShadow = true; g.add(top); }
  }
  // benches, a basketball hoop, a ball bin
  for (const [x, z, ry] of [[-11, 6, Math.PI / 2], [11, -6, -Math.PI / 2], [-6, 12, 0]]) { const b = new THREE.Group(); const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.5), wood); seat.position.y = 0.5; b.add(seat); const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.08), wood); back.position.set(0, 0.85, -0.22); b.add(back); for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.45), metal); leg.position.set(sx, 0.25, 0); b.add(leg); } b.position.set(x, 0, z); b.rotation.y = ry; g.add(b); }
  { const h = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), metal); pole.position.y = 1.8; h.add(pole); const bb = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.06), M(0xf4f1e8)); bb.position.set(0, 3.6, 0.3); h.add(bb); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.02, 6, 20), M(0xff6a2a)); rim.rotation.x = Math.PI / 2; rim.position.set(0, 3.2, 0.6); h.add(rim); h.position.set(12, 0, 12); h.rotation.y = -Math.PI * 0.75; g.add(h); }
  // painted hopscotch for fun
  const hop = canvasTex(128, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,240,150,.8)'; c.lineWidth = 5; c.fillStyle = 'rgba(255,240,150,.8)'; c.font = 'bold 40px system-ui'; c.textAlign = 'center'; for (let i = 0; i < 6; i++) { c.strokeRect(24, i * 82 + 8, 80, 76); c.fillText(String(6 - i), 64, i * 82 + 62); } });
  const hm = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 4.8), new THREE.MeshStandardMaterial({ map: hop, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); hm.rotation.x = -Math.PI / 2; hm.rotation.z = 0.5; hm.position.set(-11, 0.012, -9); g.add(hm);
  world.add(g); mergeStatic(g);
}

/* ---------- characters (Ninebolt bean kids) ---------- */
const DARK = new THREE.MeshStandardMaterial({ color: col(0x1b1d26), roughness: 0.5 }), WHITE = new THREE.MeshStandardMaterial({ color: col(0xffffff), roughness: 0.3 }), CHEEK = new THREE.MeshBasicMaterial({ color: 0xff7a8a, transparent: true, opacity: 0.5, depthWrite: false });
const BEAN = (() => { const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI, r = Math.sin(a) * (0.42 + 0.06 * Math.cos(a)); pts.push(new THREE.Vector2(Math.max(0.001, r), -Math.cos(a) * 0.55 + 0.55)); } return new THREE.LatheGeometry(pts, 24); })();
const CG = { eye: new THREE.SphereGeometry(0.11, 12, 8), pupil: new THREE.SphereGeometry(0.06, 10, 6), hand: new THREE.SphereGeometry(0.13, 12, 8), shoe: new THREE.SphereGeometry(0.15, 12, 8), cheek: new THREE.CircleGeometry(0.065, 12) };
function makeKid(color) {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  const mat = new THREE.MeshStandardMaterial({ color: col(color), roughness: 0.42 });
  const body = new THREE.Mesh(BEAN, mat); body.position.y = 0.38; body.castShadow = true; rig.add(body);
  const face = new THREE.Group(); face.position.set(0, 1.12, 0); rig.add(face);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(CG.eye, WHITE); e.position.set(s * 0.15, 0, 0.36); face.add(e); const p = new THREE.Mesh(CG.pupil, DARK); p.position.set(s * 0.15, 0, 0.44); face.add(p); const ch = new THREE.Mesh(CG.cheek, CHEEK); ch.position.set(s * 0.26, -0.12, 0.34); ch.rotation.y = s * 0.55; face.add(ch); }
  const hands = []; for (const s of [-1, 1]) { const h = new THREE.Mesh(CG.hand, mat); h.position.set(s * 0.5, 0.75, 0.1); h.castShadow = true; rig.add(h); hands.push(h); }
  const feet = []; for (const s of [-1, 1]) { const f = new THREE.Mesh(CG.shoe, DARK); f.scale.set(0.95, 0.6, 1.35); f.position.set(s * 0.18, 0.08, 0.04); rig.add(f); feet.push(f); }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.25, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.015; g.add(shadow);
  const crown = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: col(0xffc93c), metalness: 0.8, roughness: 0.25 }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 12, 1, true), m); crown.add(b); for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 4), m); sp.position.set(Math.cos(i * 1.256) * 0.19, 0.11, Math.sin(i * 1.256) * 0.19); crown.add(sp); } } crown.position.y = 1.5; crown.visible = false; rig.add(crown);
  return { g, rig, hands, feet, crown };
}

/* ---------- the ball ---------- */
const BALL_R = 0.19;
function ballMaterial(id) {
  const b = BALLS[id] || BALLS.classic;
  if (b.stripes) { const t = canvasTex(256, 128, (c, w, h) => { const cols = [hex(b.c), ...b.stripes.map(hex)]; for (let i = 0; i < 8; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(i * w / 8, 0, w / 8 + 1, h); } }); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }); }
  const t = canvasTex(256, 128, (c, w, h) => { c.fillStyle = hex(b.c); c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 3; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, i * 11); c.bezierCurveTo(w / 3, i * 11 + 6, w * 2 / 3, i * 11 - 6, w, i * 11); c.stroke(); } });
  return new THREE.MeshStandardMaterial({ map: t, roughness: b.metal ? 0.25 : 0.55, metalness: b.metal ? 0.8 : 0, emissive: b.glow ? col(b.c) : col(0), emissiveIntensity: b.glow ? 0.7 : 0 });
}
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 24, 16), ballMaterial(SAVE.ball)); ballMesh.castShadow = true; scene.add(ballMesh);
const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(BALL_R * 1.1, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false })); ballShadow.rotation.x = -Math.PI / 2; scene.add(ballShadow);
const aimRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 28), new THREE.MeshBasicMaterial({ color: 0x6aff7a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); aimRing.rotation.x = -Math.PI / 2; aimRing.visible = false; scene.add(aimRing);
function setBallSkin(id) { ballMesh.material = ballMaterial(id); }

/* ---------- first-person hands ---------- */
const fpHands = new THREE.Group(); camera.add(fpHands);
const fpMat = new THREE.MeshStandardMaterial({ color: col(COLORS[SAVE.color]), roughness: 0.4 });
const fpL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), fpMat), fpR = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), fpMat);
fpL.position.set(-0.24, -0.26, -0.42); fpR.position.set(0.24, -0.26, -0.42); fpHands.add(fpL, fpR);

/* ---------- match state ---------- */
// GM lives on the host (and offline). Online clients mirror it from snapshots.
let GM = null, state = 'menu';
const GOAL = 35, G_ACC = 13.5, REACH = 1.35, ADM = { king: false };
function newPlayer(id, o) {
  return { id, name: o.name, color: o.color, bot: !!o.bot, pid: o.pid || null, coach: !!o.coach, r: -1, x: 0, z: 0, yaw: 0, pitch: -0.12, vx: 0, vz: 0, pts: 0, swingT: 0, swingK: 0, tp: 0,
    inp: { mx: 0, mz: 0, hit: 0, smash: 0 }, prevHit: 0, prevSmash: 0, aim: null, kingRun: 0, ai: { t: 0, wantT: -1, tx: 0, tz: 0, react: 0 }, vis: null, tag: null };
}
function ev(...a) { if (GM && GM.evq) GM.evq.push(a); }
function placeAll() {
  GM.players.forEach(p => { if (p.r >= 0) { const [x, z] = homeOf(p.r); p.x = x; p.z = z; p.yaw = Math.atan2(-x, -z); } p.tp++; p.vx = p.vz = 0; });
  GM.queue.forEach((id, i) => { const p = GM.players[id]; p.x = 5.6 + i * 1.1; p.z = 6.2 + i * 0.4; p.yaw = Math.atan2(-p.x, -p.z); p.r = -1; p.tp++; });
}
function startMatch(cfg, roster, meIdx) {
  clearMatchVis(); buildPark(cfg.park);
  GM = { mode: cfg.mode || 'match', park: cfg.park, diff: DIFFS[cfg.diff] ? cfg.diff : 'normal', players: roster.map((o, i) => newPlayer(i, o)), me: meIdx, court: [null, null, null, null], queue: [], evq: [], phase: 'intro', t: -2.2,
    ball: { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, phase: 'serve', serveT: 2, hitter: -2, hitterId: -1, owner: -1, bounces: 0, smash: false, deadT: 0 }, rally: 0, ended: false, msgT: 0, msg: '' };
  // seats: first four go on the court from King down, the rest wait in line
  const order = GM.players.map(p => p.id);
  if (ADM.king && NET.role === 'off') { const i = order.indexOf(meIdx); order.splice(i, 1); order.unshift(meIdx); }
  order.forEach((id, i) => { if (i < 4) { GM.court[3 - i] = id; GM.players[id].r = 3 - i; } else GM.queue.push(id); });
  placeAll(); newServe();
  for (const p of GM.players) makeVis(p);
  state = 'play'; hideAllOv(); $('menu').classList.add('hide'); $('hud').classList.remove('hide'); if (isTouch) $('touch').classList.remove('hide');
  const me = GM.players[meIdx]; look.yaw = me.yaw; look.pitch = -0.12; fpMat.color.copy(col(COLORS[SAVE.color])); setBallSkin(SAVE.ball);
  document.body.classList.toggle('tut', GM.mode === 'tut'); $('tutBox').classList.add('hide'); $('goalPts').textContent = GOAL; audio(); fitTouch();
  if (!isTouch && NET.role !== 'client') $('lockHint').classList.remove('hide');
}
function newServe() {
  const B = GM.ball, king = GM.players[GM.court[3]];
  Object.assign(B, { phase: 'serve', serveT: king && king.bot ? 1.1 : 6, hitter: -2, hitterId: -1, owner: -1, bounces: 0, smash: false, vx: 0, vy: 0, vz: 0 });
  ev('s', king ? king.id : -1);
}
function holdBall(p) { const B = GM.ball; B.x = p.x + Math.sin(p.yaw) * 0.95; B.z = p.z + Math.cos(p.yaw) * 0.95; B.y = 0.85; }
function dropServe() { const B = GM.ball; if (B.phase !== 'serve') return; B.phase = 'live'; B.vy = 0.5; B.vx = B.vz = 0; B.hitter = -1; ev('d'); }

/* ---------- hitting ---------- */
function canHit(p) { const B = GM.ball; return B.phase === 'live' && p.r >= 0 && B.owner === p.r && B.bounces === 1 && Math.hypot(B.x - p.x, B.z - p.z) < REACH + (p.bot ? 0 : 0.25) && B.y < 2.1 && B.y > 0.08; }
function attemptHit(p, kind, ax, az) {
  p.swingT = 0.28; p.swingK = kind === 'smash' ? 2 : 1;
  const B = GM.ball;
  if (B.phase === 'serve' && GM.court[3] === p.id) { dropServe(); return true; }
  if (!canHit(p)) { ev('w', p.id); return false; }
  // flight time from distance: lobs float, smashes fly flat and fast
  let dx = ax - B.x, dz = az - B.z; const d = Math.hypot(dx, dz) || 1;
  if (kind === 'smash') { const e = 0.45; ax += (Math.random() - 0.5) * e; az += (Math.random() - 0.5) * e; dx = ax - B.x; dz = az - B.z; }
  let ft = clamp(0.5 + d * 0.075, 0.55, 1.1); if (kind === 'smash') ft *= 0.6;
  B.vx = dx / ft; B.vz = dz / ft; B.vy = (BALL_R - B.y + 0.5 * G_ACC * ft * ft) / ft;
  Object.assign(B, { hitter: p.r, hitterId: p.id, owner: -1, bounces: 0, smash: kind === 'smash' });
  ev('h', p.id, kind === 'smash' ? 2 : 1, Math.round(B.x * 10), Math.round(B.y * 10), Math.round(B.z * 10));
  return true;
}

/* ---------- the ball + the rules ---------- */
function stepBall(dt) {
  const B = GM.ball;
  if (B.phase === 'serve') { const king = GM.players[GM.court[3]]; if (king) holdBall(king); if (GM.phase === 'play') { B.serveT -= dt; if (B.serveT <= 0) dropServe(); } return; }
  B.vy -= G_ACC * dt; const drag = Math.exp(-0.08 * dt); B.vx *= drag; B.vz *= drag;
  B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt;
  if (B.y <= BALL_R && B.vy < 0) { B.y = BALL_R; const vin = -B.vy; B.vy = vin * (B.phase === 'dead' ? 0.55 : 0.74); B.vx *= 0.9; B.vz *= 0.9; if (vin > 1.2) ev('b', Math.round(B.x * 10), Math.round(B.z * 10), Math.min(9, Math.round(vin))); if (B.phase === 'live') bounceRule(); }
  if (B.phase === 'dead') { B.deadT -= dt; if (B.deadT <= 0) endRally(); }
  // a ball rolling away forever is still out
  if (B.phase === 'live' && Math.hypot(B.x, B.z) > 25) fault(B.bounces === 1 ? B.owner : B.hitter, 'out');
}
function bounceRule() {
  const B = GM.ball, s = sqAt(B.x, B.z);
  if (GM.mode === 'tut') return tutBounce(s);
  if (B.bounces === 0) {
    if (B.hitter === -1) { B.owner = s < 0 ? 3 : s; B.bounces = 1; return; } // the serve drop
    if (s < 0) return fault(B.hitter, 'out');
    if (s === B.hitter) return fault(B.hitter, 'own');
    B.owner = s; B.bounces = 1;
  } else fault(B.owner, 'double');
}
const REASON = { out: 'hit it out', own: 'hit their own square', double: 'let it bounce twice' };
function fault(rank, why) {
  const B = GM.ball; if (B.phase !== 'live') return; B.phase = 'dead'; B.deadT = 1.9;
  const out = GM.players[GM.court[rank]]; GM.lastOut = { rank, why, id: out ? out.id : -1, smasher: B.smash && B.hitterId !== (out && out.id) ? B.hitterId : -1 };
  // everyone still standing scores; the King scores double
  for (let r = 0; r < 4; r++) { const p = GM.players[GM.court[r]]; if (!p || r === rank) continue; p.pts += r === 3 ? 2 : 1; if (r === 3) p.kingRun++; }
  if (out) out.kingRun = 0;
  GM.rally++;
  ev('f', rank, Object.keys(REASON).indexOf(why), out ? out.id : -1, GM.lastOut.smasher);
}
function endRally() {
  const lo = GM.lastOut; if (!lo) return newServe();
  const winner = GM.players.find(p => p.pts >= GOAL); if (winner) return endMatch();
  // the player who's out drops to Joker (or the back of the line); everyone below moves up
  const outId = GM.court[lo.rank];
  for (let r = lo.rank; r > 0; r--) { GM.court[r] = GM.court[r - 1]; if (GM.court[r] != null) GM.players[GM.court[r]].r = r; }
  if (GM.queue.length) { GM.court[0] = GM.queue.shift(); GM.queue.push(outId); } else GM.court[0] = outId;
  GM.players[GM.court[0]].r = 0; placeAll(); GM.lastOut = null; ev('r'); newServe();
}
function standings() { return GM.players.slice().sort((a, b) => b.pts - a.pts || b.r - a.r).map((p, i) => ({ id: p.id, name: p.name, color: p.color, pts: p.pts, place: i + 1 })); }
function endMatch() { if (GM.ended) return; GM.ended = true; GM.phase = 'end'; GM.ball.phase = 'over'; const res = standings(), g = GM; GM.res = res; ev('end'); if (NET.role === 'host') netSend({ t: 'end', res }); setTimeout(() => { if (GM === g) showResults(res); }, 2200); }

/* ---------- players: movement + bots ---------- */
function stepPlayer(p, dt) {
  p.swingT = Math.max(0, p.swingT - dt);
  if (p.r < 0) return; // waiting in line
  const remote = NET.role === 'host' && p.pid && p.pid !== 'host' && !p.bot;
  if (!remote) {
    if (p.bot) botThink(p, dt);
    const sp = p.bot ? DIFFS[GM.diff].speed : 4.4, ml = Math.hypot(p.inp.mx, p.inp.mz), k = ml > 1 ? 1 / ml : 1;
    p.vx = approach(p.vx, p.inp.mx * k * sp, 28 * dt); p.vz = approach(p.vz, p.inp.mz * k * sp, 28 * dt);
    p.x += p.vx * dt; p.z += p.vz * dt;
  }
  clampToSquare(p);
  if (p.inp.hit !== p.prevHit) { p.prevHit = p.inp.hit; if (!remote) { const a = p.bot ? p.ai.aim : aimFor(p); attemptHit(p, 'hit', a[0], a[1]); } }
  if (p.inp.smash !== p.prevSmash) { p.prevSmash = p.inp.smash; if (!remote) { const a = p.bot ? p.ai.aim : aimFor(p); attemptHit(p, 'smash', a[0], a[1]); } }
  // beginner assist: swing automatically when the ball is perfectly placed
  if (!p.bot && !remote && p.id === GM.me && SAVE.set.assist && canHit(p) && GM.ball.vy < 1.5 && GM.ball.y < 1.5 && p.swingT <= 0) { const a = aimFor(p); attemptHit(p, 'hit', a[0], a[1]); }
}
function clampToSquare(p) { const sx = Math.sign(SQC[p.r][0]), sz = Math.sign(SQC[p.r][1]); p.x = sx * clamp(p.x * sx, -0.3, 5.8); p.z = sz * clamp(p.z * sz, -0.3, 5.8); }
// where your hit will land: the spot on the ground you're looking at
function aimFor(p) {
  const cy = 1.55, cp = Math.cos(p.pitch), dx = Math.sin(p.yaw) * cp, dz = Math.cos(p.yaw) * cp, dy = Math.sin(p.pitch);
  let t = dy < -0.04 ? -cy / dy : 99; t = Math.min(t, 11);
  return [p.x + dx * t, p.z + dz * t];
}
// predict where/when the ball next touches the ground
function predictLanding(B) { const a = -0.5 * G_ACC, b = B.vy, c = B.y - BALL_R, disc = b * b - 4 * a * c; if (disc < 0) return null; const t = (-b - Math.sqrt(disc)) / (2 * a); return { t, x: B.x + B.vx * t, z: B.z + B.vz * t }; }
function botThink(p, dt) {
  const B = GM.ball, D = DIFFS[GM.diff], A = p.ai; let tx, tz; const [hx, hz] = homeOf(p.r);
  if (B.phase === 'serve' && GM.court[3] === p.id) { p.inp.mx = p.inp.mz = 0; return; }
  if (B.phase === 'live' && B.bounces === 0 && B.hitter !== p.r) {
    const L = predictLanding(B); if (L && sqAt(L.x, L.z) === p.r) { const sp = Math.hypot(B.vx, B.vz) || 1; tx = L.x + B.vx / sp * 0.9 + Math.sign(L.x) * 0.15; tz = L.z + B.vz / sp * 0.9 + Math.sign(L.z) * 0.15; }
  } else if (B.phase === 'live' && B.owner === p.r && B.bounces === 1) { tx = B.x + B.vx * 0.18; tz = B.z + B.vz * 0.18; }
  if (tx === undefined) { tx = hx; tz = hz; }
  const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  p.inp.mx = d > 0.15 ? dx / d * Math.min(1, d * 2) : 0; p.inp.mz = d > 0.15 ? dz / d * Math.min(1, d * 2) : 0;
  p.yaw = Math.atan2(B.x - p.x, B.z - p.z);
  // swing when the ball is in a good spot, after a human-ish reaction time
  if (canHit(p) && B.y < 1.7 && (B.vy < 1 || B.y < 0.9)) {
    A.react += dt; if (A.react > D.react * (0.6 + Math.random() * 0.8)) {
      A.react = 0; if (p.coach) { const t = SQC[GM.players[GM.me].r]; p.ai.aim = [t[0] * 0.95 + (Math.random() - 0.5) * 0.7, t[1] * 0.95 + (Math.random() - 0.5) * 0.7]; p.inp.hit++; return; }
      const others = [0, 1, 2, 3].filter(r => r !== p.r && GM.court[r] != null);
      const tr = others[(Math.random() * others.length) | 0], [cx, cz] = SQC[tr], inner = 0.35 + Math.random() * 0.45;
      let ax = cx * inner * 1.6 + (Math.random() - 0.5) * 1.2, az = cz * inner * 1.6 + (Math.random() - 0.5) * 1.2;
      if (Math.random() < D.err) { ax = cx * (1.9 + Math.random() * 0.6); az = cz * (1.9 + Math.random() * 0.6); } // a mistake: too long
      p.ai.aim = [ax, az]; if (Math.random() < D.smash && B.y > 0.7) p.inp.smash++; else p.inp.hit++;
    }
  } else A.react = 0;
}
function hostStep(dt) {
  GM.t += dt;
  if (GM.phase === 'intro' && GM.t >= 0) { GM.phase = 'play'; ev('g'); }
  for (const p of GM.players) stepPlayer(p, dt);
  stepBall(dt);
  if (GM.mode === 'tut') stepTut(dt);
}

/* ---------- visuals for players ---------- */
function makeVis(p) {
  p.vis = makeKid(p.color); world.add(p.vis.g);
  const t = document.createElement('div'); t.className = 'tag'; t.innerHTML = '<span></span><b></b>'; t.children[0].textContent = p.name; $('tags').appendChild(t); p.tag = t;
  p.tx = p.x; p.tz = p.z;
}
function clearMatchVis() { $('tags').textContent = ''; if (!GM) return; for (const p of GM.players) { if (p.vis) world.remove(p.vis.g); if (p.tag) p.tag.remove(); } dust.clear(); sparks.clear(); aimRing.visible = false; }
const look = { yaw: 0, pitch: -0.12, moved: 0 };
function syncVis(dt, time) {
  const me = GM.players[GM.me];
  for (const p of GM.players) {
    const v = p.vis; if (!v) continue;
    if (NET.role === 'client' && p.id !== GM.me) { const k = 1 - Math.exp(-14 * dt); p.x = lerp(p.x, p.tx, k); p.z = lerp(p.z, p.tz, k); p.yaw += angDiff(p.yaw, p.tyaw) * k; }
    v.g.visible = p.id !== GM.me; if (!v.g.visible) continue;
    v.g.position.set(p.x, 0, p.z); v.rig.rotation.y = p.yaw;
    const moving = Math.hypot(p.vx || 0, p.vz || 0) > 0.4 || (NET.role === 'client' && Math.hypot(p.tx - p.x, p.tz - p.z) > 0.03), ph = moving ? Math.sin(time * 14 + p.id) : 0;
    v.rig.position.y = moving ? Math.abs(ph) * 0.06 : 0; v.feet[0].position.z = 0.04 + ph * 0.13; v.feet[1].position.z = 0.04 - ph * 0.13;
    const sw = p.swingT > 0 ? Math.sin((1 - p.swingT / 0.28) * Math.PI) : 0;
    v.hands[1].position.set(0.5 - sw * 0.25, 0.75 + sw * 0.45, 0.1 + sw * 0.5); v.hands[0].position.set(-0.5 + (p.swingK === 2 ? sw * 0.25 : 0), 0.75 + (p.swingK === 2 ? sw * 0.45 : 0), 0.1 + (p.swingK === 2 ? sw * 0.5 : 0));
    v.crown.visible = p.r === 3;
  }
  // first-person hands
  const sw = me.swingT > 0 ? Math.sin((1 - me.swingT / 0.28) * Math.PI) : 0, bob = Math.sin(time * 9) * (Math.hypot(me.vx || 0, me.vz || 0) > 0.5 ? 0.012 : 0.003);
  fpR.position.set(0.24 - sw * 0.12, -0.26 + sw * 0.2 + bob, -0.42 - sw * 0.22); fpL.position.set(-0.24 + (me.swingK === 2 ? sw * 0.12 : 0), -0.26 + (me.swingK === 2 ? sw * 0.2 : 0) + bob, -0.42 - (me.swingK === 2 ? sw * 0.22 : 0));
  fpHands.visible = me.r >= 0;
  // ball
  const B = GM.ball;
  if (NET.role === 'client' && B.tx !== undefined) { const k = 1 - Math.exp(-30 * dt); B.x = lerp(B.x, B.tx, k); B.y = lerp(B.y, B.ty, k); B.z = lerp(B.z, B.tz, k); }
  ballMesh.position.set(B.x, B.y, B.z); ballMesh.rotation.x += (B.vz || 0) * dt * 2; ballMesh.rotation.z -= (B.vx || 0) * dt * 2; ballMesh.visible = B.phase !== 'over';
  ballShadow.position.set(B.x, 0.02, B.z); ballShadow.scale.setScalar(clamp(1.2 - B.y * 0.12, 0.5, 1.2)); ballShadow.visible = ballMesh.visible;
  if (B.smash && B.phase === 'live' && B.bounces === 0) sparks.emit(B.x, B.y, B.z, 0, 0, 0, 0.25);
  // aim ring: where your hit will land
  const mine = me.r >= 0 && ((B.phase === 'live' && (B.owner === me.r || (B.bounces === 0 && B.hitter !== me.r && (() => { const L = predictLanding(B); return L && sqAt(L.x, L.z) === me.r; })()))) || (B.phase === 'serve' && GM.court[3] === me.id && GM.phase === 'play'));
  if (mine && GM.mode !== 'over') { const a = aimFor(me), s = sqAt(a[0], a[1]), ok = s >= 0 && s !== me.r; aimRing.position.set(a[0], 0.03, a[1]); aimRing.material.color.setHex(ok ? 0x6aff7a : 0xff4a4a); aimRing.visible = B.phase !== 'serve'; } else aimRing.visible = false;
  dust.update(dt); sparks.update(dt);
}
function camera1(dt) {
  const me = GM.players[GM.me];
  if (me.r < 0) { camera.position.set(7.5, 5.2, 9); camera.rotation.set(0, 0, 0); camera.lookAt(0, 0, 0); return; }
  camera.position.set(me.x, 1.55 + (me.swingT > 0 ? -0.04 : 0), me.z); camera.rotation.order = 'YXZ'; camera.rotation.set(look.pitch, look.yaw + Math.PI, 0);
  if (shake > 0) { shake = Math.max(0, shake - dt * 2); camera.position.x += (Math.random() - .5) * shake * 0.1; camera.position.y += (Math.random() - .5) * shake * 0.1; }
  sun.position.set(me.x - 14, 26, me.z + 10); sun.target.position.set(me.x, 0, me.z);
}
let shake = 0;

/* ---------- events -> sound, fx, messages ---------- */
function playEvents() { const q = GM.evq; if (!q.length) return; GM.evq = []; if (NET.role === 'host') NET.outEv.push(...q); for (const e of q) handleEv(e); }
function handleEv(e) {
  const me = GM.players[GM.me], k = e[0];
  if (k === 'b') { const x = e[1] / 10, z = e[2] / 10; boing(e[3]); burst(dust, x, 0.05, z, 4, 2, 0.6, 0.5); }
  else if (k === 'h') { const p = GM.players[e[1]]; smack(e[2] === 2); if (p) p.swingT = 0.28, p.swingK = e[2]; if (e[2] === 2) burst(sparks, e[3] / 10, e[4] / 10, e[5] / 10, 18, 5, 3, 0.4); if (e[1] === GM.me) { META.bump('hits'); haptic(e[2] === 2 ? 30 : 15); if (e[2] === 2) shake = 0.6; } }
  else if (k === 'w') { const p = GM.players[e[1]]; if (p) p.swingT = 0.28; whoosh(0.05); }
  else if (k === 'f') { const p = GM.players[e[3]], why = Object.keys(REASON)[e[2]]; const mine = e[3] === GM.me;
    showMsg((mine ? "YOU'RE OUT!" : (p ? esc(p.name).toUpperCase() : 'OUT') + ' IS OUT!'), mine ? 'you ' + REASON[why].replace('their', 'your') : REASON[why], mine ? '#ff6a6a' : '#fff', 1.7);
    tone(mine ? 220 : 520, 0.25, 'triangle', 0.1); if (mine) haptic(60);
    if (e[4] === GM.me && !mine) { META.bump('smashOuts'); toast('💥 SMASHED THEM OUT!'); }
    if (me.r === 3 && e[1] !== 3) { META.bump('king'); GM.myKingRun = (GM.myKingRun || 0) + 1; if (GM.myKingRun > SAVE.stats.kingRunBest) { SAVE.stats.kingRunBest = GM.myKingRun; META.check(); } } else if (e[1] === me.r) GM.myKingRun = 0; }
  else if (k === 'r') { if (me.r >= 0 && me.r !== GM.myLastR) { if (GM.myLastR !== undefined) toast(me.r > GM.myLastR ? '⬆️ UP TO ' + SQN[me.r] + '!' : '⬇️ BACK TO ' + SQN[me.r]); if (me.r === 3) { META.bump('crowned'); boing(9); } } GM.myLastR = me.r; if (NET.role !== 'client' || me.r >= 0) { look.yaw = me.yaw; } }
  else if (k === 's') { const p = GM.players[e[1]]; if (p && p.id === GM.me) hint(isTouch ? '👑 You serve: tap HIT to drop the ball, then hit it after it bounces' : '👑 You serve: click to drop the ball, then hit it after it bounces', 4); }
  else if (k === 'g') { showMsg('PLAY!', 'first to ' + GOAL + ' points', '#ffc93c', 1.1); beep(880, 0.3); }
  else if (k === 't') { const T = ['', 'NICE SHOT!', 'OOPS: OUT', 'OOPS: YOUR OWN SQUARE', 'OOPS: IT BOUNCED TWICE', 'THE COACH MISSED!']; showMsg(T[e[1]], e[1] === 1 ? 'keep going' : 'try again', e[1] === 1 ? '#6aff7a' : '#ffb04a', 1.1); }
  else if (k === 'end') { const res = GM.res || standings(), w = res[0]; showMsg(w && w.id === GM.me ? '👑 YOU WIN!' : (w ? esc(w.name).toUpperCase() + ' WINS' : 'GAME!'), (w ? w.pts : 0) + ' points', '#ffc93c', 2.2); if (w && w.id === GM.me) burst(sparks, me.x, 2.5, me.z, 60, 8, 8, 1.2); }
  GM.myLastR = GM.myLastR === undefined ? me.r : GM.myLastR;
}
let msgT = 0; function showMsg(big, small, color, secs) { $('msg').innerHTML = esc(big) + (small ? '<small>' + esc(small) + '</small>' : ''); $('msg').style.color = color || '#fff'; clearTimeout(msgT); msgT = setTimeout(() => $('msg').innerHTML = '', (secs || 1.5) * 1000); }
let hintT = 0; function hint(t, secs) { $('hint').textContent = t; clearTimeout(hintT); hintT = setTimeout(() => $('hint').textContent = '', (secs || 2) * 1000); }
let toastT = 0; function toast(t) { $('toast').textContent = t; clearTimeout(toastT); toastT = setTimeout(() => $('toast').textContent = '', 1600); }
function haptic(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

/* ---------- HUD ---------- */
let hudT = 0; const tmpV = new THREE.Vector3();
function hud(dt) {
  const me = GM.players[GM.me]; hudT -= dt;
  if (GM.phase === 'intro') { const n = Math.ceil(-GM.t); if (n > 0 && $('msg').dataset.cd !== String(n)) { $('msg').dataset.cd = n; showMsg(String(n), '', '#fff', 0.9); beep(440); } }
  if (hudT <= 0) { hudT = 0.12;
    const sq = me.r >= 0 ? SQN[me.r] : 'IN LINE #' + (GM.queue.indexOf(me.id) + 1); $('meSq').textContent = (me.r >= 0 ? SQICO[me.r] + ' ' : '') + sq; $('meSq').className = 'sqbadge ' + (me.r >= 0 ? 'k' + me.r : 'kq'); $('mePts').textContent = me.pts;
    const rows = [3, 2, 1, 0].map(r => GM.players[GM.court[r]]).filter(p => p && p.r >= 0);
    $('board').innerHTML = rows.map(p => '<div class="' + (p.id === GM.me ? 'me' : '') + '"><span><span class="sq" style="background:' + hex(SQCOL[p.r]) + ';color:' + (p.r === 3 ? '#1d1606' : '#fff') + '">' + SQN[p.r] + '</span>' + esc(p.name) + '</span><b>' + p.pts + '</b></div>').join('')
      + (GM.queue.length ? '<div style="color:var(--dim);font-size:11px;margin-top:4px">IN LINE: ' + GM.queue.map(id => esc(GM.players[id].name)).join(', ') + '</div>' : '');
    const B = GM.ball; if (GM.mode !== 'tut' && me.r >= 0 && B.phase === 'live' && B.owner === me.r && B.bounces === 1 && !$('hint').textContent) hint(isTouch ? 'YOUR BALL! Tap HIT' : 'YOUR BALL! Click to hit', 0.6);
  }
  const W = innerWidth, H = innerHeight;
  for (const p of GM.players) { const tg = p.tag; if (p.id === GM.me || !p.vis.g.visible) { tg.style.display = 'none'; continue; }
    tmpV.set(p.x, 1.85, p.z).project(camera); if (tmpV.z > 1 || Math.abs(tmpV.x) > 1.1 || Math.abs(tmpV.y) > 1.1) { tg.style.display = 'none'; continue; }
    tg.style.display = ''; tg.style.transform = 'translate(' + ((tmpV.x * 0.5 + 0.5) * W | 0) + 'px,' + ((-tmpV.y * 0.5 + 0.5) * H | 0) + 'px) translate(-50%,-100%)';
    const lbl = p.r >= 0 ? SQICO[p.r] + ' ' + p.pts : '⏳'; if (tg._l !== lbl) { tg._l = lbl; tg.children[1].textContent = lbl; } }
}

/* ---------- results ---------- */
function showResults(res) {
  if (!GM || state !== 'play' || GM.mode === 'tut') return; const me = res.find(r => r.id === GM.me), n = res.length, place = me ? me.place : n, win = place === 1;
  const earn = 10 + (win ? 60 : place === 2 ? 35 : place === 3 ? 20 : 10) + (me ? Math.floor(me.pts / 2) : 0); // tuned down: coins were too easy
  SAVE.coins += earn; SAVE.games++; if (win) SAVE.wins++; SAVE.stats.matches++; if (NET.role !== 'off') SAVE.stats.online++; save(); META.check();
  $('resTitle').textContent = win ? '👑 You won!' : 'You placed #' + place + ' of ' + n;
  const list = $('resList'); list.textContent = '';
  for (const r of res) { const d = document.createElement('div'); if (r.id === GM.me) d.className = 'me'; d.innerHTML = '<span></span><i></i><span></span><span></span><span></span>'; d.children[0].textContent = r.place + '.'; d.children[1].style.background = hex(r.color); d.children[2].textContent = r.name; d.children[3].textContent = r.pts + ' pts'; list.appendChild(d); }
  $('resInfo').textContent = '+◎ ' + earn + ' coins' + (NET.role === 'client' ? ' · the host starts the next match' : '');
  $('againBtn').textContent = NET.role !== 'off' ? '↻ BACK TO ROOM' : '↻ AGAIN';
  $('resOv').classList.remove('hide'); exitLock(); tone(win ? 660 : 330, 0.3, 'triangle', 0.12);
}
function quitToMenu() { setTimeout(() => { try { window.__nbUpd && window.__nbUpd(); } catch (e) {} }, 1200); if (NET.role !== 'off') netLeave(); clearMatchVis(); GM = null; state = 'menu'; exitLock(); hideAllOv(); $('hud').classList.add('hide'); $('touch').classList.add('hide'); $('menu').classList.remove('hide'); menuScene(); renderMenu(); }
function hideAllOv() { for (const id of ['resOv', 'pauseOv', 'lobbyOv', 'howOv']) $(id).classList.add('hide'); $('tutBox').classList.add('hide'); $('lockHint').classList.add('hide'); }

/* ---------- main loop ---------- */
let last = performance.now(), menuT = 0; const PERF = { avg: 1 / 60, slow: 0 };
function menuScene() { if (PARK !== SAVE.park || !world.children.length) buildPark(SAVE.park); fpHands.visible = false; ballMesh.visible = true; aimRing.visible = false; }
function loop() {
  requestAnimationFrame(loop);
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; const time = now / 1000;
  if (XMAS) XM.tick(dt, camera); if (NY) FW.tick(dt, camera);
  pollPad();
  if ((state === 'play' || state === 'paused') && GM) {
    readLocalInput(dt);
    const sim = state === 'play' || NET.role !== 'off';
    if (sim) { if (NET.role !== 'client') hostStep(dt); else clientStep(dt); }
    playEvents(); syncVis(dt, time); camera1(dt); hud(dt);
    if (NET.role === 'host') netHostTick(dt); else if (NET.role === 'client') netClientTick(dt);
    if (state === 'play' && gfxHi()) { PERF.avg = PERF.avg * 0.95 + dt * 0.05; if (PERF.avg > 1 / 32) { PERF.slow += dt; if (PERF.slow > 4) { SAVE.set.gfx = 'fast'; save(); resize(); toast('Graphics lowered for a smoother game'); } } else PERF.slow = 0; }
  } else if (state === 'menu') {
    menuT += dt * 0.12; camera.rotation.order = 'XYZ'; camera.position.set(Math.cos(menuT) * 11, 6.5, Math.sin(menuT) * 11); camera.lookAt(0, 0, 0);
    ballMesh.position.set(Math.cos(time * 1.3) * 2, BALL_R + Math.abs(Math.sin(time * 3.2)) * 1.6, Math.sin(time * 1.3) * 2); ballShadow.position.set(ballMesh.position.x, 0.02, ballMesh.position.z);
  }
  renderer.render(scene, camera);
}

/* ---------- audio ---------- */
let AC = null, MGAIN = null;
function audio() { try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); MGAIN = AC.createGain(); MGAIN.gain.value = SAVE.set.vol; MGAIN.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); } catch (e) {} }
function tone(f, d, type = 'sine', v = 0.12) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + d); o.connect(g); g.connect(MGAIN); o.start(); o.stop(AC.currentTime + d); }
function noise(d, f, q, v, type = 'bandpass') { if (!AC) return; const n = AC.createBufferSource(), b = AC.createBuffer(1, Math.max(1, AC.sampleRate * d | 0), AC.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 2); n.buffer = b; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = AC.createGain(); g.gain.value = v; n.connect(fl); fl.connect(g); g.connect(MGAIN); n.start(); }
const beep = (f, d = 0.18) => tone(f, d, 'square', 0.06), whoosh = v => noise(0.16, 1600, 0.8, v);
function boing(s) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(140 + s * 12, AC.currentTime); o.frequency.exponentialRampToValueAtTime(70, AC.currentTime + 0.14); g.gain.setValueAtTime(Math.min(0.35, 0.08 + s * 0.03), AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + 0.18); o.connect(g); g.connect(MGAIN); o.start(); o.stop(AC.currentTime + 0.2); }
function smack(big) { noise(0.07, big ? 1800 : 2600, 1.2, big ? 0.45 : 0.3); tone(big ? 220 : 330, 0.08, 'triangle', big ? 0.2 : 0.12); }

/* ---------- input: look, move, hit ---------- */
const K = {}; let padActive = false, padPrev = [], hitN = 0, smashN = 0, tutLook = 0;
const doHit = kind => { if (!GM || state !== 'play') return; audio(); if (kind === 'smash') smashN++; else hitN++; };
addEventListener('keydown', e => { if (e.target && e.target.tagName === 'INPUT') return; K[e.code] = true; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) doHit('hit'); } if ((e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'KeyQ') && !e.repeat) doHit('smash'); if ((e.code === 'Escape' || e.code === 'KeyP') && GM) togglePause(); });
addEventListener('keyup', e => { K[e.code] = false; }); addEventListener('blur', () => { for (const k in K) K[k] = false; });
const locked = () => document.pointerLockElement === canvas;
function exitLock() { try { if (locked()) document.exitPointerLock(); } catch (e) {} }
canvas.addEventListener('mousedown', e => {
  if (isTouch || state !== 'play' || !GM) return;
  if (!locked()) { try { canvas.requestPointerLock(); } catch (x) {} $('lockHint').classList.add('hide'); return; }
  doHit(e.button === 2 ? 'smash' : 'hit');
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerlockchange', () => { if (!locked() && state === 'play' && GM && !GM.ended && NET.role === 'off' && $('resOv').classList.contains('hide')) togglePause(); });
document.addEventListener('mousemove', e => { if (!locked()) return; turn(e.movementX * 0.0024, e.movementY * 0.0024); });
function turn(dx, dy) { const s = SAVE.set.sens, inv = SAVE.set.invert ? -1 : 1; look.yaw -= dx * s; look.pitch = clamp(look.pitch - dy * s * inv, -1.25, 0.9); tutLook += Math.abs(dx * s) + Math.abs(dy * s); }
function readLocalInput(dt) {
  const me = GM.players[GM.me]; let f = ((K.KeyW || K.ArrowUp) ? 1 : 0) - ((K.KeyS || K.ArrowDown) ? 1 : 0), s = ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0);
  if (joy.id !== null) { f = -joy.my; s = joy.mx; }
  if (padActive) { const g = pad(); if (g) { const ax = g.axes[0] || 0, ay = g.axes[1] || 0, rx = g.axes[2] || 0, ry = g.axes[3] || 0; if (Math.hypot(ax, ay) > 0.18) { s = ax; f = -ay; } if (Math.abs(rx) > 0.15 || Math.abs(ry) > 0.15) turn(rx * dt * 2.6, ry * dt * 2.2); } }
  if (state !== 'play' || GM.phase === 'intro') f = s = 0;
  const fx = Math.sin(look.yaw), fz = Math.cos(look.yaw); me.inp.mx = f * fx - s * fz; me.inp.mz = f * fz + s * fx;
  me.yaw = look.yaw; me.pitch = look.pitch; me.inp.hit = hitN; me.inp.smash = smashN;
  if (Math.hypot(f, s) > 0.2) look.moved += dt;
}
const pad = () => { const ps = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of ps) if (p && p.connected) return p; return null; };
const btn = (g, i) => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.4));
function pollPad() { const g = pad(); if (!g) { padActive = false; return; } const down = i => btn(g, i) && !padPrev[i];
  if (g.axes.some(a => Math.abs(a) > 0.3) || g.buttons.some(b => b.pressed)) padActive = true;
  if (down(0) || down(7)) { if (state === 'menu' && $('lobbyOv').classList.contains('hide')) $('playBtn').click(); else if (!$('resOv').classList.contains('hide')) $('againBtn').click(); else doHit('hit'); }
  if (down(1) || down(2) || down(6)) doHit('smash'); if (down(9) && GM) togglePause();
  for (let i = 0; i < g.buttons.length; i++) padPrev[i] = btn(g, i); }
// touch: joystick on the left, drag-to-look on the right, HIT + SMASH buttons
const joy = { id: null, mx: 0, my: 0 };
{ const zone = $('joyZone'), base = $('joy'), knob = $('knob');
  const setJ = (x, y) => { const r = base.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2; let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } knob.style.transform = 'translate(' + dx / (r.width / 150) + 'px,' + dy / (r.width / 150) + 'px)'; const m = Math.min(1, d / (R * 0.75)); joy.mx = d > 4 ? dx / (d || 1) * m : 0; joy.my = d > 4 ? dy / (d || 1) * m : 0; };
  zone.addEventListener('touchstart', e => { e.preventDefault(); audio(); const t = e.changedTouches[0]; joy.id = t.identifier; const zr = zone.getBoundingClientRect(); base.style.left = (t.clientX - zr.left) + 'px'; base.style.top = (t.clientY - zr.top) + 'px'; setJ(t.clientX, t.clientY); }, { passive: false });
  zone.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === joy.id) setJ(t.clientX, t.clientY); }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === joy.id) { joy.id = null; joy.mx = joy.my = 0; knob.style.transform = ''; base.style.left = ''; base.style.top = ''; } }; zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
  const lz = $('lookZone'), lt = { id: null, x: 0, y: 0 };
  lz.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; lt.id = t.identifier; lt.x = t.clientX; lt.y = t.clientY; }, { passive: false });
  lz.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === lt.id) { turn((t.clientX - lt.x) * 0.0062, (t.clientY - lt.y) * 0.0062); lt.x = t.clientX; lt.y = t.clientY; } }, { passive: false });
  const lend = e => { for (const t of e.changedTouches) if (t.identifier === lt.id) lt.id = null; }; lz.addEventListener('touchend', lend); lz.addEventListener('touchcancel', lend);
  const tap = (id, kind) => { const el = $(id); const s = e => { e.preventDefault(); el.classList.add('on'); doHit(kind); haptic(8); }, t = e => { e.preventDefault(); el.classList.remove('on'); }; el.addEventListener('touchstart', s, { passive: false }); el.addEventListener('touchend', t); el.addEventListener('touchcancel', t); el.addEventListener('mousedown', s); el.addEventListener('mouseup', t); };
  tap('tHit', 'hit'); tap('tSmash', 'smash'); }
function fitTouch() {
  const vv = window.visualViewport, w = vv ? vv.width : innerWidth, h = vv ? vv.height : innerHeight;
  for (const id of ['touch', 'hud']) { const el = $(id); if (vv) { el.style.inset = 'auto'; el.style.left = vv.offsetLeft + 'px'; el.style.top = vv.offsetTop + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; } }
  $('touch').style.setProperty('--s', clamp(Math.min(w / 1000, h / 640), 0.68, 1) * SAVE.set.tsize);
}
if (window.visualViewport) { visualViewport.addEventListener('resize', fitTouch); visualViewport.addEventListener('scroll', fitTouch); }
addEventListener('resize', fitTouch); addEventListener('orientationchange', () => setTimeout(fitTouch, 300));
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
{ let lastT = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastT < 350 && !(e.target.closest && e.target.closest('input,button,a'))) e.preventDefault(); lastT = n; }, { passive: false }); }
document.addEventListener('focusout', e => { if (e.target.tagName === 'INPUT') setTimeout(() => { window.scrollTo(0, 0); fitTouch(); }, 50); });
function togglePause() {
  if (!GM || GM.ended) return;
  if (state === 'play') { state = 'paused'; $('pauseOv').classList.remove('hide'); exitLock(); }
  else if (state === 'paused') { state = 'play'; $('pauseOv').classList.add('hide'); last = performance.now(); if (!isTouch) $('lockHint').classList.remove('hide'); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && NET.role === 'off') togglePause(); });

/* ---------- tutorial: you vs. the Coach ---------- */
const TK = (k, t) => isTouch ? t : k;
const TUT = [
  { t: () => TK('Click the game, then move your mouse to look around', 'Drag on the right side of the screen to look around'), need: 1.6, f: () => { const v = tutLook; tutLook = 0; return v; } },
  { t: () => TK('Walk around your square with WASD', 'Walk around with the joystick (left side)'), need: 1.2, f: dt => Math.hypot(GM.players[GM.me].inp.mx, GM.players[GM.me].inp.mz) > 0.3 ? dt : 0 },
  { t: () => 'The Coach bounces you the ball. Hit it back twice (' + TK('click', 'tap HIT') + ' once it has bounced)', need: 2, f: () => GM.tGood ? (GM.tGood = 0, 1) : 0 },
  { t: () => 'Aim with your eyes: look at the 👑 KING square and hit it there', need: 1, f: () => GM.tKing ? 1 : 0 },
  { t: () => TK('Try a SMASH (right-click or E): faster and harder to return', 'Try a SMASH (the 💥 button): faster and harder to return'), need: 1, f: () => GM.tSmash ? 1 : 0 },
  { t: () => 'Last one: return 3 in a row without a mistake', need: 3, f: () => GM.tStreak >= 3 ? 3 : 0, reset: true },
];
function startTutorial() {
  audio(); startMatch({ park: 'school', diff: 'easy', mode: 'tut' }, [{ name: SAVE.name || 'You', color: COLORS[SAVE.color] }, { name: 'Coach', color: 0xf4f1e8, bot: true, coach: true }], 0);
  GM.court = [null, 0, null, 1]; GM.queue = []; GM.players[0].r = 1; GM.players[1].r = 3; placeAll(); newServe(); look.yaw = GM.players[0].yaw;
  GM.tut = { i: 0, p: 0, started: false }; GM.tStreak = 0; GM.t = -1; $('tutBox').classList.remove('hide');
}
function tutBounce(s) {
  const B = GM.ball, me = GM.players[GM.me];
  if (B.bounces === 0) {
    if (B.hitter === -1 || B.hitter === 3) { B.owner = s === 1 ? 1 : s; B.bounces = 1; if (s !== 1 && B.hitter === 3) tutDead(5); return; }
    if (B.hitter === me.r) { if (s < 0) return tutDead(2); if (s === me.r) return tutDead(3); GM.tGood = 1; GM.tStreak++; if (s === 3) GM.tKing = 1; if (B.smash) GM.tSmash = 1; tutDead(1); return; }
  } else tutDead(B.owner === me.r ? 4 : 5);
}
function tutDead(code) { const B = GM.ball; B.phase = 'dead'; B.deadT = 1.1; if (code > 1 && code < 5) GM.tStreak = 0; ev('t', code); }
function stepTut(dt) {
  const T = GM.tut; if (!T || T.done || GM.phase !== 'play') return; const st = TUT[T.i];
  if (!T.started) { T.started = true; T.p = 0; GM.tGood = GM.tKing = GM.tSmash = 0; if (st.reset) GM.tStreak = 0; tutLook = 0; $('tutStep').textContent = 'TUTORIAL · STEP ' + (T.i + 1) + ' / ' + TUT.length; $('tutTxt').textContent = st.t(); $('tutBar').style.width = '0%'; }
  if (T.i < 2 && GM.ball.phase === 'serve') GM.ball.serveT = 9;
  else if (GM.ball.phase === 'serve' && GM.ball.serveT > 1.4) GM.ball.serveT = 1.4;
  T.p = st.reset ? st.f(dt) : T.p + st.f(dt); $('tutBar').style.width = Math.min(100, T.p / st.need * 100) + '%';
  if (T.p >= st.need) { tone(880, 0.15, 'triangle', 0.12); T.i++; T.started = false; if (T.i >= TUT.length) tutDone(); }
}
function tutDone() {
  const first = !SAVE.tutDone; SAVE.tutDone = true; if (first) SAVE.coins += 250; save(); GM.tut.done = true; GM.ended = true; $('tutBox').classList.add('hide'); showMsg('NICE!', 'tutorial complete', '#6aff7a', 1.5); exitLock();
  const g = GM; setTimeout(() => { if (GM !== g) return; $('resList').textContent = ''; $('resTitle').textContent = '🎓 Tutorial complete!'; $('resInfo').textContent = (first ? '+◎ 250 coins · ' : '') + "You're ready for the playground. Jump into Quick Play, or host a room for your friends!"; $('againBtn').textContent = '▶ QUICK PLAY'; GM.tutAgain = true; $('resOv').classList.remove('hide'); }, 1500);
}

/* ---------- online rooms (PeerJS star: the host runs the game, players send their moves + hits) ---------- */
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:global.stun.twilio.com:3478' },
  { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' }, { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' }, { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }] };
const NET = { role: 'off', peer: null, code: '', conns: new Map(), host: null, members: [], cfg: { diff: 'normal', park: 'school' }, sendT: 0, outEv: [], myPid: 'host', inT: 0, lastSt: 0, sentHit: 0, sentSmash: 0 };
const MAXP = 8, ROOM_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const peerLib = () => window.Peer ? Promise.resolve() : loadJs('https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js');
const netMsg = t => { $('netMsg').textContent = t; };
const myInfo = () => ({ name: (SAVE.name || 'Player').slice(0, 14), color: COLORS[SAVE.color] });
async function hostRoom(tries = 0) {
  audio(); netMsg('Opening a room…'); try { await peerLib(); } catch (e) { netMsg('Could not load online play. Check your internet.'); return; }
  let code = ''; for (let i = 0; i < 4; i++) code += ROOM_CH[(Math.random() * ROOM_CH.length) | 0];
  const peer = new Peer('nbfs-' + code, { debug: 0, config: ICE });
  peer.on('error', e => { if (e && e.type === 'unavailable-id' && tries < 4) { try { peer.destroy(); } catch (x) {} hostRoom(tries + 1); } else if (NET.role !== 'host') netMsg('Could not open a room (' + (e && e.type || 'error') + '). Try again.'); });
  peer.on('open', () => {
    Object.assign(NET, { role: 'host', peer, code, conns: new Map(), myPid: 'host', members: [Object.assign({ pid: 'host' }, myInfo())], cfg: { diff: SAVE.diff, park: SAVE.park } });
    peer.on('connection', c => {
      c.on('data', d => {
        if (!d || typeof d !== 'object') return;
        if (d.t === 'qc') { qcHost(c.peer, d.k); return; }
        if (d.t === 'hi') { if (NET.members.length >= MAXP) { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); return; } if (GM && !GM.ended) { c.send({ t: 'busy' }); setTimeout(() => c.close(), 300); return; }
          NET.conns.set(c.peer, c); NET.members = NET.members.filter(m => m.pid !== c.peer); NET.members.push({ pid: c.peer, name: String(d.name || 'Player').slice(0, 14), color: +d.color || COLORS[0] }); lobbyBroadcast(); renderLobby(); tone(880, 0.1, 'triangle', 0.08); }
        else if (d.t === 'st' && GM) { const p = GM.players.find(x => x.pid === c.peer); if (p && !p.bot) { if (d.tp === p.tp && p.r >= 0) { p.x = +d.x || 0; p.z = +d.z || 0; clampToSquare(p); } p.yaw = +d.yaw || 0; p.pitch = +d.pitch || 0; p.vx = +d.vx || 0; p.vz = +d.vz || 0; } }
        else if (d.t === 'hit' && GM) { const p = GM.players.find(x => x.pid === c.peer); if (p && !p.bot) attemptHit(p, d.k === 'smash' ? 'smash' : 'hit', clamp(+d.ax || 0, -15, 15), clamp(+d.az || 0, -15, 15)); }
      });
      c.on('close', () => dropPeer(c.peer)); c.on('error', () => dropPeer(c.peer));
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
    openLobby(); netMsg('');
  });
}
function dropPeer(pid) { if (!NET.conns.has(pid)) return; NET.conns.delete(pid); const m = NET.members.find(x => x.pid === pid); NET.members = NET.members.filter(x => x.pid !== pid); if (GM) { const p = GM.players.find(x => x.pid === pid); if (p) { p.bot = true; toast((m ? m.name : 'A player') + ' left: a bot took their spot'); } } lobbyBroadcast(); renderLobby(); }
function lobbyBroadcast() { netSend({ t: 'lobby', members: NET.members, cfg: NET.cfg, code: NET.code }); }
function netSend(o) { if (NET.role !== 'host') return; for (const c of NET.conns.values()) { try { if (c.open) c.send(o); else if (o.t !== 'S' && !c._q) { c._q = 1; c.on('open', () => { c._q = 0; if (NET.role === 'host') lobbyBroadcast(); }); } } catch (e) {} } }
setInterval(() => { if (NET.role === 'host' && (!GM || GM.ended)) lobbyBroadcast(); }, 2000);
// keep the match running for everyone even if the host's tab goes into the background
{ let bgLast = performance.now(); setInterval(() => { const now = performance.now(), dt = Math.min(1.5, (now - bgLast) / 1000); bgLast = now; if (now - last < 250 || NET.role !== 'host' || !GM || GM.ended) return; const n = Math.ceil(dt / 0.033); for (let i = 0; i < n; i++) hostStep(dt / n); if (GM.evq.length) { NET.outEv.push(...GM.evq); GM.evq = []; } netHostTick(dt); }, 50); }
async function joinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z]/g, ''); if (code.length !== 4) { netMsg('Room codes are 4 letters.'); return; }
  audio(); netMsg('Joining ' + code + '…'); try { await peerLib(); } catch (e) { netMsg('Could not load online play. Check your internet.'); return; }
  const peer = new Peer(undefined, { debug: 0, config: ICE }); let opened = false;
  const fail = t => { if (opened) return; netMsg(t); try { peer.destroy(); } catch (e) {} };
  const to = setTimeout(() => fail('Could not find room ' + code + '. Check the code, or ask the host to open it again.'), 12000);
  peer.on('error', e => { clearTimeout(to); fail(e && e.type === 'peer-unavailable' ? 'No room called ' + code + '. Check the code.' : 'Could not connect (' + (e && e.type || 'error') + ').'); });
  peer.on('open', id => { const c = peer.connect('nbfs-' + code, { reliable: true, serialization: 'json' });
    c.on('open', () => { opened = true; clearTimeout(to); Object.assign(NET, { role: 'client', peer, code, host: c, myPid: id }); c.send(Object.assign({ t: 'hi' }, myInfo())); netMsg(''); openLobby(); });
    c.on('data', d => clientData(d));
    c.on('close', () => { if (NET.role === 'client') { netLeave(); if (state !== 'menu') quitToMenu(); netMsg('The host closed the room.'); } }); });
}
function clientData(d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'qc') { qcShow(d.n, d.k); return; }
  if (d.t === 'lobby') { NET.members = d.members || []; NET.cfg = d.cfg || NET.cfg; NET.code = d.code || NET.code; renderLobby(); }
  else if (d.t === 'full' || d.t === 'busy') { netLeave(); netMsg(d.t === 'full' ? 'That room is full (8 players).' : 'That room is in a match right now. Try again in a minute.'); }
  else if (d.t === 'start') { const me = d.roster.findIndex(r => r.pid === NET.myPid); startMatch(d.cfg, d.roster, me < 0 ? 0 : me); for (const p of GM.players) { p.tx = p.x; p.tz = p.z; p.tyaw = p.yaw; } NET.sentHit = hitN; NET.sentSmash = smashN; }
  else if (d.t === 'S' && GM) applySnap(d);
  else if (d.t === 'end' && GM) { const g = GM; GM.res = d.res; GM.ended = true; GM.phase = 'end'; handleEv(['end']); setTimeout(() => { if (GM === g) showResults(d.res); }, 2200); }
}
function startOnline() {
  if (NET.role !== 'host') return; const roster = NET.members.slice(0, MAXP).map(m => ({ name: m.name, color: m.color, pid: m.pid })); const names = RIVALS.slice().sort(() => Math.random() - 0.5);
  for (let i = roster.length; i < 4; i++) roster.push({ name: names[i] + ' 🤖', color: COLORS[(i * 3 + 2) % COLORS.length], bot: true });
  const cfg = { diff: NET.cfg.diff, park: NET.cfg.park }; netSend({ t: 'start', cfg, roster }); startMatch(cfg, roster, 0);
}
function netHostTick(dt) {
  NET.sendT -= dt; if (NET.sendT > 0 || !NET.conns.size) { if (!NET.conns.size) NET.outEv = []; return; } NET.sendT = 0.05;
  const B = GM.ball, PH = ['serve', 'live', 'dead', 'over'];
  netSend({ t: 'S', ph: GM.phase, gt: Math.round(GM.t * 10), c: GM.court, q: GM.queue,
    p: GM.players.map(p => [Math.round(p.x * 100), Math.round(p.z * 100), Math.round(p.yaw * 100), p.r, p.pts, p.tp, Math.round(p.vx * 10), Math.round(p.vz * 10)]),
    b: [Math.round(B.x * 100), Math.round(B.y * 100), Math.round(B.z * 100), PH.indexOf(B.phase), B.owner, B.bounces, B.hitter, B.smash ? 1 : 0, Math.round(B.vx * 10), Math.round(B.vy * 10), Math.round(B.vz * 10)], ev: NET.outEv.splice(0) });
}
function applySnap(d) {
  GM.phase = d.ph === 'end' ? GM.phase : d.ph; GM.t = d.gt / 10; GM.court = d.c; GM.queue = d.q;
  d.p.forEach((a, i) => { const p = GM.players[i]; if (!p) return; p.r = a[3]; p.pts = a[4];
    if (i === GM.me) { if (a[5] !== p.tp) { p.tp = a[5]; p.x = a[0] / 100; p.z = a[1] / 100; } }
    else { p.tx = a[0] / 100; p.tz = a[1] / 100; p.tyaw = a[2] / 100; p.vx = a[6] / 10; p.vz = a[7] / 10; } });
  const b = d.b, B = GM.ball, PH = ['serve', 'live', 'dead', 'over']; B.tx = b[0] / 100; B.ty = b[1] / 100; B.tz = b[2] / 100; B.phase = PH[b[3]]; B.owner = b[4]; B.bounces = b[5]; B.hitter = b[6]; B.smash = !!b[7]; B.vx = b[8] / 10; B.vy = b[9] / 10; B.vz = b[10] / 10;
  for (const e of d.ev || []) handleEv(e);
  NET.lastSt = performance.now();
}
// on a client: move yourself locally (feels instant), send position + hits to the host
function clientStep(dt) {
  const me = GM.players[GM.me]; me.swingT = Math.max(0, me.swingT - dt); for (const p of GM.players) if (p.id !== GM.me) p.swingT = Math.max(0, p.swingT - dt);
  if (me.r >= 0) { const ml = Math.hypot(me.inp.mx, me.inp.mz), k = ml > 1 ? 1 / ml : 1; me.vx = approach(me.vx, me.inp.mx * k * 4.4, 28 * dt); me.vz = approach(me.vz, me.inp.mz * k * 4.4, 28 * dt); me.x += me.vx * dt; me.z += me.vz * dt; clampToSquare(me); }
  if (hitN !== NET.sentHit || smashN !== NET.sentSmash) { const kind = smashN !== NET.sentSmash ? 'smash' : 'hit'; NET.sentHit = hitN; NET.sentSmash = smashN; const a = aimFor(me); me.swingT = 0.28; me.swingK = kind === 'smash' ? 2 : 1; try { NET.host.send({ t: 'hit', k: kind, ax: +a[0].toFixed(2), az: +a[1].toFixed(2) }); } catch (e) {} }
  if (SAVE.set.assist && me.r >= 0 && GM.ball.phase === 'live' && GM.ball.owner === me.r && GM.ball.bounces === 1 && me.swingT <= 0 && Math.hypot(GM.ball.x - me.x, GM.ball.z - me.z) < REACH && GM.ball.y < 1.5 && GM.ball.vy < 1.5) hitN++;
}
function netClientTick(dt) {
  NET.inT -= dt; const me = GM.players[GM.me];
  if (NET.inT <= 0 && NET.host && NET.host.open) { NET.inT = 0.05; try { NET.host.send({ t: 'st', x: +me.x.toFixed(2), z: +me.z.toFixed(2), yaw: +look.yaw.toFixed(3), pitch: +look.pitch.toFixed(3), vx: +me.vx.toFixed(1), vz: +me.vz.toFixed(1), tp: me.tp }); } catch (e) {} }
  if (NET.lastSt && performance.now() - NET.lastSt > 8000) { NET.lastSt = 0; toast('Connection to the host lost'); setTimeout(() => { if (NET.role === 'client') { netLeave(); quitToMenu(); netMsg('Lost connection to the host.'); } }, 1500); }
}
function netLeave() { const p = NET.peer; Object.assign(NET, { role: 'off', peer: null, conns: new Map(), host: null, members: [], outEv: [], lastSt: 0 }); try { p && p.destroy(); } catch (e) {} $('lobbyOv').classList.add('hide'); }
function openLobby() { $('lobbyOv').classList.remove('hide'); renderLobby(); } try { presencePut(); } catch (e) {}
function renderLobby() {
  if (NET.role === 'off') return; const host = NET.role === 'host';
  $('lobTitle').textContent = host ? 'Your room' : 'Room'; $('lobCode').textContent = NET.code; $('lobHost').classList.toggle('hide', !host); $('lobWait').classList.toggle('hide', host);
  $('lobInfo').textContent = NET.members.length + ' / ' + MAXP + ' players · 4 on the court, the rest wait in line' + (NET.members.length < 4 ? ' · bots fill the empty squares' : '');
  const l = $('lobList'); l.textContent = ''; for (const m of NET.members) { const d = document.createElement('div'); d.innerHTML = '<i></i><span></span>'; d.children[0].style.background = hex(m.color); d.children[1].textContent = m.name + (m.pid === 'host' ? ' 👑' : '') + (m.pid === NET.myPid ? ' (you)' : ''); l.appendChild(d); }
  if (host) { chips($('lobDiff'), Object.entries(DIFFS).map(([k, v]) => [k, v.n]), NET.cfg.diff, v => { NET.cfg.diff = v; lobbyBroadcast(); renderLobby(); }); chips($('lobPark'), Object.entries(PARKS).map(([k, v]) => [k, v.n]), NET.cfg.park, v => { NET.cfg.park = v; lobbyBroadcast(); renderLobby(); }); }
}
function chips(box, opts, cur, on) { box.textContent = ''; for (const [v, n] of opts) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (cur === v ? ' on' : ''); b.textContent = n; b.style.padding = '7px 11px'; b.style.fontSize = '13px'; b.onclick = () => on(v); box.appendChild(b); } }

/* ---------- menu ---------- */
function renderMenu() {
  try { checkPlaytime(); } catch (e) {}
  if (window.__META) window.__META.renderDaily();
  $('mCoins').textContent = '◎ ' + SAVE.coins.toLocaleString(); $('stWins').textContent = SAVE.wins; $('stKing').textContent = SAVE.stats ? SAVE.stats.king || 0 : 0; $('stGames').textContent = SAVE.games;
  $('howCard').classList.toggle('hide', !!SAVE.tutDone);
  const big = (box, list, cur, on) => { box.textContent = ''; for (const [k, n, d] of list) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (cur === k ? ' on' : ''); b.innerHTML = '<span></span><small></small>'; b.children[0].textContent = n; b.children[1].textContent = d || ''; b.onclick = () => on(k); box.appendChild(b); } };
  big($('diffList'), Object.entries(DIFFS).map(([k, m]) => [k, m.n, m.d]), SAVE.diff, k => { SAVE.diff = k; save(); renderMenu(); });
  big($('parkList'), Object.entries(PARKS).map(([k, m]) => [k, m.n, m.d]), SAVE.park, k => { SAVE.park = k; save(); renderMenu(); menuScene(); });
  const cl = $('colList'); cl.textContent = ''; COLORS.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (SAVE.color === i ? ' on' : ''); b.style.background = hex(c); b.setAttribute('aria-label', 'Colour ' + (i + 1)); b.onclick = () => { SAVE.color = i; save(); renderMenu(); }; cl.appendChild(b); });
  const bl = $('ballList'); bl.textContent = ''; for (const [k, bdef] of Object.entries(BALLS)) { const own = SAVE.balls.includes(k), b = document.createElement('button'); b.type = 'button'; b.className = 'hat ball' + (SAVE.ball === k ? ' on' : ''); b.innerHTML = '<i></i><span></span><small></small>';
    b.children[0].style.background = bdef.stripes ? 'conic-gradient(' + [bdef.c, ...bdef.stripes, bdef.c, ...bdef.stripes].map(hex).join(',') + ')' : hex(bdef.c); if (bdef.glow) b.children[0].style.boxShadow = '0 0 14px ' + hex(bdef.c); b.children[1].textContent = bdef.n; b.children[2].textContent = own ? (SAVE.ball === k ? 'Using' : 'Owned') : bdef.play ? '⏱ ' + fmtT(bdef.play - (SAVE.playT || 0)) + ' left' : bdef.ny ? '🎆 New Year only' : bdef.xmas ? '🎄 Christmas only' : '◎ ' + bdef.p.toLocaleString(); if (bdef.play) b.classList.add('playitem');
    b.onclick = () => { if (!own && bdef.ny) { b.children[2].textContent = '🎆 Free Dec 31 – Jan 2'; return; } if (!own && bdef.xmas) { b.children[2].textContent = '🎄 Free Dec 14 – Jan 2'; return; } if (!own && bdef.play) { b.children[2].textContent = '⏱ Play ' + fmtT(bdef.play) + ' to unlock'; return; } if (!own) { if (SAVE.coins < bdef.p) { b.children[2].textContent = 'Need ◎ ' + (bdef.p - SAVE.coins).toLocaleString(); return; } SAVE.coins -= bdef.p; SAVE.balls.push(k); tone(880, 0.15, 'triangle', 0.1); setTimeout(() => META.check(), 50); } SAVE.ball = k; setBallSkin(k); save(); renderMenu(); }; bl.appendChild(b); }
  $('playTime').textContent = '⏱ Time played: ' + fmtT(SAVE.playT || 0) + ' · dashed balls unlock free the longer you play';
  if (document.activeElement !== $('nameIn')) $('nameIn').value = SAVE.name || '';
}
$('nameIn').addEventListener('input', () => { SAVE.name = $('nameIn').value.replace(/[<>]/g, '').slice(0, 14); save(); });
for (const id of ['nameIn', 'codeJoin', 'codeIn', 'acEmail', 'acPass']) { $(id).addEventListener('keydown', e => e.stopPropagation()); $(id).addEventListener('keyup', e => e.stopPropagation()); }
function rosterOffline() { const names = RIVALS.slice().sort(() => Math.random() - 0.5); return [{ name: SAVE.name || 'You', color: COLORS[SAVE.color] }, ...[0, 1, 2].map(i => ({ name: names[i], color: COLORS[(SAVE.color + 3 + i * 2) % COLORS.length], bot: true }))]; }
$('playBtn').onclick = () => { audio(); startMatch({ park: SAVE.park, diff: SAVE.diff }, rosterOffline(), 0); };
$('tutGo').onclick = () => startTutorial();
$('hostBtn').onclick = () => { if (NET.role !== 'off') { openLobby(); return; } hostRoom(); };
$('joinBtn').onclick = () => { if (NET.role !== 'off') { openLobby(); return; } joinRoom($('codeJoin').value); };
$('codeJoin').addEventListener('keydown', e => { if (e.key === 'Enter') $('joinBtn').click(); });
$('lobStart').onclick = () => startOnline();
$('lobLeave').onclick = () => { netLeave(); netMsg('You left the room.'); };
$('againBtn').onclick = () => { if (GM && GM.tutAgain) { startMatch({ park: SAVE.park, diff: SAVE.diff }, rosterOffline(), 0); return; } if (NET.role === 'off') { startMatch({ park: SAVE.park, diff: SAVE.diff }, rosterOffline(), 0); return; }
  clearMatchVis(); GM = null; state = 'menu'; hideAllOv(); $('hud').classList.add('hide'); $('touch').classList.add('hide'); $('menu').classList.remove('hide'); menuScene(); renderMenu(); openLobby(); if (NET.role === 'host') lobbyBroadcast(); };
$('menuBtn').onclick = quitToMenu; $('quitBtn').onclick = quitToMenu; $('resumeBtn').onclick = togglePause; $('pauseBtn').onclick = togglePause;
$('howGo').onclick = e => { e.preventDefault(); $('howOv').classList.remove('hide'); }; $('howClose').onclick = () => $('howOv').classList.add('hide'); $('pHowBtn').onclick = () => $('howOv').classList.remove('hide');
$('acPill').onclick = () => { const c = $('acctCard'); c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.style.boxShadow = '0 0 0 2px var(--sea)'; setTimeout(() => c.style.boxShadow = '', 1400); if (!CLOUD.user) setTimeout(() => $('acEmail').focus({ preventScroll: true }), 500); };

/* ---------- playtime rewards: time spent in matches, saved to your account ---------- */
function fmtT(sec) { sec = Math.max(0, sec | 0); const h = sec / 3600 | 0, m = (sec % 3600) / 60 | 0; return h ? h + 'h' + (m ? ' ' + m + 'm' : '') : Math.max(1, m) + 'm'; }
const SOC = { game: 'Four Square Smash', pre: 'fs', rooms: true };
/* ---------- 👥 friends (one friend code for every Ninebolt game) + 💬 quick chat in online rooms ---------- */
const NB_GAMES = { ki: ['Knockout Isles', '/Knockout-Isles/'], fs: ['Four Square Smash', '/4-square-smash/'], si: ['Send It', '/Send-It-/'], br: ['Boltrush', '/Boltrush/'] };
const FR = { list: (() => { const out = []; for (const k of ['nb-friends', 'dl-cfriends']) { try { const a = JSON.parse(localStorage.getItem(k) || '[]'); if (Array.isArray(a)) for (const u of a) if (typeof u === 'string' && u.length < 64 && !out.includes(u)) out.push(u); } catch (e) {} } return out.slice(0, 60); })(), data: {} };
function frSave() { try { localStorage.setItem('nb-friends', JSON.stringify(FR.list)); localStorage.setItem('dl-cfriends', JSON.stringify(FR.list)); } catch (e) {} }
const fcodeOf = uid => (uid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase();
const frMsg = t => { const m = $('frMsg'); if (m) m.textContent = t || ''; };
function myRoom() { return SOC.rooms && NET.role !== 'off' && NET.code && state !== 'play' && state !== 'paused' ? SOC.pre + ':' + NET.code : ''; }
function presencePut() {
  if (!CLOUD.user || !CLOUD.db) return;
  CLOUD.db.collection('presence').doc(CLOUD.user.uid).set({ name: String(SAVE.name || 'Player').slice(0, 16), code: fcodeOf(CLOUD.user.uid), at: Date.now(), party: '', playing: SOC.game, room: myRoom() }).catch(() => {});
}
async function friendsRefresh() {
  if (!CLOUD.user || !CLOUD.db) { renderFriends(); return; }
  await Promise.all(FR.list.map(uid => CLOUD.db.collection('presence').doc(uid).get().then(d => { if (d.exists) FR.data[uid] = d.data(); }).catch(() => {})));
  renderFriends();
}
function renderFriends() {
  const box = $('frList'), mine = $('frMine'); if (!box) return; box.textContent = '';
  if (mine) mine.innerHTML = CLOUD.user ? 'Your friend code: <b class="fcode"></b> · the same in every Ninebolt game' : 'Sign in to your account (below) to get a friend code and see when friends are online.';
  if (CLOUD.user && mine) mine.querySelector('.fcode').textContent = fcodeOf(CLOUD.user.uid);
  if (!FR.list.length) { const e = document.createElement('div'); e.className = 'best'; e.textContent = 'No friends added yet. Swap friend codes and add each other.'; box.appendChild(e); return; }
  const rows = FR.list.map(uid => { const d = FR.data[uid] || {}; return { uid, d, on: !!(d.at && Date.now() - d.at < 150000) }; }).sort((a, b) => b.on - a.on);
  for (const { uid, d, on } of rows) {
    const row = document.createElement('div'); row.className = 'fr'; const dot = document.createElement('i'); dot.className = 'dot' + (on ? ' on' : ''); row.appendChild(dot);
    const nm = document.createElement('b'); nm.textContent = (d.name || 'Friend') + (on ? ' · ' + (d.playing ? 'in ' + d.playing : 'online') : ' · offline'); row.appendChild(nm);
    const rm = on && typeof d.room === 'string' ? d.room.match(/^(ki|fs|si|br):([A-Z]{4})$/) : null;
    if (rm) { const j = document.createElement('button'); j.type = 'button'; j.className = 'go sea'; j.textContent = rm[1] === SOC.pre ? 'Join' : 'Join in ' + NB_GAMES[rm[1]][0];
      j.onclick = () => { if (rm[1] === SOC.pre) { if (NET.role !== 'off') { frMsg('Leave your room first.'); return; } if ($('codeJoin')) $('codeJoin').value = rm[2]; joinRoom(rm[2]); } else location.href = NB_GAMES[rm[1]][1] + '?join=' + rm[2]; }; row.appendChild(j); }
    const x = document.createElement('button'); x.type = 'button'; x.className = 'go alt'; x.textContent = '✕'; x.title = 'Remove friend'; x.onclick = () => { FR.list = FR.list.filter(u => u !== uid); frSave(); renderFriends(); }; row.appendChild(x);
    box.appendChild(row);
  }
}
async function friendAdd() {
  const code = ($('frIn').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 6) { frMsg('Friend codes are 6 letters/numbers.'); return; }
  if (!CLOUD.user || !CLOUD.db) { frMsg('Sign in first (Account, below).'); return; }
  if (code === fcodeOf(CLOUD.user.uid)) { frMsg('That’s your own code 😄'); return; }
  frMsg('Looking…');
  try { const q = await CLOUD.db.collection('presence').where('code', '==', code).limit(1).get();
    if (!q.docs.length) { frMsg('No player with that code yet (they need to sign in once).'); return; }
    const uid = q.docs[0].id; if (!FR.list.includes(uid)) { FR.list.unshift(uid); frSave(); } FR.data[uid] = q.docs[0].data(); $('frIn').value = ''; frMsg('Friend added: ' + (FR.data[uid].name || 'Player') + ' 🎉'); renderFriends();
  } catch (e) { frMsg('Could not add friend right now. Try again.'); }
}
function frOnAuth() { presencePut(); friendsRefresh(); }
setInterval(() => { if (!CLOUD.user || document.hidden) return; presencePut(); if (state === 'menu') friendsRefresh(); }, 45000);
setTimeout(() => { try { $('frAdd').onclick = friendAdd; $('frIn').addEventListener('keydown', e => { if (e.key === 'Enter') friendAdd(); }); renderFriends(); } catch (e) {} }, 0);
// 💬 quick chat: preset messages only (nothing to moderate), sent to everyone in your online room
const QC = ['👋 Hi!', 'GG 🤝', 'Nice! 🔥', "Let's go! 💪", '😂😂', 'Oops 😅', 'Rematch? 🔁', 'Good luck! 🍀', 'Wait for me ⏳', 'Ready! ✅'];
const QCS = { last: 0, peers: {} };
function qcShow(name, k) {
  const t = QC[k | 0]; if (!t) return; const f = $('qcFeed'), line = document.createElement('div'), b = document.createElement('b'); b.textContent = String(name || 'Player').slice(0, 14) + ': '; line.appendChild(b); line.appendChild(document.createTextNode(t));
  f.appendChild(line); while (f.children.length > 5) f.firstChild.remove(); setTimeout(() => line.classList.add('out'), 6000); setTimeout(() => line.remove(), 6600);
  const lob = $('qcLobFeed'); if (lob) { const l2 = line.cloneNode(true); l2.classList.remove('out'); lob.appendChild(l2); while (lob.children.length > 4) lob.firstChild.remove(); }
  try { tone(1046, 0.06, 'triangle', 0.05); } catch (e) {}
}
function qcSend(k) {
  if (!SOC.rooms || NET.role === 'off') return; const now = performance.now(); if (now - QCS.last < 1200) return; QCS.last = now;
  if (NET.role === 'host') { const n = String(SAVE.name || 'Host').slice(0, 14); qcShow(n, k); netSend({ t: 'qc', n, k }); } else { try { NET.host.send({ t: 'qc', k }); } catch (e) {} }
  $('qcBar').classList.add('hide');
}
function qcHost(pid, k) { // a player in my room said something: pass it on to everyone
  const now = performance.now(); if (now - (QCS.peers[pid] || 0) < 1000 || !QC[k | 0]) return; QCS.peers[pid] = now;
  const m = NET.members.find(x => x.pid === pid), n = String(m ? m.name : 'Player').slice(0, 14); qcShow(n, k); netSend({ t: 'qc', n, k: k | 0 });
}
setTimeout(() => { try {
  for (const id of ['qcBar', 'qcLob']) { const box = $(id); QC.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = e => { e.stopPropagation(); qcSend(i); }; box.appendChild(b); }); }
  $('qcBtn').onclick = e => { e.stopPropagation(); $('qcBar').classList.toggle('hide'); };
  setInterval(() => { const on = SOC.rooms && NET.role !== 'off' && (state === 'play' || state === 'paused'); $('qcBtn').classList.toggle('hide', !on); if (!on) $('qcBar').classList.add('hide'); }, 400);
} catch (e) {} }, 0);
// links like ?join=ABCD (from a friend's Join button in another game) open that room
setTimeout(() => { try { const j = new URLSearchParams(location.search).get('join'); if (SOC.rooms && j && /^[A-Za-z]{4}$/.test(j)) { history.replaceState(null, '', location.pathname); setTimeout(() => { if (NET.role === 'off') { if ($('codeJoin')) $('codeJoin').value = j.toUpperCase(); joinRoom(j); } }, 1500); } } catch (e) {} }, 0);
function checkPlaytime() { if (NY && !SAVE.balls.includes('ny27')) { SAVE.balls.push('ny27'); save(); setTimeout(() => { try { toast('🎆 Happy New Year! Free Midnight ball'); } catch (e) {} }, 1600); } if (XMAS && !SAVE.balls.includes('xmas')) { SAVE.balls.push('xmas'); save(); setTimeout(() => { try { toast('🎄 Merry Christmas! Free Ornament ball'); } catch (e) {} }, 600); } let got = null; for (const [k, d] of Object.entries(BALLS)) if (d.play && (SAVE.playT || 0) >= d.play && !SAVE.balls.includes(k)) { SAVE.balls.push(k); got = d; } if (got) { save(); try { toast('⏱ Playtime reward unlocked: ' + got.n + ' ball!'); } catch (e) {} } }
setInterval(() => { if (state === 'play' && GM && !document.hidden) { SAVE.playT = (SAVE.playT || 0) + 5; checkPlaytime(); if (((SAVE.playT / 5) | 0) % 6 === 0) save(); } }, 5000);

/* ---------- settings ---------- */
const SETS = [['Sound', 'vol', [['Off', 0], ['Low', 0.4], ['Med', 0.7], ['Max', 1]]], ['Look speed', 'sens', [['Slow', 0.65], ['Normal', 1], ['Fast', 1.45]]], ['Invert look', 'invert', [['Off', false], ['On', true]]],
  ['Auto swing (easier)', 'assist', [['Off', false], ['On', true]]], ['Touch buttons', 'tsize', [['Small', 0.82], ['Normal', 1], ['Big', 1.15]]], ['Graphics', 'gfx', [['High', 'high'], ['Fast', 'fast']]]];
function renderSettings() { const box = $('setRows'); box.textContent = '';
  for (const [label, key, opts] of SETS) { const row = document.createElement('div'); row.className = 'setrow'; const b = document.createElement('b'); b.textContent = label; row.appendChild(b); const r = document.createElement('div'); r.className = 'row'; chips(r, opts.map(([n, v]) => [v, n]), SAVE.set[key], v => { SAVE.set[key] = v; save(); applySettings(); renderSettings(); }); row.appendChild(r); box.appendChild(row); }
  renderAdmin(); }
function applySettings() { if (MGAIN) MGAIN.gain.value = SAVE.set.vol; resize(); fitTouch(); }
$('setBtn').onclick = $('pSetBtn').onclick = () => { renderSettings(); $('setOv').classList.remove('hide'); $('codeMsg').textContent = ''; };
$('setClose').onclick = () => $('setOv').classList.add('hide');

/* ---------- codes + admin: only SHA-256 fingerprints live here, never the codes ---------- */
const H_ADMIN = '862a815e9512382a801b71be47e9283272aea7790b92753b8f627c5848913798', GIFT_SALT = '776591c1838551af13bbad24';
async function sha256(t) { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; } }
const isAdmin = () => SAVE.admin === H_ADMIN.slice(0, 16);
function applyGift(pl) { if (pl[0] === 'C' && +pl.slice(1) > 0) { const n = Math.min(100000, +pl.slice(1)); SAVE.coins += n; return '◎ ' + n.toLocaleString() + ' coins'; } if (pl === 'B') { for (const k in BALLS) if (!SAVE.balls.includes(k)) SAVE.balls.push(k); return 'every ball'; } return ''; }
async function makeGift(pl) { return 'FS-' + pl + '-' + (await sha256(GIFT_SALT + pl)).slice(0, 8).toUpperCase(); }
async function redeem() {
  const v = ($('codeIn').value || '').trim().toUpperCase().replace(/\s+/g, ''), msg = t => { $('codeMsg').textContent = t; $('codeIn').value = ''; }; if (!v) return;
  if (await sha256(v) === H_ADMIN) { SAVE.admin = H_ADMIN.slice(0, 16); save(); msg('Admin unlocked 🛠️ (panel is just below)'); renderAdmin(); return; }
  const m = /^FS-([A-Z0-9]+)-([0-9A-F]{8})$/.exec(v);
  if (m) { const used = SAVE.gifts || (SAVE.gifts = []); if ((await sha256(GIFT_SALT + m[1])).slice(0, 8).toUpperCase() !== m[2]) { msg('That code is not valid.'); return; } if (used.includes(m[2])) { msg('That code was already used on this device.'); return; }
    const g = applyGift(m[1]); if (!g) { msg('That code is not valid.'); return; } used.push(m[2]); save(); renderMenu(); msg('🎁 Gift received: ' + g + '!'); tone(880, 0.2, 'triangle', 0.12); return; }
  msg('That code was not recognised. Check it and try again.');
}
$('codeGo').onclick = redeem; $('codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') redeem(); });
function renderAdmin() { $('admBox').classList.toggle('hide', !isAdmin()); if (!isAdmin()) { ADM.king = false; return; } $('admKing').textContent = 'Start as King: ' + (ADM.king ? 'ON' : 'OFF');
  const gr = $('admGiftRow'); if (!gr.children.length) for (const [n, pl] of [['◎ 1,000', 'C1000'], ['◎ 5,000', 'C5000'], ['◎ 25,000', 'C25000'], ['All balls', 'B']]) { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip'; c.textContent = n; c.onclick = async () => { const code = await makeGift(pl); $('admGiftOut').value = code; try { await navigator.clipboard.writeText(code); $('codeMsg').textContent = 'Gift code copied: ' + code; } catch (e) {} }; gr.appendChild(c); } }
$('admCoins').onclick = () => { if (!isAdmin()) return; SAVE.coins += 10000; save(); renderMenu(); $('codeMsg').textContent = '+◎ 10,000'; };
$('admBalls').onclick = () => { if (!isAdmin()) return; applyGift('B'); save(); renderMenu(); $('codeMsg').textContent = 'All balls unlocked'; };
$('admKing').onclick = () => { if (!isAdmin()) return; ADM.king = !ADM.king; renderAdmin(); };
$('admReset').onclick = () => { if (!isAdmin() || !confirm('Reset coins, balls and stats on this device?')) return; Object.assign(SAVE, { coins: 0, balls: ['classic'], ball: 'classic', wins: 0, games: 0 }); save(); renderMenu(); $('codeMsg').textContent = 'Progress reset on this device.'; };
$('admLeave').onclick = () => { delete SAVE.admin; save(); renderAdmin(); $('codeMsg').textContent = 'Left admin.'; };

/* ---------- account (same Firebase accounts as every Ninebolt game; progress lives in the 'fs' field) ---------- */
const FB_CFG = { apiKey: 'AIzaSyAptGcd7k_mjVwkZPdnMLgR-4KPABtBOPU', authDomain: 'dustline-8da4d.firebaseapp.com', projectId: 'dustline-8da4d', storageBucket: 'dustline-8da4d.firebasestorage.app', messagingSenderId: '288529644668', appId: '1:288529644668:web:edb5d96554bc6d647eddf9' };
const CLOUD = { ready: null, auth: null, db: null, user: null, busy: false, timer: 0, last: '', seen: false };
const acMsg = t => { $('acMsg').textContent = t || ''; };
function cloudInit() {
  if (CLOUD.ready) return CLOUD.ready; const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
  CLOUD.ready = loadJs(base + 'firebase-app-compat.js').then(() => Promise.all([loadJs(base + 'firebase-auth-compat.js'), loadJs(base + 'firebase-firestore-compat.js')])).then(() => {
    if (!(firebase.apps && firebase.apps.length)) firebase.initializeApp(FB_CFG); CLOUD.auth = firebase.auth(); CLOUD.db = firebase.firestore();
    CLOUD.auth.onAuthStateChanged(u => { CLOUD.user = u || null; acUI(); if (u) cloudSync(true); try { frOnAuth(); } catch (e) {} }); return true;
  }).catch(e => { CLOUD.ready = null; acMsg('Could not reach the account server. Check your internet and try again.'); throw e; });
  return CLOUD.ready;
}
function acUI() { const u = CLOUD.user; $('acPillTxt').textContent = u ? u.email + ' · saved' : 'Sign in to save your progress'; $('acPill').classList.toggle('on', !!u); $('acOut').classList.toggle('hide', !!u); $('acInBox').classList.toggle('hide', !u); if (u) $('acWho').textContent = 'Signed in as ' + u.email + (SAVE.cloudAt ? ' · saved ' + new Date(SAVE.cloudAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''); }
const PROG = ['coins', 'balls', 'wins', 'games', 'ach', 'playT'];
function mergeSave(a, b) { return { playT: Math.max(+a.playT || 0, +b.playT || 0), coins: Math.max(+a.coins || 0, +b.coins || 0), wins: Math.max(+a.wins || 0, +b.wins || 0), games: Math.max(+a.games || 0, +b.games || 0), balls: [...new Set(['classic', ...(a.balls || []), ...(b.balls || [])])].filter(k => BALLS[k]), ach: Object.assign({}, b.ach || {}, a.ach || {}) }; }
const progKey = o => JSON.stringify(PROG.map(k => o[k]));
async function cloudSync(startup) {
  if (!CLOUD.user || CLOUD.busy) return; CLOUD.busy = true;
  try { const ref = CLOUD.db.collection('saves').doc(CLOUD.user.uid), local = {}; for (const k of PROG) local[k] = SAVE[k];
    let cloud = null; if (startup || !CLOUD.seen) { const snap = await ref.get(); cloud = snap.exists && snap.data().fs ? snap.data().fs : null; CLOUD.seen = true; }
    const merged = cloud ? mergeSave(local, cloud) : mergeSave(local, local), before = progKey(local); Object.assign(SAVE, merged); if (!SAVE.balls.includes(SAVE.ball)) SAVE.ball = 'classic';
    const key = progKey(merged); if (cloud ? progKey(cloud) !== key : key !== CLOUD.last) { await ref.set({ fs: merged, fsAt: Date.now() }, { merge: true }); CLOUD.last = key; }
    CLOUD.db.collection('lb_fs').doc(CLOUD.user.uid).set({ name: String(SAVE.name || 'Player').slice(0, 14), wins: +SAVE.wins || 0, games: +SAVE.games || 0, king: +(SAVE.stats && SAVE.stats.king) || 0, at: Date.now() }).catch(() => {});
    SAVE.cloudAt = Date.now(); try { localStorage.setItem('foursquare', JSON.stringify(SAVE)); } catch (e) {}
    if (startup) acMsg(cloud ? (before !== key ? 'Loaded your account progress ✓' : 'Your progress matches your account ✓') : 'Progress on this device is now saved to your account ✓');
    if (before !== key && state === 'menu') renderMenu(); acUI();
  } catch (e) { acMsg(errText(e)); } finally { CLOUD.busy = false; }
}
function cloudSoon() { if (!CLOUD.user) return; clearTimeout(CLOUD.timer); CLOUD.timer = setTimeout(() => cloudSync(false), 3000); }
const ERRS = { 'auth/invalid-email': 'That email does not look right.', 'auth/missing-password': 'Type a password.', 'auth/weak-password': 'Password needs at least 6 characters.', 'auth/email-already-in-use': 'There is already an account with that email. Tap Sign in instead.', 'auth/invalid-credential': 'Wrong email or password, or no account yet. New here? Tap Create account.', 'auth/wrong-password': 'Wrong password.', 'auth/user-not-found': 'No account with that email yet. Tap Create account.', 'auth/too-many-requests': 'Too many tries. Wait a minute and try again.', 'auth/network-request-failed': 'No internet connection. Try again.' };
const errText = e => ERRS[e && e.code] || ('Something went wrong' + (e && e.code ? ' (' + e.code + ')' : '') + '. Try again.');
{ const creds = () => [($('acEmail').value || '').trim(), $('acPass').value || ''];
  const go = async (fn, msg) => { acMsg(msg); try { await cloudInit(); const [e, p] = creds(); await fn(e, p); $('acPass').value = ''; acMsg('Signed in ✓ Checking your progress…'); } catch (e) { if (e && e.message !== 'load') acMsg(errText(e)); } };
  $('acIn').onclick = () => go((e, p) => CLOUD.auth.signInWithEmailAndPassword(e, p), 'Signing in…');
  $('acUp').onclick = () => go((e, p) => CLOUD.auth.createUserWithEmailAndPassword(e, p), 'Creating your account…');
  $('acForgot').onclick = async () => { const e = creds()[0]; if (!e) { acMsg('Type your email first, then tap Forgot password.'); return; } try { await cloudInit(); await CLOUD.auth.sendPasswordResetEmail(e); acMsg('Reset email sent to ' + e + '. Check your inbox (and spam).'); } catch (er) { acMsg(errText(er)); } };
  $('acSync').onclick = async () => { acMsg('Syncing…'); await cloudSync(true); };
  $('acOutBtn').onclick = async () => { try { await cloudSync(false); } catch (e) {} try { await CLOUD.auth.signOut(); } catch (e) {} CLOUD.seen = false; CLOUD.last = ''; acMsg('Signed out. Your progress stays on this device and in your account.'); };
  $('acPass').addEventListener('keydown', e => { if (e.key === 'Enter') $('acIn').click(); });
  setTimeout(() => cloudInit().catch(() => {}), 1500);
  document.addEventListener('visibilitychange', () => { if (document.hidden && CLOUD.user) cloudSync(false); }); }

/* ---------- installable app ---------- */
{ const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone, iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let installEv = null; if (!standalone && iOS) $('appBtn').classList.remove('hide');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (!standalone) $('appBtn').classList.remove('hide'); });
  $('appBtn').onclick = () => { if (installEv) { installEv.prompt(); installEv = null; $('appBtn').classList.add('hide'); } else location.href = 'FourSquareSmash.mobileconfig'; }; }

/* ---------- achievements list ---------- */
const STAT_DEFAULTS = { matches: 0, online: 0, king: 0, kingRunBest: 0, crowned: 0, smashOuts: 0, hits: 0, dailies: 0 };
const ACH = [
  { id: 'm1', ico: '🏐', n: 'Recess!', d: 'Play your first match', r: 50, goal: 1, val: () => SAVE.stats.matches },
  { id: 'w1', ico: '🏆', n: 'Playground champ', d: 'Win a match', r: 100, goal: 1, val: () => SAVE.wins },
  { id: 'w10', ico: '🥇', n: 'Legend of recess', d: 'Win 10 matches', r: 400, goal: 10, val: () => SAVE.wins },
  { id: 'crown', ico: '👑', n: 'Crowned', d: 'Make it to the King square', r: 75, goal: 1, val: () => SAVE.stats.crowned },
  { id: 'reign', ico: '🏰', n: 'Long live the King', d: 'Survive 5 rallies in a row as King', r: 200, goal: 5, val: () => SAVE.stats.kingRunBest },
  { id: 'king50', ico: '💎', n: 'Royal', d: 'Survive 50 rallies as King', r: 300, goal: 50, val: () => SAVE.stats.king },
  { id: 'smash', ico: '💥', n: 'Smashed it', d: 'Get someone out with a smash', r: 100, goal: 1, val: () => SAVE.stats.smashOuts },
  { id: 'hits', ico: '✋', n: 'Rally master', d: 'Hit the ball 200 times', r: 200, goal: 200, val: () => SAVE.stats.hits },
  { id: 'online', ico: '🌐', n: 'Squad up', d: 'Play an online match with friends', r: 100, goal: 1, val: () => SAVE.stats.online },
  { id: 'balls', ico: '🎨', n: 'Ball collector', d: 'Own 3 balls', r: 100, goal: 3, val: () => SAVE.balls.length },
  { id: 'daily7', ico: '📅', n: 'Regular', d: 'Claim 7 daily rewards', r: 200, goal: 7, val: () => SAVE.stats.dailies },
];

/* ---------- daily rewards + achievements (shared Ninebolt design) ---------- */
const META = (() => {
  const DAILY = [50, 75, 100, 150, 200, 250, 400];
  const dayKey = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  SAVE.daily = Object.assign({ last: '', streak: 0 }, SAVE.daily || {});
  SAVE.ach = SAVE.ach || {};
  SAVE.stats = Object.assign({}, STAT_DEFAULTS, SAVE.stats || {});
  const css = document.createElement('style');
  css.textContent = `
    .achpop { position: fixed; left: 50%; top: calc(max(10px, env(safe-area-inset-top)) + 6px); transform: translate(-50%, -140%); z-index: 9000; display: flex; gap: 12px; align-items: center; padding: 10px 16px 10px 12px; border-radius: 14px; background: rgba(14,15,22,.94); border: 1px solid rgba(255,210,63,.6); box-shadow: 0 12px 40px rgba(0,0,0,.5); transition: transform .45s cubic-bezier(.2,.9,.25,1.2); pointer-events: none; max-width: calc(100vw - 24px); }
    .achpop.show { transform: translate(-50%, 0); }
    .achpop i { font-style: normal; font-size: 30px; } .achpop b { display: block; font: 800 11px system-ui; letter-spacing: .18em; color: #ffd23f; } .achpop span { font: 800 15px system-ui; color: #fff; } .achpop small { display: block; color: rgba(255,255,255,.6); font: 600 12px system-ui; }
    .achlist { display: grid; gap: 6px; margin: 8px 0 12px; max-height: 58vh; overflow-y: auto; }
    .achrow { display: grid; grid-template-columns: 36px 1fr auto; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 10px; background: rgba(255,255,255,.04); }
    .achrow i { font-style: normal; font-size: 24px; text-align: center; filter: grayscale(1); opacity: .45; } .achrow.done i { filter: none; opacity: 1; }
    .achrow b { display: block; font-size: 14px; } .achrow small { color: rgba(255,255,255,.6); font-size: 12px; } .achrow em { font-style: normal; font-weight: 800; font-size: 13px; color: rgba(255,255,255,.5); white-space: nowrap; } .achrow.done em { color: #6aff7a; }
    .achbar { height: 6px; border-radius: 3px; background: rgba(255,255,255,.1); overflow: hidden; margin-top: 4px; } .achbar u { display: block; height: 100%; background: #ffd23f; }
    .dailyrow { display: flex; gap: 5px; margin: 8px 0 10px; } .dailyrow div { flex: 1; text-align: center; padding: 6px 2px; border-radius: 8px; background: rgba(255,255,255,.05); font: 800 11px system-ui; color: rgba(255,255,255,.55); }
    .dailyrow div.got { background: rgba(106,255,122,.14); color: #6aff7a; } .dailyrow div.now { background: rgba(255,210,63,.2); color: #ffd23f; outline: 1px solid #ffd23f; }`;
  document.head.appendChild(css);

  // achievement popup
  const pop = document.createElement('div'); pop.className = 'achpop'; pop.innerHTML = '<i></i><div><b>ACHIEVEMENT UNLOCKED</b><span></span><small></small></div>'; document.body.appendChild(pop);
  const queue = []; let busy = false;
  function showNext() { if (busy || !queue.length) return; busy = true; const a = queue.shift(); pop.children[0].textContent = a.ico; pop.querySelector('span').textContent = a.n; pop.querySelector('small').textContent = a.d + ' · +◎ ' + a.r;
    requestAnimationFrame(() => pop.classList.add('show')); try { tone(784, 0.12, 'triangle', 0.12); setTimeout(() => tone(1175, 0.2, 'triangle', 0.12), 110); } catch (e) {}
    setTimeout(() => { pop.classList.remove('show'); setTimeout(() => { busy = false; showNext(); }, 500); }, 3000); }
  function unlock(id) { const a = ACH.find(x => x.id === id); if (!a || SAVE.ach[id]) return; SAVE.ach[id] = Date.now(); SAVE.coins += a.r; save(); queue.push(a); showNext(); try { if (state === 'menu') renderMenu(); } catch (e) {} }
  function check() { for (const a of ACH) if (!SAVE.ach[a.id] && a.goal && a.val() >= a.goal) unlock(a.id); }
  function bump(stat, n = 1) { SAVE.stats[stat] = (SAVE.stats[stat] || 0) + n; check(); }

  // achievements overlay
  const ov = document.createElement('div'); ov.className = 'ov hide'; ov.id = 'achOv'; ov.style.zIndex = 45;
  ov.innerHTML = '<div class="card"><h3>🏆 Achievements</h3><div class="best" id="achSum"></div><div class="achlist" id="achList"></div><button class="go" type="button" id="achClose">Done</button></div>';
  document.body.appendChild(ov); ov.querySelector('#achClose').onclick = () => ov.classList.add('hide'); ov.addEventListener('click', e => { if (e.target === ov) ov.classList.add('hide'); });
  function openList() {
    const list = ov.querySelector('#achList'); list.textContent = ''; let done = 0;
    for (const a of ACH) { const got = !!SAVE.ach[a.id]; if (got) done++; const row = document.createElement('div'); row.className = 'achrow' + (got ? ' done' : '');
      const prog = !got && a.goal > 1 ? Math.min(1, a.val() / a.goal) : 0;
      row.innerHTML = '<i></i><div><b></b><small></small>' + (prog ? '<div class="achbar"><u></u></div>' : '') + '</div><em></em>';
      row.children[0].textContent = a.ico; row.querySelector('b').textContent = a.n; row.querySelector('small').textContent = a.d + (prog ? ' (' + Math.floor(a.val()) + ' / ' + a.goal + ')' : ''); if (prog) row.querySelector('u').style.width = Math.round(prog * 100) + '%';
      row.querySelector('em').textContent = got ? '✓ Done' : '◎ ' + a.r; list.appendChild(row); }
    ov.querySelector('#achSum').textContent = done + ' of ' + ACH.length + ' unlocked · rewards add straight to your coins';
    ov.classList.remove('hide');
  }

  // daily reward card (in the menu)
  const card = document.createElement('div'); card.className = 'card hide'; card.id = 'dailyCard';
  card.innerHTML = '<h3>🎁 Daily reward</h3><div class="best" id="dailyTxt"></div><div class="dailyrow" id="dailyRow"></div><button class="go" type="button" id="dailyGo">Claim</button>';
  function dailyState() { const today = dayKey(), y = new Date(); y.setDate(y.getDate() - 1); const cont = SAVE.daily.last === dayKey(y);
    return { claimed: SAVE.daily.last === today, day: SAVE.daily.last === today ? SAVE.daily.streak : (cont ? SAVE.daily.streak % 7 + 1 : 1) }; }
  function renderDaily() {
    const st = dailyState(); card.classList.toggle('hide', st.claimed);
    if (st.claimed) return; const amt = DAILY[st.day - 1];
    card.querySelector('#dailyTxt').textContent = 'Day ' + st.day + ' of 7 · come back every day for bigger rewards' + (st.day === 1 && SAVE.daily.streak > 1 ? ' (streak restarted)' : '');
    card.querySelector('#dailyRow').innerHTML = DAILY.map((c, i) => '<div class="' + (i + 1 < st.day ? 'got' : i + 1 === st.day ? 'now' : '') + '">D' + (i + 1) + '<br>' + c + '</div>').join('');
    card.querySelector('#dailyGo').textContent = 'Claim ◎ ' + amt;
  }
  card.querySelector('#dailyGo').onclick = () => { const st = dailyState(); if (st.claimed) return; SAVE.daily = { last: dayKey(), streak: st.day }; SAVE.coins += DAILY[st.day - 1];
    bump('dailies'); save(); try { tone(660, 0.1, 'triangle', 0.12); setTimeout(() => tone(990, 0.18, 'triangle', 0.12), 90); } catch (e) {} renderDaily(); try { renderMenu(); } catch (e) {} };
  return { unlock, bump, check, openList, card, renderDaily, dayKey };
})();

window.__META = META;
$('howCard').after(META.card);
{ const ab = document.createElement('button'); ab.type = 'button'; ab.className = 'go alt'; ab.style.width = 'auto'; ab.textContent = '🏆 Achievements'; ab.onclick = () => META.openList(); $('setBtn').after(ab); }
META.check();

/* ---------- boot ---------- */
window.__nbBusy = () => state === 'play' || state === 'paused' || NET.role !== 'off';
try { if (sessionStorage.getItem('fs-upd')) { sessionStorage.removeItem('fs-upd'); setTimeout(() => { try { netMsg('✨ Updated to the newest version!'); } catch (e) {} }, 2600); } } catch (e) {}
if (isTouch) $('howCtl').textContent = 'Look: drag on the right · Move: joystick on the left · HIT and 💥 SMASH buttons · Turn on Auto swing in Settings if hitting feels tricky';
renderMenu(); fitTouch();
setTimeout(() => { if (NY) FW.init(scene, { r: 42, h: 26, size: 2.0, s: 0.8 }); if (XMAS) XM.addSnow(30, isTouch ? 900 : 1600, 0.35); try { checkPlaytime(); } catch (e) {} menuScene(); loop(); requestAnimationFrame(() => requestAnimationFrame(() => { try { window.__splashReady && window.__splashReady(); } catch (e) {} })); }, 80);
window.__fs = { turn, canHit, get GM() { return GM; }, get state() { return state; }, get NET() { return NET; }, SAVE, look, startMatch, rosterOffline, startTutorial, hostStep: dt => hostStep(dt), attemptHit, aimFor, predictLanding, sqAt, TUT, doHit, hostRoom, joinRoom };
})();
