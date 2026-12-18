/**
 * リールの水槽レイアウト（岩とサンゴたち・流木・水草の置き方）。reel01.js と reelStage.js が読む。
 * サンゴ礁の3つ（triangle・valley・island）と、淡水の2つ（amazon・stream）。
 * 位置は「見せ場（17秒）のカメラから見た座標」で書く：u＝画面の右、v＝手前。水槽の中心が 0、ガラスまで約 0.5。
 * 考え方（docs/sns/reel-edit.md）：主役は三分割の交点、砂の余白を残す、奥を高く手前を低く、同じ色を左右に散らす。
 * 1行：[出る秒, id, u, v, { ry（カメラ正面からの回転）, s, seed（色。3で割った余りで3色）, g（育ち具合 0〜1） }]
 * 色は同じにそろえない：赤（アカヤギ）・桃紫（トサカ）・紫（コモンサンゴ）・青（ウミエダ）・桃（イソギンチャクモドキ）を散らす
 */
const TH = 1.9; // 17秒のカメラの向き（reel01.js の camAt と合わせる）
const S = Math.sin(TH);
const C = Math.cos(TH);

const LAYOUTS = {
  // 三角構図：左奥を高く、右手前へ下げる。右に砂の余白
  triangle: {
    name: '三角構図（左が高く、右へ流れる）',
    home: [-0.26, -0.12],
    items: [
      [8.3, 'rock50', -0.26, -0.12, { ry: 0.4, s: 1.1 }],
      [8.9, 'rock30', -0.36, 0.14, { ry: 1.2, s: 0.9 }],
      [9.5, 'rock30_brown', 0.0, -0.02, { ry: 2.1, s: 0.8 }],
      [10.1, 'rock10', 0.2, 0.18, { ry: 0.3, s: 1.4 }],
      [11.2, 'heteractis', -0.26, -0.12, { s: 1.7 }],
      [13.2, 'akayagi', 0.2, -0.22, { s: 1.5, seed: 3, g: 0.6 }],
      [13.6, 'junceella', -0.4, -0.18, { s: 1.4, seed: 5 }],
      [14.0, 'umieda', -0.36, 0.14, { s: 1.3, seed: 4 }],
      [14.4, 'montipora', 0.0, -0.02, { s: 1.4, seed: 3 }],
      [14.8, 'tubastraea', 0.2, 0.18, { s: 1.6, seed: 3 }],
      [15.2, 'tosaka', 0.4, -0.06, { s: 1.5, seed: 5 }],
      [15.6, 'entacmaea', -0.14, 0.36, { s: 1.4, seed: 3 }],
      [16.0, 'discosoma', 0.06, 0.38, { s: 1.5, seed: 4 }],
      [16.4, 'shakogai', 0.32, 0.26, { ry: 0.5, s: 0.75 }],
    ],
  },
  // 凹型：左右に山、中央は砂の谷（魚が泳ぐ道）
  valley: {
    name: '凹型（左右に山、中央に谷）',
    home: [-0.24, -0.04],
    items: [
      [8.3, 'rock50', -0.24, -0.04, { ry: 0.4, s: 1.0 }],
      [8.9, 'rock30', 0.32, -0.1, { ry: 1.2, s: 1.1 }],
      [9.5, 'rock30', -0.3, 0.22, { ry: 2.1, s: 0.8 }],
      [10.1, 'rock30_brown', 0.3, 0.2, { ry: 0.8, s: 0.8 }],
      [11.2, 'heteractis', -0.24, -0.04, { s: 1.6 }],
      [13.2, 'akayagi', 0.02, -0.3, { s: 1.5, seed: 3, g: 0.6 }],
      [13.6, 'junceella', 0.3, -0.34, { s: 1.5, seed: 5 }],
      [14.0, 'umieda', 0.32, -0.1, { s: 1.3, seed: 4 }],
      [14.4, 'montipora', -0.3, 0.22, { s: 1.3, seed: 3 }],
      [14.8, 'tosaka', 0.3, 0.2, { s: 1.2, seed: 5 }],
      [15.2, 'shakogai', 0.02, 0.12, { ry: 0.3, s: 0.75 }],
      [15.6, 'tubastraea', -0.12, 0.38, { s: 1.6, seed: 3 }],
      [16.0, 'entacmaea', 0.12, 0.38, { s: 1.4, seed: 3 }],
    ],
  },
  // 凸型（島）：中央より少し右に1つの山。まわりは砂
  island: {
    name: '凸型（中央に島、まわりは砂）',
    home: [0.06, -0.06],
    items: [
      [8.3, 'rock50', 0.06, -0.06, { ry: 0.4, s: 1.2 }],
      [8.9, 'rock30', -0.16, 0.06, { ry: 1.2, s: 0.9 }],
      [9.5, 'rock30_brown', 0.26, 0.04, { ry: 2.1, s: 0.85 }],
      [10.1, 'rock10', 0.06, 0.26, { ry: 0.3, s: 1.4 }],
      [11.2, 'heteractis', 0.06, -0.06, { s: 1.7 }],
      [13.2, 'akayagi', -0.34, -0.04, { s: 1.5, seed: 3, g: 0.6 }],
      [13.6, 'junceella', 0.24, -0.26, { s: 1.5, seed: 5 }],
      [14.0, 'umieda', 0.26, 0.04, { s: 1.3, seed: 4 }],
      [14.4, 'montipora', -0.16, 0.06, { s: 1.4, seed: 3 }],
      [14.8, 'tubastraea', 0.06, 0.26, { s: 1.6, seed: 3 }],
      [15.2, 'tosaka', 0.38, -0.1, { s: 1.2, seed: 5 }],
      [15.6, 'entacmaea', 0.26, 0.26, { s: 1.4, seed: 3 }],
      [16.0, 'discosoma', -0.14, 0.3, { s: 1.5, seed: 4 }],
    ],
  },
  // アマゾン川：左奥と右奥に大型流木、奥に水草。中央から手前は砂（エイが底を進む道）
  amazon: {
    name: 'アマゾン川（流木と水草、中央は砂）',
    home: [0, 0],
    items: [
      [0, 'bigwood_root', -0.26, -0.14, { ry: 0.3, s: 0.62 }],
      [0, 'bigwood_branch', 0.3, -0.2, { ry: -0.5, s: 0.5 }],
      [0, 'driftwood', -0.32, 0.26, { ry: 0.9, s: 0.8 }],
      [0, 'rock30_brown', 0.36, 0.1, { ry: 0.8, s: 0.75 }],
      [0, 'rock10_brown', 0.22, 0.32, { ry: 0.3, s: 1.3 }],
      [0, 'vallisneria', -0.06, -0.4, { s: 1.5, seed: 3 }],
      [0, 'vallisneria', 0.16, -0.38, { s: 1.3, seed: 5 }],
      [0, 'vallisneria', -0.42, -0.02, { s: 1.2, seed: 4 }],
      [0, 'amazonSword', 0.04, -0.26, { s: 1.3, seed: 3 }],
      [0, 'amazonSword', 0.42, -0.06, { s: 1.2, seed: 4 }],
      [0, 'amazonSword', -0.18, 0.38, { s: 1.0, seed: 5 }],
      [0, 'plants', 0.32, 0.28, { s: 1.2, seed: 3 }],
    ],
  },
  // 渓流：角ばった石を左右に組み、底は玉石。中央は流れの通り道
  stream: {
    name: '渓流（石組みと玉石、中央に流れ）',
    home: [0, 0],
    items: [
      [0, 'rock50_seiryu', -0.28, -0.12, { ry: 0.4, s: 1.0 }],
      [0, 'rock30_seiryu', 0.32, -0.14, { ry: 1.2, s: 1.15 }],
      [0, 'rock30_gray', -0.34, 0.22, { ry: 2.1, s: 0.8 }],
      [0, 'rock30_seiryu', 0.34, 0.2, { ry: 0.8, s: 0.7 }],
      [0, 'rock10_gray', 0.08, 0.34, { ry: 0.3, s: 1.5 }],
      [0, 'rock10_seiryu', -0.06, -0.36, { ry: 1.6, s: 1.6 }],
      [0, 'cobble', 0.0, 0.0, { s: 1.7, seed: 3 }],
      [0, 'cobble', 0.04, 0.2, { s: 1.6, seed: 4 }],
      [0, 'cobble', -0.04, -0.2, { s: 1.6, seed: 5 }],
      [0, 'cobble', -0.16, 0.36, { s: 1.4, seed: 6 }],
      [0, 'cobble', 0.2, -0.36, { s: 1.4, seed: 7 }],
      [0, 'vallisneria', 0.44, 0.02, { s: 1.0, seed: 3 }],
      [0, 'plants', -0.44, 0.04, { s: 1.0, seed: 4 }],
    ],
  },
};

export const LAYOUT_IDS = Object.keys(LAYOUTS);

const toWorld = (u, v) => [u * C + v * S, -u * S + v * C];

/** レイアウトを水槽の座標に直す。objects は reel01.js の OBJECTS と同じ形、home はイソギンチャクの位置 */
export function getLayout(id = 'triangle') {
  const l = LAYOUTS[id] ?? LAYOUTS.triangle;
  const objects = l.items.map(([t, oid, u, v, o = {}]) => {
    const [x, z] = toWorld(u, v);
    return [t, oid, x, z, { ...o, ry: TH + (o.ry ?? 0) }];
  });
  const [hx, hz] = toWorld(...l.home);
  return { name: l.name, objects, home: { x: hx, z: hz } };
}
