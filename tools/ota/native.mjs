/**
 * ネイティブの部分の指紋。ライブアップデート（OTA）は Web の部分しか替えられないので、
 * プラグインや Info.plist などを変えたら、その変更が入ったアプリ（審査を通した版）にだけ配る。
 *   npm run ota:native            … 指紋がずれていれば、minNativeVersion をいまの MARKETING_VERSION にして記録し直す
 *   npm run ota:native -- --check … ずれていれば終了コード 2（deploy.yml は OTA を出さない）
 * 記録は tools/ota/native.json（minNativeVersion：この版より古いアプリには配らない）。
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { marketingVersion } from './buildInfo.mjs';

const ROOT = new URL('../../', import.meta.url);
const RECORD = new URL('tools/ota/native.json', ROOT);
/** ネイティブの動きを決めるファイル（変えたら審査を通す） */
const FILES = [
  'capacitor.config.json',
  'ios/App/App/Info.plist',
  'ios/App/App/ja.lproj/InfoPlist.strings',
  'ios/App/App/en.lproj/InfoPlist.strings',
  'ios/App/App/ko.lproj/InfoPlist.strings',
  'ios/App/App/zh-Hant.lproj/InfoPlist.strings',
  'ios/App/App/zh-HK.lproj/InfoPlist.strings',
  'ios/App/App/zh-Hans.lproj/InfoPlist.strings',
  'ios/App/App/es.lproj/InfoPlist.strings',
  'ios/App/App/th.lproj/InfoPlist.strings',
  'ios/App/App/App.entitlements',
  'ios/App/App/PrivacyInfo.xcprivacy',
  'ios/App/App/AppDelegate.swift',
  'ios/App/App/SceneDelegate.swift',
];

/** package.json の依存のうち、ネイティブのコードを持つもの（Package.swift か podspec がある）と @capacitor/core */
function nativeDeps() {
  const pkg = JSON.parse(fs.readFileSync(new URL('package.json', ROOT), 'utf8'));
  return Object.entries(pkg.dependencies ?? {})
    .filter(([name]) => {
      if (name === '@capacitor/core') return true;
      const dir = new URL(`node_modules/${name}/`, ROOT);
      if (!fs.existsSync(dir)) throw new Error(`${name} が入っていません。npm ci を実行してください`);
      return fs.existsSync(new URL('Package.swift', dir)) || fs.readdirSync(dir).some((f) => f.endsWith('.podspec'));
    })
    .map(([name, ver]) => `${name}@${ver}`)
    .sort();
}

export function fingerprint() {
  const h = crypto.createHash('sha256');
  for (const d of nativeDeps()) h.update(`${d}\n`);
  for (const f of FILES) {
    const u = new URL(f, ROOT);
    // 改行の違い（Windows のチェックアウト）で指紋が変わらないようにそろえる
    h.update(`${f}\n${fs.existsSync(u) ? fs.readFileSync(u, 'utf8').replace(/\r\n/g, '\n') : '-'}\n`);
  }
  return h.digest('hex').slice(0, 16);
}

export const readNative = () => JSON.parse(fs.readFileSync(RECORD, 'utf8'));

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const now = fingerprint();
  const rec = fs.existsSync(RECORD) ? readNative() : {};
  if (rec.fingerprint === now) {
    console.log(`ネイティブの部分は記録どおり（${now}）。OTA は ${rec.minNativeVersion} 以上のアプリに配る`);
  } else if (process.argv.includes('--check')) {
    console.error(`ネイティブの部分が変わりました（記録 ${rec.fingerprint ?? 'なし'} → いま ${now}）。MARKETING_VERSION を上げてから npm run ota:native を実行してください`);
    process.exit(2);
  } else {
    const minNativeVersion = marketingVersion();
    fs.writeFileSync(RECORD, `${JSON.stringify({ minNativeVersion, fingerprint: now, deps: nativeDeps() }, null, 2)}\n`);
    console.log(`記録しました：minNativeVersion ${minNativeVersion}（指紋 ${now}）。公開済みの版と同じなら、先に MARKETING_VERSION を上げてやり直してください`);
  }
}
