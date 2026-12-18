/**
 * 地図の印の描画とタップの判定。採取地はブイ（浮き）、水族館（自分・同盟・フレンド）は丸いピン。
 * ほかのユーザーの水族館は縮尺で見せ方を変える（userDetail）：寄ると名前まで、ふつうはピンだけ、引くと出さない。
 */
const COLOR = { dest: '#ff9f2e', done: '#ef3b3b', locked: '#8796a3', ally: '#35c98b', friend: '#58b7ff', me: '#ffd36b' };
const LINE = '#0d2c44';
const RIPPLE = '#7fb9c9';
/** 日本全体が収まる縮尺（地図を開いたとき）を1としたときの、名前を出す／ピンを出す下限 */
const NAME_ZOOM = 2;
const PIN_ZOOM = 0.5;

const isUser = (pin) => pin.kind === 'ally' || pin.kind === 'friend';
const isSite = (pin) => pin.kind !== 'me' && !isUser(pin);

/** ほかのユーザーの見せ方。zoom は日本全体の表示を1とした倍率 */
export const userDetail = (zoom) => (zoom >= NAME_ZOOM ? 'name' : zoom >= PIN_ZOOM ? 'pin' : 'hidden');

/** その縮尺で出す印（隠れているユーザーはタップにも反応しない） */
export const visiblePins = (pins, detail) => (detail === 'hidden' ? pins.filter((p) => !isUser(p)) : pins);

/** 印が占める範囲（名前をよけるため） */
function bounds(pin, p, detail) {
  if (isSite(pin)) return { x0: p.x - 13, x1: p.x + 13, y0: p.y - 17, y1: p.y + 11 };
  const r = isUser(pin) && detail === 'pin' ? 7 : 10;
  return { x0: p.x - r, x1: p.x + r, y0: p.y - r, y1: p.y + r };
}
const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/**
 * 名前の位置を決める。印の下、重なるときは上に置き、どちらも重なるときは出さない。
 * 自分 → 採取地 → ほかのユーザーの順に場所を取る。自分と採取地の名前は、ユーザーのピンに重なっても出す。
 */
function placeLabels(ctx, items, detail) {
  const taken = [];
  for (const it of [...items].reverse()) {
    const user = isUser(it.pin);
    if (user && detail !== 'name') continue;
    const half = ctx.measureText(it.pin.label).width / 2 + 3;
    const at = (y0) => ({ x0: it.p.x - half, x1: it.p.x + half, y0, y1: y0 + 15 });
    const free = (box) => !taken.some((b) => overlap(box, b))
      && !items.some((o) => o !== it && (user || !isUser(o.pin)) && overlap(box, o.box));
    const box = [at(it.box.y1 + 1), at(it.box.y0 - 16)].find(free);
    if (!box) continue;
    taken.push(box);
    it.labelY = box.y0 + 11;
  }
}

/** 浮き（ブイ）：上半分が状態の色、下半分が白。足元に波紋を描く */
function drawBuoy(ctx, { x, y }, color) {
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = RIPPLE;
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - 9);
  ctx.lineTo(x, y - 15);
  ctx.lineWidth = 5;
  ctx.strokeStyle = LINE; // 陸の色の上でも白い棒が見えるように縁を付ける
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = LINE;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 8.25, Math.PI, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawDot(ctx, { x, y }, color, small) {
  ctx.beginPath();
  ctx.arc(x, y, small ? 5 : 8, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = small ? 1.5 : 2.5;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
}

/** 印と名前を描く。ユーザー → 採取地 → 自分の順に重ね、自分をいちばん手前にする */
export function paintPins(ctx, pins, { detail, screen, w, h }) {
  const rank = (pin) => (isUser(pin) ? 0 : pin.kind === 'me' ? 2 : 1);
  const items = visiblePins(pins, detail)
    .map((pin) => ({ pin, p: screen(pin.lat, pin.lon) }))
    .filter(({ p }) => p.x > -60 && p.x < w + 60 && p.y > -30 && p.y < h + 30)
    .sort((a, b) => rank(a.pin) - rank(b.pin));
  for (const it of items) it.box = bounds(it.pin, it.p, detail);
  ctx.textAlign = 'center';
  ctx.font = '700 11px system-ui, sans-serif';
  placeLabels(ctx, items, detail);
  for (const { pin, p, labelY } of items) {
    if (isSite(pin)) drawBuoy(ctx, p, COLOR[pin.kind]);
    else drawDot(ctx, p, COLOR[pin.kind], isUser(pin) && detail === 'pin');
    if (labelY == null) continue;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = LINE;
    ctx.strokeText(pin.label, p.x, labelY);
    ctx.fillStyle = '#fff';
    ctx.fillText(pin.label, p.x, labelY);
  }
}
