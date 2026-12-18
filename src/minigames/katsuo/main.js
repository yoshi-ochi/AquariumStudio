import * as THREE from 'three-r128';
import '@fontsource/dela-gothic-one/400.css';
import '@fontsource/zen-kaku-gothic-new/500.css';
import '@fontsource/zen-kaku-gothic-new/700.css';
import * as MG from '../bridge.js';
import { t as tr } from '../../i18n/i18n.js';

(() => {
'use strict';
const LIMIT = 20;
const $ = id => document.getElementById(id);
const cv = $('cv'), stage = $('stage'), app = $('app');

const TYPES = {
  katsuo: { name: tr('カツオ'), pts: 100, taps: 1, len: 74, len3: 1.8, fat: .155,
    col: { back: '#27466e', belly: '#e6eef3', fin: '#3a556f', accent: '#3b4f63' } },
  kihada: { name: tr('キハダマグロ'), pts: 150, taps: 2, len: 114, len3: 2.8, fat: .155,
    col: { back: '#1d3557', belly: '#eef2f4', fin: '#31486b', accent: '#f2c230' } },
  kuro: { name: tr('クロマグロ'), pts: 200, taps: 4, len: 150, len3: 3.7, fat: .17,
    col: { back: '#111d33', belly: '#cfd8df', fin: '#27344d', accent: '#f2c230' } },
};
const ORDER = ['katsuo', 'kihada', 'kuro'];
const pick = () => { const r = Math.random(); return r < .06 ? 'kuro' : r < .18 ? 'kihada' : 'katsuo'; };
const lerp = (a, b, p) => a + (b - a) * p;
const clamp01 = v => Math.max(0, Math.min(1, v));

/* ---------- 凡例用の2D魚(頭が +x 向き) ---------- */
function drawFish(c, k, x, y, ang, s) {
  const P = TYPES[k], L = P.len * (s || 1), hh = L * P.fat, col = P.col;
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = col.fin;
  c.beginPath(); c.moveTo(-L * .40, 0); c.lineTo(-L * .54, -hh * 1.35);
  c.quadraticCurveTo(-L * .45, 0, -L * .54, hh * 1.35); c.closePath(); c.fill();
  {
    const f = k === 'kihada' ? 1 : 0;
    c.fillStyle = f ? col.accent : col.fin;
    for (const d of [-1, 1]) {
      c.beginPath(); c.moveTo(-L * .02, d * hh * .9);
      c.quadraticCurveTo(-L * .1, d * hh * (1.2 + .5 * f), -L * .2, d * hh * (1.45 + .7 * f));
      c.quadraticCurveTo(-L * .12, d * hh * .95, -L * .15, d * hh * .7); c.closePath(); c.fill();
    }
    c.fillStyle = col.fin;
    c.beginPath(); c.moveTo(L * .2, -hh * .85); c.lineTo(L * .1, -hh * 1.6); c.lineTo(0, -hh * .9); c.closePath(); c.fill();
  }
  const body = () => {
    c.beginPath(); c.moveTo(L * .5, 0);
    c.bezierCurveTo(L * .34, -hh * 1.3, -L * .12, -hh * 1.2, -L * .43, -hh * .14);
    c.lineTo(-L * .43, hh * .14);
    c.bezierCurveTo(-L * .12, hh * 1.2, L * .34, hh * 1.3, L * .5, 0); c.closePath();
  };
  body(); c.fillStyle = col.belly; c.fill();
  c.save(); body(); c.clip();
  c.fillStyle = col.back;
  c.beginPath(); c.moveTo(L * .6, -hh * .12); c.quadraticCurveTo(0, hh * .1, -L * .5, -hh * .02);
  c.lineTo(-L * .5, -hh * 2); c.lineTo(L * .6, -hh * 2); c.closePath(); c.fill();
  if (k === 'katsuo') {
    c.strokeStyle = col.accent; c.lineWidth = Math.max(1, L * .014);
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.moveTo(L * .2, hh * (.2 + i * .22));
      c.quadraticCurveTo(-L * .1, hh * (.26 + i * .24), -L * .42, hh * (.02 + i * .05)); c.stroke();
    }
  } else if (k === 'kihada') {
    c.strokeStyle = col.accent; c.lineWidth = hh * .2;
    c.beginPath(); c.moveTo(L * .28, hh * .06); c.lineTo(-L * .42, 0); c.stroke();
  }
  c.restore();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(L * .38, -hh * .22, Math.max(1.4, L * .03), 0, 7); c.fill();
  c.fillStyle = '#0b1220'; c.beginPath(); c.arc(L * .385, -hh * .22, Math.max(.8, L * .016), 0, 7); c.fill();
  c.restore();
}
for (const c of document.querySelectorAll('.legend canvas')) {
  const x = c.getContext('2d'); x.scale(2, 2); drawFish(x, c.dataset.k, 50, 17, 0, .58);
}

/* ---------- 3D の準備 ---------- */
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { renderer = null; }
if (!renderer) {
  $('howto').textContent = tr('この環境では3D表示(WebGL)が使えないため、ゲームを開始できません。別のブラウザでお試しください。');
  $('startBtn').disabled = true;
  return;
}
const V3 = THREE.Vector3;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a4f93);
const camera = new THREE.PerspectiveCamera(34, 16 / 9, 1, 200);
camera.position.set(0, 22, 8.5); camera.lookAt(0, 0, -1.6);
scene.add(new THREE.AmbientLight(0xffffff, .78));
const sun = new THREE.DirectionalLight(0xffffff, .55); sun.position.set(6, 20, 10); scene.add(sun);

