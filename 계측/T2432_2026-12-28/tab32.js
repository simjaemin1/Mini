#!/usr/bin/env node
// T2432 — node tab32.js 앞=<판 폴더> 뒤=<판 폴더> [-v] : 터 재료를 지고 걸은 분 앞뒤 표(판 폴더마다 run.json + lot.jsonl · 마을 번호와 빈터 칸은 아래)
//   「터 재료를 지고 걸은 분」 = 문이 열린 뒤 집터 앞까지, 가방의 터 재료(나무 12 · 돌 8 까지만 셈)가 34 kg(68 kg 의 절반) 이상인 채 자리를 옮긴 시간.
'use strict';
const fs = require('fs'), VID = JSON.parse(process.env.VID || '{"임업1":10,"농촌22":51}'), LOT = { 임업1: [855, 3505], 농촌22: [965, 1836] }, COST = { wood: [12, 3], stone: [8, 4] }, V = process.argv.includes('-v');
const M = (s) => (s == null ? '없음' : (s / 60).toFixed(1)), row = (a) => console.log('| ' + a.join(' | ') + ' |');
function sum(d, v) {
  const r = JSON.parse(fs.readFileSync(d + '/run.json')).guests.find((q) => q.vname === v), k = r.sick || [], P = r.pos, S = r.segs;
  const lots = fs.readFileSync(d + '/lot.jsonl', 'utf8').trim().split('\n').map((x) => JSON.parse(x)).filter((x) => x.v === VID[v]), op = lots.find((x) => x.l), open = op ? (op.t - lots[0].t) / 1000 : null;
  const o = { open, lot: r.ms['집터'], hut: r.ms['움집'], load: 0, slow: 0, first: 0, down: (r.downs || []).length, kg: (r.carryMax || {}).kg };
  for (let i = 1; i < k.length; i++) if (k[i - 1][1].mv != null && k[i - 1][1].mv < 0.6) o.slow += Math.min(k[i][0] - k[i - 1][0], 20);
  const mats = (t) => { let s = null; for (const q of S) if (q.start <= t) s = q; return s ? Object.keys(COST).reduce((a, c) => a + Math.min(s.inv[c] || 0, COST[c][0]) * COST[c][1], 0) : 0; };
  const end = o.lot == null ? Infinity : o.lot;
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dt = Math.min(b[0] - a[0], 10); if (open == null || a[0] < open || a[0] >= end) continue; if (/둘레에서 모으십시오/.test(a[5] || '')) o.first += dt; if (Math.hypot(b[1] - a[1], b[2] - a[2]) > 0.2 && mats(a[0]) >= 34) o.load += dt; }
  const at = open == null ? null : P.find((p) => p[0] >= open); o.at = at ? [at[1], at[2]] : null;
  const L = LOT[v]; o.dist = at && L ? Math.round(Math.hypot(at[1] - L[0], at[2] - L[1])) : null;
  const lo = k.filter((q) => q[1] && typeof q[1].hu === 'number').reduce((a, q) => (!a || q[1].hu < a[1].hu ? q : a), null); o.lo = lo ? `${Math.floor(lo[1].hu)}(${M(lo[0])}분)` : '—';
  if (V) console.log(d, v, JSON.stringify(o), JSON.stringify(r.ms));
  return o;
}
const C = [['문 열린 분', (o) => M(o.open)], ['그 자리→빈터 걸음', (o) => o.dist ?? '—'], ['터 재료 지고 걸은 분', (o) => M(o.load)], ['0.6배 밑 분', (o) => M(o.slow)], ['「빈터 둘레에서」 글이 선 분', (o) => M(o.first)], ['집터 분', (o) => M(o.lot)], ['움집 분', (o) => M(o.hut)], ['가장 무거운 짐 kg', (o) => o.kg], ['낮은 허기', (o) => o.lo], ['쓰러짐', (o) => o.down]];
const A = process.argv.slice(2).filter((x) => x.includes('=')).map((x) => x.split('=')); row(['마을 · 판', ...C.map((c) => c[0])]); row(['---', ...C.map(() => '---')]);
for (const v of Object.keys(VID)) for (const [n, d] of A) { if (!JSON.parse(fs.readFileSync(d + '/run.json')).guests.some((q) => q.vname === v)) continue; const o = sum(d, v); row([`${v} ${n}`, ...C.map((c) => c[1](o))]); }
