import * as THREE from 'three';

/**
 * 繁殖水槽（nurseryTanks.js）と3Dの育成カプセル（capsuleScene.js）で、子どもや親を置いて動かす。
 * 居方（nurseryPose.js）：swim 泳ぐ／drift 漂う／floor 底にいる／top 水面に浮く／dry 水を抜いて敷材の上にいる
 */
const TURN = Math.PI * 2;
const box = new THREE.Box3();
const size = new THREE.Vector3();

/** o のいちばん長い辺を show(もとの長さ) の大きさにそろえる。{ s 倍率, half 向きを変えても収まる幅の半分, len 体の前後の長さ, wide 左右の幅, min, max 上下 } */
export function fitSize(o, show) {
  box.setFromObject(o).getSize(size);
  const long = Math.max(size.x, size.y, size.z) || 1;
  const s = show(long) / long;
  o.scale.setScalar(s);
  // 原点が体の中心にない種（尾の長い獣など）もあるので、原点からいちばん遠い角までで測る
  const half = Math.hypot(Math.max(-box.min.x, box.max.x), Math.max(-box.min.z, box.max.z)) * s;
  return { half, len: size.x * s, wide: size.z * s, min: box.min.y * s, max: box.max.y * s };
}

/**
 * 1匹の置き方を決める。fit：fitSize の結果、area：{ cx, w, d, low, high }（中心・動ける幅と奥行の半分・床・水面）、
 * slot：底にいるときの場所（0〜1 で一周）、level：泳ぐ高さ（0〜1）
 */
export const placeOne = (o, fit, { pose, area, slot, level, phase, dir }) => ({
  o, pose, slot: slot * TURN, level, phase, dir, len: fit.len, cx: area.cx,
  low: area.low - fit.min, high: Math.max(area.low - fit.min, area.high - fit.max),
  rx: Math.max(0.02, area.w - fit.half), rz: Math.max(0.02, area.d - fit.half),
});

/** 時刻 time の位置と向き */
export function moveOne(f, time) {
  const { o, pose, phase, dir } = f;
  o.userData.uni.uTime.value = time + phase;
  if (pose === 'floor' || pose === 'dry') {
    // 底・敷材の上：円く並び、列に沿った向きで（長い尾が隣に重ならない）ゆっくり首を振る
    o.position.set(f.cx + Math.cos(f.slot) * f.rx * 0.9, f.low, Math.sin(f.slot) * f.rz * 0.9);
    o.rotation.y = -f.slot - (dir * Math.PI) / 2 + Math.sin(time * 0.25 + phase) * 0.3;
    return;
  }
  const y = pose === 'top' ? f.high : f.low + (f.high - f.low) * f.level;
  if (pose === 'drift') {
    o.position.set(f.cx + Math.sin(time * 0.17 + phase) * f.rx * 0.7, y + Math.sin(time * 0.6 + phase) * 0.03, Math.cos(time * 0.13 + phase) * f.rz * 0.7);
    return;
  }
  // 楕円を回る。速さは1秒に体長の 0.45 倍
  const w = (0.45 * f.len) / Math.max(0.08, (f.rx + f.rz) / 2);
  const a = phase + dir * time * w;
  o.position.set(f.cx + Math.cos(a) * f.rx, y + Math.sin(time * 0.7 + phase) * 0.012, Math.sin(a) * f.rz);
  o.rotation.y = Math.atan2(-dir * Math.cos(a) * f.rz, -dir * Math.sin(a) * f.rx); // 頭（+X）を進む向きへ
}
