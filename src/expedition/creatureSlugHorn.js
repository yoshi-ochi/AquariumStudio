import * as THREE from 'three';
import { V, tris, tube } from './creatureSlug.js';
import { RINGS, NOSE, TAIL, WING, WING_TIP, WING_EDGE, HORN, HORN_ANGLES, GILL, RHINO, RHINO_NODES, SPOT_ROWS, SPOT_OVAL, HALO, MOTTLE, MOTTLE_CUT, MOTTLE_NEAR, COLORS } from './creatureSlugHornData.js';

/**
 * ニシキウミウシ（Ceratosoma trilobatum）。体形は doris のまま、id で振り分けて作る。全長1に正規化、+X が頭、y=0 が底。
 * 形は輪切りの表（RINGS）と中心線の表（WING・HORN）から組み立て、曲線の式は重ねない。表は creatureSlugHornData.js。
 * 模様は規則で塗る：点は SPOT_ROWS の部位ごとの数、まだらは「部位の濃さ × 高さ − 点の近さ」。乱数は点の位置の小さなゆらぎだけ。
 * c.colors：body = まだらの橙、belly = 地の白、fin = 外套のふちの紫の線。c.mark = 点の赤橙
 */
const X = (s) => 0.5 - s;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** [s, 値] の表を s で読む */
const table = (rows, s) => {
  const i = clamp(rows.findIndex((r, k) => k === rows.length - 1 || s <= rows[k + 1][0]), 0, rows.length - 2);
  const [[s0, v0], [s1, v1]] = [rows[i], rows[i + 1]];
  return lerp(v0, v1, clamp((s - s0) / (s1 - s0), 0, 1));
};
const topAt = (s) => table(RINGS.map((r) => [r[0], r[1]]), s);

/** 体の輪（15点）：片側の 足・足の線の上・わき・外套の裏・ふち・ふちの内・肩、背の中央、反対側の7点 */
function ringPoints([s, top, sh, rim, th, fl, ft, mantle]) {
  const rimU = mantle ? [rim[0] - 0.004, rim[1] - th] : [(fl[0] + rim[0]) / 2, (fl[1] + rim[1]) / 2];
  const rimIn = mantle ? [rim[0] - 0.008, rim[1] + 0.003] : [lerp(rim[0], sh[0], 0.35), lerp(rim[1], sh[1], 0.35)];
  const side = [[ft, 0], [ft + 0.002, 0.008], fl, rimU, rim, rimIn, sh];
  return [...side.map(([z, y]) => V(X(s), y, z)), V(X(s), top, 0), ...side.reverse().map(([z, y]) => V(X(s), y, -z))];
}
/** 輪の帯の役目（帯 k は点 k → k+1）。4・9 が外套のふちの線、0・13 が足のふちの線、14 が足の裏 */
const ROLE = ['foot', 'skin', 'skin', 'edge', 'line', 'skin', 'skin', 'skin', 'skin', 'line', 'edge', 'skin', 'skin', 'foot', 'sole'];

/** 翼の断面（6点）：前のふち・上の前・上の後ろ・後ろのふち・下の後ろ・下の前 */
function wingSection([z, sf, sb, y, th], sd) {
  const e = (sb - sf) * WING_EDGE;
  return [[sf, y], [sf + e, y + th / 2], [sb - e, y + th / 2], [sb, y], [sb - e, y - th / 2], [sf + e, y - th / 2]].map(([s, yy]) => V(X(s), yy, sd * z));
}

/** 柱と角の中心線を h（0 = 根元 → 1 = 先の板）で読む：中心・前向き・左右の半幅・前後の半幅 */
function hornAt(h) {
  const last = HORN.length - 2; // 先の点の手前まで
  const k = clamp(h * last, 0, last);
  const i = Math.min(last - 1, Math.floor(k));
  const f = k - i;
  const [a, b] = [HORN[i], HORN[i + 1]];
  const C = V(X(lerp(a[0], b[0], f)), lerp(a[1], b[1], f), 0);
  const [p, q] = [HORN[Math.max(0, i)], HORN[i + 2] ?? HORN[i + 1]];
  const T = V(X(q[0]) - X(p[0]), q[1] - p[1], 0).normalize();
  const F = V(T.y, -T.x, 0);
  if (F.x < 0) F.negate();
  return { C, F, w: lerp(a[2], b[2], f), t: lerp(a[3], b[3], f) };
}
const hornPoint = (h, deg) => {
  const { C, F, w, t } = hornAt(h);
  const a = (deg * Math.PI) / 180;
  return C.clone().addScaledVector(F, Math.cos(a) * t).add(V(0, 0, Math.sin(a) * w));
};

