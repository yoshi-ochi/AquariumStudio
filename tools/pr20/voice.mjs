/**
 * 字幕（films/captions.js）から、ずんだもんの声を作る（開発用）。決まりは docs/sns/reel-edit.md。04（癒しの回）は声なし。
 *   node tools/pr20/voice.mjs <出力フォルダ>（VOICEVOX エンジンが 127.0.0.1:50021 で動いていること）
 * 台詞が次の字幕にかかるときは、速さを 1.45 まで上げ、それでも入らなければ知らせる
 */
import fs from 'node:fs';
import path from 'node:path';
import { CAPS } from './films/captions.js';

const ENGINE = 'http://127.0.0.1:50021';
const OUT = process.argv[2];
const ONLY = process.argv.slice(3);
/** 読みの直し（字幕と読みが違う物だけ） */
const READ = [['120羽', 'ひゃくにじゅうわ'], ['1羽', 'いちわ'], ['約1万匹', 'やく、いちまんびき'], ['1匹も', 'いっぴきも'], ['何匹', 'なんびき'], ['18匹', 'じゅうはっぴき'], ['いちばん', '一番'], ['10〜20分', 'じゅっぷんから、にじゅっぷん'], ['24m', 'にじゅうよんメートル'], ['10m', 'じゅうメートル'], ['1000m', 'せんメートル'], ['数m', '数メートル'], ['1本', 'いっぽん'], ['底', 'そこ'], ['縞', 'しま'], ['翼で「飛ぶ」', 'つばさで、飛ぶ'], ['海草', 'かいそう'], ['いちばん大きい子', '一番大きい子'], ['45秒', 'よんじゅうごびょう']];
export const spoken = (cap) => READ.reduce((s, [a, b]) => s.replaceAll(a, b), cap.replace(/([^、。…？！])\n/g, '$1、').replace(/\n/g, '')).replace(/[「」]/g, '');

const speakers = await fetch(`${ENGINE}/speakers`).then((r) => r.json());
const id = speakers.find((s) => s.name === 'ずんだもん').styles.find((s) => s.name === 'ノーマル').id;
const secs = (b) => (b.length - 44) / (b.readUInt32LE(28));

for (const [key, caps] of Object.entries(CAPS)) {
  const no = String(key).padStart(2, '0');
  if (no === '04' || (ONLY.length && !ONLY.includes(no))) continue;
  const lines = [...caps.map(([at, , cap]) => ({ at: at + 0.15, text: spoken(cap) })), { at: 41.2, text: '水族館をつくるゲーム、アクスタ' }];
  const list = [];
  for (const [i, l] of lines.entries()) {
    if (/な?のだ[。、！？…]*$/.test(l.text)) throw new Error(`語尾：${l.text}`);
    const room = (lines[i + 1]?.at ?? 44.6) - l.at - 0.1;
    let wav;
    for (const speed of [1.2, 1.3, 1.45]) {
      const q = await fetch(`${ENGINE}/audio_query?speaker=${id}&text=${encodeURIComponent(l.text)}`, { method: 'POST' }).then((r) => r.json());
      Object.assign(q, { speedScale: speed, outputSamplingRate: 48000, outputStereo: true });
      wav = Buffer.from(await fetch(`${ENGINE}/synthesis?speaker=${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q) }).then((r) => r.arrayBuffer()));
      if (secs(wav) <= room) break;
      if (speed === 1.45) console.log(`✗ ${no} ${l.at} 入らない（${secs(wav).toFixed(1)} > ${room.toFixed(1)}秒）：${l.text}`);
    }
    const file = path.join(OUT, `voice-${no}-${i}.wav`);
    fs.writeFileSync(file, wav);
    list.push({ at: l.at, file, sec: +secs(wav).toFixed(2), text: l.text });
  }
  fs.writeFileSync(path.join(OUT, `voice-${no}.json`), JSON.stringify(list, null, 1));
  console.log(no, list.map((l) => `${l.at.toFixed(1)}+${l.sec}`).join(' '));
}
