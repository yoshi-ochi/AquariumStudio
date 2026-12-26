import { esc, num } from './adminUi.js';

/**
 * 日ごとの回数：直近の日数ぶんの積み上げ棒（ログインは Web版・アプリ版、ページを開いた回数は本体・共有）。日付は日本時間。
 * 棒をなぞると、その日の内訳とユニークユーザー数を出す（SVG の title）。
 */
const W = 760;
const H = 240;
const PAD = { l: 44, r: 12, t: 12, b: 34 };
export const PLATFORMS = [
  ['web', 'Web版', 's1'],
  ['ios', 'iPhone', 's2'],
  ['android', 'Android', 's3'],
];

function niceStep(max, count = 4) {
  const raw = Math.max(max, 1) / count;
  const p = 10 ** Math.floor(Math.log10(raw));
  return Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw));
}

/** 日本時間の YYYY-MM-DD を、今日から days 日ぶん（古い順） */
export function lastDays(days) {
  const today = new Date(Date.now() + 9 * 3600e3);
  return Array.from({ length: days }, (_, i) => new Date(today.getTime() - (days - 1 - i) * 86400e3).toISOString().slice(0, 10));
}

/** daily：[{ day, [key], count }]、users：{ day → ユニーク数 }（null なら出さない）、series：[[値, 名前, 色]]、unit：数の単位 */
export function loginChartHtml(daily, users, days, { series = PLATFORMS, key = 'platform', label: aria = 'ログイン回数', unit = '回' } = {}) {
  const dates = lastDays(days);
  const by = new Map(dates.map((d) => [d, {}]));
  for (const r of daily) if (by.has(r.day)) by.get(r.day)[r[key]] = r.count;
  const totals = dates.map((d) => Object.values(by.get(d)).reduce((a, b) => a + b, 0));
  const step = niceStep(Math.max(...totals));
  const top = Math.max(step, Math.ceil(Math.max(...totals) / step) * step);
  const y = (v) => H - PAD.b - (v / top) * (H - PAD.t - PAD.b);
  const slot = (W - PAD.l - PAD.r) / dates.length;
  const bw = Math.max(2, slot * 0.7);

  const grid = [];
  for (let v = 0; v <= top; v += step) grid.push(`<line class="xc-grid" x1="${PAD.l}" x2="${W - PAD.r}" y1="${y(v)}" y2="${y(v)}"/><text class="xc-tick" x="${PAD.l - 6}" y="${y(v) + 4}" text-anchor="end">${num(v)}</text>`);
  const bars = dates.map((d, i) => {
    const x = PAD.l + i * slot + (slot - bw) / 2;
    const row = by.get(d);
    let base = 0;
    const segs = series.filter(([p]) => row[p]).map(([p, , s]) => {
      const r = `<rect class="lc-bar ${s}" x="${x.toFixed(1)}" y="${y(base + row[p]).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(base) - y(base + row[p])).toFixed(1)}"/>`;
      base += row[p];
      return r;
    });
    const md = `${+d.slice(5, 7)}/${+d.slice(8)}`;
    const tip = [`${md}　合計 ${num(totals[i])} ${unit}${users ? `・${num(users[d] ?? 0)} 人` : ''}`, ...series.filter(([p]) => row[p]).map(([p, label]) => `${label} ${num(row[p])} ${unit}`)].join('\n');
    const label = i % 5 === (dates.length - 1) % 5 ? `<text class="xc-tick" x="${(x + bw / 2).toFixed(1)}" y="${H - PAD.b + 16}" text-anchor="middle">${md}</text>` : '';
    return `<g><title>${esc(tip)}</title><rect class="xc-hit" x="${(PAD.l + i * slot).toFixed(1)}" y="${PAD.t}" width="${slot.toFixed(1)}" height="${H - PAD.t - PAD.b}"/>${segs.join('')}</g>${label}`;
  });
  const legend = (series === PLATFORMS ? series.slice(0, 2) : series).map(([, label, s]) => `<span><i class="xc-key lc-key ${s}"></i>${label}</span>`).join('');
  return `<div class="xc"><div class="xc-legend">${legend}</div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="日ごとの${aria}（直近${days}日）">
      ${grid.join('')}${bars.join('')}<line class="xc-axis" x1="${PAD.l}" x2="${W - PAD.r}" y1="${H - PAD.b}" y2="${H - PAD.b}"/></svg></div>`;
}
