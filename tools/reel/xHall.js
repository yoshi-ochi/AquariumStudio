/**
 * X（Twitter）の「館内を歩く紹介」動画の撮影用の館を組む（開発用。docs/sns/x.md の「撮影用の館」）。
 * ユーザーの館のセーブのコピー（1F）を土台に、ゲームで置ける物・設定だけで組む。セーブはどこにも保存しない。
 * 使い方（dev-reel のブラウザのコンソール。オフラインのゲスト）:
 *   const { buildXHall } = await import('/tools/reel/xHall.js');
 *   await buildXHall(window.__app, saveCopy); // 訪問として開き、歩く視点で入口に立つ
 * 1F の道順：エントランス（円形水槽を正6角形に＋光る円筒）→ 大水槽ホール（特注の 40m の大水槽1つ）
 *   → 西の通路 → 近海エリア（トンネル2本をくぐる → 奥にアマゾン、手前に流れのある渓流）
 */
import { registerCustom } from '/src/tanks/customTanks.js';
import { getDef } from '/src/tanks/tankData.js';
import { ensureCare } from '/src/expedition/husbandry.js';
import { syncLife } from '/src/expedition/tankLife.js';
import { mulberry32 } from '/src/tanks/random.js';
import { setWaterLevel } from '/src/tanks/waterControl.js';

const rand = mulberry32(20261215);
const pick = (a) => a[Math.floor(rand() * a.length)];
const TUBE_COLOR = '#7fd6ff';
const STREAM_WATER = 0.45; // 渓流の水位（0〜1）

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
    o.x = +(c.x + HEX_R * Math.cos(angs[best])).toFixed(2);
    o.z = +(c.z + HEX_R * Math.sin(angs[best])).toFixed(2);
  }
  // 空の3つに生き物を入れ、6つとも水槽の照明を点ける
  const fills = [
    { tatsu: 8, weedysea: 3, leafysea: 2 },
    { chinanago: 24, nishikianago: 12 },
    { nishikiteguri: 4, kakure_midnight: 4, hanahige: 2, otohime: 4 },
  ];
  for (const o of smalls) {
    if (!Object.keys(o.creatures ?? {}).length && fills.length) {
      o.creatures = fills.shift();
      o.care = { ...(o.care ?? {}), water: 'tropical', fed: Date.now() };
    }
    o.look = { ...(o.look ?? {}), light: { on: true, type: 'tube', color: '#e8f4ff', intensity: 1.4 } };
  }
  // ニフレル風：6角形の辺の中ほどに、光る円筒を吊る（頭上 2.5m から）
  const lights = [];
  for (let k = 0; k < 6; k++) {
    if (k === 1) continue; // 入口側（真上が通り道）には吊らない
    const a = ((30 + 60 * k) * Math.PI) / 180;
    const r = HEX_R * Math.cos(Math.PI / 6);
    const x = c.x + r * Math.cos(a);
    const z = c.z + r * Math.sin(a);
    lights.push({ zone: 'entrance', x, z, height: 2.5, tx: x, tz: z, intensity: 1.1, color: TUBE_COLOR, angle: 60, fixture: 'tube', tubeD: k % 2 ? 1.6 : 2.0, tubeH: 1.0 });
  }
  return { center: c, lights };
}

// ---- 近海エリア：もとの2つの水槽を外す（トンネル・アマゾン・渓流に置き換える） ----
function clearCoast(data) {
  data.objects = data.objects.filter((o) => !(o.floor === 0 && (o.defId === 'cx_box_800_300_200' || o.defId === 'cx_box_4000_1500_3000')));
}

