/**
 * ライブアップデート（OTA）の判定（純粋な関数）。配る側は tools/ota/pack.mjs の latest.json。
 * 版の名前は `w<コミットの時刻>-<コミットの短い ID>`（tools/ota/buildInfo.mjs）。
 */

/** 版の番号（1.2.0 など）を比べる。a < b なら負 */
export function compareVersion(a, b) {
  const pa = String(a ?? '').split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = String(b ?? '').split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

const ID = /^w(\d+)-([0-9a-z]+)$/;
/** 版の名前から、コミットの時刻（新旧の比較に使う）とコミットの短い ID を取り出す */
export const parseBundleId = (id) => {
  const m = ID.exec(id ?? '');
  return m ? { seq: Number(m[1]), sha: m[2] } : null;
};

/**
 * latest.json の版を取りに行くか。'ok' 以外は取りに行かない理由。
 * @param {object} latest latest.json
 * @param {{ nativeVersion: string, runningSeq: number, blocked: string[] }} env
 */
export function judgeLatest(latest, { nativeVersion, runningSeq, blocked }) {
  if (latest?.schema !== 1 || !parseBundleId(latest.id) || !/^[0-9a-f]{64}$/.test(latest.sha256 ?? '') || !latest.url) return 'invalid';
  if (!nativeVersion || compareVersion(nativeVersion, latest.minNativeVersion) < 0) return 'native-too-old';
  if (latest.hold?.includes(nativeVersion)) return 'hold';
  if (!(latest.seq > runningSeq)) return 'not-newer';
  if (blocked.includes(latest.id)) return 'blocked';
  return 'ok';
}

/**
 * 起動の画面で、新しい版をまだ待つか。電波が悪いときに起動を止めない。
 * 確かめる間は3秒まで。取る間は20秒までで、5秒たっても20秒で終わりそうにない速さなら待たない
 * @param {{ ms: number, loading?: boolean, progress?: number }} o ms は確かめ始めて（loading なら取り始めて）からの時間
 */
export function launchWait({ ms, loading = false, progress = 0 }) {
  if (!loading) return ms < 3000;
  if (ms >= 20000) return false;
  return ms < 5000 || progress >= ms / 20000;
}

/** 起動画面の右上の版。OTA の版で動いているときはコミットの短い ID を添える */
export const versionLabel = (nativeVersion, currentBundleId) => {
  const ota = parseBundleId(currentBundleId);
  return `Ver. ${nativeVersion}${ota ? ` (${ota.sha})` : ''}`;
};
