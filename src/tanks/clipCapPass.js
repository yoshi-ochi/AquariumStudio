import * as THREE from 'three';
import { inPolyMargin } from './polyInside.js';
import { isCoarse } from './rockLod.js';

/**
 * 切り口のふたの描画（tankClip.js から使う）。
 * 岩が手前と奥のガラスをどちらも突き抜けていると、裏面まで水槽の外にあって切り口が穴になる。
 * そこで、水槽の壁をまたいでいるメッシュだけ、本体を描いた直後に3回の補助の描画を足す：
 *   1. 数える（裏面）：視線が水槽へ入る点より奥にある裏面の枚数を、画素ごとにステンシルへ足す
 *   2. 数える（表面）：同じく奥にある表面の枚数を引く
 *      → 残りが 0 でない画素は、入る点が岩の中にある（＝切り口が見える）。閉じた形なら、でこぼこで面が何枚重なっていても正しい
 *   3. ふた：残りが 0 でない画素だけ、水槽へ入る点の深さに切り口の色で描き、数を 0 に戻す
 * 以前は「奥に表面があれば印・印の無い画素の裏面にふた・印は裏面で消す」の2回だったが、でこぼこした岩は
 * 同じ画素に裏面が2枚以上重なり、1枚目で印が消えて2枚目がふたを描いてしまった（岩の縁に茶色い帯が出た）。
 * 壁をまたいでいない物・ステンシルの無い描画先では何もしない（本体の描画だけで切り口を塗る）。
 */

const HAS_STENCIL = new WeakMap(); // renderer → ステンシルがあるか
const PASSES = new WeakMap(); // 本体の材質 → { back, front, fill }
const _c = new THREE.Vector3();

/** 本体の材質の複製を、数える用（裏面・表面）・ふた用の設定にする（シェーダーの組み込みは tankClip.js 側で済ませて渡す） */
export function capPassMaterials(back, front, fill) {
  for (const [m, side, op] of [[back, THREE.BackSide, THREE.IncrementWrapStencilOp], [front, THREE.FrontSide, THREE.DecrementWrapStencilOp]]) {
    m.side = side;
    m.colorWrite = false;
    m.depthWrite = false;
    m.depthTest = false; // 手前に何があっても数える
    m.stencilWrite = true;
    m.stencilFunc = THREE.AlwaysStencilFunc;
    m.stencilZPass = op;
  }
  fill.side = THREE.BackSide;
  fill.stencilWrite = true;
  fill.stencilRef = 0;
  fill.stencilFunc = THREE.NotEqualStencilFunc;
  // 数は使ったら 0 に戻す（次のメッシュへ持ち越さない）。裏面が重なる画素は1枚目だけがふたを描く（どの裏面でも同じ位置・色）
  fill.stencilZPass = THREE.ZeroStencilOp;
  fill.stencilZFail = THREE.ZeroStencilOp;
  return { back, front, fill };
}

/** 自由形の輪郭（uniform から作り、水槽ごとに覚える） */
const POLYS = new WeakMap();
const polyOf = (u) => POLYS.get(u) ?? POLYS.set(u, u.uClipPoly.value.slice(0, u.uClipN.value).map((v) => [v.x, v.y])).get(u);

/** メッシュの外接球が水槽の壁（円形は半径、箱型は XZ の範囲、自由形は輪郭）にかかっているか */
function straddles(mesh, geometry, uniforms) {
  const s = geometry.boundingSphere ?? (geometry.computeBoundingSphere(), geometry.boundingSphere);
  const inv = uniforms.uClipInv.value;
  _c.copy(s.center).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv);
  const r = s.radius * mesh.matrixWorld.getMaxScaleOnAxis() * inv.getMaxScaleOnAxis();
  const half = uniforms.uClipHalf.value;
  if (uniforms.uClipShape.value === 1) return Math.hypot(_c.x, _c.z) + r > half.z;
  if (uniforms.uClipShape.value === 3) return Math.hypot(_c.x, _c.y - uniforms.uDiscY.value) + r > half.z || Math.abs(_c.z) + r > half.y;
  if (uniforms.uClipShape.value === 2) return !inPolyMargin(polyOf(uniforms), _c.x, _c.z, r);
  return Math.abs(_c.x) + r > half.x || Math.abs(_c.z) + r > half.y;
}

/** mesh（材質 main）に、切り口のふたの描画を付ける。make()：{ back, front, fill } を作る（要るときに1度だけ） */
export function attachCapPass(mesh, main, uniforms, make) {
  const old = PASSES.get(main); // 付け直し（別の水槽の uniform へ）：前の補助の材質は捨てて作り直す
  if (old) {
    for (const m of Object.values(old)) m.dispose();
    PASSES.delete(main);
  }
  mesh.onAfterRender = (renderer, scene, camera, geometry, material) => {
    // 遠くて粗い形に替えた岩（rockLod.js）は省く
    if (material !== main || renderer.getRenderTarget() || isCoarse(mesh) || !straddles(mesh, geometry, uniforms)) return;
    let ok = HAS_STENCIL.get(renderer);
    if (ok === undefined) HAS_STENCIL.set(renderer, (ok = !!renderer.getContextAttributes().stencil));
    if (!ok) return;
    let p = PASSES.get(main);
    if (!p) {
      p = make();
      PASSES.set(main, p);
      const drop = () => {
        main.removeEventListener('dispose', drop);
        for (const m of Object.values(p)) m.dispose();
        if (PASSES.get(main) === p) PASSES.delete(main);
      };
      main.addEventListener('dispose', drop);
    }
    renderer.renderBufferDirect(camera, scene, geometry, p.back, mesh, null);
    renderer.renderBufferDirect(camera, scene, geometry, p.front, mesh, null);
    renderer.renderBufferDirect(camera, scene, geometry, p.fill, mesh, null);
  };
}