const HOOK = { x: 0, z: -5.6 }, R2 = .55 * .55, BITE_P = .75, XB = 12, DECK = 1.0;

function canvasTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  return new THREE.CanvasTexture(c);
}

/* 海: 下地 → 魚影 → 水面のきらめき の順に重ねる */
const flat = g0 => { g0.rotateX(-Math.PI / 2); return g0; };
const seaBase = new THREE.Mesh(flat(new THREE.PlaneGeometry(130, 80)), new THREE.MeshBasicMaterial({
  map: canvasTex(4, 128, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a4f93'); gr.addColorStop(1, '#1e90d8'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }),
}));
seaBase.position.set(0, -1, -12); scene.add(seaBase);
const waveMap = canvasTex(256, 256, (x) => {
  x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const px = Math.random() * 256, py = Math.random() * 256, len = 14 + Math.random() * 30, sag = 2 + Math.random() * 4;
    x.lineWidth = 1 + Math.random() * 1.6; x.globalAlpha = .25 + Math.random() * .5;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
      x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(px + ox + len / 2, py + oy - sag, px + ox + len, py + oy); x.stroke();
    }
  }
});
waveMap.wrapS = waveMap.wrapT = THREE.RepeatWrapping;
const waveLayers = [[9, 6, .34], [5, 3.2, .2]].map(([rx, ry, op], i) => {
  const map = i ? waveMap.clone() : waveMap; map.needsUpdate = true; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(rx, ry);
  const m = new THREE.Mesh(flat(new THREE.PlaneGeometry(130, 80)), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: op, depthWrite: false }));
  m.position.set(0, i * .02, -12); m.renderOrder = 3 + i; scene.add(m); return map;
});

/* 魚影(真上から見た影。種類では見分けられない) */
const MAXS = 170;
const shadowShape = new THREE.Shape();
shadowShape.moveTo(.5, 0); shadowShape.bezierCurveTo(.3, .15, -.1, .13, -.34, .025);
shadowShape.lineTo(-.5, .13); shadowShape.lineTo(-.44, 0); shadowShape.lineTo(-.5, -.13); shadowShape.lineTo(-.34, -.025);
shadowShape.bezierCurveTo(-.1, -.13, .3, -.15, .5, 0);
const shadows = new THREE.InstancedMesh(flat(new THREE.ShapeGeometry(shadowShape, 6)),
  new THREE.MeshBasicMaterial({ color: 0x031a36, transparent: true, opacity: .6, depthWrite: false }), MAXS);
shadows.frustumCulled = false; shadows.renderOrder = 2; scene.add(shadows);
const dummy = new THREE.Object3D();
function putShadow(i, x, z, dir, len, wig) {
  dummy.position.set(x, -.35, z); dummy.rotation.set(0, (dir > 0 ? 0 : Math.PI) + wig, 0); dummy.scale.setScalar(len);
  dummy.updateMatrix(); shadows.setMatrixAt(i, dummy.matrix);
}

/* 針の位置を示す輪 */
const ring = new THREE.Mesh(flat(new THREE.RingGeometry(.5, .6, 36)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false }));
ring.position.set(HOOK.x, .05, HOOK.z); ring.renderOrder = 5; scene.add(ring);

