import * as THREE from 'three';
import { addCaustics, causticUniforms } from '../tanks/caustics.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FORMS } from './creatureForms.js';
import { RELIEF, extraSoftParts } from './creatureSoft.js';
import { hasBatch } from './batches/build.js';
import { jellyKindParts, bellMarks } from './creatureSoftJelly.js';
import { RIM, bakeFacets, bandsFor, ringStops } from './creatureFacet.js';
import { ANATOMY } from './creatureAnatomy.js';
import { tracedParts } from './creatureTraced.js';
import { FIN, tagFin, ensureFinAttrs } from './finTag.js';
import { swimOf } from './swimStyles.js';
import { ensurePose, POSE_MODE } from './creaturePose.js';
import { recolorPart } from '../breeding/morphColor.js';
import { applyMorph } from '../morphs/applyMorph.js';
import { morphOf } from '../morphs/morphData.js';
import { frillArms } from './creatureJellyArms.js';

/**
 * 展示生物のポリゴンアートモデル。+X が頭、原点が体の中心。三角形ごとに塗り分けて質感を統一する。
 * 全パーツを1メッシュに結合し、遊泳は頂点シェーダーで体をくねらせる（スマホ向けに軽量）。
 */
const color = new THREE.Color();
const rgb = (hex) => color.set(hex).clone();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const noise = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

/** 面を大きく見せるため、格子の細かさを落とす */
const coarse = (n) => Math.max(3, Math.round(n * 0.62));

