// (@regress 없음 — 표 기계 · 러너 밖 · T1724 · 판정 0 · 제품 무접촉)
// === scripts/t1724-table.js — t1719-observe 원자료(칸 37) → 출생마다 표지 둘 · 태어난 날 읽을거리 · 가르는 힘 ===
//   node scripts/t1724-table.js <팔>:<파일.json> … > 표.md   (요약 JSON 은 T1724_SUM=<파일>)
//   표지 ㉮ 먹일 수 없는 출생 = 태어난 날부터 365날 (거둠 + 들여옴 − 내보낸 먹을 것 짐) ÷ 그 창 사람-날 < 1(T1719 의 자)
//        ㉯ 굶음으로 이어진 출생 = 태어난 날부터 365날 안에 그 마을에 굶는 사람(`foodDebtOf().starving` > 0)이 있던 날이 하루라도
//   읽을거리(그날까지의 것만):
//     ⓐ 곳간 ÷ (N+1) 날치 · ⓑ 지난 365날 1인 순 흐름 · ⓒ 한 해 앞 곳간 골(오늘 곳간 + 지난 해 같은 날부터의 마을 순 흐름 − (N+1)/날 의 가장 낮은 곳 ÷ (N+1) 날치)
//     ⓓ ⓒ + 한 사람 더의 몫 m(날마다) — m = T1641 의 a·(W(N+1) − W(N)) = 오늘 식량 일꾼 1인 거둠 × clip₀₁(빈 식량 자리)
//     ⓔ N ÷ K 칸(자리 · 생산 · 땔감) · ⓕ T1641 R(N+1) − (N+1) = F/H + 들여옴 + a·W(N+1) − (N+1)
//     ⓖ1 지난 30날 1인 순 흐름 · ⓖ2 식량 자리 찬 몫(식량 일꾼 ÷ 식량 자리)
//   가르는 힘 = P(나쁜 출생 하나의 값 < 좋은 출생 하나의 값)(0.5 = 못 가름 · 0 쪽이면 높을수록 나쁨). 같은 값은 반.
'use strict';
const fs = require('fs'), zlib = require('zlib');
const YEAR = 365;
const load = (f) => JSON.parse(/\.gz$/.test(f) ? zlib.gunzipSync(fs.readFileSync(f)) : fs.readFileSync(f, 'utf8'));
const med = (a) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const m = s.length >> 1; return s.length & 1 ? s[m] : (s[m - 1] + s[m]) / 2; };
const f2 = (x, d = 2) => (Number.isFinite(x) ? (Math.abs(x) >= 1000 ? x.toFixed(0) : x.toFixed(d)) : '—');
const READ = [['a', 'ⓐ 곳간 날치'], ['b', 'ⓑ 지난 해 1인 흐름'], ['c', 'ⓒ 한 해 앞 골'], ['d', 'ⓓ 골 + 한 사람 더'], ['eS', 'ⓔ N÷자리'], ['eP', 'ⓔ N÷생산'], ['eF', 'ⓔ N÷땔감'], ['f', 'ⓕ T1641 R(N+1)−(N+1)'], ['g1', 'ⓖ1 지난 30날 1인 흐름'], ['g2', 'ⓖ2 식량 자리 찬 몫']];
function auc(bad, good) {   // P(bad < good) + ½P(=) — 순위 셈
  const b = bad.filter(Number.isFinite), g = good.filter(Number.isFinite); if (b.length < 20 || g.length < 20) return NaN;   // 값이 있는 나쁜 · 좋은 출생이 20 밑이면 셈하지 않는다
  const all = b.map((x) => [x, 1]).concat(g.map((x) => [x, 0])).sort((p, q) => p[0] - q[0]);
  let rankSumBad = 0, i = 0;
  while (i < all.length) { let j = i; while (j + 1 < all.length && all[j + 1][0] === all[i][0]) j++; const r = (i + j) / 2 + 1; for (let k = i; k <= j; k++) if (all[k][1]) rankSumBad += r; i = j + 1; }
  const U = rankSumBad - b.length * (b.length + 1) / 2;   // bad 가 good 보다 큰 쌍 수
  return 1 - U / (b.length * g.length);
}
const out = [], sum = {}; const P = (s) => out.push(s);
function analyse(arm, file) {
  const J = load(file), C = {}; J.cols.forEach((c, i) => (C[c] = i));
  const nV = J.vill.length, lastD = J.rows.reduce((m, r) => Math.max(m, r[C.d]), 0);
  const byV = Array.from({ length: nV }, () => []); for (const r of J.rows) byV[r[C.vi]].push(r);
  const flow = (r) => (r[C.prodFE] || 0) + (r[C.impFE] || 0) - (r[C.expFE] || 0);
  let starveVD = 0, vd = 0, endN = 0, starveDead = 0, empty = 0;
  const births = [];   // { first, A, B, rd }
  const slopeAcc = {}; for (const [k] of READ) slopeAcc[k] = { sxy: 0, sxx: 0, neg: 0, n: 0 };
  for (const L of byV) {
    L.sort((a, b) => a[C.d] - b[C.d]); const n = L.length; if (!n) continue;
    const last = L[n - 1]; endN += last[C.N1]; starveDead += last[C.fdDead] || 0; if (last[C.N1] === 0) empty++;
    const cF = new Float64Array(n + 1), cN = new Float64Array(n + 1), cS = new Int32Array(n + 1);
    for (let i = 0; i < n; i++) { cF[i + 1] = cF[i] + flow(L[i]); cN[i + 1] = cN[i] + L[i][C.N1]; const st = (L[i][C.starveN] || 0) > 0 ? 1 : 0; cS[i + 1] = cS[i] + st; starveVD += st; vd++; }
    // 날마다 읽을거리(마을 안 기울기에도 쓴다)
    const R = new Array(n);
    for (let i = 0; i < n; i++) {
      const r = L[i], N = r[C.N0], N1 = N + 1, F = r[C.FE] || 0, x = {};
      x.a = F / N1;
      if (i >= YEAR) x.b = (cF[i] - cF[i - YEAR]) / Math.max(1, cN[i] - cN[i - YEAR]);
      if (i >= 30) x.g1 = (cF[i] - cF[i - 30]) / Math.max(1, cN[i] - cN[i - 30]);
      const cntF = r[C.cntF] || 0, capF = r[C.capF] || 0, a = cntF > 0 ? (r[C.prodFE] || 0) / cntF : 0;
      const m = a * Math.min(1, Math.max(0, capF - cntF));
      if (i >= YEAR) {   // 지난 해 같은 날(i − 365)부터 365날 흐름
        let s = F, s2 = F, mn = F, mn2 = F;
        for (let t = 0; t < YEAR; t++) { const fl = flow(L[i - YEAR + t]); s += fl - N1; s2 += fl - N1 + m; if (s < mn) mn = s; if (s2 < mn2) mn2 = s2; }
        x.c = mn / N1; x.d = mn2 / N1;
      }
      x.eS = N / Math.max(1e-6, r[C.slot]); x.eP = N / Math.max(1e-6, r[C.prod]); x.eF = N / Math.max(1e-6, r[C.fuel]);
      const H = r[C.H] > 0 ? r[C.H] : 30, W1 = Math.min(cntF, N1) + (N1 > N ? Math.min(N1 - N, Math.max(0, capF - cntF)) : 0);
      x.f = F / H + (r[C.impFE] || 0) + a * W1 - N1;
      x.g2 = capF > 0 ? cntF / capF : NaN;
      R[i] = x;
    }
    // 마을 안 기울기(읽을거리 ↔ N · 30날 덩이 · 철은 안 걷음 — 부호만)
    for (const [k] of READ) {
      const ch = []; for (let i = 0; i + 30 <= n; i += 30) { let s = 0, c = 0, nn = 0; for (let j = i; j < i + 30; j++) { const v = R[j][k]; if (Number.isFinite(v)) { s += v; c++; nn += L[j][C.N0]; } } if (c >= 20) ch.push([nn / c, s / c]); }
      if (ch.length < 4) continue;
      const mN = ch.reduce((s, q) => s + q[0], 0) / ch.length, mX = ch.reduce((s, q) => s + q[1], 0) / ch.length;
      let a = 0, b = 0; for (const q of ch) { a += (q[0] - mN) * (q[1] - mX); b += (q[0] - mN) ** 2; }
      const A = slopeAcc[k]; A.sxy += a; A.sxx += b; A.n++; if (b > 0 && a / b < 0) A.neg++;
    }
    for (let i = 0; i < n; i++) {
      const r = L[i]; if (!(r[C.born] > 0)) continue;
      if (r[C.d] + YEAR - 1 > lastD || i + YEAR > n) continue;
      const ratio = (cF[i + YEAR] - cF[i]) / Math.max(1, cN[i + YEAR] - cN[i]);
      const starv = cS[i + YEAR] - cS[i] > 0;
      for (let k = 0; k < r[C.born]; k++) births.push({ first: i < YEAR, A: ratio < 1, B: starv, rd: R[i] });
    }
  }
  const S = { arm, endN, starveDead, starveVD, vd, empty, nB: births.length, rows: {} };
  for (const grp of [['전체', () => true], ['첫 365날', (b) => b.first], ['날 366 뒤', (b) => !b.first]]) {
    const Bs = births.filter(grp[1]), nA = Bs.filter((b) => b.A).length, nBB = Bs.filter((b) => b.B).length;
    const G = { n: Bs.length, nA, nB: nBB, r: {} };
    for (const [k] of READ) {
      const v = (sel) => Bs.filter(sel).map((b) => b.rd[k]);
      const okA = nA >= 20 && Bs.length - nA >= 20, okB = nBB >= 20 && Bs.length - nBB >= 20;
      G.r[k] = { aucA: okA ? auc(v((b) => b.A), v((b) => !b.A)) : NaN, aucB: okB ? auc(v((b) => b.B), v((b) => !b.B)) : NaN, mA1: med(v((b) => b.A)), mA0: med(v((b) => !b.A)), mB1: med(v((b) => b.B)), mB0: med(v((b) => !b.B)) };
    }
    S.rows[grp[0]] = G;
  }
  S.slope = {}; for (const [k] of READ) { const A = slopeAcc[k]; S.slope[k] = { pooled: A.sxx > 0 ? A.sxy / A.sxx : NaN, neg: A.neg, n: A.n }; }
  sum[arm] = S;
  P(`\n## ${arm} (${lastD}날 · ${nV}마을)\n`);
  P(`- 끝 사람 ${endN} · 빈 마을 ${empty} · 굶어 죽음 ${starveDead} · 굶는 마을-날(굶는 사람 > 0) ${starveVD}/${vd}(${(100 * starveVD / vd).toFixed(2)} %)`);
  for (const g of ['전체', '날 366 뒤', '첫 365날']) {
    const G = S.rows[g];
    P(`\n### ${g} — 창이 판 안에 드는 출생 ${G.n} · ㉮ 먹일 수 없는 ${G.nA}(${(100 * G.nA / Math.max(1, G.n)).toFixed(1)} %) · ㉯ 굶음으로 이어진 ${G.nB}(${(100 * G.nB / Math.max(1, G.n)).toFixed(1)} %)\n`);
    P('| 읽을거리 | 가르는 힘 ㉮ | ㉮ 나쁜 · 좋은 가운데 | 가르는 힘 ㉯ | ㉯ 나쁜 · 좋은 가운데 | 마을 안 기울기(↔ N) · 음수 마을 |');
    P('|---|---|---|---|---|---|');
    for (const [k, lab] of READ) { const x = G.r[k], s = S.slope[k]; P(`| ${lab} | ${f2(x.aucA)} | ${f2(x.mA1)} · ${f2(x.mA0)} | ${f2(x.aucB)} | ${f2(x.mB1)} · ${f2(x.mB0)} | ${f2(s.pooled, 4)} · ${s.neg}/${s.n} |`); }
  }
}
for (const a of process.argv.slice(2)) { const i = a.indexOf(':'); analyse(a.slice(0, i), a.slice(i + 1)); }
process.stdout.write('# T1724 표 — 가르는 힘 = P(나쁜 출생의 값 < 좋은 출생의 값) · 0.5 = 못 가름 · 1 쪽 = 낮을수록 나쁨 · 0 쪽 = 높을수록 나쁨 · 나쁜 · 좋은 어느 쪽이 20 밑이면 —\n' + out.join('\n') + '\n');
if (process.env.T1724_SUM) fs.writeFileSync(process.env.T1724_SUM, JSON.stringify(sum, null, 1));
