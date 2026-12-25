import * as THREE from 'three';

const FONT = '"M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", "Yu Gothic UI", sans-serif';
export const BLUE = '#1583f0';
export const RED = '#ee3b34';

/** 大きい数を短く（12.3K） */
export const short = (n) => (n < 10000 ? String(Math.floor(n)) : n < 1e6 ? `${(n / 1000).toFixed(n < 1e5 ? 1 : 0)}K` : n < 1e9 ? `${(n / 1e6).toFixed(n < 1e8 ? 1 : 0)}M` : `${(n / 1e9).toFixed(1)}B`);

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

/** 頭の上の数字の札。中身が変わったときだけ描き直す */
export class Tag {
  constructor(scene) {
    Object.assign(this, canvasTex(224, 96), { key: '' });
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, fog: false }));
    this.sprite.renderOrder = 20;
    this.sprite.visible = false;
    scene.add(this.sprite);
  }

  hide() { this.sprite.visible = false; }

  show(x, y, z, text, color, w = 2.6) {
    this.sprite.visible = true;
    this.sprite.position.set(x, y, z);
    this.sprite.scale.set(w, (w * 96) / 224, 1);
    const key = text + color;
    if (key === this.key) return;
    this.key = key;
    const { g } = this;
    g.clearRect(0, 0, 224, 96);
    g.beginPath();
    g.roundRect(6, 6, 212, 84, 42);
    g.fillStyle = color;
    g.fill();
    g.lineWidth = 7;
    g.strokeStyle = '#fff';
    g.stroke();
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    fit(g, text, 112, 70, 62, 184);
    this.tex.needsUpdate = true;
  }
}

/** 左右の門：半透明の板に大きな数字 */
export class Gate {
  constructor(scene) {
    Object.assign(this, canvasTex(320, 208), { key: '' });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 3.3), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, fog: false }));
    this.mesh.renderOrder = 10;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  hide() { this.mesh.visible = false; }

  show(x, z, text, good) {
    this.mesh.visible = true;
    this.mesh.position.set(x, 1.7, z);
    const key = text + good;
    if (key === this.key) return;
    this.key = key;
    const { g } = this;
    g.clearRect(0, 0, 320, 208);
    g.beginPath();
    g.roundRect(8, 8, 304, 192, 26);
    g.fillStyle = good ? 'rgba(21,131,240,.72)' : 'rgba(238,59,52,.72)';
    g.fill();
    g.lineWidth = 13;
    g.strokeStyle = '#fff';
    g.stroke();
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    fit(g, text, 160, 140, 104, 272);
    this.tex.needsUpdate = true;
  }
}

/** 足りない分は作って使い回す入れ物 */
export class Pool {
  constructor(make) { this.make = make; this.list = []; this.n = 0; }
  begin() { this.n = 0; }
  next() { return (this.list[this.n++] ??= this.make()); }
  end() { for (let i = this.n; i < this.list.length; i++) this.list[i].hide(); }
}
