/**
 * ガチャの景色と卵の絵（SVG の文字列だけ。動きは gachaMotion.js、並べる所は gachaView.js）。
 * 卵の出どころは区分で変える：鳥＝空、爬虫類＝土、海獣・陸上動物＝茂み、魚類＝水面、両生類＝ハスの池。内装は空から箱。
 *   from   … 登場のしかた（gachaMotion.css の .gm-from-*）
 *   sky    … 背景の色（上 → 下）
 *   back   … 地平線から下の景色（800×300、上端が地平線）。far は地平線より上に立つ物（800×200、下端が地平線）
 *   base   … 卵の足もとに重ねる絵（120×60）
 *   egg    … 卵の色 [地, 影, 模様]、bits … 飛び散る粒の色
 */
import { decorScenes } from './gachaDecorScenes.js';

/** 決まった並びの乱数（描くたびに形が変わらないように） */
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const f = (n) => +n.toFixed(1);

const leaf = (x, y, len, w, rot, fill, vein) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><path d="M0 0C${f(-w)} ${f(-len * 0.3)} ${f(-w * 0.8)} ${f(-len * 0.75)} 0 ${-len}C${f(w * 0.8)} ${f(-len * 0.75)} ${f(w)} ${f(-len * 0.3)} 0 0z" fill="${fill}"/><path d="M0 0V${f(-len * 0.86)}" stroke="${vein}" stroke-width="2" fill="none"/></g>`;
/** 葉を放射状に重ねた茂み */
const bush = (x, y, size, seed, colors, vein) => {
  const r = seeded(seed);
  return each(11, (i) => leaf(x + (r() - 0.5) * size * 0.5, y, size * (0.62 + r() * 0.4), size * 0.19, -78 + i * 15.6 + (r() - 0.5) * 8, colors[i % colors.length], vein));
};
const cloud = (x, y, s, o = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${o}"><circle cx="0" cy="0" r="26"/><circle cx="32" cy="-14" r="34"/><circle cx="70" cy="-4" r="28"/><rect x="-26" y="-2" width="124" height="28" rx="14"/></g>`;
const lily = (x, y, s, fill, edge) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0L46 -9A50 17 0 1 1 30 -14z" fill="${fill}" stroke="${edge}" stroke-width="2.500"/><path d="M0 0L-34 -8M0 0L-30 9M0 0L10 15M0 0L36 9" stroke="${edge}" stroke-width="1.600" fill="none"/></g>`;
const lotus = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[-58, 58, -32, 32, 0].map((a, i) => leaf(0, 0, 34, 10, a, ['#f29ab8', '#f29ab8', '#f8b8cc', '#f8b8cc', '#fde0ea'][i], '#f7a9c1')).join('')}</g>`;
const tuft = (x, y, s, c) => `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" fill="${c}"><path d="M-14 0Q-18 -16 -24 -22Q-10 -18 -7 0zM-7 0Q-6 -24 -2 -34Q4 -20 5 0zM4 0Q10 -18 22 -24Q16 -12 14 0z"/></g>`;
const wave = (y, amp, step, fill) => `<path d="M-40 ${y}${each(Math.ceil(880 / step), () => `q${step / 4} ${-amp} ${step / 2} 0t${step / 2} 0`)}V310H-40z" fill="${fill}"/>`;

/** 頭上に垂れる葉の重なり（y は下の縁。上はずっと続く） */
const canopy = (y, fill, shift = 0) => `<path d="M${-80 + shift} ${y}V-900H900V${y}${each(12, () => 'q-41 46 -82 0')}z" fill="${fill}"/>`;

const rnd = (seed, n, fn) => {
  const r = seeded(seed);
  return each(n, (i) => fn(r, i));
};

