/**
 * SNS予約の下書きの点検（tools/sns/add.mjs から使う）。Meta の公式の仕様（docs/sns/auto-post.md の「仕様」）に合わせる。
 * 戻り値：{ errors: [], warns: [] }
 */
import fs from 'node:fs';
import path from 'node:path';

export const KINDS = { instagram: ['reel', 'image', 'carousel', 'story'], threads: ['text', 'image', 'video', 'carousel'] };
/** 投稿先のアカウント（supabase/sns.sql の sns_accounts と同じ）。"account" を書かない予約は日本語 */
export const ACCOUNTS = ['ja', 'en', 'ko', 'zh-TW', 'zh-HK', 'zh-CN', 'es', 'th'];
/** ファイル名の言語の印（<名前>_en.mp4・<名前>_en_voice.mp4）。無ければ null */
const langOf = (f) => path.basename(f).match(/_(ja|en|ko|zh-TW|zh-HK|zh-CN|es|th)(?:_voice)?\.[^.]+$/)?.[1] ?? null;
const MAX_BYTES = 50 * 1024 * 1024; // ストレージ sns-media の1ファイルの上限（Supabase 無料プラン）
const VIDEO = ['.mp4', '.mov'];
const IMAGE = { instagram: ['.jpg', '.jpeg'], threads: ['.jpg', '.jpeg', '.png'] };
export const typeOf = (f) => (VIDEO.includes(path.extname(f).toLowerCase()) ? 'video' : 'image');
export const mimeOf = (f) => ({ '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' })[path.extname(f).toLowerCase()];

/** Threads の文字数：絵文字は UTF-8 のバイト数で数える（Meta の仕様） */
export function threadsLength(text) {
  let n = 0;
  for (const ch of text) n += /\p{Extended_Pictographic}/u.test(ch) ? Buffer.byteLength(ch) : 1;
  return n;
}

/** MP4 の moov がファイルの先頭側にあるか（Threads の必須条件。ffmpeg なら -movflags +faststart） */
function faststart(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size;
    const buf = Buffer.alloc(16);
    for (let pos = 0; pos + 8 <= size; ) {
      fs.readSync(fd, buf, 0, 16, pos);
      let len = buf.readUInt32BE(0);
      const type = buf.toString('latin1', 4, 8);
      if (type === 'moov') return true;
      if (type === 'mdat') return false;
      if (len === 1) len = Number(buf.readBigUInt64BE(8));
      if (len < 8) return false;
      pos += len;
    }
  } finally {
    fs.closeSync(fd);
  }
  return false;
}

const COUNT = {
  reel: [1, 1, 'video'], story: [1, 1, null], image: [1, 1, 'image'], video: [1, 1, 'video'], text: [0, 0, null], carousel: [2, 20, null],
};

