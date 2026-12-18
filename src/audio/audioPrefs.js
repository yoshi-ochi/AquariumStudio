/**
 * 音の設定（メニューの BGM・水槽の音・音量）。端末ごとに覚える（利用者のデータとしては送らない）。
 */
const KEY = 'aq.audio';
const DEFAULT = { bgm: true, tank: true, vol: 1 };

export function loadAudioPrefs() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return {
      bgm: typeof v?.bgm === 'boolean' ? v.bgm : DEFAULT.bgm,
      tank: typeof v?.tank === 'boolean' ? v.tank : DEFAULT.tank,
      vol: [0, 1, 2].includes(v?.vol) ? v.vol : DEFAULT.vol,
    };
  } catch {
    return { ...DEFAULT }; // 保存できない環境
  }
}

export function saveAudioPrefs(p) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ bgm: p.bgm, tank: p.tank, vol: p.vol }));
  } catch {
    /* 保存できない環境 */
  }
}
