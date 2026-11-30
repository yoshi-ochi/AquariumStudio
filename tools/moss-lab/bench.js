/**
 * 層の数ごとの描画時間を測る。画面の更新（60Hz）に縛られないよう、同じ場面を続けて frames 回描き、
 * 最後に 1 画素を読み戻して GPU の処理が終わるのを待つ（readPixels は描画の完了を待つ）。
 * 戻り値 [{ layers, ms（1 回あたり）, fps, triangles, calls }]
 */
export async function runBench(renderer, scene, camera, setLayers, { frames = 40, steps = [0, 4, 8, 16, 32] } = {}) {
  const gl = renderer.getContext();
  const px = new Uint8Array(4);
  const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const out = [];
  for (const n of steps) {
    setLayers(n);
    for (let i = 0; i < 5; i++) renderer.render(scene, camera); // 材質の準備ぶんを先に済ませる
    sync();
    const t0 = performance.now();
    for (let i = 0; i < frames; i++) renderer.render(scene, camera);
    sync();
    const ms = (performance.now() - t0) / frames;
    out.push({ layers: n, ms, fps: 1000 / ms, triangles: renderer.info.render.triangles, calls: renderer.info.render.calls });
    await new Promise((r) => setTimeout(r, 20));
  }
  return out;
}

/** GPU の名前（分かる環境だけ） */
export function gpuName(renderer) {
  const gl = renderer.getContext();
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
}
