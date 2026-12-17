/**
 * コメントの要望のリール①「海牛の仲間4種」（台本は docs/sns/request-01.md）のコマを作る。
 * 生き物の話のシリーズ（reel10.js ほか）と同じ舞台・同じ「光が集まって生まれる」入り。ちがうのは、
 * はじめにコメントのカードを大きく出し、小さくして上に残すところ（字幕はその下）。
 * 22.2 秒までが4種の場面、22.2 秒からが終わりの全体。編集で 22.2 秒に地図の場面（flagMap.py）をはさむ。
 * 海の種（ジュゴン）と川にもすむ種を1本の水槽に入れている。大きさは実物の比ではない。
 *
 * 使い方（開発サーバーで /privacy.html を開き、コンソールから）：
 *   const { createReel } = await import('/tools/reel/request01.js');
 *   const reel = await createReel();          // カードの画像を読むので await
 *   await reel.still(7.5, 'st/a.jpg');        // 確認用の1枚
 *   await reel.capture('rq1/');                // 全コマ
 * 表紙用のコマ（4種が1枚に入る構図・文字とカードなし）：
 *   await (await createReel({ cover: true })).still(21.0, 'cover/raw.jpg', []);
 */
import * as THREE from 'three';
import { createStage, orbitCam, smooth, FPS, W } from './reelStage.js';
import { createActor } from './reelActor.js';

export { FPS };
export const DURATION = 25.2;
export const MAP_AT = 22.2; // 編集で地図の場面をはさむ秒
const TH = 1.9; // レイアウトを組んだ向き
const S = Math.sin(TH);
const C = Math.cos(TH);
const CARD = '/docs/sns/request-01/shot-card-01.png'; // 人の名前が入るので git の外（tools/reel/commentCard.py で作る）

const CAPTIONS = [
  [0.5, 2.6, 'リクエストが、届きました'],
  [3.3, 5.3, '海牛類、全4種がそろいました'],
  [5.5, 6.9, 'アメリカマナティー'],
  [7.1, 8.9, '丸い、しゃもじ形の尾'],
  [9.5, 10.9, 'ジュゴン'],
  [11.1, 13.3, '尾の形で、見分けられる'],
  [13.9, 15.3, 'アマゾンマナティー'],
  [15.5, 17.7, '淡水だけにすむ。胸に白い模様'],
  [18.3, 19.7, 'アフリカマナティー'],
  [19.9, 22.0, '西アフリカの、川と沿岸にすむ'],
  [22.6, 24.9, '次のリクエストも、コメントで'],
];

