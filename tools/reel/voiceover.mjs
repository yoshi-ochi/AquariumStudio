/**
 * リールに声（VOICEVOX）と曲を重ねる。決まりは docs/sns/reel-edit.md。
 *   node tools/reel/voiceover.mjs docs/sns/voice/reel-01.json
 *
 * 前提：VOICEVOX エンジンが 127.0.0.1:50021 で動いていること（D:\tools\voicevox\windows-cpu\run.exe）、ffmpeg があること。
 * 台詞の語尾に「のだ」「なのだ」があれば止める（編集の決まり）。台詞が次の台詞や動画の終わりにかかるときも止める。
 * 出来た MP4 は faststart 済み（Threads・Instagram の条件）。動画と音は git に入れない。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENGINE = process.env.VOICEVOX_URL ?? 'http://127.0.0.1:50021';
const BGM_VOLUME = 0.45; // 約 -7dB。声より下、水の音より上で聞こえる大きさ
const NG_ENDING = /(な?のだ)[。、！？!?…ー〜\s]*$/;

const file = process.argv[2];
if (!file) {
  console.error('使い方：node tools/reel/voiceover.mjs docs/sns/voice/<名前>.json');
  process.exit(1);
}
const cfg = JSON.parse(fs.readFileSync(path.resolve(ROOT, file), 'utf8'));
const abs = (p) => path.resolve(ROOT, p);
const ffprobe = (f, entry) => execFileSync('ffprobe', ['-v', 'error', '-show_entries', entry, '-of', 'default=nw=1:nk=1', f], { encoding: 'utf8' }).trim();

// 1. 決まりの点検（語尾）
const bad = cfg.lines.filter((l) => NG_ENDING.test(l.text));
if (bad.length) {
  for (const l of bad) console.error(`✗ 語尾に「のだ」があります：${l.text}`);
  process.exit(1);
}

// 2. 話者
const speakers = await fetch(`${ENGINE}/speakers`).then((r) => r.json()).catch(() => null);
if (!speakers) {
  console.error(`VOICEVOX エンジンに繋がりません（${ENGINE}）。run.exe を起動してください。`);
  process.exit(1);
}
const style = speakers.find((s) => s.name === cfg.speaker)?.styles.find((s) => s.name === (cfg.style ?? 'ノーマル'));
if (!style) {
  console.error(`話者が見つかりません：${cfg.speaker} / ${cfg.style}`);
  process.exit(1);
}

// 3. 台詞ごとに声を作る
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voiceover-'));
const total = Number(ffprobe(abs(cfg.base), 'format=duration'));
const wavs = [];
for (const [i, l] of cfg.lines.entries()) {
  const q = await fetch(`${ENGINE}/audio_query?speaker=${style.id}&text=${encodeURIComponent(l.text)}`, { method: 'POST' }).then((r) => r.json());
  q.speedScale = l.speed ?? cfg.speed ?? 1.1;
  q.outputSamplingRate = 48000;
  q.outputStereo = true;
  const wav = Buffer.from(await fetch(`${ENGINE}/synthesis?speaker=${style.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q) }).then((r) => r.arrayBuffer()));
  const out = path.join(tmp, `l${i}.wav`);
  fs.writeFileSync(out, wav);
  const len = Number(ffprobe(out, 'format=duration'));
  const end = l.at + len;
  const next = cfg.lines[i + 1]?.at ?? total;
  console.log(`  ${l.at.toFixed(1)}〜${end.toFixed(1)}秒  ${l.text}`);
  if (end > next + 0.05) {
    console.error(`✗ 次の台詞（${next}秒）にかかります。台詞を短くするか、at か speed を変えてください。`);
    process.exit(1);
  }
  wavs.push({ out, at: l.at });
}

// 4. 重ねる：元の音（水の音）＋声＋曲（小さく、入りと終わりをなじませる）
const inputs = ['-i', abs(cfg.base), ...(cfg.bgm ? ['-i', abs(cfg.bgm)] : []), ...wavs.flatMap((w) => ['-i', w.out])];
const v0 = cfg.bgm ? 2 : 1;
const parts = [];
const mix = ['[0:a]'];
if (cfg.bgm) {
  parts.push(`[1:a]volume=${BGM_VOLUME},afade=t=in:d=1,afade=t=out:st=${(total - 1.5).toFixed(2)}:d=1.5[m]`);
  mix.push('[m]');
}
wavs.forEach((w, i) => {
  const ms = Math.round(w.at * 1000);
  parts.push(`[${v0 + i}:a]adelay=${ms}|${ms}[v${i}]`);
  mix.push(`[v${i}]`);
});
parts.push(`${mix.join('')}amix=inputs=${mix.length}:duration=first:normalize=0,alimiter=limit=0.95[a]`);
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', parts.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', abs(cfg.out)], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`✓ ${cfg.out}（${(fs.statSync(abs(cfg.out)).size / 1048576).toFixed(1)}MB）。投稿文に「音声：VOICEVOX:${cfg.speaker}」を入れる。`);
