// T2295 갈래 셈(판 아님): node br95.js <판 폴더 접두> <시드>
//   ④ 판의 마을-날 줄에서 날마다 "출생 밖 변화" X = ΔN − 출생(싸움 죽음 · 끌려감 · 끌려옴 · 늙어 · 떠남 다 포함)을 떼고,
//   갈래마다 출생만 바꿔 N' 을 다시 굴린다: N'(d) = N'(d−1) + X(d) × s + 출생'(d). s = 1(잃는 수는 ④ 판 그대로 — 작은 마을이 덜 잃거나 더 잃는 되먹임은 안 셈).
//   A 지금처럼 = 판 출생 그대로(검산) · B 출생 = 전쟁 앞(날 300 ~ 364) 그 마을의 1인당 하루 출생 × N'(되찾기 몫 0 · 빈자리는 이주로만 = 지금 이주 0)
//   C 상한 g = 출생 ≤ N' × g ÷ 365 그리고 ≤ 판 출생(g = 한 해 4 % · 10 % · 30 %) · D 아이 기간 = 출생은 판 그대로 · 새 사람은 16년 아이(일 · 싸움 몫 0) → 어른' = 어른' + X(잃는 것은 어른에서)
'use strict';
const fs = require('fs'), path = require('path');
const pre = process.argv[2], seed = process.argv[3] || '';
const dir = path.dirname(pre), base = path.basename(pre);
const fl = (k) => fs.readdirSync(dir).filter(f => f.startsWith(base + '-' + k + '.') && f.endsWith('.json')).map(f => [f, fs.statSync(path.join(dir, f)).mtimeMs]).sort((a, b) => a[1] - b[1]).map(x => path.join(dir, x[0]));
let cols = null; const R = {};
for (const f of fl('root')) { const j = JSON.parse(fs.readFileSync(f)); cols = j.cols; for (const [d, row] of Object.entries(j.days)) if (d !== '_err') R[d] = row; }
const ci = Object.fromEntries(cols.map((c, i) => [c, i]));
const days = Object.keys(R).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
const vils = Object.keys(R[days[days.length - 1]]).filter(k => !k.startsWith('_'));
const g = (d, v, c) => { const r = R[d] && R[d][v]; return r ? r[ci[c]] : null; };
const born = (d, v) => (R[d] && R[d]._seg0) ? null : g(d, v, 'born');
const W = days.filter(d => d >= 365);
const D0 = W[0], DE = W[W.length - 1];
const res = {};
for (const v of vils) {
  let bs = 0, ns = 0; for (const d of days) if (d >= 300 && d < 365) { const b = born(d, v); if (b != null) { bs += b; ns += g(d, v, 'N'); } }
  const pc = ns ? bs / ns : 0;   // 전쟁 앞 1인당 하루 출생
  const S = { A: g(D0, v, 'N'), B: g(D0, v, 'N'), C4: g(D0, v, 'N'), C10: g(D0, v, 'N'), C30: g(D0, v, 'N'), Dad: g(D0, v, 'N'), Dch: 0 };
  const mn = Object.fromEntries(Object.keys(S).map(k => [k, S[k]])), mnD = {};
  let prev = D0, segB = 0;
  for (const d of W.slice(1)) {
    const N = g(d, v, 'N'), Np = g(prev, v, 'N'); let b = born(d, v);
    if (b == null) { b = 0; segB++; }   // 마디 첫 날: 출생 모름 → ΔN 전부를 X 로
    const X = (N - Np) - b;
    const step = (k, bb) => { S[k] = Math.max(0, S[k] + X + bb); if (S[k] < mn[k]) { mn[k] = S[k]; mnD[k] = d; } };
    const sc = (k) => Np > 0 ? b * S[k] / Np : 0;   // 판 출생을 N' 크기로(같은 식 · 같은 N/K 가 아니라 같은 1인당)
    step('A', b);
    step('B', pc * S.B * (d - prev));
    for (const [k, gg] of [['C4', 0.04], ['C10', 0.10], ['C30', 0.30]]) step(k, Math.min(b, S[k] * gg / 365 * (d - prev)));
    S.Dch += b; S.Dad = Math.max(0, S.Dad + X); if (S.Dad < mn.Dad) { mn.Dad = S.Dad; mnD.Dad = d; }
    prev = d;
  }
  res[v] = { N0: g(D0, v, 'N'), NE: g(DE, v, 'N'), pc, S, mn, mnD, segB };
}
const OUT = []; const P = (s) => OUT.push(s);
P(`# T2295 갈래 셈 — 시드 ${seed} · 날 ${D0} → ${DE} · ④ 판 줄 다시 굴림(판 아님)`);
P('\n| 갈래 | 날 730 사람 합 | 빈 마을(어느 날 1 밑) | 바닥이 날 365 의 절반 밑인 마을 | 날 730 에 절반 밑인 마을 | 가장 낮은 바닥(마을 · 날 · 날 365 N) |');
P('|---|---|---|---|---|---|');
const lab = { A: 'A 지금처럼(검산)', B: 'B 출생 = 전쟁 앞 1인당 · 되찾기 0', C4: 'C 상한 한 해 4 %', C10: 'C 상한 한 해 10 %', C30: 'C 상한 한 해 30 %', Dad: 'D 아이 기간(어른만 셈)' };
for (const k of Object.keys(lab)) { let tot = 0, empty = 0, half = 0, halfE = 0, worst = null;
  for (const v of vils) { const r = res[v]; tot += r.S[k]; if (r.mn[k] < 1) empty++; if (r.mn[k] < 0.5 * r.N0) half++; if (r.S[k] < 0.5 * r.N0) halfE++;
    const q = r.mn[k] / Math.max(1, r.N0); if (!worst || q < worst.q) worst = { q, v, d: r.mnD[k], m: r.mn[k], n0: r.N0 }; }
  P(`| ${lab[k]} | ${Math.round(tot)} | ${empty} | ${half} | ${halfE} | ${worst.v} ${Math.round(worst.m)} · 날 ${worst.d || '—'} · ${worst.n0} |`); }
