// obs98.cjs — T2198 문 로그(값 무변 · 존만): 곁일 베는 문 앞뒤 그 칸 + 이웃 여덟 칸 개체 · 날마다 고리 개체 키 차(사라짐 = 벰 + 갈래들)
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'); const OUT = process.env.DOOR_OUT || '/tmp/t2198/door.jsonl';
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const key = (t) => t.seedKey || ('id:' + t.id);
const snap = (f, cx, cy) => { const o = {}; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { let a = []; try { a = f(cx + dx, cy + dy) || []; } catch (e) {} o[dx + ',' + dy] = a.map((t) => ({ k: key(t), id: t.id, ty: t.type, r: t.r, seed: !!t.isSeed })); } return o; };
let VV = null, wrapped = false, prev = null, lastD = -1; const cutToday = new Map(); let cutsDay = [];
setInterval(() => { try {
  if (!VV) VV = find(/[\\/]server[\\/]villages\.js$/); if (!VV || !VV.__t1551) return; const st = VV.__t1551.st(); if (!st || !st.ready || !st.world || !st.deps) return;
  const deps = st.deps;
  if (!wrapped && deps.t325CutTreeAt && deps.t325TreesAtCell) { wrapped = true; const orig = deps.t325CutTreeAt, F = deps.t325TreesAtCell;
    deps.t325CutTreeAt = function (cx, cy) { const b = snap(F, cx, cy); const loot = orig.apply(this, arguments); const a = snap(F, cx, cy);
      const st2 = (new Error().stack || '').split('\n').slice(2, 5).map((s) => (s.match(/at (\S+)/) || [])[1] || '?').join('<');
      const gone = [], came = []; for (const c in b) { const A = new Set(a[c].map((x) => x.k)), B = new Set(b[c].map((x) => x.k)); for (const x of b[c]) if (!A.has(x.k)) gone.push(c + ' ' + x.k + ' ' + x.ty + ' r' + x.r + (x.seed ? ' S' : ' A')); for (const x of a[c]) if (!B.has(x.k)) came.push(c + ' ' + x.k + ' ' + x.ty); }
      const first = b['0,0'][0] || null; if (first) cutToday.set(first.k, { cx, cy });
      const row = { cut: 1, d: lastD, cx, cy, by: st2, loot: !!loot, first, nb: b['0,0'].length, na: a['0,0'].length, gone, came };
      cutsDay.push(row); fs.appendFileSync(OUT, JSON.stringify(row) + '\n'); return loot; };
    fs.appendFileSync(OUT, JSON.stringify({ hook: 'wrapped' }) + '\n'); }
  if (!VV.__t2183x || !deps.t325TreesAtCell) return;
  const d = st.world.day | 0; if (d === lastD) return; lastD = d;
  // 날 머리: 고리 개체 키 표(마을별)
  const cur = new Map(); const byEcon = new Map(); for (const x of (st.villages || [])) if (x.econ) byEcon.set(x.econ, x);
  for (const e of st.world.villages) { const x = byEcon.get(e); if (!x) continue; const xy = VV.__t2183x.ring(x); const m = new Map();
    for (let i = 0; i < xy.length; i += 2) { if (xy[i] < 0 || xy[i + 1] < 0) continue; let a = []; try { a = deps.t325TreesAtCell(xy[i], xy[i + 1]) || []; } catch (er) {}
      for (const t of a) m.set(key(t), { ty: t.type, r: t.r, cx: xy[i], cy: xy[i + 1], seed: !!t.isSeed }); }
    cur.set(e.name || e.id, m); }
  if (prev) { const out = { day: d, v: {}, W: { gone: 0, cut: 0, toSap: 0, other: 0, came: 0, gT: 0, gS: 0 }, samp: [] };
    // 세계 판: 같은 키가 여러 마을 고리에 들면 한 번만(겹침 확인)
    const seenG = new Set(), seenC = new Set();
    for (const [n, m0] of prev) { const m1 = cur.get(n) || new Map(); const r = { gone: 0, cut: 0, toSap: 0, other: 0, came: 0, gT: 0, gS: 0 };
      for (const [k, t] of m0) { if (m1.has(k)) { const u = m1.get(k); if (t.ty === 'tree' && u.ty !== 'tree') r.toSap++; continue; }
        r.gone++; if (t.ty === 'tree') r.gT++; else r.gS++; if (cutToday.has(k)) r.cut++; else { r.other++; if (out.samp.length < 40) { let now = []; try { now = deps.t325TreesAtCell(t.cx, t.cy) || []; } catch (er) {} out.samp.push({ v: n, k, ty: t.ty, r: t.r, cx: t.cx, cy: t.cy, seed: t.seed, now: now.map((z) => key(z) + ' ' + z.type) }); } }
        if (!seenG.has(k)) { seenG.add(k); out.W.gone++; if (t.ty === 'tree') out.W.gT++; else out.W.gS++; if (cutToday.has(k)) out.W.cut++; else out.W.other++; } }
      for (const [k] of m1) if (!m0.has(k)) { r.came++; if (!seenC.has(k)) { seenC.add(k); out.W.came++; } }
      out.v[n] = r; }
    try { const Z = find(/[\\/]server[\\/]zone\.js$/); const T = Z && Z.__testBind ? Z.__testBind()._t566Stat : null; if (T) out.t566 = { paved: T.paved, pavedCut: T.pavedCut, gone: T.gone, q: T.q }; } catch (er) { out.t566err = String(er && er.message).slice(0, 80); }
    out.cutsLogged = cutsDay.length; out.cutsMulti = cutsDay.filter((c) => c.gone.length > 1).length; out.cutsGone = cutsDay.reduce((s, c) => s + c.gone.length, 0);
    fs.appendFileSync(OUT, JSON.stringify(out) + '\n'); }
  prev = cur; cutToday.clear(); cutsDay = [];
} catch (er) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(er && er.stack).slice(0, 300) }) + '\n'); } catch (e) {} } }, 250);
