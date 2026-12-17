// sum74.js <obs74 live.jsonl> [마지막 닫힌 날] — 표 ㉮ 마을마다 숲 수지(읽기만)
const fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || '/tmp/t1974/flip';
const FW = require(path.join(ROOT, 'server/fell-work.js')), TR = require(path.join(ROOT, 'server/trees.js'));
const U = FW.U_WOOD;   // 단 kg
const L = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map((s) => { try { return JSON.parse(s); } catch (e) { return null; } }).filter((r) => r && r.v);
const rows = []; const seen = new Set(); for (const r of L) { if (r.closedDay < 100 || r.closedDay > 129 || seen.has(r.closedDay)) continue; seen.add(r.closedDay); rows.push(r); }
const first = L[0];   // 날 100 머리(고리 · 곳간)
const mat = (sp) => { const m = TR.matureYearsOf ? TR.matureYearsOf(sp) : null; return m > 0 ? m : 52; };
const V = {};
for (const n of Object.keys(first.v)) { const o = first.v[n]; const R = o.ring || {}; let susKg = 0;
  // 지속 몫(지금 규칙): 벤 그루는 그 종의 성목 햇수 뒤에야 다시 성목 — 서 있는 kg ÷ (성목 해 × 365) 를 종 몫으로 나눠 더한다(종별 kg 없음 → 그루 수 비례).
  const tot = Object.values(R.sp || {}).reduce((a, b) => a + b, 0) || 1; for (const sp in (R.sp || {})) susKg += (R.kg || 0) * (R.sp[sp] / tot) / (mat(sp) * 365);
  V[n] = { N: o.N, cells: R.cells || 0, trees: (R.trees || 0) + (R.sap || 0), kg: R.kg || 0, susKg, use: 0, want: 0, fuelW: 0, other: 0, n: 0, cov1: 0 }; }
for (const r of rows) for (const n in r.v) { const o = r.v[n], x = V[n]; if (!x) continue; x.n++;
  const f = o.fuel || { need: 0, straw: 0, low: 0, wood: 0 }; const fw = Math.max(0, f.need - f.straw - f.low), oth = Math.max(0, (o.use || 0) - (f.wood || 0));
  x.use += o.use || 0; x.fuelW += fw; x.other += oth; x.want += fw + oth; if (o.cov != null && o.cov < 1) x.cov1++; }
const out = []; let S = { N: 0, cells: 0, trees: 0, kg: 0, sus: 0, useKg: 0, wantKg: 0 };
for (const n in V) { const x = V[n]; if (!x.n) continue; const useKg = x.use / x.n * U, wantKg = x.want / x.n * U;
  const days = wantKg > 0 ? x.kg / wantKg : Infinity, ratio = x.susKg > 0 ? wantKg / x.susKg : Infinity;
  out.push({ n, N: x.N, ha: x.cells / 1e4, trees: x.trees, kg: x.kg, kgHa: x.cells ? x.kg / (x.cells / 1e4) : 0, useKg, wantKg, fuelKg: x.fuelW / x.n * U, otherKg: x.other / x.n * U, days, susKg: x.susKg, ratio, cov1: x.cov1 });
  S.N += x.N; S.cells += x.cells; S.trees += x.trees; S.kg += x.kg; S.sus += x.susKg; S.useKg += useKg; S.wantKg += wantKg; }
out.sort((a, b) => a.days - b.days);
const f0 = (v, d = 0) => (v === Infinity ? '∞' : Number(v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }));
const line = (o) => `| ${o.n} | ${o.N} | ${f0(o.ha, 2)} | ${f0(o.trees)} | ${f0(o.kg)} | ${f0(o.kgHa)} | ${f0(o.wantKg, 1)}(땔감 ${f0(o.fuelKg, 1)} · 그 밖 ${f0(o.otherKg, 1)}) | ${f0(o.useKg, 1)} | ${f0(o.days, 1)} | ${f0(o.susKg, 3)} | ${f0(o.ratio)} | ${o.cov1} |`;
console.log(`닫힌 날 ${rows.length}(${rows[0] && rows[0].closedDay} ~ ${rows[rows.length - 1] && rows[rows.length - 1].closedDay}) · 1단 = ${U} kg · 고리·나무는 날 100 머리\n`);
console.log('| 마을 | 사람 | 고리 넓이 ha | 고리 그루(성목 + 어린) | 고리 kg | kg/ha | 하루 바람 kg | 하루 실제 쓴 kg | 서 있는 ÷ 바람(날치) | 하루 지속 몫 kg(성목 햇수) | 바람 ÷ 지속 몫 | 땔감 < 1 날 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const o of out) console.log(line(o));
const med = out[out.length >> 1];
console.log(`\n세계 합: 사람 ${S.N} · 고리 ${f0(S.cells / 1e4, 1)} ha · 그루 ${f0(S.trees)} · ${f0(S.kg)} kg(${f0(S.kg / (S.cells / 1e4))} kg/ha) · 하루 바람 ${f0(S.wantKg)} kg(1인 ${f0(S.wantKg / S.N, 3)}) · 실제 쓴 ${f0(S.useKg)} kg · 서 있는 ÷ 바람 ${f0(S.kg / S.wantKg, 1)} 날치 · 지속 몫 ${f0(S.sus, 2)} kg/날 · 바람 ÷ 지속 몫 ${f0(S.wantKg / S.sus)}`);
console.log(`30날치 밑 마을 ${out.filter((o) => o.days < 30).length} / ${out.length} · 가운데 마을 ${med.n} ${f0(med.days, 1)} 날치 · 빠듯한 다섯 ${out.slice(0, 5).map((o) => o.n + ' ' + f0(o.days, 1)).join(' · ')} · 넉넉한 다섯 ${out.slice(-5).map((o) => o.n + ' ' + f0(o.days, 1)).join(' · ')}`);
if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify({ S, out }, null, 1));