export async function buildXHall(app, save) {
  const data = structuredClone(save);
  const { center, lights } = hexEntrance(data);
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
  const put = (tank, id, x, z, o = {}) => manager.createInterior(tank, id, { x, z, rotY: o.rotY ?? rand() * 6.28, ...(o.y != null && { y: o.y }), ...(o.growth && { growth: o.growth }) });

  // ---- 大水槽ホール：特注の1つの水槽（幅40m・高さ6m・奥行き5m）。前のガラスは z=0 で、手前に 11m の引きがとれる。
  //      1つの水槽に描く生き物は120体までなので、小魚の大群ではなく大きな生き物を中心にする ----
  const panoDef = registerCustom({ shape: 'box', w: 4000, h: 600, d: 500 });
  const pano = manager.add(panoDef.id, { x: 0, z: -2.5, rotY: 0, floor: 0 });
  tanks.panorama = pano;
  manager.setTankLook(pano, {
    back: { color: '#0f4f86', alpha: 1 }, left: { color: '#0f4f86', alpha: 1 }, right: { color: '#0f4f86', alpha: 1 },
    sand: { on: true, type: 'coral', depth: 0.08 }, light: { on: true, type: 'tube', color: '#e8f4ff' },
  });
  {
    const I = pano.userData.interior;
    for (let x = -I.halfW + 1.2; x <= I.halfW - 1.2; x += 2.4) {
      const z = -I.halfD + 0.6 + rand() * 0.4;
      put(pano, pick(['rock100', 'rock100_base', 'rock100_gray']), x + rand() * 0.6, z);
      put(pano, pick(['rock50', 'rock50_base']), x + 1.1, z + 0.8);
      put(pano, pick(['akayagi', 'umieda', 'acropora', 'tosaka', 'euphyllia', 'sarcophyton']), x + 0.4, z + 1.3);
      put(pano, pick(['brain', 'tama', 'shakogai', 'kikumeishi', 'pocillopora']), x - 0.6, z + 1.9);
    }
    stock(pano, { jinbei: 2, manta: 3, hammer: 8, napoleon: 2, aoumigame: 2, akaumigame: 2, tamakai: 2, madaraotobi: 4, rouninaji: 15, buri: 20, katsuo: 20, tsumaguro: 4, gingame: 36 }, 'tropical');
  }

  // ---- 近海エリア：トンネル水槽2本を東西につなぐ（大水槽ホールの西の出入口から、そのまままっすぐくぐる） ----
  const DOOR_Z = -12.65;
  tanks.tunnel = [-25.6, -30.6].map((x) => manager.add('tunnel', { x, z: DOOR_Z, rotY: Math.PI / 2, floor: 0 }));
  tanks.tunnel.forEach((t, i) => {
    stock(t, i ? { aoumigame: 1, madaraotobi: 2, kakure: 10, nanyouhagi: 6, kiirohagi: 8 } : { akaumigame: 1, akaei: 2, gingame: 30, deba: 20, tsunodashi: 4 }, 'tropical');
    for (const s of [-1, 1]) {
      for (const z of [-1.6, 0, 1.6]) {
        put(t, pick(['rock50_base', 'rock50', 'rock30_base']), s * 1.62, z);
        put(t, pick(['pocillopora', 'umieda', 'akayagi', 'sarcophyton', 'brain']), s * 1.7, z + 0.5);
      }
    }
  });

  // ---- 近海エリアの奥：アマゾン川の水槽（8m。物は家庭の水槽の大きさなので、幅をしぼって密に置く） ----
  const amazonDef = registerCustom({ shape: 'box', w: 800, h: 250, d: 250 });
  const amazon = manager.add(amazonDef.id, { x: -31.6, z: -21.0, rotY: 0, floor: 0 });
  tanks.amazon = amazon;
  manager.setTankLook(amazon, {
    back: { color: '#1e2a17', alpha: 1 }, bottom: { color: '#2b2014', alpha: 1 },
    sand: { on: true, type: 'soil', depth: 0.06 }, light: { on: true, type: 'spots', color: '#ffe2b0', intensity: 1.6 },
  });
  {
    const I = amazon.userData.interior;
    const W = I.halfW - 0.5;
    const back = -I.halfD + 0.5;
    // 奥：岩を並べ、その前に大型流木。足もとから手前へ水草を密に
    for (let x = -W; x <= W; x += 1.1) put(amazon, pick(['rock100_brown', 'rock50_brown', 'rock100_dark']), x + rand() * 0.3, back);
    for (let x = -W + 0.3; x <= W; x += 0.9) put(amazon, pick(['bigwood_root', 'bigwood_branch', 'bigwood_twist', 'bigwood_prong', 'bigwood_vfork', 'bigwood_log']), x + rand() * 0.3, back + 0.7 + rand() * 0.3);
    for (let k = 0; k < 36; k++) put(amazon, 'vallisneria', (rand() * 2 - 1) * W, back + 0.4 + rand() * 0.6);
    for (let k = 0; k < 14; k++) put(amazon, 'amazonSword', (rand() * 2 - 1) * W, back + 1.2 + rand() * 0.6);
    for (let k = 0; k < 6; k++) put(amazon, pick(['driftwood', 'rock30_brown', 'rock10_brown']), (rand() * 2 - 1) * W, 0.4 + rand() * 0.5);
    // 左右の端：倒木と大きな株で締める
    for (const sx of [-1, 1]) {
      put(amazon, 'bigwood_log', sx * (W - 0.3), back + 1.4, { rotY: sx > 0 ? 0.3 : 2.8 });
      put(amazon, 'bigwood_spire', sx * (W - 0.1), back + 0.4);
      for (let k = 0; k < 6; k++) put(amazon, k % 2 ? 'amazonSword' : 'vallisneria', sx * (W - 0.9 + rand() * 0.9), back + 0.6 + rand() * 1.2);
    }
    stock(amazon, { arapaima: 2, redtail: 3, arowana: 4, polkadot: 3, piranha: 30, oscar: 5, polypterus: 3, angelfish: 14, alligatorgar: 2 }, 'tropical');
  }

  // ---- 近海エリアの手前：流れのある渓流（6m・浅め。左から右へ流れる。裏のバックヤードとの壁をまたいで置くと窓が開く） ----
  const streamDef = registerCustom({ shape: 'box', w: 600, h: 120, d: 160 });
  const stream = manager.add(streamDef.id, { x: -31.6, z: -4.2, rotY: Math.PI, floor: 0 });
  tanks.stream = stream;
  manager.setTankLook(stream, {
    back: { color: '#2d4a3a', alpha: 1 }, sand: { on: true, type: 'gravel', depth: 0.05 },
    light: { on: true, type: 'tube', color: '#f4fbff', intensity: 1.4 }, flow: { on: true, dir: 0, strength: 0.7 },
  });
  {
    const I = stream.userData.interior;
    const W = I.halfW - 0.3;
    for (let x = -W; x <= W; x += 1.0) put(stream, pick(['rock50_seiryu', 'rock30_seiryu', 'rock50_gray']), x + rand() * 0.3, -I.halfD + 0.35);
    for (let k = 0; k < 8; k++) put(stream, pick(['rock30_seiryu', 'rock30_gray', 'rock10_seiryu']), (rand() * 2 - 1) * W, -0.1 + rand() * 0.3);
    for (let k = 0; k < 24; k++) put(stream, pick(['cobble', 'rock10_gray', 'rock10_seiryu']), (rand() * 2 - 1) * W, 0.1 + rand() * 0.5);
    for (let k = 0; k < 8; k++) put(stream, 'vallisneria', (rand() * 2 - 1) * W, -0.35 + rand() * 0.2);
    setWaterLevel(stream, STREAM_WATER); // 渓流らしく浅く
    stock(stream, { yamame: 18, amago: 14, iwana: 12, oikawa: 34, kawamutsu: 18, ayu: 24 }, 'cold');
  }

  manager.refreshElevations(0);
  tuneTanks(manager);
  return { center, tanks, data };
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
