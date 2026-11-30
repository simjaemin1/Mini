'use strict';
// (@regress 없음 — 러너 밖 · T1541 실시계 판 표 · 판 자료만 읽는다)
// node 계측/T1541_2026-11-30/도구/rig-table.js <판 폴더>… — 마감 틱(j-hanbando · T1503 귀) · 날 줄(ap-hanbando · 길 낡음 귀) · 50 ms 넘은 캐러밴 조각
const fs = require('fs'), path = require('path');
const rd = (D, f) => { const p = path.join(D, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean) : []; };
for (const D of process.argv.slice(2)) {
  const J = rd(D, 'j-hanbando.jsonl'), A = rd(D, 'ap-hanbando.days.jsonl'), C = rd(D, 'ap-hanbando.chunk.jsonl');
  let fm = 0, fmAt = null, byName = new Map();
  for (const o of J) {
    if (o.frameMaxMs > fm) { fm = o.frameMaxMs; fmAt = { d: o.d, kind: o.kind, max: o.max, sim16At: o.sim16At }; }
    for (const [n, sum, mx, cnt] of (o.top || [])) { const b = byName.get(n) || { mx: 0, sum: 0, n: 0 }; if (mx > b.mx) b.mx = mx; b.sum += sum; b.n += cnt; byName.set(n, b); }
  }
  const fr = J.map((o) => o.frameMaxMs).sort((a, b) => a - b), q = (p) => (fr.length ? fr[Math.floor(p * (fr.length - 1))] : null);
  const top = [...byName.entries()].sort((a, b) => b[1].mx - a[1].mx).slice(0, 6).map(([n, b]) => `${n} ${b.mx.toFixed(0)}`);
  const ticks = A.filter((o) => o.tick && o.tick.n);
  const tk = ticks.length ? { p50: (ticks.map((o) => o.tick.p50).sort((a, b) => a - b))[Math.floor((ticks.length - 1) / 2)], p99max: Math.max(...ticks.map((o) => o.tick.p99)), max: Math.max(...ticks.map((o) => o.tick.max)) } : null;
  const eld = Math.max(0, ...A.map((o) => o.eldMax || 0));
  const syncMax = Math.max(0, ...A.map((o) => (o.sync && o.sync.max) || 0)), why = A.reduce((b, o) => (o.sync && o.sync.max === syncMax ? o.sync.maxWhy : b), null);
  const finMax = Math.max(0, ...A.map((o) => (o.fin && o.fin.max) || 0)), s0 = Math.max(0, ...A.map((o) => (o.step0 && o.step0.max) || 0));
  const wp = {}; for (const o of A) for (const [k, v] of Object.entries(o.wp || {})) wp[k] = Math.max(wp[k] || 0, v.max || 0);
  const ag = (A[A.length - 1] || {}).age;
  console.log(`${path.basename(D)} · 마감 ${J.length} · 마감 틱 가장 큼 ${fm.toFixed(1)} ms(${JSON.stringify(fmAt)}) · 마감 틱 가장 큼 가운데 ${q(0.5)} · 아흔아홉째 ${q(0.99)} · 조각 이름별 가장 큼 ${top.join(' · ')}` +
    ` · 날 ${A.length} · 마을 틱 CPU 가운데 ${tk ? tk.p50 : '—'} · 아흔아홉째(날 중 가장) ${tk ? tk.p99max : '—'} · 가장 큼 ${tk ? tk.max : '—'} ms · 루프 지연 가장 ${eld} ms` +
    ` · 캐러밴 조각 가장 ${syncMax.toFixed(1)} ms ${JSON.stringify(why)} · 50 ms 넘은 조각 ${C.length} · 끝 줄 가장 ${finMax.toFixed(1)} · 한 번에 판 A* 가장 ${s0.toFixed(1)} · 걸음 길 조각 ${JSON.stringify(wp)}` + (ag && ag.on ? ` · 켬 ${JSON.stringify(ag)}` : ''));
}
