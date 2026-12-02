import * as THREE from 'three';
import { at, rod, mix, lump, spine, onSpine, body, patch, plate, basis } from './creatureKit.js';

/**
 * 海獣・鳥（c.kind で選ぶ）。y=0 が足の裏（ラッコは水面）、+X が頭の向き。
 *   penguin ペンギン：立ち姿。種ごとの違いは PENGUINS（顔の帯・胸の帯・耳の斑・くちばし）
 *   otter   ラッコ：仰向けで水面に浮く。前足を胸に、後ろ足を水面から出す
 *   wader   ハシビロコウ・フラミンゴ：長い脚で立つ。種ごとの違いは WADERS
 */
const BLACK = 0x0c1014;
const WHITE = 0xf4f4f0;

/**
 * ペンギンの種ごとの形と模様。高さを1にした値。
 *   pts・r：体の芯（足もと → 頭のてっぺん）と半径 [前後, 左右]
 *   face：顔の模様（adelie 白い目の輪、humboldt 白い帯と胸の黒い帯、emperor 耳の黄色い斑）
 *   beak：[長さ, 太さ, 下へ曲がる量, 色, 先の色]、feet：足の色、tail：尾の長さ
 */
const PENGUINS = {
  // アデリー：頭からのど元まで黒く、白い目の輪。くちばしは短く、ほとんど羽毛に覆われる。尾は長い
  adelie: {
    pts: [[-0.02, 0.05], [0, 0.2], [0.03, 0.42], [0.07, 0.6], [0.11, 0.72], [0.15, 0.8], [0.19, 0.86], [0.2, 0.9]],
    r: [[0.12, 0.11], [0.19, 0.17], [0.2, 0.18], [0.16, 0.145], [0.115, 0.1], [0.1, 0.09], [0.085, 0.08], [0.03, 0.03]],
    face: 'adelie', throat: 0.7, beak: [0.07, 0.022, 0.01, 0x3a2420, 0x1a1414], feet: 0xe8b0a0, tail: 0.13,
  },
  // フンボルト：目の上から頭の脇を回ってのどへ下りる白い帯、胸に黒い帯が1本、腹に黒い点。くちばしの付け根は桃色の裸の皮膚
  humboldt: {
    pts: [[-0.01, 0.05], [0, 0.2], [0.02, 0.42], [0.05, 0.6], [0.08, 0.72], [0.11, 0.8], [0.14, 0.87], [0.15, 0.91]],
    r: [[0.13, 0.12], [0.2, 0.18], [0.21, 0.19], [0.17, 0.155], [0.12, 0.11], [0.105, 0.095], [0.09, 0.085], [0.03, 0.03]],
    face: 'humboldt', throat: 0.68, beak: [0.1, 0.022, 0.02, 0x1a1a1e, 0x1a1a1e], feet: 0x2a2a2e, tail: 0.06,
  },
  // コウテイ：細長く、頭が小さい。耳の黄色い斑が胸の上で淡い黄色に溶ける。背は青灰色。くちばしは長く下へ曲がり、下の嘴に橙の帯
  emperorpenguin: {
    pts: [[0, 0.04], [0, 0.2], [0.01, 0.45], [0.03, 0.66], [0.06, 0.78], [0.09, 0.86], [0.12, 0.92], [0.13, 0.95]],
    r: [[0.11, 0.1], [0.16, 0.14], [0.165, 0.15], [0.13, 0.12], [0.09, 0.085], [0.075, 0.07], [0.065, 0.06], [0.025, 0.025]],
    face: 'emperor', throat: 0.66, beak: [0.13, 0.016, 0.03, 0x1a1a1e, 0x1a1a1e], feet: 0x1a1a1e, tail: 0.06,
  },
};

