// cls256.js <live.jsonl> <o256.jsonl> — 땔감 덮음 < 1 마을-날 임자(닫힌 날 100 ~ D1) + 몸 하루
const fs = require('fs');
const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((s) => { try { return JSON.parse(s); } catch (e) { return null; } }).filter(Boolean);
const L = rd(process.argv[2]), O = rd(process.argv[3]); const D1 = +process.env.D1 || 129, U = 3;
const seen = new Set(), rows = []; for (const r of L) if (r.v && r.closedDay >= 100 && r.closedDay <= D1 && !seen.has(r.closedDay)) { seen.add(r.closedDay); rows.push(r); }
const vilBy = new Map(); for (const r of L) if (r.vil && r.closedDay >= 0) vilBy.set(r.closedDay, r.vil);
const ob = new Map(); for (const r of O) if (r.v && r.day != null) ob.set(r.day, r.v);
const C = {}, byV = {}, bodyDay = {}; let n = 0;
const add = (k, name, o) => { C[k] = (C[k] || 0) + 1; const b = byV[name] || (byV[name] = {}); b[k] = (b[k] || 0) + 1; if (o) { const x = bodyDay[k] || (bodyDay[k] = { n: 0, bodies: 0, walk: 0, at: 0, walkMs: 0, take: 0, kg: 0, full: 0, unreach: 0, wait: 0, none: 0, def: 0 }); x.n++; for (const q of ['bodies', 'walk', 'at', 'walkMs', 'take', 'kg', 'full', 'unreach', 'wait', 'none']) x[q] += o[q] || 0; } };
for (const r of rows) { const vt = vilBy.get(r.closedDay), od = ob.get(r.closedDay) || {};
  for (const name in r.v) { const o = r.v[name]; if (!(o.cov != null && o.cov < 1)) continue; n++;
    const w = o.wb || {}, def = (w.def || 0) * U, ringKg = (o.ring || {}).kg || 0, got = w.got || 0, t = vt && vt[name], b = od[name];
    let k;
    if (!ob.has(r.closedDay) || !Object.keys(ob.get(r.closedDay)).length) k = '관찰 없음(부팅 날)';
    else if (ringKg < Math.max(def, 1)) k = '고리 모자람';
    else if (!t || !(t.idle > 0)) k = '쉬는 몸 없음';
    else if (b && b.take > 0) k = '조금 벰';
    else if (!b || !b.walk) k = (b && b.full) ? '벤 0 · 갈래 닫힘(그날 모자람 0 으로 봄)' : (b && b.none ? '벤 0 · 못 닿음(닿는 칸 없음)' : (b && b.wait ? '벤 0 · 못 닿음(닿음 셈 아직)' : '벤 0 · 갈래 닫힘(곁일 몸 0)'));
    else if (!b.at) k = '벤 0 · 못 닿음(걷다 멈춤)';
    else k = '벤 0 · 닿았는데 안 벰';
    add(k, name, b); } }
const top = {}; for (const [v, m] of Object.entries(byV)) for (const [k, c] of Object.entries(m)) (top[k] || (top[k] = [])).push([v, c]);
for (const k in top) top[k] = top[k].sort((a, b) => b[1] - a[1]).slice(0, 3);
const vcount = {}; for (const k in top) vcount[k] = Object.values(byV).filter((m) => m[k]).length;
console.log(JSON.stringify({ n, days: rows.length, C, vcount, top, bodyDay }, null, 1));
