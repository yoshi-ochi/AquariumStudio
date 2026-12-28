import { txt, circ } from './draw.js';
import { clock } from '../core/math.js';
import { t } from '../i18n/i18n.js';

/** 画面のはしの表示。safe：iPhone の時計やホームバーを避ける余白（画面の座標） */
export function drawHud(c, w, stick, safe, W, H, hint) {
  const y = safe.top + 30, ink = { stroke: 'rgba(3,14,28,.85)', sw: 5 };
  txt(c, `Lv ${w.lv}`, 16, y, { size: 19, align: 'left', ...ink });
  txt(c, t('{n}匹', { n: w.kills }), 16, y + 21, { size: 13, align: 'left', color: '#bfe3ee', ...ink });
  txt(c, w.left > 0 ? clock(w.left) : t('最後の主'), W / 2, y + 4, { size: w.left > 0 ? 28 : 23, ...ink });
  if (stick) { circ(c, stick.sx, stick.sy, 44, 'rgba(255,255,255,.06)', 'rgba(255,255,255,.3)', 2); circ(c, stick.x, stick.y, 19, 'rgba(255,255,255,.35)'); }
  if (hint) txt(c, t('指を置いて、動かした方へ泳ぐ'), W / 2, H * 0.7, { size: 19, ...ink, maxW: 360 });
}