function penguin(c, { solid }) {
  const P = PENGUINS[c.id] ?? PENGUINS.adelie;
  const back = c.colors.body;
  const front = c.colors.belly;
  const N = 12;
  const sp = spine(P.pts.map(([x, y]) => [x, y, 0]), P.r, 17);
  const parts = [];
  const yellow = 0xf8d040;
  parts.push(body(sp, (j, i, t) => {
    const k = Math.min(i, N - i); // 0 背 … 6 腹
    const fr = k >= (P.face === 'humboldt' ? 4 : 3); // 腹の白（アデリー・コウテイは横から見ても半分ほど白い）
    if (t > P.throat) {
      // 頭とのど
      if (P.face === 'humboldt') {
        // 白い帯：のど（顔の下）→ 頭の脇を上って目の後ろ → 目の上。顔はその内側で黒い
        if ((t < 0.72 && k >= 3) || (t >= 0.72 && t < 0.86 && k === 3) || (t >= 0.86 && t < 0.93 && k === 4)) return WHITE;
      }
      if (P.face === 'emperor') {
        if (t < 0.78 && k >= 5) return mix(yellow, WHITE, 0.45); // 胸の上の淡い黄色
        if (t < 0.91 && k >= 2 && k <= 4) return t < 0.8 ? yellow : 0xf0a020; // 耳の斑（橙）から首の脇の黄色へ
      }
      return mix(BLACK, back, 0.85);
    }
    if (P.face === 'humboldt' && fr && t > 0.55 && t < 0.66) return mix(BLACK, back, 0.85); // 胸の黒い帯
    if (P.face === 'humboldt' && k === 3 && t > 0.3 && t < 0.62) return mix(BLACK, back, 0.85); // 帯は脇を下りる
    if (fr || (k === 3 && t < 0.25)) return front;
    return P.face === 'emperor' && k <= 1 ? mix(back, 0x6a7a8a, 0.35) : back;
  }, N));
  // 腹の黒い点（フンボルト）
  if (P.face === 'humboldt') {
    for (const [k, phi] of [[5, 2.9], [6, 3.4], [7, 2.6], [5, 3.7], [8, 3.2], [4, 3.3]]) {
      const { p, n } = onSpine(sp, k, phi, 0.002);
      parts.push(patch(solid, p, n, 0.008, 0.008, BLACK, 5));
    }
  }
  // 頭：目・くちばし
  const head = sp[14];
  const fwd = new THREE.Vector3(1, -0.15, 0).normalize();
  for (const s of [-1, 1]) {
    const { p, n } = onSpine(sp, 14, Math.PI - s * 1.05, 0.002);
    if (P.face === 'adelie') parts.push(patch(solid, p, n, 0.026, 0.026, WHITE, 8)); // 白い目の輪
    parts.push(patch(solid, p.clone().addScaledVector(n, 0.002), n, 0.012, 0.012, BLACK, 6));
  }
  const [bl, bw, bend, bhex, tip] = P.beak;
  const B0 = onSpine(sp, 13, Math.PI, -0.01).p;
  const mid = B0.clone().addScaledVector(fwd, bl * 0.5).add(new THREE.Vector3(0, -bend * 0.4, 0));
  parts.push(solid(new THREE.ConeGeometry(bw, bl * 0.65, 6), bhex, basis(mid.toArray(), fwd.toArray(), [0, 1, 0])));
  parts.push(solid(new THREE.ConeGeometry(bw * 0.65, bl * 0.45, 5), tip, basis(B0.clone().addScaledVector(fwd, bl * 0.82).add(new THREE.Vector3(0, -bend, 0)).toArray(), [1, -0.3 - bend * 6, 0], [0, 1, 0])));
  if (P.face === 'emperor') {
    for (const s of [-1, 1]) parts.push(rod(solid, 0.006, 0.004, B0.clone().add(new THREE.Vector3(0.01, -0.012, s * 0.012)).toArray(), B0.clone().addScaledVector(fwd, bl * 0.7).add(new THREE.Vector3(0, -bend * 0.6 - 0.01, s * 0.008)).toArray(), 0xf08040, 4));
  }
  if (P.face === 'humboldt') for (const s of [-1, 1]) parts.push(lump(solid, 0.016, 0xe8a0a8, at(B0.x - 0.005, B0.y - 0.008, B0.z + s * 0.028)));
  void head;
  // 翼（フリッパー）：肩から下がる平たい板。外は背の色、内は白
  for (const s of [-1, 1]) {
    const { p } = onSpine(sp, 9, -s * Math.PI / 2, 0);
    const len = 0.17;
    const dir = new THREE.Vector3(-0.15, -1, s * 0.25).normalize();
    const C = p.clone().addScaledVector(dir, len * 0.95);
    parts.push(plate(solid, len, 0.042, 0.012, back, basis(C.toArray(), [0, 0.1, s], dir.toArray()), 8));
    parts.push(plate(solid, len * 0.9, 0.034, 0.012, P.face === 'humboldt' ? mix(WHITE, back, 0.35) : WHITE, basis(C.clone().add(new THREE.Vector3(0, 0, -s * 0.004)).toArray(), [0, 0.1, s], dir.toArray()), 8));
  }
  // 足と尾
  for (const s of [-1, 1]) {
    parts.push(plate(solid, 0.06, 0.04, 0.014, P.feet, basis([0.08, 0.008, s * 0.06], [0, 1, 0], [1, 0, s * 0.25]), 7));
  }
  parts.push(solid(new THREE.ConeGeometry(0.035, P.tail, 4), mix(back, BLACK, 0.3), basis([P.pts[0][0] - 0.12 - P.tail * 0.3, 0.05, 0], [-1, -0.4, 0], [0, 1, 0])));
  return parts;
}

