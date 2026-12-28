/**
 * アプリ用ビルドで、ミニゲームの文字（Dela Gothic One・Zen Kaku Gothic New）のうち、使わない分割ファイルを外す。
 * ミニゲームに出る文は決まっているので、その文字（訳を含む）を1つも持たないファイルは読まれることがない。
 * 本体の丸ゴシックは、利用者が付けた名前にどの字も出るので外さない。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const FONTS = /@fontsource[\\/](dela-gothic-one|zen-kaku-gothic-new)[\\/]/;
let used = null;

function usedChars() {
  const set = new Set();
  const add = (p) => {
    if (fs.statSync(p).isDirectory()) for (const f of fs.readdirSync(p)) add(path.join(p, f));
    else if (/\.(js|css|html)$/.test(p)) for (const c of fs.readFileSync(p, 'utf8')) set.add(c.codePointAt(0));
  };
  add(path.join(ROOT, 'src/minigames'));
  add(path.join(ROOT, 'minigames'));
  for (const lang of fs.readdirSync(path.join(ROOT, 'src/i18n'))) {
    const f = path.join(ROOT, 'src/i18n', lang, 'minigames.js');
    if (fs.existsSync(f)) add(f);
  }
  for (let c = 0x20; c < 0x100; c++) set.add(c); // 英数字と記号
  for (let c = 0x3000; c < 0x3100; c++) set.add(c); // かな
  return set;
}

/** CSS の @font-face のうち、使う文字を持つものだけを残す */
export function pruneFonts(code, id) {
  if (!FONTS.test(id)) return code;
  used ??= usedChars();
  return code.replace(/@font-face\s*{[^}]*}/g, (block) => {
    const ranges = block.match(/unicode-range:\s*([^;}]*)/)?.[1];
    if (!ranges) return block;
    const hit = ranges.split(',').some((r) => {
      const [a, b = a] = r.trim().slice(2).split('-').map((h) => Number.parseInt(h, 16));
      for (let c = a; c <= b; c++) if (used.has(c)) return true;
      return false;
    });
    return hit ? block : '';
  });
}
