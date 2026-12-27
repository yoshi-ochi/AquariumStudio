import { ICONS } from './icons.js';
import { S } from './kit.js';

const NAMES = { now: 'いまのアイコン', '01_kumanomi': '1 クマノミ', '02_tank': '2 四角い水槽', '03_jinbei': '3 ジンベエと来館者', '04_round': '4 円形水槽', '05_penguin': '5 ペンギン', '06_tunnel': '6 トンネル水槽', '07_kurage': '7 ミズクラゲ', '08_trio': '8 人気の3種', '09_diorama': '9 水族館の箱庭', '10_chinanago': '10 チンアナゴ（採用）', sns: 'SNS用' };
const NOW = '/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png';
const load = (src) => new Promise((ok, ng) => { const m = new Image(); m.onload = () => ok(m); m.onerror = ng; m.src = src; });

/** 一覧：いまのアイコンと各案を角丸で並べ、下に実寸に近い小さい表示（120・60px）を添える */
async function overview(name, keys = ['now', ...Object.keys(ICONS)], cols = 4) {
  const [w, h] = [340, 530];
  const cv = document.createElement('canvas');
  cv.width = cols * w + 20;
  cv.height = Math.ceil(keys.length / cols) * h + 20;
  const g = cv.getContext('2d');
  g.fillStyle = '#f3f5f8';
  g.fillRect(0, 0, cv.width, cv.height);
  g.imageSmoothingQuality = 'high';
  const now = await load(NOW);
  keys.forEach((k, i) => {
    const [x, y] = [20 + (i % cols) * w, 20 + Math.floor(i / cols) * h];
    const src = k === 'now' ? now : ICONS[k]();
    const put = (px, py, s) => {
      const small = document.createElement('canvas');
      small.width = small.height = s;
      const c = small.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(src, 0, 0, s, s);
      g.save(); g.beginPath(); g.roundRect(px, py, s, s, s * 0.225); g.clip(); g.drawImage(small, px, py); g.restore();
    };
    put(x, y, 320);
    put(x, y + 370, 120);
    put(x + 145, y + 430, 60);
    g.fillStyle = '#123';
    g.font = '700 26px sans-serif';
    g.fillText(NAMES[k] ?? k, x + 2, y + 352);
  });
  return { name, url: cv.toDataURL('image/png') };
}
/** 丸く切り抜いた見え方（320・110・48px） */
function round(name, k) {
  const cv = document.createElement('canvas');
  [cv.width, cv.height] = [560, 340];
  const g = cv.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 560, 340);
  g.imageSmoothingQuality = 'high';
  const src = ICONS[k]();
  for (const [x, y, s] of [[10, 10, 320], [350, 10, 110], [480, 40, 48]]) {
    g.save(); g.beginPath(); g.arc(x + s / 2, y + s / 2, s / 2, 0, 7); g.clip(); g.drawImage(src, x, y, s, s); g.restore();
  }
  return { name, url: cv.toDataURL('image/png') };
}
window.lab = {
  icons: ICONS,
  size: S,
  icon: (k) => ({ name: `icon_${k}.png`, url: ICONS[k]().toDataURL('image/png') }),
  overview,
  round,
};
