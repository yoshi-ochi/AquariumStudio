/**
 * お知らせのリール「ウミウシモード」（台本は docs/sns/slug-01.md）のコマを作る。
 * 光から1種が生まれ、そのあとウミウシを1種ずつアップで次々に映し、最後に本番の全種を砂の帯に並べる。
 * 水槽は円形水槽の「ウミウシの砂地」（reel01Layouts.js の slug）。照明・水面・水紋・字幕は reelStage.js のまま。
 * 小さな生き物なので、カメラはガラスのすぐ外まで寄る（near を小さくする）。大きさは実物の比ではない（全種を同じ体長にそろえる）。
 * 全種を1本の水槽に並べるのは動画のための演出（ゲームでは1本の水槽に入る数に上限がある）。
 *
 * 使い方（開発サーバーで /privacy.html を開き、コンソールから）：
 *   const { createReel, ALL } = await import('/tools/reel/slugMode.js');
 *   const reel = createReel();
 *   await reel.still(5.0, 'st/a.jpg');   // 確認用の1枚
 *   await reel.capture('slug/');          // 全コマ（30コマ/秒）
 * 全種の見え方を1種ずつ確かめる（アップで映す種を選ぶとき）：
 *   const all = createReel({ stars: ALL });
 *   for (let i = 0; i < ALL.length; i++) await all.still(all.mid(i), `sheet/${ALL[i]}.jpg`);
 * 表紙用のコマ（文字なし）：await createReel({ cover: true }).still(26.4, 'cover/raw.jpg', []);
 */
import * as THREE from 'three';
import { CREATURES } from '/src/expedition/creatureData.js';
import { isSlugId } from '/src/expedition/slugMode.js';
import { createStage, orbitCam, smooth, back, FPS, W } from './reelStage.js';
import { createBirth } from './reelBirth.js';

export { FPS };
const TH = 1.9; // レイアウトを組んだ向き
const S = Math.sin(TH);
const C = Math.cos(TH);
const FONT = '"Yu Gothic", "YuGothic", "Meiryo", sans-serif';

const INTRO = 4.0; // 1種目（光から生まれる）の長さ
const CUT = 1.3; // 2種目から、1種を映す長さ
const END = 6.5; // 最後の、全種が並ぶ場面の長さ
const BORN = 0.4; // 光が集まり始める秒
const BIRTH = 2.0; // 姿が出来上がるまで
const SIZE = 0.1; // アップで映すときの体長（m）
const SMALL = 0.074; // 全種を並べるときの体長
const FLOAT = 'aomino'; // 海面に浮かぶ種（砂には置かない）

/** 本番で捕れるウミウシの全種（ウミウシモードの調査隊で捕れる種。クリオネは通常の調査隊なので入らない） */
export const ALL = CREATURES.filter((c) => isSlugId(c.id)).map((c) => c.id);
/** アップで映す種（色と体形が続けて同じにならない順） */
export const STARS = [
  'aoumiushi', 'ichigomiruku', 'pandatsuno', 'hohobenimo', 'udefuritsunozaya', 'murasakiumikocho', 'benishibori', 'senhime',
  'minamiaomo', 'nishikiumiushi', 'tosakaryugu', 'hiroumiushi', 'internet', 'cinderella', 'kurosujiuroko', 'mukademino',
];

const CAPTIONS = [
  [0.3, 3.7, 'ウミウシモードを\n解放できるようになりました'],
  [4.4, 7.6, 'ウミウシだけを探す\n調査隊を出せます'],
  [9.0, 12.2, '色も、形も\nこんなにちがう'],
  [13.6, 16.8, `いま会えるのは、${ALL.length}種`],
  [18.2, 21.8, '見つけたら\nあなたの水族館で展示'],
  [24.0, 29.6, 'ほしいウミウシ\nコメントで募集中'],
];
// アップの撮り方を4つ回す：[画面の右 u, 手前 v, カメラの向き（正面から。＋で右へ回りこみ、左の岩とサンゴが背景に入る）, 頭の向き（カメラの方向から左右へ振る角度）, カメラの回る向き]
// 生き物は奥の岩とサンゴのすぐ前に置き、カメラはガラスの外から狭い画角（TELE）で寄る
// （カメラが水槽の中に入ると水の青みが消えて、砂が白く飛ぶ）
const SPOTS = [
  [-0.1, -0.2, 0.5, 1.0, 1],
  [0.02, -0.26, 0.05, -1.0, -1],
  [0.12, -0.2, -0.5, -1.05, -1],
  [-0.02, -0.24, -0.25, 1.05, 1],
];
const TELE = 11; // アップの画角（度）
// 体長にくらべて背が高い種・突起が大きい種は、少し小さく映す
const TRIM = { kurosujiuroko: 0.62, murasakiumikocho: 0.72 };

