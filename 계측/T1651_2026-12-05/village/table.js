// node table.js <t1651-*.json> — 직업 × 길 표(곳간 든 양) · 순간 이동 몫. 읽기만.
const r = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const TELE = new Set(['handsIn', 'daily']);           // 손이 어디 있든 곳간에 든다(경계 손 일괄 · 하루 손 비우기)
const ABS = new Set(['huntIn', 'headless']);           // 몸이 안 걷는 장부 입고(사냥) · 몸 없는 수확
const agg = {};                                         // job -> cat -> {n,units,kg,fe,dsum,dn,dmax,bk}
const days = Object.keys(r.d).map(Number).sort((a, b) => a - b);
const lo = +(process.env.FROM || 1), hi = +(process.env.TO || 1e9);
for (const d of days) { if (d < lo || d > hi) continue; for (const j in r.d[d]) for (const c in r.d[d][j]) { const x = r.d[d][j][c]; const a = ((agg[j] = agg[j] || {})[c] = (agg[j][c] || { n: 0, units: 0, kg: 0, fe: 0, su: 0, dsum: 0, dn: 0, dmax: 0, bk: [0, 0, 0, 0, 0] })); for (const k of ['n', 'units', 'kg', 'fe', 'su', 'dsum', 'dn']) a[k] += x[k]; a.dmax = Math.max(a.dmax, x.dmax); x.bk.forEach((v, i) => a.bk[i] += v); } }
const cats = ['normal', 'duskWalk', 'handsIn', 'daily', 'huntIn', 'headless'];
const f = (v, n = 1) => (+v).toFixed(n);
const out = [];
out.push(`날 ${lo}..${Math.min(hi, days[days.length - 1])} · 태그 ${r.tag} · 마지막 날 ${r.lastDay}`);
out.push('| 직업 | 길 | 건수 | 낱개 | kg | 식량환산 | 곳간 낱개 su | 평균 거리 m | 최대 m |'); out.push('|---|---|--:|--:|--:|--:|--:|--:|--:|');
const tot = { all: { kg: 0, fe: 0, su: 0, units: 0 }, tele: { kg: 0, fe: 0, su: 0, units: 0 } };
const per = {};
for (const j of Object.keys(agg).sort()) for (const c of cats) { const a = agg[j][c]; if (!a) continue;
  out.push(`| ${j} | ${c} | ${a.n} | ${f(a.units)} | ${f(a.kg)} | ${f(a.fe)} | ${f(a.su, 2)} | ${a.dn ? f(a.dsum / a.dn, 1) : '-'} | ${a.dn ? f(a.dmax, 0) : '-'} |`);
  const p = per[j] = per[j] || { all: { kg: 0, fe: 0, su: 0 }, tele: { kg: 0, fe: 0, su: 0 }, abs: { kg: 0, fe: 0, su: 0 }, dkg: 0, dn: 0 };
  for (const m of ['kg', 'fe', 'su']) { p.all[m] += a[m]; if (TELE.has(c)) p.tele[m] += a[m]; if (ABS.has(c)) p.abs[m] += a[m]; tot.all[m] += a[m]; if (TELE.has(c)) tot.tele[m] += a[m]; }
  if (TELE.has(c)) { p.dkg += a.dsum; p.dn += a.dn; } }
out.push('', '| 직업 | 순간 이동 몫 kg | 순간 이동 몫 식량환산 | 순간 이동 몫 곳간 낱개 | 장부 입고 몫(사냥 · 몸 없음) 식량환산 | 순간 이동 때 평균 거리 m |', '|---|--:|--:|--:|--:|--:|');
for (const j of Object.keys(per).sort()) { const p = per[j]; const s = (a, b) => (b > 0 ? f(100 * a / b, 1) + ' %' : '-');
  out.push(`| ${j} | ${s(p.tele.kg, p.all.kg)} | ${s(p.tele.fe, p.all.fe)} | ${s(p.tele.su, p.all.su)} | ${s(p.abs.fe, p.all.fe)} | ${p.dn ? f(p.dkg / p.dn, 1) : '-'} |`); }
const s = (a, b) => (b > 0 ? f(100 * a / b, 2) + ' %' : '-');
out.push('', `마을 전체: 순간 이동 몫 kg ${s(tot.tele.kg, tot.all.kg)} · 식량환산 ${s(tot.tele.fe, tot.all.fe)} · 곳간 낱개 ${s(tot.tele.su, tot.all.su)}  (분모 = 몸 손 길 + 장부 입고 합 — 몸 없는 econ 수식 산출은 안 센다)`);
out.push('sig(normal · duskWalk 스택):', JSON.stringify(r.sig));
console.log(out.join('\n'));