/** 格子状の面。fn(u, v) → [x, y, z, hex] */
function grid(nu0, nv0, fn) {
  const nu = coarse(nu0);
  const nv = coarse(nv0);
  const pos = [];
  const col = [];
  const idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [x, y, z, hex] = fn(i / nu, j / nv);
    pos.push(x, y, z);
    rgb(hex).toArray(col, col.length);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i;
    const c = a + nu + 1;
    idx.push(a, c, a + 1, a + 1, c, c + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g.toNonIndexed();
}

const tint = (hex, k) => rgb(hex).multiplyScalar(k).getHex();

/** 球は角ばった多面体に置き換える */
function faceted(geo) {
  if (geo.type !== 'SphereGeometry') return geo;
  geo.computeBoundingBox();
  const size = geo.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const center = geo.boundingBox.getCenter(new THREE.Vector3());
  return new THREE.IcosahedronGeometry(1, 1).scale(size.x, size.y, size.z).translate(center.x, center.y, center.z);
}

export function solid(geo0, hex, matrix) {
  const geo = faceted(geo0);
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  if (matrix) g.applyMatrix4(matrix);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const c = rgb(hex);
  for (let i = 0; i < n; i++) c.toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** 体の輪郭。t=0 が吻端、1 が尾の付け根。上半分・下半分の高さ（全長比） */
function profile(f, t) {
  const nose = Math.pow(Math.min(1, t / 0.32), f.head);
  const taper = 1 - smooth(0.42, 1, t) * (1 - f.ped);
  const end = f.cut ? 1 - smooth(f.cut, 1, t) * 0.25 : 1;
  const top = (f.h / 2) * nose * taper * end;
  const hump = f.hump ? f.hump * f.h * Math.exp(-(((t - 0.14) / 0.11) ** 2)) : 0;
  return { top: top + hump, bot: (f.h / 2) * nose * taper * end, wide: (f.w / 2) * Math.pow(Math.min(1, t / 0.3), 0.7) * (1 - smooth(0.4, 1, t) * 0.78) };
}

/** 模様。t: 頭→尾、v: -1(腹)〜1(背)、seed: 面ごとの乱数 */
function bodyColor(c, f, t, v, seed) {
  const { body, belly } = c.colors;
  const m = c.mark;
  const band = bandsFor(c).find(([a, b]) => t >= a && t < b);
  if (band) return band[2];
  let hex = v < -0.35 ? belly : v < -0.05 ? rgb(body).lerp(rgb(belly), 0.5).getHex() : body;
  if (c.pat === 'palette') {
    if ((v > 0.1 && v < 0.75 && t > 0.2) || (t > 0.55 && v > -0.2 && v < 0.4)) hex = m;
    if (t > 0.92) hex = c.colors.fin;
  } else if (c.pat === 'lateral') {
    if (Math.abs(v) < 0.42 && t > 0.2) hex = m;
  } else if (c.pat === 'spots') {
    if (noise(seed, 3.1) > 0.72) hex = m;
  } else if (c.pat === 'mottle') {
    if (noise(seed, 7.7) > 0.56) hex = m;
  }
  if (f.gills ? t >= 0.2 && t < 0.22 || t >= 0.24 && t < 0.26 : t >= 0.27 && t < 0.295) {
    if (Math.abs(v) < 0.8) hex = tint(hex, 0.55); // エラ
  }
  return hex;
}

/** 胴体：模様の境目に合わせた輪切りを、半周ずつずらしてつなぐ（菱形の面になる） */
function facetedBody(c, f) {
  const SEG = 8;
  const stops = ringStops(c, f.gills);
  const pos = [];
  const col = [];
  const vertex = (r, k) => {
    const t = stops[r];
    const a = ((k + (r % 2) * 0.5) / SEG) * Math.PI * 2;
    const p = profile(f, t < 0.16 ? 0.16 * Math.pow(t / 0.16, 0.72) : t); // 頭先を丸くする
    const cy = Math.cos(a);
    const sz = Math.sin(a);
    const pw = f.boxy ? Math.sign(sz) * Math.pow(Math.abs(sz), 0.45) : sz;
    const py = f.boxy ? Math.sign(cy) * Math.pow(Math.abs(cy), 0.45) : cy;
    const bump = 1 + (noise(r + 1, k % SEG) - 0.5) * 0.14; // 面に表情をつける
    return { p: [0.5 - t, (py > 0 ? p.top : p.bot) * py * bump, p.wide * pw * bump], a };
  };
  const tri = (A, B, C, r, seed) => {
    const t = (stops[r] + stops[r + 1]) / 2;
    const v = Math.cos((A.a + B.a + C.a) / 3);
    const c0 = rgb(bodyColor(c, f, t, v, seed));
    for (const q of [A, B, C]) {
      pos.push(...q.p);
      c0.toArray(col, col.length);
    }
  };
  for (let r = 0; r < stops.length - 1; r++) for (let k = 0; k < SEG; k++) {
    const A = vertex(r, k);
    const B = vertex(r, k + 1);
    // 奇数の輪は半周ずれているので、対応する頂点を合わせる
    const C = vertex(r + 1, k + (r % 2 ? 1 : 0));
    const D = vertex(r + 1, k - (r % 2 ? 0 : 1));
    tri(A, B, C, r, r * 17 + k);
    tri(A, C, D, r, r * 17 + k + 40);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** ひれ：根元の線 base(s) から先端 tip(s) まで張った面 */
function fin(base, tip, hex, rays = 10) {
  return grid(rays, 2, (u, v) => {
    const [bx, by, bz] = base(u);
    const [tx, ty, tz] = tip(u);
    return [bx + (tx - bx) * v, by + (ty - by) * v, bz + (tz - bz) * v, hex];
  });
}

/** 黒い縁取りのあるひれ */
function rimFin(base, tip, hex, rays = 10) {
  const rows = [0, 0.5, 0.84, 1];
  const nu = Math.max(3, Math.round(rays * 0.7));
  const pos = [];
  const col = [];
  const point = (i, j) => {
    const u = i / nu;
    const v = rows[j];
    const [bx, by, bz] = base(u);
    const [tx, ty, tz] = tip(u);
    return [bx + (tx - bx) * v, by + (ty - by) * v, bz + (tz - bz) * v];
  };
  const face = (a, b, c0, hexColor) => {
    const k = rgb(hexColor);
    for (const q of [a, b, c0]) {
      pos.push(...q);
      k.toArray(col, col.length);
    }
  };
  for (let j = 0; j < 3; j++) for (let i = 0; i < nu; i++) {
    const h = j === 2 ? RIM : hex;
    const [a, b, c0, d] = [point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1)];
    if ((i + j) % 2) {
      face(a, c0, b, h);
      face(b, c0, d, h);
    } else {
      face(a, c0, d, h);
      face(a, d, b, h);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

function tailFin(f, hex) {
  const H = f.h * f.tailH;
  const x0 = -0.5;
  const shapes = {
    fork: (s) => [-0.17 - Math.abs(s) * 0.03 + (1 - Math.abs(s)) * 0.09, s * 0.62],
    lunate: (s) => [-0.14 - Math.abs(s) * 0.08 + (1 - Math.abs(s)) * 0.12, s * 0.8],
    round: (s) => [-0.15 * Math.sqrt(1 - s * s * 0.8), s * 0.5],
    cut: (s) => [-0.14, s * 0.56],
    hetero: (s) => (s > 0 ? [-0.24 * s - 0.04, s * 0.95] : [-0.1 * -s - 0.04, s * 0.42]),
    lobed: (s) => [-0.17 * (1 - 0.35 * Math.abs(Math.sin(s * 4.7))), s * 0.56],
    clavus: (s) => [-0.05 - 0.03 * Math.cos(s * 9), s * 0.62],
  };
  const shape = shapes[f.tail];
  if (!shape) return null;
  return rimFin((u) => [x0 + 0.01, (u * 2 - 1) * f.h * f.ped * 0.42, 0], (u) => {
    const [dx, dy] = shape(u * 2 - 1);
    return [x0 + dx, dy * H, 0];
  }, hex, 14);
}

/** ひれの付け根の関数を点列にする（部位の印に使う） */
const sampleBase = (fn, n = 10) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

function fishParts(c, f) {
  const parts = [];
  const finC = c.colors.fin;
  const X = (t) => 0.5 - t;
  parts.push(facetedBody(c, f));
  // 背びれ・尻びれ
  if (f.dorsal) {
    const [a, b, hK, sw] = f.dorsal;
    const H = f.h * hK;
    const base = (u) => { const t = a + (b - a) * u; return [X(t), profile(f, t).top * 0.92, 0]; };
    parts.push(tagFin(rimFin(base, (u) => {
      const t = a + (b - a) * u;
      const k = Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)) ** 0.5;
      return [X(t) - sw * 0.2 * (0.4 + u), profile(f, t).top + H * k, 0];
    }, finC, f.crest ? 40 : 12), FIN.DORSAL, sampleBase(base)));
  }
  if (f.anal) {
    const [a, b, hK, sw] = f.anal;
    const H = f.h * hK;
    const base = (u) => { const t = a + (b - a) * u; return [X(t), -profile(f, t).bot * 0.92, 0]; };
    parts.push(tagFin(rimFin(base, (u) => {
      const t = a + (b - a) * u;
      return [X(t) - sw * 0.2, -profile(f, t).bot - H * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)) ** 0.5, 0];
    }, finC), FIN.ANAL, sampleBase(base)));
  }
  const tail = tailFin(f, finC);
  if (tail) parts.push(tagFin(tail, FIN.CAUDAL, sampleBase((u) => [-0.49, (u * 2 - 1) * f.h * f.ped * 0.42, 0])));
  // リュウグウノツカイの冠
  if (f.crest) {
    for (let i = 0; i < 6; i++) {
      const dx = 0.02 + i * 0.012;
      parts.push(fin((u) => [0.44 - i * 0.006 + u * 0.004, f.h * 0.4, 0], (u) => [0.44 - dx * 0.6 + u * 0.004, f.h * (1.6 + i * 0.5), 0], finC, 1));
    }
  }
  // 胸びれ（左右）
  const pl = f.h * f.pect * 1.2;
  const px = X(0.31);
  for (const s of [-1, 1]) {
    const z = s * f.w * 0.44;
    const y = -f.h * 0.12;
    const base = (u) => [px - u * pl * 0.3, y + u * pl * 0.1, z];
    parts.push(tagFin(rimFin(base, (u) => [px - pl * (0.55 + u * 0.4), y - pl * (0.32 - u * 0.5), z + s * pl * 0.55], tint(finC, 1.1), 6), FIN.PAIRED, sampleBase(base, 4)));
  }
  // シュモクザメの頭
  if (f.hammer) {
    parts.push(solid(new THREE.BoxGeometry(0.055, f.h * 0.22, 0.26), c.colors.body, new THREE.Matrix4().makeTranslation(0.47, 0, 0)));
  }
  // 目（白目・虹彩・瞳・光）
  const R = Math.max(f.h * (c.bigEye ? 0.13 : 0.085), 0.0085);
  const eyeT = f.dome ? 0.15 : f.hammer ? 0.03 : 0.16;
  const p = profile(f, eyeT);
  for (const s of [-1, 1]) {
    const ex = f.hammer ? 0.47 : X(eyeT);
    const ey = f.dome ? p.top * 0.9 : f.hammer ? 0 : p.top * 0.32;
    const ez = f.hammer ? s * 0.13 : s * Math.max(p.wide * 0.82, R * 0.4);
    const at = (dx, dy, dz) => new THREE.Matrix4().makeTranslation(ex + dx, ey + dy, ez + dz);
    parts.push(solid(new THREE.SphereGeometry(R, 8, 6), c.iris ?? 0xf0e6c8, at(0, 0, 0)));
    parts.push(solid(new THREE.SphereGeometry(R * 0.82, 7, 5), 0x0c1014, at(0.002, 0, s * R * 0.3)));
    parts.push(solid(new THREE.SphereGeometry(R * 0.2, 5, 4), 0xffffff, at(R * 0.3, R * 0.3, s * R * 0.96)));
  }
  // 口
  const mouth = tint(c.colors.body, 0.42);
  parts.push(fin((u) => [0.5 - u * 0.05, -f.h * 0.03, -f.w * 0.1], (u) => [0.5 - u * 0.05, -f.h * 0.035, f.w * 0.1], mouth, 2));
  return parts;
}

/**
 * クラゲ。c.jelly で種ごとに変える（c.jelly.kind のある種は creatureSoftJelly.js）
 *   height: かさの高さ / stripes: { n, hex } 放射状の縞 / spots: 水玉の色
 *   oral: { n, len, width, hex, club } 口腕（club = 太いこぶ状、無ければひらひらの帯）。frill: true はタコクラゲ型（creatureJellyArms.js）
 *   tents: { n, len, hex } かさの縁の触手 / filaments: { n, len, hex } 口腕から伸びる透明な付属器
 *   streaks: { n, hex } かさの表面に貼る細い放射の筋 / rim: { n, hex } かさの縁の斑（縁弁ごとに1つ）
 *   tufts: { n, len, hex, tip, rim, rimHex } かさの表面（n本）と縁（rim本）に生える短い触手。先は tip の色
 */
function jellyParts(c) {
  const { body, belly, fin: finC } = c.colors;
  const J = c.jelly ?? {};
  const H = J.height ?? 0.3;
  const parts = [];
  const nu = J.stripes ? J.stripes.n * 4 : 24; // 縞は格子4列に1列の細い線
  const bellAt = (u, v) => {
    const a = u * Math.PI * 2;
    const r = 0.5 * Math.sin(v * Math.PI * 0.56) * (1 + Math.sin(a * 8) * 0.03 * v);
    return [Math.cos(a) * r, H * Math.cos(v * Math.PI * 0.56), Math.sin(a) * r];
  };
  parts.push(grid(nu, 8, (u, v) => {
    const a = u * Math.PI * 2;
    let hex = body;
    if (!J.stripes && !J.spots && Math.abs(v - 0.3) < 0.1 && Math.cos(a * 4) > 0.3) hex = belly; // ミズクラゲの四つ葉の胃腔
    if (J.stripes && v > 0.1 && Math.round(u * nu) % 4 === 0) hex = J.stripes.hex;
    return [...bellAt(u, v), hex];
  }));
  parts.push(...bellMarks(J, bellAt, grid));
  if (J.spots) {
    // 白い水玉：かさの表面に貼りつく小さな円盤
    for (let i = 0; i < 46; i++) {
      const u = (i * 0.618) % 1;
      const v = 0.12 + ((i * 0.37) % 1) * 0.8;
      const p = new THREE.Vector3(...bellAt(u, v));
      const n = new THREE.Vector3(p.x, p.y / Math.max(0.2, H * 2), p.z).normalize();
      const m = new THREE.Matrix4().compose(p.addScaledVector(n, 0.004), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), new THREE.Vector3(1, 0.15, 1));
      parts.push(solid(new THREE.CylinderGeometry(0.03 + (i % 3) * 0.008, 0.03 + (i % 3) * 0.008, 0.02, 8), J.spots, m));
    }
  }
  if (J.tufts) {
    const T = J.tufts;
    const tuft = (u, v, len, hex) => {
      const [x, y, z] = bellAt(u, v);
      const a = u * Math.PI * 2;
      return grid(2, 4, (s, t) => {
        const out = t * len;
        const w = (s - 0.5) * 0.03;
        return [x + Math.cos(a) * out * 0.8 - Math.sin(a) * w, y + out * 0.3 - out * out * 4, z + Math.sin(a) * out * 0.8 + Math.cos(a) * w, t > 0.5 ? T.tip : hex];
      });
    };
    const cols = J.stripes?.n ?? 16;
    for (let i = 0; i < T.n; i++) parts.push(tuft(Math.floor(((i * 0.618) % 1) * cols) / cols, 0.4 + ((i * 0.37) % 1) * 0.5, T.len, T.hex));
    for (let i = 0; i < (T.rim ?? 0); i++) parts.push(tuft(i / T.rim, 1, T.len * 1.3, T.rimHex ?? T.hex));
  }
  const tents = J.tents ?? (J.oral ? null : { n: 12, len: 0.75, hex: finC });
  if (tents) {
    for (let i = 0; i < tents.n; i++) {
      const a = (i / tents.n) * Math.PI * 2;
      parts.push(grid(2, 10, (u, v) => {
        const r = 0.46 - v * 0.1;
        const sway = Math.sin(v * 7 + i) * 0.04 * v;
        return [Math.cos(a) * r + sway + (u - 0.5) * 0.015, 0.02 - v * tents.len, Math.sin(a) * r + (u - 0.5) * 0.015, tents.hex];
      }));
    }
  }
  const oral = J.oral;
  if (oral?.frill) parts.push(...frillArms(oral, grid));
  else if (oral) {
    for (let i = 0; i < oral.n; i++) {
      const a = (i / oral.n) * Math.PI * 2 + 0.3;
      const r0 = oral.club ? 0.12 : 0.06;
      if (oral.club) {
        // 太いこぶ状の口腕（根元は細く、先が太い房になる）
        parts.push(grid(6, 8, (u, v) => {
          const t = u * Math.PI * 2;
          const w = oral.width * (0.45 + 0.55 * Math.sin(Math.min(1, v * 1.3) * Math.PI * 0.5)) * (v > 0.95 ? 0.4 : 1);
          const cx = Math.cos(a) * (r0 + v * 0.05);
          const cz = Math.sin(a) * (r0 + v * 0.05);
          const lumpy = 1 + 0.18 * Math.sin(v * 23 + t * 3);
          return [cx + Math.cos(t) * w * lumpy, 0.02 - v * oral.len, cz + Math.sin(t) * w * lumpy, v < 0.35 ? body : oral.hex];
        }));
      } else {
        // ひらひらと長く垂れる帯状の口腕
        parts.push(grid(3, 14, (u, v) => {
          const wave = Math.sin(v * 9 + i * 1.7) * 0.07 * v;
          const w = oral.width * (1 - v * 0.6) * (0.6 + 0.4 * Math.sin(v * 31) ** 2);
          const nx = -Math.sin(a), nz = Math.cos(a);
          return [Math.cos(a) * r0 + wave * nx + (u - 0.5) * w * nx, 0.02 - v * oral.len, Math.sin(a) * r0 + wave * nz + (u - 0.5) * w * nz, oral.hex];
        }));
      }
    }
  }
  const fil = J.filaments;
  if (fil) {
    for (let i = 0; i < fil.n; i++) {
      const a = (i / fil.n) * Math.PI * 2 + 0.6;
      parts.push(grid(2, 8, (u, v) => {
        const r = 0.13 + v * 0.06;
        const w = 0.045 * (1 - v * 0.5);
        return [Math.cos(a) * r + (u - 0.5) * w, -0.15 - v * fil.len, Math.sin(a) * r + (u - 0.5) * w * 0.4, v > 0.92 ? 0xf6f2ea : fil.hex];
      }));
    }
  }
  return { parts, mode: 2, opacity: J.opacity ?? 0.82 };
}

/** クラゲ・クリオネ・イカ・エイ（ほかは creatureSoft.js） */
export function softParts(c) {
  if (c.make) return c.make(); // 幼体（breeding/juvenile/）：組み立てを種のデータに載せて渡す
  const extra = extraSoftParts(c, { grid, fin, solid, tint });
  if (extra) return extra;
  const { body, belly, fin: finC } = c.colors;
  const parts = [];
  if (c.form === 'jelly') return jellyKindParts(c, { grid, fin, solid, tint }) ?? jellyParts(c);
  if (c.form === 'clione') {
    parts.push(grid(10, 12, (u, v) => {
      const a = u * Math.PI * 2;
      const r = 0.2 * Math.sin(Math.PI * Math.pow(v, 0.7)) ** 0.8;
      return [Math.cos(a) * r, 0.5 - v, Math.sin(a) * r, v > 0.24 && v < 0.5 && r > 0.1 ? belly : body];
    }));
    for (const s of [-1, 1]) {
      parts.push(fin((u) => [s * 0.14, 0.2 - u * 0.12, 0], (u) => [s * 0.5, 0.26 - u * 0.2, Math.sin(u * 3) * 0.05], finC, 5));
    }
    return { parts, mode: 1, opacity: 0.86 };
  }
  if (c.form === 'squid') {
    // 外套膜は尾側(+X)を前に泳ぐ
    parts.push(grid(10, 16, (u, v) => {
      const a = u * Math.PI * 2;
      const r = 0.075 * Math.pow(Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.5), 0.7);
      return [0.5 - v * 0.46, Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) < -0.2 ? belly : body];
    }));
    for (const s of [-1, 1]) parts.push(fin((u) => [0.5 - u * 0.12, 0, s * 0.02], (u) => [0.46 - u * 0.1, 0, s * 0.13 * Math.sin(u * Math.PI)], finC, 5));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const len = i % 5 === 0 ? 0.5 : 0.28; // 2本の触腕は長い
      parts.push(grid(3, 8, (u, v) => {
        const r = 0.05 + v * 0.03;
        const w = 0.012 * (1 - v * 0.7);
        const ta = a + (u - 0.5) * 1.2;
        return [0.04 - v * len, Math.cos(ta) * (r * 0.8) * (1 + (w / r)), Math.sin(ta) * (r * 0.8), v > 0.2 ? finC : belly];
      }));
    }
    for (const s of [-1, 1]) parts.push(solid(new THREE.SphereGeometry(0.03, 8, 6), 0x101014, new THREE.Matrix4().makeTranslation(0.06, 0.03, s * 0.06)));
    return { parts, mode: 0 };
  }
  // エイ：背面と腹面の2枚の翼、頭鰭、細い尾
  const outline = (v) => 0.95 * Math.pow(Math.sin(Math.pow(Math.min(1, v), 0.8) * Math.PI), 1.5); // 三角形の大きな胸びれ
  for (const side of [1, -1]) {
    parts.push(grid(12, 12, (u, v) => {
      const z = (u * 2 - 1) * outline(v);
      const dome = 0.06 * Math.exp(-((z / 0.2) ** 2)) * Math.sin(v * Math.PI);
      const shoulder = v > 0.2 && v < 0.5 && Math.abs(Math.abs(z) - 0.3) < 0.1;
      const hex = side > 0 ? (shoulder ? belly : Math.abs(z) > 0.6 ? finC : body) : belly;
      return [0.42 - v * 0.8 - Math.abs(z) * 0.3, side * dome, z, hex];
    }));
  }
  for (const s of [-1, 1]) {
    parts.push(fin((u) => [0.42, 0, s * (0.06 + u * 0.03)], (u) => [0.56, -0.02, s * (0.07 + u * 0.03)], finC, 2));
    parts.push(solid(new THREE.SphereGeometry(0.018, 6, 4), 0x0d1014, new THREE.Matrix4().makeTranslation(0.4, 0.02, s * 0.11)));
  }
  parts.push(fin((u) => [-0.36, 0.006, (u - 0.5) * 0.03], (u) => [-0.95, 0.006, (u - 0.5) * 0.004], finC, 2));
  return { parts, mode: 1 };
}

