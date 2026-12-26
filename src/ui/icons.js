import { ACTIONS } from './iconsAct.js';

/** 線画アイコン（24×24、currentColor）。ボタンの操作の絵は iconsAct.js */
const P = {
  ...ACTIONS,
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8"/><path d="M12 8v12"/><path d="M12 8c-1.5-3-5-3.5-5-1.2C7 8.5 10 8 12 8zM12 8c1.5-3 5-3.5 5-1.2C17 8.5 14 8 12 8z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5L12 13l8.5-6.5"/>',
  layout: '<path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-7h6v7"/>',
  shop: '<path d="M4 10v10h16V10"/><path d="M2 10l2-6h16l2 6a3.3 3.3 0 0 1-6.7 0 3.3 3.3 0 0 1-6.6 0A3.3 3.3 0 0 1 2 10z"/><path d="M10 20v-5h4v5"/>',
  ally: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12c1.5-2 5-2 6.5 0-1.5 2-5 2-6.5 0z"/><path d="M15 12l2-1.5v3z"/>',
  expedition: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  items: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
  more: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 10.5 3.8 3.8 0 0 1 17.5 18z"/>',
  rain: '<path d="M7 14a4 4 0 0 1-.5-8A6 6 0 0 1 18 6.5 3.8 3.8 0 0 1 17.5 14z"/><path d="M8 18l-1 3M13 18l-1 3M18 18l-1 3"/>',
  snow: '<path d="M7 14a4 4 0 0 1-.5-8A6 6 0 0 1 18 6.5 3.8 3.8 0 0 1 17.5 14z"/><path d="M8 18v.01M12 20v.01M16 18v.01"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5c2 .8 3.2 2.7 3.5 5.5"/>',
  coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><path d="M9.5 12c1-1.3 3-1.3 4 0-1 1.3-3 1.3-4 0zM13.5 12l1.3-.9v1.8z"/>',
  egg: '<path d="M12 3c3.8 0 7 5.6 7 10.2A7 7 0 0 1 5 13.2C5 8.6 8.2 3 12 3z"/><path d="M7.5 12.5l2 1.5 2.5-2 2.5 2 2-1.5"/>',
  gem: '<path d="M6 4h12l3 5-9 11L3 9z"/><path d="M3 9h18M9 4l-1.5 5L12 20l4.5-11L15 4"/>',
  clean: '<path d="M14 3l7 7"/><path d="M17.5 6.5L11 13"/><path d="M11 10l3 3-5 8-6-6z"/>',
  event: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M12 13l1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L9 15.3l2-.3z"/>',
  staff: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21c.5-5 3.300-8 7-8s6.5 3 7 8"/><path d="M12 13v4"/>',
  map: '<path d="M9 4L3 6.5v14L9 18l6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v14M15 6.5v14"/>',
  camera: '<path d="M4 7.5h3.5l1.7-2.5h5.6l1.7 2.5H20a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 4 7.5z"/><circle cx="12" cy="13" r="3.8"/>',
  care: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z"/>',
  zukan: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21a2 2 0 0 1 2-2h13v2H6"/><path d="M9 9c2-2.5 5-2.5 7 0-2 2.5-5 2.5-7 0z"/>',
  move: '<path d="M20.4 13.5A8.5 8.5 0 1 1 19.4 7.8"/><path d="M20 4.3l-.6 3.5-3.3-1.2"/><path d="M8.5 16.5v-5L12 9l3.5 2.5v5z"/><path d="M11 16.5V14h2v2.5"/>',
  survey: '<path d="M2.5 14.5h13l-2.2 4.5H5z"/><path d="M5.5 14.5V11h5.5v3.5"/><path d="M8 11V8"/><circle cx="17.5" cy="7" r="3.5"/><path d="M20 9.5l2.5 2.5"/><path d="M2 22c1.7-1 3.3-1 5 0s3.3 1 5 0 3.3-1 5 0"/>',
  stamp: '<path d="M2.5 9.5A1.5 1.5 0 0 1 4 8h8v11H4a1.5 1.5 0 0 0-1.5 1.5z"/><path d="M2.5 20.5A1.5 1.5 0 0 1 4 19h8v2H4"/><circle cx="7.3" cy="13.5" r="2.3"/><circle cx="18" cy="4" r="2"/><path d="M17 6v3M19 6v3"/><path d="M14 9h8v3h-8z"/><path d="M14.5 14h7"/>',
  fishAdd: '<path d="M2.5 14c2.6-3.6 8-4.6 11.5-.9l3-2.6v7l-3-2.6c-3.5 3.700-8.900 2.700-11.500-.9z"/><path d="M6.300 13.500v.01"/><path d="M18.500 3v6M15.500 6h6"/>',
  checklist: '<path d="M3 6l1.5 1.5L7.500 4.500"/><path d="M3 12.500L4.500 14l3-3"/><path d="M3 19l1.500 1.500 3-3"/><path d="M11 6h10M11 12.500h10M11 19h10"/>',
  capsule: '<rect x="6" y="5" width="12" height="14" rx="5"/><path d="M9 5V2.500h6V5M7.500 19v2.500h9V19"/><path d="M8.700 12.500c1.500-2.200 4-2.200 5.300 0-1.300 2.200-3.800 2.200-5.300 0zM14 12.500l1.700-1.200v2.400z"/>',
  account: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.5 4-7 8-7s7.2 2.5 8 7"/>',
};
/**
 * 面のある塗りのアイコン（色は固定。コインとダイヤはアプリ全体でこの1種類にそろえる）。
 * ダイヤは上の面3つ・下の面3つを濃淡で塗り分ける。
 */
const F = {
  coin: '<circle cx="12" cy="12" r="10.5" fill="#e9a400"/><circle cx="12" cy="12" r="7.8" fill="#ffd447"/><path d="M8.300 12c1.300-1.900 4.100-1.900 5.400 0-1.300 1.900-4.100 1.900-5.400 0zM13.200 12l2.500-1.700v3.400z" fill="#c98a00"/><path d="M5.600 8.600A7.600 7.600 0 0 1 10.300 4.700" fill="none" stroke="#fff3b8" stroke-width="1.5" stroke-linecap="round"/>',
  gem: '<path d="M7 3.500h10l4.800 6L12 21.500 2.200 9.500z" fill="#49b6ee"/><path d="M7 3.500L2.200 9.500h6.300z" fill="#8fe3ff"/><path d="M7 3.500h10l-1.500 6h-7z" fill="#d3f6ff"/><path d="M17 3.500l4.800 6h-6.300z" fill="#5cc8f5"/><path d="M8.500 9.500h7L12 21.500z" fill="#7fd6fb"/><path d="M15.500 9.500h6.300L12 21.500z" fill="#2f95d8"/>',
};
export const icon = (name, size = 22) =>
  F[name]
    ? `<svg class="ic-fill" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${F[name]}</svg>`
    : `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
