// iPhone アプリの起動画面（LaunchScreen）の絵を作る。
// アプリの最初の画面（#splash、src/style.css）と同じ放射グラデーションにして、起動からのつなぎ目を見せない。
// 画像は画面いっぱいに引き伸ばして使う（LaunchScreen.storyboard の scaleToFill）ので、位置は画面に対する割合で決める。
// 使い方：npm run app:splash（#splash の色を変えたら、下の STOPS・CENTER も合わせて実行する）
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'ios/App/App/Assets.xcassets/Splash.imageset');
const FILES = ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'];
const SIZE = 2732;

// radial-gradient(ellipse at 50% 40%, #12305a 0%, #071630 45%, #02060f 100%)
const CENTER = { x: 0.5, y: 0.4 };
const STOPS = [
  { at: 0, rgb: [0x12, 0x30, 0x5a] },
  { at: 0.45, rgb: [0x07, 0x16, 0x30] },
  { at: 1, rgb: [0x02, 0x06, 0x0f] },
];

/** 中心からの割合 t（0〜1）の色 */
function colorAt(t) {
  const c = Math.min(1, Math.max(0, t));
  let i = 1;
  while (i < STOPS.length - 1 && c > STOPS[i].at) i++;
  const a = STOPS[i - 1];
  const b = STOPS[i];
  const k = (c - a.at) / (b.at - a.at);
  return a.rgb.map((v, n) => Math.round(v + (b.rgb[n] - v) * k));
}

/** CSS の ellipse（farthest-corner）と同じ形：遠い辺までの距離を半径とし、遠い角を通るよう √2 倍する */
function pixels() {
  const rx = Math.max(CENTER.x, 1 - CENTER.x) * Math.SQRT2;
  const ry = Math.max(CENTER.y, 1 - CENTER.y) * Math.SQRT2;
  const raw = Buffer.alloc(SIZE * (SIZE * 3 + 1));
  let o = 0;
  for (let y = 0; y < SIZE; y++) {
    raw[o++] = 0; // 行のフィルタなし
    const dy = ((y + 0.5) / SIZE - CENTER.y) / ry;
    for (let x = 0; x < SIZE; x++) {
      const dx = ((x + 0.5) / SIZE - CENTER.x) / rx;
      const [r, g, b] = colorAt(Math.hypot(dx, dy));
      raw[o++] = r;
      raw[o++] = g;
      raw[o++] = b;
    }
  }
  return raw;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body));
  return Buffer.concat([head, body, crc]);
}

function png(raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8bit・RGB（透過なし）
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const image = png(pixels());
for (const f of FILES) fs.writeFileSync(path.join(OUT_DIR, f), image);
console.log(`起動画面を作りました：${FILES.length} 枚（${SIZE}×${SIZE}、${Math.round(image.length / 1024)} KB）`);
