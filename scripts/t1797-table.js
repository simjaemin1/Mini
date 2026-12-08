#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1797 표 기계 · 제품 무변)
// node scripts/t1797-table.js 이름=<판 폴더> ...   (폴더마다 seg-1130.json.{t1797,t1738,t1696}.json)
//   ① 세 마을 × 팔 30날 ② 세계 × 팔 ③ 떠난 이 나이
'use strict';
const fs = require('fs'), path = require('path');
const ARMS = process.argv.slice(2).map((a) => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; });
const f = (x, n = 0) => (x == null || !isFinite(x)) ? '없음' : Number(x).toLocaleString('en-US', { maximumFractionDigits: n, minimumFractionDigits: n });
const rd = (d, k) => { try { return JSON.parse(fs.readFileSync(path.join(d, `seg-1130.json.${k}.json`), 'utf8')); } catch (e) { return null; } };
const avg = (a) => { const b = a.filter((x) => x != null && isFinite(x)); return b.length ? b.reduce((s, x) => s + x, 0) / b.length : null; };
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((p, q) => p - q); return b.length ? b[(b.length - 1) >> 1] : null; };
const q25 = (a) => { const b = a.filter(isFinite).sort((x, y) => x - y); if (!b.length) return null; const i = (b.length - 1) * 0.25, lo = Math.floor(i); return b[lo] + (b[Math.min(lo + 1, b.length - 1)] - b[lo]) * (i - lo); };
const D = ARMS.map(([nm, d]) => ({ nm, o: rd(d, 't1797'), w: rd(d, 't1738'), L: rd(d, 't1696') }));
for (const x of D) { for (const k of Object.keys(x.o.rows)) x.o.rows[k] = x.o.rows[k].filter((r) => r.d <= 1160); x.o.leaves = x.o.leaves.filter((l) => l[0] <= 1160); x.o.world = x.o.world.filter((r) => r[0] <= 1160); }   // 날 1,131 ~ 1,160 만(마디 끝 1,161 줄 뺌)
const out = [];
const V = D[0].o.names;
for (const v of V) {
  out.push('', `${v}(날 1,131 ~ 1,160):`, '', `| 칸 | ${D.map((x) => x.nm).join(' | ')} |`, `|---|${D.map(() => '---').join('|')}|`);
  const row = (lab, g) => out.push(`| ${lab} | ${D.map((x) => { const R = x.o.rows[v]; return R ? g(R, x) : '없음'; }).join(' | ')} |`);
  row('사람 첫 → 끝', (R) => `${R[0].N} → ${R[R.length - 1].N}`);
  row('출생(사람 차 + 떠남 + 죽음)', (R) => { const a = R[0], z = R[R.length - 1]; return f((z.N - a.N) + (z.emigTot - a.emigTot) + (z.deadTot - a.deadTot)); });
  row('떠남', (R) => f(R[R.length - 1].emigTot - R[0].emigTot));
  row('죽음 · 굶어 죽음', (R) => `${R[R.length - 1].deadTot - R[0].deadTot} · ${R[R.length - 1].fdTot - R[0].fdTot}`);
  row('떠난 이 나이 가장 어린 · 가운데 · 그날 새로 난 몸 몫', (R, x) => { const L = x.o.leaves.filter((l) => l[1] === v && l[0] > R[0].d); if (!L.length) return '떠남 0'; return `${f(Math.min(...L.map((l) => l[2])), 0)} · ${f(med(L.map((l) => l[2])), 0)} · ${L.filter((l) => l[3]).length}/${L.length}`; });
  row('행복 h', (R) => f(avg(R.map((r) => r.h)), 3)); row('붐빔 부담 B', (R) => f(avg(R.map((r) => r.B)), 3)); row('출생 K', (R) => f(avg(R.map((r) => r.dp.K)), 1));
  row('늘림 dP(하루)', (R) => f(avg(R.map((r) => r.dp.dP)), 2)); row('곳간 날치', (R) => f(avg(R.map((r) => r.foodDays)), 1)); row('잘 자리', (R) => f(avg(R.map((r) => r.housing)), 1));
  row('T1641 출생 몫 _t1641B · 떠남 q* _t1641Q', (R) => R[1].t1641B == null ? '없음' : `${f(avg(R.map((r) => r.t1641B)), 2)} · ${f(avg(R.map((r) => r.t1641Q)), 2)}`);
  row('T1641 남을 때 몫 c(N) · 식량 몫 cF · 잘 곳 몫 cB · 한 사람 더 c(N+1)', (R) => !R[1].t1641 ? '없음' : ['cStay', 'cFood', 'cBed', 'cNext'].map((k) => f(avg(R.map((r) => r.t1641 && r.t1641[k])), 3)).join(' · '));
  row('T1641 식량 자리 채움 cntF ÷ capF · 침상', (R) => !R[1].t1641 ? '없음' : `${f(avg(R.map((r) => r.t1641 && r.t1641.cntF)), 0)} ÷ ${f(avg(R.map((r) => r.t1641 && r.t1641.capF)), 0)} · ${f(avg(R.map((r) => r.t1641 && r.t1641.beds)), 1)}`);
}
out.push('', '세계(날 1,131 ~ 1,160 · 날 줄 t1738 + 떠남 날 줄 t1797):', '', `| 칸 | ${D.map((x) => x.nm).join(' | ')} |`, `|---|${D.map(() => '---').join('|')}|`);
const W = (lab, g) => out.push(`| ${lab} | ${D.map((x) => { try { return g(x); } catch (e) { return '없음'; } }).join(' | ')} |`);
const rowsOf = (x) => x.w.rows.map((r) => Object.fromEntries(x.w.cols.map((c, i) => [c, r[i]])));
W('사람 날 1,131 → 1,160', (x) => { const R = rowsOf(x); const a = R.find((r) => r.d === 1131), z = R.find((r) => r.d === 1160); return `${f(a.pop)} → ${f(z.pop)}`; });
W('출생(날 줄 새로 본 몸 · 떠난 새 몸은 닿은 마을에서 셈)', (x) => f(rowsOf(x).filter((r) => r.d > 1131 && r.d <= 1160).reduce((s, r) => s + (r.born || 0), 0)));
W('떠남', (x) => { const R = rowsOf(x); return f(R.find((r) => r.d === 1160).emigTot - R.find((r) => r.d === 1131).emigTot); });
W('굶어 죽음', (x) => { const R = rowsOf(x); return f(R.find((r) => r.d === 1160).fdTot - R.find((r) => r.d === 1131).fdTot); });
W('굶는 마을-날', (x) => f(rowsOf(x).filter((r) => r.d > 1131 && r.d <= 1160).reduce((s, r) => s + r.starveV, 0)));
W('하루 1/10 넘게 떠난 마을-날', (x) => f(x.o.world.filter((r) => r[0] > 1131 && r[0] <= 1160).reduce((s, r) => s + r[2], 0)));
W('하루 가장 큰 떠남(마을 · 날)', (x) => { let b = null; for (const r of x.o.world) if (r[0] > 1131 && r[0] <= 1160 && (!b || r[3] > b[3])) b = r; return b && b[3] ? `${b[3]}(${b[4]} · ${b[0]})` : '0'; });
W('떠남이 있던 마을 수(날 평균 · 30날 안 다른 마을)', (x) => { const R = x.o.world.filter((r) => r[0] > 1131 && r[0] <= 1160); const names = new Set(x.o.leaves.filter((l) => l[0] > 1131).map((l) => l[1])); return `${f(avg(R.map((r) => r[1])), 2)} · ${names.size}`; });
W('땔감 모자란 마을-날', (x) => f(rowsOf(x).filter((r) => r.d > 1131 && r.d <= 1160).reduce((s, r) => s + r.fuelShortV, 0)));
W('곳간 날치 세계 · 마을 아래 사분위(장부 덩이 평균)', (x) => { const R = rowsOf(x).filter((r) => r.d > 1131 && r.d <= 1160); const per = Object.values(x.L.ledger).map((L) => { let s = 0, n = 0; (L.blk || []).forEach((B, b) => { if (!B) return; let k = 0; for (let d = b * 50 + 1; d <= b * 50 + 50; d++) if (d > 1131 && d <= 1161 && L.pop[d] != null) k++; if (k) { s += B.foodDaySum; n += k; } }); return n ? s / n : NaN; }); return `${f(avg(R.map((r) => r.foodDays)), 1)} · ${f(q25(per), 1)}`; });
W('떠난 이 가운데 그날 새로 난 몸', (x) => { const L = x.o.leaves.filter((l) => l[0] > 1131); return L.length ? `${L.filter((l) => l[3]).length}/${L.length}` : '떠남 0'; });
console.log(out.join('\n'));