/**
 * ラッコ：仰向けで水面に浮く（腹が上）。頭は上げて前を見る。体は後ろ足の付け根まで太く、尾は平たく短い（体長の約3分の1弱）。
 * 前足は小さく胸の上に、後ろ足は大きな水かきのひれで水面から出す。頭と胸は淡い色（年をとるほど白くなる）
 */
function otter(c, { solid }) {
  const { body: brown, belly: pale } = c.colors;
  const head = mix(pale, WHITE, 0.25);
  const sp = spine([[-0.3, 0, 0], [-0.18, 0.015, 0], [-0.02, 0.025, 0], [0.13, 0.035, 0], [0.24, 0.07, 0], [0.32, 0.13, 0], [0.4, 0.16, 0], [0.45, 0.16, 0]],
    [[0.09, 0.11], [0.12, 0.14], [0.125, 0.145], [0.115, 0.13], [0.085, 0.09], [0.08, 0.085], [0.07, 0.075], [0.03, 0.035]], 15);
  const parts = [body(sp, (j, i, t) => (t > 0.62 ? head : t > 0.5 && (i <= 3 || i >= 9) ? mix(head, brown, 0.4) : (i + j) % 5 === 0 ? mix(brown, pale, 0.25) : brown), 12)];
  // 鼻・目・耳
  const nose = onSpine(sp, 14, 0.3, 0).p;
  parts.push(lump(solid, 0.025, 0x1a1414, at(nose.x + 0.012, nose.y + 0.005, 0)));
  for (const s of [-1, 1]) {
    parts.push(lump(solid, 0.011, BLACK, at(0.4, 0.195, s * 0.042)));
    parts.push(lump(solid, 0.012, mix(brown, pale, 0.4), at(0.33, 0.2, s * 0.068)));
    // 前足：胸の上でそろえる
    parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.05, 0.025, 0.03), mix(brown, BLACK, 0.3), at(0.17, 0.15, s * 0.04, 0, s * 0.4, 0)));
    parts.push(rod(solid, 0.028, 0.024, [0.15, 0.11, s * 0.1], [0.17, 0.15, s * 0.05], brown, 5));
    // 後ろ足：大きな水かきのひれ。足の裏（明るい色）を見せて水面から出す
    parts.push(rod(solid, 0.045, 0.035, [-0.22, 0.05, s * 0.09], [-0.32, 0.11, s * 0.13], brown, 6));
    parts.push(plate(solid, 0.09, 0.055, 0.016, mix(brown, BLACK, 0.2), basis([-0.38, 0.15, s * 0.15], [0.6, 0.6, s * 0.3], [-0.6, 0.6, s * 0.2]), 8));
    parts.push(plate(solid, 0.07, 0.04, 0.018, mix(brown, 0xc8a080, 0.45), basis([-0.37, 0.152, s * 0.15], [0.6, 0.6, s * 0.3], [-0.6, 0.6, s * 0.2]), 7));
  }
  // 尾：平たく短い
  parts.push(plate(solid, 0.12, 0.045, 0.025, mix(brown, BLACK, 0.15), basis([-0.4, 0.0, 0], [0, 1, 0], [1, 0, 0]), 8));
  return parts;
}

