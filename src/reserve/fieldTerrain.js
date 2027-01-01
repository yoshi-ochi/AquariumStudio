/**
 * 底と陸の形のうち、今までの「底＋外側の陸」（fieldLand.js）で作れないもの。heightAt(x, z) は m（水面は f.depth）。
 *   guyot  … 海山の平らな頂。edge より外はどの向きも深みへ落ちる
 *   trench … 海溝の縁。西と北の edge より先が段になって落ちる
 *   cave   … 海底洞窟。まわりを壁が囲む（天井は fieldCave.js）
 *   deck   … 陸域：x0 より東が平らな陸（生き物の interior.land と同じ高さ）。暮らす範囲の外で盛り上がる（断崖は切り立つ）。川（land.far）は西にも対岸がある。
 *     干潟（land.flat）は、暮らす範囲の外も平らな泥が続き、水の筋（澪）が走る
 * 泳ぐ人と底の生き物がいる範囲（±25m）は平らにしておく（生き物は床の高さを1つしか持たない）
 */
import { iceDeck } from './fieldIce.js';

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bumps = (x, z) => 0.5 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) + 0.35 * Math.sin(z * 0.13 + x * 0.05) + 0.15 * Math.sin((x + z) * 0.31);
const floor = (f, x, z) => f.hill * (Math.sin(x * 0.21 + 1) * Math.cos(z * 0.17) + 0.5 * Math.sin(x * 0.53 + z * 0.41)) * 0.6;

/** 落ち込み：縁から d m 先の深さ。岩の段と出入りを付ける */
const drop = (d, x, z) => (d <= 0 ? 0 : Math.min(75, d * 3.4 + 7 * smooth(1.5, 4, d) + 9 * smooth(9, 12, d)) + bumps(x * 2.1, z * 2.1) * 2.2 * smooth(0, 3, d));

function guyot(f) {
  const { edge } = f.terrain;
  return (x, z) => {
    const r = (Math.abs(x) ** 6 + Math.abs(z) ** 6) ** (1 / 6);
    return floor(f, x, z) - drop(r - edge - bumps(x * 1.6, z * 1.6) * 1.2, x, z);
  };
}

function trench(f) {
  const { edge } = f.terrain;
  return (x, z) => {
    const d = Math.max(-x - edge - Math.abs(bumps(z * 2, x)) * 1.5, -z - edge - Math.abs(bumps(x * 2, z)) * 1.5);
    return floor(f, x, z) - drop(d, x, z);
  };
}

function cave(f) {
  const { edge, wall } = f.terrain;
  return (x, z) => {
    const d = Math.max(Math.abs(x), Math.abs(z)) - edge - bumps(x * 2.3, z * 2.3) * 1.1;
    return floor(f, x, z) + wall * smooth(0, 4.2, d) + bumps(x * 2.5, z * 2.5) * 0.5 * smooth(0, 1.5, d);
  };
}

function deck(f) {
  const { r, x0, rise, back, cliff, flat, slope = 0.9, far, farBack = back } = f.land; // slope：水底から陸へ上がる幅（m）
  const top = f.depth + rise;
  return (x, z) => {
    // 暮らす範囲の外では、水ぎわが出入りする
    const coast = x0 + Math.sin(z * 0.16) * 3.5 * smooth(r, r + 8, Math.abs(z));
    const onLand = smooth(coast - slope, coast, x);
    if (far && x < (x0 - far) / 2) {
      // 川の対岸：水ぎわは東の岸と同じ向きに曲がる
      const d = -far + Math.sin(z * 0.16) * 3.5 * smooth(r, r + 8, Math.abs(z)) - x; // 水ぎわから奥へ何 m
      const on = smooth(-slope, 0, d);
      return on * (top + farBack * smooth(1, 14, d) + bumps(x * 0.8, z * 0.8) * 0.4 * smooth(1, 6, d));
    }
    if (onLand <= 0) return Math.max(0, x < -FIELD_EDGE ? (-FIELD_EDGE - x) * 0.02 : 0);
    // 陸：暮らす範囲（±r）は平ら。外は丘・崖
    const out = Math.max(x - r - 1, Math.abs(z) - r - 1, 0);
    if (flat) {
      const mud = smooth(0, 3, out);
      const creek = Math.exp(-(((z + Math.sin(x * 0.17) * 5 - 27 * Math.sign(z)) / 1.9) ** 2)) * 0.34;
      return onLand * (top + (bumps(x * 2.2, z * 2.2) * 0.07 - creek) * mud + back * smooth(2, 16, x - r));
    }
    const hill = cliff
      ? back * (0.75 * smooth(0, 3.5, out) + 0.25 * smooth(4, 12, out)) + bumps(x * 2.6, z * 2.6) * 1.6 * smooth(0.5, 3, out) + 5 * smooth(14, 60, out)
      : back * smooth(1, 14, out) + bumps(x * 0.8, z * 0.8) * 0.3 * smooth(1, 6, out);
    return onLand * (top + hill);
  };
}
const FIELD_EDGE = 26;

/** f の底の形（このファイルで作る区画だけ。ほかは null） */
export function terrainHeight(f) {
  if (f.land) return f.polar ? iceDeck(f) : deck(f); // 氷の陸は fieldIce.js
  if (f.terrain?.kind === 'guyot') return guyot(f);
  if (f.terrain?.kind === 'trench') return trench(f);
  if (f.terrain?.kind === 'cave') return cave(f);
  return null;
}
