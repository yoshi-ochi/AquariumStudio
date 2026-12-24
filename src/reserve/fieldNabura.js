import * as THREE from 'three';
import { schoolSummary } from '../expedition/school/schoolLife.js';
import { MAX_SPOTS } from './fieldSurface.js';

/**
 * ナブラ（保護区のフィールド）：小魚の群れが下から追い上げられて水面で騒ぐ所。海鳥（fieldBirds.js）はここへ集まる。
 *   追い上げ：群れがたまたま浅い所にいるとき、ときどき見えない大きな魚（カツオ・マグロの役）が下から突き上げる。群れはそれから逃げるだけで、無理に水面へは上げない（schoolShoal.js の逃げ方そのまま）。
 *            群れを襲える捕食者（マグロ・カジキなど。lifeBout.js）がフィールドにいれば、見えない魚は出さず、本物の狩りに任せる
 *            泳いでいる人も捕食者なので、下から群れに突っ込めば同じようにナブラになる
 *   ナブラ：群れの上側（上から 1 割の魚）が水面から 2m 以内にあって、群れが驚いている間。水面に小さなしぶきが立ち続ける
 *   しぶき：splash(x, z, 強さ)。海鳥が飛び込んだ所にも立てる。点の粒（描画命令1回）
 *   泡：ナブラの間はその上に、強いしぶき（飛び込み）の跡には数秒、水面に泡を出す（fieldSurface.js の uSpot）
 *   崖の波しぶき：波が崖に当たる所（stage.spray）で、波の山が来るたびにしぶきを上げる（強さは岸の波 × 風）
 */
// 追い上げ：every は次までの秒数（外洋は offshore）。群れの上側が水面から shallow m 以内のときだけ起き、ナブラになってから hold 秒、長くても max 秒でやめる
const DRIVE = { every: [30, 80], offshore: [18, 45], hold: 12, max: 20, speed: 2.6, below: 4, shallow: 4 };
const MAX_DROPS = 600;

