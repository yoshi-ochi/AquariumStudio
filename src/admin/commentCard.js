/**
 * コメントのカード：取り込んだコメントを Instagram のコメント欄と同じ並びで Canvas に描く（リール動画に重ねる用）。
 * 文面・名前・いいねの数は取り込んだままを出し、書き換えない。画面の部品は commentCardPanel.js。
 * 大きさは tools/reel/commentCard.py と同じ（カードの幅 960、1080×1920 の透明の地で中心の高さ 820）。
 */
const W = 960;
const CENTER_Y = 820;
const MAX_H = 1200; // 上220px・下420px（リールで隠れる所）に入らない高さ
const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Hiragino Sans", "Yu Gothic UI", Meiryo, sans-serif';
const THEME = {
  dark: { paper: '#212328', ink: '#f5f5f5', sub: '#a8a8a8', link: '#e0f1ff', icon: '#4a4d55', man: '#c7c9ce' },
  light: { paper: '#ffffff', ink: '#000000', sub: '#737373', link: '#00376b', icon: '#dbdbdb', man: '#ffffff' },
};
const NO_HEAD = /^[」』）)\]】、。，．,.ー〜～ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ・！？!?…]/; // 行の頭に来てはいけない字
const HANG = /^[、。，．,.]$/; // 幅を少しはみ出しても、行の終わりに残す字
const NO_TAIL = /^[「『（([【]$/; // 行の終わりに来てはいけない字
// ハートの線（24×24）
const HEART = 'M12 20.4C5.4 15.2 2.6 12.3 2.6 8.8 2.6 6.1 4.7 4 7.3 4c1.9 0 3.6 1 4.7 2.9C13.1 5 14.8 4 16.7 4c2.6 0 4.7 2.1 4.7 4.8 0 3.5-2.8 6.4-9.4 11.6Z';

const graphemes = (s) => (Intl.Segmenter ? Array.from(new Intl.Segmenter('ja', { granularity: 'grapheme' }).segment(s), (x) => x.segment) : [...s]);

/** 文を、折り返してよい単位に分ける：英数字の語はまとめ、ほかは1文字ずつ。@名前と #タグ は色を付ける */
export function tokens(body) {
  const out = [];
  for (const part of body.split(/(@[\w.]+|#[^\s#@]+)/)) {
    if (!part) continue;
    if (/^@[\w.]+$/.test(part)) {
      out.push({ text: part, link: true, mention: true });
      continue;
    }
    const link = /^#[^\s#@]+$/.test(part);
    for (const w of part.split(/([A-Za-z0-9][A-Za-z0-9'’._/:&%+-]*)/)) {
      if (!w) continue;
      for (const text of /^[A-Za-z0-9]/.test(w) ? [w] : graphemes(w.replace(/\r\n?/g, '\n'))) out.push({ text, link });
    }
  }
  return out;
}

/** 幅に収まるように行に分ける。戻り値は行の配列（行は { text, x, w, … } の配列） */
export function wrap(list, width, measure) {
  const lines = [[]];
  let x = 0;
  const put = (t, w) => {
    lines.at(-1).push({ ...t, x, w });
    x += w;
  };
  const newLine = (next = '') => {
    const last = lines.at(-1);
    // 次の行の頭に来てはいけない字なら前の字も、行の終わりに来てはいけない字ならそれも、次の行へ送る
    const carry = [];
    let head = next;
    while (last.length > 1 && carry.length < 4 && (NO_HEAD.test(head) || NO_TAIL.test(last.at(-1).text))) {
      carry.unshift(last.pop());
      head = carry[0].text;
    }
    lines.push([]);
    x = 0;
    for (const t of carry) put(t, t.w);
  };
  for (const t of list) {
    if (t.text === '\n') {
      lines.push([]);
      x = 0;
      continue;
    }
    const w = measure(t);
    if (x > 0 && x + w > width && !(HANG.test(t.text) && x <= width)) {
      newLine(t.text);
      if (!t.text.trim()) continue;
    }
    if (w <= width || t.mention) put(t, w);
    else
      for (const ch of graphemes(t.text)) {
        const cw = measure({ ...t, text: ch });
        if (x > 0 && x + cw > width) newLine();
        put({ ...t, text: ch }, cw);
      }
  }
  return lines;
}

/** 「3日前」の形（Instagram と同じく、1週間からは週） */
export function ago(at, now = Date.now()) {
  const m = Math.max(0, (now - new Date(at)) / 60000);
  if (m < 1) return 'たった今';
  if (m < 60) return `${Math.floor(m)}分前`;
  if (m < 1440) return `${Math.floor(m / 60)}時間前`;
  return m < 10080 ? `${Math.floor(m / 1440)}日前` : `${Math.floor(m / 10080)}週間前`;
}

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });

/** 名前をぼかした帯。本物の字は使わない（元の名前を読み取れないように） */
function blurBar(g, x, y, w, h, color) {
  const n = Math.max(4, Math.round(w / 14));
  const small = canvas(n, 3);
  const s = small.getContext('2d');
  s.fillStyle = color;
  for (let i = 0; i < n; i++) {
    s.globalAlpha = 0.35 + 0.35 * (((i * 7) % 5) / 4);
    s.fillRect(i, 1, 1, 1);
  }
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, x, y - h, w, h * 2);
}

function avatar(g, c, x, y, size, img) {
  g.save();
  g.beginPath();
  g.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  g.clip();
  if (img) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const s = Math.min(iw, ih);
    g.drawImage(img, (iw - s) / 2, (ih - s) / 2, s, s, x, y, size, size);
  } else {
    // アイコンは API から取れないので、選ばれていなければ無地の人型
    g.fillStyle = c.icon;
    g.fillRect(x, y, size, size);
    g.fillStyle = c.man;
    g.beginPath();
    g.arc(x + size / 2, y + size * 0.38, size * 0.19, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(x + size / 2, y + size * 1.02, size * 0.38, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/**
 * カードを描く。rows は [{ username, body, like_count, commented_at, is_own, icon }]（2件目からは返信として字下げ）
 * @returns {{ canvas: HTMLCanvasElement, cut: boolean }} cut：長すぎて終わりを省いた
 */
export function drawCard(rows, { dark = true, name = true, footer = false } = {}) {
  const c = dark ? THEME.dark : THEME.light;
  const g0 = canvas(1, 1).getContext('2d');
  const font = (size, bold) => `${bold ? 600 : 400} ${size}px ${FONT}`;

  const layout = (k) => {
    const size = 48 * k;
    const LH = Math.round(68 * k);
    let y = 40;
    let cut = false;
    const blocks = rows.map((r, i) => {
      const left = i ? 148 : 36;
      const av = i ? 72 : 92;
      const tx = left + av + 28;
      const hidden = !name && !r.is_own;
      const measure = (t) => {
        if (t.masked) return t.width;
        g0.font = font(size, t.bold);
        return g0.measureText(t.text).width;
      };
      const mask = (t) => (!name && t.mention ? { ...t, masked: true, width: size * 5 } : t);
      const head = hidden ? { text: '', masked: true, width: size * 6 } : { text: r.username, bold: true };
      const lines = wrap([head, { text: ' ' }, ...tokens(r.body).map(mask)], W - tx - 108, measure);
      const b = { r, left, av, tx, y, lines };
      y += Math.max(av, lines.length * LH + (footer ? 56 : 0)) + (i < rows.length - 1 ? 36 : 0);
      return b;
    });
    return { size, LH, blocks, h: y + 40, cut };
  };
  let L;
  for (const k of [1, 0.9, 0.8, 0.7, 0.6]) if ((L = layout(k)).h <= MAX_H) break;
  // 投稿した人が改行しているときは、その改行どおりに収まる大きさがあれば使う（1文字だけの行を作らない）
  const breaks = rows[0].body.split(/\r\n?|\n/).length;
  if (breaks > 1 && L.blocks[0].lines.length > breaks) {
    for (const k of [0.95, 0.9, 0.85, 0.8, 0.75, 0.7]) {
      const fit = layout(k);
      if (fit.h <= L.h && fit.blocks[0].lines.length === breaks) {
        L = fit;
        break;
      }
    }
  }
  // いちばん小さい字でも入らないときは、最初のコメントの終わりを省く
  while (L.h > MAX_H && L.blocks[0].lines.length > 3) {
    L.cut = true;
    L.blocks[0].lines.pop();
    L.h -= L.LH;
    for (const b of L.blocks.slice(1)) b.y -= L.LH;
  }

  const out = canvas(W, Math.min(L.h, MAX_H));
  const g = out.getContext('2d');
  g.fillStyle = c.paper;
  g.beginPath();
  g.roundRect(0, 0, W, out.height, 36);
  g.fill();
  g.textBaseline = 'middle';
  L.blocks.forEach((b, i) => {
    const { r } = b;
    avatar(g, c, b.left, b.y, b.av, r.icon);
    const top = b.y + (b.lines.length === 1 && !footer ? (b.av - L.LH) / 2 : 0); // 1行だけならアイコンの高さの中ほど
    b.lines.forEach((line, n) => {
      const y = top + n * L.LH + L.LH / 2;
      for (const t of line) {
        if (t.masked) blurBar(g, b.tx + t.x, y, t.w, L.size * 0.9, c.sub);
        else {
          g.font = font(L.size, t.bold);
          g.fillStyle = t.link ? c.link : c.ink;
          g.fillText(t.text, b.tx + t.x, y);
        }
      }
      if (!i && L.cut && n === b.lines.length - 1) {
        const end = line.at(-1);
        g.font = font(L.size);
        g.fillStyle = c.sub;
        g.fillText('…', b.tx + (end ? end.x + end.w : 0), y);
      }
    });
    if (footer) {
      g.font = font(32, true);
      g.fillStyle = c.sub;
      const likes = r.like_count > 0 ? `　「いいね！」${r.like_count}件` : '';
      g.fillText(`${ago(r.commented_at)}${likes}　返信する`, b.tx, top + b.lines.length * L.LH + 32);
    }
    g.save();
    g.translate(W - 84, top + L.LH / 2 - 21);
    g.scale(1.75, 1.75);
    g.strokeStyle = c.ink;
    g.lineWidth = 1.8;
    g.lineJoin = 'round';
    g.stroke(new Path2D(HEART));
    g.restore();
  });
  return { canvas: out, cut: L.cut };
}

/** リール用：1080×1920 の透明の地に、カードを見える範囲の中ほどへ置く */
export function reelFrame(card) {
  const out = canvas(1080, 1920);
  out.getContext('2d').drawImage(card, (1080 - card.width) / 2, Math.round(CENTER_Y - card.height / 2));
  return out;
}
