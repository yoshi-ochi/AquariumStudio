import * as THREE from 'three';
import '@fontsource/dela-gothic-one/400.css';
import '@fontsource/zen-kaku-gothic-new/500.css';
import '@fontsource/zen-kaku-gothic-new/700.css';
import * as MG from '../bridge.js';
import { t as tr } from '../../i18n/i18n.js';

const $ = s => document.querySelector(s);
const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);

// ---------- constants ----------
const H = 1 / 120;            // physics step
const DECK = 0.5;             // deck height above water
const DEPTH = 1.7;            // water depth
const NET_R = 2.5, NR = 12, NS = 36, SUB = 3, MID = 6;
const LB = 1.05, GB = 15;   // bundle pendulum length / gravity
const W0 = Math.sqrt(GB / LB);
const YAW_BACK = 2.4;
const CASTS = 6;
const WOUND = 0.5;         // turn-back amount at which a throw is allowed
const TUNE = { airM: 0.5, airR: 0.05, ke: 1.8, spin: 4.2, spinT: 0.75, rimW: 1 / 30, tau: 0.3, el: 0.52, v0a: 6.3, v0b: 11.4 };

// ---------- renderer / scene ----------
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
scene.add(new THREE.HemisphereLight(0xfff1e0, 0x1b4f5a, 1.25));
const sun = new THREE.DirectionalLight(0xffd3a8, 1.5);
sun.position.set(3, 6, -5);
scene.add(sun);

const COL = {
  deep: new THREE.Color('#17697a'), mid: new THREE.Color('#52b5ae'), haze: new THREE.Color('#f3c6a2'),
  glint: new THREE.Color('#ffe9c9'), top: new THREE.Color('#5f9fb0'), net: new THREE.Color('#f4ecd6'),
};

// sky
const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 24, 12), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false,
  uniforms: { uHaze: { value: COL.haze }, uTop: { value: COL.top }, uSun: { value: new V3(0.28, 0.1, -1).normalize() } },
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vD; uniform vec3 uHaze,uTop,uSun;
    void main(){ vec3 d=normalize(vD); float t=smoothstep(0.,.45,d.y);
      vec3 c=mix(uHaze,uTop,t); float s=max(dot(d,uSun),0.);
      c+=vec3(1.,.72,.45)*pow(s,10.)*.35 + vec3(1.,.95,.85)*pow(s,600.)*1.2;
      gl_FragColor=vec4(c,1.); }`,
}));
sky.renderOrder = -3; sky.frustumCulled = false;
scene.add(sky);

// far islands
{
  const mat = new THREE.MeshBasicMaterial({ color: '#b99a8c' });
  for (const [cx, w, hgt, z] of [[-150, 170, 22, -420], [60, 120, 14, -460], [230, 200, 30, -440]]) {
    const s = new THREE.Shape(); s.moveTo(-w / 2, -1);
    for (let i = 0; i <= 24; i++) { const u = i / 24; s.lineTo(-w / 2 + w * u, hgt * Math.sin(Math.PI * u) * (0.7 + 0.3 * Math.sin(u * 9 + cx))); }
    s.lineTo(w / 2, -1);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat); m.position.set(cx, 0, z); scene.add(m);
  }
}

// water
const RIPN = 10;
const waterU = {
  uTime: { value: 0 }, uCam: { value: new V3() }, uDeep: { value: COL.deep }, uMid: { value: COL.mid },
  uHaze: { value: COL.haze }, uGlint: { value: COL.glint },
  uRip: { value: Array.from({ length: RIPN }, () => new THREE.Vector4(0, 0, -99, 0)) },
};
const water = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: waterU, depthWrite: false,
  vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision highp float; varying vec3 vW;
    uniform float uTime; uniform vec3 uCam,uDeep,uMid,uHaze,uGlint; uniform vec4 uRip[${RIPN}];
    void main(){
      vec2 p=vW.xz; float dist=length(vW-uCam);
      float f=smoothstep(6.,75.,dist);
      vec3 col=mix(uDeep,uMid,f*.85);
      float w1=sin(p.x*.9+uTime*.8+sin(p.y*.5+uTime*.4)*1.6);
      float w2=sin(p.y*1.4-uTime*1.1+sin(p.x*.8-uTime*.3)*1.3);
      float w3=sin((p.x+p.y)*2.6+uTime*1.9)*sin((p.x-p.y)*3.1-uTime*1.4);
      float h=w1*w2*.6+w3*.4;
      col+=uGlint*smoothstep(.5,.95,h)*(.07+.3*f);
      col-=.035*smoothstep(-.2,-.9,h);
      float rs=0.;
      for(int i=0;i<${RIPN};i++){ vec4 r=uRip[i]; float age=uTime-r.z;
        if(age>0.&&age<3.2){ float d=length(p-r.xy); float x=(d-age*1.9-.1)*2.6;
          float ring=exp(-x*x)-.5*exp(-(x+1.6)*(x+1.6)); float fd=1.-age/3.2; rs+=ring*r.w*fd*fd; } }
      col+=uGlint*rs*.5;
      col=mix(col,uHaze,smoothstep(45.,330.,dist));
      gl_FragColor=vec4(col,1.);
    }`,
}));
water.renderOrder = -2; water.frustumCulled = false;
scene.add(water);
let ripI = 0;
function ripple(x, z, amp) { waterU.uRip.value[ripI].set(x, z, T, amp); ripI = (ripI + 1) % RIPN; }

// ---------- boat + fisher ----------
const boat = new THREE.Group(); scene.add(boat);
{
  const s = new THREE.Shape();
  s.moveTo(-0.5, 0.34); s.lineTo(0.5, 0.34); s.lineTo(0.8, -1.3); s.lineTo(0.84, -6); s.lineTo(-0.84, -6); s.lineTo(-0.8, -1.3); s.closePath();
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: '#6d4630' }));
  hull.position.y = DECK - 0.6; boat.add(hull);
  const d = new THREE.Shape();
  d.moveTo(-0.42, 0.28); d.lineTo(0.42, 0.28); d.lineTo(0.71, -1.3); d.lineTo(0.75, -6); d.lineTo(-0.75, -6); d.lineTo(-0.71, -1.3); d.closePath();
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#b98a5c' }));
  deck.position.y = DECK + 0.004; boat.add(deck);
  const plankMat = new THREE.MeshLambertMaterial({ color: '#8c6442' });
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.012, 0.03), plankMat); p.position.set(0, DECK + 0.008, 1.3 + i * 0.8); boat.add(p); }
}
const fisher = new THREE.Group(); boat.add(fisher);
const cylG = new THREE.CylinderGeometry(1, 1, 1, 10), sphG = new THREE.SphereGeometry(1, 14, 10);
const mats = {
  coat: new THREE.MeshLambertMaterial({ color: '#213f7a' }), skin: new THREE.MeshLambertMaterial({ color: '#e0a57c' }),
  pants: new THREE.MeshLambertMaterial({ color: '#efe6d2' }), hat: new THREE.MeshLambertMaterial({ color: '#d9b96a' }),
  crest: new THREE.MeshBasicMaterial({ color: '#f6f0e2' }),
};
const mk = (g, m) => { const o = new THREE.Mesh(g, m); fisher.add(o); return o; };
const B = {
  torso: mk(new THREE.CylinderGeometry(0.2, 0.15, 1, 12).scale(1, 1, 0.62), mats.coat),
  head: mk(sphG, mats.skin), hat: mk(new THREE.ConeGeometry(0.31, 0.15, 18), mats.hat),
  uaR: mk(cylG, mats.coat), uaL: mk(cylG, mats.coat), faR: mk(cylG, mats.skin), faL: mk(cylG, mats.skin),
  haR: mk(sphG, mats.skin), haL: mk(sphG, mats.skin), thR: mk(cylG, mats.pants), thL: mk(cylG, mats.pants),
  shR: mk(cylG, mats.skin), shL: mk(cylG, mats.skin),
  ftR: mk(new THREE.BoxGeometry(0.1, 0.06, 0.24), mats.skin), ftL: mk(new THREE.BoxGeometry(0.1, 0.06, 0.24), mats.skin),
};
{ // crest on the back so the twist reads from behind
  const c = new THREE.Mesh(new THREE.RingGeometry(0.045, 0.075, 20), mats.crest);
  c.position.set(0, 0.12, 0.118); c.scale.y = 1 / 0.58; B.torso.add(c);
}
B.head.scale.setScalar(0.125); B.haR.scale.setScalar(0.055); B.haL.scale.setScalar(0.055);

