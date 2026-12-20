// T2300 ③ 관찰기 — 값 무변. server/bandits.js `_t1404Meet` 의 마지막 문(몸이 다 길목 칸에 섰나 · T1184) 앞에서 후보를 적는다.
// NODE_OPTIONS 맨 앞에 --require 로 · T577_OUT 있는 존 안에서만. 바꾼 자리 1곳(못 찾으면 .err 에 bad).
'use strict';
if (process.env.T577_OUT) {
  const Module = require('module'), fs = require('fs'), path = require('path');
  const OUT = process.env.MEET_OUT || (process.env.T577_OUT + '.meet.jsonl');
  const A = 'if (party.length !== all.length || !party.every((p) => _t1184Here(p, cx, cy))) continue;';
  const B = 'globalThis.__t2300Meet && globalThis.__t2300Meet(day, g, c, cx, cy, party, all, C);' + A;
  globalThis.__t2300Meet = (day, g, c, cx, cy, party, all, C) => {
    try {
      const pos = all.map((p) => [Math.floor(p.x / 32), Math.floor(p.y / 32), p._t1104W === g.id ? 1 : 0]);
      const here = party.length === all.length && party.every((p) => Math.floor(p.x / 32) === cx && Math.floor(p.y / 32) === cy);
      if (globalThis.__t2300Ev) globalThis.__t2300Ev('meet', Date.now(), day, -1, true, 0, g.id + '/' + c.id);
      fs.appendFileSync(OUT, JSON.stringify({ day, g: g.id, c: c.id, st: c.state, cell: [cx, cy], here, np: party.length, na: all.length, pos, Cs: C.s, now: Date.now() }) + '\n');
    } catch (e) {}
  };
  // 둘째 자리(villages.js tickBodyExits): 도적 걸음 몸(r.t1104)의 틱마다 dt · 장부 날 · 보이는 몫 · 걸은 몫 — MEET_WALK=1 일 때만
  const WA = '    const step = T681_ON ? Math.min(remain, sp * moveMs, Math.max(0, _t681BxVis(r, now) - r.prog)) : Math.min(remain, sp * moveMs);';
  const WB = WA + '\n    if (r.t1104 != null && globalThis.__t2300Walk) globalThis.__t2300Walk(now, dtMs, moveMs, state.world && state.world.day, _econDayFrac(now), r, T681_ON ? _t681BxVis(r, now) : null, step, sp);';
  const WOUT = OUT.replace(/\.jsonl$/, '') + '.walk.jsonl';
  globalThis.__t2300Walk = (now, dt, mv, day, f, r, vis, step, sp) => { try { if (day >= 44 && day <= 48) fs.appendFileSync(WOUT, JSON.stringify([Math.round(now), Math.round(dt), +mv.toFixed(1), day, +f.toFixed(3), r.pid, r.t1104, Math.round(r.prog), Math.round(r.len), vis == null ? null : Math.round(vis), Math.round(step), r.d0, Math.round(r.ppd)]) + '\n'); } catch (e) {} };
  // 셋째 · 넷째 자리(MEET_WALK=1): 걸음 낸 순간(_t1104Walk) · 틱 머리(onGameTick — 날 46 ~ 47 만) 의 시각 · 날 · 날 몫 · 마감 중(tickJobs) · 창(_t731)
  const IA = 'function _t1104Walk(p, x, y, tag, id, vil) {\n  if (!p) return null;';
  const IB = IA + '\n  if (globalThis.__t2300Ev) globalThis.__t2300Ev("walk", Date.now(), state.world && state.world.day, _econDayFrac(Date.now()), !!state.tickJobs, state._t731 ? 1 : 0, p.pid + "/" + id);';
  const GA = '  _t1026Seq++;   // ★[T1026]';
  const GB = '  if (globalThis.__t2300Ev && state.world && state.world.day >= 46 && state.world.day <= 47) globalThis.__t2300Ev("tick", now, state.world.day, _econDayFrac(now), !!state.tickJobs, state._t731 ? 1 : 0, state.tickJobs ? (state.tickJobs.length + ":" + ((state.tickJobs[0] && (state.tickJobs[0].s || state.tickJobs[0].n)) || "")) : "");\n' + GA;
  const EOUT = OUT.replace(/\.jsonl$/, '') + '.ev.jsonl';
  globalThis.__t2300Ev = (...a) => { try { fs.appendFileSync(EOUT, JSON.stringify(a.map((x) => typeof x === 'number' && !Number.isInteger(x) ? +x.toFixed(3) : x)) + '\n'); } catch (e) {} };
  const oc = Module.prototype._compile;
  Module.prototype._compile = function (src, file) {
    if (file && file.endsWith(path.join('server', 'bandits.js'))) {
      const n = src.split(A).length - 1;
      fs.appendFileSync(OUT + '.err', `patched ${n}\n`);
      if (n === 1) src = src.replace(A, B);
    }
    if (process.env.MEET_WALK === '1' && file && file.endsWith(path.join('server', 'villages.js'))) {
      const n = src.split(WA).length - 1;
      fs.appendFileSync(OUT + '.err', `walk patched ${n}\n`);
      if (n === 1) src = src.replace(WA, WB);
      const n2 = src.split(IA).length - 1, n3 = src.split(GA).length - 1;
      fs.appendFileSync(OUT + '.err', `issue patched ${n2} · tick patched ${n3}\n`);
      if (n2 === 1) src = src.replace(IA, IB);
      if (n3 === 1) src = src.replace(GA, GB);
    }
    return oc.call(this, src, file);
  };
}
