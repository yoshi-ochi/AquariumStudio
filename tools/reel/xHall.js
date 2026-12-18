/**
 * X（Twitter）の「館内を歩く紹介」動画の撮影用の館を組む（開発用。docs/sns/x.md の「撮影用の館」）。
 * ユーザーの館のセーブのコピー（1F）を土台に、ゲームで置ける物・設定だけで組む。セーブはどこにも保存しない。
 * 使い方（dev-reel のブラウザのコンソール。オフラインのゲスト）:
 *   const { buildXHall } = await import('/tools/reel/xHall.js');
 *   await buildXHall(window.__app, saveCopy); // 訪問として開き、歩く視点で入口に立つ
 * 1F の道順：エントランス（円形水槽を正6角形に＋光る円筒）→ 大水槽ホール（特注の 40m の大水槽1つ）
 *   → 西の通路 → 近海エリア（トンネル2本をくぐる → 奥にアマゾン、手前に流れのある渓流）
 * 水槽の中の作り込み（岩の傾斜とその上のサンゴ・海藻・水草）は xTanks.js、ライトの色とバックスクリーンの透かしは下の LOOKS
 */
import { registerCustom } from '/src/tanks/customTanks.js';
import { getDef } from '/src/tanks/tankData.js';
import { ensureCare } from '/src/expedition/husbandry.js';
import { syncLife } from '/src/expedition/tankLife.js';
import { mulberry32 } from '/src/tanks/random.js';
import { setWaterLevel } from '/src/tanks/waterControl.js';
import { clearCruise, calmHunters } from './xPaths.js';
import { reefSlope, tunnelBanks, amazonBank, streamRapids, weedGrove, eelGarden, softPinnacle } from './xTanks.js';

const STREAM_WATER = 0.45; // 渓流の水位（0〜1）
// 入口の光る円筒と、6角形の円形水槽のライトの色（となりどうしで色相をずらす。魚の色が沈まない淡さにする）
const TUBE_COLORS = ['#7fd6ff', '#a99cff', '#ff9fd8', '#7fd6ff', '#9dffe0', '#c7a8ff'];
const HEX_LIGHTS = ['#9fe6ff', '#c3adff', '#ffb0dc', '#9fc0ff', '#a8ffe4', '#d2b4ff'];
const JELLY_LIGHT = '#a98bff'; // クラゲの水槽は濃いめの紫（白い傘が光の色に染まる）

/**
 * 水槽ごとのライトの色・種類と、バックスクリーンの色と透かし（不透明度）。光量は tuneTanks が水深から決める。
 *   大水槽：青い縁どりライト（幅40mをむらなく照らす）。奥は深い青の不透明、左右は半分透かして、ホールの端からも中が見える
 *   トンネル：水色の蛍光灯（縁どりは枠が通路から見えるので使わない）。バックスクリーンは通路をふさぐので張らない
 *   アマゾン：あたたかい色の吊り下げライト。奥は暗い緑、左右は透かす
 *   渓流：若葉色がかった白の吊り下げライト。奥は深緑を少し透かす
 * スポット（光の筋）は、大きな水槽では筋が白い三角に見えるので使わない。
 * 館全体の明かりが強く、ライトの色は岩と砂にうっすら乗る程度（色の濃さは動画の仕上げ xWalk.js の GRADE で足す）
 */
const LOOKS = {
  pano: { back: { color: '#04225a', alpha: 1 }, left: { color: '#0a3f86', alpha: 0.5 }, right: { color: '#0a3f86', alpha: 0.5 }, sand: { on: true, type: 'coral', depth: 0.08 }, light: { on: true, type: 'rim', color: '#6fb4ff' } },
  tunnel: { light: { on: true, type: 'tube', color: '#5fd0ff' } },
  amazon: { back: { color: '#101d10', alpha: 0.95 }, left: { color: '#1c2c15', alpha: 0.55 }, right: { color: '#1c2c15', alpha: 0.55 }, bottom: { color: '#2b2014', alpha: 1 }, sand: { on: true, type: 'soil', depth: 0.06 }, light: { on: true, type: 'pendant', color: '#ffc878' } },
  stream: { back: { color: '#1d3a2b', alpha: 0.85 }, sand: { on: true, type: 'gravel', depth: 0.05 }, light: { on: true, type: 'pendant', color: '#e6ffd0' }, flow: { on: true, dir: 0, strength: 0.7 } },
  center: { on: true, type: 'rim', color: '#bfe6ff', intensity: 1.4 },
};

