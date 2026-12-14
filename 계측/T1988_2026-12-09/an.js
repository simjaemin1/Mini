const fs = require('fs'); const A = JSON.parse(fs.readFileSync('' + (process.argv[2] || '/tmp/t1988/on.s1020.json') + '')), B = JSON.parse(fs.readFileSync('' + (process.argv[3] || '/tmp/t1988/off.s1020.json') + ''));
const IDS = {}; for (const x of JSON.parse(fs.readFileSync('계측/T1982_2026-12-09/ids.json'))) IDS[x.id] = x.name;
const out = [];
const trips = (O, a, b, bk) => ((O.pt[a + '>' + b] || {})[bk] | 0) + ((O.pt[b + '>' + a] || {})[bk] | 0);
out.push('## 없는 쌍 가운데 오간 쌍(다음 30날 칸)');
for (const d of [100, 190, 300]) { const ra = A.routes[d] || {}, rb = B.routes[d] || {}; const bk = Math.floor(d / 30); let miss = 0, wentOn = 0, wentOff = 0, tOn = 0, tOff = 0, have = 0, hOn = 0, hOff = 0, htOn = 0, htOff = 0;
  for (const k of Object.keys(rb)) { const [x, y] = k.split('_').map(Number); const a = IDS[x], b = IDS[y]; const on = trips(A, a, b, bk), off = trips(B, a, b, bk);
    if (!(ra[k] > 0)) { miss++; if (on) wentOn++; if (off) wentOff++; tOn += on; tOff += off; } else { have++; if (on) hOn++; if (off) hOff++; htOn += on; htOff += off; } }
  out.push(`날 ${d}(칸 날 ${bk * 30 + 1} ~ ${bk * 30 + 30}): 없는 쌍 ${miss} 가운데 켬에서 오간 쌍 ${wentOn}(오감 ${tOn}) · 끔에서 같은 쌍 ${wentOff}(오감 ${tOff}) || 있는 쌍 ${have}: 켬 ${hOn}(${htOn}) · 끔 ${hOff}(${htOff})`); }
out.push('## 캐시 하루 셈(켬): 날 · 쌍 · 든 · 빠진 · 데우기 줄');
const rc = A.rc; let sAdd = 0, sDrop = 0, n = 0; for (const r of rc) if (r[0] >= 30) { sAdd += r[2]; sDrop += r[3]; n++; }
out.push(`날 30 ~ 400 하루 평균 든 ${(sAdd / n).toFixed(2)} · 빠진 ${(sDrop / n).toFixed(2)} (합 ${sAdd} · ${sDrop})`);
for (const d of [1, 30, 60, 100, 120, 150, 190, 250, 300, 350, 400]) { const r = rc.filter((x) => x[0] === d).pop(); if (r) out.push(`  날 ${d}: 쌍 ${r[1]} · 든 ${r[2]} · 빠진 ${r[3]} · 데우기 줄 ${r[4]}`); }
{ const rb = B.rc; out.push(`끔: 날 30 ~ 400 쌍 ${Math.min(...rb.filter(r=>r[0]>=30).map(r=>r[1]))} ~ ${Math.max(...rb.filter(r=>r[0]>=30).map(r=>r[1]))} · 데우기 줄 최대 ${Math.max(...rb.map(r=>r[4]))}`); }
out.push('## 광산1 이 고른 짝(날 91 ~ 180 · 30날 칸 3 · 4 · 5)');
for (const bk of [3, 4, 5]) { for (const [lab, O] of [['켬', A], ['끔', B]]) { const m = []; for (const [k, P] of Object.entries(O.pt)) { const [f, t] = k.split('>'); if (f === '광산1' && P[bk]) m.push([t, P[bk]]); } m.sort((x, y) => y[1] - x[1]); out.push(`  날 ${bk * 30 + 1} ~ ${bk * 30 + 30} ${lab}: ${m.reduce((s, x) => s + x[1], 0)}번 — ${m.map((x) => x.join(' ')).join(' · ')}`); } }
// 광산1 짝의 캐시 있음 여부(날 100 · 150)
for (const d of [100, 150]) { const ra = A.routes[d] || {}; const id = Object.keys(IDS).find((k) => IDS[k] === '광산1'); const no = []; for (const k of Object.keys(B.routes[d] || {})) { const [x, y] = k.split('_'); if (x !== id && y !== id) continue; if (!(ra[k] > 0)) no.push(IDS[x === id ? y : x]); } out.push(`  광산1 켬 캐시에 없는 짝(날 ${d}): ${no.join(' ')}`); }
out.push('## 사람이 빠지는 자리(400날 합 · 마을 전체)');
for (const [lab, O] of [['켬', A], ['끔', B]]) { const t = {}; for (const R of Object.values(O.rm)) for (const [s, x] of Object.entries(R)) t[s] = (t[s] | 0) + x.n; out.push(`  ${lab}: ${Object.entries(t).sort((a, b) => b[1] - a[1]).map((x) => x.join(' ')).join(' · ')}`); }
for (const w of ['농촌6', '농촌7', '임업4', '광산5']) for (const [lab, O] of [['켬', A], ['끔', B]]) out.push(`  ${w} ${lab}: ${JSON.stringify(O.rm[w] || {})}`);
{ const by = (O) => { const m = {}; for (const [v, R] of Object.entries(O.rm)) { const x = R['sim/economy-sim.js:7567']; if (x) m[v] = x.n; } return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x.join(' ')).join(' · '); }; out.push(`  7567(식의 죽음) 많은 마을 켬: ${by(A)}`); out.push(`  7567 많은 마을 끔: ${by(B)}`); }
console.log(out.join('\n'));
