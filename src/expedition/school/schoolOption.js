/**
 * 群れのインスタンス描画（試作）の入・切。既定は切（今までどおり1匹ずつのモデル）。
 *   ?school=inst … 群れる種を1つの描画命令で描き、群れの計算を Worker で 24 回/秒にする（表示は補間で毎コマ）
 *   ?school=main … 描き方は同じで、群れの計算をメインスレッドで行う（Worker の効き目を測る比べ用）
 *   localStorage の aq.school にも同じ値を置ける（再読み込みしても続く。実機では隠しメニューから。schoolLab.js）
 * 測るとき：群れの数を N 匹に固定（?schoolN=N・aq.schoolN）、測定の表示（?schoolHud=1・aq.schoolHud）。
 * 開発サーバーだけ：?lifeMax=N で1水槽に出すモデルの上限（ふだん 120）を変える（今までの描き方で数千匹を比べる）
 */
const q = typeof location === 'object' ? new URLSearchParams(location.search) : new URLSearchParams();
const stored = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const mode = q.get('school') ?? stored('aq.school') ?? 'off';
const num = (k) => (import.meta.env.DEV ? Number(q.get(k)) || 0 : 0);
const forceN = Number(q.get('schoolN') ?? stored('aq.schoolN')) || 0;

export const SCHOOL = {
  /** 'off'（今まで）・'inst'（インスタンス描画＋Worker）・'main'（インスタンス描画＋メインスレッド） */
  mode: mode === 'inst' || mode === 'main' ? mode : 'off',
  /** 群れの計算の回数（回/秒）。表示は2回分の結果の間を補間する */
  hz: 24,
  /** 1つの群れの上限（匹） */
  max: 10000,
  /** これより少ない群れは今までどおり1匹ずつ描く（泳ぎの細かさを優先） */
  min: 40,
  lifeMax: num('lifeMax'),
  forceN: Math.min(10000, Math.max(0, forceN)),
  hud: (q.get('schoolHud') ?? stored('aq.schoolHud')) === '1',
};

export const schoolOn = () => SCHOOL.mode !== 'off';
