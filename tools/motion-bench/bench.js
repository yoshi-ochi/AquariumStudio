// 生き物の動きの測定（横滑り・めり込み・足の滑り・向きの震え）。開発サーバー（dev-offline）のプレビューで実行する。描画はしない。
//   const { motionBench } = await import('/tools/motion-bench/bench.js');
//   motionBench({ defId: 'cx_box_500_250_300', waterLevel: 0.65, creatures: { hokkyokuguma: 2 }, contents: [...] }, { sec: 300 })
// 値は種ごと。長さは体長の倍数（L）、角度は度。
//   slip   進む向きと体の向きのずれ（泳いでいるコマの平均・95%点）   side  横へ動く速さ（L/秒）の平均・95%点
//   in     仲間・ほかの種の体へ食い込んだコマの割合（%）と、いちばん深い食い込み（2匹の太さの和に対する割合）
//   foot   床に着いている四つ足の足の裏が滑る速さ（L/秒）の平均・99%点
//   rock   体の中心が岩・陸などの硬い物の中にあったコマの割合（%）   out  体の端がガラスを越えたコマの割合（%。体長の3%までは数えない）   nan  位置が数でなくなったコマの数
//   rev    回る向きの反転（1匹1分あたり）   jump  1コマの移動の最大（L）   wmax 回る速さの最大（度/秒）
const DEG = 180 / Math.PI;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const pct = (a, p) => (a.length ? a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : 0);
const mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
const r3 = (v) => +v.toFixed(3);

/** 体を線分（軸）と太さで表す。立っている生き物（ペンギン）は縦の棒なので、水平では円になる */
function capsule(m) {
  const f = m.fit ?? {};
  const wide = Math.min(f.wide ?? m.L * 0.14, m.L * 0.24) * 0.85;
  const up = m.stand === undefined ? 0 : m.stand;
  const cp = Math.cos(m.rpitch) * (1 - up);
  const fore = m.stand === undefined ? f.fore ?? m.L * 0.45 : m.L * 0.45;
  const aft = m.stand === undefined ? f.aft ?? m.L * 0.45 : m.L * 0.45;
  const half = Math.max(0, ((fore + aft) / 2) * 0.95 * cp - wide);
  const mid = ((fore - aft) / 2) * cp;
  const ux = Math.cos(m.ryaw);
  const uz = -Math.sin(m.ryaw);
  const x = m.rx + ux * mid;
  const z = m.rz + uz * mid;
  return { ax: x - ux * half, az: z - uz * half, bx: x + ux * half, bz: z + uz * half, r: wide };
}
/** 線分どうしの距離（水平） */
function segDist(p, q) {
  let best = Infinity;
  const pt = (x, z, s) => {
    const dx = s.bx - s.ax;
    const dz = s.bz - s.az;
    const t = Math.min(1, Math.max(0, ((x - s.ax) * dx + (z - s.az) * dz) / Math.max(1e-9, dx * dx + dz * dz)));
    return Math.hypot(x - s.ax - dx * t, z - s.az - dz * t);
  };
  best = Math.min(pt(p.ax, p.az, q), pt(p.bx, p.bz, q), pt(q.ax, q.az, p), pt(q.bx, q.bz, p));
  const o = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  if (o(p.ax, p.az, p.bx, p.bz, q.ax, q.az) * o(p.ax, p.az, p.bx, p.bz, q.bx, q.bz) < 0 && o(q.ax, q.az, q.bx, q.bz, p.ax, p.az) * o(q.ax, q.az, q.bx, q.bz, p.bx, p.bz) < 0) return 0;
  return best;
}
/** 上下の半分の厚みと、その真ん中の高さ（モデルの外接箱から。ひれのぶんを除いて8割） */
const tall = (m) => (m.stand > 0.5 ? m.L * 0.45 : m.stand !== undefined ? m.L * 0.13 : m._t);
const midY = (m) => (m.stand > 0.5 ? m.ry + m.L * 0.45 : m.stand !== undefined ? m.ry : m.ry + m._m);