/* 漁船 */
const boat = new THREE.Group(); scene.add(boat);
const lam = (color, extra) => new THREE.MeshLambertMaterial(Object.assign({ color }, extra || {}));
function outline(x0, x1, xb, z0, z1, pad) {
  const s = new THREE.Shape(), zc = (z0 + z1) / 2;
  s.moveTo(x0 + pad, -(z0 + pad)); s.lineTo(x1, -(z0 + pad));
  s.quadraticCurveTo(xb - 1.5 - pad, -(z0 + pad + .3), xb - pad * 2, -zc);
  s.quadraticCurveTo(xb - 1.5 - pad, -(z1 - pad - .3), x1, -(z1 - pad)); s.lineTo(x0 + pad, -(z1 - pad)); s.closePath();
  return s;
}
const hull = new THREE.Mesh(flat(new THREE.ExtrudeGeometry(outline(-24, 5, 11, 2.2, 7.9, 0), { depth: 1.7, bevelEnabled: false })), lam(0xf4f9fc));
hull.position.y = DECK - 1.7; boat.add(hull);
const deckMap = canvasTex(64, 64, (x) => { x.fillStyle = '#c9a36a'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#a9854f'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, i * 16 + 1); x.lineTo(64, i * 16 + 1); x.stroke(); } });
deckMap.wrapS = deckMap.wrapT = THREE.RepeatWrapping; deckMap.repeat.set(.5, .5);
const deck = new THREE.Mesh(flat(new THREE.ShapeGeometry(outline(-24, 5, 11, 2.2, 7.9, .3))), new THREE.MeshLambertMaterial({ map: deckMap }));
deck.position.y = DECK + .02; boat.add(deck);
const box = (w, h, d, color, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(color)); m.position.set(x, y, z); boat.add(m); return m; };
box(5.5, 2.4, 3.6, 0xf4f9fc, -11.5, DECK + 1.2, 5.6);
box(6, .25, 4.1, 0x1c5fa8, -11.5, DECK + 2.5, 5.6);
box(.2, 3.2, .2, 0xeef3f6, -11.5, DECK + 4.2, 5.6);
box(1.6, 1, .06, 0xd8352a, -10.6, DECK + 5.2, 5.6);
box(2.6, .16, 2, 0x8a6a3a, 5, DECK + .1, 6.2);
box(2.6, .16, 2, 0x8a6a3a, -5, DECK + .1, 6.2);

/* 漁師 */
const UP = new V3(0, 1, 0), _d = new V3();
function between(m, a, b) {
  _d.subVectors(b, a); const l = _d.length() || 1;
  m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(l)); m.scale.y = l;
}
const man = new THREE.Group(); man.position.set(0, DECK, 2.95); man.scale.setScalar(1.3); boat.add(man);
{
  const part = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, lam(color)); m.position.set(x, y, z); man.add(m); return m; };
  part(new THREE.BoxGeometry(.22, .8, .24), 0x16335c, -.17, .4, 0);
  part(new THREE.BoxGeometry(.22, .8, .24), 0x16335c, .17, .4, 0);
  part(new THREE.CylinderGeometry(.3, .34, .78, 10), 0xf08a24, 0, 1.17, 0);
  part(new THREE.SphereGeometry(.23, 12, 8), 0xf1c9a0, 0, 1.74, 0);
  part(new THREE.CylinderGeometry(.12, .42, .2, 14), 0xe8c86a, 0, 1.95, 0);
  for (const sx of [-1, 1]) {
    const arm = part(new THREE.CylinderGeometry(.08, .08, 1, 6), 0xf08a24, 0, 0, 0);
    between(arm, new V3(sx * .3, 1.42, 0), new V3(sx * .07, 1.05, -.42));
  }
}

/* 竿と糸 */
const B = new V3(0, DECK + 1.36, 2.4), T0 = new V3(0, 4.4, -3.0);
const D0 = T0.clone().sub(B), RL = D0.length(); D0.normalize();
const DUP = new V3(0, .93, .36).normalize();
const D = new V3(), C = new V3(), tip = T0.clone(), bend = new V3(), bendT = new V3(), hookPos = new V3(HOOK.x, .05, HOOK.z);
let lift = 0;
const ROD_N = 10, rodSegs = [], rodMat = lam(0x7a4f24), tipMat = lam(0xff5a3c);
for (let i = 0; i < ROD_N; i++) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(lerp(.14, .07, (i + 1) / ROD_N), lerp(.14, .07, i / ROD_N), 1, 6), i >= ROD_N - 3 ? tipMat : rodMat);
  scene.add(m); rodSegs.push(m);
}
const bead = new THREE.Mesh(new THREE.SphereGeometry(.19, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd23c })); scene.add(bead);
const lineGeo = new THREE.BufferGeometry().setFromPoints([new V3(), new V3()]);
const fishLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 })); fishLine.frustumCulled = false; scene.add(fishLine);
const lure = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23c })); scene.add(lure);
const _a = new V3(), _b = new V3();
function bez(t, out) { const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; return out.set(a * B.x + b * C.x + c * tip.x, a * B.y + b * C.y + c * tip.y, a * B.z + b * C.z + c * tip.z); }

