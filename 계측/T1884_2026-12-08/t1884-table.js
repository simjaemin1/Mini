// T1884 표 — 팔 JSON(`t1884-hook.cjs` 이 남김)을 해 1 · 3 · 5 칸으로. 실행: node t1884-table.js <판 폴더> > 표.md
'use strict';
const fs = require('fs'), path = require('path');
const DIR = process.argv[2] || '/root/t1884r';
const ARMS = ['a', 'b', 'c', 'd', 'ka', 'kb'], SEEDS = [1020, 7];
const NAME = { a: 'ⓐ 그대로', b: 'ⓑ 곡식 10 %', c: 'ⓒ 곡식 2 %', d: 'ⓓ 옷 730날', ka: '㉮ 가짜(쌀 −40)', kb: '㉯ 가짜(옷 −5)' };
const load = (a, s) => { const f = path.join(DIR, `${a}-${s}.json`); if (!fs.existsSync(f)) return null; const j = JSON.parse(fs.readFileSync(f, 'utf8')); const C = {}; j.cols.forEach((c, i) => C[c] = i); return { j, C }; };
const YEARS = [1, 3, 5];
function stats(L) {
  const { j, C } = L, R = j.rows, d0 = j.meta.startDay, U = j.meta.daily || 1, out = {};
  for (const y of YEARS) {
    const lo = d0 + 365 * (y - 1), hi = d0 + 365 * y;
    const yr = R.filter((r) => r[C.d] > lo && r[C.d] <= hi), cum = R.filter((r) => r[C.d] <= hi);
    if (!yr.length || yr[yr.length - 1][C.d] < hi) { out[y] = null; continue; }
    const last = yr[yr.length - 1], sum = (rows, c) => rows.reduce((a, r) => a + (r[c] || 0), 0), mean = (c) => sum(yr, c) / yr.length;
    const pop = last[C.pop];
    const popMean = mean(C.pop);
    out[y] = {
      pop, fd: sum(cum, C.fd), dead: sum(cum, C.dead), born: sum(cum, C.born),
      grDays: last[C.grFE] / Math.max(1, pop) / U,
      rotHarv: sum(yr, C.rot) / Math.max(1e-9, sum(yr, C.harv)),
      xShare: sum(yr, C.rotX) / Math.max(1e-9, sum(yr, C.rot)),
      farm: sum(yr, C.farm) / sum(yr, C.pop), tail: sum(yr, C.tail) / sum(yr, C.pop), cov: sum(yr, C.covN) / sum(yr, C.pop),
      gp: mean(C.gp), cp: mean(C.cp), trade: sum(yr, C.trade), nv: last[C.nv], popMean,
    };
  }
  return out;
}
const S = {}; for (const a of ARMS) for (const s of SEEDS) { const L = load(a, s); S[a + s] = L ? { st: stats(L), meta: L.j.meta } : null; }
const KEYS = [['pop', '사람(해 끝)', 0], ['fd', '굶어 죽음 누계', 0], ['dead', '죽음 누계', 0], ['born', '출생 누계', 0], ['grDays', '곳간 곡식 ÷ 사람(날치)', 2], ['rotHarv', '썩은 곡식 ÷ 거둔 곡식', 3],
  ['farm', '농부 몫', 4], ['tail', '재봉사 몫', 4], ['cov', '옷 덮임(사람당 벌)', 3], ['gp', '곡식 값 ÷ 기준', 3], ['cp', '옷 값 ÷ 기준', 3], ['trade', '교역 값(그 해 떠난 짐)', 0]];
const f = (x, n) => x == null || !isFinite(x) ? '—' : (n === 0 ? Math.round(x).toLocaleString('en-US') : x.toFixed(n));
let md = '# T1884 표 — 랩 뜬 세계(날 800 에 떠서 1,825날 · 손잡이 다 끈 기본 세계)\n\n';
md += '팔마다 ⓐ 대비 차(팔 − ⓐ)를 적고, 그 차가 가짜 일 띠(두 시드의 ㉮ · ㉯ 넷이 저마다 제 시드 ⓐ 와 낸 차 가운데 큰 절댓값 · 시드 7 은 가짜 일이 해 1 에 거의 안 번져 제 띠만으로는 0 에 가깝다) 안이면 "안", 밖이면 "밖"이다. 가짜 일이 끝나지 않은 칸은 "띠 없음"이다.\n\n';
const J = { arms: {} };
for (const s of SEEDS) {
  const A = S['a' + s]; if (!A) continue;
  for (const y of YEARS) {
    md += `## 시드 ${s} · 해 ${y}(날 ${A.meta.startDay + 365 * y})\n\n| 칸 | ${ARMS.map((a) => NAME[a]).join(' | ')} | 띠(±) |\n|---|${ARMS.map(() => '---').join('|')}|---|\n`;
    for (const [k, lab, n] of KEYS) {
      const base = A.st[y] && A.st[y][k];
      const band = []; for (const s2 of SEEDS) { const B = S['a' + s2]; if (!B || !B.st[y]) continue; for (const a of ['ka', 'kb']) { const X = S[a + s2] && S[a + s2].st[y]; if (X) band.push(Math.abs(X[k] - B.st[y][k])); } }   // 띠 = 두 시드 가짜 일 넷의 ⓐ 대비 차 가운데 큰 절댓값
      const bw = band.length ? Math.max(...band) : null;
      const cells = ARMS.map((a) => { const X = S[a + s] && S[a + s].st[y]; if (!X) return '—'; if (a === 'a') return f(X[k], n);
        const d = X[k] - base; const tag = (a === 'ka' || a === 'kb') ? '' : bw == null ? ' · 띠 없음' : Math.abs(d) <= bw ? ' · 안' : ' · **밖**';
        return `${f(X[k], n)}(${d >= 0 ? '+' : ''}${f(d, n)}${tag})`; });
      md += `| ${lab} | ${cells.join(' | ')} | ${bw == null ? '—' : f(bw, n)} |\n`;
    }
    md += '\n';
  }
  md += `과잉 가속 몫(ⓐ · 곡식 썩음 가운데 기본 율을 넘은 몫): ${YEARS.map((y) => A.st[y] ? `해 ${y} ${(A.st[y].xShare * 100).toFixed(1)} %` : '').join(' · ')}\n\n`;
}
for (const k in S) if (S[k]) J.arms[k] = S[k];
fs.writeFileSync(path.join(__dirname, 'tables.json'), JSON.stringify(J, null, 1));
process.stdout.write(md);
