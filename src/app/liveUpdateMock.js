/**
 * ライブアップデートのプラグインの代わり（アプリ用のプレビューで流れを確かめる。実機では使わない）。
 * 開き方：npx vite build --mode app → node tools/ota/pack.mjs --out dist-app/ota-test → app-preview で
 *   /?ota-mock&ota-seq=0           … 同梱の版を古いことにして、更新の確認→取得→SHA-256→次の版の設定まで通す
 *   読み込み直す                    … 「次の起動」として、次の版に切り替わる（右上の版に ID が付く）
 *                                    （起動の画面で取れたときは、自分で読み込み直して切り替わる）
 *   latest.json に files があれば差分で取る（手元で試す手順は docs/iphone-release.md の「差分」）
 *   &ota-native=1.1.0              … 古いアプリ（minNativeVersion 未満）として、配られないことを確かめる
 *   &ota-slow=60                   … 取るのに 60 秒かかる遅い電波（待たずに今の版で始まる）
 *   &ota-stuck                     … 切り替えを頼んでも切り替わらない端末（5秒で今の版のまま始まる）
 * 版の中身は切り替わらない（同じページのまま、どの版で動いている扱いかだけを localStorage に持つ）。
 */
const KEY = 'aquastu.ota.mock';

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function take(url, checksum) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`取得できません：${res.status}`);
  const body = await res.arrayBuffer();
  const sum = hex(await crypto.subtle.digest('SHA-256', body));
  const want = checksum ?? res.headers.get('x-checksum');
  if (want && sum !== want) throw new Error(`SHA-256 が違います：${sum}`);
  return body;
}
const zip = (url, checksum) => take(url, checksum);
/** 差分：手元の一覧に無い中身のファイルだけを、プラグインと同じ URL の形で取る */
async function diff(url) {
  const name = 'capawesome-live-update-manifest.json';
  const mine = new Set((await (await fetch(name)).json()).map((f) => f.checksum));
  const next = JSON.parse(new TextDecoder().decode(await take(`${url}?href=${name}`)));
  for (const f of next.filter((x) => !mine.has(x.checksum))) await take(`${url}?href=${encodeURIComponent(f.href)}`);
}

export function createLiveUpdateMock({ build, nativeVersion }) {
  const q = new URLSearchParams(location.search);
  const read = () => ({ bundles: [], current: null, next: null, previous: null, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') });
  const write = (s) => localStorage.setItem(KEY, JSON.stringify(s));
  // ページを開く＝アプリの起動：次の版があれば切り替える
  const s = read();
  if (s.next !== s.current) Object.assign(s, { previous: s.current, current: s.next });
  write(s);
  if (q.has('ota-seq') && build) build.seq = Number(q.get('ota-seq'));

  const listeners = [];
  return {
    async addListener(name, fn) {
      if (name === 'downloadBundleProgress') listeners.push(fn);
    },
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
    async downloadBundle({ url, bundleId, checksum, artifactType }) {
      if (artifactType === 'manifest') await diff(url);
      else await zip(url, checksum);
      const slow = Number(q.get('ota-slow') ?? 2);
      for (let i = 1; i <= 20; i++) {
        await new Promise((r) => setTimeout(r, slow * 50));
        for (const fn of listeners) fn({ bundleId, progress: i / 20 });
      }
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
      if (!q.has('ota-stuck')) location.reload();
    },
  };
}