/* 釣り上げた魚の立体モデル */
const bodyGeo = (() => {
  const geo = new THREE.SphereGeometry(1, 18, 12); geo.rotateZ(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = x < 0 ? 1 - .62 * x * x : 1 - .12 * x * x; p.setY(i, p.getY(i) * k); p.setZ(i, p.getZ(i) * k); }
  return geo;
})();
function bodyTexture(k) {
  const col = TYPES[k].col;
  return canvasTex(128, 64, (x, w, h) => {
    for (let i = 0; i < w; i++) { const d = Math.abs(i / w - .5) * 2; x.fillStyle = d > .46 ? col.back : col.belly; x.fillRect(i, 0, 1, h); }
    x.fillStyle = col.accent;
    if (k === 'katsuo') for (const d of [.1, .19, .28, .37]) for (const sgn of [-1, 1]) x.fillRect((.5 + sgn * d / 2) * w - 1, 14, 2, h - 18);
    if (k === 'kihada') for (const sgn of [-1, 1]) x.fillRect((.5 + sgn * .215) * w - 2, 8, 4, h - 10);  });
}
function finMesh(pts, mat) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  return new THREE.Mesh(new THREE.ShapeGeometry(s), mat);
}
const eyeW = new THREE.SphereGeometry(1, 8, 6);
function buildFish(k) {
  const P = TYPES[k], L = P.len3, hh = L * P.fat, col = P.col, inner = new THREE.Group();
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshLambertMaterial({ map: bodyTexture(k) }));
  body.scale.set(L / 2, hh, hh * .62); inner.add(body);
  const fm = lam(col.fin, { side: THREE.DoubleSide }), am = lam(col.accent, { side: THREE.DoubleSide });
  inner.add(finMesh([[-.40 * L, 0], [-.56 * L, 1.35 * hh], [-.47 * L, .45 * hh], [-.455 * L, 0], [-.47 * L, -.45 * hh], [-.56 * L, -1.35 * hh]], fm));
  {
    const f = k === 'kihada' ? 1 : 0, sm = f ? am : fm;
    inner.add(finMesh([[.2 * L, .8 * hh], [.1 * L, 1.6 * hh], [0, .85 * hh]], fm));
    for (const d of [-1, 1]) inner.add(finMesh([[-.02 * L, d * .85 * hh], [-.2 * L, d * hh * (1.5 + .75 * f)], [-.15 * L, d * .65 * hh]], sm));
    if (k !== 'katsuo') for (let i = 0; i < 4; i++) for (const d of [-1, 1]) {
      const fx = -L * (.24 + i * .04), fy = d * hh * (.6 - i * .11);
      inner.add(finMesh([[fx, fy], [fx - L * .025, fy + d * hh * .3], [fx - L * .035, fy]], am));
    }
  }
  const wm = new THREE.MeshBasicMaterial({ color: 0xffffff }), bm = new THREE.MeshBasicMaterial({ color: 0x0b1220 });
  for (const sz of [-1, 1]) {
    const w = new THREE.Mesh(eyeW, wm); w.scale.setScalar(L * .035); w.position.set(.36 * L, .2 * hh, sz * hh * .36); inner.add(w);
    const b = new THREE.Mesh(eyeW, bm); b.scale.setScalar(L * .02); b.position.set(.365 * L, .2 * hh, sz * (hh * .36 + L * .022)); inner.add(b);
  }
  const outer = new THREE.Group(); outer.add(inner); return outer;
}
const protos = {}; for (const k of ORDER) protos[k] = buildFish(k);

/* しぶき */
const NDROP = 48, drops = Array.from({ length: NDROP }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
const dropMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), NDROP);
dropMesh.frustumCulled = false; scene.add(dropMesh);
function splash(x, z, n) {
  for (const d of drops) {
    if (n <= 0) break; if (d.life > 0) continue; n--;
    d.life = .45 + Math.random() * .3; d.x = x; d.y = .1; d.z = z;
    const a = Math.random() * 6.28, sp = 1 + Math.random() * 3; d.vx = Math.cos(a) * sp; d.vz = Math.sin(a) * sp; d.vy = 4 + Math.random() * 5;
  }
}

