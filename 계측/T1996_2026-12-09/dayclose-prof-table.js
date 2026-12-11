'use strict';
// ★[T1996 덧] dayclose-prof.cjs 결과 → 날 마감 원자 저장 구간 표 + 저장 앞 큰 틈의 정체(프로파일 표본 · 파일:줄)
// 쓰기: node 계측/T1996_2026-12-09/dayclose-prof-table.js <판 폴더>/dcprof
const fs = require('fs'), path = require('path');
const D = process.argv[2]; const J = JSON.parse(fs.readFileSync(path.join(D, 'dc.json'), 'utf8'));
const P = JSON.parse(fs.readFileSync(path.join(D, 'dc.cpuprofile'), 'utf8'));
const M = J.marks; const iF = M.map((m) => m[0]).lastIndexOf('f');
const pick = (t) => { for (let i = iF; i >= 0; i--) if (M[i][0] === t) return M[i][1]; return null; };
const T = {}; for (const t of 'abcdef') T[t] = pick(t); T.h = M.slice(iF).find((m) => m[0] === 'h')?.[1]; T.i = M.slice(iF).find((m) => m[0] === 'i')?.[1];
const mb = M.slice(iF).find((m) => String(m[0]).startsWith('mb:')); const [, metaB, rowB] = mb ? mb[0].split(':').map(Number) : [];
const ms = (a, b) => (T[a] != null && T[b] != null ? ((T[b] - T[a]) / 1000).toFixed(0) : '?');
console.log(`== 날 마감 원자 저장 한 번(날 ${J.day0} → ${J.day0 + 1}) · 행 ${(rowB / 1e6).toFixed(1)} MB · 메타 ${(metaB / 1e6).toFixed(1)} MB`);
console.log(`  전쟁 실시간 snapshotRuntime     ${ms('a', 'b')} ms`);
console.log(`  맥락(_t1340Ctx) · 들머리        ${ms('b', 'c')} ms`);
console.log(`  행 직렬화(serializeEcon × 마을)  ${ms('c', 'd')} ms`);
console.log(`  메타 직렬화(_t728Meta)           ${ms('d', 'e')} ms`);
console.log(`  DB 트랜잭션 쓰기(saveVillagesAndMeta) ${ms('e', 'f')} ms`);
console.log(`  뒤(표지 · _warSnapStored)        ${ms('f', 'h')} ms`);
console.log(`  _t1903Absorb                     ${ms('h', 'i')} ms`);
console.log(`  합(a → i)                        ${ms('a', 'i')} ms`);
// 프로파일 시각
const nodes = new Map(P.nodes.map((n) => [n.id, n])); const parent = new Map(); for (const n of P.nodes) for (const c of (n.children || [])) parent.set(c, n.id);
const ts = []; let t = P.startTime; for (const d of P.timeDeltas) { t += d; ts.push(t); }
const p0 = M.find((m) => m[0] === 'prof0'); console.log(`  (시계 맞춤: 프로파일 시작 ${P.startTime} · 표지 prof0 ${p0 && p0[1]} · 차 ${p0 ? ((p0[1] - P.startTime) / 1000).toFixed(1) : '?'} ms)`);
const fr = (n) => { const c = n.callFrame; const f = String(c.url || '').replace(/^.*[\\/](server|sim|scripts)[\\/]/, '$1/'); return `${c.functionName || '(익명)'} (${f}:${c.lineNumber + 1})`; };
const stackOf = (id) => { const a = []; let x = id; while (x != null) { a.push(nodes.get(x)); x = parent.get(x); } return a; };   // 꼭대기 → 뿌리
function window(a, b, title) {
  const self = new Map(), incl = new Map(); let n = 0;
  for (let i = 0; i < P.samples.length; i++) { if (ts[i] < a || ts[i] > b) continue; n++;
    const st = stackOf(P.samples[i]); const top = st[0]; const k = fr(top); self.set(k, (self.get(k) || 0) + 1);
    const seen = new Set(); for (const x of st) { if (!/(server|sim)[\\/]/.test(x.callFrame.url || '')) continue; const kk = fr(x); if (seen.has(kk)) continue; seen.add(kk); incl.set(kk, (incl.get(kk) || 0) + 1); } }
  console.log(`\n-- ${title} · ${((b - a) / 1000).toFixed(0)} ms · 표본 ${n}`);
  console.log('  자기 시간 상위:'); for (const [k, v] of [...self].sort((x, y) => y[1] - x[1]).slice(0, 8)) console.log(`    ${v}  ${k}`);
  console.log('  포함 시간 상위(server · sim 틀):'); for (const [k, v] of [...incl].sort((x, y) => y[1] - x[1]).slice(0, 14)) console.log(`    ${v}  ${k}`);
}
const G = J.gaps.filter((g) => g[1] > P.startTime).map((g) => [g[0], g[1], (g[1] - g[0]) / 1000]);
console.log(`\n  고리 틈 60 ms+ (프로파일 안): ${G.map((g) => `${g[2].toFixed(0)}ms@${((g[0] - T.a) / 1000).toFixed(0)}ms`).join(' · ')}  (@ = 저장 머리 a 기준)`);
for (const g of G.filter((g) => g[2] > 300).sort((x, y) => y[2] - x[2]).slice(0, 3)) window(g[0], g[1], `틈 ${g[2].toFixed(0)} ms @${((g[0] - T.a) / 1000).toFixed(0)} ms`);
