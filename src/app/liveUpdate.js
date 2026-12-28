/**
 * iPhone アプリのライブアップデート（OTA。@capawesome/capacitor-live-update を自前の配信で使う）。
 * 運用と、何を OTA で出すかは docs/iphone-release.md の「ライブアップデート」。
 *
 *   起動直後 startLiveUpdate()：ready() で「動いた」と知らせる（20 秒以内に来なければ、プラグインが同梱の版へ戻す）
 *   重い準備の前に updateOnLaunch()：latest.json を見て、新しければ取って SHA-256 を確かめ、その場で切り替える（読み込み直す）
 *     電波が無い・遅いときは待たずに今の版で始め、取り終えたら次の起動の版にする
 *     変わったファイルだけを取れるときは差分で（latest.json の files。Worker の /ota/）、だめなら zip を丸ごと取る
 *   準備が済んだら liveUpdateBooted()：遊んでいる間に出た版を裏で取り、次の起動の版にする
 *   起動に MAX_TRIES 回続けて失敗した OTA の版は、同梱の版へ戻して二度と取らない
 * 起動の画面を過ぎたら切り替えない（読み込み直しで遊んでいる途中が消えないように）。Web版では何もしない。
 */
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { LiveUpdate } from '@capawesome/capacitor-live-update';
import { diffPlan, judgeLatest, launchWait, parseBundleId, versionLabel } from './liveUpdateRules.js';
import { createLiveUpdateMock } from './liveUpdateMock.js';

/** アプリの Web の版（vite.config.js）。Web版では null */
const BUILD = typeof __APP_BUILD__ === 'undefined' ? null : __APP_BUILD__;
const LATEST_URL = import.meta.env.VITE_OTA_URL || 'https://yoshi-ochi.github.io/AquariumStudio/ota/latest.json';
const MANIFEST = 'capawesome-live-update-manifest.json'; // ファイルの一覧（tools/ota/manifest.mjs）
const STORE = 'aquastu.ota';
const MAX_TRIES = 3;
const RECHECK_MS = 60 * 60 * 1000; // 裏から戻ったときに見直す間隔
const LATEST_TIMEOUT_MS = 10000; // latest.json を待つ上限（起動の画面で待つ長さは liveUpdateRules.js の launchWait）
const SWITCH_MS = 5000; // 切り替えを頼んでから、読み込み直しが始まるのを待つ上限

/** @type {null | { LU: any, nativeVersion: string, current: string|null, runningSeq: number, latestUrl: string, needsReload?: boolean }} */
let ctx = null;
let starting = null;
let checking = null;
let lastCheck = 0;
let download = { at: 0, progress: 0 }; // 取っている版の進み具合（0〜1）
/** 確かめた結果（モックの確認用・不具合の調べ用） */
export const otaStatus = { phase: 'off', detail: '' };

const load = () => {
  try {
    return { tries: {}, blocked: [], ...JSON.parse(localStorage.getItem(STORE) ?? '{}') };
  } catch {
    return { tries: {}, blocked: [] };
  }
};
const save = (s) => localStorage.setItem(STORE, JSON.stringify(s));
const block = (id) => {
  const s = load();
  if (!s.blocked.includes(id)) s.blocked = [...s.blocked, id].slice(-50);
  delete s.tries[id];
  save(s);
};
const status = (phase, detail = '') => {
  Object.assign(otaStatus, { phase, detail });
  if (phase === 'error') console.warn('[ota]', detail);
};

/** プラグイン（実機）か、アプリ用のプレビューで ?ota-mock を付けたときのモック。プラグインは包んで返す（then を持つように見えるため） */
function pick() {
  if (Capacitor.isNativePlatform()) return { LU: LiveUpdate, latestUrl: LATEST_URL };
  const q = new URLSearchParams(location.search);
  if (import.meta.env.MODE !== 'app' || !q.has('ota-mock')) return null;
  window.__ota = { status: otaStatus, check: () => checkForUpdate() }; // 確認用
  return { LU: createLiveUpdateMock({ build: BUILD, nativeVersion: q.get('ota-native') }), latestUrl: q.get('ota-url') || './ota-test/latest.json' };
}