export function checkPost(p, root) {
  const errors = [];
  const warns = [];
  if (!KINDS[p.platform]) return { errors: [`platform は instagram か threads：${p.platform}`], warns };
  if (!KINDS[p.platform].includes(p.kind)) errors.push(`${p.platform} の kind は ${KINDS[p.platform].join(' / ')}：${p.kind}`);
  const account = p.account ?? 'ja';
  if (!ACCOUNTS.includes(account)) errors.push(`account は ${ACCOUNTS.join(' / ')}：${account}`);
  if (p.platform !== 'instagram' && account !== 'ja') errors.push('日本語以外のアカウントは Instagram だけ');
  const at = new Date(p.at);
  if (!/[zZ]|[+-]\d\d:?\d\d$/.test(String(p.at ?? '')) || Number.isNaN(at.getTime())) errors.push(`at は時差つきの日時（例 2026-12-01T19:00+09:00）：${p.at}`);
  else if (at <= new Date()) errors.push(`at が過去です：${p.at}`);

  const caption = p.caption ?? '';
  // ゲームの URL には来た元の印（utm_source）を付ける（管理者ツールの「アクセス」で数える。貼る URL は docs/sns/profiles.md）
  for (const u of [...(caption.match(/https?:\/\/\S+/g) ?? []), p.options?.link_attachment].filter(Boolean)) {
    if (/yoshi-ochi\.github\.io\/AquariumStudio/i.test(u) && !/[?&]utm_source=[a-z]/i.test(u)) errors.push(`ゲームの URL に utm_source がありません（docs/sns/profiles.md の URL を使う）：${u}`);
  }
  if (p.platform === 'instagram') {
    if (p.options?.reply_to) errors.push('reply_to は Threads だけ');
    if ([...caption].length > 2200) errors.push(`キャプションが2200文字を超えています（${[...caption].length}）`);
    const tags = caption.match(/#[^\s#]+/g) ?? [];
    if (tags.length > 30) errors.push(`ハッシュタグが30個を超えています（${tags.length}）`);
    else if (tags.length > 5) (account === 'ja' ? warns : errors).push(`ハッシュタグは5個まで（${tags.length}）`);
    if (account !== 'ja' && /[ぁ-んァ-ヶ]/.test(caption)) errors.push(`日本語（かな）が残っています：${account}`);
    if (p.kind === 'story' && caption) warns.push('ストーリーズにキャプションは付きません（文字は素材に入れる）');
  } else {
    if (threadsLength(caption) > 500) errors.push(`Threads の本文が500文字を超えています（${threadsLength(caption)}）`);
    if (p.kind === 'text' && !caption.trim()) errors.push('文章の投稿に本文がありません');
    const links = new Set(caption.match(/https?:\/\/\S+/g) ?? []);
    if (p.options?.link_attachment) links.add(p.options.link_attachment);
    if (links.size > 5) errors.push(`リンクが5つを超えています（${links.size}）`);
    if (p.options?.link_attachment && p.kind !== 'text') errors.push('link_attachment は文章の投稿だけ');
    if (p.options?.reply_to && !/^[^#]+#[0-9]+$/.test(p.options.reply_to)) errors.push('reply_to は「<ファイル名>#<番号>」（例 reel-01#3）');
    if (p.options?.topic_tag && !/^[^.&]{1,50}$/.test(p.options.topic_tag)) errors.push('topic_tag は1〜50文字で「.」「&」なし');
  }

  const media = p.media ?? [];
  const [min, max, only] = COUNT[p.kind] ?? [0, 20, null];
  if (media.length < min || media.length > max) errors.push(`${p.kind} の素材は ${min === max ? min : `${min}〜${max}`} 個（いま ${media.length} 個）`);
  for (const rel of [...media, ...(p.cover ? [p.cover] : [])]) {
    const file = path.resolve(root, rel);
    if (!fs.existsSync(file)) {
      errors.push(`素材がありません：${rel}`);
      continue;
    }
    const lang = langOf(file);
    if ((lang ?? 'ja') !== account) errors.push(`素材の言語（${lang ?? '印なし'}）と投稿先（${account}）が違います：${rel}`);
    const ext = path.extname(file).toLowerCase();
    const t = typeOf(file);
    if (t === 'image' && !IMAGE[p.platform].includes(ext)) errors.push(`${p.platform} の画像は ${IMAGE[p.platform].join(' / ')} だけ：${rel}`);
    if (rel !== p.cover && only && t !== only) errors.push(`${p.kind} の素材は ${only === 'video' ? '動画' : '画像'}：${rel}`);
    const bytes = fs.statSync(file).size;
    if (bytes > MAX_BYTES) errors.push(`50MB を超えています（${(bytes / 1048576).toFixed(1)}MB）：${rel}`);
    if (ext === '.mp4' && !faststart(file)) {
      (p.platform === 'threads' ? errors : warns).push(`moov がファイルの先頭にありません（ffmpeg に -movflags +faststart を付けて作り直す）：${rel}`);
    }
  }
  if (p.cover && !(p.platform === 'instagram' && p.kind === 'reel')) errors.push('cover はリールだけ');
  if (p.cover && !['.jpg', '.jpeg'].includes(path.extname(p.cover).toLowerCase())) errors.push('cover は JPEG');
  return { errors, warns };
}
