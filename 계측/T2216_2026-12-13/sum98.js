// sum83.js <off obs74.jsonl> <on obs83.jsonl> [<on111 obs83.jsonl>] — 고리 kg 앞뒤 · 벤 kg ↔ 바람 ↔ 곳간 · 땔감 < 1 · 빠듯한 일곱
const fs = require('fs');
const U = 3;
const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((s) => { try { return JSON.parse(s); } catch (e) { return null; } }).filter((r) => r && r.v);
const S = (f) => { const L = rd(f); const first = L[0]; const seen = new Set(); const rows = [];
  for (const r of L) { if (r.closedDay < 100 || r.closedDay > 129 || seen.has(r.closedDay)) continue; seen.add(r.closedDay); rows.push(r); }
  const last = rows[rows.length - 1]; const V = {}; let cov1 = 0, vd = 0;
  for (const n in first.v) V[n] = { N: first.v[n].N, kg0: (first.v[n].ring || {}).kg || 0, kg1: 0, tr0: (first.v[n].ring || {}).trees || 0, tr1: 0, wb: {}, cov1: 0, want: 0, nd: 0 };
  for (const n in last.v) if (V[n]) { V[n].kg1 = (last.v[n].ring || {}).kg || 0; V[n].tr1 = (last.v[n].ring || {}).trees || 0; V[n].N1 = last.v[n].N; }
  for (const r of rows) for (const n in r.v) { const o = r.v[n], x = V[n]; if (!x) continue; vd++; if (o.cov != null && o.cov < 1) { cov1++; x.cov1++; }
    const fu = o.fuel || { need: 0, straw: 0, low: 0, wood: 0 }; x.want += Math.max(0, fu.need - fu.straw - fu.low) + Math.max(0, (o.use || 0) - (fu.wood || 0)); x.nd++; x.used = (x.used || 0) + (o.use || 0) * U; }
  // 하루 장부: (마을, 날) 마다 가장 큰 값
  for (const r of L) for (const n in r.v) { const w = r.v[n].wb, x = V[n]; if (!w || !x) continue; const p = x.wb[w.day]; if (!p || (w.kg || 0) >= (p.kg || 0)) x.wb[w.day] = w; }
  let cut = 0, inU = 0, def = 0, n = 0, kg0 = 0, kg1 = 0, tr0 = 0, tr1 = 0, want = 0, used = 0;
  for (const k in V) { const x = V[k]; x.cut = 0; x.inU = 0; x.def = 0; x.n = 0; for (const d in x.wb) { const w = x.wb[d]; x.cut += w.kg || 0; x.inU += w.inU || 0; x.def += (w.def || 0) * U; x.n += w.n || 0; }
    used += x.used || 0; cut += x.cut; inU += x.inU; def += x.def; n += x.n; kg0 += x.kg0; kg1 += x.kg1; tr0 += x.tr0; tr1 += x.tr1; want += x.want / Math.max(1, x.nd) * U * rows.length; }
  const segs = []; let pv = null; for (const r of L) { if (!r.st) continue; if (pv && r.st.wood.kg < pv.st.wood.kg) segs.push(pv); pv = r; } if (pv) segs.push(pv); const walk = segs.reduce((a, r) => a + (r.st.walk.lumberjack || 0), 0);
  const zero = []; for (const k in V) if (V[k].kg0 > 0 && V[k].kg1 < 1) zero.push(k);
  return { used, walk, zero, rows: rows.length, d0: rows[0].closedDay, d1: last.closedDay, V, cov1, vd, cut, gran: inU * U, def, n, kg0, kg1, tr0, tr1, want };
};
const f0 = (v, d = 0) => Number(v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const R = process.argv.slice(2).map(S); const nm = (process.env.NM || '끔(T2174)|켬|켬 + 판정 111').split('|').slice(0, R.length);
console.log(`| | ${nm.join(' | ')} |\n|---|${nm.map(() => '---').join('|')}|`);
console.log(`| 닫힌 날 | ${R.map((r) => r.rows + `(${r.d0} ~ ${r.d1})`).join(' | ')} |`);
console.log(`| 세계 고리 kg 앞 → 뒤 | ${R.map((r) => f0(r.kg0) + ' → ' + f0(r.kg1) + ` (${f0(100 * (r.kg1 / r.kg0 - 1), 1)} %)`).join(' | ')} |`);
console.log(`| 고리 성목 그루 앞 → 뒤 | ${R.map((r) => f0(r.tr0) + ' → ' + f0(r.tr1)).join(' | ')} |`);
console.log(`| 곁일이 벤 kg(그루) | ${R.map((r) => f0(r.cut) + `(${r.n})`).join(' | ')} |`);
console.log(`| 곁일 모자람(그날 바람 − 곳간) 합 kg | ${R.map((r) => f0(r.def)).join(' | ')} |`);
console.log(`| 바람(땔감 + 그 밖) 합 kg | ${R.map((r) => f0(r.want)).join(' | ')} |`);
console.log(`| 곳간에 든 kg(세 % 앞) | ${R.map((r) => f0(r.gran)).join(' | ')} |`);
console.log(`| 벤 kg ↔ 곳간 kg 차 | ${R.map((r) => r.cut ? f0(100 * (r.gran / r.cut - 1), 2) + ' %' : '—').join(' | ')} |`);
console.log(`| 곳간에서 나간 나무 kg(쓰임) | ${R.map((r) => f0(r.used)).join(' | ')} |`);
console.log(`| 나무 곁일 걸음 나섬 | ${R.map((r) => f0(r.walk)).join(' | ')} |`);
console.log(`| 고리 0 인 마을(나무 있던 곳 중) | ${R.map((r) => r.zero.length).join(' | ')} |`);
console.log(`| 땔감 덮음 < 1 마을-날 | ${R.map((r) => f0(r.cov1) + ' / ' + f0(r.vd)).join(' | ')} |`);
const off = R[0]; const seven = Object.keys(off.V).filter((k) => off.V[k].kg0 > 0 || true).map((k) => ({ k, days: (off.V[k].want / Math.max(1, off.V[k].nd) * U) > 0 ? off.V[k].kg0 / (off.V[k].want / off.V[k].nd * U) : Infinity })).sort((a, b) => a.days - b.days);
const tight = seven.filter((x) => x.days < 30); const med = seven[seven.length >> 1];
console.log(`\n30날치 밑 ${tight.length} 마을 + 가운데 마을 ${med.k}: 고리 kg 앞 → 뒤 · 벤 kg · 땔감 < 1 날`);
console.log(`| 마을 | 날치(끔) | ${nm.join(' | ')} |\n|---|---|${nm.map(() => '---').join('|')}|`);
for (const x of tight.concat([med])) console.log(`| ${x.k} | ${f0(x.days, 1)} | ${R.map((r) => { const v = r.V[x.k]; return `${f0(v.kg0)} → ${f0(v.kg1)} · 벰 ${f0(v.cut)} · <1 ${v.cov1}`; }).join(' | ')} |`);
let half = R.map((r) => tight.filter((x) => r.V[x.k].kg0 > 0 && r.V[x.k].kg1 < r.V[x.k].kg0 / 2).length);
console.log(`\n일곱 가운데 고리가 반 넘게 준 마을: ${half.join(' · ')}`);
if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(R.map((r) => ({ ...r, V: undefined, Vs: Object.fromEntries(Object.entries(r.V).map(([k, v]) => [k, { ...v, wb: undefined }])) })), null, 1));
const halfAll = R.map((r) => Object.values(r.V).filter((v) => v.kg0 > 0 && v.kg1 < v.kg0 / 2).length);
console.log(`모든 마을 가운데 고리가 반 넘게 준 마을: ${halfAll.join(' · ')}`);
