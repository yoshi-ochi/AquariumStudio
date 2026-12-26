import { VIDEO, THUMB } from './shotPath.js';

/**
 * ベストショットの書き出し。動画は端末の VideoEncoder（H.264）で1コマずつ固定の時刻を付けて作り、MP4 に入れる。
 * VideoEncoder が無い端末（iOS 16.3 以前など）・H.264 を書き出せない環境では null を返す（写真にする）
 */
const CODECS = ['avc1.4d001f', 'avc1.42001f']; // Main → Baseline（どちらも Level 3.1）

/** 1コマの書き出しを待つ上限 */
const STALL_MS = 8000;

let found; // 調べた結果（Promise）
/** この端末で使える動画の設定（無ければ null） */
export function videoConfig() {
  return (found ??= (async () => {
    if (typeof VideoEncoder !== 'function' || typeof VideoFrame !== 'function') return null;
    for (const codec of CODECS) {
      const config = { codec, width: VIDEO.w, height: VIDEO.h, bitrate: VIDEO.bitrate, framerate: VIDEO.fps };
      try {
        if ((await VideoEncoder.isConfigSupported(config)).supported) return config;
      } catch {
        /* 設定を受け付けない環境は次の形式へ */
      }
    }
    return null;
  })());
}

const surface = (w, h) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  return { canvas, ctx: canvas.getContext('2d', { alpha: false }) };
};

/** キャンバスを JPEG にする。maxBytes を超えたら画質を下げて作り直す */
export async function toJpeg(canvas, maxBytes) {
  let blob = null;
  for (const q of [0.85, 0.75, 0.62, 0.5]) {
    blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', q));
    if (!blob) throw new Error('jpeg');
    if (blob.size <= maxBytes) break;
  }
  return blob;
}

/** src（キャンバス）を w×h の新しいキャンバスに写す */
export function copyCanvas(src, w, h) {
  const { canvas, ctx } = surface(w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  return canvas;
}

/** 一覧に出す小さい静止画 */
export const makeThumb = (src) => toJpeg(copyCanvas(src, THUMB.w, THUMB.h), THUMB.maxBytes);

/** 動画の書き出し。add(描いた直後のキャンバス) をコマの数だけ呼び、finish() で MP4 の Blob を受け取る */
export async function createVideoWriter(config) {
  const { Muxer, ArrayBufferTarget } = await import('mp4-muxer'); // 撮るときだけ読み込む
  const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: VIDEO.w, height: VIDEO.h }, fastStart: 'in-memory' });
  let failed = null;
  const encoder = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => (failed = e) });
  encoder.configure(config);
  const { canvas, ctx } = surface(VIDEO.w, VIDEO.h);
  const step = 1e6 / VIDEO.fps;
  let n = 0;
  // 書き出しが止まったまま返らない端末でも、写真に切り替えられるように
  const stalled = () => new Error('encoder stalled');
  return {
    async add(src) {
      if (failed) throw failed;
      ctx.drawImage(src, 0, 0, VIDEO.w, VIDEO.h); // 描いた直後（同じ処理の中）に写す
      const vf = new VideoFrame(canvas, { timestamp: Math.round(n * step), duration: Math.round(step) });
      try {
        encoder.encode(vf, { keyFrame: n % (VIDEO.fps * 2) === 0 });
      } finally {
        vf.close();
      }
      n++;
      // 書き出しが追いつくのを待つ（メモリに溜めない）
      const from = performance.now();
      while (encoder.encodeQueueSize > 4 && !failed) {
        await pause();
        if (performance.now() - from > STALL_MS) throw stalled();
      }
    },
    async finish() {
      let timer = 0;
      const limit = new Promise((_, no) => (timer = setTimeout(() => no(stalled()), STALL_MS)));
      await Promise.race([encoder.flush(), limit]).finally(() => clearTimeout(timer));
      if (failed) throw failed;
      encoder.close();
      muxer.finalize();
      const blob = new Blob([muxer.target.buffer], { type: 'video/mp4' });
      if (blob.size > VIDEO.maxBytes) throw new Error('video too large');
      return blob;
    },
    cancel() {
      if (encoder.state !== 'closed') encoder.close();
    },
  };
}

/** 画面の書き換えと書き出しに処理をゆずる（setTimeout と違い、続けて呼んでも間隔が延びない） */
export function pause() {
  return new Promise((ok) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      ok();
    };
    port2.postMessage(0);
  });
}
