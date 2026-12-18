/** 数・日時の書式の 'ja-JP' を、言語に合わせた LOCALE（src/i18n/i18n.js）に置き換える（一度きりの下ごしらえ） */
import fs from 'node:fs';
import path from 'node:path';
for (const file of process.argv.slice(2)) {
  let s = fs.readFileSync(file, 'utf8');
  if (!s.includes("'ja-JP'")) continue;
  s = s.replaceAll("'ja-JP'", 'LOCALE');
  const m = s.match(/import \{ ([^}]*) \} from '([^']*i18n\/i18n\.js)';/);
  if (m) s = s.replace(m[0], `import { ${m[1]}, LOCALE } from '${m[2]}';`);
  else {
    let rel = path.relative(path.dirname(path.resolve(file)), path.resolve('src/i18n/i18n.js')).replace(/\\/g, '/');
    if (!rel.startsWith('.')) rel = `./${rel}`;
    const imps = [...s.matchAll(/^import [^;]*;$/gm)];
    const line = `import { LOCALE } from '${rel}';`;
    if (imps.length) { const last = imps.at(-1); s = s.slice(0, last.index + last[0].length) + '\n' + line + s.slice(last.index + last[0].length); }
    else s = line + '\n' + s;
  }
  fs.writeFileSync(file, s);
  console.log(file);
}
