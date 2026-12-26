/**
 * 展示水槽のリール（Day 18 以降）の仕上げ：コマ → MP4 → 声と曲 → 表紙と Threads の画像 → 投稿の下書き JSON。
 *   node tools/reel/exhibitBuild.mjs 18 <コマのフォルダ>        … Day 18 の動画（reel-19）を作る
 *   node tools/reel/exhibitBuild.mjs 18 --post                  … 投稿の下書き JSON だけ作り直す
 * 回ごとの文は tools/reel/exhibitDays.json（キーは Day の数字）。声は docs/sns/voice/reel-NN.json を自動で作って voiceover.mjs に渡す。
 * 前提：ffmpeg、VOICEVOX エンジン（D:\tools\voicevox\windows-cpu\run.exe）、Python（Pillow）。動画と音は git に入れない。
 * 表紙の元のコマは、コマのフォルダの cover/raw.jpg（createReel({ cover: true }).still(16.0, 'cover/raw.jpg', [])）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const day = Number(process.argv[2]);
const frames = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : null;
const postOnly = process.argv.includes('--post');
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/reel/exhibitDays.json'), 'utf8'))[String(day)];
if (!D) throw new Error(`exhibitDays.json に Day ${day} がありません`);
const nn = String(day + 1).padStart(2, '0');
const dir = `docs/sns/reel-${nn}`;
const abs = (p) => path.join(ROOT, p);
fs.mkdirSync(abs(dir), { recursive: true });
const AT = [0.3, 2.8, 4.5, 7.5, 9.2, 12.1, 13.3, 16.5];
const URL = 'https://yoshi-ochi.github.io/AquariumStudio/?utm_source=threads&utm_medium=social&utm_campaign=post';

if (!postOnly) {
  if (!frames) throw new Error('コマのフォルダを渡してください');
  const base = `${dir}/reel-${nn}.mp4`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', path.join(frames, 'f', 'f_%04d.jpg'), '-stream_loop', '-1', '-i', abs('docs/sns/reel-01/water.wav'), '-t', '20', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', abs(base)], { stdio: 'inherit' });
  const voice = {
    speaker: 'ずんだもん',
    style: 'ノーマル',
    base,
    bgm: 'docs/sns/reel-01/bgm_dreamy.wav',
    out: `${dir}/reel-${nn}-zundamon-bgm.mp4`,
    lines: D.voice.map((text, i) => ({ at: AT[i], text, ...((D.speeds?.[i] ?? ([1, 3, 5].includes(i) ? 1.45 : 0)) ? { speed: D.speeds?.[i] ?? 1.45 } : {}) })),
    speed: 1.25,
  };
  fs.writeFileSync(abs(`docs/sns/voice/reel-${nn}.json`), JSON.stringify(voice, null, 2));
  execFileSync('node', [abs('tools/reel/voiceover.mjs'), `docs/sns/voice/reel-${nn}.json`], { stdio: 'inherit', cwd: ROOT });
  const raw = path.join(frames, 'cover', 'raw.jpg');
  if (fs.existsSync(raw)) {
    execFileSync('py', ['-3', abs('tools/reel/cover.py'), raw, abs(dir), ...D.cover, '--tag', `Day ${day}`, '--note', 'ほしい生き物、コメントで募集中', '--threads-labels'], { stdio: 'inherit' });
  } else console.warn('表紙の元のコマ（cover/raw.jpg）がありません');
}

// 投稿の下書き
const at = D.at ?? new Date(Date.UTC(2026, 11, 25 + (day - 18), 1, 0)).toISOString().replace(':00.000Z', '+00:00').replace('T01:00+00:00', 'T10:00+09:00');
const where = D.where.map((s) => `・${s}`).join('\n');
const caption = `Day ${day}｜${D.title}${D.emoji ?? ''}\n\n${D.facts.join('\n')}\n\n会える場所（${D.how ?? '調査隊を出して探す'}）\n${where}\n${D.note ?? '※動画の大きさは実物の比ではなく、水槽の見せ方は演出です。'}\n\n水産系の大学院生が作っている、水族館づくりゲーム「アクスタ」\nWeb版は無料で遊べます（プロフィールのリンクから）\n\n次に追加してほしい生き物を、コメントで募集しています。\n\n音声：VOICEVOX:ずんだもん\n\n${D.tags.join(' ')}`;
const note = `reel-${nn}（Day ${day} ${D.names.join('・')}）`;
const post = {
  posts: [
    { platform: 'instagram', kind: 'reel', at, media: [`${dir}/reel-${nn}-zundamon-bgm.mp4`], cover: `${dir}/cover.jpg`, caption, note },
    { platform: 'threads', kind: 'image', at, media: [`${dir}/threads.jpg`], caption: `${D.title}${D.emoji ?? ''}\n${D.threads}\nほしい生き物があれば、コメントで教えてください。\n${URL}`, options: { topic_tag: 'アクスタ' }, note: `${note}（Threads）` },
  ],
};
fs.writeFileSync(abs(`docs/sns/posts/reel-${nn}.json`), JSON.stringify(post, null, 2));
console.log(`✓ docs/sns/posts/reel-${nn}.json（${at}）`);