/**
 * 撮影のルール（docs/sns/x.md）：四角い水槽はフレームレス。水槽ライトは水深に合わせ、底に水紋の線が薄く見える強さにする。
 * 水紋は「光量 × 5 m」の深さでほぼ消える（caustics.js）ので、光量 = 水深 × 0.4 で底の水紋が約 4 割の濃さになる
 */
const lightFor = (depth) => Math.min(4, Math.max(0.2, Math.round((depth * 0.4) / 0.2) * 0.2));
function tuneTanks(manager) {
  for (const t of manager.tanks) {
    const I = t.userData.interior;
    if (!I || t.userData.floor !== manager.currentFloor) continue;
    const look = t.userData.look ?? {};
    manager.setTankLook(t, {
      ...(I.shape === 'box' && { frame: false }),
      light: { on: true, ...(look.light?.on ? {} : { type: 'tube', color: '#e8f4ff' }), intensity: lightFor(I.waterTop - I.floorY) },
    });
  }
}

// ---- エントランス：中央の円形水槽を中心に、小さい円形水槽6つを正6角形の頂点へ ----
const HEX_R = 7;
function hexEntrance(data) {
  const f0 = data.objects.filter((o) => o.floor === 0);
  const c = f0.find((o) => o.defId === 'cx_cylinder_500_350_500');
  const smalls = f0.filter((o) => o.defId === 'cx_cylinder_240_360_240');
  const angs = [0, 60, 120, 180, 240, 300].map((a) => (a * Math.PI) / 180);
  const used = new Set();
  // いまの向きに近い頂点へ（中身の並びを保つ）
  for (const o of [...smalls].sort((p, q) => Math.atan2(p.z - c.z, p.x - c.x) - Math.atan2(q.z - c.z, q.x - c.x))) {
    const a0 = Math.atan2(o.z - c.z, o.x - c.x);
    let best = -1;
    let bd = 9;
    angs.forEach((a, i) => {
      const d = Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0)));
      if (!used.has(i) && d < bd) [best, bd] = [i, d];
    });
    used.add(best);
    o.hex = best;
    o.x = +(c.x + HEX_R * Math.cos(angs[best])).toFixed(2);
    o.z = +(c.z + HEX_R * Math.sin(angs[best])).toFixed(2);
  }
  // 空の3つに生き物を入れる（中のレイアウトは館を開いたあとで組む：made）。6つとも水槽の照明を点け、となりどうしで色を変える
  const fills = [
    { kind: 'weed', creatures: { tatsu: 8, weedysea: 3, leafysea: 2 } },
    { kind: 'eel', creatures: { chinanago: 24, nishikianago: 12 } },
    { kind: 'pinnacle', creatures: { nishikiteguri: 4, kakure_midnight: 5, hanahige: 2, otohime: 4, akanehanagoi: 12 } },
  ];
  const made = [];
  for (const o of smalls) {
    if (!Object.keys(o.creatures ?? {}).length && fills.length) {
      const f = fills.shift();
      o.creatures = f.creatures;
      o.care = { ...(o.care ?? {}), water: 'tropical', fed: Date.now() };
      made.push({ kind: f.kind, x: o.x, z: o.z });
    }
    const jelly = Object.keys(o.creatures).some((k) => /kurage|jelly|nettle|striped/.test(k));
    o.look = {
      ...(o.look ?? {}),
      light: { on: true, type: jelly ? 'rim' : 'tube', color: jelly ? JELLY_LIGHT : HEX_LIGHTS[o.hex], intensity: 1.4 },
      ...(jelly && { back: { color: '#2a1466', alpha: 0.45 } }), // クラゲの後ろに紫の幕を半分透かして張る
    };
    delete o.hex;
  }
  c.look = { ...(c.look ?? {}), light: LOOKS.center };
  // ニフレル風：6角形の辺の中ほどに、光る円筒を吊る（頭上 2.5m から）
  const lights = [];
  for (let k = 0; k < 6; k++) {
    if (k === 1) continue; // 入口側（真上が通り道）には吊らない
    const a = ((30 + 60 * k) * Math.PI) / 180;
    const r = HEX_R * Math.cos(Math.PI / 6);
    const x = c.x + r * Math.cos(a);
    const z = c.z + r * Math.sin(a);
    lights.push({ zone: 'entrance', x, z, height: 2.5, tx: x, tz: z, intensity: 1.1, color: TUBE_COLORS[k], angle: 60, fixture: 'tube', tubeD: k % 2 ? 1.6 : 2.0, tubeH: 1.0 });
  }
  return { center: c, lights, made };
}