export class Nabura {
  constructor(stage, f, tank, seed = 1) {
    Object.assign(this, { stage, f, tank });
    this.rand = ((s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646)(seed * 97 + 13);
    this.boils = []; // いま騒いでいる所 [{ x, z, r, power, on }]。群れごとに同じ物を使い続ける（海鳥が目当てにする）
    this.boilOf = [];
    this.marks = []; // 飛び込みの泡の跡 [{ x, z, r, s, life }]
    this.sprayAt = 0;
    this.drive = null;
    this.nextDrive = this._wait();
    this.drops = this._buildDrops();
    stage.scene.add(this.drops);
    // 跳んだ生き物が落ちた所に泡を残す（tankLife.js の surfaceSplash から）
    tank.userData.onSplash = (x, z, L) => L >= 2 && this.marks.length < 20 && this.marks.push({ x, z, r: L * 0.3, s: 1, life: 3 + L * 0.4, max: 3 + L * 0.4 });
  }

  _wait() {
    const [a, b] = this.f.depth > 30 ? DRIVE.offshore : DRIVE.every;
    return a + (b - a) * this.rand();
  }

  /**
   * 毎コマ。player は泳いでいる人（捕食者）の [x, y, z, vx, vy, vz]（水の上なら null）。
   * hunters は狩りをする魚の一覧（lifeBout.js の threatsOf）。
   * 群れに伝える捕食者を返す：人が近くにいれば人、いなければ追い上げ中の大きな魚
   */
  update(dt, time, player, hunters = []) {
    const schools = schoolSummary(this.tank);
    const top = (x, z) => this.stage.waterAt(x, z, time);
    // 追い上げ：群れの中心の下から、斜め上へ
    this.nextDrive -= dt;
    if (!this.drive && this.nextDrive <= 0 && schools.length) {
      const s = schools[Math.floor(this.rand() * schools.length)];
      const a = this.rand() * Math.PI * 2;
      // 無理に水面へは上げない。たまたま浅い所にいる群れだけ
      if (top(s.x, s.z) - s.top < DRIVE.shallow && !hunters.some((h) => h[6] >= s.L * 2.5)) this.drive = { s, t: 0, x: s.x - Math.cos(a) * 2, y: s.y - DRIVE.below, z: s.z - Math.sin(a) * 2, a };
      this.nextDrive = this._wait();
    }
    let threat = null;
    if (this.drive) {
      const d = this.drive;
      d.t += dt;
      const s = schools.find((u) => Math.abs(u.x - d.s.x) + Math.abs(u.z - d.s.z) < 20) ?? d.s;
      // 群れの真下を保ちながら上がる（群れより先に水面へ出ない）
      d.x += (s.x - d.x) * Math.min(1, dt * 1.5) + Math.cos(d.a) * 0.4 * dt;
      d.z += (s.z - d.z) * Math.min(1, dt * 1.5) + Math.sin(d.a) * 0.4 * dt;
      d.y = Math.min(d.y + DRIVE.speed * 0.4 * dt, s.y - 0.6, top(d.x, d.z) - 1.2);
      threat = [d.x, d.y, d.z, Math.cos(d.a) * 0.6, DRIVE.speed, Math.sin(d.a) * 0.6];
      if (this.boils.length) d.boil = (d.boil ?? 0) + dt;
      if ((d.boil ?? 0) > DRIVE.hold || d.t > DRIVE.max) this.drive = null;
    }
    // 近くで止まって見ているだけの人は、追い上げのじゃまをしない
    if (player && (!threat || Math.hypot(player[3], player[4], player[5]) > 0.6)) {
      const near = schools.some((s) => Math.hypot(s.x - player[0], s.y - player[1], s.z - player[2]) < s.r * 2 + 12);
      if (near || !threat) threat = player;
    }
    // ナブラ：群れの上側が水面から 2m 以内で、驚いている
    // 一瞬途切れても 2 秒は続いているものとする（群れが少し沈んでもすぐ消さない）
    this.boils = [];
    schools.forEach((s, i) => {
      const gap = top(s.x, s.z) - s.top;
      const power = Math.min(1, Math.max(0, (2 - gap) / 1.4)) * Math.min(1, s.alarm * 2.5);
      const b = (this.boilOf[i] ??= { x: 0, z: 0, r: 1, power: 0, on: false, quiet: 9 });
      Object.assign(b, { x: s.x, z: s.z, r: Math.max(1, s.r) });
      b.quiet = power > 0.15 ? 0 : b.quiet + dt;
      b.power = power > 0.15 ? power : b.power * (1 - dt);
      b.on = b.quiet < 2;
      if (b.on) this.boils.push(b);
    });
    for (const b of this.boilOf.splice(schools.length)) b.on = false;
    for (const b of this.boils) {
      const n = b.power * dt * 60;
      for (let k = 0; k < n; k++) {
        const a = this.rand() * Math.PI * 2;
        const r = Math.sqrt(this.rand()) * b.r;
        this.splash(b.x + Math.cos(a) * r, b.z + Math.sin(a) * r, 0.25 + 0.4 * this.rand() * b.power, 1, time);
      }
    }
    this._cliffSpray(time);
    this._spots(dt);
    this._stepDrops(dt, time);
    return threat;
  }

  /** 崖の波しぶき：0.1 秒ごとに崖の所を数か所見て、波の山が来ている所から上げる */
  _cliffSpray(time) {
    const pts = this.stage.spray;
    const surf = this.stage.surface.material.uniforms.uSurf.value;
    if (!pts.length || surf <= 0 || time - this.sprayAt < 0.1) return;
    this.sprayAt = time;
    const hs = this.f.sea.hs * this.stage.wind.amp;
    for (let k = 0; k < 4; k++) {
      const [x, z] = pts[Math.floor(this.rand() * pts.length)];
      const up = (this.stage.waterAt(x, z, time) - this.f.depth) / Math.max(0.05, hs);
      if (up > 0.25) this.splash(x, z, surf * (1.2 + up), 3, time, false);
    }
  }

  /** 水面の泡の点：ナブラ（いま）と飛び込みの跡（数秒で消える）を、強い順に uSpot へ */
  _spots(dt) {
    for (const m of this.marks) m.life -= dt;
    this.marks = this.marks.filter((m) => m.life > 0);
    const list = [
      ...this.boils.map((b) => [b.x, b.z, b.r * 1.3 + 0.5, Math.min(1, b.power * 0.9)]),
      ...this.marks.map((m) => [m.x, m.z, m.r * (1.6 - m.life / m.max * 0.6), m.s * Math.min(1, m.life / 1.5)]),
    ].sort((a, b) => b[3] - a[3]);
    const u = this.stage.surface.material.uniforms.uSpot.value;
    for (let i = 0; i < MAX_SPOTS; i++) u[i].set(...(list[i] ?? [0, 0, 0, 0]));
  }

  /** (x, z) の水面にしぶき。power は高さ（m/s の上向きの速さの目安）、n は粒の数。mark：泡の跡を残す（強いしぶきのとき） */
  splash(x, z, power, n, time, mark = true) {
    if (mark && n >= 4 && this.marks.length < 20) this.marks.push({ x, z, r: 0.4 + power * 0.3, s: Math.min(1, 0.45 + power * 0.25), life: 5, max: 5 });
    const y = this.stage.waterAt(x, z, time);
    const a = this.drops.geometry.attributes;
    for (let k = 0; k < n; k++) {
      const i = this.head;
      this.head = (this.head + 1) % MAX_DROPS;
      const th = this.rand() * Math.PI * 2;
      const sp = power * (0.3 + 0.7 * this.rand());
      this.vel[i * 3] = Math.cos(th) * sp * 0.35;
      this.vel[i * 3 + 1] = sp * (1.5 + this.rand());
      this.vel[i * 3 + 2] = Math.sin(th) * sp * 0.35;
      a.position.setXYZ(i, x, y + 0.02, z);
      this.life[i] = 0.4 + power * 0.5;
      a.aLife.setX(i, 1);
    }
  }

  _buildDrops() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_DROPS * 3), 3));
    geo.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(MAX_DROPS), 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400);
    this.vel = new Float32Array(MAX_DROPS * 3);
    this.life = new Float32Array(MAX_DROPS);
    this.head = 0;
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...this.stage.uni, uPx: { value: 1 } },
      vertexShader: `attribute float aLife; uniform float uPx; varying float vL; varying float vD;
        void main() { vL = aLife; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_PointSize = aLife > 0.0 ? uPx * 11.0 / max(vD, 0.5) : 0.0; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uFog; uniform float uNear; uniform float uFar; varying float vL; varying float vD;
        void main() { vec2 q = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.2, length(q)) * clamp(vL * 2.0, 0.0, 1.0) * 0.85;
          vec3 c = mix(vec3(0.96, 0.98, 1.0), uFog, smoothstep(uNear, uFar, vD)); gl_FragColor = vec4(c, a); }`,
      transparent: true,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 8;
    pts.userData.setPixel = (px) => (mat.uniforms.uPx.value = px * 1.4);
    return pts;
  }

  _stepDrops(dt, time) {
    const a = this.drops.geometry.attributes;
    const p = a.position.array;
    let any = false;
    for (let i = 0; i < MAX_DROPS; i++) {
      if (this.life[i] <= 0) continue;
      any = true;
      this.life[i] -= dt;
      this.vel[i * 3 + 1] -= 9.8 * dt;
      p[i * 3] += this.vel[i * 3] * dt;
      p[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      p[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      if (this.life[i] <= 0 || p[i * 3 + 1] < this.stage.waterAt(p[i * 3], p[i * 3 + 2], time) - 0.05) this.life[i] = 0;
      a.aLife.array[i] = Math.max(0, this.life[i]);
    }
    if (any || this.dirty) {
      a.position.needsUpdate = true;
      a.aLife.needsUpdate = true;
    }
    this.dirty = any;
  }

  dispose() {
    this.drops.removeFromParent();
    this.drops.geometry.dispose();
    this.drops.material.dispose();
  }
}
