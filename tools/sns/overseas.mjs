/**
 * 海外版リールの予約ファイルを作る（言語ごとの Instagram。手順は docs/sns/overseas.md）。
 *   node tools/sns/overseas.mjs --start 2027-01-10            … docs/sns/posts/overseas.json を作る（1日1本。各地の朝 10:00）
 *   node tools/sns/overseas.mjs --start 2027-01-10 --only en,ko … その言語だけ
 *   node tools/sns/overseas.mjs --dated                        … 文面に "at"（日時）を書いた動画だけを docs/sns/posts/overseas-dated.json に作る
 *   npm run sns:add -- docs/sns/posts/overseas.json --days 5   … 5日先までを下書きとして入れる（続きは後日また同じ行で）
 *
 * 文面は docs/sns/overseas-captions.json（動画の順。続きは必ず最後に足す：並びが予約の目印になるため、途中に入れたり消したりしない）。
 * 日を決めて出す動画は "at": "2027-01-02T10:00"（各地の時刻。言語で変えるなら { "default": …, "zh-TW": … }）を書く。1日1本の順番には入らない。
 * 動画は D:/AquariumStudio_reels/voice/<言語>/（SNS_REELS で変えられる）。置き場が1GBまでなので、軽くした写しを light/<言語>/ に作って使う（元は触らない）。
 * 表紙は先に node tools/sns/overseasCover.mjs で作っておく（無ければ止まる）。
 * いまの overseas.json で "posted": true の行は、そのまま残す（投稿済みの記録）。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { coverPath } from './overseasCover.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const REELS = process.env.SNS_REELS ?? 'D:/AquariumStudio_reels';
/** 投稿先と、その土地の時差。順番は予約の目印に使うので変えない（足すときは最後に） */
const TARGETS = [['en', '-05:00'], ['ko', '+09:00'], ['zh-TW', '+08:00'], ['zh-HK', '+08:00'], ['es', '-06:00'], ['th', '+07:00']];
const HOUR = '10:00';

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const dated = args.includes('--dated');
const start = dated ? '2027-01-01' : opt('--start');
const only = opt('--only')?.split(',') ?? TARGETS.map(([l]) => l);
const unknown = only.filter((l) => !TARGETS.some(([x]) => x === l));
if (!/^\d{4}-\d\d-\d\d$/.test(start ?? '') || Number.isNaN(Date.parse(start)) || unknown.length) {
  console.error(unknown.length ? `知らない言語：${unknown.join(', ')}` : '使い方：node tools/sns/overseas.mjs --start 2027-01-10 [--only en,ko]');
  process.exit(1);
}
const day = (n) => new Date(Date.parse(`${start}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);

/** Intel の GPU（1本 約10秒）。使えない PC では x264（約1分） */
const CODECS = [
  ['-c:v', 'h264_qsv', '-preset', 'slow', '-b:v', '5M', '-maxrate', '6M', '-bufsize', '12M'],
  ['-threads', '4', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-maxrate', '5M', '-bufsize', '10M', '-pix_fmt', 'yuv420p'],
];
function encode(src, dest) {
  const run = (codec, stdio) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, ...codec, '-c:a', 'copy', '-movflags', '+faststart', dest], { stdio });
  try {
    run(CODECS[0], 'ignore');
  } catch {
    run(CODECS[1], 'inherit');
  }
}

/** 軽くした写し。途中で止まった半端なファイルを使わないよう、別名で書き出してから名前を変える */
function light(video, lang) {
  const src = path.join(REELS, 'voice', lang, `${video}_${lang}_voice.mp4`);
  const dest = path.join(REELS, 'light', lang, path.basename(src));
  if (!fs.existsSync(src)) throw new Error(`動画がありません：${src}`);
  if (fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= fs.statSync(src).mtimeMs) return dest;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.part.mp4`;
  // もう軽い動画（overseasReel.mjs で作った物は、ほとんどが 5Mbps 以下）は、画質を落とさずそのまま写す
  const sec = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], { encoding: 'utf8' }));
  if ((fs.statSync(src).size * 8) / sec <= 5e6) fs.copyFileSync(src, tmp);
  else encode(src, tmp);
  // 元のほうが小さければ元をそのまま写す
  if (fs.statSync(tmp).size >= fs.statSync(src).size) fs.copyFileSync(src, tmp);
  fs.renameSync(tmp, dest);
  console.log(`  ${path.basename(dest)}：${(fs.statSync(src).size / 1048576).toFixed(1)}MB → ${(fs.statSync(dest).size / 1048576).toFixed(1)}MB`);
  return dest;
}

const videos = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/sns/overseas-captions.json'), 'utf8')).filter((v) => Boolean(v.at) === dated);
const out = path.join(ROOT, `docs/sns/posts/overseas${dated ? '-dated' : ''}.json`);
const before = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')).posts : [];
const posts = [];
/** 表紙の無いまま投稿されないよう、足りなければ止める */
function coverOf(video, lang) {
  const file = coverPath(video, lang);
  if (!fs.existsSync(file)) throw new Error(`表紙がありません（node tools/sns/overseasCover.mjs ${video}）：${file}`);
  return file.replace(/\\/g, '/');
}
videos.forEach(({ video, captions, at }, i) => {
  for (const [lang, tz] of TARGETS) {
    const base = { platform: 'instagram', account: lang, kind: 'reel', at: `${at ? (at[lang] ?? at.default ?? at) : `${day(i)}T${HOUR}`}${tz}` };
    const old = before[posts.length];
    // 使わない言語も場所だけ取っておく（番号がずれないように。posted の行は sns:add が飛ばす）
    if (old?.posted && old.media) posts.push(old);
    else if (!only.includes(lang)) posts.push({ ...base, posted: true, note: '対象外' });
    else if (!captions[lang]) throw new Error(`${video} の ${lang} の文面がありません`);
    else posts.push({ ...base, media: [light(video, lang).replace(/\\/g, '/')], cover: coverOf(video, lang), caption: captions[lang], note: `${video}（${lang}）` });
  }
});
fs.writeFileSync(out, `${JSON.stringify({ posts }, null, 2)}\n`);
console.log(`${videos.length}本 × ${only.length}言語を ${path.relative(ROOT, out).replace(/\\/g, '/')} に書きました${dated ? '' : `（${day(0)}〜${day(videos.length - 1)}）`}。`);
