#!/usr/bin/env node
// [T2435] 지난 판 기록에서 움집 단계마다 재료 · 무게 · 나간 번 · 걸음 · 분 · 낮은 허기 — node stage.js 이름=run.json …
//   단계 = 이정표(집터 → 움집터 1 → 2 → 3 → 움집). 나간 번 = 움집 일을 하던 중 터에서 6칸 넘게 떠났다 돌아온(또는 단계가 끝난) 번. 몸 걸음(먹기 · 물 · 굽기 · 낚시)의 분은 따로 뺀다.
'use strict';
const fs = require('fs'), row = (a) => console.log('| ' + a.join(' | ') + ' |'), m = (s) => (s / 60).toFixed(1);
const HUT = /간이 움집|곡괭이|도끼|돌괭이|기둥|서까래|이엉|집터로|풀 모으기|내려놓/, W = { wood: 3, stone: 4, fiber: 0.3, pillar: 6, rafter: 1.5, thatch: 1 };
const ST = [['① 곡괭이 · 터파기', '집터', '움집터 1 간이'], ['② 도끼 · 기둥 2', '움집터 1 간이', '움집터 2 간이'], ['③ 서까래 5 · 풀 3', '움집터 2 간이', '움집터 3 간이'], ['④ 이엉 3', '움집터 3 간이', '움집']];
function stages(g) {
  const ms = g.ms, P = g.pos, S = g.segs, out = [], at = (t) => { let r = null; for (const p of P) { if (p[0] > t) break; r = p; } return r; };
  const site = at(ms['움집터 1 간이']); if (!site || ms['집터'] == null) return null;
  for (const [n, a, b] of ST) { if (ms[a] == null) break; const t0 = ms[a], t1 = ms[b] == null ? g._ps || 3600 : ms[b], o = { n, t: t1 - t0, end: ms[b] != null, body: 0, trips: 0, steps: 0, hut: 0, slow: 0, lo: 99, kg: 0, far: 0 }; let outN = false;
    for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i]; if (p[0] < t0 || q[0] > t1) continue; const dt = Math.min(q[0] - p[0], 30), d = Math.hypot(q[1] - p[1], q[2] - p[2]), it = String(p[5]).split(' | ')[0], hut = HUT.test(p[5]) && !/^(물|먹을|구운|막대|물가|물고기|덩굴)/.test(it), r = Math.hypot(q[1] - site[1], q[2] - site[2]);
      if (hut) { o.hut += dt; if (d < 60) o.steps += d; } else o.body += dt;
      o.far = Math.max(o.far, r); if (r > 6 && !outN && hut) { outN = true; o.trips++; } if (r <= 4) outN = false; }
    for (const q of g.sick) if (q[0] >= t0 && q[0] <= t1) { o.lo = Math.min(o.lo, q[1].hu); o.kg = Math.max(o.kg, q[1].kg); }
    for (let i = 1; i < g.sick.length; i++) if (g.sick[i - 1][0] >= t0 && g.sick[i][0] <= t1 && g.sick[i - 1][1].mv < 0.6) o.slow += Math.min(20, g.sick[i][0] - g.sick[i - 1][0]);
    out.push(o); }
  return out;
}
module.exports = { stages, HUT };
if (require.main === module) {
  row(['판 · 마을', '단계', '분', '움집 일 분', '몸 걸음 분', '나간 번', '걸음', '가장 먼 칸', '가장 무거운 kg', '0.6배 밑 분', '낮은 허기']); row(Array(11).fill('---'));
  for (const a of process.argv.slice(2)) { const [nm, f] = a.split('='); for (const g of JSON.parse(fs.readFileSync(f)).guests) { const L = stages(g); if (!L) continue; const s = { t: 0, hut: 0, body: 0, trips: 0, steps: 0, far: 0, kg: 0, slow: 0, lo: 99 };
    for (const o of L) { row([`${nm} ${g.vname}`, o.n + (o.end ? '' : ' (안 끝남)'), m(o.t), m(o.hut), m(o.body), o.trips, Math.round(o.steps), Math.round(o.far), o.kg, m(o.slow), Math.floor(o.lo)]); for (const k of ['t', 'hut', 'body', 'trips', 'steps', 'slow']) s[k] += o[k]; for (const k of ['far', 'kg']) s[k] = Math.max(s[k], o[k]); s.lo = Math.min(s.lo, o.lo); }
    row([`**${nm} ${g.vname}**`, '**합**', m(s.t), m(s.hut), m(s.body), s.trips, Math.round(s.steps), Math.round(s.far), s.kg, m(s.slow), Math.floor(s.lo)]); } }
}
