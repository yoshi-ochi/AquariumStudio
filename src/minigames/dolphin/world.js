import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (u) => u * u * (3 - 2 * u);
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);

/* ---------- renderer / camera ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe6f7);
scene.fog = new THREE.Fog(0xbfe6f7, 45, 130);

// トレーナー側（ステージ）から、水槽越しに観客席を見る
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
camera.position.set(0, 4.2, 13);
const camLook = new THREE.Vector3(0, 1.2, -5);
const view = { follow: 0.12 };

function resize() {
  const w = window.innerWidth, h = window.innerHeight, a = w / h;
  renderer.setSize(w, h, false);
  camera.aspect = a;
  // 縦長の画面では画角を広げ、足りないぶんは後ろへ下がり、イルカを追う量を増やす
  const fov = clamp(THREE.MathUtils.radToDeg(2 * Math.atan(0.82 / a)), 55, 78);
  const half = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * a;
  const dist = clamp(10.5 / half, 13, 22);
  camera.fov = fov;
  camera.position.set(0, 4.2 + (dist - 13) * 0.3, dist);
  view.follow = clamp(0.12 + (1 - (half * dist) / 10.5) * 0.5, 0.12, 0.4);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

scene.add(new THREE.HemisphereLight(0xe6f6ff, 0x4a6a7a, 1.5));
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(6, 14, 10);
scene.add(sun);

/* ---------- environment (static) ---------- */
const PW = 26, PD = 12, DEPTH = 4.5, DECK = 0.6;
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
function fix(m) { m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m; }
function box(w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return fix(m);
}

const deckMat = lam(0xe6edf2), wallMat = lam(0x2b9cc4);
const WH = DEPTH + DECK, WY = (DECK - DEPTH) / 2;
box(PW, 0.2, PD, 0, -DEPTH - 0.1, 0, lam(0x3fb9da));            // 水槽の底
box(PW, WH, 0.1, 0, WY, -PD / 2 + 0.05, wallMat);               // 奥の壁
box(0.1, WH, PD, -PW / 2 + 0.05, WY, 0, wallMat);
box(0.1, WH, PD, PW / 2 - 0.05, WY, 0, wallMat);
box(44, WH, 30, 0, WY, 21, deckMat);                           // ステージ
box(44, WH, 2.4, 0, WY, -7.2, deckMat);                         // 観客側の通路
box(9, WH, PD, -17.5, WY, 0, deckMat);
box(9, WH, PD, 17.5, WY, 0, deckMat);
box(PW, 1.1, 0.08, 0, DECK + 0.55, -6.1,
  lam(0xbfefff, { transparent: true, opacity: 0.25, depthWrite: false }));  // アクリル壁

// 観客席（段々）
const ROWS = 8, ROW_D = 1.2;
const rowTop = (r) => 1.2 + 0.6 * r;
const rowZ = (r) => -9.0 - r * ROW_D;
for (let r = 0; r < ROWS; r++) {
  const h = rowTop(r);
  box(36, h, ROW_D, 0, h / 2, rowZ(r), lam(r % 2 ? 0x7f8b98 : 0x8d99a6));
}
box(44, 12, 0.6, 0, 6, -18.9, lam(0x2f6f9f));                   // 背面の壁
box(44, 0.4, 13, 0, 12.2, -13, lam(0xf4f7f9));                  // 屋根

{
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = '#0f4c81'; g.fillRect(0, 0, 1024, 128);
  g.fillStyle = '#fff'; g.font = 'bold 84px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('DOLPHIN  SHOW', 512, 68);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(18, 2.25), new THREE.MeshBasicMaterial({ map: tex }));
  m.position.set(0, 8.9, -18.55);
  fix(m);
}