const POSE = {
  idleR: new V3(0.24, 0.26, -0.36), idleL: new V3(-0.10, 0.20, -0.34),
  windR: new V3(0.52, 0.46, -0.14), windL: new V3(0.16, 0.32, -0.40),
  throwR: new V3(0.74, 0.55, -0.12), throwL: new V3(0.30, 0.48, -0.42),
  followR: new V3(0.20, 0.72, -0.56), followL: new V3(-0.26, 0.30, -0.30),
  watchR: new V3(0.20, 0.38, -0.44), watchL: new V3(-0.14, 0.30, -0.40),
};
const body = { yaw: 0, yawV: 0, yawT: 0, lean: 0, crouch: 0, hR: POSE.idleR.clone(), hL: POSE.idleL.clone() };
const J = {}; for (const k of ['pel', 'chest', 'top', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'hipR', 'hipL', 'knR', 'knL', 'ftR', 'ftL']) J[k] = new V3();
J.ftR.set(0.17, DECK + 0.07, 0.24); J.ftL.set(-0.15, DECK + 0.07, -0.16);
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const fwd = new V3(), right = new V3(), fwdH = new V3(), rightH = new V3();

function ik(a, target, l1, l2, pole, elbow, hand) {
  _a.subVectors(target, a); let dist = _a.length(); _a.multiplyScalar(1 / (dist || 1e-4));
  dist = clamp(dist, 0.05, l1 + l2 - 0.002);
  const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  _b.copy(pole).addScaledVector(_a, -pole.dot(_a)).normalize();
  elbow.copy(a).addScaledVector(_a, x).addScaledVector(_b, h);
  hand.copy(a).addScaledVector(_a, dist);
}
function computeJoints() {
  const sy = Math.sin(body.yaw), cy = Math.cos(body.yaw), hy = body.yaw * 0.45;
  fwd.set(-sy, 0, -cy); right.set(cy, 0, -sy);
  fwdH.set(-Math.sin(hy), 0, -Math.cos(hy)); rightH.set(Math.cos(hy), 0, -Math.sin(hy));
  J.pel.set(0, DECK + 0.93 - body.crouch, 0.02);
  J.chest.copy(J.pel).addScaledVector(UP, 0.5 * Math.cos(body.lean)).addScaledVector(fwd, 0.5 * Math.sin(body.lean));
  J.top.copy(J.chest).addScaledVector(UP, 0.08);
  J.head.copy(J.chest).addScaledVector(UP, 0.3).addScaledVector(fwd, 0.03 + 0.12 * Math.sin(body.lean));
  J.shR.copy(J.chest).addScaledVector(right, 0.2); J.shL.copy(J.chest).addScaledVector(right, -0.2);
  _c.copy(J.pel).addScaledVector(right, body.hR.x).addScaledVector(UP, body.hR.y).addScaledVector(fwd, -body.hR.z);
  _d.copy(right).multiplyScalar(0.5).addScaledVector(UP, -1).addScaledVector(fwd, -0.3);
  ik(J.shR, _c, 0.31, 0.3, _d, J.elR, J.haR);
  _c.copy(J.pel).addScaledVector(right, body.hL.x).addScaledVector(UP, body.hL.y).addScaledVector(fwd, -body.hL.z);
  _d.copy(right).multiplyScalar(-0.5).addScaledVector(UP, -1).addScaledVector(fwd, -0.3);
  ik(J.shL, _c, 0.31, 0.3, _d, J.elL, J.haL);
  J.hipR.copy(J.pel).addScaledVector(rightH, 0.11); J.hipL.copy(J.pel).addScaledVector(rightH, -0.11);
  _d.copy(fwdH).addScaledVector(UP, 0.1);
  ik(J.hipR, J.ftR, 0.47, 0.47, _d, J.knR, _c); ik(J.hipL, J.ftL, 0.47, 0.47, _d, J.knL, _c);
}
function limb(m, a, b, r) {
  _a.subVectors(b, a); const L = _a.length() || 1e-4;
  m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.set(r, L, r);
  m.quaternion.setFromUnitVectors(UP, _a.multiplyScalar(1 / L));
}
function applyBody() {
  limb(B.torso, J.pel, J.top, 1); B.torso.quaternion.multiply(_q.setFromAxisAngle(UP, body.yaw * 0.85));
  B.head.position.copy(J.head);
  B.hat.position.copy(J.head).addScaledVector(UP, 0.14);
  B.hat.quaternion.setFromAxisAngle(_a.copy(right), -body.lean * 0.8);
  limb(B.uaR, J.shR, J.elR, 0.055); limb(B.uaL, J.shL, J.elL, 0.055);
  limb(B.faR, J.elR, J.haR, 0.045); limb(B.faL, J.elL, J.haL, 0.045);
  B.haR.position.copy(J.haR); B.haL.position.copy(J.haL);
  limb(B.thR, J.hipR, J.knR, 0.078); limb(B.thL, J.hipL, J.knL, 0.078);
  limb(B.shR, J.knR, J.ftR, 0.055); limb(B.shL, J.knL, J.ftL, 0.055);
  B.ftR.position.copy(J.ftR).addScaledVector(UP, -0.04); B.ftR.position.z -= 0.05; B.ftR.rotation.y = -0.5;
  B.ftL.position.copy(J.ftL).addScaledVector(UP, -0.04); B.ftL.position.z -= 0.05; B.ftL.rotation.y = 0.1;
}

