import { V, tube } from './creatureSlug.js';
import { mixHex } from './creatureSlugMantleChromo.js';

/**
 * 輪切り式のドーリス類の値：ゴマフビロード（Jorunna）とインターネット（Halgerda）。どちらもツヅレウミウシ科で、外套が腹部をすっかり覆う（第5弾）。
 * 項目は creatureSlugMantle.js の説明のとおり。色と模様は参考画像から読み取った。
 */

/** 背の面から立つ細い錐（三角形3枚）。h は高さ、r は根元の半径、back は後ろへの傾き */
const spike = ({ on, out }, t, v, h, r, hex, back = 0) => {
  const p = on(t, v, -0.002);
  const n = on(t, v, 1).sub(on(t, v, 0));
  tube(out, [[p, r, hex], [p.clone().addScaledVector(n, h).add(V(-back * h, 0, 0)), 0, hex]], 3);
};

// インターネットウミウシの、背のとがった山 [t, v, 根元の半径, 高さ]：中央に3つ、その左右に4つずつ、ふちの近くに小さく4つずつ（六角の並び）
const PEAKS = [[0.2, 0, 0.05, 0.06], [0.4, 0.04, 0.062, 0.085], [0.6, -0.03, 0.06, 0.08]];
for (const s of [1, -1]) PEAKS.push([0.12, s * 0.42, 0.04, 0.045], [0.3, s * 0.46, 0.055, 0.07], [0.5, s * 0.48, 0.058, 0.075], [0.7, s * 0.44, 0.05, 0.06], [0.2, s * 0.8, 0.034, 0.03], [0.4, s * 0.82, 0.04, 0.036], [0.6, s * 0.82, 0.04, 0.036], [0.78, s * 0.74, 0.034, 0.03]);
const LINE = 0x7a2a14; // 網目の線の赤茶色

