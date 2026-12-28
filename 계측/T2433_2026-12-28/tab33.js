#!/usr/bin/env node
// [T2433] node tab33.js [-v] 앞=<판 폴더> 뒤=<판 폴더> … — 빈터로 가는 길 앞뒤 표(판 폴더마다 run.json + lot.jsonl · guest92)
//   「못 찾음」 = 칸이 "길을 찾지 못했습니다"라고 말한 토막 · 「선 분」 = 문이 열린 뒤 집터 앞까지, 빈터 쪽을 말하는 칸(「사유지 터 잡기」) 앞에서 30초 넘게 세 칸도 못 옮긴 시간
'use strict';
const fs = require('fs'), V = process.argv.includes('-v'), VID = JSON.parse(process.env.VID || '{"농촌22":51,"어촌14":32}'), M = (s) => (s == null ? '없음' : (s / 60).toFixed(1)), row = (a) => console.log('| ' + a.join(' | ') + ' |');
function sum(d, r) {
  const P = r.pos, k = r.sick || [], lots = fs.readFileSync(d + '/lot.jsonl', 'utf8').trim().split('\n').map((x) => JSON.parse(x)).filter((x) => x.v === VID[r.vname]), op = lots.find((x) => x.l), open = op ? (op.t - lots[0].t) / 1000 : null, end = r.ms['집터'] == null ? Infinity : r.ms['집터'];
  const o = { open, none: 0, noneT: 0, stand: 0, standNone: 0, far: 0, lot: r.ms['집터'], hut: r.ms['움집'], down: (r.downs || []).length }; let pn = false;
  const L = P.map((p) => [p[0], p[1], p[2], p[5] || '']), way = (t) => /^사유지 터 잡기/.test(t), no = (t) => /찾지 못했습니다/.test(t) && /빈터/.test(t);
  for (let i = 1; i < L.length; i++) { const a = L[i - 1], dt = Math.min(L[i][0] - a[0], 10); if (no(a[3])) { if (!pn) o.none++; o.noneT += dt; } pn = no(a[3]); if (/빈터는 걸어서 모두/.test(a[3])) o.far += dt; }
  for (let i = 0; i < L.length;) { const a = L[i]; if (open == null || a[0] < open || a[0] >= end || !way(a[3])) { i++; continue; } let j = i; while (j + 1 < L.length && L[j + 1][0] < end && Math.hypot(L[j + 1][1] - a[1], L[j + 1][2] - a[2]) < 3) j++;
    const w = L.slice(i, j).filter((q) => way(q[3])), t = L[j][0] - a[0]; if (t >= 30) { const f = w.length / Math.max(1, j - i); o.stand += t * f; o.standNone += t * L.slice(i, j).filter((q) => no(q[3])).length / Math.max(1, j - i); if (V) console.log(`   ${r.vname} ${M(a[0])} (${Math.round(a[1])}, ${Math.round(a[2])}) ${M(t)}분 · ${a[3].slice(0, 110)}`); i = j + 1; } else i++; }
  const lo = k.filter((q) => q[1] && typeof q[1].hu === 'number').reduce((a, q) => (!a || q[1].hu < a[1].hu ? q : a), null), at = open == null ? null : P.find((p) => p[0] >= open); o.lo = lo ? `${Math.floor(lo[1].hu)}(${M(lo[0])}분)` : '—'; o.at = at ? `${Math.round(at[1])}, ${Math.round(at[2])}` : '—';
  return o;
}
row(['마을 · 판', '문 열린 분', '그 자리', '「못 찾음」 토막 · 분', '걷는 길 글이 선 분', '빈터 칸 앞에 선 분', '그 가운데 「못 찾음」 앞', '집터 분', '움집 분', '낮은 허기', '쓰러짐']); row(Array(11).fill('---'));
for (const a of process.argv.slice(2).filter((x) => x.includes('='))) { const [n, d] = a.split('='); for (const r of JSON.parse(fs.readFileSync(d + '/run.json')).guests) { if (VID[r.vname] == null) continue; const o = sum(d, r); row([`${r.vname} ${n}`, M(o.open), o.at, `${o.none} · ${M(o.noneT)}`, M(o.far), M(o.stand), M(o.standNone), M(o.lot), M(o.hut), o.lo, o.down]); } }
