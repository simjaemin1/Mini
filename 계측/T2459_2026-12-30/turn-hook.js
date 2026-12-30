// [T2459] 존에 덧붙이는 읽기 전용 훅 — 말한 쪽대로만 걷는 손님을 진짜 칸 물음(`_t2262Ask` → `_t2262Tick`)으로 걷게 하고 쪽이 몇 번 바뀌나 · 되뒤집히나 · 빗나간 각 · 닿은 걸음을 붙들기 앞뒤로 센다. 제품 글자 0줄.
//   HOOK=../T2459_2026-12-30/turn-hook.js PART=0/3 RULES=off,on bash ../T2422_2026-12-27/lotmap.sh <세계 db> <낼 json>
//   on = 제품(`public/client/70-lobby.js` 의 `onbTurnKeep`)을 글자째 떼어 돌린다 · off = 서버 답 그대로 · 그 밖 = rules.js 의 견줌 꼴
'use strict';
const Module = require('module'), path = require('path'), c0 = Module.prototype._compile, ZF = path.join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, F = Math.floor, DW = require('../public/dir-word.js'), mk = require(${JSON.stringify(path.join(__dirname, 'rules.js'))}), [pi, pn] = (process.env.PART || '0/1').split('/').map(Number), KINDS = (process.env.KINDS || 'trip,water,home,spot,vein').split(','), NS = +process.env.NS || 6, SEE = +process.env.SEE || 1;
 const T = setInterval(() => {
  const VV = SimVillages.clientVillages() || []; let n = 0; for (const v of VV) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  const go = setInterval(() => { const B = new Map(); let miss = 0, rows = 0;
    for (const v of VV) { const b = SimVillages.villageBoard(v.id, C(v.cx), C(v.cy)) || {}; B.set(v.id, b); for (const r of b.nbr || []) { rows++; if (!r.way) miss++; } }
    globalThis.__n = (globalThis.__n || 0) + 1; if (KINDS.includes('trip') && miss > rows * 0.1 && globalThis.__n < 60) return; clearInterval(go);
  let aim = null; const d0 = Onboarding.dirWord; Onboarding.dirWord = (x, y) => { aim = [x, y]; return d0(x, y); };
  const open = (px, py, x, y) => x >= 0 && y >= 0 && x < ZONE.zoneWidth && y < ZONE.zoneHeight && !isTerrainBlockedLocal(x, y) && !isBlockedByWall(x, y, px, py, 0);
  const ctr = new Map(); for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = d0(Math.cos(a), Math.sin(a)), o = ctr.get(w) || [0, 0]; o[0] += Math.cos(a); o[1] += Math.sin(a); ctr.set(w, o); } for (const o of ctr.values()) { const h = Math.hypot(o[0], o[1]); o[0] /= h; o[1] /= h; }
  const deg = (w, v) => { const sc = (q) => { const s = DW.worldToScreen(q[0], q[1]); return Math.atan2(s.y, s.x); }; const W8 = Math.round(sc(ctr.get(w)) / (Math.PI / 4)) * Math.PI / 4; let d = Math.abs(sc(v) - W8) * 180 / Math.PI; return d > 180 ? 360 - d : d; };
  let pid = 0; const Q = [];
  for (const v of VV) for (const r of B.get(v.id).nbr || []) if (KINDS.includes('trip') && r.way && r.min <= 15 && !Q.some((q) => q.item === v.id + '_' + r.vid)) { const u = VV.find((z) => z.id === r.vid); Q.push({ kind: 'trip', item: v.id + '_' + r.vid, x: C(v.cx), y: C(v.cy), g: [C(u.cx), C(u.cy)], near: 16, cap: r.steps * 2, v: v.name + '→' + r.name }); }
  for (const v of VV) for (const kind of KINDS) { if (kind === 'trip') continue; const sh = kind === 'spot' ? SimVillages.shelterOf(v.id) : null; if (kind === 'spot' && !sh) continue;
    for (let i = 0; i < NS; i++) { const a = (i + v.id * 0.37) * 2 * Math.PI / NS, h = 45 + (i * 37 + v.id * 13) % 75, x = C(F(v.cx + Math.cos(a) * h)), y = C(F(v.cy + Math.sin(a) * h)); if (!(x > 0 && y > 0 && x < ZONE.zoneWidth && y < ZONE.zoneHeight) || isTerrainBlockedLocal(x, y)) continue;
      if (process.env.VN && v.id % +process.env.VN) continue; Q.push({ kind, item: kind === 'home' ? String(v.id) : kind === 'spot' ? F(sh.x / 32) + '_' + F(sh.y / 32) : kind === 'vein' ? 'ore_copper' : undefined, vid: kind === 'vein' ? v.id : undefined, x, y, g: kind === 'home' ? [C(v.cx), C(v.cy)] : kind === 'spot' ? [sh.x, sh.y] : null, near: 9, cap: 700, v: v.name + '#' + i }); } }
  const RL = (process.env.RULES || 'off,on').split(','), out = [];
  const run = (q, rule) => { const got = [], p = { playerId: 'sim' + (++pid), isNpc: false, x: q.x, y: q.y, ws: { readyState: 1, send: (s) => got.push(typeof s === 'string' ? JSON.parse(s) : s) }, inventory: {}, tools: [] };
    const keep = mk(rule, open, ctr), R = { kind: q.kind, v: q.v, rule, turns: 0, back: 0, walk: 0, end: 'cap', dev: 0, devSum: 0, devN: 0, d45: 0, stuck: 0, lost: 0 }; let word = null, was = null, wasAt = 0, cell = '', still = 0, A = null, hold = 0;
    const r0 = Date.now(); for (let i = 0; R.walk < q.cap && i < q.cap * 3; i++) { if (Date.now() - r0 > 8000) { R.end = "slow"; break; }
      const k = F(p.x / 32) + ',' + F(p.y / 32);
      if (q.g && Math.hypot(p.x - q.g[0], p.y - q.g[1]) <= q.near * 32) { R.end = 'ok'; break; }
      if (k !== cell) { cell = k; got.length = 0; _t2262Last.delete(p.playerId + '|' + q.kind); aim = null; _t2262Ask(p, { kind: q.kind, item: q.item, vid: q.vid, n: 1 }); let g = 0; while (!got.length && _t2262Q.length && g++ < 5000) _t2262Tick(1e9);
        const m = got.filter((z) => z.type === 'reach_hint').pop(); if (m) { if (m.ok && m.dir) { A = keep(m); let v = A.n ? (Number.isFinite(A.ex) ? [A.ex - p.x, A.ey - p.y] : null) : aim; if (m.line) v = null; if (v && (v[0] || v[1])) { const d = deg(A.dir, v); R.dev = Math.max(R.dev, d); R.devSum += d; R.devN++; if (d > 45.5) R.d45++; } } else A = keep(m) || m; } }
      if (!A || (!A.ok && !A.line)) { R.end = A && A.out ? 'out' : 'none'; R.lost++; break; }
      if (A.here || (!q.g && A.steps <= 1)) { R.end = 'ok'; break; }
      if (A.line) { const vx = q.g[0] - p.x, vy = q.g[1] - p.y; word = keep.word ? keep.word({ x: p.x, y: p.y }, vx, vy) : d0(vx, vy); const d = deg(word, [vx, vy]); R.dev = Math.max(R.dev, d); R.devSum += d; R.devN++; if (d > 45.5) R.d45++; } else if (!word || i % SEE === 0) { word = A.dir; if (keep.word && A.n) keep.word({ x: p.x, y: p.y }, q.g[0] - p.x, q.g[1] - p.y, word); } if (!word) { R.end = 'none'; break; }
      if (was && word !== was[0]) { R.turns++; if (was[1] === word && R.walk - wasAt <= 20) R.back++; was = [word, was[0]]; wasAt = R.walk; } else if (!was) was = [word, null];
      const u = ctr.get(word); let mv = 0; for (let s = 0; s < 4; s++) { const nx = p.x + u[0] * 8, ny = p.y + u[1] * 8; if (open(p.x, p.y, nx, ny)) { p.x = nx; p.y = ny; mv++; } else if (open(p.x, p.y, nx, p.y)) { p.x = nx; mv += .5; } else if (open(p.x, p.y, p.x, ny)) { p.y = ny; mv += .5; } else break; }
      R.walk += mv / 4; if (mv < 1) { R.stuck++; if (++still > 6) { R.end = 'stuck'; break; } } else still = 0; }
    R.walk = Math.round(R.walk); R.dev = Math.round(R.dev); for (const kk of [..._t2315Hold.keys()]) if (kk.startsWith(p.playerId)) _t2315Hold.delete(kk); R.at = [F(p.x / 32), F(p.y / 32)]; return R; };
  const t0 = Date.now(), CAP = (+process.env.SEC || 1e6) * 1000; Q.forEach((q, i) => { if (i % pn !== pi || Date.now() - t0 > CAP) return; for (const r of RL) out.push(run(q, r)); });
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); { const T = {}; for (const r of out) (T[r.kind + ' ' + r.end] = (T[r.kind + ' ' + r.end] || 0) + 1); console.log('@@ends ' + JSON.stringify(T)); } console.log('@@turn ' + Q.length + ' ' + out.length); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
