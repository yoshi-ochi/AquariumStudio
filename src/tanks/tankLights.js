import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lightTypeOf } from './tankLightData.js';

/**
 * 水槽ライトの3Dモデルと光（種類は tankLightData.js）。水槽の body のローカル座標で作る。
 * 光源はどの種類も下向きの SpotLight 1灯。器具の部品は種類ごとに1〜3個のメッシュへまとめて、描画の呼び出しを増やさない。
 */

const housingMat = () => new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.4, metalness: 0.5 });
const glowMat = (color) => new THREE.MeshBasicMaterial({ color });
const DOWN = Math.PI / 2; // 平面を下向きにする回転（x 軸まわり）

/** 部品の形を位置・回転（Y→X の順）ごと変形して返す */
function part(geo, x, y, z, rx = 0, ry = 0) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
  return geo.applyMatrix4(m);
}

function merged(parts, mat) {
  const geo = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return new THREE.Mesh(geo, mat);
}

/** 下向きのスポット（どの種類も1灯）。gain：光量への倍率、reach：光の届く距離 */
function spot(g, look, { y, angle, penumbra, gain, reach }) {
  const s = new THREE.SpotLight(look.color, look.intensity * gain, reach, angle, penumbra, 0);
  s.position.set(0, y, 0);
  s.target.position.set(0, 0, 0);
  g.add(s, s.target);
}

/** 水槽の上端の輪郭（[x, z] の列）：円形は多角形で近似、自由形は描いた形、それ以外は四角 */
function outline(def) {
  const { w, d } = def.size;
  if (def.shape === 'poly' && def.poly?.length >= 3) return def.poly;
  if (def.shape === 'cylinder') return Array.from({ length: 28 }, (_, i) => [Math.cos((i / 28) * Math.PI * 2) * (w / 2), Math.sin((i / 28) * Math.PI * 2) * (w / 2)]);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
}

/** 円窓は上が丸いので、照明は頂の近くに載る幅にする */
const lampDef = (def) => (def.shape === 'disc' ? { ...def, size: { ...def.size, w: def.size.w * 0.36 } } : def);

/** 端から端まで1本の蛍光灯（以前からのライト。足2本で縁に載せる） */
function tube(g, def, look) {
  const { w, h, d } = def.size;
  const lw = Math.min(w * 0.9, 1.6);
  const ld = Math.min(d * 0.35, 0.14);
  const y = h + 0.07;
  const mat = housingMat();
  const housing = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.025, ld), mat);
  housing.position.y = y;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(lw * 0.95, ld * 0.8), glowMat(look.color));
  panel.rotation.x = DOWN;
  panel.position.y = y - 0.0135;
  g.add(housing, panel);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.07, 0.01), mat);
    leg.position.set(sx * lw * 0.45, h + 0.035, 0);
    g.add(leg);
  }
  spot(g, look, { y: y - 0.02, angle: Math.min(1.3, Math.atan(Math.max(w, d) / 2 / 0.3) * 1.1), penumbra: 0.5, gain: 2, reach: h + 1 });
}

/** 縁の上を囲む枠の照明：輪郭に沿った枠の下面と内側の面が光り、広く柔らかく照らし下ろす */
function rim(g, def, look) {
  const { w, h, d } = def.size;
  const y = h + 0.022;
  const bars = [];
  const strips = [];
  const pts = outline(def);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    bars.push(part(new THREE.BoxGeometry(len + 0.034, 0.026, 0.036), mx, y, mz, 0, ry));
    strips.push(part(new THREE.PlaneGeometry(len, 0.024), mx, y - 0.0135, mz, DOWN, ry));
    // 内側の面も光らせる（上から見ても照明の輪だと分かる）
    let [nx, nz] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
    if (nx * (cx - mx) + nz * (cz - mz) < 0) [nx, nz] = [-nx, -nz];
    strips.push(part(new THREE.PlaneGeometry(len, 0.018), mx + nx * 0.0185, y, mz + nz * 0.0185, 0, Math.atan2(nx, nz)));
  });
  g.add(merged(bars, housingMat()), merged(strips, glowMat(look.color)));
  spot(g, look, { y: y - 0.02, angle: Math.min(1.45, Math.atan(Math.max(w, d) / 2 / 0.18)), penumbra: 0.95, gain: 2.2, reach: h + 1 });
}