/* 散水: 舷側のパイプから海面へ水を撒き、小魚が跳ねているように見せる */
const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 20, 6), lam(0x9aa7b2));
pipe.rotation.z = Math.PI / 2; pipe.position.set(0, DECK + .32, 2.12); boat.add(pipe);
const NOZ = [];
for (let x = -9; x <= 9.01; x += .9) { NOZ.push(x); box(.12, .12, .26, 0x5f6d79, x, DECK + .32, 1.98); }
const NSP = 900, spPos = new Float32Array(NSP * 3), sp = [];
for (let i = 0; i < NSP; i++) { sp.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, st: 1, wait: Math.random() * .8 }); spPos[i * 3 + 1] = -9; }
const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
const dotTex = canvasTex(32, 32, (x) => {
  const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
});
const sprayPts = new THREE.Points(spGeo, new THREE.PointsMaterial({ size: .17, map: dotTex, transparent: true, opacity: .9, depthWrite: false }));
sprayPts.frustumCulled = false; sprayPts.renderOrder = 7; scene.add(sprayPts);
const foamTex = canvasTex(256, 128, (x) => {
  for (let i = 0; i < 900; i++) {
    const v = (Math.random() + Math.random() + Math.random()) / 3, a = Math.max(0, 1 - Math.abs(v - .5) * 2.2);
    x.fillStyle = 'rgba(255,255,255,' + (a * (.35 + Math.random() * .5)).toFixed(3) + ')';
    x.beginPath(); x.arc(Math.random() * 256, v * 128, .8 + Math.random() * 2.2, 0, 7); x.fill();
  }
});
foamTex.wrapS = THREE.RepeatWrapping; foamTex.repeat.set(5, 1);
const foam = new THREE.Mesh(flat(new THREE.PlaneGeometry(26, 5)), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: .7, depthWrite: false }));
foam.position.set(0, .03, -2.2); foam.renderOrder = 4; scene.add(foam);
function emit(s) {
  s.st = 0; s.x = NOZ[(Math.random() * NOZ.length) | 0] + (Math.random() - .5) * .16; s.y = DECK + .32 + boat.position.y; s.z = 1.9;
  s.vx = (Math.random() - .5) * 1.6; s.vy = .6 + Math.random() * 1.8; s.vz = -(4.5 + Math.random() * 5);
}
function updateSpray(dt) {
  for (let i = 0; i < NSP; i++) {
    const s = sp[i];
    if (s.wait > 0) { s.wait -= dt; if (s.wait > 0) continue; emit(s); }
    s.vy -= 12 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    if (s.y < 0) {
      if (s.st === 0) { s.st = 1; s.y = .02; s.vy = .5 + Math.random() * 1.3; s.vx *= .3; s.vz *= .12; }
      else emit(s);
    }
    spPos[i * 3] = s.x; spPos[i * 3 + 1] = s.y; spPos[i * 3 + 2] = s.z;
  }
  spGeo.attributes.position.needsUpdate = true;
  foamTex.offset.x = (((T * 8) | 0) * .173) % 1;
  foam.material.opacity = .6 + Math.sin(T * 13) * .08;
}

/* ---------- 音(食いつきの合図音は出さない) ---------- */
let ac = null, muted = false;
function initAudio() {
  if (ac) { try { ac.resume(); } catch (e) {} return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
}
let hiss = null;
function startHiss() {
  if (!ac || hiss) return;
  try {
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), hp = ac.createBiquadFilter(), gn = ac.createGain();
    src.buffer = buf; src.loop = true; hp.type = 'highpass'; hp.frequency.value = 1800; gn.gain.value = muted ? 0 : .025;
    src.connect(hp); hp.connect(gn); gn.connect(ac.destination); src.start(); hiss = gn;
  } catch (e) {}
}
function tone(f, d, type, v, delay) {
  if (muted || !ac) return;
  try {
    const t0 = ac.currentTime + (delay || 0), o = ac.createOscillator(), gn = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
    gn.gain.setValueAtTime(v || .05, t0); gn.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(gn); gn.connect(ac.destination); o.start(t0); o.stop(t0 + d + .02);
  } catch (e) {}
}

/* ---------- 状態 ---------- */
const g = { phase: 'title', time: LIMIT, line: 'idle', timer: 0, lineDur: .3, settle: 0, fish: null, tapsLeft: 0, dir: 1, hLen: 1.7, hx: 0, hz: 0,
  count: 0, score: 0, tally: {}, cd: 0, endT: 0, shown: false };
let schools = [], runners = [], flyers = [], pile = [], T = 0, spawnT = 0, best = 0;
try { best = parseInt(localStorage.getItem('katsuo-ipponzuri-best-pt'), 10) || 0; } catch (e) {}

function spawnSchool() {
  const dir = Math.random() < .5 ? 1 : -1, n = 12 + Math.floor(Math.random() * 9), r = Math.random();
  const lane = r < .65 ? HOOK.z + (Math.random() - .5) * 2.2 : r < .9 ? -22 + Math.random() * 13 : -2.6 + Math.random() * 1.4;
  const s = { dir, x: -dir * (XB + 7), lane, speed: 5.5 + Math.random() * 2.5, amp: .4 + Math.random() * .6, ph: Math.random() * 6.28, fish: [] };
  for (let i = 0; i < n; i++) s.fish.push({ ox: (Math.random() - .5) * 9, oz: (Math.random() + Math.random() + Math.random() - 1.5) * 1.5, ph: Math.random() * 6.28, len: 1.7 + Math.random() * .5, tested: false });
  schools.push(s); return s;
}
for (let i = 0; i < 4; i++) spawnSchool().x = (Math.random() - .5) * 2 * XB;

const popsEl = $('pops'), _p = new V3();
function addPop(x, y, z, text, cls) {
  const el = document.createElement('div'); el.className = 'pop' + (cls ? ' ' + cls : ''); el.textContent = text;
  _p.set(x, y, z).project(camera);
  el.style.left = ((_p.x * .5 + .5) * 100) + '%'; el.style.top = ((-_p.y * .5 + .5) * 100) + '%';
  el.addEventListener('animationend', () => el.remove()); popsEl.appendChild(el);
  if (popsEl.childElementCount > 12) popsEl.firstChild.remove();
}
const centerEl = $('center');
function setCenter(text, cls) {
  if (text == null) { centerEl.hidden = true; return; }
  if (centerEl.textContent !== text) centerEl.textContent = text;
  centerEl.className = 'center' + (cls ? ' ' + cls : ''); centerEl.hidden = false;
}