export const VERT_DECL = 'uniform float uTime;\n#ifdef SWIM_FISH\nconst float uMode = 0.0;\n#else\nuniform float uMode;\n#endif\nuniform float uWave;\nuniform vec4 uSwimA;\nuniform vec4 uSwimB;\nuniform vec4 uSwimC;\nuniform float uBend;\nuniform float uArch;\nuniform float uKick;\nuniform vec4 uPose;\n#ifdef JELLY\nuniform vec4 uJelly;\n#endif\n#ifdef HAS_FEET\nuniform vec3 uFeet[4];\n#endif\n#ifdef HAS_WING\nuniform vec4 uWing;\n#endif\nattribute float aFin;\nattribute float aFinT;\n#ifdef HAS_POSE_A\nattribute vec3 aPoseA;\n#else\nconst vec3 aPoseA = vec3(0.0);\n#endif\n#ifdef HAS_POSE_B\nattribute vec3 aPoseB;\n#else\nconst vec3 aPoseB = vec3(0.0);\n#endif\n#include <common>';
/**
 * 形に合わせたシェーダーの切り替え（材質の defines）。形に無い頂点属性を宣言したまま描くと、Android の一部の端末で
 * 不定の値が読まれ、頂点が遠くへ飛んで帯になる。持っている属性だけを宣言し、魚（mode 0）では使わない分岐も取り除く
 */