/* ---------- crowd (instanced) ---------- */
const seats = [];
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < 40; c++) {
    if (Math.random() < 0.1) continue;
    seats.push({ r, x: (c - 19.5) * 0.88 + rand(-0.08, 0.08), y: rowTop(r) + 0.42, z: rowZ(r) + 0.15, ph: rand(0, 6.28), f: rand(0, 2) });
  }
}
const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.4, 2, 6), lam(0xffffff), seats.length);
const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), lam(0xf1c9a5), seats.length);
{
  const pal = [0xff6b6b, 0xffd166, 0x4ecdc4, 0x5aa9e6, 0xf78fb3, 0xffffff, 0x9b8cff, 0x7bd389];
  const col = new THREE.Color();
  seats.forEach((_, i) => bodies.setColorAt(i, col.setHex(pal[(Math.random() * pal.length) | 0])));
  for (const im of [bodies, heads]) {
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    im.matrixAutoUpdate = false;
    scene.add(im);
  }
}
const mtx = new THREE.Matrix4();
const crowd = { cheer: 0 };
let crowdStill = false;
function updateCrowd(time, dt, excite, fever) {
  crowd.cheer = Math.max(0, crowd.cheer - dt * 0.9);
  const amp = (excite / 100) * 0.22 + crowd.cheer * 0.45;
  if (amp < 0.004 && !fever) {
    if (crowdStill) return;      // 動きがないフレームは行列を更新しない
    crowdStill = true;
  } else crowdStill = false;
  for (let i = 0; i < seats.length; i++) {
    const s = seats[i];
    let b = Math.abs(Math.sin(time * (6 + s.f) + s.ph)) * amp;
    if (fever) b += Math.pow(Math.max(0, Math.sin(time * 5 - s.x * 0.35)), 2) * 0.5;   // ウェーブ
    bodies.setMatrixAt(i, mtx.makeTranslation(s.x, s.y + b, s.z));
    heads.setMatrixAt(i, mtx.makeTranslation(s.x, s.y + b + 0.52, s.z));
  }
  bodies.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
}

/* ---------- water ---------- */
const waterMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { uTime: { value: 0 } },
  vertexShader: /* glsl */`
    uniform float uTime; varying vec2 vP; varying float vH;
    void main() {
      vec3 p = position;
      float h = sin(p.x * 0.9 + uTime * 1.4) * 0.05 + sin(p.y * 1.3 - uTime * 1.1) * 0.04
              + sin((p.x + p.y) * 2.1 + uTime * 2.0) * 0.015;
      p.z += h; vH = h; vP = p.xy;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform float uTime; varying vec2 vP; varying float vH;
    void main() {
      float c = sin(vP.x * 3.0 + uTime * 1.2) * sin(vP.y * 3.4 - uTime * 0.9);
      float spark = smoothstep(0.75, 1.0, c) * 0.22;
      vec3 col = mix(vec3(0.05, 0.36, 0.60), vec3(0.25, 0.68, 0.85), clamp(vH * 5.0 + 0.5, 0.0, 1.0)) + spark;
      gl_FragColor = vec4(col, 0.42);   // 水中のイルカを読み取れる濃さにする
      #include <colorspace_fragment>
    }`,
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD, 52, 24), waterMat);
water.rotation.x = -Math.PI / 2;
water.renderOrder = 1;
fix(water);

/* ---------- rings (color = cue color) ---------- */
const ringGeo = new THREE.TorusGeometry(1.0, 0.07, 8, 36), ringGeoThin = new THREE.TorusGeometry(1.0, 0.035, 6, 36);
// thin: 縮んでいくタイミング用リング。色は合図ごとに material.color で差し替える
function makeRing(thin) {
  const m = new THREE.Mesh(thin ? ringGeoThin : ringGeo, new THREE.MeshBasicMaterial(
    thin ? { color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false } : { color: 0xffffff }));
  m.rotation.x = Math.PI / 2;
  m.position.y = thin ? 0.1 : 0.08;
  m.visible = false;
  if (thin) m.renderOrder = 2;
  scene.add(m);
  return m;
}

/* ---------- splash particles / ripples ---------- */
const PN = 160;
const pPos = new Float32Array(PN * 3).fill(-100), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN);
let pCur = 0, pAlive = false;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.9, depthWrite: false }));
points.frustumCulled = false;
points.renderOrder = 3;
scene.add(points);

const ripples = [];
for (let i = 0; i < 4; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.09;
  m.visible = false;
  m.renderOrder = 2;
  scene.add(m);
  ripples.push({ m, t: 1 });
}
let ripCur = 0;