export function createReel({ stars = STARS, cover = false } = {}) {
  const fin = INTRO + (stars.length - 1) * CUT; // 全種の場面が始まる秒
  const duration = fin + END;
  const stage = createStage({ tank: 'round', layout: 'slug', near: 0.12, duration, captions: stars === STARS ? CAPTIONS : [], tagline: [999, 1000] });
  const { F } = stage;
  const byId = new Map(CREATURES.map((c) => [c.id, c]));
  const at = (u, v, y = 0) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  const make = (id) => Object.assign(stage.addCreature(id), { def: byId.get(id) });
  /** 1匹を置く：場所 (u, v, y)、頭の向き ph、体長 size、時刻 t */
  const place = (o, u, v, y, ph, size, t, seed = 0) => {
    o.visible = size > 0;
    o.position.copy(at(u, v, y));
    o.rotation.set(0, TH - ph, 0);
    o.scale.setScalar(Math.max(1e-4, size / o.def.len));
    o.userData.uni.uTime.value = t + seed;
  };

  // --- アップ：1種ずつ ---
  const solo = stars.map(make);
  const cutOf = (t) => (t < INTRO ? 0 : Math.min(stars.length - 1, 1 + Math.floor((t - INTRO) / CUT)));
  const startOf = (i) => (i === 0 ? 0 : INTRO + (i - 1) * CUT);
  const lenOf = (i) => (i === 0 ? INTRO : CUT);
  /** i 種目のコマの真ん中の秒（確認用） */
  const mid = (i) => startOf(i) + lenOf(i) * (i === 0 ? 0.8 : 0.5);
  const soloAt = (i, t) => {
    const [u, v, cth, turn] = SPOTS[i % SPOTS.length];
    const ph = Math.PI / 2 - cth + turn; // カメラの方向（画面の右から測って π/2 − cth）から turn だけ振る
    const d = 0.011 * Math.max(0, t - startOf(i) - (i === 0 ? BORN + BIRTH : 0)); // ゆっくり這う
    return [u + Math.cos(ph) * d, v + Math.sin(ph) * d, ph];
  };
  const fx = createBirth({ n: 220, spread: 0.26, seed: 7, at: at(SPOTS[0][0], SPOTS[0][1], 0.03), size: 0.022 });
  stage.scene.add(fx.group);

  // --- 全種：砂の帯に5列で並べる。海面に浮かぶ種だけ、列の上を漂わせる ---
  const crowd = ALL.map(make);
  const ground = crowd.filter((o) => o.def.id !== FLOAT);
  const COLS = 6;
  const rows = Math.ceil(ground.length / COLS);
  const slot = (n) => {
    const j = Math.floor(n / COLS);
    const c = n % COLS;
    const inRow = Math.min(COLS, ground.length - j * COLS);
    return [(c - (inRow - 1) / 2) * 0.088 + (j % 2 ? 0.012 : -0.012), 0.42 - j * (0.68 / (rows - 1)), j % 2 ? Math.PI - 0.5 : 0.5];
  };

  function update(t) {
    for (const o of solo) o.visible = false;
    for (const o of crowd) o.visible = false;
    fx.update((t - BORN) / BIRTH, t);
    if (t < fin && !cover) {
      const i = cutOf(t);
      const [u, v, ph] = soloAt(i, t);
      const k = i === 0 ? smooth(0.78, 1.05, (t - BORN) / BIRTH) : 1; // 1種目は光が集まりきると、はずんで現れる
      place(solo[i], u, v, 0, ph, SIZE * (TRIM[stars[i]] ?? 1) * (k > 0 ? back(k) : 0), t, i);
      return;
    }
    const s = cover ? 9 : t - fin;
    ground.forEach((o, n) => {
      const [u, v, ph] = slot(n);
      const k = smooth(0, 0.3, s - 0.1 - 0.016 * n); // 手前の列から順に、ぽんと現れる
      const d = 0.006 * s;
      place(o, u + Math.cos(ph) * d, v + Math.sin(ph) * d, 0, ph, SMALL * (TRIM[o.def.id] ?? 1) * (k > 0 ? back(k) : 0), t, n);
    });
    const f = crowd.find((o) => o.def.id === FLOAT);
    if (f) place(f, 0.02 + 0.03 * Math.sin(0.5 * t), 0.1, 0.2 + 0.01 * Math.sin(0.9 * t), 0.4, SMALL * 1.2 * smooth(0.6, 1.0, s), t);
  }

  const WIDE = at(0, 0.02, 0.02);
  const view = (t) => {
    if (t < fin && !cover) {
      const i = cutOf(t);
      const [u, v] = soloAt(i, t);
      const [, , cth, , dir] = SPOTS[i % SPOTS.length];
      const s = t - startOf(i);
      const L = lenOf(i);
      // 1種ごとに少し回りこみながら寄る（1種目は、光が集まる間は引いておく）
      const th = TH + cth + dir * (i === 0 ? 0.03 : 0.09) * (s - L / 2);
      const dist = i === 0 ? 1.75 - 0.6 * smooth(BORN + BIRTH - 0.6, L, s) : 1.22 - 0.1 * smooth(0, L, s);
      return { ...orbitCam(at(u, v, 0.03), th, 0.22, dist), fov: TELE };
    }
    // 表紙：題を置く上のほうを水の暗い青にするため、低めから見て、並びを下に寄せる
    if (cover) return orbitCam(at(0, -0.3, 0), TH - 0.06, 0.5, 3.0);
    // 手前の列をなめてから、引いて全種を見せる
    const s = t - fin;
    const k = smooth(1.4, 4.4, s);
    const near = at(-0.05 + 0.1 * smooth(0, 3, s), 0.36 - 0.1 * smooth(0, 3, s), 0.03);
    return orbitCam(near.lerp(WIDE, k), TH - 0.1 + 0.03 * s, 0.5 + 0.22 * k, 1.0 + 2.2 * k);
  };
  const light = (t) => (cover ? 1 : 0.3 + 0.7 * smooth(BORN + BIRTH - 0.5, BORN + BIRTH + 0.9, t));

  /** 種の名前の札（アップの間だけ、生き物の下に出す）と、最後の題 */
  const overlay = (ctx, t) => {
    if (t < fin) {
      const i = cutOf(t);
      const a0 = startOf(i) + (i === 0 ? BORN + BIRTH + 0.2 : 0.06);
      const al = Math.min(smooth(a0, a0 + 0.18, t), 1 - smooth(startOf(i) + lenOf(i) - 0.12, startOf(i) + lenOf(i), t));
      if (al <= 0) return;
      const name = solo[i].def.name;
      ctx.globalAlpha = al;
      ctx.font = `700 58px ${FONT}`;
      const w = Math.min(W - 80, ctx.measureText(name).width + 90);
      const y = 1400 + (1 - smooth(a0, a0 + 0.18, t)) * 16;
      ctx.fillStyle = 'rgba(6,22,52,0.78)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - w / 2, y - 56, w, 112, 56);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(name, W / 2, y + 2, W - 150);
      ctx.globalAlpha = 1;
      return;
    }
    const ta = smooth(fin + 0.9, fin + 1.3, t) * (1 - smooth(duration - 0.65, duration - 0.4, t));
    if (ta <= 0 || stars !== STARS) return;
    ctx.globalAlpha = ta;
    ctx.fillStyle = '#bfe1ff';
    ctx.font = `700 46px ${FONT}`;
    ctx.fillText('水族館をつくるゲーム「アクスタ」', W / 2, 300 + 84 + 92);
    ctx.globalAlpha = 1;
  };
  return Object.assign(stage.run({ view, light, update, overlay }), { duration, fin, mid });
}