/** 体の端がガラスの外か。箱形はガラスの位置（fit.gx, gz）と頭・尾・太さから、ほかの形は体の中心で見る */
function outside(m, ctx, insideXZ) {
  const f = m.fit;
  if (f?.gx === undefined || ctx.box.whole || ctx.box.poly || ctx.box.round) return !insideXZ(ctx.box.whole ?? ctx.box, m.rx, m.rz, 0);
  const half = ((f.fore + f.aft) / 2) * (1 - (m.stand ?? 0));
  const ux = Math.abs(Math.cos(m.ryaw));
  const uz = Math.abs(Math.sin(m.ryaw));
  const w = Math.min(f.wide, m.L * 0.5);
  return Math.max(Math.abs(m.rx - (f.cx ?? ctx.box.cx)) + half * ux + w * uz - f.gx, Math.abs(m.rz) + half * uz + w * ux - f.gz) > m.L * 0.03;
}

export async function motionBench(item, { sec = 180, fps = 60, only = null, keep = false, pair = true, log = null, prep = null } = {}) {
  const { updateLife } = await import('/src/expedition/tankLife.js');
  const { registerCustomIds } = await import('/src/tanks/customTanks.js');
  registerCustomIds([item.defId]);
  const M = window.__app.manager;
  const t = M.add(item.defId, { x: 0, z: 0, ...item, floor: 0, embed: null });
  const life = t.children.find((c) => c.name === 'life');
  const out = {};
  const ms = life.children.map((f) => f.userData.motion);
  prep?.(ms); // 測る前に状態を変える（例：m.will を外して、気分の無い周回と比べる）
  const ctxOf = new Map(life.children.map((f) => [f.userData.motion, f.userData.ctx ?? life.userData.ctx]));
  const { insideXZ, solidPush } = await import('/src/expedition/lifeKit.js');
  const { bodyBox } = await import('/src/expedition/creatureBuilder.js');
  for (const m of ms) {
    const bb = bodyBox(m.c);
    m._t = ((bb.max.y - bb.min.y) / 2) * m.L * 0.8;
    m._m = ((bb.max.y + bb.min.y) / 2) * m.L;
  }
  const S = new Map(ms.map((m) => [m, { slip: [], side: [], in: 0, deep: 0, n: 0, rock: 0, out: 0, nan: 0, rev: 0, ws: 0, jump: 0, wmax: 0 }]));
  let T = 1000;
  let cost = 0;
  t.userData.lodPpm = Infinity; // 遠くて省かれる小さな個体も動かす（tankLod.js）
  updateLife(t, T);
  for (let k = 0; k < sec * fps; k++) {
    for (const m of ms) (m._x = m.rx), (m._z = m.rz), (m._w = m.ryaw);
    const t0 = performance.now();
    updateLife(t, (T += 1 / fps));
    cost += performance.now() - t0;
    if (k < fps * 5) continue;
    for (const m of ms) {
      if (only && !only.includes(m.c.id)) continue;
      const s = S.get(m);
      const dx = m.rx - m._x;
      const dz = m.rz - m._z;
      const d = Math.hypot(dx, dz) * fps;
      s.n++;
      if (!Number.isFinite(m.rx + m.ry + m.rz + m.ryaw + m.rpitch)) s.nan++;
      const ctx = ctxOf.get(m);
      if (k % 6 === 0) {
        if (outside(m, ctx, insideXZ)) s.out += 6;
        if (ctx.anchors?.solids?.length && solidPush(ctx.anchors.solids, m.rx, m.ry, m.rz, 0)) {
          s.rock += 6;
          if (log) log[`rock ${m.c.id}:${m.st ?? m.mode}`] = (log[`rock ${m.c.id}:${m.st ?? m.mode}`] ?? 0) + 1;
        }
      }
      s.jump = Math.max(s.jump, d / fps / m.L);
      const w = wrap(m.ryaw - m._w) * fps;
      s.wmax = Math.max(s.wmax, Math.abs(w));
      if (Math.abs(w) > 0.08) {
        if (s.ws && Math.sign(w) !== s.ws) s.rev++;
        s.ws = Math.sign(w);
      }
      if (m.legs) {
        // 床に着いている足が、床の上を動いた速さ（L/秒）
        for (const [i, f] of m.legs.entries()) {
          if (f.on && !f.up && f._on) (s.foot ??= []).push((Math.hypot(f.x - f._x, f.z - f._z) * fps) / m.L);
          Object.assign(f, { _x: f.x, _z: f.z, _on: f.on && !f.up });
        }
      }
      if (!(m.air && m.mode !== 'wade') && k % 3 === 0) {
        const a = Math.abs(wrap(Math.atan2(-dz, dx) - m.ryaw));
        s.side.push((d * Math.abs(Math.sin(a))) / m.L);
        if (d > m.L * 0.03) {
          s.slip.push(a * DEG);
          if (log && a > 0.6) {
            const key = `slip ${m.c.id}:${m.st ?? m.mode}/${m.ev?.type ?? (m.hunt ? m.hunt.ph : '')}`;
            log[key] = (log[key] ?? 0) + 1;
          }
        }
      }
    }
    if (pair && k % 6 === 0) {
      for (let i = 0; i < ms.length; i++) {
        const a = ms[i];
        if (only && !only.includes(a.c.id)) continue;
        const ca = capsule(a);
        let hit = 0;
        let hitB = null;
        for (const b of ms) {
          if (b === a || Math.hypot(a.rx - b.rx, a.rz - b.rz) > (a.L + b.L) * 0.6 || b.L < a.L * 0.35) continue;
          const e = Math.abs(midY(a) - midY(b)) / (tall(a) + tall(b));
          if (e >= 1) continue;
          const cb = capsule(b);
          const h = 1 - Math.hypot(segDist(ca, cb) / (ca.r + cb.r), e);
          if (h > hit) (hit = h), (hitB = b);
        }
        const s = S.get(a);
        if (hit > 0.3 && log) {
          const key = `${a.c.id}:${a.st ?? a.mode}/${a.ev?.type ?? (a.hunt ? 'hunt' : '')} × ${hitB.c.id}:${hitB.st ?? hitB.mode}/${hitB.ev?.type ?? (hitB.hunt ? 'hunt' : '')}`;
          log[key] = (log[key] ?? 0) + 1;
        }
        if (hit > 0.08) s.in += 6;
        s.deep = Math.max(s.deep, hit);
      }
    }
  }
  for (const id of new Set(ms.map((m) => m.c.id))) {
    if (only && !only.includes(id)) continue;
    const g = ms.filter((m) => m.c.id === id).map((m) => S.get(m));
    const all = (k) => g.flatMap((s) => s[k]);
    const n = g.reduce((s, v) => s + v.n, 0);
    out[id] = {
      L: r3(ms.find((m) => m.c.id === id).L),
      slip: [r3(mean(all('slip'))), r3(pct(all('slip'), 0.95))],
      side: [r3(mean(all('side'))), r3(pct(all('side'), 0.95))],
      in: [r3((g.reduce((s, v) => s + v.in, 0) / n) * 100), r3(Math.max(...g.map((s) => s.deep)))],
      rock: r3((g.reduce((s, v) => s + v.rock, 0) / n) * 100),
      out: r3((g.reduce((s, v) => s + v.out, 0) / n) * 100),
      nan: g.reduce((s, v) => s + v.nan, 0),
      rev: r3(g.reduce((s, v) => s + v.rev, 0) / (n / fps / 60)),
      jump: r3(Math.max(...g.map((s) => s.jump))),
      ...(g.some((s) => s.foot) && { foot: [r3(mean(all('foot').filter((v) => v !== undefined))), r3(pct(all('foot').filter((v) => v !== undefined), 0.99))] }),
      wmax: Math.round(Math.max(...g.map((s) => s.wmax)) * DEG),
    };
  }
  out.ms = r3(cost / (sec * fps));
  if (!keep) M.remove(t);
  else out.tank = t;
  return out;
}
