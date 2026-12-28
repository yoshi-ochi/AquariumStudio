/** 画面の文。日本語をそのままキーにする（本体のアクスタと同じ決まり）。訳は locales/<言語>.js に足す */
let table = {};
export function setLocale(dict) { table = dict ?? {}; }
export function t(ja, vars) {
  const s = table[ja] ?? ja;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : s;
}
