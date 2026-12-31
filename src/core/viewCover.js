/**
 * 3D の画面（キャンバス）のうち、UI に隠れていない範囲を調べる（main.js が毎コマ呼ぶ）。
 *   ・全部隠れている（地図・採取の再現・保護区のフィールド・ガチャの演出・購入の待ち画面・ベストショットの見直しと投稿）→ 'hidden'：描かない
 *   ・暗い幕の下（獲得アイテム一覧・新しい生き物のお知らせ・留守中の報告・連続ログイン）、画面いっぱいのシート（メール・図鑑など）の下
 *     → 'frozen'：ほぼ止める（0.5 秒に1コマだけ描く）
 *   ・上下の帯（上部のバー・下部のメニュー・シート・編集パネル）に隠れた所 → 'show'：見えている帯（top〜bottom）だけ描く
 * 帯は不透明で画面の幅いっぱいの物だけ数える。角の丸み（ROUND）の分は描く範囲を広げる。
 */
const ROUND = 18; // シート・編集パネルの上の角の丸み（16px）より少し大きく
// 画面全体を覆う不透明の画面（body の直下に作られる・消えかけは除く）
const OPAQUE = ':scope > #gacha-motion:not(.gm-out), :scope > #purchase-wait:not(.out), :scope > #fishing-scene:not([hidden]), :scope > #reserve-field:not([hidden]), :scope > #shot-view:not([hidden]), :scope > #shot-viewer:not([hidden])';
// 画面全体に暗い幕を掛ける画面
const DIM = ':scope > #reward-reveal, :scope > #new-species, :scope > #login-bonus, :scope > #offline-report:not([hidden])';

const els = {};
const el = (id) => (els[id] ??= document.getElementById(id));
const out = { state: 'show', top: 0, bottom: 0 };

/** 画面の幅いっぱいに出ている要素の矩形（出ていなければ null） */
function band(id, w) {
  const e = el(id);
  if (!e || e.hidden) return null;
  const r = e.getBoundingClientRect();
  return r.height > 0 && r.left <= 0.5 && r.right >= w - 0.5 ? r : null;
}

/** いまの隠れ方。返す入れ物は使い回す（top・bottom は画面の上からの px） */
export function viewCover() {
  // キャンバスと同じ大きさで数える（innerHeight だけが縮むと、下の方が描かれずに古い絵が残る）
  const w = el('viewport')?.clientWidth || window.innerWidth;
  const h = el('viewport')?.clientHeight || window.innerHeight;
  out.state = 'show';
  out.top = 0;
  out.bottom = h;
  if (document.body.querySelector(OPAQUE)) out.state = 'hidden';
  else if (document.body.querySelector(DIM)) out.state = 'frozen';
  if (out.state !== 'show') return out;
  const hud = band('hud', w);
  if (hud && hud.top <= 0.5) out.top = hud.bottom;
  const nav = band('bottom-nav', w);
  if (nav && nav.bottom >= h - 0.5) out.bottom = nav.top;
  for (const id of ['game-sheet', 'editor']) {
    const r = band(id, w);
    if (r && r.bottom >= out.bottom - 0.5) out.bottom = Math.min(out.bottom, r.top + ROUND);
  }
  // 地図：上部のバーと下部のメニューの間を全部覆う
  const map = band('map-page', w);
  if (map && map.top <= out.top + 0.5 && map.bottom >= out.bottom - 0.5) out.state = 'hidden';
  // シートが間を全部覆っている（見えるのは角の丸みだけ）→ 止める
  else if (out.bottom - out.top <= ROUND + 2) out.state = 'frozen';
  // 画面の細かさ（1.5倍・2倍・3倍）を掛けても端数が出ないよう、偶数の px にそろえる
  out.top = Math.max(0, Math.floor(out.top / 2) * 2);
  out.bottom = Math.min(h, Math.ceil(out.bottom / 2) * 2);
  return out;
}
