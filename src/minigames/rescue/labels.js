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

/** 強化の床：点線の枠・名前・残りの値段。払うと下から緑で満ちる */
export class Pad {
  constructor(scene) {
    Object.assign(this, canvasTex(256, 256), { key: '', pop: 0 });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false }));
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  update(u, coins, T) {
    this.mesh.visible = Boolean(u);
    if (!u) { this.now = ''; return; }
    const { g } = this;
    const ready = coins >= u.left;
    const now = `${u.id}${u.lv}`;
    if (this.now !== now) { this.now = now; this.born = T; }
    const age = Math.min(1, (T - this.born) * 3);
    this.mesh.position.set(u.x, 0.07, u.z);
    this.mesh.scale.setScalar(age * (1 + Math.sin(age * Math.PI) * 0.3) * (ready ? 1 + Math.sin(T * 7) * 0.04 : 1) + 0.001);
    const key = `${now}|${u.left}|${ready}`;
    if (key === this.key) return;
    this.key = key;
    g.clearRect(0, 0, 256, 256);
    g.beginPath();
    g.roundRect(9, 9, 238, 238, 34);
    g.fillStyle = 'rgba(28,52,84,.8)';
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = '#3ecb72';
    const k = 1 - u.left / u.cost;
    g.fillRect(9, 247 - 238 * k, 238, 238 * k);
    g.restore();
    g.lineWidth = 10;
    g.setLineDash(ready ? [] : [22, 14]);
    g.strokeStyle = ready ? '#ffe05c' : '#fff';
    g.stroke();
    g.setLineDash([]);
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    fit(g, u.name, 128, 92, 54, 214);
    g.fillStyle = '#ffc928';
    g.beginPath();
    g.arc(62, 170, 27, 0, 7);
    g.fill();
    g.fillStyle = '#ffe88f';
    g.beginPath();
    g.arc(62, 170, 17, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.textAlign = 'left';
    fit(g, short(Math.ceil(u.left)), 100, 193, 68, 134);
    this.tex.needsUpdate = true;
  }
}

/** 頭の上の札（文字か、残りの帯） */
export class Tag {
  constructor(scene) {
    Object.assign(this, canvasTex(224, 84), { key: '' });
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false }));
    this.sprite.renderOrder = 20;
    this.sprite.visible = false;
    scene.add(this.sprite);
  }

  hide() { this.sprite.visible = false; }

  /** @param {number|null} k 残り（0〜1）。null なら文字だけ */
  show(x, y, z, text, color, k = null, w = 2.3) {
    this.sprite.visible = true;
    this.sprite.position.set(x, y, z);
    this.sprite.scale.set(w, (w * 84) / 224, 1);
    const key = `${text}|${color}|${k == null ? '' : Math.round(k * 50)}`;
    if (key === this.key) return;
    this.key = key;
    const { g } = this;
    g.clearRect(0, 0, 224, 84);
    g.beginPath();
    g.roundRect(5, 7, 214, 70, 35);
    g.fillStyle = k == null ? color : '#33415c';
    g.fill();
    if (k != null) {
      g.save();
      g.clip();
      g.fillStyle = color;
      g.fillRect(5, 7, 214 * k, 70);
      g.restore();
    }
    g.lineWidth = 6;
    g.strokeStyle = '#fff';
    g.stroke();
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    fit(g, text, 112, 59, 46, 186);
    this.tex.needsUpdate = true;
  }
}

/** 床に描く置き場の枠（売り場・代金） */
export function mat(scene, x, z, w, d, color) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.05, z);
  m.renderOrder = 1;
  scene.add(m);
  return m;
}

/** 次にすることの一言 */
export function goalText(goal) {
  switch (goal.why) {
    case 'pad': return t('床に乗って強化しよう');
    case 'cash': return t('コインを受け取ろう');
    case 'shop': return t('お肉を売り場へ運ぼう');
    case 'boss': return t('巨大グマを止めよう！');
    default: return t('クマを倒してお肉を集めよう');
  }
}
