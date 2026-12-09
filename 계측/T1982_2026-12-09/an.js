// T1982 표 — node an.js <on.json> <off.json>
const fs = require('fs'); const A = JSON.parse(fs.readFileSync(process.argv[2])), B = JSON.parse(fs.readFileSync(process.argv[3]));
const N = A.names, C = A.cols, ci = (c) => C.indexOf(c);
const day = (O, d) => O.days.find((r) => r[0] === d) || O.days[O.days.length - 1];
const at = (O, d, i, c) => { const r = day(O, d); return r[1 + i][ci(c)]; };
const DRY = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20'];
const IDS = {}; for (const x of JSON.parse(fs.readFileSync('/tmp/t1982/ids.json'))) IDS[x.id] = x.name;
const rlen = (O, d, name) => { const R = (O.routes || {})[d] || {}; const o = {}; for (const [k, L] of Object.entries(R)) { const [a, b] = k.split('_').map(Number); if (IDS[a] === name) o[IDS[b]] = L; else if (IDS[b] === name) o[IDS[a]] = L; } return o; };
const out = [];
// 1. 굶어 죽음 — 마을 · 날
const deaths = [];
for (const [lab, O] of [['켬', A], ['끔', B]]) for (let k = 1; k < O.days.length; k++) { const p = O.days[k - 1], r = O.days[k]; for (let i = 0; i < N.length; i++) { const dd = r[1 + i][ci('fdTot')] - p[1 + i][ci('fdTot')]; if (dd > 0) deaths.push([lab, r[0], N[i], dd, i]); } }
out.push('## 굶어 죽음(마을 · 날)'); for (const x of deaths) out.push(x.slice(0, 4).join(' · '));
// 굶어 죽은 마을별 표
const vs = [...new Set(deaths.filter((x) => x[0] === '켬').map((x) => x[4]))];
out.push('## 굶어 죽은 마을 — 날 · 곳간 날치 · 지난 30날 들여옴 ÷ 그 앞 30날 · 떠난 캐러밴(지난 30날) · 마른 들');
for (const x of deaths.filter((x) => x[0] === '켬')) { const [ , d, name, dd, i] = x; const g = (O, dd2, c) => at(O, dd2, i, c);
  const n = g(A, d, 'n'), food = g(A, d - 1, 'food'), fdays = n ? food / (n * (A.dfc || 1)) : 0;
  const imp30 = g(A, d, 'impTot') - g(A, d - 30, 'impTot'), impP = g(A, d - 30, 'impTot') - g(A, d - 60, 'impTot');
  const tr30 = g(A, d, 'tripTot') - g(A, d - 30, 'tripTot');
  const offN = g(B, d, 'n'), offFood = g(B, d - 1, 'food'), offImp30 = g(B, d, 'impTot') - g(B, d - 30, 'impTot');
  out.push(`${name} 날 ${d} ×${dd} · 사람 ${n} · 곳간 ${food}(${fdays.toFixed(1)}날) · 들여옴 30날 ${imp30.toFixed(1)} ÷ 앞 30날 ${impP.toFixed(1)} · 캐러밴 30날 ${tr30} · 마른 들 ${DRY.includes(name) ? 'ㅇ' : '-'} || 끔: 사람 ${offN} · 곳간 ${offFood} · 들여옴 30날 ${offImp30.toFixed(1)}`); }
// 2. 길 — 그 마을이 낀 교역로 길이 켬 ÷ 끔
out.push('## 굶어 죽은 마을이 낀 교역로 길이(날 190 · 켬 vs 끔)');
for (const i of vs) { const name = N[i]; for (const d of [150, 190, 200]) { const a = rlen(A, d, name), b = rlen(B, d, name); let n = 0, sa = 0, sb = 0, up = 0, miss = 0; const big = []; for (const k of Object.keys(b)) { if (!(k in a) || !a[k]) { miss++; continue; } if (!b[k]) continue; n++; sa += a[k]; sb += b[k]; if (a[k] > b[k] * 1.02) { up++; big.push([k, (a[k] / b[k]).toFixed(2)]); } } big.sort((x, y) => y[1] - x[1]);
  out.push(`${name} 날 ${d}: 견준 쌍 ${n} · 켬 ÷ 끔 합 ${(sa / Math.max(1, sb)).toFixed(3)} · 2 % 넘게 멀어진 쌍 ${up} · 켬에 없는 쌍 ${miss} · 큰 것 ${big.slice(0, 4).map((x) => x.join(' ×')).join(' · ')}`); } }
fs.writeFileSync('/tmp/t1982/deaths.json', JSON.stringify(deaths));
// 3. 내력
for (const w of ['농촌7', '농촌6', '임업4']) { const i = N.indexOf(w); out.push(`## ${w} 내력(켬 | 끔) — 날 · 사람 · 출생 · 굶음 · 자연사 · 전사 · 떠남 · 곳간 날치 · K(slot/prod/fuel)`);
  for (let d = 50; d <= 400; d += 50) { const f = (O) => { const r = day(O, d)[1 + i], n = r[0]; return `${n} · ${r[2]} · ${r[1]} · ${r[4]} · ${r[5]} · ${r[3]} · ${n ? (r[6] / n).toFixed(1) : '-'} · ${r[9]}/${r[10]}/${r[11]}`; }; out.push(`날 ${d}: ${f(A)} | ${f(B)}`); } }
// 들어옴(셈) = Δ사람 − Δ출생 + Δ(굶음 + 자연사 + 전사) + Δ떠남
for (const w of ['농촌7', '농촌6', '임업4']) { const i = N.indexOf(w); for (const [lab, O] of [['켬', A], ['끔', B]]) { const r = []; for (let d = 50; d <= 400; d += 50) { const p = day(O, d - 50)[1 + i], q = day(O, d)[1 + i]; const inn = (q[0] - p[0]) - (q[2] - p[2]) + ((q[1] - p[1]) + (q[4] - p[4]) + (q[5] - p[5])) + (q[3] - p[3]); r.push(`${d - 50}~${d}: 나감 ${q[3] - p[3]} · 들어옴(셈) ${inn}`); } out.push(`${w} ${lab} — ${r.join(' | ')}`); } }
// 걸어 떠남 간 곳
for (const w of ['농촌7', '농촌6', '임업4']) for (const [lab, O] of [['켬', A], ['끔', B]]) { const m = {}; let tot = 0; for (const [d, f, t] of O.walk) if (f === w) { m[t] = (m[t] | 0) + 1; tot++; } const inn = {}; let ti = 0; for (const [d, f, t] of O.walk) if (t === w) { inn[f] = (inn[f] | 0) + 1; ti++; }
  out.push(`${w} ${lab}: 걸어 나감 ${tot} → ${Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x.join(' ')).join(' · ')} || 들어옴 ${ti} ← ${Object.entries(inn).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x.join(' ')).join(' · ')}`); }
console.log(out.join('\n'));