/** 面に貼る点：ふち取りの白い輪（5角）と、その上の点（5角）。頂点は面の上をたどり、その場の向きへ少し浮かせる */
function spot(out, surf, a, b, r, hex) {
  const e = 1e-3;
  const normal = (u, v) => {
    const p = surf.at(u, v);
    const n = new THREE.Vector3().crossVectors(surf.at(u + e, v).sub(p), surf.at(u, v + e).sub(p)).normalize();
    return n.dot(surf.out(u, v, p)) < 0 ? n.negate() : n;
  };
  const p = surf.at(a, b);
  const la = surf.at(a + e, b).distanceTo(p) / e;
  const lb = surf.at(a, b + e).distanceTo(p) / e;
  const [oa, ob] = surf.oval;
  for (const [rad, lift, col] of [[r * HALO, 0.0025, COLORS.halo], [r, 0.004, hex]]) {
    const ring = Array.from({ length: 5 }, (_, j) => {
      const t = (j / 5) * Math.PI * 2 + 0.3;
      const [u, v] = [a + (Math.cos(t) * rad * oa) / la, b + (Math.sin(t) * rad * ob) / lb];
      return surf.at(u, v).addScaledVector(normal(u, v), lift);
    });
    for (let j = 1; j < 4; j++) out.push([ring[0], ring[j], ring[j + 1], col]);
  }
  return { c: p, r };
}

/** 陰の面で、彩度のある淡い色（淡い橙・桃）が濃い橙に転ばないよう、無彩色に寄せる（creatureFacet.js の明るさの式と同じ） */
function calmShadows(out) {
  const LIGHT = V(0.42, 0.8, 0.42).normalize();
  const ys = out.flatMap((t) => [t[0].y, t[1].y, t[2].y]);
  const [minY, span] = [Math.min(...ys), Math.max(...ys) - Math.min(...ys)];
  const hsl = {};
  const col = new THREE.Color();
  return out.map(([a, b, d, hex]) => {
    const n = new THREE.Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize();
    const cy = (a.y + b.y + d.y) / 3;
    const cz = (a.z + b.z + d.z) / 3;
    if (n.y * cy + n.z * cz < 0) n.negate();
    n.z = Math.abs(n.z);
    const light = clamp(0.5 + ((0.5 + 0.5 * n.dot(LIGHT)) * 0.6 + ((cy - minY) / span) * 0.4 - 0.52) * 2.1, 0, 1);
    col.set(hex).getHSL(hsl, THREE.SRGBColorSpace);
    if (light >= 0.42 || hsl.s < 0.1 || hsl.l <= 0.6 || (hsl.h > 0.15 && hsl.h < 0.85)) return [a, b, d, hex];
    return [a, b, d, col.setHSL(hsl.h, 0.06, hsl.l, THREE.SRGBColorSpace).getHex()];
  });
}