const tot0 = vils.reduce((s, v) => s + res[v].N0, 0), totE = vils.reduce((s, v) => s + res[v].NE, 0), ch = vils.reduce((s, v) => s + res[v].S.Dch, 0);
P(`\n- 판 그대로: 날 ${D0} ${tot0} → 날 ${DE} ${totE} · 판 한 해 출생 합 ${ch}(D 갈래에선 이들이 다 아이) · 마디 첫 날(출생 모름) ${res[vils[0]].segB}날은 ΔN 을 다 X 로 셈.`);
const pcs = vils.map(v => res[v].pc).sort((a, b) => a - b);
P(`- B 의 출생 율(날 300 ~ 364 그 마을 1인당 하루 출생): 가운데 ${(pcs[pcs.length >> 1] * 1000).toFixed(2)} ‰/날(한 해 ${(pcs[pcs.length >> 1] * 36500).toFixed(0)} %) · 최소 ${(pcs[0] * 1000).toFixed(2)} · 최대 ${(pcs[pcs.length - 1] * 1000).toFixed(2)} ‰/날 — 평시에도 늙어 죽음 · K 넘김 죽음을 메우는 출생이다.`);
for (const k of ["B", "C4", "C10", "C30", "Dad"]) P(`- 빈 마을(${k}): ` + vils.filter(v => res[v].mn[k] < 1).map(v => `${v}(날 ${res[v].mnD[k]})`).join(" · "));
const low = vils.map(v => [v, res[v]]).sort((a, b) => a[1].mn.B / a[1].N0 - b[1].mn.B / b[1].N0).slice(0, 8);
P('\n갈래 B 에서 가장 낮게 간 여덟: ' + low.map(([v, r]) => `${v} ${r.N0} → 바닥 ${Math.round(r.mn.B)}(날 ${r.mnD.B || '—'}) → 끝 ${Math.round(r.S.B)} · C4 끝 ${Math.round(r.S.C4)} · D 어른 끝 ${Math.round(r.S.Dad)}`).join(' / '));
console.log(OUT.join('\n'));
