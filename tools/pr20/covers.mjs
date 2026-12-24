/** 表紙を作る（開発用）：node tools/pr20/covers.mjs <撮影の出力フォルダ> docs/sns/pr20 [01 02 …]。題は posts.mjs の cover */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { POSTS } from './posts.mjs';

const [OUT, DEST, ...ONLY] = process.argv.slice(2);
for (const p of POSTS) {
  if (ONLY.length && !ONLY.includes(p.id.slice(0, 2))) continue;
  execFileSync('py', ['tools/reel/cover.py', path.join(OUT, `${p.id}-still.jpg`), OUT, ...p.cover, '--bold'], { stdio: 'inherit' });
  fs.copyFileSync(path.join(OUT, 'cover.jpg'), path.join(DEST, `${p.id}-cover.jpg`));
}
