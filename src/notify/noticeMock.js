/** 開発用の代わり（?notice=mock）：予約を window.__notices に残す。&notice-deny で許可を断られたことにする */
const deny = new URLSearchParams(location.search).has('notice-deny');
let display = 'prompt';
let tap = () => {};
const pending = (window.__notices = new Map());
window.__noticeTap = (kind) => tap({ notification: { extra: { kind } } });

export const LocalNotifications = {
  checkPermissions: async () => ({ display }),
  requestPermissions: async () => ({ display: (display = deny ? 'denied' : 'granted') }),
  schedule: async ({ notifications }) => notifications.forEach((n) => pending.set(n.id, n)),
  cancel: async ({ notifications }) => notifications.forEach((n) => pending.delete(n.id)),
  removeAllDeliveredNotifications: async () => {},
  addListener: async (_, fn) => { tap = fn; },
};
