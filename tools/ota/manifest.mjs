/**
 * アプリ用ビルドの「ファイルの一覧」（差分のライブアップデート用）。プラグインが読む名前と形なので変えない。
 *   [{ href, checksum（SHA-256）, sizeInBytes, z（送る大きさ）, gz（圧縮して置く） }]
 * アプリに入れる版にも OTA の zip にも入れる。アプリは手元の一覧と新しい一覧を比べ、変わったファイルだけを取る
 * （src/app/liveUpdate.js。z と gz はプラグインは読まない。送る前の圧縮と、差分にするかの判断に使う）。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { gzipSync } from 'node:zlib';

export const MANIFEST = 'capawesome-live-update-manifest.json';
/** 圧縮して置くもの（ほかは縮まない） */
const TEXT = /\.(js|css|html|json|txt|svg|bin)$/i;

/** dir の中の全ファイル（/ 区切りの相対パス） */
export function listFiles(dir, skip = null, rel = '') {
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap((ent) => {
    const r = rel ? `${rel}/${ent.name}` : ent.name;
    if (!ent.isDirectory()) return [r];
    return path.resolve(dir, r) === skip ? [] : listFiles(dir, skip, r);
  });
}

export const packed = (href, body) => (TEXT.test(href) ? gzipSync(body, { level: 9 }) : null);

export function writeManifest(dir) {
  const items = listFiles(dir)
    .filter((f) => f !== MANIFEST)
    .sort()
    .map((href) => {
      const body = fs.readFileSync(path.join(dir, href));
      const gz = packed(href, body);
      return { href, checksum: crypto.createHash('sha256').update(body).digest('hex'), sizeInBytes: body.length, z: (gz ?? body).length, ...(gz ? { gz: 1 } : {}) };
    });
  fs.writeFileSync(path.join(dir, MANIFEST), JSON.stringify(items));
  return items;
}

/** 1ファイルずつ取れる形で out に置く（Worker の /ota/<版> が読む。worker/src/ota.js） */
export function writeFiles(dir, out) {
  const items = JSON.parse(fs.readFileSync(path.join(dir, MANIFEST), 'utf8'));
  for (const { href, gz } of [...items, { href: MANIFEST, gz: 1 }]) {
    const body = fs.readFileSync(path.join(dir, href));
    const to = path.join(out, gz ? `${href}.gz` : href);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, gz ? packed(href, body) : body);
  }
  return items.length;
}

/** Vite：アプリ用ビルドの最後に一覧を書く */
export const manifestPlugin = () => {
  let dir;
  return {
    name: 'ota-manifest',
    apply: 'build',
    enforce: 'post',
    configResolved: (c) => void (dir = path.resolve(c.root, c.build.outDir)),
    closeBundle: { order: 'post', sequential: true, handler: () => void writeManifest(dir) },
  };
};
