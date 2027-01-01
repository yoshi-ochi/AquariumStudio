/**
 * 海外版リールの表紙（1080×1920）を言語ごとに作る。見た目は日本語の表紙（tools/reel/cover.py）と同じ：札「Day N」・題2行・ゲームの紹介。
 *   node tools/sns/overseasCover.mjs                      … docs/sns/overseas-captions.json の cover がある動画を全部（あるものは飛ばす）
 *   node tools/sns/overseasCover.mjs 1206_clownfish --force … 1本だけ作り直す
 * 出力：D:/AquariumStudio_reels/cover/<言語>/<動画>_<言語>.jpg（overseas.mjs が予約に付ける）
 *
 * cover：{ "t": 秒, "day": 番号, "note": 募集の枠を出すなら true, "title": { "en": ["1行目", "2行目"], … } }
 *   札を「Day N」以外にするときは "tag"、募集の文を変えるときは "note" に、言語ごとの文を書く。
 *   "own": true … その言語の動画のコマをそのまま使う（字幕が題を兼ねる、プレー画面の回）
 *   "master": true … 字幕なしの元（D:/AquariumStudio_reels/master/<動画>.mp4）のコマを使う（tools/sns/overseasReel.mjs で作った回）
 *   "wipe": "x=…:y=…:w=…:h=…" … 字幕に濃い下地がある動画で、下地ごと周りの色で埋める（ffmpeg の delogo）
 *   "shade": true … 背景が明るい回で、題のうしろを紺で暗くする
 * 絵は動画の t 秒のコマ。字幕は白い字で言語ごとに形が違うので、全言語の同じコマの暗いほうを取ると消える。
 * 字は Edge の画面で描く（タイ語の声調記号を正しく重ねるため）。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const REELS = process.env.SNS_REELS ?? 'D:/AquariumStudio_reels';
const EDGE = process.env.SNS_EDGE ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
/** 字幕を消すのに重ねる言語（日本語版は下にも字幕があるので使わない） */
const LAYERS = ['en', 'ko', 'zh-CN', 'zh-TW', 'zh-HK', 'es', 'th'];
/** 紹介の文は動画の最後の字幕と同じ */
export const LOOK = {
  en: { font: 'Segoe UI', brand: 'Aquarium Studio: an aquarium-building game', note: 'Tell us which creature you want next' },
  ko: { font: 'Malgun Gothic', brand: '수족관을 만드는 게임 ‘Aquarium Studio’', note: '만나고 싶은 생물, 댓글로 모집 중' },
  'zh-TW': { font: 'Microsoft JhengHei', brand: '打造水族館的遊戲「Aquarium Studio」', note: '想看的生物，留言告訴我們' },
  'zh-HK': { font: 'Microsoft JhengHei', brand: '打造水族館的遊戲「Aquarium Studio」', note: '想見到的生物，留言告訴我們' },
  es: { font: 'Segoe UI', brand: 'Aquarium Studio: crea tu propio acuario', note: 'Cuéntanos qué animal quieres ver' },
  th: { font: 'Leelawadee UI', brand: 'เกมสร้างพิพิธภัณฑ์สัตว์น้ำ “Aquarium Studio”', note: 'อยากเจอสัตว์ตัวไหน บอกเราในคอมเมนต์' },
};
export const coverPath = (video, lang) => path.join(REELS, 'cover', lang, `${video}_${lang}.jpg`);

