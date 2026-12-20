import * as THREE from 'three';

// 輪郭を測った写真は、モデルと重なる位置を初めから入れておく（画面の右・上を正とした中心の位置と、幅。全長1）
const FIT = { 'サクラダンゴウオ/side_full.png': { view: 'left', w: 1.149, x: -0.044, y: -0.023 } };

/** 参考写真をモデルに重ねる。位置は写真ごとに、このブラウザに覚えておく */
export function photos(view, name, $) {
  const box = $('me-photos');
  const sliders = document.querySelectorAll('[data-photo]');
  const key = (f) => `model-editor:photo:${name}/${f}`;
  const url = (f) => `/ref?name=${encodeURIComponent(name)}&file=${encodeURIComponent(f)}`;
  let now = null;

  const place = () => {
    const { s, ratio } = now;
    const m = view.photo;
    m.material.opacity = s.alpha;
    m.scale.set(s.w, s.w / ratio, 1);
    m.quaternion.fromArray(s.q);
    m.position.set(s.x, s.y, 0).applyQuaternion(m.quaternion);
    view.draw();
  };

  const off = () => {
    now = null;
    view.photo.visible = false;
    $('me-photo-opts').hidden = true;
    view.draw();
  };

  const choose = (file, b) => {
    const same = now?.file === file;
    for (const o of box.children) o.setAttribute('aria-pressed', 'false');
    if (same) return off();
    const fit = FIT[`${name}/${file}`];
    const saved = JSON.parse(localStorage.getItem(key(file)) ?? 'null');
    if (fit) view.look(fit.view);
    const s = { alpha: 0.45, w: fit?.w ?? 1.1, x: fit?.x ?? 0, y: fit?.y ?? 0, ...saved };
    s.q = view.camera.quaternion.toArray(); // 選んだときの向きに合わせて置く
    b.setAttribute('aria-pressed', 'true');
    new THREE.TextureLoader().load(url(file), (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      view.photo.material.map?.dispose();
      view.photo.material.map = t;
      view.photo.material.needsUpdate = true;
      view.photo.visible = true;
      now = { file, s, ratio: t.image.width / t.image.height };
      $('me-photo-opts').hidden = false;
      for (const i of sliders) i.value = s[i.dataset.photo];
      place();
    });
  };

  for (const i of sliders) i.addEventListener('input', () => {
    now.s[i.dataset.photo] = Number(i.value);
    const { alpha, w, x, y } = now.s;
    localStorage.setItem(key(now.file), JSON.stringify({ alpha, w, x, y }));
    place();
  });

  fetch(`/ref?name=${encodeURIComponent(name)}`)
    .then((r) => r.json())
    .then((files) => {
      if (!files.length) box.textContent = '参考写真はありません';
      for (const f of files) {
        const b = document.createElement('button');
        b.title = f;
        b.setAttribute('aria-pressed', 'false');
        const img = new Image();
        img.src = url(f);
        img.alt = f;
        b.append(img);
        b.addEventListener('click', () => choose(f, b));
        box.append(b);
      }
    })
    .catch(() => { box.textContent = '参考写真を読めませんでした'; });
}
