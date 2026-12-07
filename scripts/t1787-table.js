#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1787 표 기계 · 제품 무변)
// node scripts/t1787-table.js <S> <폴더>...   (폴더들의 seg-*.json.t1696.json(마을 장부) + .t1738.json(vfuel) 를 날 차례로 이음 · 날 S 뒤만)
//   ① 덩이별 출생(장부) · 떠남(장부 cum[3] 누계 차) · 곳간 날치 아래 사분위 · 가운데
//   ② 덩이마다 떠남이 가장 많은 다섯 마을: 떠남 · 같은 덩이 출생 · 사람(덩이 끝) · 곳간 날치 · 땔감 모자란 날 · 굶은 날
//   (날 852 까지의 누계는 T1758 FR seg-730 장부를 첫 폴더로 줌)
//   ★cum 은 마을 평생 누계(재시작에도 남음) · 마디 첫 덩이의 cum0 은 0 이라 안 쓴다 — 덩이 b 떠남 = (덩이 b 마지막 cum) − (덩이 b−1 마지막 cum)
'use strict';
const fs = require('fs'), path = require('path');
const [S0, ...DIRS] = process.argv.slice(2); const S = +S0;
const f0 = (x, n = 0) => (x == null || !isFinite(x)) ? '없음' : Number(x).toLocaleString('en-US', { maximumFractionDigits: n, minimumFractionDigits: n });
const segs = [];
for (const dir of DIRS) for (const f of fs.readdirSync(dir)) { const m = f.match(/^seg-(\d+)\.json\.t1696\.json$/); if (m) segs.push([+m[1], dir]); }
segs.sort((a, b) => a[0] - b[0]);
const V = {};   // 이름 → { blk: Map(b → {born, starveD, fds, n, cum, pop, popD, fuel}) }
for (const [s, dir] of segs) {
  const o = JSON.parse(fs.readFileSync(path.join(dir, `seg-${s}.json.t1696.json`), 'utf8'));
  let vf = null; try { vf = JSON.parse(fs.readFileSync(path.join(dir, `seg-${s}.json.t1738.json`), 'utf8')).vfuel || null; } catch (_) {}
  for (const [nm, L] of Object.entries(o.ledger || {})) {
    const X = V[nm] || (V[nm] = { blk: new Map() });
    (L.blk || []).forEach((B, b) => { if (!B) return;
      const Y = X.blk.get(b) || { born: 0, starveD: 0, fds: 0, n: 0, cum: null, pop: null, popD: -1, fuel: null };
      let n = 0; for (let d = b * 50 + 1; d <= b * 50 + 50; d++) if (d > Math.max(s, S) && L.pop[d] != null) { n++; if (d > Y.popD) { Y.popD = d; Y.pop = L.pop[d]; } }
      Y.cum = B.cum;   // 마디 차례로 덮음 = 덩이 마지막 값
      if (n && b * 50 + 50 > S) { Y.born += B.born; Y.starveD += B.starveD; Y.fds += B.foodDaySum; Y.n += n; }
      if (vf) { const fv = (vf[nm] || {})[b] || 0; Y.fuel = (Y.fuel || 0) + fv; Y.fuelSeen = true; }
      X.blk.set(b, Y); });
  }
}
const blocks = [...new Set(Object.values(V).flatMap((X) => [...X.blk.keys()]))].sort((a, b) => a - b).filter((b) => b * 50 + 50 > S);
const emig = (X, b) => { const a = X.blk.get(b), p = X.blk.get(b - 1); if (!a || !a.cum) return null; return a.cum[3] - (p && p.cum ? p.cum[3] : a.cum[3]); };
const q = (a, r) => { const c = a.filter(isFinite).sort((x, y) => x - y); if (!c.length) return null; const i = (c.length - 1) * r, lo = Math.floor(i); return c[lo] + (c[Math.min(lo + 1, c.length - 1)] - c[lo]) * (i - lo); };
const out = ['덩이별(마을 장부 · 날 ' + S + ' 뒤만):', '', '| 덩이 | 본 날 | 출생 | 떠남 | 곳간 날치 아래 사분위 | 가운데 | 굶은 마을-날 |', '|---|---|---|---|---|---|---|'];
for (const b of blocks) {
  const Xs = Object.values(V); const fd = Xs.map((X) => { const Y = X.blk.get(b); return Y && Y.n ? Y.fds / Y.n : NaN; });
  const nd = Math.max(...Xs.map((X) => (X.blk.get(b) || {}).n || 0));
  const sum = (k) => Xs.reduce((a, X) => a + ((X.blk.get(b) || {})[k] || 0), 0);
  const em = Xs.reduce((a, X) => a + (emig(X, b) || 0), 0);
  out.push(`| ${b * 50 + 1} ~ ${b * 50 + 50} | ${nd} | ${f0(sum('born'))} | ${f0(em)} | ${f0(q(fd, 0.25), 1)} | ${f0(q(fd, 0.5), 1)} | ${f0(sum('starveD'))} |`);
}
for (const b of blocks) {
  const top = Object.entries(V).map(([nm, X]) => [nm, emig(X, b) || 0]).filter((r) => r[1] > 0).sort((a, b2) => b2[1] - a[1]).slice(0, 5);
  out.push('', `덩이 ${b * 50 + 1} ~ ${b * 50 + 50} 떠남이 가장 많은 다섯 마을:`, '', '| 마을 | 떠남 | 같은 덩이 출생 | 사람(덩이 끝) | 곳간 날치 | 땔감 모자란 날 | 굶은 날 |', '|---|---|---|---|---|---|---|');
  if (!top.length) out.push('| (떠남 0) | | | | | | |');
  for (const [nm, e] of top) { const Y = V[nm].blk.get(b);
    out.push(`| ${nm} | ${e} | ${f0(Y.born)} | ${f0(Y.pop)} | ${f0(Y.n ? Y.fds / Y.n : null, 1)} | ${Y.fuelSeen ? f0(Y.fuel) : '없음'} | ${f0(Y.starveD)} |`); }
}
console.log(out.join('\n'));