/**
 * 長い脚で立つ鳥。高さを1にした値。
 *   body：胴の中心 [x, y]・半径 [前後, 上下, 左右]・傾き、neck：首の芯、head：頭の半径、bill：くちばし、knee：かかと（逆向きの関節）の高さ
 */
const WADERS = {
  // ハシビロコウ：太い首と大きな頭、後頭部の短い冠羽。くちばしは靴の形で幅広く、先が鉤に曲がる。目は淡い黄色。翼の羽は縁の明るいうろこ模様
  shoebill: {
    body: [[-0.06, 0.56], [0.24, 0.15, 0.13], 0.75], neck: [[0.1, 0.66], [0.12, 0.76], [0.1, 0.86]], neckR: [0.085, 0.075, 0.07],
    head: [0.1, 0.09], headAt: [0.1, 0.9], bill: 'shoe', knee: 0.24, legX: [-0.03, 0.03], legR: 0.016, crest: true,
    eye: 0xe8e0a0, legHex: 0x9a8a78, tail: [-0.27, 0.36],
  },
  // フラミンゴ：S字に曲がる長い首、小さな頭。くちばしは中ほどで下へ折れ、先の半分が黒い。翼の風切羽は黒い。片脚で立つ
  flamingo: {
    body: [[-0.02, 0.62], [0.2, 0.1, 0.1], -0.15], neck: [[0.15, 0.64], [0.13, 0.78], [0.15, 0.93], [0.22, 1.0], [0.28, 0.96], [0.29, 0.88]], neckR: [0.045, 0.032, 0.026, 0.026, 0.027, 0.03],
    head: [0.04, 0.035], headAt: [0.3, 0.85], bill: 'flamingo', knee: 0.3, legX: [0.01, 0.01], legR: 0.009, oneLeg: true,
    eye: 0xf0d040, legHex: 0xe88a8a, tail: [-0.26, 0.6],
  },
};

