'use strict';
// T1849 관찰기(읽기만 · 값 무변 · 제품 파일 0 줄): server/bandits.js 를 적재할 때 메모리 안 글자에 기록 줄만 끼운다.
//   단-날 고르기 까닭(_t1104Pick) · 나간 단의 끝(gone 갈래) · 만남 물음이 null 을 준 문(_t1104Meet) → T1849_OUT(jsonl)
//   NODE_OPTIONS 맨 앞에 둔다(다른 관찰기가 bandits 를 먼저 싣기 전에).
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1849_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const W = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
globalThis.__t49W = W;
const c0 = Module.prototype._compile;
Module.prototype._compile = function (src, filename) {
  if (/[\\/]server[\\/]bandits\.js$/.test(filename)) {
    const n0 = src.length; let ok = 0; const miss = [];
    const rep = (a, b, scopeA, scopeB) => {
      let i0 = 0, i1 = src.length;
      if (scopeA) { i0 = src.indexOf(scopeA); i1 = src.indexOf(scopeB, i0 + 1); if (i0 < 0 || i1 < 0) { miss.push(a.slice(0, 40)); return; } }
      const seg = src.slice(i0, i1), k = seg.indexOf(a);
      if (k < 0 || seg.indexOf(a, k + 1) >= 0) { miss.push(a.slice(0, 50)); return; }
      src = src.slice(0, i0) + seg.slice(0, k) + b + seg.slice(k + a.length) + src.slice(i1); ok++;
    };
    const P = ['function _t1104Pick(', 'function _t1104Day('];
    rep('if (!(ppd > 0) || !(g.n > 0)) return null;',
      'const __R = globalThis.__t49p = { ppd, n: g.n, cars: 0, taken: 0, noPair: 0, notFirst: 0, noLeg: 0, noChoke: 0, passed: 0, dsPast: 0, farLine: 0, farWalk: 0, far: [] }; if (!(ppd > 0) || !(g.n > 0)) { __R.why = !(ppd > 0) ? "ppd0" : "n0"; return null; }', ...P);
    rep('if (c._done || taken.has(c.id)) continue;', '__R.cars++; if (c._done || taken.has(c.id)) { __R.taken++; continue; }', ...P);
    rep('if (!gs || gs[0] !== g) continue;', 'if (!gs) { __R.noPair++; continue; } if (gs[0] !== g) { __R.notFirst++; continue; }', ...P);
    rep('const lg = _t1104Leg(c, byE); if (!lg) continue;', 'const lg = _t1104Leg(c, byE); if (!lg) { __R.noLeg++; continue; }', ...P);
    rep('const C = _t1104Choke(g, lg.from, lg.to); if (!C) continue;', 'const C = _t1104Choke(g, lg.from, lg.to); if (!C) { __R.noChoke++; continue; }', ...P);
    rep('if (_t1104Lc(C.clen, lg.D0, lg.D1, day) >= C.s) continue;', 'if (_t1104Lc(C.clen, lg.D0, lg.D1, day) >= C.s) { __R.passed++; (__R.pas || (__R.pas = [])).push({ c: c.id, leg: lg.leg, D0: lg.D0, D1: lg.D1, s: Math.round(C.s), clen: Math.round(C.clen), dep: c.departDay, arr: c.arriveDay, ret: c.returnArriveDay }); continue; }', ...P);
    rep('const ds = _t1104Pass(C, lg); if (ds == null || ds <= day) continue;', 'const ds = _t1104Pass(C, lg); if (ds == null || ds <= day) { __R.dsPast++; continue; }', ...P);
    rep('if (day + Math.ceil(Math.max(0, C.lb - 0.5) / ppd) > ds) { _t1104St().far++; continue; }',
      'if (day + Math.ceil(Math.max(0, C.lb - 0.5) / ppd) > ds) { __R.farLine++; __R.far.push({ k: "line", c: c.id, leg: lg.leg, need: Math.ceil(Math.max(0, C.lb - 0.5) / ppd), have: ds - day, lb: Math.round(C.lb), s: Math.round(C.s), clen: Math.round(C.clen), D0: lg.D0, D1: lg.D1 }); _t1104St().far++; continue; }', ...P);
    rep('if (day + Math.ceil(Math.max(0, W - 0.5) / ppd) > ds) { _t1104St().far++; continue; }',
      'if (day + Math.ceil(Math.max(0, W - 0.5) / ppd) > ds) { __R.farWalk++; __R.far.push({ k: "walk", c: c.id, leg: lg.leg, need: Math.ceil(Math.max(0, W - 0.5) / ppd), have: ds - day, lb: Math.round(C.lb), w: Math.round(W), s: Math.round(C.s), clen: Math.round(C.clen), D0: lg.D0, D1: lg.D1 }); _t1104St().far++; continue; }', ...P);
    rep('return { c, lg, C, ds, W, ppd };', '__R.ok = { c: c.id, leg: lg.leg, from: lg.from.name, to: lg.to.name, ds, day, lb: Math.round(C.lb), w: Math.round(W), s: Math.round(C.s), clen: Math.round(C.clen), D0: lg.D0, D1: lg.D1, need: Math.ceil(Math.max(0, W - 0.5) / ppd) }; return { c, lg, C, ds, W, ppd };', ...P);
    const D = ['function _t1104Day(', 'function _t1104Out('];
    rep('if (T.met != null || gone) {',
      'if (T.met != null || gone) { globalThis.__t49W({ ev: "end", d: day, g: g.id, tc: T.tc, met: T.met, why: T.met != null ? "met" : (!c ? "noCar" : c._done ? "done" : !lg ? ("noLeg:" + c.state) : lg.leg !== T.leg ? ("leg:" + lg.leg) : "passed"), d0: T.d0, eta: _t1104Eta(T), ds: T.ds, at: _t1104At(T, day), cst: c ? c.state : null, mq: g.__t49m || null }); g.__t49m = null;', ...D);
    rep("if (T.st === 'camp') { if (T1404_RAID_LURK) { if (!g._sup) _t1404Go(g, day); } else { const pk = _t1104Pick(g, day, byE, S.t1104T); if (pk) _t1104Out(g, pk, day); } }",
      "if (T.st === 'camp') { if (T1404_RAID_LURK) { if (!g._sup) _t1404Go(g, day); } else { globalThis.__t49p = null; const pk = _t1104Pick(g, day, byE, S.t1104T); { const R = globalThis.__t49p || {}; const far = R.far || []; delete R.far; R.farMin = far.length ? far.reduce((a, f) => Math.min(a, f.need - f.have), 1e9) : null; R.farS = far.slice().sort((a, b) => (a.need - a.have) - (b.need - b.have)).slice(0, 3); globalThis.__t49W(Object.assign({ ev: 'pick', d: day, g: g.id, sup: !!g._sup, out: !!pk }, R)); } if (pk) _t1104Out(g, pk, day); } } else globalThis.__t49W({ ev: 'st', d: day, g: g.id, st: T.st });", ...D);
    const M = ['function _t1104Meet(', '// ── ② 걷는 원정 ──'];
    const mq = (k, x) => `{ const q = g.__t49m || (g.__t49m = {}); q.${k} = (q.${k} || 0) + 1; ${x || ''} }`;
    rep("if (!T || T.st !== 'out' || T.met != null || T.tc !== c.id || T.leg !== c.state || !(g.n > 0) || S.GANGS.indexOf(g) < 0) return null;",
      "if (!T || T.st !== 'out' || T.met != null || T.tc !== c.id || T.leg !== c.state || !(g.n > 0) || S.GANGS.indexOf(g) < 0) { " + mq('state') + " return null; }", ...M);
    rep('if (!_t1104At(T, day)) return null;', 'if (!_t1104At(T, day)) { ' + mq('notAt', 'q.notAtLast = day;') + ' return null; }', ...M);
    rep('if (party.length !== g.n || !party.every(p => _t1184Here(p, Math.floor(T.x / SZ), Math.floor(T.y / SZ)))) return null;',
      'if (party.length !== g.n || !party.every(p => _t1184Here(p, Math.floor(T.x / SZ), Math.floor(T.y / SZ)))) { ' + mq('party', 'q.pty = [party.length, g.n, party.filter(p => _t1184Here(p, Math.floor(T.x / SZ), Math.floor(T.y / SZ))).length, _t1104Bodies(g).length];') + ' return null; }', ...M);
    rep('if (!(day > D0 && L1 >= T.s && (day - 1 <= D0 || L0 < T.s))) return null;',
      'if (!(day > D0 && L1 >= T.s && (day - 1 <= D0 || L0 < T.s))) { ' + mq('notToday', 'q.nt = [day, Math.round(L0), Math.round(L1), Math.round(T.s)];') + ' return null; }', ...M);
    W({ ev: 'hook', file: filename, ok, miss, grow: src.length - n0 });
  }
  return c0.call(this, src, filename);
};