function frame(video, { t, wipe, master }, out) {
  if (master) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', path.join(REELS, 'master', `${video}.mp4`), '-frames:v', '1', out]);
    return;
  }
  const inputs = LAYERS.flatMap((l) => ['-ss', String(t), '-i', path.join(REELS, l, `${video}_${l}.mp4`)]);
  const graph = LAYERS.map((_, i) => `[${i}:v]format=gbrp[a${i}]`);
  LAYERS.slice(1).forEach((_, i) => graph.push(`[${i ? `b${i}` : 'a0'}][a${i + 1}]blend=all_mode=darken[b${i + 1}]`));
  graph.push(`[b${LAYERS.length - 1}]${wipe ? `delogo=${wipe}` : 'null'}[out]`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', graph.join(';'), '-map', '[out]', '-frames:v', '1', out]);
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** 表紙1枚分。幅が 980px を超える行は、字を小さくして収める */
function card(lang, { day, tag, note, title, shade }, height) {
  const { font, brand, note: ask } = LOOK[lang];
  const badge = tag?.[lang] ?? (day ? `Day ${day}` : '');
  // 4:5 の動画（館内を歩く回）は、上の余白に置く
  const top = height < 1920 ? 110 : badge ? 455 : 355;
  const line = (text, y, size, color, cls = '') => `<div class="l ${cls}" style="top:${y}px;font-size:${size}px;color:${color}"><span>${esc(text)}</span></div>`;
  return `<section lang="${lang}" style="font-family:'${font}'">${shade ? '<i class="shade"></i>' : ''}${badge ? line(badge, 333, 58, '#0b2247', 'tag') : ''}${title[lang].map((s, i) => line(s, top + i * 96, 76, '#fff')).join('')}${line(brand, top - 13 + title[lang].length * 96, 44, '#bfe1ff')}${note ? line(note[lang] ?? ask, top + 80 + title[lang].length * 96, 42, '#fff', 'ask') : ''}</section>`;
}
const html = (bg, langs, cover, height) => `<!doctype html><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}body{width:${1080 * langs.length}px;height:${height}px;overflow:hidden;display:flex}
section{position:relative;width:1080px;height:${height}px;overflow:hidden;background:url("${bg}") 0 0/1080px ${height}px;font-weight:700}
.l{position:absolute;left:0;width:1080px;text-align:center;white-space:nowrap;transform:translateY(-50%);line-height:1.2}
.shade{position:absolute;inset:0;background:linear-gradient(rgba(7,24,54,.82) 0,rgba(7,24,54,.82) 720px,rgba(7,24,54,0) 960px)}
.tag span,.ask span{display:inline-block;border-radius:46px}
.tag span{background:#ffd84a;padding:10px 38px}.ask span{background:#0b2247;border:3px solid #fff;padding:12px 36px}
</style>${langs.map((l) => card(l, cover, height)).join('')}
<script>for(const d of document.querySelectorAll('.l')){const s=d.firstChild;while(s.getBoundingClientRect().width>980)d.style.fontSize=parseFloat(getComputedStyle(d).fontSize)-1+'px'}</script>`;

/** 全言語を横に並べた1枚を撮って切り分ける（Edge の起動が遅いので、1本につき1回で済ませる） */
function shoot(tmp, bg, video, langs, cover) {
  const height = fs.readFileSync(bg).readUInt32BE(20); // PNG の高さ
  const page = path.join(tmp, `${video}.html`);
  const png = path.join(tmp, `${video}_all.png`);
  fs.writeFileSync(page, html(pathToFileURL(bg).href, langs, cover, height));
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--disable-sync', '--hide-scrollbars', '--force-device-scale-factor=1', `--user-data-dir=${path.join(tmp, 'edge')}`, `--window-size=${1080 * langs.length},${height}`, `--screenshot=${png}`, pathToFileURL(page).href], { stdio: 'ignore', timeout: 90000 });
  const cuts = langs.map((_, i) => `[0:v]crop=1080:${height}:${1080 * i}:0[c${i}]`).join(';');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-filter_complex', cuts, ...langs.flatMap((l, i) => ['-map', `[c${i}]`, '-q:v', '2', coverPath(video, l)])]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const pick = args.filter((a) => !a.startsWith('--'));
  const videos = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/sns/overseas-captions.json'), 'utf8')).filter((v) => v.cover && (!pick.length || pick.includes(v.video)));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'overseas-cover-'));
  try {
    for (const { video, cover } of videos) {
      const langs = Object.keys(LOOK).filter((l) => force || !fs.existsSync(coverPath(video, l)));
      if (!langs.length) continue;
      for (const l of langs) fs.mkdirSync(path.dirname(coverPath(video, l)), { recursive: true });
      if (cover.own) {
        for (const l of langs) execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(cover.t), '-i', path.join(REELS, l, `${video}_${l}.mp4`), '-frames:v', '1', '-q:v', '2', coverPath(video, l)]);
      } else {
        const bg = path.join(tmp, `${video}.png`);
        frame(video, cover, bg);
        shoot(tmp, bg, video, langs, cover);
      }
      console.log(`${video}：${langs.join(' ')}`);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}
