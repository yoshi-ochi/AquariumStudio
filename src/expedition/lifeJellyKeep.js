import * as THREE from 'three';
import { clampPoly } from '../tanks/polyInside.js';
import { clamp } from './lifeKit.js';
import { hillY } from './swimZones.js';

/**
 * 傾いて泳ぐクラゲ（lifeJelly.js）の体の収め方。魚用の zoneKeep（頭から尾までの水平な長方形）の代わりに、
 * 触手の先・触手の中ほど・傘の3点をガラスの内・水面の下・底の上・アーチの外に収める。傘を最後に見るので、狭いときは傘が優先される。
 * それでも触手の先が外へ出るときは、触手を縮める（m.reel：縮めた割合。実物のクラゲも触手を縮める）
 */
const P = new THREE.Vector3();
const MID = new THREE.Vector3();
const TIP = new THREE.Vector3();
const SURF = 0.005;
const REEL = 0.72; // 触手を縮める割合の上限
const NUDGE = 0.8; // 触手が壁に当たって体が押される速さの上限（体長/秒）

/** 点 P（水槽ローカル）を、壁から r だけ離れた所へ動かす */
function inside(F, box, r) {
  const fit = (p, c, g) => (g > r ? c + clamp(p - c, r - g, g - r) : c);
  if (F.poly) clampPoly(F.poly, P, F.g + r);
  else if (F.gr !== undefined) {
    const d = Math.hypot(P.x, P.z);
    const max = Math.max(0, F.gr - r);
    if (d > max) (P.x *= max / d), (P.z *= max / d);
  } else if (F.gx !== undefined) (P.x = fit(P.x, F.cx, F.gx)), (P.z = fit(P.z, F.cz ?? 0, F.gz));
  if (F.disc) {
    const dy = P.y - F.disc.cy;
    const d = Math.hypot(P.x, dy);
    const max = Math.max(0, F.disc.r - r);
    if (d > max) (P.x *= max / d), (P.y = F.disc.cy + (dy * max) / d);
  }
  const low = (F.hill ? Math.max(box.y0, hillY(F.hill, P.x, P.z)) : box.y0) + r * 0.6;
  const top = (box.surf ?? box.y1) - SURF - r * 0.6;
  P.y = top > low ? clamp(P.y, low, top) : (top + low) / 2;
}

/** 描く位置 m.rx・ry・rz を直し、行動の位置と速さにも返す（壁へ押し続けない）。off は触手の先と体の軸のあいだの角度 */
export function keepJelly(m, box, dt, off) {
  const F = m.fit;
  if (!F) return;
  if (!m.kept) { // 現れたコマで、触手まで収まった形から始める
    m.kept = true;
    for (let i = 0; i < 12; i++) keepJelly(m, box, 0.25, off);
  }
  const R = m.L * 0.5;
  const full = (m.form?.tail ?? 0.7) * m.L;
  const tail = full * (1 - (m.reel ??= 0));
  const reach = off > 1e-3 ? Math.sin(off) / off : 1; // 弓なりに曲がったぶん、先までの直線の距離は縮む
  TIP.copy(m.trail).multiplyScalar(tail * reach);
  MID.set(0, -0.5 * tail, 0).applyQuaternion(m.q).lerp(P.copy(TIP).multiplyScalar(0.5), 0.5);
  const { rx, ry, rz } = m;
  const cap = NUDGE * m.L * dt;
  for (const [o, r] of [[TIP, R * 0.35], [MID, R * 0.6], [null, R * 0.95]]) {
    P.set(m.rx, m.ry, m.rz);
    if (o) P.add(o);
    const { x, y, z } = P;
    inside(F, box, r);
    const [dx, dy, dz] = [P.x - x, P.y - y, P.z - z];
    const k = o ? Math.min(1, cap / Math.max(1e-9, Math.hypot(dx, dy, dz))) : 1;
    m.rx += dx * k;
    m.ry += dy * k;
    m.rz += dz * k;
  }
  // 触手の先がまだ外なら縮め、余裕があればゆっくり伸ばす
  P.set(m.rx, m.ry, m.rz).add(TIP);
  const { x, y, z } = P;
  inside(F, box, R * 0.2);
  const over = Math.hypot(P.x - x, P.y - y, P.z - z) / full;
  m.reel = clamp(m.reel + (over > 1e-4 ? Math.min(0.9, 7 * over) : -0.07) * dt, 0, REEL);
  const back = (k, d) => {
    if (Math.abs(d) < 1e-7) return;
    m[k] += d;
    if (m.vel[k] * d < 0) m.vel[k] *= Math.exp(-4 * dt);
  };
  back('x', m.rx - rx);
  back('y', m.ry - ry);
  back('z', m.rz - rz);
}
