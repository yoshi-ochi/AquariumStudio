/**
 * 図鑑の「採取できる場所」の地図の図法と、旗の置き方（DOM を使わない）。
 * 地図は正距円筒図法で、日本が中ほどに来るよう大西洋で切る。長さの単位は地図の幅を MAP_W とした値。
 */
const LEFT = -25; // 左端の経度
const TOP = 76;
const BOTTOM = -68;
const STRETCH = 1.15; // 縦を少し伸ばす（中緯度の形を自然にする）
export const MAP_W = 360;
export const MAP_H = Math.round((TOP - BOTTOM) * STRETCH);
/** 旗のボタンの一辺。CSS の .zm-flag の幅（10%）と同じ */
export const FLAG = 36;

export const project = (lat, lon) => ({ x: (((lon - LEFT) % 360) + 360) % 360, y: (TOP - lat) * STRETCH });

const inside = (b) => b.x >= 0 && b.y >= 0 && b.x + FLAG <= MAP_W && b.y + FLAG <= MAP_H;
const hit = (a, b) => Math.abs(a.x - b.x) < FLAG && Math.abs(a.y - b.y) < FLAG;

/**
 * 旗の位置を決める。竿の足元が採取地に来るのが基本で、ほかの旗と重なるときは近い空きへずらす（moved。地点とは線で結ぶ）。
 * 返すのは places と同じ並びの { x, y, spot, moved }（x・y はボタンの左上、spot は採取地の点）
 */
export function plotFlags(places) {
  const items = places.map((p, i) => ({ i, spot: project(p.lat, p.lon) })).sort((a, b) => a.spot.y - b.spot.y || a.spot.x - b.spot.x);
  const placed = [];
  const out = [];
  for (const { i, spot } of items) {
    const base = { x: spot.x - FLAG / 2, y: spot.y - FLAG };
    let at = null;
    for (let r = 0; r <= MAP_W && !at; r += 4) {
      const n = r ? Math.max(8, Math.round(r / 3)) : 1;
      for (let k = 0; k < n && !at; k++) {
        const a = (k / n) * Math.PI * 2 - Math.PI / 2;
        const b = { x: base.x + Math.cos(a) * r, y: base.y + Math.sin(a) * r };
        if (inside(b) && !placed.some((o) => hit(o, b))) at = b;
      }
    }
    at ??= { x: Math.min(MAP_W - FLAG, Math.max(0, base.x)), y: Math.min(MAP_H - FLAG, Math.max(0, base.y)) };
    placed.push(at);
    out[i] = { ...at, spot, moved: Math.hypot(at.x - base.x, at.y - base.y) > 1 };
  }
  return out;
}