export function ceratosoma(c) {
  const col = { orange: c.colors.body, ground: c.colors.belly, line: c.colors.fin, spot: c.mark ?? 0xf0381a };
  const out = [];
  const marks = []; // 点（体の面の後に重ねる）

  // ---- 形の点を表から作る ----
  const rings = RINGS.map(ringPoints);
  const sList = RINGS.map((r) => r[0]);
  const trunk = {
    oval: [SPOT_OVAL, 1],
    at: (s, q) => {
      const i = clamp(sList.findIndex((v, k) => k === sList.length - 1 || s <= sList[k + 1]), 0, sList.length - 2);
      const f = (s - sList[i]) / (sList[i + 1] - sList[i]);
      const k = clamp(Math.floor(q), 0, 13);
      const g = q - k;
      return rings[i][k].clone().lerp(rings[i][k + 1], g).lerp(rings[i + 1][k].clone().lerp(rings[i + 1][k + 1], g), f);
    },
    out: (s, q, p) => V(0, p.y - 0.05, p.z),
  };
  const wings = [1, -1].map((sd) => {
    const secs = WING.map((w) => wingSection(w, sd));
    const n = secs.length - 1;
    return {
      sd, secs,
      oval: [1, SPOT_OVAL],
      at: (a, b) => {
        const k = clamp(a * n, 0, n);
        const i = Math.min(n - 1, Math.floor(k));
        const f = k - i;
        const row = (j) => secs[j][1].clone().lerp(secs[j][2], b);
        return row(i).lerp(row(i + 1), f);
      },
      out: () => V(0, 1, 0),
    };
  });
  const horn = {
    oval: [1, 1],
    at: (h, deg) => hornPoint(h, deg),
    out: (h, deg) => {
      const { F } = hornAt(h);
      const a = (deg * Math.PI) / 180;
      return F.clone().multiplyScalar(Math.cos(a)).add(V(0, 0, Math.sin(a)));
    },
  };

  // ---- 点：部位ごとの数を表から並べる（左右は半歩ずらす。乱数は位置の小さなゆらぎだけ） ----
  let seed = 1;
  for (const [, part, a0, a1, n, pos, r, mode] of SPOT_ROWS) {
    for (const sd of mode === 'mid' ? [0] : [1, -1]) {
      for (let i = 0; i < n; i++) {
        const k = seed++;
        const step = n > 1 ? (a1 - a0) / (n - 1 + 0.4) : 0;
        const a = a0 + step * (i + (sd < 0 ? 0.4 : 0)) + (hash(k) - 0.5) * 0.25 * step;
        if (part === 'trunk') {
          const q = sd === 0 ? 7 : sd > 0 ? pos + (hash(k + 50) - 0.5) * 0.4 : 14 - pos - (hash(k + 50) - 0.5) * 0.4;
          const girth = clamp(table(RINGS.map((row) => [row[0], row[6]]), a) / 0.05, 0.6, 1.15); // 太い所ほど大きい
          marks.push(spot(out, trunk, a, q, r * girth, col.spot));
        } else if (part === 'wing') {
          const w = wings[sd > 0 ? 0 : 1];
          marks.push(spot(out, w, a, pos + (hash(k + 50) - 0.5) * 0.1, r * (1 - 0.3 * a), col.spot));
        } else {
          const deg = sd === 0 ? pos : sd * (pos + (hash(k + 50) - 0.5) * 12);
          marks.push(spot(out, horn, a, deg, r * (1 - 0.3 * a), col.spot));
        }
      }
    }
  }

  // ---- まだら：部位の濃さ ×（高さ）− 点の近さ。互い違いの面を少し濃くして斑にする ----
  const mottle = (p, hf, extra) => {
    let lv = table(MOTTLE, 0.5 - p.x) * (0.45 + 0.55 * hf) + extra;
    let near = 0;
    for (const m of marks) {
      const d = p.distanceTo(m.c) / m.r;
      for (const [k, v] of MOTTLE_NEAR) if (d < k) near = Math.max(near, v);
    }
    lv -= near;
    if (hf < 0.3) return col.ground; // 足に近い低いわきは白い（main の尾の下側。照合1回目）
    return lv > MOTTLE_CUT[0] ? col.orange : lv > MOTTLE_CUT[1] ? COLORS.peach : col.ground;
  };
  const center = (a, b, d) => a.clone().add(b).add(d).divideScalar(3);
  const quad = (a0, a1, b0, b1, paint) => {
    out.push([a0, a1, b0, paint(center(a0, a1, b0), 0)], [a1, b1, b0, paint(center(a1, b1, b0), 1)]);
  };

  // ---- 体（輪切りの表をつなぐ） ----
  for (let i = 0; i < rings.length - 1; i++) {
    const mantle = RINGS[i][7] && RINGS[i + 1][7];
    for (let k = 0; k < 15; k++) {
      const [a0, a1, b0, b1] = [rings[i][k], rings[i][(k + 1) % 15], rings[i + 1][k], rings[i + 1][(k + 1) % 15]];
      const role = ROLE[k];
      quad(a0, a1, b0, b1, (p, t) => {
        if (role === 'foot') return COLORS.footLine;
        if (role === 'sole') return COLORS.sole;
        if (role === 'line' && mantle) return col.line;
        if (role === 'edge' && mantle) return col.ground;
        return mottle(p, clamp(p.y / topAt(0.5 - p.x), 0, 1), (i * 2 + k + t) % 3 === 0 ? 0.12 : 0);
      });
    }
  }
  // 頭の先（ひさしの前のふちを紫の線が回る）と尾の先（青白い）
  const nose = V(X(NOSE[0]), NOSE[1], 0);
  const tail = V(X(TAIL[0]), TAIL[1], 0);
  const last = rings[rings.length - 1];
  for (let k = 0; k < 15; k++) {
    const role = ROLE[k];
    const cap = role === 'foot' ? COLORS.footLine : role === 'sole' ? COLORS.sole : null;
    out.push([nose, rings[0][(k + 1) % 15], rings[0][k], cap ?? ([3, 4, 9, 10].includes(k) ? col.line : col.ground)]);
    out.push([last[k], last[(k + 1) % 15], tail, cap ?? COLORS.tailTip]);
  }

  // ---- 翼（外套の左右の葉）：上の面はまだら、前と後ろのふちは紫の線、裏は地の色 ----
  const WROLE = ['line', 'top', 'line', 'under', 'under', 'under'];
  for (const w of wings) {
    for (let i = 0; i < w.secs.length - 1; i++) {
      for (let k = 0; k < 6; k++) {
        const [A, B] = [w.secs[i], w.secs[i + 1]];
        quad(A[k], A[(k + 1) % 6], B[k], B[(k + 1) % 6], (p, t) => (WROLE[k] === 'line' ? col.line : WROLE[k] === 'under' ? col.ground : mottle(p, 0.9, (i + t) % 2 ? 0.25 : 0.1)));
      }
    }
    const tip = V(X(WING_TIP[1]), WING_TIP[2], w.sd * WING_TIP[0]);
    const end = w.secs[w.secs.length - 1];
    for (let k = 0; k < 6; k++) out.push([end[k], end[(k + 1) % 6], tip, WROLE[k] === 'under' ? col.ground : col.line]);
  }

  // ---- 柱と角：左右のいちばん外のふちに紫の線、角の先の板はふちごと紫。前の面は橙が多く、後ろは白っぽい ----
  const secs = HORN.slice(0, -1).map((_, i) => HORN_ANGLES.map((deg) => hornPoint(i / (HORN.length - 2), deg)));
  const tipPt = V(X(HORN[HORN.length - 1][0]), HORN[HORN.length - 1][1], 0);
  const nA = HORN_ANGLES.length;
  for (let i = 0; i < secs.length - 1; i++) {
    for (let j = 0; j < nA; j++) {
      const mid = (HORN_ANGLES[j] + (HORN_ANGLES[(j + 1) % nA] || 360)) / 2;
      const edge = (mid > 80 && mid < 100) || (mid > 260 && mid < 280);
      const front = Math.cos((mid * Math.PI) / 180);
      quad(secs[i][j], secs[i][(j + 1) % nA], secs[i + 1][j], secs[i + 1][(j + 1) % nA], (p) => (edge && i > 0 ? col.line : mottle(p, 1, front > 0.5 ? 0.25 : front < -0.6 ? -0.15 : 0)));
    }
  }
  const top = secs[secs.length - 1]; // 角の先の板：左右のふちの線が先で合わさる。面は淡い橙
  for (let j = 0; j < nA; j++) {
    const mid = (HORN_ANGLES[j] + (HORN_ANGLES[(j + 1) % nA] || 360)) / 2;
    out.push([top[j], top[(j + 1) % nA], tipPt, (mid > 80 && mid < 100) || (mid > 260 && mid < 280) ? col.line : COLORS.peach]);
  }

  // ---- えら：後ろの開いた弧に14本。根元のくぼみのふちは紫 ----
  const gc = V(X(GILL.s), GILL.y, 0);
  for (let i = 0; i < GILL.n; i++) {
    const phi = ((-GILL.span + (2 * GILL.span * i) / (GILL.n - 1)) * Math.PI) / 180;
    const radial = V(Math.cos(phi), 0, Math.sin(phi));
    const dir = radial.clone().multiplyScalar(0.38).add(V(0, 1, 0)).normalize();
    const L = GILL.len * (i % 2 ? 0.9 : 1);
    const base = gc.clone().addScaledVector(radial, GILL.r);
    const mid = base.clone().addScaledVector(dir, L * 0.5).addScaledVector(radial, L * 0.05);
    const tipG = base.clone().addScaledVector(dir, L).addScaledVector(radial, L * 0.1);
    tube(out, [[base, 0.0065, COLORS.gill], [mid, 0.0105, i % 2 ? COLORS.gillAxis : COLORS.gill], [tipG, 0, COLORS.gillTip]]);
  }
  // くぼみのふち：えらの根元の高さ（柱の節3）で、柱の前の半周を巻く細い帯（照合1回目：柱の中に埋もれて見えなかったので面の上へ）
  const rimArc = Array.from({ length: 11 }, (_, k) => {
    const deg = -110 + 22 * k;
    const p = hornPoint(0.6, deg).addScaledVector(horn.out(0.6, deg), 0.003);
    return [p.clone().add(V(0, 0.005, 0)), p.clone().add(V(0, -0.004, 0))];
  });
  for (let k = 0; k < 10; k++) out.push([rimArc[k][0], rimArc[k + 1][0], rimArc[k][1], col.line], [rimArc[k + 1][0], rimArc[k + 1][1], rimArc[k][1], col.line]);

  // ---- 触角：短い柄、細長いこん棒、先の粒。根元のさやのふちは紫 ----
  const rc = { line: col.line, stalk: COLORS.stalk, club: COLORS.club, tip: COLORS.tip };
  for (const sd of [1, -1]) {
    const base = V(X(RHINO.s), topAt(RHINO.s) - 0.004, sd * RHINO.z);
    const d = V(RHINO.dir[0], RHINO.dir[1], sd * RHINO.dir[2]).normalize();
    tube(out, RHINO_NODES.map(([t, r, name]) => [base.clone().addScaledVector(d, RHINO.len * t), r, rc[name] ?? COLORS.stalk]), 5);
  }

  return [tris(calmShadows(out))];
}