export const DISCO = {
  // ゴマフビロードウミウシ（Jorunna parva）：ふっくらした長円形の体。写真の個体は濃い黄色〜橙色で、背の全面が細かな突起で毛羽立ち、
  // 黒い突起の束がごまのように散る。触角は大きく、白い柄に黒いひだが重なり、外へ開いて「ウサギの耳」に見える。えらは白っぽく、筋が黒い
  gomafubirodo: {
    x1: -0.47, hw: 0.205, out: [[0, 0.9], [0.35, 1.04], [0.7, 1], [1, 0.84]], cap: [0.3, 0.34], H: [[0, 0.17], [0.3, 0.235], [0.7, 0.245], [1, 0.18]], capH: [0.22, 0.24], E: 0.02, dome: [2.1, 0.95], th: 0.004, n: 13,
    rim: [[0.02, 0xf9c84a]], lanes: [0.45, 0.8], under: 0xf8cc5c,
    paint: (q) => (q.rim === 0 ? mixHex(0xf9c848, 0xf7bc3a, q.r) : [mixHex(0xf29a18, 0xf0921a, q.r), mixHex(0xf4a420, 0xf29c1c, q.r), mixHex(0xf6b02a, 0xf4a826, q.r)][q.lane]),
    draw: (D) => {
      // 黒い突起の束：背の全面に、ほぼ等間隔で（写真で数えて、見えている側だけで約100本）。ふちでは外へ突き出て、輪郭が毛羽立つ
      for (let j = 0; j < 104; j++) {
        const k = Math.sqrt((j + 0.5) / 104) * 0.98;
        const a = j * 2.39996;
        spike(D, 0.5 + 0.47 * k * Math.cos(a), 0.99 * k * Math.sin(a), 0.02 + 0.01 * D.rnd(j, 2), 0.0062, D.rnd(j, 3) < 0.3 ? 0x3a2418 : 0x16110f, 0.25);
      }
      // 黒い束のあいだの、体と同じ色の細かな突起（ビロードのような毛羽立ち）
      for (let j = 0; j < 64; j++) {
        const k = Math.sqrt((j + 0.5) / 64) * 0.96;
        const a = j * 2.39996 + 1.2;
        spike(D, 0.5 + 0.46 * k * Math.cos(a), 0.98 * k * Math.sin(a), 0.011, 0.006, mixHex(0xfbd668, 0xf8c040, D.rnd(j, 4)), 0.2);
      }
    },
    bw: 0.12, foot: 1.1,
    body: (q) => (q.k === 0 ? 0xf8d88a : mixHex(0xf6c040, 0xf4b434, q.r)),
    horn: { t: 0.2, v: 0.44, len: 0.21, cols: [0xf8ecd0, 0x17110f, 0xd2c6b6, 0x17110f], fx: -0.1, out: 0.5, ridged: { r: 0.042, n: 7, sides: 5, stem: 0.16, taper: 0.82 } },
    gill: { t: 0.8, n: 6, r: 0.026, len: 0.15, back: 0.35, open: 1.2, splay: 0.38, fat: 1.25, fine: true, cols: [0xeadfd0, 0x5a4444, 0x241a1e] },
  },
  // インターネットウミウシ（Halgerda okinawa）：寒天質の硬い体。背にとがった山が並び、山から赤茶色の細い線が放射状に出て、となりの山の線とつながって網目になる。
  // 地は淡い黄白色で、山の頂は橙黄色。ふちは細い白。触角は白く先が黒い。えらは大きく、白い軸に茶色の細かな枝が羽のように付く
  internet: {
    x1: -0.42, hw: 0.22, out: [[0, 0.9], [0.3, 1.04], [0.7, 1], [1, 0.82]], cap: [0.3, 0.32], H: [[0, 0.15], [0.3, 0.2], [0.7, 0.21], [1, 0.16]], capH: [0.2, 0.2], E: 0.03, dome: [1.8, 1], wave: [3, 0.03, 0.008], th: 0.01, n: 13,
    rim: [[0.004, 0xffffff], [0.016, 0xe6dc7a]], lanes: [0.5], under: 0xeef0c4,
    paint: (q) => (q.rim === 0 ? 0xffffff : q.rim === 1 ? mixHex(0xe8de80, 0xdfd568, q.r) : mixHex(0xf2f0cc, 0xe9e9bc, q.r)),
    draw: ({ on, streak, out, P, W }) => {
      const L = 0.92;
      // 山：すその輪から頂へ、淡い面と線の色の細い面を交互に（山の斜面を下る放射状の線）。頂は橙黄色
      for (const [t, v, r, h] of PEAKS) {
        const ring = Array.from({ length: 12 }, (_, i) => {
          const a = Math.floor(i / 2) * 1.0472 + (i % 2) * 0.8 + t * 9;
          return on(t + (Math.cos(a) * r) / L, Math.max(-1, Math.min(1, v + (Math.sin(a) * r) / W(t))), 0.001);
        });
        const [top, mid] = [on(t, v, h), on(t, v, h * 0.3)];
        ring.forEach((p, i) => out.push([p, ring[(i + 1) % 12], top, i % 2 ? LINE : mixHex(0xf4f1cc, 0xecebbc, (i * 0.37) % 1)]));
        const cap = [0, 2, 4, 6, 8, 10].filter((i) => i % 4 !== 2 || r > 0.045).map((i) => ring[i].clone().lerp(top, 0.64).add(ring[i].clone().sub(mid).multiplyScalar(0.07)));
        const tip = on(t, v, h * 1.07);
        cap.forEach((p, i) => out.push([p, cap[(i + 1) % cap.length], tip, i % 2 ? 0xe2962a : 0xf0b62e]));
      }
      // 網目の線：となり合う山どうしを、ゆるく曲がる線2本でつなぐ
      const pos = PEAKS.map(([t, v]) => P(t, v));
      PEAKS.forEach(([ta, va, ra], i) => PEAKS.forEach(([tb, vb, rb], j) => {
        const d = pos[i].distanceTo(pos[j]);
        if (j <= i || d > 0.2) return;
        const w = W((ta + tb) / 2);
        const [dx, dz] = [((tb - ta) * L) / d, ((vb - va) * w) / d];
        const at = (f, off) => [ta + (tb - ta) * f - (dz * off) / L, va + (vb - va) * f + (dx * off) / w];
        for (const off of Math.abs(va) > 0.7 && Math.abs(vb) > 0.7 ? [0.008] : [0.011, -0.012]) streak([[...at((ra * 0.85) / d, off * 0.4), 0.0016], [...at(0.5, off), 0.0024], [...at(1 - (rb * 0.85) / d, off * 0.4), 0.0016]], LINE, { sub: 1, lift: 0.0034 });
      }));
      // ふちの近くの山からふちへ向かう短い線と、ふちの黒っぽい斑
      for (const [t, v, r] of PEAKS.filter((p) => Math.abs(p[1]) > 0.7)) {
        const s = Math.sign(v);
        const e = v + (s * r * 0.8) / W(t);
        for (const dt of [-0.035, 0.03]) streak([[t + dt * 0.3, Math.min(0.96, Math.abs(e)) * s, 0.002], [t + dt, s * 0.95, 0.0034]], dt > 0 ? 0x3a1a12 : LINE, { sub: 1, lift: 0.0034 });
      }
      // えら：大きな羽が4枚、左右へ開く。白い軸の両側に、淡い色と茶色のしまの羽板（十字に2枚重ね、どこから見ても羽に見える）
      const c = P(0.83, 0).add(V(0, -0.006, 0));
      for (const [fx, fy, fz] of [[0.2, 1, 0.5], [0.2, 1, -0.5], [-0.55, 0.8, 0.3], [-0.55, 0.8, -0.3]]) {
        const dir = V(fx, fy, fz).normalize();
        const fore = V(dir.y, -dir.x, 0).normalize(); // 軸と直角な、前後の向き
        const wide = dir.clone().cross(fore).normalize(); // 軸と直角な、左右の向き
        const at = (f) => c.clone().addScaledVector(dir, 0.25 * f).add(V(-0.03 * f * f, 0, 0));
        tube(out, [[at(0), 0.018, 0xf0ecd0], [at(0.45), 0.014, 0xf0ecd0], [at(0.8), 0.008, 0xe8e2c4], [at(1), 0, 0xd8ccb0]]);
        const fs = [0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 1];
        for (const [side, k] of [[fore, 1], [fore, -1], [wide, 0.8], [wide, -0.8]]) {
          const edge = fs.map((f) => at(f + 0.06).addScaledVector(side, k * 0.07 * Math.sin(Math.PI * Math.min(1, f) ** 0.75)));
          for (let i = 0; i < fs.length - 1; i++) {
            const hex = i % 2 ? 0x6a382c : mixHex(0xf2eed6, 0xe2d8bc, i / 6);
            out.push([at(fs[i]), at(fs[i + 1]), edge[i + 1], hex], [at(fs[i]), edge[i + 1], edge[i], hex]);
          }
        }
      }
    },
    gill: false,
    bw: 0.15, foot: 1.08,
    body: (q) => (q.k === 0 ? 0xf0eeb8 : mixHex(0xeceaa8, 0xe2e098, q.r)),
    horn: { t: 0.15, v: 0.4, len: 0.17, cols: [0xf6f4e6, 0xcfc8b4, 0xf4f1e2, 0x16100e], fx: 0.1, out: 0.3, ridged: { r: 0.025, n: 5, stem: 0.22 } },
  },
};
