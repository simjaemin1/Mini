// T1815 — 피커 훅 표: node tab15.js <pick.json> <from> <to> <label> [다섯 마을에 꼭 넣을 이름…]
const fs = require('fs'); const [, , F, A, B, LAB, ...MUST] = process.argv; const from = +A, to = +B;
const o = JSON.parse(fs.readFileSync(F)); const WARL = o.warLines ? o.warLines[1] : 8507, CANDL = o.candLine || 8553; const inR = (d) => d > from && d <= to;
const P = (x, n) => (100 * x / Math.max(1, n)).toFixed(1) + ' %';
console.log(`### ${LAB} · 날 ${from + 1} ~ ${to}\n`);
console.log(`훅: 부름 ${o.calls.toLocaleString()} (마디 전체) · 고친 자리 ${o.patch.length} · 오류 ${o.err || '없음'}\n`);
// 세계 줄
console.log('| 날 | 평시 목표 합 | 목표 합(위협 식 포함) | 전사 합 | 전사 ÷ 목표 | 위협 선 마을 | 전사 < 목표 마을 | 곳간 40일 넘는 마을 · 그 가운데 전사 0 |'); console.log('|---|---|---|---|---|---|---|---|');
const days = Object.keys(o.day).map(Number).filter(inR).sort((a, b) => a - b);
for (let b0 = from; b0 < to; b0 += 10) { const ds = days.filter((d) => d > b0 && d <= b0 + 10); if (!ds.length) continue; let s = [0, 0, 0, 0, 0, 0, 0];
  for (const d of ds) for (const r of Object.values(o.day[d])) { s[0] += r[2]; s[1] += r[3]; s[2] += r[1]; s[3] += r[4]; s[4] += r[1] < r[3] ? 1 : 0; if (r[5] > 40) { s[5]++; if (!r[1]) s[6]++; } }
  const n = ds.length; console.log(`| ${b0 + 1} ~ ${b0 + 10} | ${(s[0] / n).toFixed(1)} | ${(s[1] / n).toFixed(1)} | ${(s[2] / n).toFixed(1)} | ${(s[2] / s[1]).toFixed(2)} | ${(s[3] / n).toFixed(1)} | ${(s[4] / n).toFixed(1)} | ${(s[5] / n).toFixed(1)} · ${(s[6] / n).toFixed(1)} |`); }
// 전사 < 목표 마을-날을 곳간 일로(날 줄 · 피커 부름과 무관 — 모든 마을-날)
{ const b = { '10일 밑(날마다 둘 부름 · 기근 블록)': 0, '10 ~ 30일(10날에 한 번 · 기근 블록)': 0, '30 ~ 40일(21날에 한 번 · 40일 문 닫힘)': 0, '40일 넘음(21날에 한 번 · 문 열림)': 0 }; let n = 0, w0 = 0;
  for (const d of days) for (const r of Object.values(o.day[d])) { if (!(r[1] < r[3])) continue; n++; if (!r[1]) w0++; const f = r[5]; b[f < 10 ? '10일 밑(날마다 둘 부름 · 기근 블록)' : f < 30 ? '10 ~ 30일(10날에 한 번 · 기근 블록)' : f < 40 ? '30 ~ 40일(21날에 한 번 · 40일 문 닫힘)' : '40일 넘음(21날에 한 번 · 문 열림)']++; }
  console.log(`\n전사 < 목표 마을-날 ${n}(전사 0 인 날 ${w0}) 의 곳간: ` + Object.entries(b).map(([k, v]) => `${k} ${v}(${P(v, n)})`).join(' · ') + '\n'); }
// 까닭
const GL = { f: '곳간 40일 문', w: '무기 ≥ 전사 + 1', s: '자리', o: '문 열림' };
const cat = (k) => { const [c, l, j, g] = k.split(':'); const line = +l; const gg = g[0];
  if (j === 'warrior') return ['전사로 뽑힘', null];
  if (process.env.ON === '1' && o.warLines && line > o.warLines[0] && line < WARL) return ['전사 줄(옮긴 줄)을 읽고 떨어짐 — 무기 · 자리', null, gg];
  if (line < WARL) return ['앞 줄에서 돌아감', `:${line} ${j}`, gg];
  return [GL[gg] === '문 열림' ? '그 밖' : GL[gg], null, gg]; };
const byCall = {}, front = {}, frontGate = {}, byVD = {}, callers = {}; let nCall = 0, candNo = 0, candN = 0;
const vds = Object.keys(o.vd).filter((k) => inR(+k.split('|')[1]));
for (const k of vds) { const m = o.vd[k]; const loc = {};
  for (const [key, n] of Object.entries(m)) { const [c0, sub, gg] = cat(key); nCall += n; byCall[c0] = (byCall[c0] || 0) + n; loc[c0] = (loc[c0] || 0) + n; callers[key.split(':')[0]] = (callers[key.split(':')[0]] || 0) + n;
    if (sub) { front[sub] = (front[sub] || 0) + n; frontGate[GL[gg]] = (frontGate[GL[gg]] || 0) + n; }
    const g = key.split(':')[3]; if (!/c/.test(g)) candNo += n; candN += n; }
  const top = Object.entries(loc).sort((a, b) => b[1] - a[1])[0][0]; byVD[top] = (byVD[top] || 0) + 1; }