function start() {
  if (g.phase === 'count' || g.phase === 'play') return;
  if (g.phase === 'end' && g.endT < 1.4) return;
  if (!MG.begin()) return;
  initAudio(); startHiss();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  for (const f of flyers) scene.remove(f.obj); for (const o of pile) scene.remove(o);
  flyers = []; pile = []; runners = []; popsEl.textContent = '';
  Object.assign(g, { phase: 'count', time: LIMIT, line: 'idle', fish: null, count: 0, score: 0, cd: 2.4, shown: false,
    tally: { katsuo: 0, kihada: 0, kuro: 0 } });
  $('title').hidden = true; $('result').hidden = true; $('hint').hidden = false;
  tone(440, .1);
}

function bite(dir, len) {
  g.dir = dir; g.hLen = len; g.fish = pick(); g.tapsLeft = TYPES[g.fish].taps; g.line = 'bite'; g.timer = .7;
}
function release() {
  if (g.fish) runners.push({ x: g.hx, z: g.hz, dir: g.dir, len: g.hLen, t: 0 });
  g.fish = null;
}
function escape() {
  addPop(HOOK.x, 1.2, HOOK.z, g.line === 'fight' ? tr('バラした…') : tr('逃げた…'), 'dim');
  release(); g.line = 'wait'; g.settle = .25;
}

function tap() {
  if (g.phase !== 'play') return;
  if (g.line === 'bite' || g.line === 'fight') {
    g.tapsLeft--;
    if (g.tapsLeft <= 0) { land(); return; }
    if (g.line === 'bite') { g.line = 'fight'; g.timer = 1.3; addPop(HOOK.x, 2.4, HOOK.z, tr('重い! 連打'), 'warn'); }
    tone(260 + (TYPES[g.fish].taps - g.tapsLeft) * 90, .07, 'triangle', .08);
  } else if (g.line === 'wait') {
    g.line = 'penalty'; g.lineDur = g.timer = .5;
    addPop(HOOK.x, 2.2, HOOK.z, tr('はやい!'), 'warn'); tone(150, .16, 'sawtooth', .04); splash(HOOK.x, HOOK.z, 4);
  }
}

function land() {
  const k = g.fish, t = TYPES[k];
  g.count++; g.score += t.pts; g.tally[k]++;
  const obj = protos[k].clone(); scene.add(obj);
  const tx = (Math.random() < .5 ? -1 : 1) * (1.4 + Math.random() * 4);
  flyers.push({ obj, k, p: 0, fx: g.hx, fz: g.hz, tx, tz: 3.5 + Math.random() * 1.7, ty: DECK + .06 + t.len3 * t.fat * .62,
    yaw: Math.random() * 6.28, spin: (Math.random() < .5 ? 1 : -1) * (2 + Math.random()) * Math.PI });
  addPop(g.hx, 2, g.hz, t.name + ' +' + t.pts, t.pts > 100 ? 'bonus' : '');
  $('hint').hidden = true;
  if (t.pts > 100) [660, 880, 1100].forEach((f, i) => tone(f, .12, 'square', .05, i * .07));
  else tone(760, .09, 'square', .05);
  splash(g.hx, g.hz, 14);
  g.fish = null; g.line = 'recast'; g.lineDur = g.timer = t.taps > 1 ? .4 : .28;
}

function finish() {
  release();
  g.phase = 'end'; g.endT = 0; g.shown = false; g.line = 'idle'; g.time = 0; $('hint').hidden = true;
  [520, 390, 260].forEach((f, i) => tone(f, .2, 'square', .05, i * .14));
}

const rankOf = s => s >= 3000 ? tr('伝説の一本釣り師') : s >= 2400 ? tr('名人') : s >= 1800 ? tr('腕利き漁師') : s >= 1100 ? tr('一人前') : tr('見習い');
function showResult() {
  g.shown = true; setCenter(null);
  const isNew = g.score > best;
  if (isNew) { best = g.score; try { localStorage.setItem('katsuo-ipponzuri-best-pt', String(best)); } catch (e) {} }
  $('rScore').textContent = g.score;
  $('rRank').textContent = tr('称号 ') + rankOf(g.score);
  const ul = $('rTally'); ul.textContent = '';
  for (const k of ORDER) {
    if (k !== 'katsuo' && !g.tally[k]) continue;
    const li = document.createElement('li');
    for (const s of [TYPES[k].name, g.tally[k] + tr('匹'), (g.tally[k] * TYPES[k].pts) + 'pt']) { const sp = document.createElement('span'); sp.textContent = s; li.appendChild(sp); }
    ul.appendChild(li);
  }
  $('rBest').textContent = isNew && g.score > 0 ? tr('自己最高を更新しました。') : tr('自己最高 ') + best + 'pt';
  $('result').hidden = false;
  MG.finish(g.score, { tally: { ...g.tally } });
}

