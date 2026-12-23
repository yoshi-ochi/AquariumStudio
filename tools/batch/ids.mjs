import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../..', import.meta.url));

/** 引数（弾の番号か id。混ぜてよい。空なら全部）を id の一覧にする。弾の id は batches/lifeNN.js の ids（無ければ beh の並び） */
export async function idsOf(args) {
  const nums = Array.from({ length: 17 }, (_, i) => String(70 + i));
  const of = async (n) => { const l = (await import(new URL(`../../src/expedition/batches/life${n}.js`, import.meta.url))).default; return l.ids?.trim().split(/\s+/) ?? Object.keys(l.beh); };
  const list = [];
  for (const a of args.length ? args : nums) list.push(...(nums.includes(a) ? await of(a) : [a]));
  return [...new Set(list)];
}

/** 同時に動かすのは2つまで（RAM 8GB）。空くまで待つ。持ち主のプロセスが終わった枠は使い直す */
async function takeSlot(max = 2) {
  const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
  for (;;) {
    for (let k = 0; k < max; k++) {
      const file = path.join(os.tmpdir(), `aquarium-batch-slot${k}`);
      try {
        if (fs.existsSync(file) && !alive(+fs.readFileSync(file, 'utf8'))) fs.rmSync(file, { force: true });
        fs.writeFileSync(file, String(process.pid), { flag: 'wx' });
        process.once('exit', () => fs.rmSync(file, { force: true }));
        return;
      } catch { /* ほかのプロセスが使っている */ }
    }
    await new Promise((ok) => setTimeout(ok, 700));
  }
}

/** このフォルダの src/ をそのまま読む Vite。設定ファイルは読まず、サーバー（Supabase）の値は空にして、外へは何も送らない */
export async function openVite(server = {}) {
  await takeSlot();
  process.env.VITE_SUPABASE_URL = '';
  process.env.VITE_SUPABASE_ANON_KEY = '';
  const { createServer } = await import('vite');
  return createServer({ root: ROOT, configFile: false, envDir: path.join(ROOT, 'tools/batch'), server: { watch: null, hmr: false, ...server }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] }, cacheDir: path.join(ROOT, `node_modules/.vite-batch-${process.pid}`) });
}
export const dropCache = () => fs.rmSync(path.join(ROOT, `node_modules/.vite-batch-${process.pid}`), { recursive: true, force: true });