/** 天井から吊るした平たい育成ライト：放熱板の付いた薄い箱をワイヤー4本で吊る。高い所から広く照らす */
function pendant(g, def, look) {
  const { w, h, d } = def.size;
  const lw = Math.min(w * 0.8, 1.4);
  const ld = Math.min(d * 0.6, 0.45);
  const y = h + 0.32;
  const hang = 0.85; // 吊りワイヤーの長さ（上端に天井のレール）
  const parts = [part(new THREE.BoxGeometry(lw, 0.022, ld), 0, y, 0)];
  for (let i = 0; i < 5; i++) parts.push(part(new THREE.BoxGeometry(lw * 0.96, 0.024, 0.006), 0, y + 0.023, ((i + 0.5) / 5 - 0.5) * ld * 0.9));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(part(new THREE.BoxGeometry(0.004, hang, 0.004), sx * lw * 0.42, y + 0.011 + hang / 2, sz * ld * 0.38));
  for (const sz of [-1, 1]) parts.push(part(new THREE.BoxGeometry(lw * 0.95, 0.014, 0.014), 0, y + 0.011 + hang, sz * ld * 0.38));
  // 下面：光るパネルを仕切りで6つの区画に分けて LED の基板らしく見せる
  for (let i = 1; i < 3; i++) parts.push(part(new THREE.BoxGeometry(lw * 0.94, 0.003, 0.008), 0, y - 0.0125, (i / 3 - 0.5) * ld * 0.86));
  for (const sx of [-1, 1]) parts.push(part(new THREE.BoxGeometry(0.008, 0.003, ld * 0.86), (sx * lw) / 6, y - 0.0125, 0));
  const panel = part(new THREE.PlaneGeometry(lw * 0.94, ld * 0.86), 0, y - 0.0115, 0, DOWN);
  // パネルから水面へ広がる淡い光（四角い錐台。上から見てもライトの光が分かる）
  const len = y - 0.012 - h;
  const cone = fade(new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2 * 1.25, len, 4, 1, true), look.color, len);
  cone.rotateY(Math.PI / 4).scale(lw * 0.94, 1, ld * 0.86);
  g.add(merged(parts, housingMat()), merged([panel], glowMat(look.color)), glow([part(cone, 0, h + len / 2, 0)], Math.min(0.3, 0.05 + 0.04 * look.intensity)));
  spot(g, look, { y: y - 0.02, angle: Math.min(1.3, Math.atan(Math.max(w, d) / 2 / 0.45) * 1.1), penumbra: 0.75, gain: 2.4, reach: h + 1.4 });
}

/** 上（器具の側）が明るく下へ消える色を頂点に付ける。len は形の高さ（中心が原点） */
function fade(geo, color, len) {
  const pos = geo.attributes.position;
  const c = new THREE.Color(color);
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = ((pos.getY(i) + len / 2) / len) ** 1.6; // 1：器具の側、0：下端
    cols.set([c.r * t, c.g * t, c.b * t], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}

/** 光の見える空間（加算で重ね、深度は書かない）。水（renderOrder 1）の後・ガラス（2）の前に描く */
function glow(parts, opacity) {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const mesh = merged(parts, mat);
  mesh.renderOrder = 1.5;
  return mesh;
}

/** スポットの光の筋：器具から底へ細く広がる円すい */
function beams(xs, top, color, intensity) {
  const len = top - 0.04;
  const parts = xs.map((x) => part(fade(new THREE.ConeGeometry(len * 0.2, len, 14, 1, true), color, len), x, top - len / 2, 0));
  return glow(parts, Math.min(0.5, 0.12 + 0.07 * intensity));
}

/** レールに並べたスポットライト：小さな筒を数灯、光の筋が水中へ差し込む。光は中央に絞って強く当てる */
function spots(g, def, look) {
  const { w, h, d } = def.size;
  const rl = w * 0.98;
  const n = w > 1.4 ? 4 : w > 0.6 ? 3 : 2;
  const y = h + 0.16;
  const xs = Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * rl * 0.9);
  const parts = [part(new THREE.BoxGeometry(rl, 0.02, 0.026), 0, y, 0)];
  for (const sx of [-1, 1]) parts.push(part(new THREE.BoxGeometry(0.012, 0.16, 0.012), (sx * rl) / 2 - sx * 0.006, h + 0.08, 0));
  const lenses = [];
  for (const x of xs) {
    parts.push(part(new THREE.BoxGeometry(0.008, 0.03, 0.008), x, y - 0.025, 0));
    parts.push(part(new THREE.CylinderGeometry(0.034, 0.044, 0.09, 14), x, y - 0.085, 0));
    lenses.push(part(new THREE.CircleGeometry(0.037, 14), x, y - 0.131, 0, DOWN));
  }
  g.add(merged(parts, housingMat()), merged(lenses, glowMat(look.color)), beams(xs, y - 0.132, look.color, look.intensity));
  spot(g, look, { y: y - 0.13, angle: Math.min(0.85, Math.max(0.45, Math.atan(rl / 2 / (h + 0.2)))), penumbra: 0.3, gain: 2.8, reach: h + 1 });
}

const BUILD = { tube, rim, pendant, spots };

/** 種類に合わせたライト（器具と光）のグループを返す。look は正規化済みの look.light */
export function buildTankLight(def, light) {
  const g = new THREE.Group();
  g.name = 'look-light';
  BUILD[lightTypeOf(light.type)](g, lampDef(def), light);
  return g;
}