export const swimDefines = (g, mode) => ({ ...(mode < 0.5 && { SWIM_FISH: 1 }), ...(mode === 2 && { JELLY: 1 }), ...(g.attributes.aPoseA && { HAS_POSE_A: 1 }), ...(g.attributes.aPoseB && { HAS_POSE_B: 1 }), ...(mode > 9.5 && { HAS_FEET: 1 }), ...(mode === POSE_MODE.flyer && { HAS_WING: 1 }) });
export const VERT_BODY = `#include <begin_vertex>
if (uMode < 0.5) {
  // 魚：泳法ごとに、体の波（頭→尾へ進む）・尾びれ・背びれと尻びれ・胸びれを別々に動かす（swimStyles.js）
  float ph = uTime * 6.2832 * uSwimA.x;
  float x = position.x;
  float amp = uSwimA.z * uKick * (1.0 - smoothstep(-0.5, max(uSwimA.y, -0.499), x)); // 両端が同じ smoothstep は値が決まらない
  transformed.z += sin(ph - (0.5 - x) * 6.2832 * uSwimA.w) * amp;
  // 旋回：頭の後ろから尾へ、体を旋回の内側へ C 字に曲げる（lifeTurn.js）
  float sb = max(0.0, 0.25 - x);
  transformed.z += uBend * sb * sb;
  if (aFin > 2.5 && aFin < 3.5) {
    // 尾びれ：体の波より少し遅れて、先ほど大きく振る
    transformed.z += sin(ph - 1.2) * uSwimB.x * uKick * aFinT;
  } else if (aFin > 0.5 && aFin < 2.5) {
    // 背びれ・尻びれ：波を流す（モンガラ・リュウグウノツカイ）か、同じ側へそろえて羽ばたく（マンボウ・シーラカンス）
    if (uSwimB.z < 0.5) transformed.z += sin(ph - (0.5 - x) * 6.2832 * uSwimB.w) * uSwimB.y * aFinT;
    else transformed.z += sin(ph) * uSwimB.y * aFinT;
  } else if (aFin > 3.5) {
    // 胸びれ・腹びれ：前後に漕ぐ／上下に羽ばたく（ベラ型）／左右交互に漕ぐ（シーラカンス）
    // 腹びれ（aFin 5）は姿勢を保つ小さな動きだけ（胸びれの uSwimC.w 倍。シーラカンスは胸びれと同じく大きく漕ぐ）
    float side = position.z < 0.0 ? -1.0 : 1.0;
    float pa = aFin > 4.5 ? uSwimC.x * uSwimC.w : uSwimC.x;
    float pp = ph * uSwimC.z + (uSwimC.y > 1.5 && uSwimC.y < 2.5 && side > 0.0 ? 3.1416 : 0.0) + (aFin > 4.5 ? 1.6 : 0.0);
    if (uSwimC.y > 3.5) {
      // オキアミ：腹肢を前後に漕ぐ。後ろの対から前へ順に打つ（戻すときは少したたむ）
      float mp = pp - x * uSwimB.w * 6.2832;
      transformed.x += sin(mp) * pa * aFinT;
      transformed.y += max(0.0, cos(mp)) * pa * 0.4 * aFinT;
    } else if (uSwimC.y > 2.5) {
      // ギンザメ・イカ：上下の羽ばたきが、ひれの前の縁から後ろの縁へ波になって流れる
      transformed.y += sin(pp + x * uSwimB.w * 6.2832) * pa * aFinT;
    } else if (uSwimC.y > 0.5 && uSwimC.y < 1.5) {
      transformed.y += sin(pp) * pa * aFinT;
      transformed.z += cos(pp) * pa * 0.35 * aFinT * side;
    } else {
      transformed.x += sin(pp) * pa * aFinT;
      transformed.z += cos(pp) * pa * 0.5 * aFinT * side;
    }
  }
  // 着底の姿勢（尾を丸め込む魚だけ。creatureSoftLumpRest.js）：途中の形 A を通って B へ
  if (uPose.x > 0.0) transformed += aPoseA * (4.0 * uPose.x * (1.0 - uPose.x)) + aPoseB * (uPose.x * (2.0 * uPose.x - 1.0));
} else if (uMode < 1.5) {
  transformed.y += sin(uTime * 2.2 + position.x * 2.0) * 0.5 * abs(position.z) * abs(position.z) * 1.4;
} else if (uMode < 2.5) {
#ifdef JELLY
  // クラゲ（動きは lifeJelly.js）：uJelly は傘の縁の高さ・頂の高さ・触手の長さ・触手を縮めた割合。uPose は xz 触手を曲げる向きと曲率・y なびきの強さ・w 拍動の位相のずれ
  // 傘：3割の時間ですばやくすぼめ、残りでゆっくり開く。頂はほとんど動かず縁ほど大きく、縁と触手へは少し遅れて伝わる
  float jd = max(0.0, uJelly.x - position.y);
  float jw = clamp((uJelly.y - position.y) / max(0.05, uJelly.y - uJelly.x), 0.0, 1.0);
  float jq = fract(uTime * 0.7957747 + uPose.w + 1.0 - 0.05 * jw - 0.16 * min(jd, 2.0));
  float js = jq < 0.3 ? smoothstep(0.0, 0.3, jq) : 1.0 - smoothstep(0.3, 1.0, jq);
  transformed.xz *= 1.05 - (0.03 + 0.25 * jw * jw) * js * exp(-1.4 * jd);
  transformed.y += max(0.0, position.y - uJelly.x) * (0.2 * js - 0.05);
  // 縁のひらひら
  transformed.y += uPose.y * 0.022 * jw * jw * exp(-4.0 * jd) * sin(uTime * 2.3 + position.x * 7.0 - position.z * 6.0);
  // 触手・口腕：根もとから先へ、遅れながらなびく
  float ja = uPose.y * 0.075 * smoothstep(0.0, 0.9, jd) * (1.0 + 0.35 * min(jd, 2.0));
  transformed.y += jd * uJelly.w;
  transformed.x += ja * (sin(uTime * 1.7 - jd * 4.2 + position.z * 3.0) + 0.45 * sin(uTime * 2.9 - jd * 7.5 + position.x * 5.0));
  transformed.z += ja * (cos(uTime * 1.5 - jd * 3.8 + position.x * 3.4) + 0.45 * sin(uTime * 2.6 - jd * 8.1 - position.z * 5.0));
  // 進む向きの反対へ、弓なりに曲がる（長さは変えない）
  float jk = length(uPose.xz);
  if (jk > 0.0001 && jd > 0.0) {
    float jl = jd * (1.0 - uJelly.w);
    float jt = jk * jl;
    transformed.xz += uPose.xz / jk * (1.0 - cos(jt)) / jk;
    transformed.y += jl - sin(jt) / jk;
  }
#endif
} else if (uMode < 3.5) {
  // 両生類・爬虫類（lifeHerp.js）：体の波（頭→尾）・尾の先を振る・首と尾の曲がり・脚の踏み出し。ほかの底の生き物は値が 0 なので動かない
  float bx = position.x;
  transformed.z += sin(bx * 6.2832 + uPose.w) * uPose.x * (1.15 - smoothstep(-0.5, 0.4, bx));
#ifdef HAS_POSE_B
  // カワウソ（mammalSwim.js）：uPose.y で脚をたたんだ泳ぐ姿勢へ。体と尾を上下にくねらせる
  transformed += aPoseB * uPose.y;
  transformed.y += sin(uTime * 7.0 + bx * 6.5) * uPose.y * mix(0.055, 0.012, smoothstep(-0.5, 0.15, bx));
#else
  transformed.z += sin(uTime * 7.0 + bx * 9.0) * uPose.y * (1.0 - smoothstep(-0.45, -0.1, bx));
#endif
  float hb = max(0.0, bx - 0.28);
  float tb = max(0.0, -0.05 - bx);
  transformed.z += uBend * (hb * hb + 0.4 * tb * tb);
  if (aFin > 6.5) {
    // 地面にある間は後ろへ、戻す間は持ち上げて前へ
    float gp = uPose.w + (aFin > 7.5 ? 3.1416 : 0.0);
    transformed.x += sin(gp) * 0.5 * aFinT * uPose.z;
    transformed.y += max(0.0, cos(gp)) * 0.3 * aFinT * uPose.z;
  }
} else if (uMode > 3.5 && uMode < 4.5) {
  // ウミガメ：甲羅より外側に張り出した前びれだけを羽ばたかせる
  float wing = max(0.0, abs(position.z) - 0.3) * smoothstep(-0.05, 0.12, position.x);
  if (aFin > 5.5) {
    // 組み立てのオサガメ（creatureSoftLeatherback.js）：前びれを付け根を軸に打つ。aFinT は付け根からの距離で、先ほど少し遅れる
    float fa = sin(uTime * 1.8 - aFinT * 1.6) * 0.5;
    transformed.y += aFinT * sin(fa);
    transformed.z -= (position.z < 0.0 ? -1.0 : 1.0) * aFinT * (1.0 - cos(fa));
    wing = 0.0;
  }
  transformed.y += sin(uTime * 1.8) * wing * 0.75;
  transformed.y += sin(uTime * 1.8 - 1.2) * 0.012;
} else if (uMode > 4.5 && uMode < 5.5) {
  // イルカ・クジラ：体を上下にうねらせ、尾びれで水をかく
  float amp = (1.0 - smoothstep(-0.5, 0.15, position.x));
  transformed.y += sin(position.x * 4.0 + uTime * 6.0) * 0.06 * uKick * amp; // 尾びれは約1回/秒（イルカの巡航 0.5〜2.9回/秒）
#ifdef HAS_FEET
} else if (uMode > 9.5) {
  // 四つ足（ホッキョクグマ）：足を床の1点に置いたまま体を動かす（lifeStep.js）。uFeet は 左前・右前・左後ろ・右後ろの足のずれ
  transformed += aPoseA * uPose.x;
  // 曲がるときは、首と頭が先に内側を向き、腰がついてくる
  float hb = max(0.0, position.x);
  float tb = max(0.0, -0.1 - position.x);
  transformed.z += (uBend * hb * hb + uBend * 0.5 * tb * tb) * smoothstep(0.1, 0.3, position.y);
  if (aFin > 6.5) {
    int leg = (position.x > -0.1 ? 0 : 2) + (position.z < 0.0 ? 0 : 1);
    vec3 ft = uFeet[leg];
    transformed.xz += ft.xz * aFinT;
    transformed.x += ft.y * 2.2 * aFinT * (1.0 - aFinT); // 上げる間は、ひじ・ひざを曲げて前へ出す
    transformed.y += ft.y * aFinT * aFinT;
  }
#endif
} else if (uMode > 8.5) {
  // メンダコ（creatureSoftMendako.js）：uPose.x で傘を鐘の形にすぼめ（lifeDrift.js）、耳のようなひれを付け根から上下に振る
  transformed += aPoseA * uPose.x;
  if (aFin > 5.5) {
    float fa = sin(uTime * 12.0 - aFinT * 6.0) * 0.55;
    transformed.y += aFinT * sin(fa);
    transformed.z -= (position.z < 0.0 ? -1.0 : 1.0) * aFinT * (1.0 - cos(fa));
  }
} else if (uMode > 5.5) {
#ifdef HAS_WING
  // 飛ぶ鳥（creatureBirdWing.js。動きは lifeFly.js）：翼を肩と手首の2か所で上げ下げし、たたむ。uWing（肩の横・高さ、腕の長さ、手首の前後）・uPose（肩の角度・手首の角度・たたむ割合）
  if (aFin > 5.5) {
    float ws = position.z < 0.0 ? -1.0 : 1.0;
    float wd = abs(position.z) - uWing.x;
    float wx = position.x - uWing.w;
    float wa = uPose.z * 1.35 * aFinT;
    float wo = wd - uWing.z;
    transformed.x = mix(position.x, uWing.w + wx * cos(wa) - wo * sin(wa), step(0.001, aFinT));
    if (aFinT > 0.001) wd = uWing.z + wo * cos(wa) + wx * sin(wa) * 0.35;
    wd = wd > 0.0 ? (min(wd, uWing.z) * (1.0 - 0.78 * uPose.z) + max(wd - uWing.z, 0.0)) : wd;
    float wm = uWing.z * (1.0 - 0.78 * uPose.z);
    float w1 = clamp(wd, 0.0, wm);
    float w2 = max(wd - wm, 0.0);
    float wy = position.y - uWing.y;
    transformed.y = uWing.y + wy + sin(uPose.x) * w1 + sin(uPose.x + uPose.y) * w2;
    transformed.z = ws * (uWing.x + min(wd, 0.0) + cos(uPose.x) * w1 + cos(uPose.x + uPose.y) * w2);
  }
#else
  // 半陸生（ペンギン 6・水鳥 7・ラッコ 8）：姿勢を混ぜ、翼・脚・後ろ足を動かす（creaturePose.js。動きは lifeDiver.js・lifeWade.js・lifeRaft.js）
  transformed += aPoseA * uPose.x + aPoseB * uPose.y;
  float side = position.z < 0.0 ? -1.0 : 1.0;
  if (aFin > 6.5) {
    // 脚：左右交互に踏み出す。地面にある間は後ろへ、戻す間は持ち上げてかかとを曲げる
    float gp = uPose.w + (aFin > 7.5 ? 3.1416 : 0.0);
    float amp = uPose.z * (uMode < 6.5 ? 1.0 - uPose.x : 1.0);
    float sw = max(0.0, cos(gp));
    if (uMode > 7.1 && uMode < 7.4) transformed.z += sin(gp) * 0.5 * aFinT * amp; // 横歩きのカニ：足を左右へ踏み出す
    else transformed.x += (sin(gp) * 0.5 * aFinT - sw * 2.0 * aFinT * (1.0 - aFinT)) * amp;
    transformed.y += sw * 0.4 * aFinT * amp;
  } else if (aFin > 5.5) {
    // 翼（フリッパー）：泳ぐ姿勢のとき、左右をそろえて背と腹の側へ打つ。先ほど少し遅れてしなる
    float fa = uPose.z * uPose.x * sin(uPose.w - aFinT * 2.5);
    transformed.x += aFinT * sin(fa);
    transformed.z -= side * aFinT * (1.0 - cos(fa));
  } else if (uMode > 7.5) {
    // ラッコ：後ろ足と尾を上下に振って泳ぐ
    transformed.y += sin(position.x * 5.0 + uPose.w) * uPose.z * (1.0 - smoothstep(-0.5, 0.15, position.x));
  }
#endif
}
if (uArch != 0.0 && (uMode < 1.5 || (uMode > 4.5 && uMode < 5.5))) {
  // 上下の向きを変えているあいだ、体を軌道に沿って弓なりにする（背骨を y = -uArch·x² に。断面は背骨に垂直のまま。lifeTurn.js）
  transformed.x += transformed.y * 2.0 * uArch * position.x;
  transformed.y -= uArch * position.x * position.x;
}`;

