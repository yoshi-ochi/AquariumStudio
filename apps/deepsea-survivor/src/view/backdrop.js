import { TAU } from '../core/math.js';

/** 海の地。奥の影と、手前のマリンスノーを2枚のくり返し模様にして、ずらす速さで奥行きを出す */
const TILE = 390;
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
function tile(paint) {
  const k = document.createElement('canvas'); k.width = k.height = TILE;
  const c = k.getContext('2d');
  // 端をまたぐものは反対側にも描き、つなぎ目を消す
  paint((x, y, r, col) => { c.fillStyle = col; for (const i of [-TILE, 0, TILE]) for (const j of [-TILE, 0, TILE]) { c.beginPath(); c.arc(x + i, y + j, r, 0, TAU); c.fill(); } });
  return k;
}
export class Backdrop {
  constructor() {
    this.far = tile((dot) => { for (let i = 0; i < 13; i++) dot(hash(i) * TILE, hash(i + 50) * TILE, 22 + hash(i + 90) * 46, 'rgba(70,130,190,.07)'); });
    this.snow = tile((dot) => { for (let i = 0; i < 46; i++) dot(hash(i + 7) * TILE, hash(i + 61) * TILE, 0.7 + hash(i + 33) * 1.5, `rgba(190,228,255,${(0.1 + 0.28 * hash(i + 12)).toFixed(2)})`); });
  }
  draw(c, w, H, t, color) {
    c.fillStyle = color; c.fillRect(-20, -20, TILE + 40, H + 40);
    this._layer(c, this.far, w.x * 0.45, w.y * 0.45, H);
    this._layer(c, this.snow, w.x, w.y - t * 9, H);
  }
  _layer(c, img, cx, cy, H) {
    const x0 = -(((cx % TILE) + TILE) % TILE), y0 = -(((cy % TILE) + TILE) % TILE);
    for (let x = x0 - TILE; x < TILE + 20; x += TILE) for (let y = y0 - TILE; y < H + 20; y += TILE) if (x > -TILE - 20 && y > -TILE - 20) c.drawImage(img, x, y);
  }
}
