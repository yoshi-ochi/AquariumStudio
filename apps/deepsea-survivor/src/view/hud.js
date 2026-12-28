import { txt, circ } from './draw.js';
import { clock } from '../core/math.js';
import { t } from '../i18n/i18n.js';
import { rr } from './draw.js';

/** 左はしの深さの目盛り。いまの深さが真ん中で、耐圧の線が上下に動く。線より下は赤い */
function gauge(c, w, H, ink) {
  const x = 9, h = H * 0.34, y0 = H / 2 - h / 2, m = w.depth, over = m > w.limit, K = h / 1200;
  const at = (d) => Math.max(y0, Math.min(y0 + h, H / 2 + (d - m) * K)), ly = at(w.limit);
  rr(c, x, y0, 5, h, 2.5, 'rgba(127,224,240,.28)');
  if (ly < y0 + h) rr(c, x, ly, 5, y0 + h - ly, 2.5, 'rgba(255,110,90,.8)');
  for (let d = Math.ceil((m - 600) / 200) * 200; d <= m + 600; d += 200) rr(c, x, at(d) - 0.75, d % 1000 ? 9 : 15, 1.5, 0, 'rgba(255,255,255,.5)');
  if (w.limit - m < 600 && !over) txt(c, t('耐圧'), x + 12, ly + 4, { size: 11, align: 'left', color: '#ffb3a0', ...ink });
  txt(c, `${Math.round(m).toLocaleString()}m`, x + 12, H / 2 + 5, { size: 15, align: 'left', color: over && Math.sin(w.T * 14) > 0 ? '#ff8d6a' : '#fff', ...ink });
}
/** 画面のはしの表示。safe：iPhone の時計やホームバーを避ける余白（画面の座標） */
export function drawHud(c, w, stick, safe, W, H, hint) {
  const y = safe.top + 30, ink = { stroke: 'rgba(3,14,28,.85)', sw: 5 };
  txt(c, `Lv ${w.lv}`, 16, y, { size: 19, align: 'left', ...ink });
  txt(c, t('{n}匹', { n: w.kills }), 16, y + 21, { size: 13, align: 'left', color: '#bfe3ee', ...ink });
  txt(c, w.left > 0 ? clock(w.left) : t('最後の主'), W / 2, y + 4, { size: w.left > 0 ? 28 : 23, ...ink });
  gauge(c, w, H, ink);
  if (stick) { circ(c, stick.sx, stick.sy, 44, 'rgba(255,255,255,.06)', 'rgba(255,255,255,.3)', 2); circ(c, stick.x, stick.y, 19, 'rgba(255,255,255,.35)'); }
  if (hint) txt(c, t('指を置いて、動かした方へ泳ぐ'), W / 2, H * 0.7, { size: 19, ...ink, maxW: 360 });
}
