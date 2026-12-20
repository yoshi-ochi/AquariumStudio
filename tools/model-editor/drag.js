import { Stroke } from './brush.js';
import { mover } from './follow.js';

const BRUSH = new Set(['inflate', 'carve', 'grab', 'smooth', 'detail']);

/** 画面のドラッグを、道具ごとの操作に振り分ける。何もない所のドラッグは、向きを変える操作（OrbitControls）に任せる */
export function drags({ $, model, view, ui, say, touch, choose, trace, clearMarks, closeLasso }) {
  const box = $('me-canvas');
  const size = () => Number($('me-size').value);
  const local = (x, y) => {
    const r = view.el.getBoundingClientRect();
    return [x - r.left, y - r.top];
  };

  /** ブラシでさわる所。{ part, p } か null */
  const brushAt = (x, y) => {
    const t = $('me-target').value;
    if (t === 'picked') return view.picked ? view.pick(x, y, (p) => p.g === view.picked) : null;
    const body = () => view.pick(x, y, (p) => p.role === 'body'); // 目や粒の上でも、その下の体をさわる
    if (t === 'body') return body();
    const h = view.pick(x, y, (p) => ['body', 'fin', 'sucker'].includes(p.role));
    return h && h.part.role !== 'body' ? h : body();
  };

  /** ブラシの大きさの輪（左右対称なら反対側にも） */
  const ring = (h, x = 0, y = 0) => {
    const r = h ? size() / view.unit : 0;
    const set = (el, [cx, cy], on) => {
      el.setAttribute('cx', cx);
      el.setAttribute('cy', cy);
      el.setAttribute('r', on ? r : 0);
    };
    const at = local(x, y);
    const both = h && model.sym && model.mode === 'swim';
    const q = both ? view.screen([h.p[0], h.p[1], -h.p[2]]) : [0, 0];
    set($('me-ring'), at, h);
    set($('me-ring2'), q, both && Math.hypot(q[0] - at[0], q[1] - at[1]) > 3);
  };

  /** 当てるブラシは、押しているあいだ毎フレーム効かせる */
  const dabs = (now) => {
    const a = ui.act;
    if (a?.kind !== 'brush') return;
    const dt = Math.min(0.05, Math.max(0.008, (now - a.last) / 1000));
    a.last = now;
    const h = view.pick(a.x, a.y, (p) => a.stroke.parts.includes(p));
    if (h) {
      a.hit = h;
      if (a.stroke.dab(h.p, dt) === 'limit') say('面の数が上限です。これ以上は細かくできません');
      view.update();
    }
    requestAnimationFrame(dabs);
  };

  const begin = {
    brush(e, x, y) {
      const h = brushAt(x, y);
      if (!h) {
        if ($('me-target').value === 'picked' && !view.picked) say('右の一覧で、部品を選んでください');
        return null;
      }
      const swap = { inflate: 'carve', carve: 'inflate' };
      const tool = e.shiftKey ? 'smooth' : (e.altKey && swap[ui.tool]) || ui.tool;
      model.mark();
      const parts = h.part.role === 'body' ? [h.part] : model.of(h.part.g);
      if (parts[0].role !== 'body' && $('me-target').value === 'auto') say(`「${model.groups[h.part.g].name}」を直しています。下の体を直すときは「さわる所」を「体だけ」にしてください`);
      const stroke = new Stroke(model, h, { tool, size: size(), power: Number($('me-power').value), parts });
      return { kind: 'brush', tool, stroke, x, y, last: performance.now() };
    },
    lasso(e, x, y) {
      clearMarks();
      ui.poly = [local(x, y)];
      return { kind: 'lasso' };
    },
    part(e, x, y) {
      const h = view.pick(x, y, (p) => p.role !== 'body');
      const front = view.pick(x, y);
      const own = h && (front.part === h.part || Math.hypot(...h.p.map((v, i) => v - front.p[i])) < 0.03); // 体の向こう側の部品はつかまない
      choose(own ? h.part.g : null);
      return own ? { kind: 'part', g: h.part.g, move: mover(model, h.part.g) } : null;
    },
  };

  box.addEventListener('pointerdown', (e) => {
    if (e.target !== view.el || !model.parts || ui.play) return;
    if (ui.act) return e.stopPropagation(); // 描いている途中の2本目の指
    if (e.button !== 0 || e.ctrlKey) return;
    const act = begin[BRUSH.has(ui.tool) ? 'brush' : ui.tool](e, e.clientX, e.clientY);
    if (!act) return;
    e.stopPropagation();
    e.preventDefault();
    view.el.setPointerCapture(e.pointerId);
    ui.act = { ...act, id: e.pointerId, sx: e.clientX, sy: e.clientY };
    if (act.kind === 'brush' && act.tool !== 'grab') requestAnimationFrame(dabs);
  }, true);

  box.addEventListener('pointermove', (e) => {
    const { clientX: x, clientY: y } = e;
    const a = ui.act;
    if (!a) {
      if (BRUSH.has(ui.tool) && e.target === view.el && !e.buttons && !ui.play && model.parts) ring(brushAt(x, y), x, y);
      return;
    }
    if (a.id !== e.pointerId) return;
    if (a.kind === 'brush') {
      Object.assign(a, { x, y });
      if (a.tool === 'grab') {
        a.stroke.pull(view.shift(x - a.sx, y - a.sy));
        view.update();
      }
      ring(a.hit ?? a.stroke.hit, x, y);
    } else if (a.kind === 'lasso') {
      const p = local(x, y);
      const last = ui.poly.at(-1);
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 3) ui.poly.push(p);
      trace(ui.poly, false);
    } else if (a.moved || Math.hypot(x - a.sx, y - a.sy) > 3) {
      if (!a.moved) model.mark();
      a.moved = true;
      model.commit(a.move({ d: view.shift(x - a.sx, y - a.sy) }));
      model.mirror(a.g);
      view.update();
    }
  });

  const end = (e) => {
    const a = ui.act;
    if (!a || a.id !== e.pointerId) return;
    ui.act = null;
    if (a.kind === 'lasso') return closeLasso();
    if (a.kind === 'part') return a.moved && touch();
    if (!a.stroke.changed) return model.unmark();
    a.stroke.end();
    touch();
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  box.addEventListener('pointerleave', () => !ui.act && ring(null));
  box.addEventListener('contextmenu', (e) => e.preventDefault());
  return { ring };
}
