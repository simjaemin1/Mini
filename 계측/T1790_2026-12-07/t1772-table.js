#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1772 표 기계 · 제품 무변)
// node scripts/t1772-table.js <S> <끔 폴더> <켬 폴더>
//   T1758 표(scripts/t1758-table.js) 곁에: ① 50날 덩이(절대 날 덩이 · 마디가 본 날만)의 마을 곳간 날치 아래 사분위(마을마다 덩이 평균 → 51 마을의 25 % 값)
//   ② 켬에서 사람이 가장 많이 는 다섯 마을(날 S 뒤 첫 날 → 끝 날)의 사람 · 곳간 날치(끝 덩이) · 출생 — 끔 ↔ 켬 ③ 하루 초(날 줄 wallMs · 가운데 · 가장 느린 날)
'use strict';
const fs = require('fs'), path = require('path');
const [S0, OFF, ON] = process.argv.slice(2); const S = +S0;
const f0 = (x, n = 0) => (x == null || !isFinite(x)) ? '—' : Number(x).toLocaleString('en-US', { maximumFractionDigits: n, minimumFractionDigits: n });
const segs = (dir, kind) => fs.readdirSync(dir).map((f) => f.match(new RegExp(`^seg-(\\d+)\\.json\\.${kind}\\.json$`))).filter(Boolean).map((m) => +m[1]).filter((s) => s >= S).sort((a, b) => a - b);
function vill(dir) {   // 이름 → { pop: Map(날 → 사람), blk: Map(덩이 → {fds, n, born}) }
  const V = {};
  for (const s of segs(dir, 't1696')) {
    const o = JSON.parse(fs.readFileSync(path.join(dir, `seg-${s}.json.t1696.json`), 'utf8'));
    for (const [nm, L] of Object.entries(o.ledger || {})) {
      const X = V[nm] || (V[nm] = { pop: new Map(), blk: new Map() });
      L.pop.forEach((p, d) => { if (p != null && d > s) X.pop.set(d, p); });
      (L.blk || []).forEach((B, b) => { if (!B) return; let n = 0; for (let d = b * 50 + 1; d <= b * 50 + 50; d++) if (d > s && L.pop[d] != null) n++; if (!n) return;
        const Y = X.blk.get(b) || { fds: 0, n: 0, born: 0 }; Y.fds += B.foodDaySum; Y.n += n; Y.born += B.born; X.blk.set(b, Y); });
    }
  }
  return V;
}
const q25 = (a) => { const b = a.filter(isFinite).sort((x, y) => x - y); if (!b.length) return null; const i = (b.length - 1) * 0.25, lo = Math.floor(i); return b[lo] + (b[Math.min(lo + 1, b.length - 1)] - b[lo]) * (i - lo); };
const A = [vill(OFF), vill(ON)];
const blocks = [...new Set(Object.values(A[1]).flatMap((X) => [...X.blk.keys()]))].sort((a, b) => a - b);
const bornRows = blocks.map((b) => [b, A.map((V) => Object.values(V).reduce((a, X) => a + ((X.blk.get(b) || {}).born || 0), 0)), Object.values(A[0])[0] && Object.values(A[0])[0].blk.get(b) ? Object.values(A[0])[0].blk.get(b).n : 0]);
const out0 = ['출생 — 마을 장부(t1696 · 덩이 · 마디 첫날 빼고 · 끔 / 켬 · 끔 본 날):', '', '| 덩이 | 출생 | 끔 본 날 |', '|---|---|---|', ...bornRows.map(([b, x, n]) => `| ${b * 50 + 1} ~ ${b * 50 + 50} | ${f0(x[0])} / ${f0(x[1])} | ${n} |`), ''];
const out = [...out0, '곳간 날치 — 마을마다 덩이 평균의 아래 사분위(51 마을 · 끔 / 켬):', '', '| 덩이(절대 날) | 본 날 | 아래 사분위 | 가운데 |', '|---|---|---|---|'];
for (const b of blocks) {
  const r = A.map((V) => { const xs = Object.values(V).map((X) => { const Y = X.blk.get(b); return Y && Y.n ? Y.fds / Y.n : NaN; }); return [q25(xs), (() => { const c = xs.filter(isFinite).sort((x, y) => x - y); return c.length ? c[(c.length - 1) >> 1] : null; })()]; });
  const nd = Object.values(A[1])[0].blk.get(b); out.push(`| ${b * 50 + 1} ~ ${b * 50 + 50} | ${nd ? nd.n : '—'} | ${f0(r[0][0], 1)} / ${f0(r[1][0], 1)} | ${f0(r[0][1], 1)} / ${f0(r[1][1], 1)} |`);
}
// 다섯 마을
const grow = (X) => { const ds = [...X.pop.keys()].sort((a, b) => a - b); return ds.length ? [X.pop.get(ds[0]), X.pop.get(ds[ds.length - 1]), ds[0], ds[ds.length - 1]] : null; };
const lastB = blocks[blocks.length - 1];
const top = Object.entries(A[1]).map(([nm, X]) => { const g = grow(X); return [nm, g ? g[1] - g[0] : -Infinity]; }).sort((a, b) => b[1] - a[1]).slice(0, 5);
out.push('', `켬에서 사람이 가장 많이 는 다섯 마을(끔 / 켬 · 사람은 마디가 본 첫날 → 끝날 · 곳간 날치는 끝 덩이 ${lastB * 50 + 1} ~ · 출생은 날 ${S + 1} 뒤 합):`, '', '| 마을 | 사람(첫 → 끝) | 곳간 날치(끝 덩이) | 출생 |', '|---|---|---|---|');
for (const [nm] of top) {
  const r = A.map((V) => { const X = V[nm]; if (!X) return null; const g = grow(X); const Y = X.blk.get(lastB); let born = 0; for (const [, B] of X.blk) born += B.born; return { g, fd: Y && Y.n ? Y.fds / Y.n : null, born }; });
  out.push(`| ${nm} | ${r.map((x) => x && x.g ? `${x.g[0]} → ${x.g[1]}` : '—').join(' / ')} | ${r.map((x) => f0(x && x.fd, 1)).join(' / ')} | ${r.map((x) => f0(x && x.born)).join(' / ')} |`);
}
console.log(out.join('\n'));
