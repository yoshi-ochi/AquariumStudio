/**
 * アプリ用ビルド（--mode app）の版の情報。ライブアップデート（OTA）の新旧の比べ方と表示に使う。
 *   seq：コミットの時刻（秒）。同梱の版と OTA の版を同じ物差しで比べる（大きいほど新しい）
 *   sha：コミットの短い ID（表示用）
 *   id ：OTA の版の名前（zip の名前と、端末に置く版の名前）
 * git が無い環境では seq 0（OTA を受け取るだけの古い版として扱われる）。
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
const git = (...args) => {
  try {
    return execFileSync('git', ['-c', 'safe.directory=*', ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

/** Xcode の MARKETING_VERSION（アプリの版。起動画面に出す） */
export const marketingVersion = () =>
  readFileSync(new URL('ios/App/App.xcodeproj/project.pbxproj', ROOT), 'utf8').match(/MARKETING_VERSION = ([\d.]+);/)?.[1] ?? '';

export function buildInfo() {
  const sha = (process.env.GITHUB_SHA || process.env.CM_COMMIT || git('rev-parse', 'HEAD')).slice(0, 7);
  const seq = Number(git('log', '-1', '--format=%ct')) || 0;
  return { id: `w${seq}-${sha || 'local'}`, seq, sha, version: marketingVersion() };
}