// bz: 奥行き方向への飛ばし（スプラッシュ用）。quiet: 波紋と音を出さない（連続しぶき用）
function splash(x, z, power, bz = 0, quiet = false) {
  const n = Math.round(quiet ? 6 : 24 + power * 50);
  for (let i = 0; i < n; i++) {
    const j = pCur++ % PN, a = rand(0, 6.28), r = rand(0, 0.5), sp = rand(0.6, 2.2) * power;
    pPos[j * 3] = x + Math.cos(a) * r; pPos[j * 3 + 1] = 0.05; pPos[j * 3 + 2] = z + Math.sin(a) * r;
    pVel[j * 3] = Math.cos(a) * sp; pVel[j * 3 + 1] = rand(3, 7.5) * power; pVel[j * 3 + 2] = Math.sin(a) * sp + bz * rand(0.6, 1);
    pLife[j] = rand(0.5, 1.1);
  }
  pAlive = true;
  if (quiet) return;
  const rp = ripples[ripCur++ % ripples.length];
  rp.t = 0; rp.m.position.x = x; rp.m.position.z = z; rp.m.visible = true;
  noise(700, 0.7, 0.35, 0.25 * power, 0, 'lowpass');
}
function updateFx(dt) {
  if (pAlive) {
    let any = false;
    for (let j = 0; j < PN; j++) {
      if (pLife[j] <= 0) continue;
      pLife[j] -= dt;
      pVel[j * 3 + 1] -= 12 * dt;
      pPos[j * 3] += pVel[j * 3] * dt; pPos[j * 3 + 1] += pVel[j * 3 + 1] * dt; pPos[j * 3 + 2] += pVel[j * 3 + 2] * dt;
      if (pLife[j] <= 0 || pPos[j * 3 + 1] < 0) { pLife[j] = 0; pPos[j * 3 + 1] = -100; } else any = true;
    }
    pAlive = any;
    pGeo.attributes.position.needsUpdate = true;
  }
  for (const rp of ripples) {
    if (rp.t >= 1) continue;
    rp.t += dt / 1.1;
    const s = 0.6 + rp.t * 3.2;
    rp.m.scale.set(s, s, 1);
    rp.m.material.opacity = 0.7 * (1 - rp.t);
    if (rp.t >= 1) rp.m.visible = false;
  }
}

/* ---------- dolphin (forward = +Z) ---------- */
function finGeo(scale) {
  const s = new THREE.Shape();
  s.moveTo(0.16, 0);
  s.quadraticCurveTo(0.02, 0.3, -0.3, 0.38);
  s.quadraticCurveTo(-0.14, 0.14, -0.2, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -0.02);
  g.rotateY(-Math.PI / 2);   // 形状のx → 前(+Z)、y → 張り出し方向
  g.scale(scale, scale, scale);
  return g;
}
function buildDolphin(backHex) {
  const group = new THREE.Group();
  const profile = [[-1.3, 0.03], [-1.05, 0.08], [-0.7, 0.17], [-0.3, 0.27], [0.1, 0.33], [0.45, 0.32],
    [0.75, 0.26], [0.95, 0.19], [1.05, 0.1], [1.3, 0.055], [1.36, 0]];
  const pts = new THREE.SplineCurve(profile.map(([y, r]) => new THREE.Vector2(r, y))).getPoints(28);
  pts.forEach((p) => { p.x = Math.max(0, p.x); });
  const geo = new THREE.LatheGeometry(pts, 16);
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position, colors = new Float32Array(pos.count * 3);
  const back = new THREE.Color(backHex), belly = new THREE.Color(0xe3edf2), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), t = THREE.MathUtils.smoothstep(y / (Math.hypot(x, y) || 1), -0.45, 0.1);
    c.copy(belly).lerp(back, t).toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  group.add(new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70 })));

  const finMat = new THREE.MeshPhongMaterial({ color: new THREE.Color(backHex).multiplyScalar(0.88), shininess: 50 });
  const dorsal = new THREE.Mesh(finGeo(1), finMat);
  dorsal.position.set(0, 0.29, 0);
  group.add(dorsal);
  const pecGeo = finGeo(0.75);
  for (const sx of [1, -1]) {
    const p = new THREE.Mesh(pecGeo, finMat);
    p.position.set(sx * 0.2, -0.16, 0.5);
    p.rotation.z = -sx * 2.0;
    group.add(p);
  }
  const tail = new THREE.Group();
  tail.position.z = -1.22;
  const flGeo = finGeo(0.95);
  for (const sx of [1, -1]) {
    const f = new THREE.Mesh(flGeo, finMat);
    f.rotation.z = -sx * Math.PI / 2;
    tail.add(f);
  }
  group.add(tail);
  const eyeGeo = new THREE.SphereGeometry(0.028, 6, 6), eyeMat = new THREE.MeshBasicMaterial({ color: 0x0c1a24 });
  for (const sx of [1, -1]) {
    const e = new THREE.Mesh(eyeGeo, eyeMat);
    e.position.set(sx * 0.2, 0.06, 0.84);
    group.add(e);
  }
  scene.add(group);
  return { group, tail };
}
function makeDolphin(backHex) {
  const d = buildDolphin(backHex);
  d.pos = d.group.position;
  d.qBase = new THREE.Quaternion();
  return d;
}
const qT = new THREE.Quaternion(), qR = new THREE.Quaternion();
const eul = new THREE.Euler(0, 0, 0, 'YXZ'), ZAX = new THREE.Vector3(0, 0, 1);
function orient(d, yaw, pitch, roll, rate, dt) {
  qT.setFromEuler(eul.set(-pitch, yaw, 0));
  d.qBase.slerp(qT, damp(rate, dt));
  d.group.quaternion.copy(d.qBase);
  if (roll) d.group.quaternion.multiply(qR.setFromAxisAngle(ZAX, roll));
}

