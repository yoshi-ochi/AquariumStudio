import { SPRITES } from '../data/sprites.js';

const BASE = new URL('../../assets/creatures/', import.meta.url).href;
/** 生き物の絵。使う大きさに縮めた1枚を作り置きし、毎回の拡大縮小をなくす */
export class Sprites {
  constructor() { this.img = new Map(); this.cut = new Map(); this.density = 2; }
  load() {
    return Promise.all(Object.keys(SPRITES).map((id) => new Promise((ok) => {
      const m = new Image();
      m.onload = () => { this.img.set(id, m); ok(true); };
      m.onerror = () => { console.error(`画像を読めない: ${id}`); ok(false); };
      m.src = `${BASE}${id}.webp`;
    })));
  }
  setDensity(d) { if (d !== this.density) { this.density = d; this.cut.clear(); } }
  /** id を幅 w に切り出した1枚。white：当たったときの白い影絵 */
  bake(id, w, white) {
    const key = `${id}|${w}|${white ? 1 : 0}`;
    let k = this.cut.get(key);
    if (k) return k;
    const m = this.img.get(id);
    if (!m) return null;
    const [x, y, sw, sh] = SPRITES[id].box, d = this.density, h = w * sh / sw;
    k = document.createElement('canvas'); k.width = Math.ceil(w * d); k.height = Math.ceil(h * d);
    const c = k.getContext('2d');
    c.imageSmoothingQuality = 'high'; c.drawImage(m, x, y, sw, sh, 0, 0, k.width, k.height);
    if (white) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, k.width, k.height); }
    this.cut.set(key, k);
    return k;
  }
  draw(c, id, x, y, w, { rot = 0, flip = false, alpha = 1, white = false } = {}) {
    const k = this.bake(id, w, white);
    if (!k) return;
    const h = k.height * w / k.width;
    c.save(); c.translate(x, y);
    if (flip) c.scale(-1, 1);
    c.rotate((flip ? -rot : rot) + SPRITES[id].tilt);
    if (alpha !== 1) c.globalAlpha *= alpha;
    c.drawImage(k, -w / 2, -h / 2, w, h);
    c.restore();
  }
}
/** 絵の URL と、余白を除いた範囲（HTML の画面で使う） */
export const spriteUrl = (id) => `${BASE}${id}.webp`;
export const spriteBox = (id) => SPRITES[id].box;