function showVersion() {
  const el = document.querySelector('.splash-ver');
  if (el && ctx) el.textContent = versionLabel(ctx.nativeVersion, ctx.current);
}

/** 起動の最初に呼ぶ（待たなくてよい） */
export function startLiveUpdate() {
  starting ??= start();
  return starting;
}

async function start() {
  const picked = pick();
  if (!picked || !BUILD) return;
  try {
    const r = await picked.LU.ready();
    if (r.rollback && r.previousBundleId) block(r.previousBundleId); // 時間切れで同梱の版へ戻された
    const { versionName } = await picked.LU.getVersionName();
    const current = r.currentBundleId ?? null;
    ctx = { ...picked, nativeVersion: versionName, current, runningSeq: parseBundleId(current)?.seq ?? BUILD.seq };
    ctx.LU.addListener('downloadBundleProgress', (e) => (download.progress = Math.min(1, e.progress))).catch(() => {});
    showVersion();
    status('ready', current ?? 'bundled');
    if (!current) return;
    // 準備まで届かない起動が続いたら、その版をやめて同梱の版へ戻す
    const s = load();
    s.tries[current] = (s.tries[current] ?? 0) + 1;
    save(s);
    if (s.tries[current] > MAX_TRIES) {
      block(current);
      status('rollback', current);
      await ctx.LU.reset();
      await ctx.LU.reload();
    }
  } catch (err) {
    status('error', err?.message ?? String(err));
  }
}

/**
 * 起動の画面で、重い準備の前に呼ぶ：新しい版があれば取って、その場で切り替える（切り替えるときは戻らない）。
 * 戻ってきたら、今の版のまま起動を続ける
 * @param {(ratio: number) => void} onProgress 取っている間の進み具合（0〜1）
 */