/* ---------- 更新 ---------- */
function updateSchools(dt) {
  spawnT -= dt; if (spawnT <= 0) { spawnSchool(); spawnT = .75 + Math.random() * .55; }
  let n = 0, canHook = g.phase === 'play' && g.line === 'wait' && g.settle <= 0;
  for (let si = schools.length - 1; si >= 0; si--) {
    const s = schools[si]; s.x += s.dir * s.speed * dt;
    if (s.x * s.dir > XB + 9) { schools.splice(si, 1); continue; }
    const cz = s.lane + Math.sin(s.ph + s.x * .22) * s.amp;
    for (let i = s.fish.length - 1; i >= 0; i--) {
      const f = s.fish[i], x = s.x + f.ox + Math.sin(T * 2 + f.ph) * .25, z = cz + f.oz + Math.cos(T * 1.7 + f.ph) * .15;
      if (canHook && !f.tested) {
        const dx = x - HOOK.x, dz = z - HOOK.z;
        if (dx * dx + dz * dz < R2) {
          f.tested = true;
          if (Math.random() < BITE_P) { canHook = false; bite(s.dir, f.len); s.fish.splice(i, 1); continue; }
        }
      }
      if (n < MAXS - 8) putShadow(n++, x, z, s.dir, f.len, Math.sin(T * 10 + f.ph) * .12);
    }
  }
  for (let i = runners.length - 1; i >= 0; i--) {
    const r = runners[i]; r.t += dt; r.x += r.dir * 17 * dt; r.z -= 5 * dt;
    if (r.t > 1.5) { runners.splice(i, 1); continue; }
    if (n < MAXS - 1) putShadow(n++, r.x, r.z, r.dir, r.len, Math.sin(T * 30) * .2 - r.dir * .28);
  }
  if (g.fish) putShadow(n++, g.hx, g.hz, g.dir, g.hLen, Math.sin(T * 30) * .55);
  shadows.count = n; shadows.instanceMatrix.needsUpdate = true;
}

function updateRod(dt) {
  let liftT = 0, jit = 0, p = 1;
  bendT.set(0, Math.sin(T * 2) * .06, 0);
  if (g.line === 'bite') { bendT.set(g.dir * 1.7, -1.5, -.4); jit = .16; }
  else if (g.line === 'fight') {
    const need = TYPES[g.fish].taps - 1, m = 1 - .3 * (need - g.tapsLeft) / need;
    bendT.set(g.dir * 2.6 * m, -2.4 * m, -.5); jit = .26;
  } else if (g.line === 'recast' || g.line === 'penalty') { p = 1 - Math.max(0, g.timer) / g.lineDur; liftT = p < .5 ? 1 : 0; }
  if (jit) { bendT.x += Math.sin(T * 41) * jit; bendT.y += Math.sin(T * 33 + 1) * jit; }
  bend.lerp(bendT, 1 - Math.exp(-22 * dt));
  lift += (liftT - lift) * (1 - Math.exp(-16 * dt));
  D.copy(D0).lerp(DUP, lift).normalize();
  C.copy(B).addScaledVector(D, RL * .55);
  tip.copy(B).addScaledVector(D, RL).add(bend);
  bez(0, _a);
  for (let i = 0; i < ROD_N; i++) { bez((i + 1) / ROD_N, _b); between(rodSegs[i], _a, _b); _a.copy(_b); }
  bead.position.copy(tip);
  if (g.fish) hookPos.set(g.hx, -.1, g.hz);
  else if (g.line === 'recast' || g.line === 'penalty') {
    const a = clamp01((p - .4) / .6), e = a * a;
    hookPos.set(lerp(tip.x, HOOK.x, e), lerp(tip.y - 2.4, .05, e), lerp(tip.z - .5, HOOK.z, e));
  } else hookPos.set(HOOK.x, .05 + Math.sin(T * 2.4) * .03, HOOK.z);
  lure.position.copy(hookPos); lure.visible = !g.fish;
  const lp = lineGeo.attributes.position;
  lp.setXYZ(0, tip.x, tip.y, tip.z); lp.setXYZ(1, hookPos.x, hookPos.y, hookPos.z); lp.needsUpdate = true;
}

let lastTime = '', lastScore = -1, lastCnt = -1;
function updateHud() {
  const s = g.time.toFixed(1);
  if (s !== lastTime) { lastTime = s; $('time').textContent = s; const b = $('bar'); b.style.transform = 'scaleX(' + Math.max(0, g.time / LIMIT) + ')'; b.classList.toggle('low', g.time < 5); }
  if (g.score !== lastScore) { lastScore = g.score; $('score').textContent = g.score; }
  if (g.count !== lastCnt) { lastCnt = g.count; $('cnt').textContent = g.count + tr('匹'); }
}

