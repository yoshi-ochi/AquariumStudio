/**
 * 集客力を数え直す合図。
 * 集客力（TankManager.totalAppeal）は全部の水槽・置き物・生き物をたどるので、毎コマは数えない。
 * 中身が変わったとき（生き物の出し入れ・成長、物を置く・動かす・撤去、水槽内の置き物、エサ・掃除・水温・水位、読み込み）に
 * touchAppeal() を呼び、次に聞かれたときに1回だけ数え直す。
 * 汚れ・エサ切れは時間で進むので、汚れた水槽・空腹の水槽の数が変わったときに合図する（main.js の毎秒の確認）。
 */
let version = 0;
export const touchAppeal = () => {
  version++;
};
export const appealVersion = () => version;
