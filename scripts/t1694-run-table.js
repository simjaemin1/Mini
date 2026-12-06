// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1694 할 일 4) 판 폴더 여럿(probe · arr · stat)의 T1674 칸을 날 1 ~ 100 / 101 ~ 400 으로 나눠 센다
// 쓰는 법: node scripts/t1694-run-table.js <내보낼 .md> <꼬리표=판 폴더> …
//   칸: 하루 1/10 넘는 마을-날(N > 1 · 떠남 > N/10) · 하루 가장 큰 떠남 · 떠남 합 · 넘친 닿음(arr over) · 출생(born) · 굶어 죽음(식의 죽음 fdel + 빚 굶어 죽음 fdd) · 끝 인구(마지막 날 pop2 합) · 빈 마을(끝 0)
//   출생 멎음이 떠남보다 앞인가: 떠남 > 0 인 마을-날마다 전날 출생 문(probe dP = 그날 출생 몫)이 0 이었나 — 사람 수로 센다 · 그 마을의 dP 가 0 이 된 날부터 떠남까지 날(가운데 값)
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [OUT, ...ARGS] = process.argv.slice(2);
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const W = [[1, 100], [101, 400], [1, 400]];
const res = {};
for (const a of ARGS) {
  const [tag, dir] = a.split('=');
  const P = gz(path.join(dir, 'probe.json.gz')), ci = Object.fromEntries(P.cols.map((c, i) => [c, i]));
  let A = null; try { A = gz(path.join(dir, 'arr.json.gz')); } catch (e) { A = null; }
  const g = (r, c) => r[ci[c]];
  const last = Math.max(...P.rows.map((r) => g(r, 'd')));
  const byV = {}; for (const r of P.rows) (byV[g(r, 'v')] || (byV[g(r, 'v')] = [])).push(r);
  for (const k in byV) byV[k].sort((x, y) => g(x, 'd') - g(y, 'd'));
  const o = {};
  for (const [lo, hi] of W) {
    const t = { big: 0, bigOut: 0, max: 0, out: 0, over: 0, arr: 0, born: 0, starve: 0, outStop: 0, outAll: 0, leads: [] };
    for (const rows of Object.values(byV)) {
      let zeroSince = null;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], d = g(r, 'd'), prev = i > 0 ? rows[i - 1] : null;
        if (prev && !(g(prev, 'dP') > 0)) { if (zeroSince == null) zeroSince = g(prev, 'd'); } else if (prev) zeroSince = null;
        if (d < lo || d > hi) continue;
        const out = g(r, 'out') || 0, N = g(r, 'N');
        t.out += out; t.born += g(r, 'born') || 0; t.starve += (g(r, 'fdel') || 0) + (g(r, 'fdd') || 0);
        if (out > t.max) t.max = out;
        if (N > 1 && out > N / 10) { t.big++; t.bigOut += out; }
        if (out > 0) { t.outAll += out; if (prev && !(g(prev, 'dP') > 0)) { t.outStop += out; t.leads.push(d - zeroSince); } }
      }
    }
    if (A) for (const r of A.rows) { if (r[0] >= lo && r[0] <= hi) { t.arr++; if (r[3]) t.over++; } }
    t.leads.sort((x, y) => x - y); t.leadMed = t.leads.length ? t.leads[Math.floor(t.leads.length / 2)] : null; delete t.leads;
    o[lo + '-' + hi] = t;
  }
  let end = 0, empty = 0; for (const rows of Object.values(byV)) { const r = rows[rows.length - 1]; if (g(r, 'd') === last) { end += g(r, 'pop2'); if (!(g(r, 'pop2') > 0)) empty++; } }
  let st = null; try { st = JSON.parse(fs.readFileSync(path.join(dir, 'stat.json'), 'utf8')); } catch (e) { st = null; }
  res[tag] = { last, end, empty, w: o, stat: st };
}
const L = ['| 판 | 날 | 하루 1/10 넘는 마을-날(명) | 하루 가장 큰 떠남 | 떠남 합 | 넘친 닿음 / 닿음 | 출생 | 굶어 죽음(식 + 빚) | 떠남 가운데 전날 출생 문 0(명 · 문 닫힌 뒤 가운데 날) |', '|---|---|---|---|---|---|---|---|---|'];
for (const [tag, r] of Object.entries(res)) for (const [k, t] of Object.entries(r.w)) L.push(`| ${tag} | ${k} | ${t.big}(${t.bigOut}) | ${t.max} | ${t.out} | ${t.over} / ${t.arr} | ${t.born} | ${t.starve} | ${t.outStop}/${t.outAll} · ${t.leadMed == null ? '—' : t.leadMed} |`);
L.push('', '| 판 | 마지막 날 | 끝 인구 | 빈 마을 | stat(떠남 · 닿음 · 넘침 · 출생 날 겹침) |', '|---|---|---|---|---|');
for (const [tag, r] of Object.entries(res)) L.push(`| ${tag} | ${r.last} | ${r.end} | ${r.empty} | ${r.stat ? [r.stat.out, r.stat.arrived, r.stat.over, r.stat.bothDays].join(' · ') : '—'} |`);
fs.writeFileSync(OUT, L.join('\n') + '\n');
fs.writeFileSync(OUT.replace(/\.md$/, '.json'), JSON.stringify(res, null, 1));
console.log(L.join('\n'));
