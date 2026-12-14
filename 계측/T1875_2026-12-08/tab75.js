// T1875 랩 다섯 해 띠 표: node tab75.js
const fs = require('fs'); const L = '/home/user/t1875/lab'; const NM = { a: 'ⓐ 끔(=0)', b: 'ⓑ 켬', m: '㉮ =0 + 가짜 숯', n: '㉯ =0 + 가짜 쌀' };
for (const S of ['1020', '7']) { const R = {}; for (const a of 'abmn') { try { R[a] = JSON.parse(fs.readFileSync(`${L}/${S}-${a === 'm' && S === '7' ? 'm2' : a}.json`)); } catch (e) {} }
  console.log(`\n### 시드 ${S}\n`); for (const a of 'abmn') if (R[a] && R[a].fake && R[a].fake.K) { const f = R[a].fake; console.log(`가짜 일 ${NM[a]}: 날 801 앞 ${f.v} ${f.key} ${f.before.toFixed(1)} 가운데 ${f.take.toFixed(1)} 뺌(야금공 ${f.sm})`); }
  console.log('\n| 해 · 팔 | 사람 | 굶어 죽음(801 ~) | 부은 청동(801 ~) | 곳간 통나무 세계 합 | 땔감 모자란 마을-날(801 ~) | 야금공 | 산 마을 |'); console.log('|---|---|---|---|---|---|---|---|');
  for (const y of [1, 3, 5]) for (const a of 'abmn') { const r = R[a]; if (!r) continue; const x = r.rows.find((z) => z.d === 800 + 365 * y); if (!x) { console.log(`| ${y} · ${NM[a]} | (아직) |`); continue; } const f = r.from;
    console.log(`| ${y} · ${NM[a]} | ${x.N} | ${x.fd - f.fd} | ${(x.bz - f.bz).toFixed(1)} | ${x.wood.toFixed(0)} | ${x.fs} | ${x.sm} | ${x.live} |`); }
  const y5 = (a) => R[a] && R[a].rows.find((z) => z.d === 800 + 365 * 5); const A = y5('a');
  if (A) { const rel = (a, k) => { const x = y5(a); if (!x) return '-'; const f = R[a].from, fa = R.a.from; const va = k === 'fd' ? A.fd - fa.fd : k === 'bz' ? A.bz - fa.bz : A[k], vx = k === 'fd' ? x.fd - f.fd : k === 'bz' ? x.bz - f.bz : x[k]; return k === 'fd' ? `${vx - va >= 0 ? '+' : ''}${vx - va}` : (vx / va).toFixed(3); };
    console.log(`\n해 5 ⓐ 대비: ` + ['b', 'm', 'n'].map((a) => `${NM[a]} 사람 ${rel(a, 'N')} · 굶어 죽음 ${rel(a, 'fd')} · 청동 ${rel(a, 'bz')} · 통나무 ${rel(a, 'wood')} · 땔감 모자람 ${rel(a, 'fs')}`).join(' / ')); } }
