/**
 * 台湾の訳（src/i18n/zh-TW/）から簡体字を作る。字と大陸の言い回しは OpenCC（twp → cn）、
 * かぎ括弧は大陸の引用符に直す。ゲームの語で OpenCC が直さないものは WORDS、文ごとの直しは overrides.js に書く。
 */
import * as OpenCC from 'opencc-js/t2cn';

const convert = OpenCC.Converter({ from: 'twp', to: 'cn' });
const WORDS = [
  ['扭蛋', '抽卡'], ['转蛋', '抽卡'], ['信箱', '邮箱'], ['透过', '通过'], ['帐号', '账号'], ['帐户', '账户'],
  ['搜集', '收集'], ['纪录', '记录'], ['身分', '身份'], ['鲔鱼', '金枪鱼'],
];
const QUOTES = { '「': '“', '」': '”', '『': '‘', '』': '’' };

export function toCN(s) {
  let out = convert(String(s));
  for (const [a, b] of WORDS) out = out.replaceAll(a, b);
  return out.replace(/[「」『』]/g, (c) => QUOTES[c]);
}
