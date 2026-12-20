import { t } from '../i18n/i18n.js';
// デイリーミッションの定義（データのみ）。処理は daily.js、画面は src/ui/missionView.js

/**
 * field：数える出来事（daily.js の count）。feeds エサやり / cleans 掃除の完了 / trips 調査隊の成果の受け取り / caught 採取した数 / minis ミニゲームの本番
 * go：タップで開く画面。care 飼育 / clean 掃除 / trip 調査隊 / mini ミニゲーム（main.js の goMission）
 * dia は無償ダイヤ、coin は「Lv1 の水族館」での額（規模に合わせて増える）。
 * feed・clean・trip の id は、前の版の「毎日の依頼」と同じ（前の版のアプリと同じ日に遊んでも二重に渡さない）
 */
export const DAILY_MISSIONS = [
  { id: 'feed', go: 'care', field: 'feeds', n: 1, text: t('生き物にエサをあげる'), dia: 50 },
  { id: 'clean', go: 'clean', field: 'cleans', n: 1, text: t('水槽を掃除する'), dia: 50 },
  { id: 'trip', go: 'trip', field: 'trips', n: 1, text: t('調査隊の成果を受け取る'), dia: 50 },
  { id: 'mini', go: 'mini', field: 'minis', n: 1, text: t('ミニゲームの本番を1回遊ぶ（イベント→ミニゲーム）'), dia: 30 },
  { id: 'trip3', go: 'trip', field: 'trips', n: 3, text: t('調査隊の成果を3回受け取る'), coin: 5000 },
  { id: 'catch10', go: 'trip', field: 'caught', n: 10, text: t('調査隊で生き物を10匹採取する'), coin: 5000 },
];

/** 上のうち n 個を達成したごほうび（全部でなくてよい：苦手なものが1つあっても届くように） */
export const DAILY_BONUS = { id: 'all', n: 5, text: t('デイリーミッションを5つ達成する'), dia: 120 };
