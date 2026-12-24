import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../..', import.meta.url));

/** 引数（弾の番号か id。混ぜてよい。空なら全部）を id の一覧にする。弾の id は batches/lifeNN.js の beh の並び */
export async function idsOf(args) {
  const nums = [...Array.from({ length: 11 }, (_, i) => String(70 + i)), '95'];
  const of = async (n) => Object.keys((await import(new URL(`../../src/expedition/batches/life${n}.js`, import.meta.url))).default.beh);
  const list = [];
  for (const a of args.length ? args : nums) list.push(...(nums.includes(a) ? await of(a) : [a]));
  return [...new Set(list)];
}

/** このフォルダの src/ をそのまま読む Vite。設定ファイルは読まず、サーバー（Supabase）の値は空にして、外へは何も送らない */
export async function openVite(server = {}) {
  process.env.VITE_SUPABASE_URL = '';
  process.env.VITE_SUPABASE_ANON_KEY = '';
  const { createServer } = await import('vite');
  return createServer({ root: ROOT, configFile: false, envDir: path.join(ROOT, 'tools/batch'), server: { watch: null, hmr: false, ...server }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] }, cacheDir: path.join(ROOT, `node_modules/.vite-batch-${process.pid}`) });
}
export const dropCache = () => fs.rmSync(path.join(ROOT, `node_modules/.vite-batch-${process.pid}`), { recursive: true, force: true });
