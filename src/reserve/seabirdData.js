/**
 * 海鳥のふるまい（保護区のフィールド。fieldBirds.js が使う）。種は生き物のデータに seabird: '<型>' を書くと、この型で飛ぶ。
 * 値は実際の観察（下の出典）を 50m 四方のフィールドに合わせて縮めたもの：高さは実際の 0.5〜0.7 倍、速さ・潜る深さ・時間の比は実際どおり。
 *   cruise：巡回の高さ [低, 高] m・速さ m/s。flap：羽ばたきの回数/秒（滑空している間は止める）。glide：羽ばたかずに滑る割合
 *   circle：獲物の上で回る半径 m。hover：真上で止まる秒数（アジサシ）。roll：急降下の前に背面へ返る（ペリカン）
 *   dive：'plunge'（高い所から突っ込む）・'shallow'（低く浅く飛び込む）・'dip'（水面でつまむ）・'surface'（水面に降りてから潜る）
 *   from：急降下を始める高さ [低, 高] m、entry：入水の速さ m/s、depth：潜る深さ [浅, 深] m、under：水の中の秒数 [短, 長]
 *   rest：水面で浮かぶ秒数 [短, 長]、raft：休むときに仲間と集まる（ミズナギドリ）、takeoff：離水の秒数、run：水面を走って離水する
 *   sense：ナブラに気づく距離 m（仲間が飛び込んでいると、その数の平方根に比例して遠くまで。局所強化）
 *   span：翼開長 m（模型の大きさ）。white：白い鳥ほど遠くの仲間を呼ぶ（局所強化の合図）
 * 出典：Gemini の調査（GPU Gems 1章、PNAS 2016「How seabirds plunge-dive without injuries」、Thiebault et al. 2014 Behav. Ecol.「Local enhancement in a seabird」、
 *       Watanuki et al. 1996 Can. J. Zool.（ウミウの潜水）、Yamamoto et al. 2010（オオミズナギドリ）、JNCC のアジサシの採餌資料）。数値の要点は docs/spec.md の「海鳥」
 */
export const SEABIRD = {
  // カツオドリ・シロカツオドリ：高く巡回し、10〜40m から 20m/s 超で垂直に突っ込む。羽ばたいて数 m 潜る。ナブラの主役
  plunge: {
    cruise: [12, 20], speed: 10, flap: 3.2, glide: 0.55, circle: 10,
    dive: 'plunge', from: [12, 22], entry: 22, depth: [2, 6], under: [3, 9],
    rest: [2, 6], raft: false, takeoff: 2, run: true, sense: 45, span: 1.7, white: 1,
  },
  // アジサシ：水面から 3〜8m を飛び、獲物の真上で 0.5〜1.5 秒止まってから、浅く（0.5m まで）飛び込んですぐ上がる
  tern: {
    cruise: [3, 8], speed: 9, flap: 4.5, glide: 0.2, circle: 4, hover: [0.5, 1.5],
    dive: 'shallow', from: [2, 6], entry: 8, depth: [0.2, 0.5], under: [0.15, 0.3],
    rest: [0, 0], raft: false, takeoff: 0.4, run: false, sense: 30, span: 0.8, white: 1,
  },
  // カモメ：ゆるく旋回して滑空し、ナブラにすばやく集まる。水面でつまむか軽く飛び込む。よく水面に降りて波に揺られる
  gull: {
    cruise: [5, 14], speed: 8, flap: 2.6, glide: 0.6, circle: 7,
    dive: 'dip', from: [2, 5], entry: 5, depth: [0, 0.4], under: [0.2, 0.8],
    rest: [8, 30], raft: false, takeoff: 1, run: false, sense: 40, span: 1.3, white: 0.8,
  },
  // ミズナギドリ：波すれすれを S 字に上下する滑空（ダイナミックソアリング）。低く着水・浅く潜る。水面で大きな群れ（ラフト）になって休む
  shearwater: {
    cruise: [0.4, 6], speed: 13, flap: 3.5, glide: 0.85, circle: 9, soar: true,
    dive: 'shallow', from: [1, 3], entry: 6, depth: [1, 5], under: [2, 6],
    rest: [15, 60], raft: true, takeoff: 3, run: true, sense: 35, span: 1.1, white: 0.3,
  },
  // ウミウ：低く直線的に羽ばたいて飛ぶ。空から突っ込まず、水面に降りて首を伸ばし、跳ねて潜る。足で泳いで深く（5〜15m）長く（20〜40 秒）
  cormorant: {
    cruise: [2, 8], speed: 13, flap: 4, glide: 0.05, circle: 0,
    dive: 'surface', from: [0, 0], entry: 0, depth: [5, 15], under: [20, 40],
    rest: [5, 15], raft: false, takeoff: 4, run: true, sense: 25, span: 1.5, white: 0,
  },
  // ペリカン：高めを滑空し、獲物の上で背面へ返して（スプリット S）10〜18m から突っ込む。浮力が強く 1〜2m しか沈まず、浮いて喉の水を抜く
  pelican: {
    cruise: [8, 16], speed: 9, flap: 1.6, glide: 0.75, circle: 8, roll: true,
    dive: 'plunge', from: [10, 16], entry: 15, depth: [1, 2], under: [1, 3],
    rest: [3, 6], raft: false, takeoff: 2.5, run: true, sense: 35, span: 2.2, white: 0.2,
  },
};

/** 局所強化：飛び込んでいる仲間が n 羽いるときに気づく距離（Thiebault et al. 2014 の「群れが大きいほど遠くから集まる」） */
export const senseRange = (b, n) => b.sense * (1 + 0.5 * Math.sqrt(n));

/** 生き物 c の海鳥の型（無ければ null） */
export const seabirdOf = (c) => (c?.seabird && SEABIRD[c.seabird]) || null;
