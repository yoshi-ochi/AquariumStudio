/**
 * iPhone アプリのライブアップデート（OTA）の版を作る。`npx vite build --mode app` の出力（dist-app）を zip にし、
 * 版の名前・SHA-256・必要なネイティブの版を latest.json に書く。main へのマージで動く（.github/workflows/deploy.yml）。
 *   node tools/ota/pack.mjs --out dist/ota
 *   --src <dir>   zip にするフォルダ（既定 dist-app）
 *   --out <dir>   出力先（<id>.zip と latest.json）
 * 環境変数 OTA_FILES_BASE：差分の更新を中継する Worker の URL（worker/src/ota.js）。あれば files/<id>/ に1ファイルずつも置く
 * 環境変数 OTA_HOLD_NATIVE：配らないネイティブの版（カンマ区切り。審査中の版など）
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { zipSync } from 'fflate';
import { buildInfo } from './buildInfo.mjs';
import { readNative, fingerprint } from './native.mjs';
import { MANIFEST, writeFiles } from './manifest.mjs';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
};
const src = path.resolve(arg('src', 'dist-app'));
const out = path.resolve(arg('out', 'dist/ota'));

const native = readNative();
if (native.fingerprint !== fingerprint()) {
  console.error('ネイティブの部分（プラグイン・Info.plist など）が tools/ota/native.json の記録と違います。npm run ota:native で minNativeVersion を上げてください。OTA は出しません');
  process.exit(2);
}
if (!fs.existsSync(path.join(src, 'index.html')) || !fs.existsSync(path.join(src, MANIFEST))) {
  console.error(`${src} に index.html か ${MANIFEST} がありません。先に npx vite build --mode app を実行してください`);
  process.exit(1);
}

// 埋め込まれた版（vite.config.js の __APP_BUILD__）がいまのコミットと同じかを確かめる（違う版を配らない）
const info = buildInfo();
const embedded = fs.readdirSync(path.join(src, 'assets')).some((f) => f.endsWith('.js') && fs.readFileSync(path.join(src, 'assets', f), 'utf8').includes(`"${info.id}"`));
if (!embedded) {
  console.error(`${src} のビルドに版 ${info.id} が入っていません。いまのコミットでビルドし直してください`);
  process.exit(1);
}

/** 圧縮しても縮まないもの */
const STORED = /\.(png|jpe?g|webp|gif|woff2?|glb|mp4|mp3|m4a|ogg|gz|br|zip)$/i;
const files = {};
const walk = (dir, rel = '') => {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    const r = rel ? `${rel}/${ent.name}` : ent.name;
    if (ent.isDirectory()) {
      if (p !== out) walk(p, r); // 出力先が中にあるとき（プレビューの確認用）は入れない
    }
    else files[r] = [fs.readFileSync(p), { level: STORED.test(ent.name) ? 0 : 9, mtime: new Date(info.seq * 1000 || 0) }];
  }
};
walk(src);
const zip = zipSync(files);
const sha256 = crypto.createHash('sha256').update(zip).digest('hex');

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, `${info.id}.zip`), zip);
const base = (process.env.OTA_FILES_BASE ?? '').trim().replace(/\/$/, '');
if (base) writeFiles(src, path.join(out, 'files', info.id));
const hold = (process.env.OTA_HOLD_NATIVE ?? '').split(',').map((v) => v.trim()).filter(Boolean);
const latest = {
  schema: 1,
  id: info.id, // 端末に置く版の名前
  seq: info.seq, // 新旧の比較（コミットの時刻）
  sha: info.sha,
  version: info.version, // ビルドしたときの MARKETING_VERSION（参考）
  minNativeVersion: native.minNativeVersion, // これより古いアプリには配らない
  hold, // このネイティブの版には配らない（審査中など）
  url: `${info.id}.zip`, // latest.json からの相対
  sha256,
  size: zip.length,
  ...(base ? { files: `${base}/ota/${info.id}` } : {}), // 差分で取るときの URL（?href= を付ける）
  builtAt: new Date().toISOString(),
};
fs.writeFileSync(path.join(out, 'latest.json'), `${JSON.stringify(latest, null, 2)}\n`);
console.log(`OTA：${info.id}（${Object.keys(files).length} ファイル・${(zip.length / 1048576).toFixed(1)} MB・ネイティブ ${native.minNativeVersion} 以上${hold.length ? `・保留 ${hold.join(',')}` : ''}）→ ${path.relative(process.cwd(), out)}`);