// ---------- net simulation (one-sided distance constraints, PBD) ----------
const NP = 1 + NR * NS, RIM0 = 1 + (NR - 1) * NS, SEG = NET_R / NR;
const P = new Float32Array(NP * 3), Q = new Float32Array(NP * 3), invM = new Float32Array(NP), Wt = new Float32Array(NP);
const pinK = new Float32Array(NP), pinT = new Uint8Array(NP), pinOff = new Float32Array(NP * 3);
const rho = new Float32Array(NP), ang = new Float32Array(NP);
const pid = (i, j) => i === 0 ? 0 : 1 + (i - 1) * NS + ((j % NS) + NS) % NS;
for (let i = 1; i <= NR; i++) for (let j = 0; j < NS; j++) { const p = pid(i, j); rho[p] = SEG * i; ang[p] = j / NS * Math.PI * 2; }
const consL = [];
for (let j = 0; j < NS; j++) consL.push([0, pid(1, j), SEG, 0, j]);
for (let i = 1; i < NR; i++) for (let j = 0; j < NS; j++) consL.push([pid(i, j), pid(i + 1, j), SEG, 0, j]);
for (let i = 1; i <= NR; i++) for (let j = 0; j < NS; j++) consL.push([pid(i, j), pid(i, j + 1), 2 * SEG * i * Math.sin(Math.PI / NS), 1, j]);
const NC = consL.length, cA = new Uint16Array(NC), cB = new Uint16Array(NC), cR = new Float32Array(NC), cT = new Uint8Array(NC), cJ = new Uint8Array(NC);
consL.forEach((c, i) => { cA[i] = c[0]; cB[i] = c[1]; cR[i] = c[2]; cT[i] = c[3]; cJ[i] = c[4]; });
const ringMul = new Float32Array(NS).fill(1), ringGoal = new Float32Array(NS).fill(1);
const gripR = new V3(), gripL = new V3(), gripRPrev = new V3(), handVel = new V3(), haulPt = new V3();
const pinTargets = [null, gripR, gripL, haulPt];
const net = { mode: 'held', attract: true, tFly: 0, spinAcc: 0, n: new V3(0, 1, 0), wetRim: 0, splashT: 0, cm: new V3() };
const bob = new V3(), bobPrev = new V3(), bobVel = new V3();
function setRimMass(w) { for (let p = RIM0; p < NP; p++) invM[p] = w; }
function setHeldPins(k) {
  for (let j = 0; j < NS; j++) {
    const p = pid(MID, j), a = ang[p]; pinT[p] = 1; pinK[p] = k;
    pinOff[p * 3] = Math.cos(a) * 0.035; pinOff[p * 3 + 1] = -0.05; pinOff[p * 3 + 2] = Math.sin(a) * 0.035;
  }
  for (let j = 0; j < 4; j++) { const p = pid(NR, j); pinT[p] = 2; pinK[p] = k; pinOff[p * 3] = (j - 1.5) * 0.03; pinOff[p * 3 + 1] = -0.05; pinOff[p * 3 + 2] = 0; }
  pinT[0] = 1; pinK[0] = 1; pinOff[0] = 0; pinOff[1] = -0.02; pinOff[2] = 0;
}
function netInit() {
  invM.fill(1); invM[0] = 0.6; setRimMass(1 / 6);
  for (let p = 0; p < NP; p++) {
    const t = rho[p] / NET_R;
    P[p * 3] = gripR.x + rnd(-0.05, 0.05); P[p * 3 + 1] = gripR.y - t * 1.0; P[p * 3 + 2] = gripR.z + rnd(-0.05, 0.05);
  }
  Q.set(P); setHeldPins(1);
  bob.copy(gripR); bob.y -= LB; bobPrev.copy(bob);
  net.mode = 'held'; net.attract = true; ringMul.fill(1); ringGoal.fill(1);
}
function bobStep(h) {
  const k = Math.exp(-0.25 * h);
  _a.subVectors(bob, bobPrev).multiplyScalar(k); _a.y -= GB * h * h;
  bobPrev.copy(bob); bob.add(_a);
  if (bob.y < DECK + 0.06 && Math.abs(bob.x) < 0.8 && bob.z > -0.3) bob.y = DECK + 0.06;
  _a.subVectors(bob, gripR); const d = _a.length() || 1e-4; bob.copy(gripR).addScaledVector(_a, LB / d);
  bobVel.subVectors(bob, bobPrev).multiplyScalar(1 / h);
}
const ITER = 8;
function netStep(h) {
  const kAM = Math.exp(-TUNE.airM * h), kAR = Math.exp(-TUNE.airR * h), kWM = Math.exp(-5 * h), kWR = Math.exp(-2.6 * h);
  const gA = -9.8 * h * h, gWM = -0.5 * h * h, gWR = -6.5 * h * h;
  const spin = net.mode === 'fly' && net.tFly < TUNE.spinT, n = net.n; let sa = 0;
  let cmx = 0, cmy = 0, cmz = 0, wet = 0;
  for (let p = RIM0; p < NP; p++) { cmx += P[p * 3]; cmy += P[p * 3 + 1]; cmz += P[p * 3 + 2]; if (P[p * 3 + 1] < 0) wet++; }
  cmx /= NS; cmy /= NS; cmz /= NS; net.cm.set(cmx, cmy, cmz); net.wetRim = wet;
  if (spin) { // hands keep feeding spin until the net is open: drive angular velocity about the disk normal
    let L = 0, I = 0;
    for (let p = 0; p < NP; p++) {
      const i = p * 3, m = 1 / invM[p], rx = P[i] - cmx, ry = P[i + 1] - cmy, rz = P[i + 2] - cmz, vx = P[i] - Q[i], vy = P[i + 1] - Q[i + 1], vz = P[i + 2] - Q[i + 2];
      const tx = n.y * rz - n.z * ry, ty = n.z * rx - n.x * rz, tz = n.x * ry - n.y * rx;
      L += m * (tx * vx + ty * vy + tz * vz); I += m * (tx * tx + ty * ty + tz * tz);
    }
    sa = (net.spinAcc * h - L / (I + 1e-6)) * (1 - Math.exp(-10 * h));
  }
  for (let p = 0; p < NP; p++) {
    const i = p * 3, k0 = pinK[p];
    if (k0 >= 1) { const t = pinTargets[pinT[p]]; P[i] = Q[i] = t.x + pinOff[i]; P[i + 1] = Q[i + 1] = t.y + pinOff[i + 1]; P[i + 2] = Q[i + 2] = t.z + pinOff[i + 2]; Wt[p] = 0; continue; }
    Wt[p] = invM[p];
    let x = P[i], y = P[i + 1], z = P[i + 2];
    let vx = x - Q[i], vy = y - Q[i + 1], vz = z - Q[i + 2];
    const rim = p >= RIM0, w = y < 0, k = w ? (rim ? kWR : kWM) : (rim ? kAR : kAM);
    vx *= k; vy *= k; vz *= k; vy += w ? (rim ? gWR : gWM) : gA;
    if (spin) { const rx = x - cmx, ry = y - cmy, rz = z - cmz; vx += (n.y * rz - n.z * ry) * sa; vy += (n.z * rx - n.x * rz) * sa; vz += (n.x * ry - n.y * rx) * sa; }
    Q[i] = x; Q[i + 1] = y; Q[i + 2] = z;
    x += vx; y += vy; z += vz;
    if (rim && net.mode === 'fly' && Q[i + 1] >= 0 && y < 0) onRimSplash(x, z, p);
    if (y < -DEPTH) { y = -DEPTH; Q[i] = lerp(Q[i], x, 0.5); Q[i + 2] = lerp(Q[i + 2], z, 0.5); }
    if (net.attract && rim) { const a = ang[p]; x += (bob.x + Math.cos(a) * 0.1 - x) * 0.2; y += (bob.y - y) * 0.2; z += (bob.z + Math.sin(a) * 0.1 - z) * 0.2; }
    if (k0 > 0) { const t = pinTargets[pinT[p]]; x += (t.x + pinOff[i] - x) * k0; y += (t.y + pinOff[i + 1] - y) * k0; z += (t.z + pinOff[i + 2] - z) * k0; }
    P[i] = x; P[i + 1] = y; P[i + 2] = z;
  }
  for (let it = 0; it < ITER; it++) {
    for (let c = 0; c < NC; c++) {
      const pa = cA[c], pb = cB[c], a = pa * 3, b = pb * 3;
      const dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d2 = dx * dx + dy * dy + dz * dz;
      const r = cT[c] ? cR[c] * ringMul[cJ[c]] : cR[c];
      if (d2 > r * r) {
        const wa = Wt[pa], wb = Wt[pb], ws = wa + wb; if (ws === 0) continue;
        const d = Math.sqrt(d2), s = (d - r) / d / ws;
        P[a] += dx * s * wa; P[a + 1] += dy * s * wa; P[a + 2] += dz * s * wa;
        P[b] -= dx * s * wb; P[b + 1] -= dy * s * wb; P[b + 2] -= dz * s * wb;
      }
    }
  }
  for (let j = 0; j < NS; j++) ringMul[j] = damp(ringMul[j], ringGoal[j], net.ringRate || 6, h);
}

