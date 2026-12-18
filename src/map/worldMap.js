/**
 * 世界地図（メルカトル図法の Canvas）。ドラッグで移動、ピンチ・ホイールで拡大縮小、タップでピン選択。
 * どの操作が移動・拡大縮小・タップになるかは mapGesture.js、印（旗・ピン・名前）の描き方は mapPins.js。
 * 地形データは Natural Earth（world-atlas）。初回に開くときだけ読み込む。
 */
import { MapGesture } from './mapGesture.js';
import { paintPins, pinCenter, userDetail, visiblePins } from './mapPins.js';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const toWorld = (lat, lon) => ({
  x: (lon + 180) / 360,
  y: 0.5 - Math.log(Math.tan(Math.PI / 4 + (clamp(lat, -85, 85) * RAD) / 2)) / (2 * Math.PI),
});
export const toLatLon = (x, y) => ({
  lat: (2 * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - Math.PI / 2) / RAD,
  lon: x * 360 - 180,
});

const MARK = '#63d7e6';
const JAPAN = [24, 46, 124, 149]; // 南・北・西・東

async function loadLand() {
  const [{ feature }, topo] = await Promise.all([import('topojson-client'), import('world-atlas/land-50m.json')]);
  const land = feature(topo.default, topo.default.objects.land);
  const fill = new Path2D();
  const coast = new Path2D();
  const polys = land.features ? land.features.flatMap((f) => geomPolys(f.geometry)) : geomPolys(land.geometry);
  for (const poly of polys) for (const ring of poly) addRing(fill, coast, ring);
  return { fill, coast };
}

/** 日付変更線をまたぐ輪を連続した経度に直し、左右の世界にも複製して描く */
function addRing(fill, coast, ring) {
  let shift = 0;
  let prev = ring[0][0];
  const pts = ring.map(([lon, lat]) => {
    if (lon - prev > 180) shift -= 360;
    else if (prev - lon > 180) shift += 360;
    prev = lon;
    return toWorld(lat, lon + shift);
  });
  const xs = pts.map((p) => p.x);
  const wraps = shift !== 0; // 極を囲む輪（南極大陸）
  const offsets = Math.min(...xs) < 0 || Math.max(...xs) > 1 ? [-1, 0, 1] : [0];
  for (const dx of offsets) {
    pts.forEach((p, i) => {
      for (const path of [fill, coast]) {
        if (i) path.lineTo(p.x + dx, p.y);
        else path.moveTo(p.x + dx, p.y);
      }
    });
    if (wraps) {
      const bottom = toWorld(-85, 0).y;
      fill.lineTo(pts[pts.length - 1].x + dx, bottom);
      fill.lineTo(pts[0].x + dx, bottom);
    }
    fill.closePath();
  }
}
const geomPolys = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);

