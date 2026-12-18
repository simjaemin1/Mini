// T2241 표 — node t241.js [dir=/dev/shm/t2241/out] > 표_뿌리.md · run.sh 판(끔 · 켬 × 1020 · 7)의 v(마을 날) · k(나무 장부) · s(저울) 원본
const fs = require('fs'); const A = process.argv[2] || '/dev/shm/t2241/out';
const ld = (p) => JSON.parse(fs.readFileSync(`${A}/${p}`, 'utf8'));
const ix = (o) => { const C = {}; o.cols.forEach((c, i) => (C[c] = i)); return C; };
const out = []; const P = (s) => out.push(s);
P('# T2241 표 — 나무 수요 켬(`T1283_WOOD_DEMAND=1`)에서 잃는 둘 · 끔 = 정본 wood.json(관찰기 실어도 같음 1020 · 7) · 켬 = T2238 켬 판과 날 지문 같음');
for (const s of [1020, 7]) {
  const F = ld(`v-off-${s}.json`), N = ld(`v-on-${s}.json`), C = ix(F), KF = ld(`k-off-${s}.json`), KN = ld(`k-on-${s}.json`), KC = ix(KF);
  P(`\n## 시드 ${s} — 온 세계(마을 평균 행복 재화 G · 먹은 식단 군 · 직업 · 나무 들여옴 누계 · 곳간 나무)`);
  P('| 날 | 팔 | 사람 | G | 식단 군 | h < 0.25 마을 | 떠남 누계 | 나무꾼 | 채집꾼 | 사냥꾼 | 들여온 나무 누계 | 곳간 나무 합 | 사람 > 땔감 K 마을 |'); P('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const d of [100, 200, 300, 399]) for (const [n, X, K] of [['끔', F, KF], ['켬', N, KN]]) { const row = X.days[d]; if (!row) continue; let G = 0, fg = 0, c = 0, P_ = 0, low = 0, em = 0, nf = 0; const J = {};
    for (const v in row) { const q = row[v]; G += q[C.hGoods]; fg += q[C.fg]; c++; P_ += q[C.N]; if (q[C.h] < 0.25) low++; em += q[C.emig]; if (q[C.N] > q[C.kFuel]) nf++; for (const j in q[C.jobs]) J[j] = (J[j] || 0) + q[C.jobs][j]; }
    let imp = 0, w = 0; for (const v in K.days[d]) { if (v[0] === '_') continue; imp += K.days[d][v][KC.impCum]; w += K.days[d][v][KC.wood]; }
    P(`| ${d} | ${n} | ${P_} | ${(G / c).toFixed(3)} | ${(fg / c).toFixed(2)} | ${low} | ${em} | ${J.lumberjack || 0} | ${J.forager || 0} | ${J.hunter || 0} | ${Math.round(imp).toLocaleString('en-US')} | ${Math.round(w).toLocaleString('en-US')} | ${nf} |`); }
  const vs = s === 1020 ? ['임업2', '어촌10'] : ['임업2', '농촌22', '농촌17'];
  for (const vn of vs) { P(`\n### 시드 ${s} ${vn}`); P('| 날 | 팔 | 사람 | 주거(침상 상한) | h | G | 식단 군 | 짐(burden) | 떠남 누계 | 나무꾼 | 채집꾼 | 사냥꾼 | 곳간 나무 | 들여옴 EMA | K = 식량 · 자리 · 땔감 | 인구식 항 |'); P('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const d of [60, 90, 120, 150, 200, 250, 300, 350, 399]) for (const [n, X] of [['끔', F], ['켬', N]]) { const q = X.days[d] && X.days[d][vn]; if (!q) continue; const j = q[C.jobs] || {};
      P(`| ${d} | ${n} | ${q[C.N]} | ${q[C.housing]} | ${q[C.h]} | ${q[C.hGoods]} | ${q[C.fg]} | ${q[C.hBurden]} | ${q[C.emig]} | ${j.lumberjack || 0} | ${j.forager || 0} | ${j.hunter || 0} | ${q[C.wood]} | ${q[C.woodImpEMA]} | ${q[C.kProd]} · ${q[C.kSlot]} · ${q[C.kFuel]} | ${q[C.logi]} |`); } }
  // 떠난 사람 직업 · 나이(행복 문) — 날 80 ~ 160 임업2
  const o = {}; for (let d = 80; d <= 160; d++) { const q = N.days[d] && N.days[d]['임업2']; if (q && q[C.out]) for (const k in q[C.out]) { const jb = k.split('@')[0]; o[jb] = (o[jb] || 0) + q[C.out][k]; } }
  const of = {}; for (let d = 80; d <= 160; d++) { const q = F.days[d] && F.days[d]['임업2']; if (q && q[C.out]) for (const k in q[C.out]) { const jb = k.split('@')[0]; of[jb] = (of[jb] || 0) + q[C.out][k]; } }
  P(`\n- 시드 ${s} 임업2 날 80 ~ 160 떠난 사람 직업(행복 문 · 가장 젊은 사람): 끔 ${JSON.stringify(of)} · 켬 ${JSON.stringify(o)}`);
  // 출생 배정(저울) 날 ≤ 150
  for (const [n, a] of [['끔', 'off'], ['켬', 'on']]) { const B = {}, Bv = {}; for (const l of fs.readFileSync(`${A}/s-${a}-${s}.jsonl`, 'utf8').trim().split('\n')) { let r; try { r = JSON.parse(l); } catch (e) { continue; } if (!r.day || r.day > 150) continue; for (const j in r.born) { B[j] = (B[j] || 0) + r.born[j]; if (r.name === '임업2') Bv[j] = (Bv[j] || 0) + r.born[j]; } }
    const t = (x) => Object.entries(x).sort((a, b) => b[1] - a[1]).slice(0, 6).map((e) => e.join(' ')).join(' · ');
    P(`- 시드 ${s} ${n} 출생 배정 날 ≤ 150 — 온 세계 ${t(B)} / 임업2 ${t(Bv)}`); }
}
process.stdout.write(out.join('\n') + '\n');