// rope (hand line)
const RN = 22, RP = new Float32Array(RN * 3), RQ = new Float32Array(RN * 3);
const rope = { len: 1.3 };
function ropeInit() { for (let i = 0; i < RN; i++) { const t = i / (RN - 1); RP[i * 3] = lerp(gripL.x, P[0], t); RP[i * 3 + 1] = lerp(gripL.y, P[1], t) - Math.sin(t * Math.PI) * 0.4; RP[i * 3 + 2] = lerp(gripL.z, P[2], t); } RQ.set(RP); }
function ropeStep(h) {
  const dist = Math.hypot(P[0] - gripL.x, P[1] - gripL.y, P[2] - gripL.z);
  if (net.mode === 'fly' || net.mode === 'sink') rope.len = Math.max(rope.len, dist * 1.08 + 0.3);
  else if (net.mode === 'haul') rope.len = damp(rope.len, dist * 1.02 + 0.1, 8, h);
  else rope.len = damp(rope.len, 1.3, 6, h);
  const seg = Math.max(rope.len, dist) / (RN - 1), kA = Math.exp(-1.2 * h), kW = Math.exp(-6 * h);
  for (let n = 1; n < RN - 1; n++) {
    const i = n * 3, w = RP[i + 1] < 0, k = w ? kW : kA;
    const vx = (RP[i] - RQ[i]) * k, vy = (RP[i + 1] - RQ[i + 1]) * k + (w ? -1.5 : -9.8) * h * h, vz = (RP[i + 2] - RQ[i + 2]) * k;
    RQ[i] = RP[i]; RQ[i + 1] = RP[i + 1]; RQ[i + 2] = RP[i + 2];
    RP[i] += vx; RP[i + 1] = Math.max(-DEPTH, RP[i + 1] + vy); RP[i + 2] += vz;
  }
  for (let it = 0; it < 10; it++) {
    RP[0] = gripL.x; RP[1] = gripL.y; RP[2] = gripL.z;
    const e = (RN - 1) * 3; RP[e] = P[0]; RP[e + 1] = P[1]; RP[e + 2] = P[2];
    for (let n = 0; n < RN - 1; n++) {
      const a = n * 3, b = a + 3, dx = RP[b] - RP[a], dy = RP[b + 1] - RP[a + 1], dz = RP[b + 2] - RP[a + 2], d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > seg * seg) {
        const d = Math.sqrt(d2), wa = n === 0 ? 0 : 1, wb = n === RN - 2 ? 0 : 1, ws = wa + wb; if (!ws) continue;
        const s = (d - seg) / d / ws;
        RP[a] += dx * s * wa; RP[a + 1] += dy * s * wa; RP[a + 2] += dz * s * wa; RP[b] -= dx * s * wb; RP[b + 1] -= dy * s * wb; RP[b + 2] -= dz * s * wb;
      }
    }
  }
}

// ---------- net rendering ----------
const RRn = NR * SUB, RSn = NS * SUB, NV = 1 + RRn * RSn;
const RV = new Float32Array(NV * 3), wI = new Uint16Array(NV * 4), wW = new Float32Array(NV * 4);
const vid = (a, b) => a === 0 ? 0 : 1 + (a - 1) * RSn + ((b % RSn) + RSn) % RSn;
wW[0] = 1;
for (let a = 1; a <= RRn; a++) for (let b = 0; b < RSn; b++) {
  const v = vid(a, b) * 4; let i0 = Math.floor(a / SUB), ta = a / SUB - i0; if (i0 >= NR) { i0 = NR - 1; ta = 1; }
  const j0 = Math.floor(b / SUB), tb = b / SUB - j0;
  wI[v] = pid(i0, j0); wI[v + 1] = pid(i0, j0 + 1); wI[v + 2] = pid(i0 + 1, j0); wI[v + 3] = pid(i0 + 1, j0 + 1);
  wW[v] = (1 - ta) * (1 - tb); wW[v + 1] = (1 - ta) * tb; wW[v + 2] = ta * (1 - tb); wW[v + 3] = ta * tb;
}
const netPosAttr = new THREE.BufferAttribute(RV, 3); netPosAttr.setUsage(THREE.DynamicDrawUsage);
const lineIdx = [], triIdx = [], rimIdx = [];
for (let b = 1; b < RSn; b += 2) lineIdx.push(0, vid(1, b));
for (let a = 1; a < RRn; a++) for (let b = 0; b < RSn; b++) if ((a + b) % 2 === 0) lineIdx.push(vid(a, b), vid(a + 1, b + 1), vid(a, b), vid(a + 1, b - 1));
for (let b = 0; b < RSn; b++) { rimIdx.push(vid(RRn, b), vid(RRn, b + 1)); triIdx.push(0, vid(1, b), vid(1, b + 1)); }
for (let a = 1; a < RRn; a++) for (let b = 0; b < RSn; b++) triIdx.push(vid(a, b), vid(a + 1, b), vid(a + 1, b + 1), vid(a, b), vid(a + 1, b + 1), vid(a, b + 1));
const mkGeo = idx => { const g = new THREE.BufferGeometry(); g.setAttribute('position', netPosAttr); g.setIndex(idx); return g; };
const netVS = `varying float vY; void main(){ vY=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const fadeU = { value: 1 };
const netFS = `varying float vY; uniform vec3 uCol,uDeep; uniform float uAlpha,uFade;
  void main(){ float d=clamp(-vY/1.7,0.,1.); gl_FragColor=vec4(mix(uCol,uDeep,d*.5), uAlpha*uFade*(1.-d*.25)); }`;
const netMat = (col, alpha, extra = {}) => new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color(col) }, uDeep: { value: COL.deep }, uAlpha: { value: alpha }, uFade: fadeU },
  vertexShader: netVS, fragmentShader: netFS, transparent: true, depthWrite: false, ...extra });
const netShadow = new THREE.Mesh(mkGeo(triIdx), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `varying float vH; void main(){ vH=position.y; vec3 p=position; p.y=.015; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  fragmentShader: `varying float vH; void main(){ float a=.11*smoothstep(0.,.25,vH)*(1.-smoothstep(3.5,8.,vH)); gl_FragColor=vec4(.02,.12,.16,a); }`,
}));
const netFill = new THREE.Mesh(mkGeo(triIdx), netMat('#f4ecd6', 0.085, { side: THREE.DoubleSide }));
const netLines = new THREE.LineSegments(mkGeo(lineIdx), netMat('#f7f0dc', 0.8));
const netRim = new THREE.LineSegments(mkGeo(rimIdx), netMat('#3a2c22', 1));
const ptVS = `attribute float aSize; attribute vec3 aCol; attribute float aFade; uniform float uPx; varying vec3 vC; varying float vF; varying float vY;
  void main(){ vC=aCol; vF=aFade; vY=position.y; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=max(1.5,aSize*uPx/-mv.z); gl_Position=projectionMatrix*mv; }`;
const ptU = { uPx: { value: 800 }, uDeep: { value: COL.deep } };
const dotMat = soft => new THREE.ShaderMaterial({ uniforms: ptU, vertexShader: ptVS, transparent: true, depthWrite: false,
  fragmentShader: `varying vec3 vC; varying float vF; varying float vY; uniform vec3 uDeep;
    void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard;
      float a=${soft ? '(1.-smoothstep(.35,1.,r))' : '(1.-smoothstep(.75,1.,r))'};
      float d=clamp(-vY/1.7,0.,1.); vec3 c=mix(vC,uDeep,d*.55)${soft ? '+vec3(.25)*(1.-smoothstep(0.,.4,r))' : ''};
      gl_FragColor=vec4(c,a*vF); }` });
const mkPts = (n, soft) => {
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['aCol', 3], ['aSize', 1], ['aFade', 1]]) { const a = new THREE.BufferAttribute(new Float32Array(n * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); }
  const o = new THREE.Points(g, dotMat(soft)); o.frustumCulled = false; scene.add(o); return o;
};
const rimPts = mkPts(NS, false);
const ropeGeo = new THREE.BufferGeometry(); ropeGeo.setAttribute('position', new THREE.BufferAttribute(RP, 3).setUsage(THREE.DynamicDrawUsage));
const ropeLine = new THREE.Line(ropeGeo, netMat('#e9dcbc', 0.95));
for (const [o, ro] of [[netShadow, 1], [netFill, 3], [netLines, 4], [netRim, 5], [ropeLine, 5]]) { o.frustumCulled = false; o.renderOrder = ro; scene.add(o); }
rimPts.renderOrder = 6;
let rimGlow = 0;
function updateNetRender() {
  for (let v = 0; v < NV; v++) {
    const k = v * 4, a = wI[k] * 3, b = wI[k + 1] * 3, c = wI[k + 2] * 3, d = wI[k + 3] * 3, w0 = wW[k], w1 = wW[k + 1], w2 = wW[k + 2], w3 = wW[k + 3], o = v * 3;
    RV[o] = P[a] * w0 + P[b] * w1 + P[c] * w2 + P[d] * w3;
    RV[o + 1] = P[a + 1] * w0 + P[b + 1] * w1 + P[c + 1] * w2 + P[d + 1] * w3;
    RV[o + 2] = P[a + 2] * w0 + P[b + 2] * w1 + P[c + 2] * w2 + P[d + 2] * w3;
  }
  netPosAttr.needsUpdate = true; fadeU.value = netFade;
  const g = rimPts.geometry.attributes;
  for (let j = 0; j < NS; j++) {
    const p = (RIM0 + j) * 3; g.position.setXYZ(j, P[p], P[p + 1], P[p + 2]);
    g.aCol.setXYZ(j, lerp(0.55, 1, rimGlow), lerp(0.56, 0.8, rimGlow), lerp(0.58, 0.3, rimGlow)); g.aSize.setX(j, lerp(0.085, 0.13, rimGlow)); g.aFade.setX(j, netFade);
  }
  g.position.needsUpdate = g.aCol.needsUpdate = g.aSize.needsUpdate = g.aFade.needsUpdate = true;
  ropeGeo.attributes.position.needsUpdate = true;
}

