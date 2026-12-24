import * as THREE from 'three';
import { t } from '../../i18n/i18n.js';

const FONT = '"M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", "Yu Gothic UI", sans-serif';

/** 大きい数を短く（12.3K） */
export const short = (n) => (n < 10000 ? String(Math.floor(n)) : n < 1e6 ? `${(n / 1000).toFixed(n < 1e5 ? 1 : 0)}K` : `${(n / 1e6).toFixed(1)}M`);

/** 幅に収まる大きさで字を書く */
function fit(g, text, x, y, size, width) {
  g.font = `800 ${size}px ${FONT}`;
  const w = g.measureText(text).width;
  if (w > width) g.font = `800 ${Math.floor((size * width) / w)}px ${FONT}`;
  g.fillText(text, x, y);
}
const canvasTex = (w, h) => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { g: cv.getContext('2d'), tex };
};

/** 強化の床の1枚。中身が変わったときだけ描き直す */
export class Pad {
  constructor(scene, u) {
    this.u = u;
    const { g, tex } = canvasTex(256, 256);
    Object.assign(this, { g, tex, key: '' });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.set(u.x, 0.08, u.z);
    this.mesh.renderOrder = 1;
    this.pop = 0;
    scene.add(this.mesh);
  }

  update(sim, dt) {
    const { u, g } = this;
    this.pop = Math.max(0, this.pop - dt * 3);
    this.mesh.scale.setScalar(1 + Math.sin(this.pop * Math.PI) * 0.22);
    const cost = sim.costOf(u);
    const left = cost == null ? 0 : cost - (sim.paid[u.id] ?? 0);
    const ready = cost != null && sim.coins >= left;
    const key = `${sim.lv[u.id]}|${left}|${ready}`;
    if (key === this.key) return;
    this.key = key;
    g.clearRect(0, 0, 256, 256);
    g.beginPath();
    g.roundRect(8, 8, 240, 240, 34);
    g.fillStyle = cost == null ? 'rgba(40,70,90,.7)' : 'rgba(16,62,92,.82)';
    g.fill();
    if (cost != null) {
      g.save();
      g.clip();
      g.fillStyle = 'rgba(64,205,120,.85)';
      const k = 1 - left / cost;
      g.fillRect(8, 248 - 240 * k, 240, 240 * k);
      g.restore();
    }
    g.lineWidth = 9;
    g.setLineDash(ready ? [] : [22, 14]);
    g.strokeStyle = ready ? '#ffe05c' : 'rgba(255,255,255,.75)';
    g.stroke();
    g.setLineDash([]);
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    fit(g, u.name, 128, 74, 46, 216);
    fit(g, `Lv ${sim.lv[u.id] + 1}`, 128, 122, 34, 200);
    if (cost == null) fit(g, 'MAX', 128, 200, 60, 200);
    else {
      g.fillStyle = '#ffc928';
      g.beginPath();
      g.arc(62, 185, 24, 0, 7);
      g.fill();
      g.fillStyle = '#ffe27a';
      g.beginPath();
      g.arc(62, 185, 15, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      g.textAlign = 'left';
      fit(g, short(left), 98, 206, 62, 136);
    }
    this.tex.needsUpdate = true;
  }
}

/** 頭の上の札（文字か、進み具合の帯） */
export class Tag {
  constructor(scene, w = 1.9) {
    const { g, tex } = canvasTex(192, 72);
    Object.assign(this, { g, tex, key: '' });
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
    this.sprite.scale.set(w, w * 0.375, 1);
    this.sprite.renderOrder = 20;
    this.sprite.visible = false;
    scene.add(this.sprite);
  }

  hide() { this.sprite.visible = false; }

  /** @param {number|null} k 進み具合（0〜1）。null なら文字だけ */
  show(x, y, z, text, k = null, color = '#40cd78') {
    this.sprite.visible = true;
    this.sprite.position.set(x, y, z);
    const key = `${text}|${k == null ? '' : Math.round(k * 40)}|${color}`;
    if (key === this.key) return;
    this.key = key;
    const { g } = this;
    g.clearRect(0, 0, 192, 72);
    g.beginPath();
    g.roundRect(4, 8, 184, 56, 28);
    g.fillStyle = k == null ? color : 'rgba(12,40,62,.85)';
    g.fill();
    if (k != null) {
      g.save();
      g.clip();
      g.fillStyle = color;
      g.fillRect(4, 8, 184 * k, 56);
      g.restore();
    }
    g.lineWidth = 4;
    g.strokeStyle = '#fff';
    g.stroke();
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    fit(g, text, 96, 50, 38, 164);
    this.tex.needsUpdate = true;
  }
}

/** 次にすることの一言 */
export function goalText(goal) {
  switch (goal.why) {
    case 'pad': return t('コインの床に乗って強化しよう');
    case 'home': return t('船に戻って荷物を降ろそう');
    case 'boss': return t('巨大漁網を切って道を開こう');
    case 'free': return t('絡まった生き物を助けよう');
    default: return t('群れの中を泳ぎ抜けよう');
  }
}