function update(dt) {
  T += dt;
  if (g.phase === 'count') {
    const a = Math.ceil(g.cd / .8); g.cd -= dt; const b = Math.ceil(g.cd / .8);
    if (b !== a && b > 0) tone(440, .1);
    if (g.cd <= 0) { g.phase = 'play'; g.line = 'wait'; g.settle = .3; tone(880, .25); setCenter(null); addPop(0, 4, -3, tr('開始!'), 'bonus'); }
    else setCenter(String(Math.max(1, b)));
  } else if (g.phase === 'play') {
    g.time -= dt;
    if (g.time <= 0) { finish(); setCenter(tr('終了!'), 'end'); }
    else if (g.line === 'wait') g.settle -= dt;
    else {
      g.timer -= dt;
      if (g.timer <= 0) { if (g.line === 'bite' || g.line === 'fight') escape(); else { g.line = 'wait'; g.settle = .1; } }
    }
  } else if (g.phase === 'end') {
    g.endT += dt;
    if (!g.shown && g.endT > 1.1) showResult();
  }
  if (g.fish) { g.hx = HOOK.x + g.dir * (.55 + .25 * Math.sin(T * 9)); g.hz = HOOK.z + .25 * Math.sin(T * 13); }
  updateSchools(dt);
  if (g.fish) { g.hx = HOOK.x + g.dir * (.55 + .25 * Math.sin(T * 9)); g.hz = HOOK.z + .25 * Math.sin(T * 13); }
  updateRod(dt);
  updateSpray(dt);

  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.p = Math.min(1, f.p + dt / .6);
    const p = f.p, inner = f.obj.children[0];
    f.obj.position.set(lerp(f.fx, f.tx, p), lerp(0, f.ty, p) + Math.sin(p * Math.PI) * 6.5, lerp(f.fz, f.tz, p));
    f.obj.rotation.y = f.yaw; inner.rotation.z = Math.PI / 2 * (1 - p) + f.spin * (1 - p); inner.rotation.x = Math.PI / 2 * p;
    if (p >= 1) { flyers.splice(i, 1); pile.push(f.obj); if (pile.length > 30) scene.remove(pile.shift()); }
  }
  for (let i = 0; i < NDROP; i++) {
    const d = drops[i];
    if (d.life > 0) { d.life -= dt; d.vy -= 22 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < 0) d.life = 0; }
    dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(d.life > 0 ? 1 : 0); dummy.updateMatrix(); dropMesh.setMatrixAt(i, dummy.matrix);
  }
  dropMesh.instanceMatrix.needsUpdate = true;
  waveLayers[0].offset.set(T * .012, T * .02); waveLayers[1].offset.set(-T * .02, T * .011);
  ring.scale.setScalar(1 + Math.sin(T * 3) * .06);
  boat.position.y = Math.sin(T * 1.6) * .05;
  updateHud();
}

/* ---------- 入出力 ---------- */
/* 縦画面が基本。スマホでは全画面、横長の画面では縦長の枠に収める */
function fit() {
  const vw = app.clientWidth, vh = app.clientHeight, full = vw / vh <= .75;
  let w = vw, h = vh;
  if (!full) { h = vh - 32; w = h * 9 / 16; if (w > vw - 32) { w = vw - 32; h = w * 16 / 9; } }
  stage.classList.toggle('framed', !full);
  stage.style.width = w + 'px'; stage.style.height = h + 'px';
  const cw = stage.clientWidth, ch = stage.clientHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(cw, ch, false);
  const aspect = cw / ch, th = 56 * Math.PI / 180, phi = Math.atan(.27 / aspect), hgt = 23;
  const zc = 8.4 + hgt / Math.tan(th + phi);
  camera.aspect = aspect; camera.fov = phi * 360 / Math.PI;
  camera.position.set(0, hgt, zc); camera.lookAt(0, 0, zc - hgt / Math.tan(th));
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', fit);
app.addEventListener('contextmenu', e => e.preventDefault());
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) $('hint').textContent = tr('竿先がしなったらタップ');
app.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  if (g.phase === 'play') { e.preventDefault(); tap(); }
});
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' && e.code !== 'Enter') return;
  if (e.target && e.target.id === 'mute') return;
  e.preventDefault();
  if (e.repeat) return;
  if (g.phase === 'play') tap(); else start();
});
$('startBtn').addEventListener('click', start);
$('retryBtn').addEventListener('click', start);
$('mute').addEventListener('click', () => {
  muted = !muted; if (hiss) hiss.gain.value = muted ? 0 : .025; $('mute').textContent = muted ? tr('音 切') : tr('音 入'); $('mute').setAttribute('aria-pressed', String(muted));
});

MG.hideWhenHosted('#retryBtn');
fit();
let last = performance.now();
function loop(now) {
  const dt = Math.min(.25, (now - last) / 1000); last = now;
  update(dt); renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();