// droplets
const DN = 90, drops = mkPts(DN, false), dV = new Float32Array(DN * 3), dL = new Float32Array(DN); let dI = 0;
drops.renderOrder = 7;
{ const g = drops.geometry.attributes; for (let i = 0; i < DN; i++) { g.position.setXYZ(i, 0, -50, 0); g.aCol.setXYZ(i, 1, 0.97, 0.9); g.aSize.setX(i, 0.07); } }
function droplet(x, z, out) {
  const g = drops.geometry.attributes, i = dI; dI = (dI + 1) % DN; const a = rnd(Math.PI * 2);
  g.position.setXYZ(i, x, 0.02, z); dV[i * 3] = Math.cos(a) * out * rnd(0.3, 1); dV[i * 3 + 1] = rnd(1.6, 4.2); dV[i * 3 + 2] = Math.sin(a) * out * rnd(0.3, 1); dL[i] = 1;
}
function dropsStep(h) {
  const g = drops.geometry.attributes, pa = g.position.array;
  for (let i = 0; i < DN; i++) {
    if (dL[i] <= 0) { g.aFade.array[i] = 0; continue; }
    dV[i * 3 + 1] -= 9.8 * h; pa[i * 3] += dV[i * 3] * h; pa[i * 3 + 1] += dV[i * 3 + 1] * h; pa[i * 3 + 2] += dV[i * 3 + 2] * h;
    if (pa[i * 3 + 1] < 0) dL[i] = 0; g.aFade.array[i] = dL[i];
  }
  g.position.needsUpdate = g.aFade.needsUpdate = true;
}

// ---------- items (plain glowing discs; no models) ----------
const ITEM = [
  { name: tr('小魚'), pt: 1, size: 0.2, col: [0.84, 0.95, 1.0], y: -0.38 },
  { name: tr('金鮒'), pt: 5, size: 0.28, col: [1.0, 0.78, 0.25], y: -0.5 },
  { name: tr('桜鯛'), pt: 15, size: 0.36, col: [1.0, 0.5, 0.64], y: -0.55 },
];
const schools = [], items = [];
const placeSchool = s => { s.z = rnd(-13.5, -4.5); s.x = rnd(-1, 1) * (0.6 + -s.z * 0.3); s.h = rnd(Math.PI * 2); };
function addSchool(type, n, sp, spread) {
  const s = { type, sp, turn: 0, scare: 0, x: 0, z: 0, h: 0 }; placeSchool(s); schools.push(s);
  for (let k = 0; k < n; k++) items.push({ s, type, a: rnd(Math.PI * 2), r: rnd(0.15, spread), w: rnd(0.4, 1.2) * (k % 2 ? 1 : -1), x: 0, y: 0, z: 0, caught: false, anchor: -1, fade: 0, alive: true, wait: 0 });
}
for (let i = 0; i < 4; i++) addSchool(0, 9, 0.7, 1.05);
addSchool(1, 3, 0.45, 0.55); addSchool(1, 3, 0.45, 0.55); addSchool(2, 1, 1.5, 0.1);
const itemPts = mkPts(items.length, true); itemPts.renderOrder = 2;
function itemsStep(h) {
  for (const s of schools) {
    s.turn = (s.turn + rnd(-1, 1) * h * 4) * 0.995; s.h += s.turn * h;
    const hw = 1.0 + -s.z * 0.36;
    if (Math.abs(s.x) > hw || s.z > -3.4 || s.z < -14.5) {
      const want = Math.atan2(-s.x, -8.5 - s.z); let d = want - s.h; d = Math.atan2(Math.sin(d), Math.cos(d)); s.h += d * Math.min(1, h * 2.5);
    }
    const v = s.sp * (1 + 0.8 * s.scare); s.x += Math.sin(s.h) * v * h; s.z += Math.cos(s.h) * v * h;
    s.scare = Math.max(0, s.scare - h * 0.9);
  }
  for (const it of items) {
    if (!it.alive) { it.wait -= h; if (it.wait <= 0) { if (!items.some(o => o.s === it.s && o.alive)) placeSchool(it.s); it.alive = true; it.caught = false; it.anchor = -1; it.fade = 0; } else continue; }
    if (it.caught) {
      const a = it.anchor * 3; it.x = damp(it.x, P[a], 14, h); it.y = damp(it.y, P[a + 1] - 0.05, 14, h); it.z = damp(it.z, P[a + 2], 14, h);
    } else {
      const s = it.s, a = it.a + T * it.w * 0.7, r = it.r * (1 + s.scare * 0.8);
      it.x = s.x + Math.cos(a) * r; it.z = s.z + Math.sin(a) * r * 0.8; it.y = ITEM[it.type].y + Math.sin(T * 1.3 + it.a) * 0.05;
      it.fade = Math.min(1, it.fade + h * 1.2);
    }
  }
}
function updateItemRender() {
  const g = itemPts.geometry.attributes;
  items.forEach((it, i) => {
    const d = ITEM[it.type]; g.position.setXYZ(i, it.x, it.alive ? it.y : -60, it.z); g.aCol.setXYZ(i, d.col[0], d.col[1], d.col[2]);
    g.aSize.setX(i, d.size * (1 + 0.12 * Math.sin(T * 5 + it.a * 7))); g.aFade.setX(i, it.alive ? it.fade : 0);
  });
  g.position.needsUpdate = g.aCol.needsUpdate = g.aSize.needsUpdate = g.aFade.needsUpdate = true;
}

// ---------- audio ----------
let AC = null, muted = false;
function audioInit() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
function noise(dur, f0, f1, gain, type = 'bandpass', q = 0.8) {
  if (!AC || muted) return; try {
    const n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(); src.buffer = buf; const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q;
    const t = AC.currentTime; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(AC.destination); src.start();
  } catch (e) { /* audio refused */ }
}
function tone(fr, dur, gain, delay = 0) {
  if (!AC || muted) return; try {
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + delay; o.type = 'triangle'; o.frequency.value = fr;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch (e) { /* audio refused */ }
}
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* no haptics */ } };

// ---------- game state ----------
let T = 0;
const G = { state: 'title', score: 0, casts: CASTS, best: 0 };
try { G.best = +localStorage.getItem('toami.best') || 0; } catch (e) { /* storage unavailable */ }
const inp = { down: false, id: -1, hist: [], pts: [], w: 0, cw: 0, ax: 0, ay: 0, dir: null, armed: false, lastT: 0, holdT: 0, judge: null };
const sw = { active: false, t: 0, T: 0.3, y0: 0, y1: 0, yRel: 0, rel: false, uRel: 0.5 };
const cast = { p: 0, beta: 0, judge: null, tS: 0, evald: false, caught: [], open: 0, tR: 0, reset: false };
const swing = { psi: Math.PI, amp: 0 };
const ui = { score: $('#score'), casts: $('#casts'), judge: $('#judge'), sub: $('#sub'), subS: $('#sub span'), hint: $('#hint span'), gArc: $('#gArc'), gProg: $('#gProg'), gDot: $('#gDot'), gUp: $('#gUp'), gRing: $('#gRing'), gNow: $('#gNow') };
let gNowOn = null;
let hintTxt = null, judgeTO = 0, subTO = 0;
const setHint = t => { if (t !== hintTxt) { hintTxt = t; ui.hint.textContent = t; } };
function showJudge(t, gold) { ui.judge.textContent = t; ui.judge.className = 'on' + (gold ? ' gold' : ''); clearTimeout(judgeTO); judgeTO = setTimeout(() => ui.judge.className = '', 1100); }
function showSub(t, ms = 1600) { ui.subS.textContent = t; ui.sub.className = 'on'; clearTimeout(subTO); subTO = setTimeout(() => ui.sub.className = '', ms); }
function syncHud() { ui.score.textContent = G.score; ui.casts.textContent = G.casts; }

