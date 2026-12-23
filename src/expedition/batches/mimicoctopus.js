import { mix } from '../creatureKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { cutPaint } from '../creaturePaint.js';
import { arm, rings, papilla } from '../creatureCephArm.js';
import { V, D, Faces, column, groundArm, octoEye, oralOf, photo, sack, web } from './kit77.js';

/**
 * ミミックオクトパス（Thaumoctopus mimicus。第77弾、参照なし型）。砂の上をはう姿。頭が +X、海底が y = 0。腕を伸ばした差しわたしが約1。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 外套長 | 58mm まで | 0.16（体を見えるように大きめ） | Norman & Hochberg 2005 を引く octonation・Wikipedia（検索結果の要旨） |
 * | 腕 | 8本。細長く、外套長の 7〜10 倍 | 外套長の約 4.2 倍（はう姿で曲げる） | 同上 |
 * | 腕の順 | 第1腕（背側）が最も短い | 第1腕 0.88 倍 | △Gemini の調査 |
 * | 色 | 濃い茶の地に、規則正しい白い帯 | 腕1本に濃い帯10・淡い帯10 | octonation。帯の数は推定 |
 * | 外套の背 | 中央に白い涙形の輪、後ろに白い U 字 | 同じ | Norman & Hochberg 2005 の要旨（mapress） |
 * | 目の上 | 細長くとがった突起が1つずつ（角） | 目の径の約 1.7 倍 | △Gemini の調査。長さは推定 |
 * | 吸盤の縁 | 腕に沿って白い線がつづく | 腕の口側の縁の面を白くする | △Gemini の調査 |
 *
 * 推定：外套の幅、頭と首の高さ、腕の曲がり、傘膜の深さ、ひとみの形。
 */
const CX = 0.06;
// 付け根の向き・曲がり・波の大きさ・波の位相・先の巻き・持ち上がり・長さの倍率
const ARMS = [
  [20, 0.12, 0.42, 0.4, 2.2, 0.05, 0.88], [62, 0.1, 0.5, 0.9, 2.6, 0, 1], [107, 0.12, 0.45, 0.2, -2.6, 0.02, 1.02], [152, 0.05, 0.5, 1.4, -2.2, 0, 1.03],
  [-155, -0.05, 0.5, 4.3, 2.4, 0, 1.03], [-109, 0.08, 0.45, 3.5, 2.7, 0.02, 1.02], [-64, -0.12, 0.5, 4.0, -2.4, 0, 1], [-21, -0.15, 0.42, 3.6, -2.0, 0.07, 0.88],
];
const BANDS = 10;
const T = [0, 0.05, 0.1];
for (let k = 0; k < BANDS; k++) { const a = 0.1 + 0.9 * (k / BANDS) ** 0.93; const b = 0.1 + 0.9 * ((k + 1) / BANDS) ** 0.93; T.push(a + (b - a) * 0.4, b); }

