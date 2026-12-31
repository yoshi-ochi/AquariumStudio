import * as THREE from 'three';
import { QUALITY, isMobile, pixelRatio } from './quality.js';
import { guardContext } from './contextGuard.js';
import { watchSize } from './watchSize.js';

const SKY = 0xbfe6ff;

/** レンダラー・シーン・カメラ・屋外の光（太陽と空）を管理する。部屋は room/room.js */
const _size = new THREE.Vector2();
const _frustum = new THREE.Frustum();
const _proj = new THREE.Matrix4();

export class SceneManager {
  constructor(container) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true }); // stencil：水槽内の岩の切り口（tanks/clipCapPass.js）
    this.renderer.setPixelRatio(pixelRatio()); // スマホは 1.5 まで（core/quality.js）
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = isMobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    // 影は毎コマではなく一定の間隔で計算し直す（render()。照明ごとに場面を描き直すので重い）
    this.renderer.shadowMap.autoUpdate = false;
    this._shadowAt = -Infinity;
    this.shadowsLive = false; // true の間（物を動かしている間）は毎コマ影を計算する
    this.farView = false; // true の間（館全体を引いて見ている間）は影の間隔を空ける（core/quality.js）
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(this.renderer.domElement);
    // 描画（WebGL）が切られたら読み込み直して復帰する（core/contextGuard.js）
    this.onContextGiveUp = null; // 読み込み直しても戻らなかったときに呼ぶ（ui/renderSettings.js が知らせを出す）
    this.contextGaveUp = false; // 起動の途中（知らせの用意の前）にあきらめたとき用
    guardContext(this.renderer.domElement, {
      onGiveUp: () => {
        this.contextGaveUp = true;
        this.onContextGiveUp?.();
      },
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(SKY);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.05, 500);

    this.scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x6b8f4e, 1.1));
    const sun = new THREE.DirectionalLight(0xfff6e5, 1.5);
    // 天井が無いため、太陽の影は室内に落とさない（影は室内ライトのみ）
    sun.castShadow = false;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun, sun.target);
    this.sun = sun;

    this.output = null; // 決まった大きさで描いている間（setOutput）の { w, h }
    watchSize(container, () => this.resize());
    this.resize();
  }

  /** 影のカメラ範囲を建物に合わせる */
  fitShadow(cx, cz, ext) {
    const cam = this.sun.shadow.camera;
    cam.left = -ext;
    cam.right = ext;
    cam.top = ext;
    cam.bottom = -ext;
    cam.near = 0.5;
    cam.far = ext * 8;
    cam.updateProjectionMatrix();
    this.sun.position.set(cx + ext * 0.6, ext * 2.5, cz + ext * 0.9);
    this.sun.target.position.set(cx, 0, cz);
    this.scene.fog = new THREE.Fog(SKY, ext * 5, ext * 14);
  }

  resize() {
    if (this.output) return; // 動画・写真に書き出している間は変えない
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /**
   * 映る範囲を y ピクセル下へずらす（0 で戻す）。縦横比は必ず描いている大きさに合わせる
   * （window の大きさを使うと、画面を回した直後などにキャンバスとずれて、絵が横や縦に伸びる）
   */
  shiftView(y) {
    const cam = this.camera;
    const { x: w, y: h } = this.renderer.getSize(_size);
    if (y > 0 && !this.output) return cam.setViewOffset(w, h, 0, y, w, h);
    if (!cam.view?.enabled && cam.aspect === w / h) return;
    cam.aspect = w / h;
    cam.clearViewOffset();
  }

  /**
   * 描き始める距離（near）を、注視点までの距離の 1% に合わせる（0.05〜4m）。
   * 引いて見ているときも 0.05 のままだと奥行きの分解能が粗く（80m 先で約 8mm、300m 先で約 10cm）、
   * 数cm差で重なる床・地面・プールの底がちらつく
   */
  fitNear(dist) {
    const near = Math.min(4, Math.max(0.05, dist * 0.01));
    const cam = this.camera;
    if (Math.abs(near - cam.near) < cam.near * 0.1 && near !== 0.05) return; // 少しの変化では作り直さない
    if (near === cam.near) return;
    cam.near = near;
    cam.updateProjectionMatrix();
  }

  /** 画面の大きさと関係なく w×h ピクセルで描く（src/shot/ の書き出し）。null で画面の大きさに戻す */
  setOutput(w, h) {
    this.output = w ? { w, h } : null;
    this.refreshShadows();
    if (!w) {
      this.renderer.setPixelRatio(pixelRatio());
      return this.resize();
    }
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** 画質の設定（core/quality.js）を変えたあと、画面の細かさを反映する */
  applyQuality() {
    if (this.output) return; // 書き出しが終わったときに反映される
    this.renderer.setPixelRatio(pixelRatio());
    this.resize();
    this.refreshShadows();
  }

  /** 次のコマで影を計算し直す（物を置いた・照明を変えたときなど） */
  refreshShadows() {
    this._shadowAt = -Infinity;
  }

  /** カメラに映る範囲。strip（render() と同じ）を渡すと、その帯に絞る。返す入れ物は使い回す */
  viewFrustum(strip = null) {
    const cam = this.camera;
    cam.updateMatrixWorld();
    const restore = this._toStrip(strip);
    _frustum.setFromProjectionMatrix(_proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    restore?.();
    return _frustum;
  }

  /** カメラの映る範囲を帯に絞る。戻す関数を返す（絞らなかったら null）。帯の位置（px）は this._strip に置く */
  _toStrip(strip) {
    const cam = this.camera;
    const { x: w, y: h } = this.renderer.getSize(_size);
    if (!strip || (strip.top <= 0 && strip.bottom >= h)) return null;
    const top = Math.max(0, strip.top);
    const sh = Math.min(h, strip.bottom) - top;
    // いまの映る範囲（編集パネルを避けてずらしていることがある：main.js の updateViewShift）を覚えて、帯に絞る
    const v = cam.view?.enabled ? { ...cam.view } : null;
    const ky = (v?.height ?? h) / h;
    cam.setViewOffset(v?.fullWidth ?? w, v?.fullHeight ?? h, v?.offsetX ?? 0, (v?.offsetY ?? 0) + top * ky, v?.width ?? w, sh * ky);
    this._strip = { w, h, top, sh };
    return () => (v ? cam.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height) : cam.clearViewOffset());
  }

  /**
   * 1コマ描く。strip：{ top, bottom }（画面の上からの px）を渡すと、その帯だけ描く（core/viewCover.js）。
   * 帯の外は UI に隠れているので描かない。カメラの映る範囲も帯に絞るので、帯の外の物は描画命令ごと省かれる。
   * 絵の位置と大きさは全体を描いたときと同じ。カメラは描き終えたら元に戻す（当たり判定などは全体のまま）
   */
  render(strip = null) {
    if (this.renderer.getContext().isContextLost()) return; // 切られている間は描かない（復帰は core/contextGuard.js）
    const now = performance.now() / 1000;
    if (this.shadowsLive || now - this._shadowAt >= (this.farView ? QUALITY.farShadowInterval : QUALITY.shadowInterval)) {
      this.renderer.shadowMap.needsUpdate = true;
      this._shadowAt = now;
    }
    const r = this.renderer;
    const restore = this._toStrip(strip);
    if (!restore) {
      r.render(this.scene, this.camera);
      return;
    }
    const { w, h, top, sh } = this._strip;
    r.setViewport(0, h - top - sh, w, sh);
    r.setScissor(0, h - top - sh, w, sh);
    r.setScissorTest(true);
    r.render(this.scene, this.camera);
    r.setScissorTest(false);
    r.setViewport(0, 0, w, h);
    restore();
  }
}