// ---- 近海エリア：もとの2つの水槽を外す（トンネル・アマゾン・渓流に置き換える） ----
function clearCoast(data) {
  data.objects = data.objects.filter((o) => !(o.floor === 0 && (o.defId === 'cx_box_800_300_200' || o.defId === 'cx_box_4000_1500_3000')));
}

export async function buildXHall(app, save) {
  const data = structuredClone(save);
  const { center, lights, made } = hexEntrance(data);
  clearCoast(data);
  data.room.lights = [...(data.room.lights ?? []), ...lights];
  app.beginVisit(data, '撮影');
  await new Promise((r) => setTimeout(r, 1500));
  const { manager } = app;
  const tanks = {};

  const stock = (tank, creatures, water) => {
    tank.userData.creatures = { ...(tank.userData.creatures ?? {}), ...creatures };
    ensureCare(tank).water = water;
    syncLife(tank);
  };

  const seeded = (n) => mulberry32(20261215 + n);
  const counts = {};

  // ---- エントランス：生き物を入れた3つの円形水槽の中を組む ----
  const SMALL = { weed: weedGrove, eel: eelGarden, pinnacle: softPinnacle };
  made.forEach((m, i) => {
    const t = manager.tanks.find((o) => Math.hypot(o.position.x - m.x, o.position.z - m.z) < 0.3);
    if (!t) return;
    if (m.kind === 'eel') manager.setTankLook(t, { sand: { on: true, type: 'coral', depth: 0.12 } });
    counts[m.kind] = SMALL[m.kind](manager, t, seeded(10 + i));
    syncLife(t);
  });

  // ---- 大水槽ホール：特注の1つの水槽（幅40m・高さ6m・奥行き8m）。前のガラスは z=0 で、手前に 11m の引きがとれる。
  //      奥へせり上がるサンゴ礁の斜面を組む。1つの水槽に描く生き物は120体までなので、大きな生き物と、礁に付く群れを半々にする ----
  const panoDef = registerCustom({ shape: 'box', w: 4000, h: 600, d: 800 });
  const pano = manager.add(panoDef.id, { x: 0, z: -4, rotY: 0, floor: 0 });
  tanks.panorama = pano;
  manager.setTankLook(pano, LOOKS.pano);
  counts.pano = reefSlope(manager, pano, seeded(1));
  stock(pano, { jinbei: 2, manta: 2, napoleon: 2, aoumigame: 2, akaumigame: 1, madaraotobi: 3, tsumaguro: 3, hammer: 3, tamakai: 1, gingame: 30, rouninaji: 6, kingyohana: 30, rurisuzume: 14, deba: 10, kakure: 5, tsunodashi: 4, nanyouhagi: 2 }, 'tropical');

  // ---- 近海エリア：トンネル水槽2本を東西につなぐ（大水槽ホールの西の出入口から、そのまままっすぐくぐる）。通路の左右は岩の斜面 ----
  const DOOR_Z = -12.65;
  tanks.tunnel = [-25.6, -30.6].map((x) => manager.add('tunnel', { x, z: DOOR_Z, rotY: Math.PI / 2, floor: 0 }));
  tanks.tunnel.forEach((t, i) => {
    manager.setTankLook(t, LOOKS.tunnel);
    counts['tunnel' + i] = tunnelBanks(manager, t, seeded(2 + i), i * 2.1);
    stock(t, i ? { aoumigame: 1, madaraotobi: 2, kakure: 8, nanyouhagi: 6, kiirohagi: 8, rurisuzume: 14, akanehanagoi: 14 } : { akaumigame: 1, akaei: 2, gingame: 24, deba: 16, tsunodashi: 4, kakure: 6, kingyohana: 16 }, 'tropical');
  });

  // ---- 近海エリアの奥：アマゾン川の水槽（8m）。左右の奥へ上がる土手に水草の林と流木。
  //      近海エリアの部屋は z -20.7〜-4.5。壁をまたぐと壁の向こう側が隠れるので、壁の内側にぴったり付けて置く ----
  const amazonDef = registerCustom({ shape: 'box', w: 800, h: 250, d: 250 });
  const amazon = manager.add(amazonDef.id, { x: -31.6, z: -19.4, rotY: 0, floor: 0 });
  tanks.amazon = amazon;
  manager.setTankLook(amazon, LOOKS.amazon);
  counts.amazon = amazonBank(manager, amazon, seeded(4));
  stock(amazon, { arapaima: 2, redtail: 3, arowana: 4, polkadot: 3, piranha: 30, oscar: 5, polypterus: 3, angelfish: 14, alligatorgar: 2 }, 'tropical');

  // ---- 近海エリアの手前：流れのある渓流（6m・浅め。左から右へ流れる）。北の壁の内側に付ける ----
  const streamDef = registerCustom({ shape: 'box', w: 600, h: 120, d: 160 });
  const stream = manager.add(streamDef.id, { x: -31.6, z: -5.33, rotY: Math.PI, floor: 0 });
  tanks.stream = stream;
  manager.setTankLook(stream, LOOKS.stream);
  setWaterLevel(stream, STREAM_WATER); // 渓流らしく浅く
  counts.stream = streamRapids(manager, stream, seeded(5));
  stock(stream, { yamame: 18, amago: 14, iwana: 12, oikawa: 34, kawamutsu: 18, ayu: 24 }, 'cold');

  manager.refreshElevations(0);
  tuneTanks(manager);
  // 周回する生き物の道を、積んだ岩に当たらない開けた水へ引き直し、狩りの突進を止める（岩に押されて横すべりしない。xPaths.js）
  const paths = manager.tanks.map((t) => clearCruise(t)).reduce((a, b) => ({ paths: a.paths + b.paths, moved: a.moved + b.moved, left: [...a.left, ...b.left] }));
  paths.calmed = manager.tanks.reduce((n, t) => n + calmHunters(t), 0);
  return { center, tanks, data, counts, paths };
}

/** 歩く視点で (x,z) の近くの立てる所へ立ち、向きと見上げを決める */
export async function standAt(app, x, z, yaw, pitch = 0) {
  const w = app.visitWalk.walk;
  w._syncNav(true);
  const p = w.nav.nearest(x, z);
  w.pos = { x: p[0], z: p[1] };
  w.yaw = yaw;
  w.pitch = pitch;
  await new Promise((r) => setTimeout(r, 1200));
  return p;
}

export const defsUsed = () => ['tunnel', 'bigwood_root', 'vallisneria', 'amazonSword', 'cobble', 'rock50_seiryu'].map((id) => !!getDef(id));
