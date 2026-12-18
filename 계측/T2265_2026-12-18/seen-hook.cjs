// T2265 관찰기(값 무변 · 읽기만) — 원정군이 막는 마을 땅 · 막는 마을 사람 몸의 시야에 처음 드는 때 ↔ 닿음(장부 · 알림) · 소집.
//   server/villages.js 를 메모리 안 글자 덧으로 감싼다(틱 머리 · 하루 몸 장부 머리 · T2204 닿음 · 소집 알림 머리에 부름 하나씩) — 전쟁 칸에 한 칸도 안 쓴다.
//   시야 = zone `_t1447Sees` 와 같은 술어(같은 마을 · 산 몸 · 안 쓰러짐 · 취침 · 요양 아님 · 800 px 안) — 새 수 0.
//   NODE_OPTIONS `--require` · 결과 $T2265_OUT/s-<pid>.jsonl
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path'), Module = require('module');
const OUT = process.env.T2265_OUT; if (!OUT) return;
fs.mkdirSync(OUT, { recursive: true });
const F = path.join(OUT, 's-' + process.pid + '.jsonl');
const put = (o) => { try { fs.appendFileSync(F, JSON.stringify(o) + '\n'); } catch (_) { } };
const SZ = 32, AOI = 800;
const abed = (p) => p._lifeAct === '취침' || p._lifeAct === '요양';
const sees = (p, vid, x, y) => !!(p && p.simVillageId === (vid | 0) && p.hp > 0 && !p.isDown && !abed(p) && Math.hypot(p.x - x, p.y - y) <= AOI);
let VX = null;
function vx() { if (VX) return VX; for (const k of Object.keys(require.cache)) if (/server[\\/]villages\.js$/.test(k)) { VX = require.cache[k].exports; break; } return VX; }
function T(now) { try { const v = vx(); const t = v && v.econDayT ? v.econDayT(now) : null; return t == null ? null : Math.round(t * 24 * 100) / 100; } catch (_) { return null; } }   // 게임 시각(시간 · 날 × 24 + 그날 몫)
const W = new Map();   // war id → 본 것
function cellKey(px, py) { return Math.floor(px / SZ) + ',' + Math.floor(py / SZ); }
function ownerMap(st) { const m = new Map(); for (const v of (st.villages || [])) if (v._terrSet) for (const k of v._terrSet) if (!m.has(k)) m.set(k, v); return m; }   // villageOfCell 과 같은 답(마을 차례 · 첫 맞음)
function geo(st, w, body) {
  const om = ownerMap(st), A = w.atk, D = w.def;
  const out = { len: null, entry: null, camp: body && body.campProg != null ? Math.round(body.campProg) : null, cross: [], hallToLand: null, campIn: null };
  if (body && body.pts && body.pts.length > 1) {
    out.len = Math.round(body.len);
    let acc = 0, last = null; const seen = new Set();
    for (let i = 1; i < body.pts.length; i++) {
      const a = body.pts[i - 1], b = body.pts[i], L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / (SZ / 2)));
      for (let j = 0; j <= n; j++) {
        const x = a.x + (b.x - a.x) * j / n, y = a.y + (b.y - a.y) * j / n, v = om.get(cellKey(x, y)) || null;
        if (v === D && out.entry == null) out.entry = Math.round(acc + L * j / n);
        if (v && v !== A && v !== D && !seen.has(v.dbId)) { seen.add(v.dbId); out.cross.push(v.name); }
        last = v;
      }
      acc += L;
    }
    if (out.camp != null) { const c = pointAt(body, out.camp); out.campIn = om.get(cellKey(c.x, c.y)) === D; out.campXY = [Math.round(c.x), Math.round(c.y)]; }
  }
  if (D._terrSet && D._terrSet.size) { const hx = A.ccx + 0.5, hy = A.ccy + 0.5; let m = Infinity; for (const k of D._terrSet) { const i = k.indexOf(','); const d = Math.hypot(+k.slice(0, i) + 0.5 - hx, +k.slice(i + 1) + 0.5 - hy); if (d < m) m = d; } out.hallToLand = Math.round(m); out.landCells = D._terrSet.size; }
  out.hallDist = Math.round(Math.hypot(A.ccx - D.ccx, A.ccy - D.ccy));
  return out;
}
function pointAt(body, prog) { let acc = 0; for (let i = 1; i < body.pts.length; i++) { const a = body.pts[i - 1], b = body.pts[i], L = Math.hypot(b.x - a.x, b.y - a.y); if (acc + L >= prog) { const f = L ? (prog - acc) / L : 0; return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; } acc += L; } const z = body.pts[body.pts.length - 1]; return { x: z.x, y: z.y }; }
function rec(w) { let r = W.get(w.id); if (!r) { r = { id: w.id }; W.set(w.id, r); } return r; }
const H = globalThis.__T2265 = {
  tick(st, now) {
    if (!st.war || !st.war.WARS || !st.deps || !st.deps.players) return;
    let P = null;
    for (const w of st.war.WARS) {
      if (!w || !w.atk || !w.def || w.atk._den || w.def._den || w.atk.dbId == null || w.def.dbId == null) continue;
      const r = rec(w), day = st.world.day | 0;
      if (!r.decl) { r.decl = 1; put({ k: 'war', id: w.id, atk: w.atk.name, def: w.def.name, born: w.born, eta: w.eta, marchDays: w.marchDays, force: w.force, phase: w.phase, day, h: T(now) }); }
      const body = st.warBodies && st.warBodies.get(w.id);
      if (body && !r.geo) { r.geo = 1; put(Object.assign({ k: 'geo', id: w.id, day, h: T(now) }, geo(st, w, body))); }
      if (w.phase !== 'march' && w.phase !== 'battle') continue;
      if (r.landT != null && r.seenT != null && r.cmdIn != null) continue;
      if (!P) P = [...st.deps.players.values()];
      const DT = w.def._terrSet, did = w.def.dbId | 0, aid = w.atk.dbId | 0;
      if (r.cmdIn == null && body && body.cmd && DT && DT.has(Math.floor(body.cmd.cx) + ',' + Math.floor(body.cmd.cy))) { r.cmdIn = day; put({ k: 'cmdIn', id: w.id, day, h: T(now), phase: w.phase, op: w.op || null }); }
      const atk = P.filter((p) => p.simWar && (p.simVillageId | 0) === aid && p.hp > 0);
      if (!atk.length) continue;
      if (!r.bodies) { r.bodies = 1; let x = 0, y = 0; for (const p of atk) { x += p.x; y += p.y; } put({ k: 'bodies', id: w.id, day, h: T(now), n: atk.length, cx: Math.round(x / atk.length), cy: Math.round(y / atk.length) }); }
      if (r.landT == null && DT) for (const p of atk) if (DT.has(Math.floor(p.x / SZ) + ',' + Math.floor(p.y / SZ))) { r.landT = T(now); put({ k: 'land', id: w.id, day, h: r.landT, phase: w.phase, op: w.op || null }); break; }
      if (r.seenT == null) {
        let hit = null, nDef = 0;
        for (const q of P) { if ((q.simVillageId | 0) !== did || q.simWar) continue; nDef++; if (hit) continue; for (const p of atk) if (sees(q, did, p.x, p.y)) { hit = { qx: Math.round(q.x), qy: Math.round(q.y), px: Math.round(p.x), py: Math.round(p.y), act: q._lifeAct || null, d: Math.round(Math.hypot(q.x - p.x, q.y - p.y)), qn: q.name || null, qj: q.simJob || null, qc: !!q.simCaravan, qin: !!(DT && DT.has(Math.floor(q.x / SZ) + ',' + Math.floor(q.y / SZ))) }; break; } }
        if (!r.nDef) { r.nDef = 1; put({ k: 'defN', id: w.id, day, n: nDef }); }
        if (hit) { r.seenT = T(now); put(Object.assign({ k: 'seen', id: w.id, day, h: r.seenT, phase: w.phase, op: w.op || null }, hit)); }
      }
    }
  },
  edge(st, now) { put({ k: 'edge', day: st.world && st.world.day, h: T(now) }); },
  ev(k, w, n) { if (!w || w.id == null) return; const r = rec(w); if (r[k]) return; r[k] = 1; const st = vx() && vx().__t1440 && vx().__t1440.state(); put({ k, id: w.id, day: st && st.world ? st.world.day : null, h: T(st && st._warTickAt || Date.now()), n: n == null ? null : n, phase: w.phase, op: w.op || null }); },
};
const REP = [
  ['function _tickWarBodies(now) {\n', 'function _tickWarBodies(now) {\n  try { globalThis.__T2265 && globalThis.__T2265.tick(state, now); } catch (_) { }\n'],
  ['function _t681Day(now) {\n', 'function _t681Day(now) {\n  try { globalThis.__T2265 && globalThis.__T2265.edge(state, now); } catch (_) { }\n'],
  ['function _t2204Arrive(w) {\n', 'function _t2204Arrive(w) {\n  try { globalThis.__T2265 && globalThis.__T2265.ev(\'arrive\', w); } catch (_) { }\n'],
  ['function _t2204Muster(w, n) {', 'function _t2204Muster(w, n) { try { globalThis.__T2265 && globalThis.__T2265.ev(\'muster\', w, n); } catch (_) { }'],
];
const orig = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (filename && filename.replace(/\\/g, '/').endsWith('server/villages.js')) {
    let n = 0; for (const [a, b] of REP) { const i = content.indexOf(a); if (i >= 0 && content.indexOf(a, i + 1) < 0) { content = content.slice(0, i) + b + content.slice(i + a.length); n++; } }
    put({ k: 'hooked', file: filename, n, of: REP.length });
  }
  return orig.call(this, content, filename);
};