/* ---------- audio ---------- */
let ac = null, nbuf = null;
function audioInit() {
  if (ac) { ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = nbuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  if (!ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
const getAC = () => ac;
function noise(freq, q, dur, vol, delay = 0, type = 'bandpass', attack = 0.08) {
  if (!ac) return;
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nbuf; s.loop = true;
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.002, vol), t + Math.min(attack, dur * 0.5));
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(ac.destination);
  s.start(t); s.stop(t + dur + 0.05);
}
// トレーナーのホイッスル（「ピッ」）。高い笛の音＋中の玉の震え＋息の音
function whistle(vol = 0.13, dur = 0.2, c = ac) {
  if (!c || !nbuf) return;
  const t = c.currentTime, end = t + dur;
  const out = c.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  out.gain.setValueAtTime(vol, end - 0.04);
  out.gain.exponentialRampToValueAtTime(0.0001, end);
  out.connect(c.destination);
  // 玉の震え：毎秒30回ほど、音程と音量を揺らす
  const lfo = c.createOscillator(), fm = c.createGain(), am = c.createGain(), trem = c.createGain();
  lfo.frequency.value = 30;
  fm.gain.value = 160;
  am.gain.value = 0.3;
  trem.gain.value = 0.7;
  lfo.connect(fm);
  lfo.connect(am).connect(trem.gain);
  // 吹き始めに音程が少し上がり、吹き終わりで少し下がる
  const o = c.createOscillator();
  o.frequency.setValueAtTime(2600, t);
  o.frequency.exponentialRampToValueAtTime(2950, t + 0.03);
  o.frequency.setValueAtTime(2950, end - 0.05);
  o.frequency.exponentialRampToValueAtTime(2750, end);
  fm.connect(o.frequency);
  o.connect(trem).connect(out);
  // 息の音
  const s = c.createBufferSource(), f = c.createBiquadFilter(), ng = c.createGain();
  s.buffer = nbuf; s.loop = true;
  f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 1.5;
  ng.gain.value = 0.25;
  s.connect(f).connect(ng).connect(out);
  for (const n of [lfo, o, s]) { n.start(t); n.stop(end + 0.05); }
}

export {
  THREE, $, rand, clamp, ease, damp, renderer, scene, camera, camLook, view,
  crowd, updateCrowd, waterMat, makeRing, makeDolphin, orient,
  splash, updateFx, audioInit, getAC, tone, noise, whistle,
};