const SCENES = {
  bird: {
    from: 'sky',
    sky: ['#4aa6e8', '#a9dcf7', '#e9f8ff'],
    far: `${cloud(90, 60, 1.1)}${cloud(560, 40, 1.3)}${cloud(330, 110, 0.8, 0.85)}${cloud(700, 130, 0.7, 0.8)}<path d="M0 200Q120 128 260 176T520 158T800 180V200z" fill="#8fcfa8"/>`,
    back: `<rect width="800" height="300" fill="#8bcf6b"/><path d="M0 40Q200 -20 420 30T800 20V300H0z" fill="#79c25a"/><path d="M0 120Q240 70 480 118T800 100V300H0z" fill="#69b24b"/>${rnd(5, 26, (r) => tuft(r() * 800, 60 + r() * 230, 0.5 + r() * 0.5, '#559e3c'))}${rnd(9, 22, (r) => `<circle cx="${f(r() * 800)}" cy="${f(50 + r() * 240)}" r="${f(3 + r() * 3)}" fill="${['#fff', '#ffe27a', '#ffc1d4'][Math.floor(r() * 3)]}"/>`)}`,
    base: `${tuft(30, 58, 1, '#4f9a37')}${tuft(62, 60, 1.1, '#5cab42')}${tuft(94, 58, 0.95, '#4f9a37')}`,
    egg: ['#e8f4fb', '#b7d5e8', '#7fa8c4'],
    bits: '#ffffff',
  },
  reptile: {
    from: 'soil',
    sky: ['#f3a95a', '#f9cf8c', '#fdebc4'],
    far: `<circle cx="620" cy="86" r="44" fill="#fff3cf"/><path d="M0 200V120H70L96 84H190L214 120H262L290 200zM470 200L500 130H560L578 100H660L682 140H740L800 170V200z" fill="#d98a52"/><path d="M96 84H190L200 100H88zM578 100H660L668 114H570z" fill="#e8a56a"/><path d="M380 200V120q0-12 11-12t11 12V200zM380 168h-20q-10 0-10-10v-16q0-7 7-7t7 7v12h16zM402 178h20q10 0 10-10v-22q0-7-7-7t-7 7v18h-16z" fill="#6f9a57"/>`,
    back: `<rect width="800" height="300" fill="#d49a5f"/><path d="M0 60Q180 26 380 58T800 44V300H0z" fill="#c4864c"/><path d="M0 150Q220 116 460 150T800 134V300H0z" fill="#b0743d"/>${rnd(3, 26, (r) => { const s = 5 + r() * 11; return `<ellipse cx="${f(r() * 800)}" cy="${f(40 + r() * 250)}" rx="${f(s)}" ry="${f(s * 0.6)}" fill="${r() > 0.5 ? '#94602f' : '#dcae78'}"/>`; })}${rnd(8, 14, (r) => { const x = r() * 800; const y = 50 + r() * 240; return `<path d="M${f(x)} ${f(y)}l16 6 10-5 18 8" stroke="#8a5628" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; })}`,
    base: '<path d="M4 60Q14 34 36 36Q44 24 62 28Q84 22 92 38Q112 40 116 60z" fill="#8f5a2b"/><path d="M12 60Q26 44 46 48Q66 38 82 50Q100 48 108 60z" fill="#a86d38"/><circle cx="30" cy="42" r="5" fill="#c58a50"/><circle cx="88" cy="46" r="4" fill="#c58a50"/><circle cx="60" cy="38" r="4" fill="#74451d"/>',
    egg: ['#f6e8c8', '#d5b98a', '#b08a55'],
    bits: '#8f5a2b',
  },
  mammal: {
    from: 'bush',
    sky: ['#1f6a4f', '#5fae6d', '#d6f0a8'],
    far: `<path d="M60 -300L-40 200H120L150 -300zM400 -300L330 200H440L460 -300zM640 -300L620 200H780L720 -300z" fill="#f4ffd0" opacity=".26"/>${[40, 190, 322, 462, 600, 720].map((x, i) => `<path d="M${x} 200Q${x + 12} 100 ${x} -400H${x + 26 + (i % 3) * 5}Q${x + 22} 100 ${x + 44} 200z" fill="${i % 2 ? '#3c6b45' : '#2d5a3d'}"/>`).join('')}${canopy(-40, '#2c7650')}${canopy(-110, '#226547', 40)}${canopy(-190, '#1a5239')}<path d="M346 -60Q380 90 452 -20M180 -40Q230 90 300 -30M600 -60Q640 70 720 -30" stroke="#2f8a50" stroke-width="5" fill="none"/>${bush(110, 200, 74, 21, ['#3f8f53', '#357f49'], '#2b6b3d')}${bush(300, 200, 64, 23, ['#4a9b5a', '#3f8f53'], '#2b6b3d')}${bush(480, 200, 78, 27, ['#3f8f53', '#357f49'], '#2b6b3d')}${bush(680, 200, 70, 29, ['#4a9b5a', '#3f8f53'], '#2b6b3d')}`,
    back: `<rect width="800" height="300" fill="#4f9d4d"/><path d="M0 70Q200 30 420 72T800 54V300H0z" fill="#438c44"/><path d="M0 170Q240 130 480 172T800 150V300H0z" fill="#377a3b"/>${rnd(6, 30, (r) => tuft(r() * 800, 50 + r() * 240, 0.6 + r() * 0.6, '#2c6832'))}${rnd(12, 12, (r) => { const x = r() * 800; const y = 60 + r() * 220; return `<path d="M${f(x)} ${f(y)}v-9" stroke="#fff1d8" stroke-width="5" stroke-linecap="round"/><path d="M${f(x - 10)} ${f(y - 8)}a10 9 0 0 1 20 0z" fill="#e8694a"/>`; })}`,
    base: bush(60, 64, 84, 31, ['#2f8a45', '#46a857', '#267a3b'], '#1f6431'),
    egg: ['#f0dcc0', '#c79f74', '#8c5f3a'],
    bits: '#3fa053',
  },
  land: {
    from: 'bush',
    sky: ['#e8804a', '#f6b86a', '#fde6b0'],
    far: `<circle cx="180" cy="120" r="54" fill="#fff0c0"/><path d="M0 200Q160 150 330 178T640 164T800 176V200z" fill="#b98a4a"/>${[[520, 1], [690, 0.7], [70, 0.6]].map(([x, s]) => `<g transform="translate(${x} 200) scale(${s})" fill="#6a4a2a"><path d="M-6 0Q-2 -50 -22 -92L-14 -96Q-2 -70 2 -58Q8 -80 30 -98L36 -92Q10 -56 8 0z"/><path d="M-84 -92Q-60 -126 -6 -122Q50 -130 88 -96Q40 -84 0 -90Q-44 -82 -84 -92z" fill="#5f7a34"/></g>`).join('')}`,
    back: `<rect width="800" height="300" fill="#d8a84e"/><path d="M0 50Q200 10 420 52T800 36V300H0z" fill="#c9963f"/><path d="M0 150Q240 108 480 152T800 132V300H0z" fill="#b78434"/>${rnd(9, 34, (r) => tuft(r() * 800, 50 + r() * 240, 0.6 + r() * 0.7, '#96692a'))}`,
    base: bush(60, 64, 78, 17, ['#c08a34', '#d8a648', '#a8742a'], '#8a5c20'),
    egg: ['#f8e6c0', '#d8b078', '#a8713a'],
    bits: '#d8a648',
  },
  fish: {
    from: 'water',
    sky: ['#5cc0f0', '#b4e6fa', '#f0fbff'],
    far: `${cloud(120, 70, 1)}${cloud(610, 56, 1.2)}<path d="M520 200Q560 168 610 178Q650 150 700 176Q740 174 770 200z" fill="#7cc3a0"/>`,
    back: `<rect width="800" height="300" fill="#4fb8dc"/>${wave(26, 7, 100, '#3aa6d0')}${wave(80, 9, 130, '#2b93c2')}${wave(150, 11, 160, '#1f7fb0')}${wave(226, 12, 200, '#176d9c')}${rnd(7, 30, (r) => `<path d="M${f(r() * 800)} ${f(16 + r() * 270)}h${f(16 + r() * 34)}" stroke="#d8f4ff" stroke-width="3" stroke-linecap="round" opacity="${f(0.3 + r() * 0.5)}"/>`)}`,
    base: '<path d="M2 44Q16 32 30 42T60 42T90 42T118 44Q116 60 60 60T2 44z" fill="#2b93c2"/><path d="M4 44Q16 32 30 42T60 42T90 42T116 44" fill="none" stroke="#e6f9ff" stroke-width="4" stroke-linecap="round"/><path d="M22 53h22M66 54h26" stroke="#a9e2f6" stroke-width="3" stroke-linecap="round"/>',
    egg: ['#ffd9a0', '#f2a85a', '#e07f3c'],
    bits: '#d8f4ff',
  },
  amphibian: {
    from: 'water',
    sky: ['#7fc6a4', '#c4e8c0', '#f2fbdc'],
    far: `<path d="M0 200V120Q90 70 190 116T400 104T610 112T800 90V200z" fill="#86c290"/>${rnd(14, 34, (r) => { const x = r() * 800; const h = 60 + r() * 90; const l = (r() - 0.5) * 30; return `<path d="M${f(x)} 200Q${f(x)} ${f(200 - h * 0.6)} ${f(x + l)} ${f(200 - h)}" stroke="${r() > 0.5 ? '#4f9a58' : '#62ac62'}" stroke-width="6" fill="none" stroke-linecap="round"/>${r() > 0.55 ? `<rect x="${f(x + l - 5)}" y="${f(200 - h - 10)}" width="10" height="28" rx="5" fill="#8a5a34"/>` : ''}`; })}`,
    back: `<rect width="800" height="300" fill="#5fb3a2"/>${wave(40, 4, 160, '#4fa594')}${wave(130, 5, 200, '#429686')}${wave(220, 6, 220, '#378676')}${[[70, 40, 0.8], [250, 26, 0.6], [470, 48, 0.8], [690, 30, 0.7], [150, 120, 1], [390, 108, 0.9], [620, 130, 1.1], [60, 220, 1.3], [300, 210, 1.2], [540, 230, 1.3], [760, 214, 1.1]].map(([x, y, s], i) => lily(x, y, s, i % 2 ? '#7cc46a' : '#6ab75c', '#4b9645')).join('')}${lotus(150, 112, 0.9)}${lotus(690, 26, 0.7)}${lotus(545, 222, 1.1)}`,
    base: `${lily(32, 48, 0.62, '#7cc46a', '#4b9645')}${lily(90, 48, 0.56, '#6ab75c', '#4b9645')}<path d="M14 56q23-9 46 0t46 0" fill="none" stroke="#d8f5ea" stroke-width="3.500" stroke-linecap="round"/>`,
    egg: ['#d8f0b8', '#9ccc7c', '#6aa554'],
    bits: '#c8f0e0',
  },
  decor: {
    from: 'sky',
    sky: ['#f4dcc0', '#f9e8d2', '#fdf4e6'],
    far: `${each(17, (i) => `<rect x="${i * 50}" y="-900" width="24" height="1100" fill="#f0d2b0" opacity=".55"/>`)}<rect y="184" width="800" height="16" fill="#c9925e"/>${[140, 400, 660].map((x) => `<path d="M${x} -900V52" stroke="#6b5a4a" stroke-width="4"/><path d="M${x - 34} 84a34 34 0 0 1 68 0z" fill="#e8795a"/><ellipse cx="${x}" cy="86" rx="22" ry="7" fill="#fff4b0"/>`).join('')}`,
    back: `<rect width="800" height="300" fill="#d9a26b"/>${each(6, (i) => `<path d="M0 ${i * 52 + 10}H800" stroke="#b97f49" stroke-width="3"/>`)}${rnd(4, 26, (r, i) => `<path d="M${f(r() * 800)} ${(i % 6) * 52 + 10}v52" stroke="#b97f49" stroke-width="3"/>`)}<ellipse cx="400" cy="150" rx="330" ry="96" fill="#c8505a"/><ellipse cx="400" cy="150" rx="300" ry="82" fill="none" stroke="#ffd98a" stroke-width="6"/>`,
    base: '',
    egg: null, // 箱
    bits: '#ffd36b',
  },
};
Object.assign(SCENES, decorScenes({ each, f, rnd, cloud, tuft, wave, bush, canopy })); // テーマごとの内装ガチャ
export const sceneOf = (cat) => SCENES[cat] ?? SCENES.bird;

/** 景色（背景・地平線の上の物・地面）。高さの4割が地面 */
export function sceneHtml(cat) {
  const s = sceneOf(cat);
  return `<div class="gs-scene" aria-hidden="true" style="background:linear-gradient(${s.sky[0]}, ${s.sky[1]} 40%, ${s.sky[2]} 62%)"><svg class="gs-far" viewBox="0 0 800 200" preserveAspectRatio="xMidYMax slice">${s.far}</svg><svg class="gs-ground" viewBox="0 0 800 300" preserveAspectRatio="xMidYMin slice">${s.back}</svg></div>`;
}

/** 卵の殻1枚分の絵（80×100）。上下に割るときは同じ絵を2枚重ねて、CSS で切り分ける */
function shell(cat) {
  const c = sceneOf(cat).egg;
  if (!c) return '';
  const spots = rnd(11, 13, (r) => `<ellipse cx="${f(12 + r() * 56)}" cy="${f(16 + r() * 74)}" rx="${f(2 + r() * 5)}" ry="${f(2 + r() * 4)}" fill="${c[2]}" opacity="${f(0.45 + r() * 0.4)}"/>`);
  const line = 'M40 3C58 3 76 34 76 60C76 83 60 97 40 97C20 97 4 83 4 60C4 34 22 3 40 3z';
  return `<svg viewBox="0 0 80 100" aria-hidden="true"><path d="${line}" fill="${c[0]}"/><path d="M40 97C60 97 76 83 76 60C76 48 72 34 66 24C70 56 56 80 14 82C20 91 29 97 40 97z" fill="${c[1]}"/>${spots}<ellipse cx="27" cy="30" rx="7" ry="13" transform="rotate(24 27 30)" fill="#fff" opacity=".8"/><path d="${line}" fill="none" stroke="${c[2]}" stroke-width="3"/></svg>`;
}
const LID = '<svg viewBox="0 0 80 100" aria-hidden="true"><path d="M40 36C28 12 8 18 14 30C18 38 32 38 40 36zM40 36C52 12 72 18 66 30C62 38 48 38 40 36z" fill="#ffd36b" stroke="#d99a2b" stroke-width="3" stroke-linejoin="round"/><rect x="3" y="35" width="74" height="19" rx="5" fill="#ff8a9e"/><rect x="32" y="35" width="16" height="19" fill="#ffd36b"/></svg>';
const BODY = '<svg viewBox="0 0 80 100" aria-hidden="true"><rect x="8" y="52" width="64" height="45" rx="5" fill="#e8607a"/><path d="M8 82H72V92a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill="#c9455f"/><rect x="32" y="52" width="16" height="45" fill="#ffd36b"/></svg>';

/** 割れる前の卵（内装は箱）：上と下の2枚 */
export function eggHtml(cat) {
  const box = !sceneOf(cat).egg;
  return `<span class="gs-egg${box ? ' box' : ''}"><i class="gs-shell bottom">${box ? BODY : shell(cat)}</i><i class="gs-shell top">${box ? LID : shell(cat)}</i>${box ? '' : '<svg class="gs-crack" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><polyline points="2,10 14,4 26,14 38,5 50,15 62,4 74,14 86,5 98,11"/></svg>'}</span>`;
}
export const baseHtml = (cat) => (sceneOf(cat).base ? `<svg class="gs-base" viewBox="0 0 120 60" aria-hidden="true">${sceneOf(cat).base}</svg>` : '');

/**
 * 一覧の帯と個別ページの絵。いまは景色と卵だけの仮の絵で、出る生き物を詰めて並べたサムネイルは後で作る。
 * 出来たら、この関数の中を画像に替える（呼ぶ側はそのまま）。
 */
export const bannerHtml = (cat) => `${sceneHtml(cat)}<div class="gs-eggs" aria-hidden="true">${each(3, () => `<span class="gs-nest">${eggHtml(cat)}${baseHtml(cat)}</span>`)}</div>`;
