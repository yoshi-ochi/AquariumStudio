/**
 * 描画の重さの設定。スマホ（指で操作する端末）では、発熱と電池を抑えるために画質を少し下げる。
 * - 画面の細かさ（ピクセル比）：スマホ 1.5 まで／パソコン 2 まで
 * - 影：毎コマ計算し直さず、一定の間隔だけ（照明ごとに影の計算で場面を描き直すため重い）
 * - コマ数：最大 60 コマ/秒（120Hz の画面でも 60）
 * - 遠くの簡略化：画面で lodPx ピクセルに満たない生き物・置き物は描かず、動きも計算しない（tanks/tankLod.js）。
 *   rockPx ピクセルより小さく映る岩は、分割の粗い形に替える（tanks/rockLod.js）
 * - 水紋：描き直す回数（causticHz）と、描き直す水槽までの距離（causticNear）
 * - 引いて見ているときの影（farShadowInterval）：物は動かないので、計算し直す間隔を空ける
 * 「省エネ」（メニュー → 画質）にすると、さらに下げる：ピクセル比 1・影は 1.5 秒ごと・30 コマ/秒。端末ごとに覚える
 */
export const isMobile = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

const KEY = 'aq.quality';
const LOW = { pixelRatio: 1, shadowInterval: 1.5, maxFps: 30, lodPx: 5, rockPx: 160, causticHz: 12, causticNear: 20, farShadowInterval: 4 };
const STANDARD = {
  pixelRatio: isMobile ? 1.5 : 2,
  /** 影を計算し直す間隔（秒）。物を動かしている間は毎コマ */
  shadowInterval: isMobile ? 0.5 : 0.2,
  maxFps: 60,
  /** これより小さく映る（ピクセル）生き物・置き物は描かない */
  lodPx: isMobile ? 3 : 1.5,
  /** これより小さく映る（ピクセル）岩は、分割の粗い形（三角形 約1/9）で描く。パソコンは見た目を変えない（0 で使わない） */
  rockPx: isMobile ? 90 : 0,
  /** 水紋を描き直す回数（回/秒）と、描き直す水槽までの距離（m） */
  causticHz: isMobile ? 16 : 24,
  causticNear: isMobile ? 28 : 40,
  /** 引いて見ているとき（SceneManager.farView）の影の間隔（秒） */
  farShadowInterval: isMobile ? 3 : 0.2,
};

function storedLow() {
  try {
    return localStorage.getItem(KEY) === 'low';
  } catch {
    return false; // 保存できない環境
  }
}

const low = storedLow();
export const QUALITY = { low, ...(low ? LOW : STANDARD) };

/** 省エネの入・切。値はその場で変わる（ピクセル比は SceneManager.applyQuality() で画面に反映する） */
export function setLowQuality(on) {
  Object.assign(QUALITY, on ? LOW : STANDARD, { low: !!on });
  try {
    localStorage.setItem(KEY, on ? 'low' : 'standard');
  } catch {
    /* 保存できない環境 */
  }
}

export const pixelRatio = () => Math.min(window.devicePixelRatio || 1, QUALITY.pixelRatio);