function swingPhase() { // phase of the bundle pendulum relative to its back apex
  const rx = gripR.x - boat.position.x, rz = gripR.z - boat.position.z, rl = Math.hypot(rx, rz) || 1;
  const tx = rx / rl, tz = rz / rl; // outward from the body axis: the bundle swings out behind after the turn
  const s = (bob.x - gripR.x) * tx + (bob.z - gripR.z) * tz;
  const sd = (bobVel.x - handVel.x) * tx + (bobVel.z - handVel.z) * tz;
  swing.psi = Math.atan2(-sd / W0, s); swing.amp = Math.hypot(s, sd / W0) / LB;
}
function evalTiming(psi = swing.psi, amp = swing.amp) {
  const a = Math.abs(psi);
  const tq = a < 0.6 ? 1 : a < 1.15 ? lerp(1, 0.74, (a - 0.6) / 0.55) : a < 1.8 ? lerp(0.74, 0.48, (a - 1.15) / 0.65) : Math.max(0.34, 0.48 - (a - 1.8) * 0.15);
  const ampQ = lerp(0.5, 1, sstep(0.08, 0.3, amp));
  const label = ampQ < 0.72 ? tr('振りが浅い') : a < 0.6 ? tr('ジャスト!') : a < 1.15 ? (psi < 0 ? tr('少し早い') : tr('少し遅い')) : (psi < 0 ? tr('早すぎ') : tr('遅すぎ'));
  return { psi, amp, tq, ampQ, q: tq * ampQ, label, perfect: a < 0.6 && ampQ >= 0.72,
    early: psi < 0 ? clamp((-psi - 0.6) / 1.2, 0, 1) : 0, late: psi > 0 ? clamp((psi - 0.6) / 1.2, 0, 1) : 0 };
}
function launch(p, beta, judge) {
  if (G.state !== 'windup' && G.state !== 'idle') return;
  cast.p = p; cast.judge = judge; cast.beta = clamp(beta + judge.early * 0.22 - judge.late * 0.15, -0.8, 0.8);
  sw.active = true; sw.t = 0; sw.T = lerp(0.36, 0.25, p); sw.y0 = body.yaw; sw.y1 = 0.95 - cast.beta; sw.yRel = -0.6 - cast.beta * 0.6; sw.rel = false;
  G.state = 'swing'; inp.down = false; setHint('');
  noise(0.4, 350, 2600, 0.22 + 0.2 * p);
}
function doRelease() {
  const j = cast.judge, q = j.q, beta = cast.beta, tau = TUNE.tau, el = TUNE.el + 0.08 * cast.p;
  const v0 = lerp(TUNE.v0a, TUNE.v0b, cast.p) * (0.84 + 0.16 * q), ke = TUNE.ke * lerp(0.5, 1, q), sy = 1 - 0.5 * j.late;
  const sb = Math.sin(beta - 0.09), cb = Math.cos(beta - 0.09), st = Math.sin(tau), ct = Math.cos(tau);
  const e1x = cb, e1z = sb, e2x = sb * ct, e2y = st, e2z = -cb * ct;
  net.n.set(-sb * st, ct, cb * st);
  const Vx = sb * v0 * Math.cos(el), Vy = v0 * Math.sin(el), Vz = -cb * v0 * Math.cos(el), a0 = rnd(Math.PI * 2);
  for (let p = 0; p < NP; p++) {
    const r = rho[p] * ke, a = ang[p] + a0, ux = Math.cos(a) * r, uy = Math.sin(a) * r * sy, i = p * 3;
    Q[i] = P[i] - (Vx + ux * e1x + uy * e2x) * H; Q[i + 1] = P[i + 1] - (Vy + uy * e2y) * H; Q[i + 2] = P[i + 2] - (Vz + ux * e1z + uy * e2z) * H;
  }
  pinK.fill(0); setRimMass(TUNE.rimW);
  const base = lerp(0.5, 1, sstep(0.35, 1, q)), ae = rnd(Math.PI * 2);
  for (let jx = 0; jx < NS; jx++) ringMul[jx] = ringGoal[jx] = base * (1 - 0.6 * j.early * Math.max(0, Math.cos(jx / NS * Math.PI * 2 - ae)));
  net.mode = 'fly'; net.attract = false; net.tFly = 0; net.spinAcc = TUNE.spin * Math.max(q, 0.5); net.splashT = 0; net.ringRate = 6;
  G.state = 'flight'; G.casts--; syncHud();
  showJudge(j.label, j.perfect); if (j.perfect) { tone(880, 0.14, 0.12); tone(1320, 0.22, 0.12, 0.09); }
  buzz(15);
}
function onRimSplash(x, z, p) {
  if (p % 4 === 0) ripple(x, z, 0.3);
  droplet(x, z, 1.2); if (p % 2) droplet(x, z, 0.6);
  if (T - net.splashT > 0.5) { net.splashT = T; noise(0.6, 2200, 320, 0.3, 'lowpass'); buzz(25); }
}
function pointInRim(x, z) {
  let inside = false;
  for (let j = 0, k = NS - 1; j < NS; k = j++) {
    const a = (RIM0 + j) * 3, b = (RIM0 + k) * 3, xa = P[a], za = P[a + 2], xb = P[b], zb = P[b + 2];
    if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) inside = !inside;
  }
  return inside;
}
function evalCatch() {
  let area = 0;
  for (let j = 0, k = NS - 1; j < NS; k = j++) { const a = (RIM0 + j) * 3, b = (RIM0 + k) * 3; area += P[b] * P[a + 2] - P[a] * P[b + 2]; }
  cast.open = clamp(Math.abs(area) / 2 / (Math.PI * NET_R * NET_R), 0, 1);
  cast.caught = [];
  for (const it of items) {
    if (!it.alive || it.caught || !pointInRim(it.x, it.z)) continue;
    let best = -1, bd = 1e9;
    for (let p = 1 + 2 * NS; p < RIM0; p++) { const dx = P[p * 3] - it.x, dz = P[p * 3 + 2] - it.z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = p; } }
    it.caught = true; it.anchor = best; cast.caught.push(it);
  }
  showSub(tr('開き {0}%', [Math.round(cast.open * 100)]));
}
const restPose = new Float32Array(NP * 3); let netFade = 1;
function netToHand() { // put the net back in the hand as the settled bundle (no simulation of the haul)
  for (let p = 0; p < NP; p++) { const i = p * 3; P[i] = Q[i] = gripR.x + restPose[i]; P[i + 1] = Q[i + 1] = gripR.y + restPose[i + 1]; P[i + 2] = Q[i + 2] = gripR.z + restPose[i + 2]; }
  setRimMass(1 / 6); ringMul.fill(1); ringGoal.fill(1); setHeldPins(1);
  bob.copy(gripR); bob.y -= LB; bobPrev.copy(bob); net.mode = 'held'; net.attract = true; rope.len = 1.3; ropeInit();
}
function retrieve() {
  G.state = 'retrieve'; net.mode = 'frozen'; cast.tR = 0; cast.reset = false;
  let pts = 0; const cnt = [0, 0, 0];
  for (const it of cast.caught) { pts += ITEM[it.type].pt; cnt[it.type]++; }
  G.score += pts; syncHud();
  if (pts > 0) {
    showJudge(`+${pts}`, pts >= 10); showSub(cnt.map((c, i) => c ? `${ITEM[i].name}×${c}` : '').filter(Boolean).join('  '), 1500);
    cast.caught.forEach((_, i) => tone(520 + i * 40, 0.1, 0.07, i * 0.045));
  } else showJudge(tr('からっぽ'), false);
}
function retrieveStep(h) {
  cast.tR += h;
  if (!cast.reset) {
    const k = Math.exp(-9 * h), c = net.cm;
    for (let p = 0; p < NP; p++) { const i = p * 3; P[i] = c.x + (P[i] - c.x) * k; P[i + 1] = c.y + (P[i + 1] - c.y) * k; P[i + 2] = c.z + (P[i + 2] - c.z) * k; }
    netFade = Math.max(0, 1 - cast.tR / 0.32);
    for (const it of cast.caught) it.fade = netFade;
    if (cast.tR >= 0.34) { for (const it of cast.caught) { it.alive = false; it.wait = rnd(1.5, 4); } cast.caught = []; netToHand(); cast.reset = true; }
  } else {
    netFade = Math.min(1, (cast.tR - 0.34) / 0.25);
    if (cast.tR > 0.68) { netFade = 1; if (G.casts > 0) G.state = 'idle'; else gameOver(); }
  }
}
function fixedStep(h) {
  T += h;
  // --- body yaw ---
  if (sw.active) {
    sw.t += h; const u = Math.min(1, sw.t / sw.T), e = u * u * (3 - 2 * u);
    body.yaw = lerp(sw.y0, sw.y1, e); body.yawV = 0;
    if (!sw.rel && (body.yaw >= sw.yRel || u >= 1)) { sw.rel = true; sw.uRel = u; }
    if (u >= 1) sw.active = false;
  } else {
    body.yawT = G.state === 'windup' ? -YAW_BACK * inp.w : (G.state === 'flight' || G.state === 'sink') ? -cast.beta * 0.6 : 0;
    body.yawV += (240 * (body.yawT - body.yaw) - 26 * body.yawV) * h; body.yaw += body.yawV * h;
  }
  if (G.state === 'windup' && !inp.down) { inp.holdT += h; if (inp.holdT > 6) unwind(); }
  // --- pose goals ---
  let gR = POSE.idleR, gL = POSE.idleL, lean = 0, crouch = 0, rate = 12;
  const wv = clamp(-body.yaw / YAW_BACK, 0, 1);
  if (sw.active) {
    rate = 38; const u = sw.t / sw.T;
    if (!sw.rel || G.state === 'swing') { const k = clamp((body.yaw - sw.y0) / (sw.yRel - sw.y0 || 1), 0, 1); gR = _c.lerpVectors(POSE.windR, POSE.throwR, k); gL = _d.lerpVectors(POSE.windL, POSE.throwL, k); }
    else { const k = clamp((u - sw.uRel) / (1 - sw.uRel || 1), 0, 1); gR = _c.lerpVectors(POSE.throwR, POSE.followR, k); gL = _d.lerpVectors(POSE.throwL, POSE.followL, k); }
    lean = lerp(-0.1, 0.3, u); crouch = lerp(0.06, 0.13, u);
  } else if (G.state === 'windup' || G.state === 'idle' || G.state === 'title') {
    gR = _c.lerpVectors(POSE.idleR, POSE.windR, wv); gL = _d.lerpVectors(POSE.idleL, POSE.windL, wv); lean = -0.1 * wv; crouch = 0.06 * wv;
  } else if (G.state === 'flight' || G.state === 'sink') {
    const k = sstep(0, 0.7, net.tFly - 0.25); gR = _c.lerpVectors(POSE.followR, POSE.watchR, k); gL = _d.lerpVectors(POSE.followL, POSE.watchL, k); lean = lerp(0.3, 0.1, k); crouch = 0.08; rate = 8;
  }
  body.hR.lerp(gR, 1 - Math.exp(-rate * h)); body.hL.lerp(gL, 1 - Math.exp(-rate * h));
  body.lean = damp(body.lean, lean, rate, h); body.crouch = damp(body.crouch, crouch, rate, h);
  computeJoints();
  gripRPrev.copy(gripR);
  gripR.copy(J.haR).applyMatrix4(boat.matrixWorld); gripR.y -= 0.05;
  gripL.copy(J.haL).applyMatrix4(boat.matrixWorld); gripL.y -= 0.05;
  handVel.subVectors(gripR, gripRPrev).multiplyScalar(1 / h);
  if (sw.rel && G.state === 'swing') doRelease();
  if (net.attract) { bobStep(h); swingPhase(); }
  if (net.mode !== 'frozen') { netStep(h); ropeStep(h); }
  dropsStep(h); itemsStep(h);
  // --- state timers ---
  if (G.state === 'flight') {
    net.tFly += h;
    if (net.wetRim >= NS * 0.6 || net.tFly > 5) {
      G.state = 'sink'; net.mode = 'sink'; cast.tS = 0; cast.evald = false; ripple(net.cm.x, net.cm.z, 0.9);
      for (const s of schools) { const dx = s.x - net.cm.x, dz = s.z - net.cm.z, d = Math.hypot(dx, dz); if (d < 5) { s.scare = 1; if (d > 1.2) s.h = Math.atan2(dx, dz); } }
    }
  } else if (G.state === 'sink') {
    cast.tS += h; net.tFly += h;
    if (!cast.evald && cast.tS > 0.4) { cast.evald = true; evalCatch(); }
    if (cast.tS > 0.95) retrieve();
  } else if (G.state === 'retrieve') retrieveStep(h);
}
function gameOver() {
  G.state = 'over'; setHint('');
  if (G.score > G.best) { G.best = G.score; try { localStorage.setItem('toami.best', G.best); } catch (e) { /* storage unavailable */ } }
  $('#final').textContent = G.score; $('#bestLine').textContent = tr('自己最高 {0}点', [G.best]);
  $('#rank').textContent = G.score >= 70 ? tr('大漁旗が上がる') : G.score >= 40 ? tr('上々の漁') : G.score >= 15 ? tr('まずまず') : tr('ぼうず寸前');
  $('#overPanel').hidden = false;
  MG.finish(G.score);
}
function newGame(keep) {
  if (!keep && !MG.begin()) return;
  if (!keep) { G.score = 0; G.casts = CASTS; }
  G.state = 'idle'; syncHud(); $('#titlePanel').hidden = true; $('#overPanel').hidden = true;
}

