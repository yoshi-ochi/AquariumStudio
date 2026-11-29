/** 生き物の id 一覧 → { id: 匹数 }（受け取った物の見せ方は rewardReveal.js の獲得アイテム一覧） */
export const countIds = (list) => list.reduce((o, id) => ((o[id] = (o[id] ?? 0) + 1), o), {});
