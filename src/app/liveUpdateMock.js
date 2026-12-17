/**
 * ライブアップデートのプラグインの代わり（アプリ用のプレビューで流れを確かめる。実機では使わない）。
 * 開き方：npx vite build --mode app → node tools/ota/pack.mjs --out dist-app/ota-test → app-preview で
 *   /?ota-mock&ota-seq=0           … 同梱の版を古いことにして、更新の確認→取得→SHA-256→次の版の設定まで通す
 *   読み込み直す                    … 「次の起動」として、次の版に切り替わる（右上の版に ID が付く）
 *   &ota-native=1.1.0              … 古いアプリ（minNativeVersion 未満）として、配られないことを確かめる
 * 版の中身は切り替わらない（同じページのまま、どの版で動いている扱いかだけを localStorage に持つ）。
 */
const KEY = 'aquastu.ota.mock';

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export function createLiveUpdateMock({ build, nativeVersion }) {
  const q = new URLSearchParams(location.search);
  const read = () => ({ bundles: [], current: null, next: null, previous: null, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') });
  const write = (s) => localStorage.setItem(KEY, JSON.stringify(s));
  // ページを開く＝アプリの起動：次の版があれば切り替える
  const s = read();
  if (s.next !== s.current) Object.assign(s, { previous: s.current, current: s.next });
  write(s);
  if (q.has('ota-seq') && build) build.seq = Number(q.get('ota-seq'));

  return {
    async ready() {
      const st = read();
      return { currentBundleId: st.current, previousBundleId: st.previous, rollback: false };
    },
    async getVersionName() {
      return { versionName: nativeVersion || build?.version || '0.0.0' };
    },
    async getBundles() {
      return { bundleIds: read().bundles };
    },
    async getBlockedBundles() {
      return { bundleIds: [] };
    },
    async getNextBundle() {
      return { bundleId: read().next };
    },
    async downloadBundle({ url, bundleId, checksum }) {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`取得できません：${res.status}`);
      const sum = hex(await crypto.subtle.digest('SHA-256', await res.arrayBuffer()));
      if (sum !== checksum) throw new Error(`SHA-256 が違います：${sum}`);
      const st = read();
      if (!st.bundles.includes(bundleId)) st.bundles.push(bundleId);
      write(st);
    },
    async setNextBundle({ bundleId }) {
      const st = read();
      if (!st.bundles.includes(bundleId)) throw new Error(`ありません：${bundleId}`);
      write({ ...st, next: bundleId });
    },
    async reset() {
      write({ ...read(), next: null });
    },
    async reload() {
      location.reload();
    },
  };
}