// ---------- input: clockwise arc = turn back, then (after watching the recoil) swipe up = throw ----------
const touch = $('#touch'), trail = $('#trail');
const refPx = () => clamp(Math.min(innerWidth, innerHeight) * 0.34, 110, 230);
function vel(ms) {
  const hs = inp.hist, n = hs.length; if (n < 2) return [0, 0];
  const last = hs[n - 1]; let k = n - 1; while (k > 0 && last.t - hs[k - 1].t <= ms) k--;
  const f = hs[k], dt = (last.t - f.t) / 1000; if (dt < 0.008) return [0, 0];
  return [(last.x - f.x) / dt, (last.y - f.y) / dt];
}
const unwind = () => { G.state = 'idle'; inp.w = 0; inp.cw = 0; };
touch.addEventListener('pointerdown', e => {
  if (inp.down || (G.state !== 'idle' && G.state !== 'windup')) return;
  if (G.state === 'idle') { inp.w = 0; inp.cw = 0; G.state = 'windup'; }
  inp.down = true; inp.id = e.pointerId; inp.ax = e.clientX; inp.ay = e.clientY; inp.dir = null; inp.judge = null;
  inp.armed = inp.w >= WOUND; inp.lastT = e.timeStamp; inp.hist = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }];
  inp.pts = [e.clientX.toFixed(0) + ',' + e.clientY.toFixed(0)]; trail.setAttribute('points', inp.pts[0]); trail.style.opacity = 0.55;
  try { touch.setPointerCapture(e.pointerId); } catch (err) { /* capture unavailable */ }
});
touch.addEventListener('pointermove', e => {
  if (!inp.down || e.pointerId !== inp.id || G.state !== 'windup') return;
  const gap = e.timeStamp - inp.lastT; inp.lastT = e.timeStamp;
  inp.hist.push({ x: e.clientX, y: e.clientY, t: e.timeStamp }); while (inp.hist.length > 2 && e.timeStamp - inp.hist[0].t > 180) inp.hist.shift();
  inp.pts.push(e.clientX.toFixed(0) + ',' + e.clientY.toFixed(0)); if (inp.pts.length > 70) inp.pts.shift(); trail.setAttribute('points', inp.pts.join(' '));
  const ref = refPx(), [vx, vy] = vel(70), upish = -vy > Math.abs(vx) * 0.7;
  // a pause (or a new stroke on an already wound body) arms the throw
  if (!inp.armed && inp.w >= WOUND && (gap > 90 || (inp.hist.length > 3 && Math.hypot(vx, vy) / ref < 0.5))) inp.armed = true;
  if (!inp.judge) { // accumulate clockwise heading change of the stroke: finger arc angle = body twist
    const dx = e.clientX - inp.ax, dy = e.clientY - inp.ay;
    if (Math.hypot(dx, dy) >= Math.max(6, ref * 0.06)) {
      const hd = Math.atan2(dy, dx);
      if (inp.dir !== null) { let d = hd - inp.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 1.5 && !(inp.armed && upish)) inp.cw = clamp(inp.cw + d, 0, 2.6); }
      inp.dir = hd; inp.ax = e.clientX; inp.ay = e.clientY;
    }
    inp.w = clamp(inp.cw / 2.0, 0, 1);
  }
  if (inp.armed && !inp.judge && upish && -vy / ref > 1.6) inp.judge = evalTiming();
  else if (inp.judge && vy / ref > 1.2) inp.judge = null;
});
function endPointer(e, cancel) {
  if (!inp.down || e.pointerId !== inp.id) return;
  inp.down = false; trail.style.opacity = 0; if (G.state !== 'windup') return;
  if (e.timeStamp - inp.hist[inp.hist.length - 1].t > 90) inp.hist = [];
  const ref = refPx(), [vx, vy] = vel(100), up = -vy / ref, sp = Math.hypot(vx, vy) / ref;
  if (!cancel && inp.armed && up > 0.7 && -vy > Math.abs(vx) * 0.7)
    launch(clamp((sp - 2.5) / 13, 0, 1), clamp(Math.atan2(vx, -vy), -0.75, 0.75) * 0.85, inp.judge || evalTiming());
  else if (inp.w < 0.2) unwind();
  else inp.holdT = 0; // stay turned back, net swinging: the next upward swipe throws
}
touch.addEventListener('pointerup', e => endPointer(e, false));
touch.addEventListener('pointercancel', e => endPointer(e, true));
$('#startBtn').addEventListener('click', () => { audioInit(); newGame(false); });
$('#againBtn').addEventListener('click', () => { audioInit(); newGame(false); });
$('#snd').addEventListener('click', () => { audioInit(); muted = !muted; $('#snd').textContent = muted ? tr('無') : tr('音'); });

