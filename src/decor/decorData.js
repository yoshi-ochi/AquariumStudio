import { t } from '../i18n/i18n.js';
import { FURNITURE_PRIZES } from './furniture/data.js';
// 内装ガチャと大型流木の定義（データのみ）。全体の設計は docs/monetization.md

/**
 * 内装ガチャの景品が「解放」から「当たった数だけ」に替わる時刻（日本時間）。
 * アプリへの配信は端末ごとに届く時間が違うので、コードは先に配り、この時刻に全員が一緒に切り替わる。
 * それまでは以前のまま（コインで何個でも置ける・重なったらコインに替わる）
 */
export const COUNT_FROM = Date.parse('2026-12-21T00:00:00+09:00');
export const byCount = () => Date.now() >= COUNT_FROM;

/**
 * デザイン（見た目の差し替え）。free は最初から使える標準のデザイン、rarity はガチャのレア度（1〜4）。
 * stand＝水槽台、plate＝説明プレート、light＝天井照明
 */
export const SKIN_KINDS = { stand: t('水槽台'), plate: t('説明プレート'), light: t('天井照明') };
export const SKINS = {
  stand: [
    { id: 'wood', name: t('木目（標準）'), free: true, chip: '#5b3d28' },
    { id: 'white', name: t('ホワイト'), rarity: 1, chip: '#f0f0ec' },
    { id: 'black', name: t('ブラック'), rarity: 1, chip: '#1e2226' },
    { id: 'oak', name: t('明るいオーク'), rarity: 2, chip: '#c49a6c' },
    { id: 'marble', name: t('大理石'), rarity: 3, chip: '#e8e6e0' },
    { id: 'iron', name: t('アイアン脚'), rarity: 3, chip: '#2a2d30' },
    { id: 'urushi', name: t('黒漆と格子（和風）'), rarity: 4, chip: '#1a1412' },
  ],
  plate: [
    { id: 'navy', name: t('紺（標準）'), free: true, chip: '#0f3d5e' },
    { id: 'wood', name: t('木札'), rarity: 1, chip: '#b88a5a' },
    { id: 'acrylic', name: t('透明アクリル'), rarity: 1, chip: '#d8eef8' },
    { id: 'stone', name: t('石碑'), rarity: 2, chip: '#8a8c88' },
    { id: 'washi', name: t('和紙'), rarity: 2, chip: '#f4ecd8' },
    { id: 'brass', name: t('真鍮'), rarity: 3, chip: '#c9a227' },
  ],
  light: [
    { id: 'pendant', name: t('ペンダント（標準）'), free: true, chip: '#3a4148' },
    { id: 'tube', name: t('光る円筒'), free: true, chip: '#bfe8ff' }, // 大きさ（直径・高さ）を選べる。src/room/tubeLight.js
    { id: 'globe', name: t('球形ペンダント'), rarity: 1, chip: '#f6f0e0' },
    { id: 'chochin', name: t('提灯（和風）'), rarity: 3, chip: '#f0d8a0' },
    { id: 'downlight', name: t('ダウンライト（広告の天井照明）'), rarity: 4, chip: '#ffffff' },
  ],
};
export const getSkin = (kind, id) => SKINS[kind]?.find((s) => s.id === id) ?? SKINS[kind]?.[0];
export const skinKey = (kind, id) => `skin:${kind}:${id}`;

/** ガチャで出る館内オブジェ（tankData.js の STRUCTURE_DEFS に unlock: 'gacha' で入っている） */
export const GACHA_OBJECTS = [
  { id: 'tatami', rarity: 1 },
  { id: 'monstera', rarity: 2 },
  { id: 'kentia', rarity: 2 },
  { id: 'shoji', rarity: 2 },
  { id: 'takegaki', rarity: 2 },
  { id: 'umbellata', rarity: 3 },
  { id: 'toro', rarity: 3 },
  ...FURNITURE_PRIZES, // 家具・置き物
];
export const objKey = (id) => `obj:${id}`;

/** 内装ガチャの値段（コイン） */
export const DECOR_PRICE = { one: 30000, ten: 270000 };

/** 大型流木（水槽内オブジェ。ダイヤで1形ずつ解放、または課金のセットで全部） */
export const BIGWOOD_DIA = 300;
export const BIGWOOD_SET = { id: 'bigwoodSet', yen: 480 };

/** 重なったときにもらえるコイン（COUNT_FROM まで） */
export const DUP_COINS = { 1: 5000, 2: 15000, 3: 50000, 4: 150000 };
