// (@regress 없음 — 표 스크립트 · T1770 할 일 2 ⓑ · 3) t1770-table 의 rows.json 에서 마을마다 꺾임 날 · 철 앞뒤 원천 평균
// 쓰는 법: node scripts/t1770-cuts.js <계측 폴더>
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2], J = JSON.parse(fs.readFileSync(path.join(D, 'rows.json'), 'utf8'));
const R2 = (x) => Math.round(x * 100) / 100;
const out = {}, L = [];
L.push('| 마을 | 곳간 0 첫날 | 실제 흐름 ÷ N 7날 평균 < 1 줄기 첫날 | 몫 < 1 첫날 | 흐름 꺾임 → 몫 꺾임 | 곳간 0 → 몫 꺾임 | 겨울 첫날 H | 가을 끝 15날(260 ~ 274) 곡식 · 물고기 · 사냥 · 채집 ÷ N | 겨울 첫 15날(276 ~ 290) | 곳간 0 ~ 몫 꺾임 사이 실제 흐름 ÷ N · 몫이 읽은 흐름(EMA + 들여옴 EMA) ÷ N 평균 |', '|---|---|---|---|---|---|---|---|---|---|');
for (const [v, o] of Object.entries(J.vil)) {
  const rs = o.rows, by = new Map(rs.map((r) => [r.d, r]));
  const m7 = (d) => { let s = 0, n = 0; for (let k = d - 6; k <= d; k++) { const r = by.get(k); if (r && r.inN != null) { s += r.inN; n++; } } return n ? s / n : null; };
  let dIn = null; if (o.d0 != null) { let d = o.d0; while (by.get(d - 1) && m7(d - 1) != null && m7(d - 1) < 1) d--; dIn = m7(o.d0) < 1 ? d : null; }
  const mean = (a, b, k) => { let s = 0, n = 0; for (let d = a; d <= b; d++) { const r = by.get(d); if (r && r[k] != null) { s += r[k]; n++; } } return n ? R2(s / n) : null; };
  const src = (a, b) => ['grain', 'fish', 'hunt', 'forage'].map((k) => mean(a, b, k)).join(' · ');
  let a1 = 0, a2 = 0, n = 0; if (o.d0 != null && o.dc != null) for (let d = Math.min(o.d0, o.dc); d < Math.max(o.d0, o.dc); d++) { const r = by.get(d); if (r) { a1 += r.inN; a2 += (r.Pema || 0) + (r.Imp || 0); n++; } }
  const H0 = (by.get(276) || {}).H;
  out[v] = { d0: o.d0, dIn, dc: o.dc, lagIn: dIn != null && o.dc != null ? o.dc - dIn : null, lag0: o.d0 != null && o.dc != null ? o.dc - o.d0 : null, H0, aut: src(260, 274), win: src(276, 290), flow: n ? [R2(a1 / n), R2(a2 / n)] : null };
  const x = out[v];
  L.push(`| ${v} | ${x.d0} | ${x.dIn} | ${x.dc} | ${x.lagIn} | ${x.lag0} | ${x.H0} | ${x.aut} | ${x.win} | ${x.flow ? x.flow.join(' · ') : '—'} |`);
}
const med = (a) => { const b = a.filter((x) => x != null).sort((p, q) => p - q); return b.length ? b[Math.floor(b.length / 2)] : null; };
L.push('', `가운데: 흐름 꺾임 → 몫 꺾임 ${med(Object.values(out).map((x) => x.lagIn))}날 · 곳간 0 → 몫 꺾임 ${med(Object.values(out).map((x) => x.lag0))}날`);
fs.writeFileSync(path.join(D, 'cuts.md'), L.join('\n') + '\n'); fs.writeFileSync(path.join(D, 'cuts.json'), JSON.stringify(out));
console.log(L.join('\n'));
