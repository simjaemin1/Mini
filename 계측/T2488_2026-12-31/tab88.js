// [T2488] sim88.js 표 — node tab88.js <철> <조각 jsonl> …
'use strict';
const med = (l) => { l = l.slice().sort((a, b) => a - b); return l.length ? l[l.length >> 1] : NaN; }, m1 = (s) => (s / 60).toFixed(1);
exports.tab = (R, season, K) => {
  const both = R.filter((r) => K.every((k) => r[k].why === '지음'));
  for (const [nm, f] of [['모두', () => true], ['갈대 100걸음 밖', (r) => r.reed > 100]]) { const b = both.filter(f); if (!b.length) continue;
    for (const k of K) { const A = R.filter(f).map((r) => r[k]), o = {}; for (const r of A) if (r.why !== '지음') o[r.why] = (o[r.why] | 0) + 1; const S = (q) => b.reduce((a, r) => a + r[k][q], 0) / b.length, n = (q) => `${A.filter((r) => r[q] > 0).length}(${A.reduce((a, r) => a + (r[q] | 0), 0)})`;
      console.log(`| ${season} | ${nm} | ${k} | ${A.length - Object.values(o).reduce((a, x) => a + x, 0)} ÷ ${A.length} | ${Object.entries(o).map((z) => z.join(' ')).join(' · ') || '-'} | ${m1(med(b.map((r) => r[k].sec)))} · ${m1(S('sec'))} | ${m1(S('slow'))} | ${m1(S('lost'))} | ${S('drops').toFixed(1)} | ${n('loss')} | ${n('redo')} | ${n('turn')} | ${Math.min(...A.map((r) => r.low || 99)).toFixed(0)} |`); }
    if (K.length > 1) { const d = b.map((r) => r[K[1]].sec - r[K[0]].sec); console.log(`  ${season} ${nm}: 빨라진 손님 ${d.filter((x) => x < -5).length} · 느려진 손님 ${d.filter((x) => x > 5).length}(가장 크게 ${Math.max(...d).toFixed(0)}초) · 되돌이가 는 손님 ${R.filter((r) => f(r) && ['loss', 'redo', 'turn'].some((q) => (r[K[1]][q] | 0) > (r[K[0]][q] | 0))).length}`); } } };
exports.head = '| 철 | 손님 | 코드 | 지음 | 그 밖 | 집까지 분(가운데 · 평균) | 25 kg 넘게 걸은 분 | 짐에 잃은 분 | 내려놓기 | 둔 것을 또 캠 | 주운 것을 도로 놓음 | 덜러 되돌아감 | 낮은 물 |\n|' + ' --- |'.repeat(13);
if (require.main === module) { const [s, ...f] = process.argv.slice(2), R = [].concat(...f.map((x) => require('fs').readFileSync(x, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)))), K = Object.keys(R[0]).filter((k) => R[0][k] && R[0][k].why); if (!process.env.NOHEAD) console.log(exports.head); exports.tab(R, s, K); }
