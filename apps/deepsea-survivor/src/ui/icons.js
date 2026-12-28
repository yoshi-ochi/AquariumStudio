/** 力の絵（24×24 の線画）。色は CSS の --col */
const P = {
  shot: '<circle cx="7" cy="16" r="3"/><path d="M11 12l7-7M13 16l7-3M9 10l3-7"/>',
  glow: '<circle cx="12" cy="12" r="3.4"/><circle cx="12" cy="12" r="8.6" stroke-dasharray="3 3.4"/>',
  orb: '<circle cx="12" cy="12" r="5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"/>',
  bolt: '<path d="M13 2.5L5.5 13.5h5.5L10 21.5l8-11.5h-5.8z"/>',
  ink: '<path d="M5 14a4 4 0 014-5 4.4 4.4 0 018 1 3.6 3.6 0 011 7c-1 2-4 2.4-6 1-3 1.6-7 0-7-4z"/><circle cx="19.5" cy="5.5" r="1.3"/>',
  wave: '<path d="M5 9.5a4 4 0 010 5M9 6.5a9 9 0 010 11M13.5 4a14 14 0 010 16"/>',
  speed: '<path d="M3 12c5-6 10-6 14 0-4 6-9 6-14 0zM17 12l4-4v8z"/>',
  might: '<path d="M12 3l2.6 5.7 6.2.700-4.6 4.2 1.3 6.1L12 16.6l-5.5 3.1 1.3-6.1L3.2 9.4l6.2-.7z"/>',
  magnet: '<path d="M6 4v8a6 6 0 0012 0V4M6 8h0M4 8h4M16 8h4"/>',
  vital: '<path d="M12 20S4 15 4 9.5A4.2 4.2 0 0112 7.5a4.2 4.2 0 018 2C20 15 12 20 12 20z"/>',
  haste: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l3 2M9.5 2.5h5"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"/>',
};
export const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
