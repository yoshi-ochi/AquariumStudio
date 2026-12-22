import { t } from '../i18n/i18n.js';
// 部屋の見た目の選択肢と初期値（データのみ）

export const FLOOR_TYPES = [
  { id: 'flooring', label: t('フローリング') },
  { id: 'carpet', label: t('絨毯') },
  { id: 'mat', label: t('マット') },
  { id: 'tile', label: t('タイル') },
  { id: 'solid', label: t('塗りつぶし') },
];

export const WALL_TYPES = [
  { id: 'plaster', label: t('塗り壁') },
  { id: 'wood', label: t('木目') },
  { id: 'wallTile', label: t('タイル') },
  { id: 'brick', label: t('レンガ') },
];


/** 天井の高さ(m)と、照明の標準の高さ（天井に埋め込んだダウンライト） */
export const CEILING_H = 3.6;
export const RECESSED_H = CEILING_H - 0.05;

/** 室内ライト。zone（置いた部屋）の中だけを照らす。(x, height, z) から床の照射点 (tx, tz) へ向ける。数の上限はない */
export function defaultLight(x = 0, z = 0, zone = 'entrance') {
  return { zone, x, z, height: RECESSED_H, tx: x, tz: z, intensity: 1.2, color: '#fff1d6', angle: 70 };
}

/** 旧形式（yaw/tilt）の照明を照射点形式に変換 */
export function normalizeLight(l) {
  if (l.tx !== undefined) return l;
  const yaw = ((l.yaw ?? 0) * Math.PI) / 180;
  const tilt = ((l.tilt ?? 90) * Math.PI) / 180;
  const reach = tilt >= Math.PI / 2 - 1e-3 ? 0 : (l.height ?? 2.4) / Math.tan(tilt);
  return { ...defaultLight(l.x, l.z), ...l, tx: l.x + Math.sin(yaw) * reach, tz: l.z + Math.cos(yaw) * reach };
}

/** 部屋 id の見た目。部屋ごとに決めていない項目は全館の設定 */
export const zoneLookOf = (s, id) => ({ floor: s.floor.color, floorType: s.floor.type, wall: s.wall.color, wallType: s.wall.type, ceiling: s.ceiling.color, ...s.zoneLook?.[id] });

/** 部屋 id の見た目を変える。patch の null の項目は全館の設定に戻し、patch が null なら全部戻す */
export function setZoneLook(s, id, patch) {
  const look = patch && Object.fromEntries(Object.entries({ ...s.zoneLook?.[id], ...patch }).filter(([, v]) => v != null));
  s.zoneLook = { ...s.zoneLook, [id]: look };
  if (!look || !Object.keys(look).length) delete s.zoneLook[id];
}

export function defaultRoomSettings() {
  return {
    floor: { type: 'flooring', color: '#c99d74' },
    wall: { type: 'plaster', color: '#eef0ec' },
    ceiling: { color: '#f2f1ec' },
    lights: [defaultLight(0.45, 14.85, 'entrance')],
    wallLook: [], // 壁1枚ごとの見た目（wallLook.js）
  };
}