/** カードの画像を読み、絵の入っている範囲を調べる（無ければ null：カードなしで撮る） */
async function loadCard() {
  const img = new Image();
  img.src = CARD;
  try {
    await img.decode();
  } catch {
    console.warn('コメントのカードが見つからない（カードなしで撮る）:', CARD);
    return null;
  }
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const a = g.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y += 2) {
    for (let x = 0; x < c.width; x += 2) {
      if (a[(y * c.width + x) * 4 + 3] < 8) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
  return { img, x: x0, y: y0, w: x1 - x0 + 2, h: y1 - y0 + 2 };
}

export async function createReel({ cover = false } = {}) {
  const card = cover ? null : await loadCard();
  const stage = createStage({ tank: 'round', layout: 'amazon', duration: DURATION, captions: CAPTIONS, tagline: [23.0, 24.9], captionY: 452 });
  const { F } = stage;
  // 画面の右 u・手前 v・高さ y（砂から）で書いた点を水槽の座標へ
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);
  // だ円の道：w が負なら手前を右へ進む（生まれた向きと同じ）
  const loop = (ru, rv, y, w, a0, bob, cu = 0, cv = 0) => (t) => {
    const a = a0 + w * t;
    return at(cu + ru * Math.cos(a), cv + rv * Math.sin(a), y + bob * Math.sin(0.8 * a));
  };
  // sway は 0：生まれた所と道が近いので、ゆれがあると道へ乗るときの向きがゆれで決まり、体が立って見える
  const BIRTH = 1.9;
  const base = { face: TH, sway: 0, birth: BIRTH, n: 300, spread: 0.9, join: 2.4 };
  // 高さは下からジュゴン・アメリカマナティー・アフリカマナティー・アマゾンマナティー（泳ぐ層の登録に合わせた）。
  // 体の高さ（sc 0.2 で約 0.17）より間を空けて、重なって見えないようにしてある。
  // 道の始まりの角度は、それぞれを追う場面のまん中で、手前を右へ横切る（体の横が見える）ように決めた。
  // アメリカマナティーだけ回る速さを変えて、あとの種を追う場面で横か奥にいる（まうしろに重ならない）ようにしてある
  const front = (w, t) => Math.PI / 2 - w * t; // 秒 t に手前のまん中へ来る a0
  // 生まれる所：道へ乗り始める秒に道がある所の、少し左（同じ高さ）。そこから右へ泳ぎ出すので、体が横を向いたまま道に乗る
  const from = (lp, born) => lp(born + BIRTH + 0.3).add(new THREE.Vector3(-0.07 * C, 0, 0.07 * S));
  const actor = (id, born, lp, more) => createActor(stage, { ...base, id, sc: 0.2, born, at: from(lp, born), path: lp, ...more });
  const manatee = actor('manatee', 3.0, loop(0.3, 0.14, 0.38, -0.357, front(-0.357, 7.0), 0.015), { seed: 7, n: 340, spread: 1.0 });
  // ジュゴンは低い所を泳ぐので、道を小さく手前に寄せる（奥の水草の葉が体から突き出て、穴に見えるのを避ける）
  const jugon = actor('jugon', 8.4, loop(0.22, 0.08, 0.2, -0.24, front(-0.24, 12.0), 0.01, -0.02, 0.07), { seed: 23 });
  const amazon = actor('amazonmanatee', 12.8, loop(0.26, 0.12, 0.74, -0.25, front(-0.25, 16.4), 0.015), { seed: 41 });
  const african = actor('africanmanatee', 17.2, loop(0.3, 0.13, 0.55, -0.26, front(-0.26, 20.8), 0.015), { seed: 59 });
  const actors = [manatee, jugon, amazon, african];
  const mid = (t) => actors.reduce((v, a) => v.add(a.pos(t)), new THREE.Vector3()).multiplyScalar(1 / actors.length);

  const WIDE = new THREE.Vector3(0, 0.8, 0);
  // 全体（カード）→ 生まれる所へ寄る → 追う、を4種くり返して → 全体
  const view = (t) => {
    if (cover) return orbitCam(mid(t).setY(0.8), TH - 0.16 + 0.014 * t, 0.3, 4.9);
    const shot = (a, z1, z2, until) => [
      [smooth(a.born - 0.2, a.born + 0.8, t) * (1 - smooth(a.done + 0.4, a.done + 1.4, t)), a.at, z1],
      [smooth(a.done + 0.4, a.done + 1.4, t) * (1 - smooth(until - 0.7, until + 0.3, t)), a.pos(t), z2],
    ];
    const shots = [...shot(manatee, 2.2, 2.8, jugon.born), ...shot(jugon, 2.4, 2.9, amazon.born), ...shot(amazon, 2.4, 2.9, african.born), ...shot(african, 2.4, 2.9, 21.6)];
    const target = WIDE.clone();
    let dist = 6.55;
    // いちばん上を泳ぐアマゾンマナティーの場面だけ、カメラを低くする（水面ごしでなく、ガラスごしに見せる）
    const el = 0.3 - 0.16 * (shots[4][0] + shots[5][0]);
    for (const [w, p, z] of shots) {
      target.add(p.clone().sub(WIDE).multiplyScalar(0.78 * w));
      dist -= z * w;
    }
    return orbitCam(target, TH - 0.16 + 0.014 * t, el, dist);
  };
  const dip = (a, b, t) => smooth(a, a + 0.5, t) * (1 - smooth(b - 0.3, b + 0.7, t));
  const light = (t) => (0.28 + 0.72 * smooth(manatee.done - 0.5, manatee.done + 0.9, t)) * (1 - 0.35 * dip(jugon.born, jugon.done, t)) * (1 - 0.35 * dip(amazon.born, amazon.done, t)) * (1 - 0.35 * dip(african.born, african.done, t));
  const update = (t) => {
    for (const a of actors) a.update(t);
  };
  // カード：まん中に大きく出て、2.5〜3.2 秒に小さくなって上へ（上220px の外）。そのあとは終わりまで残す
  const overlay = card && ((ctx, t) => {
    const k = smooth(2.5, 3.2, t);
    const w = 960 + (680 - 960) * k;
    const h = (card.h * w) / card.w;
    const cy = 860 + (236 + h / 2 - 860) * k - (1 - smooth(0.35, 0.8, t)) * 24;
    ctx.globalAlpha = smooth(0.35, 0.8, t);
    ctx.drawImage(card.img, card.x, card.y, card.w, card.h, (W - w) / 2, cy - h / 2, w, h);
    ctx.globalAlpha = 1;
  });
  return stage.run({ view, light, update, overlay });
}
