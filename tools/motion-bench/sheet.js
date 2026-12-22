// 動きの途中の姿勢を並べて見る（ホッキョクグマ）。開発サーバー（dev-offline）のプレビューで実行する。画面に絵の一覧を重ねて出す。
//   const { sheet } = await import('/tools/motion-bench/sheet.js');
//   await sheet(NARROW, [['rest', (m) => m.lie > 0.95], ['mount', (m) => m.p > 0.5]])   // [状態, 条件] ごとに1枚
import * as THREE from 'three';

export async function sheet(item, shots, { max = 1500, fps = 60, dist = 2.1, up = 0.75, side = 1, w = 400, h = 290 } = {}) {
  const { updateLife } = await import('/src/expedition/tankLife.js');
  const { registerCustomIds } = await import('/src/tanks/customTanks.js');
  registerCustomIds([item.defId]);
  const A = window.__app;
  const { renderer, scene } = A.sceneMgr;
  A.setManual?.(true);
  const tank = A.manager.add(item.defId, { x: 0, z: 0, ...item, floor: 0, embed: null });
  tank.userData.lodPpm = Infinity;
  const fishes = tank.children.find((c) => c.name === 'life').children;
  const cam = new THREE.PerspectiveCamera(36, w / h, 0.05, 200);
  const signs = [];
  scene.traverse((o) => o.isSprite && o.visible && (signs.push(o), (o.visible = false))); // 未解放の看板を隠す
  document.getElementById('bench-sheet')?.remove();
  const box = Object.assign(document.createElement('div'), { id: 'bench-sheet' });
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#223;display:flex;flex-wrap:wrap;gap:4px;align-content:flex-start;color:#fff;font:12px sans-serif;overflow:auto';
  document.body.append(box);
  const left = [...shots];
  let T = 1000;
  const found = [];
  const pos = new THREE.Vector3();
  for (let k = 0; k < max * fps && left.length; k++) {
    updateLife(tank, (T += 1 / fps));
    for (const f of fishes) {
      const m = f.userData.motion;
      const i = left.findIndex(([st, ok]) => m.st === st && (!ok || ok(m)));
      if (i < 0) continue;
      const [st, , name] = left.splice(i, 1)[0];
      f.updateWorldMatrix(true, true);
      pos.setFromMatrixPosition(f.matrixWorld).add(new THREE.Vector3(0, m.L * 0.25, 0));
      const a = m.ryaw + (Math.PI / 2) * side; // 真横より少し前から
      cam.position.set(pos.x + Math.cos(a - 0.45 * side) * dist * m.L, pos.y + up * m.L, pos.z - Math.sin(a - 0.45 * side) * dist * m.L);
      cam.lookAt(pos);
      const size = renderer.getSize(new THREE.Vector2());
      const ratio = renderer.getPixelRatio();
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      renderer.render(scene, cam);
      const img = new Image(w, h);
      img.src = renderer.domElement.toDataURL('image/jpeg', 0.9);
      renderer.setPixelRatio(ratio);
      renderer.setSize(size.x, size.y, false);
      const cell = document.createElement('div');
      cell.append(img, Object.assign(document.createElement('div'), { textContent: `${name ?? st} p=${(m.p ?? 0).toFixed(2)} t=${(T - 1000).toFixed(0)}s` }));
      box.append(cell);
      found.push(name ?? st);
    }
  }
  for (const o of signs) o.visible = true;
  A.manager.remove(tank);
  A.setManual?.(false);
  return { found, missing: left.map((s) => s[2] ?? s[0]) };
}
