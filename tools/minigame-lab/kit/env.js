import { SPRITES } from '../data/sprites.js';
import { Sound } from './sound.js';
import { PACK } from '../data/pack.js';

/** ブラウザ用の env（画像・音・保存） */
const imgs = new Map(), sils = new Map(), caches = new Map();
export const sound = new Sound();
const BASE = new URL('../thumbs/', import.meta.url).href;
/** 画像の場所。まとめがあれば、その中身から作る */
export const urlOf = async (id) => { const p = PACK && (await PACK)[id]; return p ? `data:image/webp;base64,${p}` : `${BASE}c_${id}.webp`; };
export function loadImage(id) {
  if (!SPRITES[id]) throw new Error(`画像が無い: ${id}`);
  let m = imgs.get(id);
  if (!m) { const src = new Image(); m = { src, x: SPRITES[id][0], y: SPRITES[id][1], w: SPRITES[id][2], h: SPRITES[id][3], ok: false }; m.ready = new Promise((r) => { src.onload = () => { m.ok = true; r(); }; src.onerror = r; }); urlOf(id).then((u) => { src.src = u; }, () => src.onerror()); imgs.set(id, m); }
  return m;
}
export const preload = (ids = []) => Promise.all(ids.map((i) => loadImage(i).ready));
const canvas = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
export const store = {
  get(k, d) { try { const v = localStorage.getItem(`mglab:${k}`); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`mglab:${k}`, JSON.stringify(v)); } catch { /* 保存できない環境では、その回だけ */ } },
};
export const makeEnv = (H, seed) => ({
  H, seed, sfx: sound, store,
  sprite: (id) => { const m = loadImage(id); return m.ok ? m : { ...m, src: null }; },
  silhouette(id, color) {
    const key = `${id}|${color}`, m = loadImage(id);
    if (!m.ok) return null;
    if (!sils.has(key)) { const k = canvas(m.src.width, m.src.height), x = k.getContext('2d'); x.drawImage(m.src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, k.width, k.height); sils.set(key, k); }
    return sils.get(key);
  },
  /** 描き足していく1枚（コケなど） */
  layer(w, h) { const k = canvas(w * 2, h * 2), x = k.getContext('2d'); x.scale(2, 2); return { canvas: k, ctx: x, w, h }; },
  /** 重い絵を1枚に描いておく（2倍の細かさ） */
  cache(key, w, h, fn) { if (!caches.has(key)) { if (caches.size > 120) caches.clear(); const k = canvas(w * 2, h * 2), x = k.getContext('2d'); x.scale(2, 2); fn(x, w, h); caches.set(key, k); } return caches.get(key); },
});
export const clearCaches = () => { caches.clear(); sils.clear(); };
