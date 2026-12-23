/**
 * 韓国語の助詞。訳の中の「을(를)」「이(가)」などを、直前の文字の終わりの音（パッチム）で選ぶ。
 * {0} に生き物の名前や数が入っても正しくなる。ハングル・数字以外（英字など）の後ろは、そのまま両方出す。
 */
const PAIRS = [
  // [訳に書く形, パッチムあり, パッチムなし]
  ['은(는)', '은', '는'],
  ['이(가)', '이', '가'],
  ['을(를)', '을', '를'],
  ['과(와)', '과', '와'],
  ['(으)로', '으로', '로'],
  ['(이)', '이', ''], // (이)에요・(이)라
];
const RE = /(은\(는\)|이\(가\)|을\(를\)|과\(와\)|\(으\)로|\(이\))/g;
/** 数字の読みの終わり：0 영(십・백・만) 1 일 3 삼 6 육 7 칠 8 팔。値は「終わりが ㄹ か」 */
const DIGIT = { 0: false, 1: true, 3: false, 6: false, 7: true, 8: true };

/** 直前の文字：'none'（パッチムなし）・'rieul'（ㄹ）・'other'（ほかのパッチム）・null（分からない） */
function ending(s) {
  const ch = s.replace(/(<[^>]*>|[\s)\]」』"'”’])+$/, '').slice(-1);
  const code = ch.charCodeAt(0) - 0xac00;
  if (code >= 0 && code <= 11171) return code % 28 === 0 ? 'none' : code % 28 === 8 ? 'rieul' : 'other';
  if (/\d/.test(ch)) return ch in DIGIT ? (DIGIT[ch] ? 'rieul' : 'other') : 'none';
  return null;
}

export function josa(s) {
  return s.replace(RE, (m, _, at) => {
    const end = ending(s.slice(0, at));
    if (!end) return m;
    const [, closed, open] = PAIRS.find(([form]) => form === m);
    const batchim = m === '(으)로' ? end === 'other' : end !== 'none'; // ㄹ の後ろは「로」
    return batchim ? closed : open;
  });
}