function wader(c, { solid }) {
  const W = WADERS[c.id] ?? WADERS.shoebill;
  const { body: plume, belly, fin } = c.colors;
  const parts = [];
  const [[bx, by], [rx, ry, rz], tilt] = W.body;
  // 胴：卵形。前（胸）が高く、後ろは尾へすぼまる
  const sp = spine([[bx - rx, by - rx * Math.sin(tilt) * 0.6, 0], [bx - rx * 0.4, by - rx * 0.4 * Math.sin(tilt) * 0.6, 0], [bx + rx * 0.3, by + rx * 0.3 * Math.sin(tilt) * 0.6, 0], [bx + rx, by + rx * Math.sin(tilt) * 0.6, 0]],
    [[ry * 0.4, rz * 0.5], [ry, rz], [ry * 0.95, rz * 0.95], [ry * 0.5, rz * 0.55]], 9);
  parts.push(body(sp, (j, i) => {
    const k = Math.min(i, 12 - i);
    if (c.id === 'flamingo') return j === 1 && (k === 2 || k === 3) ? fin : k <= 2 ? mix(plume, WHITE, 0.25) : plume; // 後ろの翼の端に黒い風切羽
    return k >= 4 ? belly : (i + j) % 2 ? plume : mix(plume, WHITE, 0.18); // 翼の羽のうろこ模様
  }, 12));
  // 翼の羽（ハシビロコウ：縁の明るい羽を重ねる）
  if (c.id === 'shoebill') {
    for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) for (const s of [-1, 1]) {
      const { p, n } = onSpine(sp, 2 + q + (r % 2), -s * (1.0 + r * 0.35), 0.004);
      parts.push(patch(solid, p, n, 0.045, 0.028, q % 2 ? fin : mix(fin, WHITE, 0.2), 6));
    }
  }
  // 尾
  parts.push(plate(solid, 0.08, 0.05, 0.02, c.id === 'flamingo' ? mix(plume, 0xd84a4a, 0.3) : fin, basis([W.tail[0], W.tail[1], 0], [0.6, 0.6, 0], [-0.6, -1, 0]), 7));
  // 首と頭
  const neck = spine(W.neck.map(([x, y]) => [x, y, 0]), W.neckR, 8 + W.neck.length);
  parts.push(body(neck, () => plume, 8));
  const [hx, hy] = W.headAt;
  parts.push(solid(new THREE.SphereGeometry(1, 8, 6).scale(W.head[0] * 1.15, W.head[0], W.head[1]), plume, at(hx, hy, 0)));
  for (const s of [-1, 1]) {
    parts.push(lump(solid, 0.014, W.eye, at(hx + W.head[0] * 0.5, hy + W.head[0] * 0.3, s * W.head[1] * 0.8)));
    parts.push(lump(solid, 0.006, BLACK, at(hx + W.head[0] * 0.56, hy + W.head[0] * 0.3, s * W.head[1] * 0.94)));
  }
  if (W.crest) for (let q = 0; q < 4; q++) parts.push(solid(new THREE.ConeGeometry(0.012, 0.06, 4), plume, basis([hx - 0.07 - q * 0.01, hy + 0.06 - q * 0.012, (q % 2 ? 1 : -1) * 0.012], [-1, 0.6 - q * 0.2, 0], [0, 1, 0])));
  if (W.bill === 'shoe') {
    // 靴の形のくちばし：付け根から先まで太く幅広く、前下へ向く。上の嘴の中央に稜、先は下へ鉤に曲がる。灰色の斑
    const bill = 0xd8b89a;
    const bsp = spine([[hx + 0.05, hy - 0.005, 0], [hx + 0.13, hy - 0.04, 0], [hx + 0.21, hy - 0.08, 0], [hx + 0.27, hy - 0.115, 0]], [[0.062, 0.05], [0.06, 0.05], [0.05, 0.044], [0.022, 0.024]], 6);
    parts.push(body(bsp, (j, i) => (i === 0 ? mix(bill, 0x9a8070, 0.35) : (i + j) % 4 === 1 ? mix(bill, 0x8a7a70, 0.4) : bill), 8));
    parts.push(solid(new THREE.ConeGeometry(0.02, 0.06, 5), mix(bill, 0x6a5040, 0.4), basis([hx + 0.28, hy - 0.15, 0], [0.15, -1, 0], [1, 0, 0])));
  } else {
    // フラミンゴ：太い付け根から中ほどで下へ折れる。先の半分は黒く、付け根は淡い桃色
    const base = [hx + 0.03, hy - 0.01, 0];
    const kink = [hx + 0.07, hy - 0.05, 0];
    const end = [hx + 0.05, hy - 0.13, 0];
    parts.push(rod(solid, 0.022, 0.018, base, kink, 0xf4dcd0, 6), rod(solid, 0.018, 0.006, kink, end, BLACK, 6));
  }
  // 脚：もも（羽に隠れる）→ かかと（逆に曲がって見える関節）→ 足。指は前に3本、後ろに1本
  const legs = W.oneLeg ? [[1, true], [-1, false]] : [[1, true], [-1, true]];
  for (const [s, down] of legs) {
    const hip = [bx + W.legX[0], by - ry * 0.7, s * rz * 0.45];
    if (down) {
      const knee = [bx + W.legX[1] - 0.02, W.knee, s * rz * 0.4];
      const foot = [bx + W.legX[1], 0.012, s * rz * 0.38];
      parts.push(rod(solid, W.legR * 1.2, W.legR, hip, knee, W.legHex, 5), rod(solid, W.legR * 1.15, W.legR, knee, foot, W.legHex, 5));
      for (const [dx, dz] of [[0.09, 0], [0.07, 0.045], [0.07, -0.045], [-0.05, 0]]) parts.push(rod(solid, W.legR * 0.7, W.legR * 0.5, foot, [foot[0] + dx * (c.id === 'shoebill' ? 1.4 : 0.8), 0.004, foot[2] + dz], W.legHex, 4));
    } else {
      // 片脚は腹の下へたたむ（かかとを前へ突き出す）
      const knee = [bx + 0.12, by - ry - 0.12, s * rz * 0.3];
      parts.push(rod(solid, W.legR * 1.2, W.legR, hip, knee, W.legHex, 5), rod(solid, W.legR * 1.1, W.legR * 0.9, knee, [bx - 0.02, by - ry - 0.04, s * rz * 0.25], W.legHex, 5));
    }
  }
  return parts;
}

const KINDS = { penguin, otter, wader };

/** c.kind がここの体形なら部品の配列を返す（体形に関係なく使う） */
export const animalKind = (c, helpers) => KINDS[c.kind]?.(c, helpers) ?? null;