// ---------- camera / frame ----------
const camPos = new V3(0, 5.0, 6.6), camTgt = new V3(0, 0.9, -4.2), _cp = new V3(), _ct = new V3();
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 62 : 46; camera.updateProjectionMatrix();
  ptU.uPx.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
}
addEventListener('resize', resize); resize();
function render(dt) {
  boat.position.y = Math.sin(T * 0.9) * 0.018; boat.rotation.z = Math.sin(T * 0.7) * 0.012; boat.rotation.x = Math.sin(T * 0.53) * 0.007;
  boat.updateMatrixWorld(true);
  applyBody(); updateNetRender(); updateItemRender();
  const far = G.state === 'flight' || G.state === 'sink';
  if (far) { const c = net.cm; _cp.set(c.x * 0.35, 7.4, 5.4 + c.z * 0.1); _ct.set(c.x * 0.75, 0, c.z * 0.7); }
  else { _cp.set(0, 5.0, 6.6); _ct.set(0, 0.9, -4.2); }
  const l = 1 - Math.exp(-(far ? 3.2 : 2.2) * dt); camPos.lerp(_cp, l); camTgt.lerp(_ct, l);
  camera.position.copy(camPos); camera.lookAt(camTgt); sky.position.copy(camPos);
  waterU.uTime.value = T; waterU.uCam.value.copy(camPos);
  // guide: trace-the-arc arrow while turning, then a ring closing onto the up arrow at the swing's back apex
  const wind = G.state === 'windup', wound = wind && inp.w >= WOUND, swinging = swing.amp > 0.12;
  const sweet = wound && swinging && Math.abs(swing.psi) < 0.6 && swing.amp > 0.2;
  rimGlow = damp(rimGlow, sweet ? 1 : 0, 18, dt);
  const arcOn = G.state === 'idle' || (wind && !wound);
  ui.gArc.style.opacity = arcOn ? 1 : 0; ui.gUp.style.opacity = wound ? 1 : 0;
  if (arcOn) {
    const tracing = wind && inp.down, a = (-120 + 220 * ((T * 0.55) % 1)) * Math.PI / 180;
    ui.gDot.setAttribute('cx', (62 * Math.cos(a)).toFixed(1)); ui.gDot.setAttribute('cy', (62 * Math.sin(a)).toFixed(1));
    ui.gDot.style.opacity = tracing ? 0 : 1; ui.gProg.style.strokeDasharray = `${(wind ? Math.min(1, inp.w / WOUND) : 0).toFixed(3)} 1`;
  }
  if (wound) {
    const u = (swing.psi < 0 ? -swing.psi : Math.PI * 2 - swing.psi) / (Math.PI * 2); // 0 at the apex, counts down to it
    ui.gRing.setAttribute('r', (sweet || !swinging ? 34 : 34 + 78 * clamp((u - 0.095) / 0.81, 0, 1)).toFixed(1));
    if (sweet !== gNowOn) { gNowOn = sweet; ui.gUp.setAttribute('class', sweet ? 'now' : ''); ui.gNow.textContent = sweet ? tr('今!') : tr('待つ'); }
  }
  setHint('');
  renderer.render(scene, camera);
}
let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt;
  if (window.__toami.paused) acc = 0; while (acc >= H) { fixedStep(H); acc -= H; }
  render(dt); requestAnimationFrame(frame);
}
function start(data) {
  boat.updateMatrixWorld(true); computeJoints();
  gripR.copy(J.haR); gripR.y -= 0.05; gripL.copy(J.haL); gripL.y -= 0.05; gripRPrev.copy(gripR);
  netInit(); ropeInit();
  for (let i = 0; i < 180; i++) fixedStep(H);
  for (let i = 0; i < NP * 3; i += 3) { restPose[i] = P[i] - gripR.x; restPose[i + 1] = P[i + 1] - gripR.y; restPose[i + 2] = P[i + 2] - gripR.z; }
  if (data && data.started) { G.score = data.score | 0; G.casts = data.casts > 0 ? data.casts | 0 : CASTS; newGame(true); }
  syncHud(); requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(() => ({ score: G.score, casts: G.casts, started: G.state !== 'title' && G.state !== 'over' }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});

// test hook: drive a cast without a pointer (psi = timing phase in rad, 0 = just)
window.__toami = {
  G, net, cast, swing, TUNE, P, RIM0, NS, inp, body,
  cast_(p = 0.6, beta = 0, psi = 0, amp = 0.8) { inp.down = false; if (G.state === 'title' || G.state === 'over') newGame(false); G.state = 'windup'; body.yaw = -YAW_BACK; launch(p, beta, evalTiming(psi, amp)); },
  run(sec) { for (let i = 0; i < sec / H; i++) fixedStep(H); return { state: G.state, cm: net.cm.toArray().map(v => +v.toFixed(2)), open: +cast.open.toFixed(2), caught: cast.caught.length, score: G.score }; },
  step: fixedStep, evalTiming,
};