export async function updateOnLaunch(onProgress) {
  if (!starting) return;
  let done = false;
  const work = starting.then(() => (ctx ? checkForUpdate() : null)).finally(() => (done = true));
  const id = await Promise.race([work, patience(() => done, onProgress)]);
  // 同じ版への切り替えは1回だけ（切り替わらない端末で、読み込み直しを繰り返さないように）
  const s = load();
  if (!id || s.switched === id) return;
  s.switched = id;
  delete s.tries[ctx.current]; // 今の版は壊れていない（準備の途中でやめるだけ）
  save(s);
  status('switching', id);
  try {
    await ctx.LU.reload();
    await sleep(SWITCH_MS);
    await ctx.LU.ready(); // 切り替わらなかった：戻すための見張りを止めて、今の版で続ける
  } catch (err) {
    status('error', err?.message ?? String(err));
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** 起動の画面で待てる間だけ待つ。遅いときは先に進む（取るのは裏で続く） */
async function patience(isDone, onProgress) {
  const t0 = performance.now();
  while (!isDone()) {
    const now = performance.now();
    const loading = otaStatus.phase === 'downloading';
    if (loading) onProgress?.(download.progress);
    if (!launchWait(loading ? { loading, ms: now - download.at, progress: download.progress } : { ms: now - t0 })) return null;
    await sleep(100);
  }
  return new Promise(() => {}); // work の結果を使う
}

/** 起動の準備（3D の用意）が済んだら呼ぶ。この版は動くと記録し、裏で新しい版を探す */
export async function liveUpdateBooted() {
  await starting;
  if (!ctx) return;
  if (ctx.current) {
    const s = load();
    delete s.tries[ctx.current];
    delete s.switched; // 切り替えはうまくいった
    save(s);
  }
  setTimeout(() => checkForUpdate(), 3000);
  App.addListener?.('resume', () => Date.now() - lastCheck > RECHECK_MS && checkForUpdate()).catch?.(() => {});
}

/** 起動に失敗したとき（boot の catch）。OTA の版なら、次は同梱の版で起動する */
export async function liveUpdateBootFailed(err) {
  if (!ctx?.current || /WebGL/i.test(err?.message ?? '')) return;
  block(ctx.current);
  try {
    await ctx.LU.reset();
    ctx.needsReload = true;
  } catch (e) {
    status('error', e?.message ?? String(e));
  }
}

/** 「読み込み直す」。OTA の版を戻したときは、同梱の版で読み込み直す */
export const reloadApp = () => (ctx?.needsReload ? ctx.LU.reload() : location.reload());

/** latest.json を見て、新しい版があれば取って次の起動の版にする。次の版にしたら、その名前を返す */
export function checkForUpdate() {
  if (!ctx) return Promise.resolve();
  checking ??= run().finally(() => (checking = null));
  return checking;
}

async function run() {
  lastCheck = Date.now();
  const { LU } = ctx;
  try {
    status('checking');
    const latest = await fetchLatest();
    if (typeof latest === 'number') return status('none', `latest.json ${latest}`); // 配っていない（保留中など）
    const native = await LU.getBlockedBundles().catch(() => ({ bundleIds: [] }));
    const blocked = [...load().blocked, ...(native.bundleIds ?? [])];
    const verdict = judgeLatest(latest, { nativeVersion: ctx.nativeVersion, runningSeq: ctx.runningSeq, blocked });
    if (verdict !== 'ok') return status('skip', verdict);
    const { bundleIds } = await LU.getBundles();
    if (!bundleIds.includes(latest.id)) {
      download = { at: performance.now(), progress: 0 };
      status('downloading', latest.id);
      if (!(await downloadDiff(LU, latest))) {
        download = { at: performance.now(), progress: 0 };
        // checksum：取ったあとプラグインが SHA-256 を確かめ、違えば捨てる
        await LU.downloadBundle({ url: new URL(latest.url, latest.from).href, bundleId: latest.id, checksum: latest.sha256 });
      }
    }
    const { bundleId: next } = await LU.getNextBundle();
    if (next !== latest.id) await LU.setNextBundle({ bundleId: latest.id });
    status('next', latest.id); // 起動の画面で待っていればすぐに、そうでなければ次にアプリを開いたときに切り替わる
    return latest.id;
  } catch (err) {
    status('error', err?.message ?? String(err));
  }
}

/** 変わったファイルだけを取る（同じ中身のファイルは、プラグインが動いている版から写す）。取れたら true。だめなら zip にする */
async function downloadDiff(LU, latest) {
  if (!latest.files) return false;
  try {
    const [mine, next] = await Promise.all([fetchList(new URL(MANIFEST, document.baseURI)), fetchList(`${latest.files}?href=${MANIFEST}`)]);
    const plan = diffPlan(mine, next, latest.size);
    if (!plan) return false;
    status('downloading', `${latest.id} 差分 ${plan.count} ファイル ${(plan.bytes / 1e6).toFixed(1)}MB`);
    await LU.downloadBundle({ artifactType: 'manifest', url: latest.files, bundleId: latest.id });
    return true;
  } catch (err) {
    console.warn('[ota] 差分で取れないので zip にします', err?.message ?? err);
    return false;
  }
}

/** ファイルの一覧。無ければ null（一覧が入る前の版） */
async function fetchList(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), LATEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    return res.ok ? await res.json().catch(() => null) : null;
  } finally {
    clearTimeout(timer);
  }
}

/** latest.json の中身。無いときは HTTP の状態の番号 */
async function fetchLatest() {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), LATEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${ctx.latestUrl}${ctx.latestUrl.includes('?') ? '&' : '?'}t=${Date.now()}`, { cache: 'no-store', signal: ctl.signal });
    return res.ok ? { ...(await res.json()), from: res.url } : res.status; // from：zip の URL はここからの相対
  } finally {
    clearTimeout(timer);
  }
}