/**
 * 種類ごとの形（ジオメトリ）。同じ種類の個体はすべてこれを共有する（メモリと作る時間を種類数ぶんにする）。
 * 写真から模様を細かく写した種は、離れて見るとき用の粗い形（lite）も持つ。
 */
const SHAPES = new Map();
/** 形と色（variant：アルビノ・変色個体は部品の色を変えてから陰影を焼き込む） */
export function shapeOf(c, variant = null) {
  variant ??= c.look ?? null; // 配布コードの限定種：base の形を look の色で
  const key = variant ? `${c.id}|${variant}` : c.id;
  let s = SHAPES.get(key);
  if (s) return s;
  const f = c.make || c.kind === 'salamander' || c.kind === 'catfish' || c.kind === 'dango' || c.kind === 'chaunax' || c.kind === 'akagutsu' || c.kind === 'megamouth' || c.kind === 'iguana' || RELIEF[c.id] || hasBatch(c) ? null : FORMS[c.form]; // オオサンショウウオ（体形 eel）・メコンオオナマズ（cod）・サクラダンゴウオ（lump）は、組み立てで作る
  const make = (a) => {
    const { parts, mode = 0, opacity = 1, rest = 0, wing = null } = a ? { parts: tracedParts(c, a), mode: a.mode ?? 0, opacity: a.opacity ?? 1 } : f ? { parts: fishParts(c, f) } : softParts(c);
    const real = morphOf(c.id, variant); // 実在の変色個体・品種（src/morphs/）
    if (real) applyMorph(parts, real, a?.eye);
    else if (variant) parts.forEach((g) => !g.userData.glow && recolorPart(g, variant));
    const merge = (list) => {
      ensurePose(list);
      const geo = mergeGeometries(list.map((g) => {
        g.deleteAttribute('uv');
        g.deleteAttribute('normal');
        return ensureFinAttrs(g);
      }), false);
      bakeFacets(geo, Boolean(a?.cells) || list.some((g) => g.userData.photo), list.every((g) => g.userData.wound), Boolean(real)); // photo：写真から決めた色の部品（輪切り式のウミウシ）は色相を動かさない
      geo.userData.shared = true;
      return geo;
    };
    const clear = parts.filter((g) => g.userData.clear); // ひれの透ける膜（userData.opacity で透け具合を変えられる。既定 0.38）
    const clearAlpha = clear.find((g) => g.userData.opacity)?.userData.opacity ?? 0.38;
    const glow = parts.filter((g) => g.userData.glow); // 発光器
    const geo = merge(parts.filter((g) => !g.userData.clear && !g.userData.glow));
    const clearGeo = clear.length ? merge(clear) : null;
    const glowGeo = glow.length ? merge(glow) : null;
    parts.forEach((g) => g.dispose());
    return { geo, clearGeo, clearAlpha, glowGeo, mode, opacity, rest, wing };
  };
  const aid = ANATOMY[c.id] ? c.id : c.base ?? c.id;
  s = make(ANATOMY[aid]);
  const lite = ANATOMY[`${aid}__lite`];
  if (lite) s.lite = make(lite);
  s.wave = f?.wave ?? 1;
  if (s.mode === 2) s.jelly = jellySpan(s);
  SHAPES.set(key, s);
  return s;
}

