// @harness-only
// (@regress 없음 — 러너 밖 · T1830 풀린 귀환 몸이 어디로 가나 · 제품 무변 · 읽기만(자리 쓰기를 엿보는 접근자만 잠시 얹고 3,000번 쓰기 뒤 걷어냄))
// `state.warBodies.delete` 를 감싸 귀환 몸이 풀리는 그 순간(= `_warCleanupBody` 끝 줄)을 잡는다:
//   몸마다 풀린 자리(칸) · 집 점 거리 · npcs 명부에 들었나 · hp. 그 뒤 그 사람의 x · y 쓰기를 접근자로 엿봐
//   한 번 쓰기에 2칸 넘게 뛴 것(건너뜀) · 300 · 900 · 3,000번째 쓰기 때 자리와 집 점 거리 · 마지막 쓰기 날을 적는다.
//   → <T577_OUT>.t1830rel.json
'use strict';
if (process.env.T577_OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd(), OUT = process.env.T577_OUT + '.t1830rel.json';
  const out = { rel: [], notes: [], hooked: 0 };
  const r3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const stOf = () => { try { return require(path.join(ROOT, 'server', 'villages')).__t1440.state(); } catch (e) { return null; } };
  const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(out)); } catch (e) {} };
  function trap(st, p, o, H) {
    let w = 0; const dx = Object.getOwnPropertyDescriptor(p, 'x'), dy = Object.getOwnPropertyDescriptor(p, 'y');
    if (!dx || !dy || dx.get || dy.get || !dx.configurable) { o.trap = 'skip'; return; }
    let vx = p.x, vy = p.y, last = [vx, vy];
    const done = () => { delete p.x; delete p.y; p.x = vx; p.y = vy; };
    const mark = () => { w++; const a = [vx / 32, vy / 32], d = Math.hypot(a[0] - last[0] / 32, a[1] - last[1] / 32); if (d > 2 && o.jumps.length < 5) o.jumps.push([w, r3(last[0] / 32), r3(last[1] / 32), r3(a[0]), r3(a[1]), st.world && st.world.day]); last = [vx, vy];
      if (w === 300 || w === 900 || w === 3000) o['w' + w] = [r3(a[0]), r3(a[1]), H ? r3(Math.hypot(a[0] - H[0], a[1] - H[1])) : null, st.world && st.world.day]; o.writes = w; o.lastDay = st.world && st.world.day; if (w >= 3000) done(); };
    Object.defineProperty(p, 'x', { get() { return vx; }, set(v) { vx = v; mark(); }, configurable: true, enumerable: true });
    Object.defineProperty(p, 'y', { get() { return vy; }, set(v) { vy = v; }, configurable: true, enumerable: true });
  }
  function hook(st) {
    if (!st || !st.warBodies || st.warBodies.__t1830) return; const M = st.warBodies, del = M.delete;
    M.delete = function (id) { try { const b = M.get(id); if (b && b.phase === 'return') {
      const E = b._t1089 && b._t1089.end, H = E ? [E.x / 32, E.y / 32] : null, P = st.deps.players, N = st.deps.npcs;
      const rec = { wid: b.w && b.w.id, atk: b.w && b.w.atk && b.w.atk.name, day: st.world && st.world.day, home: H && H.map(r3), walk: !!b._t1089, done: b._t1089 ? b._t1089.done || 0 : null, bodies: [] }; out.rel.push(rec);
      for (const pid of (b.pids || [])) { const p = P.get(pid); if (!p) continue; const a = [p.x / 32, p.y / 32];
        const o = { pid, at: a.map(r3), dHome: H ? r3(Math.hypot(a[0] - H[0], a[1] - H[1])) : null, inNpcs: !!(N && N.has && N.has(pid)), hp: p.hp, maxHp: p.maxHp, jumps: [], writes: 0 }; rec.bodies.push(o); trap(st, p, o, H); }
      save(); } } catch (e) { if (out.notes.length < 20) out.notes.push(String(e && e.stack || e).slice(0, 300)); } return del.apply(this, arguments); };
    M.__t1830 = 1; out.hooked++;
  }
  setInterval(() => { try { hook(stOf()); } catch (e) {} }, 50).unref();
  try { const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger; Ev.createLedger = function () { const L = mk.apply(this, arguments), sd = L.scanDay; L.scanDay = function () { try { hook(stOf()); save(); } catch (e) {} return sd.apply(this, arguments); }; return L; }; } catch (e) { out.notes.push('ev ' + e); }
  process.on('exit', save);
}