console.log(`\n전사 < 목표인 부름 ${nCall.toLocaleString()} 번 · 마을-날 ${vds.length} (부른 곳: ${Object.entries(callers).map(([a, b]) => a + ' ' + b).join(' · ')})\n`);
console.log('| 까닭 | 부름 | 몫 | 마을-날(그날 가장 많은 까닭) | 몫 |'); console.log('|---|---|---|---|---|');
for (const c of ['곳간 40일 문', '무기 ≥ 전사 + 1', '자리', '전사 줄(옮긴 줄)을 읽고 떨어짐 — 무기 · 자리', '앞 줄에서 돌아감', '그 밖', '전사로 뽑힘']) console.log(`| ${c} | ${(byCall[c] || 0).toLocaleString()} | ${P(byCall[c] || 0, nCall)} | ${byVD[c] || 0} | ${P(byVD[c] || 0, vds.length)} |`);
console.log(`\n앞 줄에서 돌아간 부름의 그 순간 전사 문: ${Object.entries(frontGate).map(([a, b]) => a + ' ' + P(b, byCall['앞 줄에서 돌아감'])).join(' · ')}`);
console.log(`값 후보 조건(교역 본 수 > 1 · 약탈률 > 0.05) 닫힘: 부름의 ${P(candNo, candN)}`);
console.log(`\n앞 줄 위 다섯: ${Object.entries(front).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a, b]) => `${a} ${b.toLocaleString()}(${P(b, byCall['앞 줄에서 돌아감'])})`).join(' · ')}\n`);
// 다섯 마을
const vs = {}; for (const d of days) for (const [n, r] of Object.entries(o.day[d])) if (r[5] > 40 && r[1] === 0) vs[n] = (vs[n] || 0) + 1;
const pick5 = [...new Set([...MUST, ...Object.entries(vs).sort((a, b) => b[1] - a[1]).map((x) => x[0])])].slice(0, 5);
console.log('곳간 40일을 넘겼는데 전사 0 인 마을 다섯(그런 날 수 · 날마다 전사 < 목표 부름이 돌아간 줄 — 줄 일 × 부름):\n');
for (const n of pick5) { const rs = days.map((d) => o.day[d][n]).filter(Boolean); const last = rs[rs.length - 1] || [];
  console.log(`- **${n}**(그런 날 ${vs[n] || 0} · 끝날 사람 ${last[0]} · 목표 ${last[3]} · 곳간 ${last[5]}일 · 무기 ${last[6]})`);
  const agg = {}; let dd = 0; for (const d of days) { const m = o.vd[n + '|' + d]; if (!m) continue; dd++; for (const [k, c] of Object.entries(m)) { const [cl, l, j, g] = k.split(':'); const kk = `${cl} :${l} ${j}${g[0] !== 'o' ? '(' + GL[g[0]] + ' 닫힘)' : '(전사 문 열림)'}`; agg[kk] = (agg[kk] || 0) + c; } }
  console.log(`  - 부름 있던 날 ${dd} · ` + Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([a, b]) => `${a} × ${b}`).join(' · '));
  const lines = []; for (const d of days) { const m = o.vd[n + '|' + d]; if (!m) continue; lines.push(`${d}: ` + Object.entries(m).map(([k, c]) => { const [cl, l, j, g] = k.split(':'); return `${cl[0]}:${l} ${j}${g[0]}×${c}`; }).join(' ')); }
  console.log('  - 날 줄: ' + (lines.length > 12 ? lines.slice(0, 6).join(' / ') + ' / … / ' + lines.slice(-4).join(' / ') : lines.join(' / '))); }
// 사건
const ev = o.ev.filter((e) => inR(e.d)); const out = ev.filter((e) => e.dir === 'out'), inn = ev.filter((e) => e.dir === 'in');
const by = (a, f) => { const m = {}; for (const e of a) { const k = f(e); m[k] = (m[k] || 0) + 1; } return Object.entries(m).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + v).join(' · '); };
console.log(`\n전사 들고 남: 들어옴 ${inn.length}(${by(inn, (e) => e.site)}) · 빠짐 ${out.length}(${by(out, (e) => e.site + '→' + e.to)})`);
for (const e of out.slice(0, 20)) console.log(`- 날 ${e.d} ${e.v}: ${e.site} → ${e.to} · 전사 ${e.W} · 목표 ${e.T} · 무기 ${e.weap} · 사람 ${e.N}${e.stack ? ' · ' + e.stack : ''}`);
console.log('');
