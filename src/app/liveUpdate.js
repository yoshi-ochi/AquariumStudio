/**
 * iPhone アプリのライブアップデート（OTA。@capawesome/capacitor-live-update を自前の配信で使う）。
 * 運用と、何を OTA で出すかは docs/iphone-release.md の「ライブアップデート」。
 *
 *   起動直後 startLiveUpdate()：ready() で「動いた」と知らせる（20 秒以内に来なければ、プラグインが同梱の版へ戻す）
 *   準備が済んだら liveUpdateBooted()：裏で latest.json を見て、新しければ取って SHA-256 を確かめ、次の起動の版にする
 *   起動に MAX_TRIES 回続けて失敗した OTA の版は、同梱の版へ戻して二度と取らない
 * 今の起動中には切り替えない（読み込み直しで遊んでいる途中が消えないように）。Web版では何もしない。
 */
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { LiveUpdate } from '@capawesome/capacitor-live-update';
import { judgeLatest, parseBundleId, versionLabel } from './liveUpdateRules.js';
import { createLiveUpdateMock } from './liveUpdateMock.js';

/** アプリの Web の版（vite.config.js）。Web版では null */
const BUILD = typeof __APP_BUILD__ === 'undefined' ? null : __APP_BUILD__;
const LATEST_URL = import.meta.env.VITE_OTA_URL || 'https://yoshi-ochi.github.io/AquariumStudio/ota/latest.json';
const STORE = 'aquastu.ota';
const MAX_TRIES = 3;
const RECHECK_MS = 60 * 60 * 1000; // 裏から戻ったときに見直す間隔

/** @type {null | { LU: any, nativeVersion: string, current: string|null, runningSeq: number, latestUrl: string, needsReload?: boolean }} */
let ctx = null;
let starting = null;
let checking = null;
let lastCheck = 0;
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

/** 起動の準備（3D の用意）が済んだら呼ぶ。この版は動くと記録し、裏で新しい版を探す */
export async function liveUpdateBooted() {
  await starting;
  if (!ctx) return;
  if (ctx.current) {
    const s = load();
    delete s.tries[ctx.current];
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

/** latest.json を見て、新しい版があれば取って次の起動の版にする */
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
    const res = await fetch(`${ctx.latestUrl}${ctx.latestUrl.includes('?') ? '&' : '?'}t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return status('none', `latest.json ${res.status}`); // 配っていない（保留中など）
    const latest = await res.json();
    const native = await LU.getBlockedBundles().catch(() => ({ bundleIds: [] }));
    const blocked = [...load().blocked, ...(native.bundleIds ?? [])];
    const verdict = judgeLatest(latest, { nativeVersion: ctx.nativeVersion, runningSeq: ctx.runningSeq, blocked });
    if (verdict !== 'ok') return status('skip', verdict);
    const { bundleIds } = await LU.getBundles();
    if (!bundleIds.includes(latest.id)) {
      status('downloading', latest.id);
      // checksum：取ったあとプラグインが SHA-256 を確かめ、違えば捨てる
      await LU.downloadBundle({ url: new URL(latest.url, res.url).href, bundleId: latest.id, checksum: latest.sha256 });
    }
    const { bundleId: next } = await LU.getNextBundle();
    if (next !== latest.id) await LU.setNextBundle({ bundleId: latest.id });
    status('next', latest.id); // 次にアプリを開いたときに切り替わる
  } catch (err) {
    status('error', err?.message ?? String(err));
  }
}
