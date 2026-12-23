import { FIN } from '../expedition/finTag.js';
import { ALBINO, LEUCISTIC, ramp, when, patches, specks, shaded, finBody, isWhite, isBlack, mix } from './morphPaint.js';
import { t } from '../i18n/i18n.js';

/** サメ・エイの変色個体 */
const RED = 0xc8283a;
const PINK_IRIS = 0xf0b8b0;
const WHITE = ramp(0xe4e2dc, 0xf3f1ec, 0xfcfbf8);
const albino = (src, extra = {}) => ({ key: 'albino', type: 'albino', name: t('アルビノ'), src, paint: ALBINO, eye: RED, iris: PINK_IRIS, ...extra });
const leucistic = (src, extra = {}) => ({ key: 'leucistic', type: 'leucistic', name: t('白変'), src, paint: LEUCISTIC, ...extra });
const piebald = (src, extra = {}) => ({ key: 'piebald', type: 'piebald', name: t('まだら白化'), src, paint: patches(0.45, 9, WHITE), ...extra });
const BLACK_MANTA = (s) => (s.y < -0.012 && Math.abs(s.z) < 0.09 && s.x > -0.02 && s.x < 0.2 && s.q > 0.35 ? 0xe9ecee : mix(0x0b0c0f, 0x1c1e23, s.q));

export const SHARK_MORPHS = {
  tsumaguro: [
    albino('CMFRI Marine Fisheries Information Service 208（2011、インド・マラバール沿岸）', { guess: 'ひれ先の黒が消えること、目の赤' }),
    piebald('Coral Reefs（2018）', { paint: patches(0.42, 9, when(isBlack, null, WHITE)) }),
  ],
  galashark: [albino('Thalassas 40: 59–64（2023、マルペロ島）', { name: t('アルビノ（全身白色）'), paint: WHITE, eye: undefined, iris: undefined, guess: '目の色（2026年の報告にある暗い目に合わせた）' })],
  hammer: [albino('J. Elisha Mitchell Sci. Soc.（1970）／Rev. Biol. Mar. Oceanogr.（2022）')],
  akaei: [
    albino('鴨川シーワールド・海響館の展示記録'),
    { key: 'gold', type: 'xanthic', name: t('金色の個体'), src: '毎日新聞（2017、浜名湖で保護）', paint: ramp(0xe0a01c, 0xf2bd34, 0xffda70), guess: '目の色' },
  ],
  jinbei: [
    leucistic('Quasar Expeditions（2007年撮影、ガラパゴス）', { paint: ramp(0xe9ebec, 0xf4f4f3, 0xffffff) }),
    piebald('Environmental Biology of Fishes（2026）', { paint: patches(0.36, 8, WHITE), guess: '白い部分の位置' }),
  ],
  madaraotobi: [leucistic('Thalassas（2026）／うみたまご「白いマダラトビエイ」', { paint: ramp(0xe6e8e8, 0xf0f0ee, 0xffffff) })],
  shirowani: [leucistic('Divernet（2021、豪州パース沖）', { paint: when((s) => s.s > 0.3 && s.l < 0.62, 0xd9d0c8, WHITE) })],
  itachizame: [
    albino('Cybium（2006、胎児の標本）', { paint: ramp(0xf4e6cc, 0xf8eedb, 0xfdf7ec), guess: '目の色' }),
    leucistic('Thalassas（2026、南西大西洋）', { guess: '目の色' }),
  ],
  manta: [
    { key: 'black', type: 'melanistic', name: t('ブラックマンタ'), src: 'Zootaxa 2301（2009）', paint: BLACK_MANTA },
    leucistic('Zootaxa 2301（2009）／Marine Biodiversity（2025）', { paint: ramp(0xc9cccd, 0xe2e3e2, 0xfbfbfa) }),
  ],
  nanyoumanta: [
    { key: 'pink', type: 'erythristic', name: t('ピンクマンタ'), src: 'National Geographic（2020、レディ・エリオット島の1個体）', view: 'bottom', paint: (s) => (s.y < 0 && s.q > 0.3 ? mix(0xe88a9c, 0xf6b2bc, s.q) : null), guess: '腹の斑点の見え方' },
    { key: 'black', type: 'melanistic', name: t('ブラックマンタ'), src: 'Proc. R. Soc. B（2019）／沖縄美ら海水族館', paint: BLACK_MANTA },
    leucistic('Zootaxa 2301（2009）', { paint: ramp(0xc9cccd, 0xe2e3e2, 0xfbfbfa) }),
  ],
  nemuribuka: [piebald('Ecology and Evolution（2025、サメのまだら白化の総説）', { guess: '白い部分の位置' })],
  komorizame: [
    { key: 'orange', type: 'xanthic', name: t('オレンジ（黄変＋アルビノ）'), src: 'Marine Biodiversity（2025、コスタリカ）', paint: ramp(0xe8820f, 0xf59a1c, 0xffb640), eye: 0xf3f0ea, iris: 0xf6e6cc },
    piebald('Journal of Fish Biology（2023）', { paint: patches(0.4, 11, WHITE) }),
  ],
  oomejirozame: [leucistic('Lat. Am. J. Aquat. Res.（胎児の標本、メキシコ湾）', { paint: ramp(0xd5d9db, 0xe8e9e8, 0xfafaf8), guess: '成魚の姿（記録は胎児だけ）' })],
  polkadot: [
    albino('Predatory Fins ほか（流通品種）', { paint: when((s) => s.q > 0.55, 0xfffaf0, ramp(0xf0cf8e, 0xf4dba6)) }),
    { key: 'platinum', type: 'breed', name: t('プラチナ'), src: '観賞魚の流通資料（論文の記載はなし）', paint: when((s) => s.q > 0.55, 0xffffff, ramp(0xdfe3e4, 0xeceeed)) },
  ],
  torafuzame: [
    { key: 'sandy', type: 'color', name: t('サンディ型'), src: 'Copeia（2019）', paint: when((s) => s.q < 0.3, specks(0.25, 0xb99a6c, 0xdcc396), ramp(0xd2b684, 0xe0c899, 0xeddcb8)) },
    leucistic('ニューヨーク水族館の個体（WCS、2018）', { paint: when((s) => s.q < 0.25, specks(0.35, 0x8d8780, 0xf1efea), ramp(0xeceae5, 0xfbfaf7)) }),
  ],
  inuzame: [albino('Reef Builders（2011、デンバーの水族館で繁殖）', { guess: '横帯の痕の濃さ' })],
  hohojirozame: [
    albino('South African Journal of Science（1997）', { paint: ramp(0xf1e6dd, 0xf8f1ea, 0xfefbf8) }),
    { key: 'partial', type: 'leucistic', name: t('部分白変'), src: 'Annales, Ser. Hist. Nat.（トルコの個体）', paint: (s) => ((s.kind === FIN.DORSAL && s.x > -0.15 && s.seed < 0.85) || (!s.kind && Math.abs(s.x - 0.02 + (s.y - 0.05) * 0.5) < 0.09 + s.seed * 0.03) ? 0xf4f3ef : null) },
  ],
  lemonshark: [piebald('Outdoor Life（2024、フロリダ）', { paint: (s) => (s.kind && s.finT > 0.8 ? 0x4a4438 : s.seed < 0.16 ? 0xc4bdab : mix(0xe9e6dc, 0xfaf8f2, s.q)) })],
  southernray: [albino('Rev. Biol. Mar. Oceanogr.（2015）')],
};
