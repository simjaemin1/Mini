// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1796 할 일 2 ~ 4) 판 폴더 여럿(probe · leave74 · food70 · arr)을 100날 덩이로 센다
// 쓰는 법: node scripts/t1796-table.js <내보낼 폴더> <꼬리표=판 폴더[@마지막 날]> …
//   덩이 칸: 사람(덩이 끝 날 pop2 합) · 출생 · 굶어 죽음(식 fdel + 빚 fdd) · 굶는 마을-날(food70 못 먹은 몫 gap > 0 또는 빚 진 사람 dn > 0) · 떠남 합 ·
//     큰 날(N > 1 · 떠남 > N/10 — t1694-run-table 과 같은 셈) · 하루 가장 큰 떠남 · 떠남 30 넘는 마을-날 · 빈 마을(덩이 끝 pop2 0) ·
//     곳간 날치 아래 사분위(leave74 F ÷ N · 덩이 안 마을-날) · 떠난 사람이 간 곳의 곳간 날치(arr 닿은 날 받는 마을 F ÷ N 가운데)
//   출생이 먼저 멎나: 떠남 > 0 인 마을-날마다 그 앞 30날(d − 30 ~ d − 1) 그 마을 출생 수 → 0 / 1 ~ 2 / 3 넘음(마을-날 몫 · 사람 몫)
//   함께 많은 다섯: 마을 × 100날 덩이에서 min(출생, 떠남) 위 다섯 — 출생 · 떠남 · 곳간 날치 가운데 · 떠난 날 민 항(leave74 cF ≤ cB = 식량 몫 · 아니면 잘 곳 몫)
//   겨울 여섯 마을(T1770 여섯): 창 [275, 400] · [640, 765] 안 첫날 — 곳간 0(food70 F0 < 1) · 몫 < 1(leave74 cN) · 그 사이(몫 − 곳간) · 창 안 떠남 · 굶어 죽음
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [OUTD, ...ARGS] = process.argv.slice(2);
const gz = (d, f) => { try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(d, f)))); } catch (e) { return null; } };
const R2 = (x) => x == null || !isFinite(x) ? null : Math.round(x * 100) / 100;
const q = (a, p) => { const s = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : null; };
const SIX = ['광산5', '농촌11', '농촌17', '어촌8', '광산6', '농촌10'];
const WIN = [[275, 400], [640, 765]];
const res = {};
for (const a of ARGS) {
  const [tag, dd] = a.split('='), [dir, cutS] = dd.split('@'), CUT = cutS ? +cutS : Infinity;   // `판 폴더@날` = 그 날까지만(두 판을 같은 날에서 견줄 때)
  const P = gz(dir, 'probe.json.gz'), ci = Object.fromEntries(P.cols.map((c, i) => [c, i]));
  P.rows = P.rows.filter((r) => r[ci.d] <= CUT);
  const L = gz(dir, 'leave74.json.gz'), F = gz(dir, 'food70.json.gz'), A = gz(dir, 'arr.json.gz');
  const lv = new Map(); if (L) for (const r of L.rows) lv.set(r.v + '|' + r.d, r);
  const fd = new Map(); if (F) for (const r of F.rows) fd.set(r.v + '|' + r.d, r);
  const byV = {}; for (const r of P.rows) { const v = P.names[r[ci.v]]; (byV[v] || (byV[v] = [])).push(r); }
  for (const k in byV) byV[k].sort((x, y) => x[ci.d] - y[ci.d]);
  const last = Math.max(...P.rows.map((r) => r[ci.d]));
  const blocks = []; for (let lo = 1; lo <= last; lo += 100) blocks.push([lo, Math.min(last, lo + 99)]);
  const B = blocks.map(([lo, hi]) => {
    const t = { lo, hi, pop: 0, born: 0, starve: 0, hungry: 0, out: 0, big: 0, bigOut: 0, max: 0, out30: 0, empty: 0, fq: [], dest: [] };
    for (const [v, rows] of Object.entries(byV)) for (const r of rows) {
      const d = r[ci.d]; if (d < lo || d > hi) continue;
      const out = r[ci.out] || 0, N = r[ci.N];
      t.born += r[ci.born] || 0; t.starve += (r[ci.fdel] || 0) + (r[ci.fdd] || 0); t.out += out;
      if (out > t.max) t.max = out; if (N > 1 && out > N / 10) { t.big++; t.bigOut += out; } if (out > 30) t.out30++;
      const f = fd.get(v + '|' + d); if (f && (f.gap > 0 || f.dn > 0)) t.hungry++;
      const l = lv.get(v + '|' + d); if (l && l.N > 0) t.fq.push(l.F / l.N);
      if (d === hi) { t.pop += r[ci.pop2] || 0; if (!(r[ci.pop2] > 0)) t.empty++; }
    }
    if (A) for (const r of A.rows) if (r[0] <= CUT && r[0] >= lo && r[0] <= hi) { const l = lv.get(r[2] + '|' + r[0]); if (l && l.N > 0) t.dest.push(l.F / l.N); }
    t.fq25 = R2(q(t.fq, 0.25)); t.destMed = R2(q(t.dest, 0.5)); t.destN = t.dest.length; delete t.fq; delete t.dest;
    return t;
  });
  // 출생이 먼저 멎나
  const pre = { vd: [0, 0, 0], ppl: [0, 0, 0] };
  for (const [v, rows] of Object.entries(byV)) {
    const born = new Map(rows.map((r) => [r[ci.d], r[ci.born] || 0]));
    for (const r of rows) {
      const out = r[ci.out] || 0; if (!(out > 0)) continue;
      let b = 0; for (let d = r[ci.d] - 30; d < r[ci.d]; d++) b += born.get(d) || 0;
      const k = b === 0 ? 0 : b <= 2 ? 1 : 2; pre.vd[k]++; pre.ppl[k] += out;
    }
  }
  const sh = (a) => { const s = a[0] + a[1] + a[2]; return s ? a.map((x) => R2((100 * x) / s)) : [null, null, null]; };
  pre.vdPct = sh(pre.vd); pre.pplPct = sh(pre.ppl);
  // 함께 많은 다섯
  const both = [];
  for (const [v, rows] of Object.entries(byV)) for (const [lo, hi] of blocks) {
    let b = 0, o = 0, food = 0, bed = 0; const fq = [];
    for (const r of rows) { const d = r[ci.d]; if (d < lo || d > hi) continue; b += r[ci.born] || 0; o += r[ci.out] || 0; const l = lv.get(v + '|' + d); if (l && l.N > 0) fq.push(l.F / l.N); if ((r[ci.out] || 0) > 0 && l) { if ((l.cF ?? 9) <= (l.cB ?? 9)) food += r[ci.out]; else bed += r[ci.out]; } }
    if (b > 0 && o > 0) both.push({ v, blk: lo + '-' + hi, born: b, out: o, fq: R2(q(fq, 0.5)), food, bed });
  }
  both.sort((x, y) => Math.min(y.born, y.out) - Math.min(x.born, x.out) || (y.born + y.out) - (x.born + x.out));
  // 겨울 여섯 마을
  const win = {};
  for (const v of SIX) {
    win[v] = WIN.map(([lo, hi]) => {
      if (lo > last) return null;
      const rows = (byV[v] || []).filter((r) => r[ci.d] >= lo && r[ci.d] <= hi);
      let d0 = null, dc = null, out = 0, st = 0;
      for (const r of rows) { const d = r[ci.d]; const f = fd.get(v + '|' + d), l = lv.get(v + '|' + d);
        if (d0 == null && f && f.F0 < 1) d0 = d; if (dc == null && l && l.cN != null && l.cN < 1) dc = d; out += r[ci.out] || 0; st += (r[ci.fdel] || 0) + (r[ci.fdd] || 0); }
      const end = rows.length ? rows[rows.length - 1][ci.pop2] : null;
      return { d0, dc, lag: d0 != null && dc != null ? dc - d0 : null, out, st, end };
    });
  }
  res[tag] = { last, blocks: B, pre, both: both.slice(0, 5), win };
}
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'tables.json'), JSON.stringify(res, null, 1));
const M = ['# T1796 표 — 원식 ↔ Ⓑ · 100날 덩이(시드 1020 · 시드 7)', ''];
M.push('| 판 | 날 | 사람(끝) | 출생 | 굶어 죽음 | 굶는 마을-날 | 떠남 | 큰 날(명) | 가장 큰 떠남 | 떠남 30 넘는 마을-날 | 빈 마을 | 곳간 날치 아래 사분위 | 간 곳 곳간 날치(닿음) |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [tag, r] of Object.entries(res)) for (const t of r.blocks) M.push(`| ${tag} | ${t.lo}-${t.hi} | ${t.pop} | ${t.born} | ${t.starve} | ${t.hungry} | ${t.out} | ${t.big}(${t.bigOut}) | ${t.max} | ${t.out30} | ${t.empty} | ${t.fq25} | ${t.destMed}(${t.destN}) |`);
M.push('', '## 떠남이 있던 마을-날의 앞 30날 출생', '', '| 판 | 마을-날 0 / 1 ~ 2 / 3 넘음 | 몫 % | 떠난 사람 0 / 1 ~ 2 / 3 넘음 | 몫 % |', '|---|---|---|---|---|');
for (const [tag, r] of Object.entries(res)) M.push(`| ${tag} | ${r.pre.vd.join(' / ')} | ${r.pre.vdPct.join(' / ')} | ${r.pre.ppl.join(' / ')} | ${r.pre.pplPct.join(' / ')} |`);
M.push('', '## 같은 덩이에 출생과 떠남이 함께 많은 다섯(min(출생, 떠남) 순)', '', '| 판 | 마을 | 덩이 | 출생 | 떠남 | 곳간 날치 가운데 | 떠난 사람 — 식량 몫이 민 / 잘 곳 몫이 민 |', '|---|---|---|---|---|---|---|');
for (const [tag, r] of Object.entries(res)) for (const b of r.both) M.push(`| ${tag} | ${b.v} | ${b.blk} | ${b.born} | ${b.out} | ${b.fq} | ${b.food} / ${b.bed} |`);
M.push('', '## 겨울 여섯 마을(첫 겨울 창 275 ~ 400 ↔ 둘째 겨울 창 640 ~ 765)', '', '| 판 | 마을 | 곳간 0 첫날 | 몫 < 1 첫날 | 몫 − 곳간 날 | 창 안 떠남 | 굶어 죽음 | 창 끝 사람 |', '|---|---|---|---|---|---|---|---|');
const fmt = (x) => x == null ? '—' : x;
for (const [tag, r] of Object.entries(res)) for (const [v, w] of Object.entries(r.win)) { const [a, b] = w; const f = (k) => `${fmt(a && a[k])} ↔ ${fmt(b && b[k])}`; M.push(`| ${tag} | ${v} | ${f('d0')} | ${f('dc')} | ${f('lag')} | ${f('out')} | ${f('st')} | ${f('end')} |`); }
fs.writeFileSync(path.join(OUTD, 'tables.md'), M.join('\n') + '\n');
console.log(M.join('\n'));