/** クラゲの傘の縁と頂の高さ、触手の長さ（縁から下。傘の直径が1）。傘が透ける部品に分かれている種は、傘の面の下の端を縁とする */
function jellySpan({ geo, clearGeo }) {
  let [rim, apex, low] = [clearGeo ? 0.5 : 0, -1, 0];
  for (const g of [clearGeo, geo]) {
    if (!g) continue;
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      apex = Math.max(apex, y);
      low = Math.min(low, y);
      if (g === clearGeo && y < rim && Math.hypot(p.getX(i), p.getZ(i)) > 0.35) rim = y;
    }
  }
  return { rim, apex, tail: Math.max(0.1, rim - low) };
}

/** 体（透けるひれ・発光器を除く）の外接箱。全長1にそろえた寸法で、頭が +x。水槽の当たり判定の大きさに使う（lifeAvoid.js） */
export function bodyBox(c, variant = null) {
  const g = shapeOf(c, variant).geo;
  if (!g.boundingBox) g.computeBoundingBox();
  return g.boundingBox;
}

/** 詳しい形に切り替える距離（体長の何倍まで近づいたら） */
const DETAIL_RANGE = 14;

/** c.len に拡大した生物を作る。fish.userData.uni.uTime を進めると泳ぐ。形は種類ごとに共有する */
export function buildCreature(c, variant = null) {
  const root = new THREE.Group();
  root.userData.creature = c.id;
  if (variant) root.userData.variant = variant;
  const shape = shapeOf(c, variant);
  if (shape.jelly) root.userData.jelly = shape.jelly;
  const { geo, clearGeo, glowGeo, mode, opacity } = shape;
  const sw = swimOf(c);
  // 水紋の uniform（uCauOn など）：水槽に入れたら、その水槽のものに差し替える（tankLife.js）
  const uni = { uTime: { value: 0 }, uGlow: { value: 1 }, uMode: { value: mode }, uBend: { value: 0 }, uArch: { value: 0 }, uKick: { value: 1 }, uPose: { value: new THREE.Vector4(shape.rest) }, ...(shape.jelly && { uJelly: { value: new THREE.Vector4(shape.jelly.rim, shape.jelly.apex, shape.jelly.tail, 0) } }), ...(mode > 9.5 && { uFeet: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) } }), ...(shape.wing && { uWing: { value: new THREE.Vector4(...shape.wing) } }), uWave: { value: shape.wave }, uSwimA: { value: new THREE.Vector4(...sw.a) }, uSwimB: { value: new THREE.Vector4(...sw.b) }, uSwimC: { value: new THREE.Vector4(...sw.c) }, ...causticUniforms(0) };
  // 色は焼き込み済みなので、館内の照明に左右されない
  const addMesh = (g, alpha, parent = root) => {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: shape.wing ? THREE.FrontSide : THREE.DoubleSide /* 広げた翼は、同じ位置に上の面と下の面がある */, transparent: alpha < 1, opacity: alpha, depthWrite: alpha >= 1 });
    mat.defines = swimDefines(g, mode);
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uni);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', VERT_DECL).replace('#include <begin_vertex>', VERT_BODY);
      addCaustics(shader, uni); // 水槽の中では体に水紋が映る
    };
    mat.customProgramCacheKey = () => 'creature-swim-cau';
    const mesh = new THREE.Mesh(g, mat);
    mesh.scale.setScalar(c.len);
    mesh.raycast = () => {};
    parent.add(mesh);
  };
  if (shape.lite) {
    // 近くでは詳しい形、離れたら粗い形（距離は体長に合わせる。水槽で縮めた分は描画時の大きさで判定される）
    const near = new THREE.Group();
    const far = new THREE.Group();
    addMesh(geo, opacity, near);
    if (clearGeo) addMesh(clearGeo, shape.clearAlpha, near);
    addMesh(shape.lite.geo, shape.lite.opacity, far);
    if (shape.lite.clearGeo) addMesh(shape.lite.clearGeo, shape.lite.clearAlpha, far);
    const lod = new THREE.LOD();
    lod.addLevel(near, 0);
    lod.addLevel(far, c.len * DETAIL_RANGE);
    lod.userData.detailRange = c.len * DETAIL_RANGE;
    root.add(lod);
    root.userData.lod = lod;
  } else {
    addMesh(geo, opacity);
    if (clearGeo) addMesh(clearGeo, shape.clearAlpha);
  }
  if (glowGeo) {
    // 発光器：体と一緒に泳ぎ（同じ頂点シェーダー）、色を足して光らせる。uGlow（0〜1）で明るさを変える
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    mat.defines = swimDefines(glowGeo, mode);
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uni);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', VERT_DECL).replace('#include <begin_vertex>', VERT_BODY);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', 'uniform float uGlow;\n#include <common>').replace('#include <dithering_fragment>', 'gl_FragColor.rgb *= uGlow;\n#include <dithering_fragment>');
    };
    mat.customProgramCacheKey = () => 'creature-glow';
    const mesh = new THREE.Mesh(glowGeo, mat);
    mesh.scale.setScalar(c.len);
    mesh.raycast = () => {};
    mesh.renderOrder = 2;
    root.add(mesh);
    root.userData.glows = true;
  }
  root.userData.uni = uni;
  return root;
}