export class WorldMap {
  constructor({ canvas, onPin, onPoint }) {
    Object.assign(this, { canvas, onPin, onPoint });
    this.ctx = canvas.getContext('2d');
    this.pins = [];
    this.land = null;
    this.view = { x: 0.5, y: 0.5, s: 400 };
    this.mark = null;
    this._queued = false;
    this.gesture = new MapGesture(canvas, {
      onPan: (dx, dy) => this._pan(dx, dy),
      onZoom: (x, y, k) => this._zoomAt(x, y, k),
      onTap: (x, y) => this._tap(x, y),
    });
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas);
  }

  async ensureLand() {
    this.land ??= await loadLand();
    this.draw();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.w = r.width;
    this.h = r.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    if (!this._framed && r.width) this._frame();
    this.draw();
  }

  /** 開いたときの表示：center（自分の立地 { lat, lon }）があればそこを中心に日本全体と同じ縮尺で、なければ日本全体 */
  frameStart(center) {
    this._start = center ?? null;
    this._framed = false;
    if (this.w) this._frame();
  }

  _frame() {
    this._framed = true;
    this.showJapan();
    if (this._start) this.centerOn(this._start.lat, this._start.lon);
  }

  /** 緯度経度の範囲が画面に収まるように表示する */
  fit(lat0, lat1, lon0, lon1) {
    this.view = this._fitView(lat0, lat1, lon0, lon1);
    this.draw();
  }

  _fitView(lat0, lat1, lon0, lon1) {
    const a = toWorld(lat1, lon0);
    const b = toWorld(lat0, lon1);
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, s: Math.min(this.w / (b.x - a.x), this.h / (b.y - a.y)) };
  }

  /** ほかのユーザーの見せ方（名前まで・ピンだけ・出さない）。画面の大きさによらず、日本全体の表示からの倍率で決める */
  _detail() {
    return userDetail(this.view.s / this._fitView(...JAPAN).s);
  }

  /** 緯度経度を画面の中心へ移す（縮尺はそのまま） */
  centerOn(lat, lon) {
    const p = toWorld(lat, lon);
    this.view.x = p.x;
    this.view.y = p.y;
    this.draw();
  }

  showJapan() {
    this.fit(...JAPAN);
  }

  setPins(pins) {
    this.pins = pins;
    this.draw();
  }

  /** 仮の印（位置決めの候補地 { lat, lon, label }）。null で消す。ピンより手前に描き、タップには反応しない */
  setMark(mark) {
    this.mark = mark;
    this.draw();
  }

  _screen(lat, lon) {
    const p = toWorld(lat, lon);
    return { x: (p.x - this.view.x) * this.view.s + this.w / 2, y: (p.y - this.view.y) * this.view.s + this.h / 2 };
  }

  /** 印の見た目の中心の画面上の位置（タップの判定と、操作の案内の枠） */
  pinPoint(pin) {
    return pinCenter(pin, this._screen(pin.lat, pin.lon));
  }

  _zoomAt(sx, sy, k) {
    const v = this.view;
    const min = Math.max(this.w, 300) * 0.9;
    const s = clamp(v.s * k, min, 60000);
    const wx = v.x + (sx - this.w / 2) / v.s;
    const wy = v.y + (sy - this.h / 2) / v.s;
    v.x = clamp(wx - (sx - this.w / 2) / s, 0, 1);
    v.y = clamp(wy - (sy - this.h / 2) / s, 0, 1);
    v.s = s;
    this.draw();
  }

  _pan(dx, dy) {
    this.view.x = clamp(this.view.x - dx / this.view.s, 0, 1);
    this.view.y = clamp(this.view.y - dy / this.view.s, 0, 1);
    this.draw();
  }

  /** タップ：onPoint が true を返せば（位置決め中）そこで終わり、そうでなければ近くのピンを選ぶ */
  _tap(x, y) {
    const world = toLatLon(this.view.x + (x - this.w / 2) / this.view.s, this.view.y + (y - this.h / 2) / this.view.s);
    if (this.onPoint?.(world)) return;
    let best = null;
    let dist = 26;
    for (const pin of visiblePins(this.pins, this._detail())) {
      const p = this.pinPoint(pin);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < dist) [best, dist] = [pin, d];
    }
    if (best) this.onPin(best);
  }

  draw() {
    if (this._queued) return;
    this._queued = true;
    requestAnimationFrame(() => {
      this._queued = false;
      this._paint();
    });
  }

  _paint() {
    const { ctx, dpr, w, h, view: v } = this;
    if (!w) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#123f60';
    ctx.fillRect(0, 0, w, h);
    if (this.land) {
      ctx.setTransform(dpr * v.s, 0, 0, dpr * v.s, dpr * (w / 2 - v.x * v.s), dpr * (h / 2 - v.y * v.s));
      ctx.fillStyle = '#d8d6b4';
      ctx.fill(this.land.fill);
      ctx.strokeStyle = '#7fb9c9';
      ctx.lineWidth = 1.2 / v.s;
      ctx.stroke(this.land.coast);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintPins(ctx, this.pins, { detail: this._detail(), screen: (lat, lon) => this._screen(lat, lon), w, h });
    if (this.mark) this._paintMark(this.mark);
  }

  /** 候補地の印：点線の輪と中心の点、名前は上に出す（ピンの名前は下が基本なので重なりにくい） */
  _paintMark(mark) {
    const { ctx } = this;
    const p = this._screen(mark.lat, mark.lon);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#fff';
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = MARK;
    ctx.fill();
    ctx.stroke();
    if (!mark.label) return;
    ctx.font = '700 12px system-ui, sans-serif';
    const half = ctx.measureText(mark.label).width / 2 + 6;
    ctx.fillStyle = '#0d2c44';
    ctx.fillRect(p.x - half, p.y - 40, half * 2, 19); // ほかのピンの名前に重なっても読めるように地を敷く
    ctx.fillStyle = '#fff';
    ctx.fillText(mark.label, p.x, p.y - 26);
  }
}