export function mimicoctopus(c) {
  const { body: cream, belly, fin: dark } = c.colors;
  const white = mix(belly, 0xffffff, 0.45);
  const brown = (h) => mix(dark, 0x2e1a10, 0.35 * h);
  const h3 = (p) => hash3(p.x * 9, p.y * 9, p.z * 9 + 0.3);
  const f = new Faces();
  const cups = new Faces();
  const R = (t) => 0.0205 * (1 - 0.88 * t ** 1.05);

  // ---- 腕：帯の境に輪切りを置いて、白と濃い茶をくっきり分ける ----
  const paths = ARMS.map(([deg, bend, amp, ph, curl, lift, len], q) => groundArm({
    base: [CX + Math.cos(deg * D) * 0.034, 0, Math.sin(deg * D) * 0.034], deg, L: 0.68 * len,
    turn: (t) => bend * Math.sin(Math.PI * t) + amp * Math.sin(t * 9 + ph) * Math.min(1, t * 4) + curl * Math.max(0, (t - 0.62) / 0.38) ** 1.6,
    y: (t) => R(t) * 0.85 + 0.062 * Math.exp(-((t / 0.1) ** 2)) + 0.035 * Math.exp(-(((t - 0.3) / 0.12) ** 2)) * (q % 2) + lift * Math.max(0, (t - 0.45) / 0.55) ** 1.3,
  }));
  paths.forEach((at, q) => {
    const P = T.map(at);
    arm(f, cups, {
      P, r: T.map(R), oral: oralOf(P, T, ARMS[q][4] > 0 ? 1 : -1, 0.5, 0.7), half: [0, 58, 114, 142],
      skin: (p, side, j) => {
        if (side > 0.85) return mix(belly, cream, 0.3);
        if (side > 0.6) return white;
        return j < 2 || j % 2 === 1 ? brown(h3(p)) : mix(white, cream, 0.35 + 0.4 * h3(p));
      },
      cups: { from: 0.14, to: 0.86, n: 10, size: 0.3, hex: white, k: 3 },
    });
  });
  for (let q = 0; q < 8; q++) web(f, paths[q], paths[(q + 1) % 8], { depth: 0.13, notch: 0.5, nv: 2, floor: 0.006, mid: V(CX, 0, 0), skin: (p, j) => (j ? mix(cream, dark, 0.35) : brown(h3(p))) });

  // ---- 頭：腕の付け根から細く立ち、目の所で左右へ張る ----
  const b = new Faces();
  rings(b, column([[0.166, 0.052, 0.012, 0.014], [0.161, 0.055, 0.027, 0.036], [0.146, 0.058, 0.036, 0.046], [0.127, 0.06, 0.037, 0.042], [0.107, 0.062, 0.038, 0.039], [0.084, CX, 0.047, 0.047], [0.058, CX, 0.061, 0.061]], 14), (p) => brown(h3(p)), { end: false });

  // ---- 外套：後ろへ細くのびる卵形。背に涙形の輪と、後ろの U 字 ----
  const S = sack([[0.045, 0.125, 0.03, 0.028], [0.012, 0.13, 0.037, 0.036], [-0.028, 0.139, 0.049, 0.045], [-0.07, 0.145, 0.05, 0.046], [-0.108, 0.144, 0.036, 0.034], [-0.13, 0.14, 0.01, 0.01]]);
  rings(b, S.rings([0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.71, 0.81, 0.9, 1], 14), (p, j, i) => (Math.abs(i - 6.5) < 2 ? mix(cream, dark, 0.25 * h3(p)) : brown(h3(p))));
  const mark = (p) => {
    if (p.y > 0.142 && p.x < 0.02) { // 背の側：涙形の輪と U 字
      const tear = 0.0036 - Math.abs(Math.hypot((p.x + 0.022) * 0.72, p.z * (1 + 14 * (p.x + 0.022))) - 0.0125);
      const u = 0.0062 - Math.abs((p.x < -0.082 ? Math.hypot((p.x + 0.082) * 1.05, p.z) : Math.abs(p.z)) - 0.0285);
      return Math.max(tear, p.x < -0.054 ? u : -1);
    }
    if (p.x > 0.028) { // 頭：目を横切る濃い帯の上下に、淡い帯
      return Math.max(0.0055 - Math.abs(p.y - 0.118 - 0.12 * (p.x - 0.06)), 0.006 - Math.abs(p.y - 0.084), 0.004 - Math.abs(p.z) + 0.6 * Math.min(0, p.y - 0.15));
    }
    return 0.0048 - Math.abs(p.y - 0.121 - 0.1 * (p.x + 0.04)) - (Math.sin(p.x * 130) > 0.75 ? 0.01 : 0); // 脇の、とぎれた縦の線
  };
  const parts = [cutPaint(b.build(true), mark, mix(white, cream, 0.25), 1)];
  // 漏斗
  rings(f, [[0.02, 0.108, 0.036, 0.012], [0.04, 0.104, 0.049, 0.0095], [0.056, 0.105, 0.058, 0.006]].map(([x, y, z, r]) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return V(x + Math.sin(a) * r * 0.5, y + Math.cos(a) * r, z - Math.sin(a) * r * 0.8); })), () => mix(belly, cream, 0.4));

  // ---- 目：高く張り出し、上に角のような長い突起 ----
  for (const s of [-1, 1]) {
    const E = V(0.063, 0.152, s * 0.036);
    const n = V(0.16, 0.24, s).normalize();
    parts.push(...octoEye(E, n, 0.0145, { lid: brown(0.4), rim: (i) => (i % 3 ? white : brown(0.2)), iris: mix(cream, 0xb08a50, 0.45) }));
    papilla(f, V(0.057, 0.164, s * 0.037), V(-0.12, 1, s * 0.42).normalize(), 0.0095, 0.05, brown(0.2), { k: 5, tip: mix(dark, cream, 0.25) });
    papilla(f, V(0.077, 0.16, s * 0.03), V(0.5, 1, s * 0.2).normalize(), 0.005, 0.013, brown(0.2), { k: 4, tip: mix(dark, cream, 0.3) });
  }
  return photo([f.build(true), cups.build(true), ...parts]);
}
