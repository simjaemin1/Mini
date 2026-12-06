// (@regress 없음 — 표 기계 · 러너 밖 · T1719 · 판정 0 · 제품 무접촉)
// === scripts/t1719-table.js — t1719-observe 원자료 → 출생을 가장 많이 깎은 장치 · 먹일 수 없는 출생 · 떠남 · 마을 안 기울기 ===
//   node scripts/t1719-table.js <arm>:<파일.json> … > 표.md      (요약 JSON 은 T1719_SUM=<파일>)
//   깎임 사다리(마을-날 · 사람/날 단위) — 막지 않았다면 늘었을 r·N + 기대 자연사에서 시작해 econ 식 차례 그대로 깎는다:
//     K     = r·N − 로지스틱(셋 중 가장 작은 칸 — 자리 · 생산 · 땔감 — 에 몫을 준다)
//     굶주림 = −hunger(T1074 켬 기본이면 0) · 행복 = 행복 항이 깎은 몫(T1134 꼴: 다른 항 합 > 0 일 때 그 합 − max(0, 합 + 행복)) · 건강 = −건강(음수만)
//     집 문 = 문 앞 dP(> 0 일 때 · 막힌 날) · 먹을 것 문(T1306) = 문 뒤 dP × (1 − r) · T1641 = max(0, 밑) − 출생 몫(밑 = 로지스틱 + 자연사 · 앞 항 · 문을 안 읽는다)
//     하루 상한 = dP − 0.06 N · 낳기 고리 = 쌓인 몫 + dP − 태어남 − 남은 몫(> 0 = 침상 · 자리 · POP_MAX 가 막아 0.9 로 자른 몫)
'use strict';
const fs = require('fs'), zlib = require('zlib');
const R = 0.04, YEAR = 365;
const load = (f) => JSON.parse(/\.gz$/.test(f) ? zlib.gunzipSync(fs.readFileSync(f)) : fs.readFileSync(f, 'utf8'));
const pct = (a, b) => (b > 0 ? (100 * a / b).toFixed(1) : '—');
const med = (a) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length & 1 ? s[m] : (s[m - 1] + s[m]) / 2; };
const f2 = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
const DEV = ['K:자리', 'K:생산', 'K:땔감', '굶주림', '행복', '건강', '집 문', '먹을 것 문', 'T1641:먹을 것', 'T1641:침상', '하루 상한', '낳기 고리'];
const out = [], sum = {};
const P = (s) => out.push(s);

function analyse(arm, file) {
  const J = load(file), C = {}; J.cols.forEach((c, i) => (C[c] = i));
  const rows = J.rows, nV = J.vill.length, t1641 = J.meta.flags.T1641_LEAVE_MBMC === '1';
  const lastD = rows.reduce((m, r) => Math.max(m, r[C.d]), 0);
  const byV = Array.from({ length: nV }, () => []);
  for (const r of rows) byV[r[C.vi]].push(r);
  for (const L of byV) L.sort((a, b) => a[C.d] - b[C.d]);
  // ── 1. 깎임 사다리 ──
  const bins = new Map();   // 100날 칸 → { n, cut>0 날, 장치별 가장 큰 날 · 몫 합 }
  const B = (d) => { const k = Math.floor((d - 1) / 100); let b = bins.get(k); if (!b) bins.set(k, b = { n: 0, cutDays: 0, win: {}, vol: {}, pos: 0, posWin: {} }); return b; };
  const tot = { n: 0, cutDays: 0, win: {}, vol: {}, pos: 0, posWin: {} };
  const cutOf = (r) => {
    const N = r[C.N0], nat = r[C.nat] || 0, logi = r[C.logi] || 0, cut = {};
    const add = (k, x) => { if (x > 1e-9) cut[k] = (cut[k] || 0) + x; };
    const kmin = Math.min(r[C.slot], r[C.prod], r[C.fuel]);
    const kk = r[C.slot] === kmin ? 'K:자리' : r[C.prod] === kmin ? 'K:생산' : 'K:땔감';
    add(kk, R * N - logi);
    const base = logi + nat;
    if (t1641) {
      const b = r[C.t1641B] == null ? 0 : r[C.t1641B];
      const bed = Number.isFinite(r[C.housing]) && r[C.housing] - (N + 1) < 1;   // 침상 몫만으로도 1 밑이면 침상 쪽(어림 · 침상은 지평 평균)
      add(bed ? 'T1641:침상' : 'T1641:먹을 것', Math.max(0, base) - b);
    } else {
      add('굶주림', -(r[C.hunger] || 0));
      const s0 = base + (r[C.hunger] || 0), hp = r[C.happy] || 0, he = r[C.health] || 0, pr = r[C.prest] || 0;
      let d1;
      if (hp < 0) { const oth = s0 + he + pr; d1 = oth > 0 ? Math.max(0, oth + hp) : oth; if (oth > 0) add('행복', oth - d1); }
      else d1 = s0 + hp + he + pr;
      add('건강', -he);
      let d2 = d1;
      if (r[C.gated]) { add('집 문', d1); d2 = 0; }
      if (d2 > 0) add('먹을 것 문', d2 * (1 - (r[C.t1306R] == null ? 1 : r[C.t1306R])));
    }
    const dP = r[C.dP] || 0, mx = 0.06 * N, dPc = Math.max(-mx, Math.min(mx, dP));
    add('하루 상한', dP - mx);
    add('낳기 고리', (r[C.acc0] || 0) + dPc - r[C.born] - (r[C.acc1] || 0));
    return { cut, pre: r[C.gated] ? 1 : 0 };
  };
  const rec = (b, cut, prePos) => {
    b.n++;
    let bk = null, bv = 0; for (const k in cut) { b.vol[k] = (b.vol[k] || 0) + cut[k]; if (cut[k] > bv) { bv = cut[k]; bk = k; } }
    if (bk && bv > 1e-3) { b.cutDays++; b.win[bk] = (b.win[bk] || 0) + 1; }
    if (prePos) { b.pos++; let gk = null, gv = 0; for (const k of ['집 문', '먹을 것 문', 'T1641:먹을 것', 'T1641:침상', '하루 상한', '낳기 고리']) if ((cut[k] || 0) > gv) { gv = cut[k]; gk = k; } if (gk && gv > 1e-3) b.posWin[gk] = (b.posWin[gk] || 0) + 1; else b.posWin['안 깎임'] = (b.posWin['안 깎임'] || 0) + 1; }
  };
  for (const r of rows) {
    const { cut } = cutOf(r);
    const N = r[C.N0], logi = r[C.logi] || 0, nat = r[C.nat] || 0;
    // 문 앞 dP > 0 인 날 = 앞 항(로지스틱 · 굶주림 · 행복 · 건강 · 위신)을 지나 늘림이 남은 날
    let pre = logi + nat + (r[C.hunger] || 0);
    if (t1641) pre = Math.max(0, logi + nat); else { const hp = r[C.happy] || 0, he = r[C.health] || 0, pr = r[C.prest] || 0; if (hp < 0) { const o = pre + he + pr; pre = o > 0 ? Math.max(0, o + hp) : o; } else pre += hp + he + pr; }
    const prePos = pre > 1e-6;
    rec(B(r[C.d]), cut, prePos); rec(tot, cut, prePos);
  }
  // ── 2. 먹일 수 없는 출생(365날 창이 판 안에 드는 출생만) ──
  let bornAll = 0, bornWin = 0, unfeed = 0; const uState = { r1: 0, rG: 0, gate0: 0 }, fState = { r1: 0, rG: 0 }, stockDaysU = [], stockDaysF = [], ratioU = [];
  const ratioAll = [];
  for (const L of byV) {
    const n = L.length, cF = new Float64Array(n + 1), cN = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) { const r = L[i]; cF[i + 1] = cF[i] + (r[C.prodFE] || 0) + (r[C.impFE] || 0) - (r[C.expFE] || 0); cN[i + 1] = cN[i] + r[C.N1]; }
    for (let i = 0; i < n; i++) {
      const r = L[i]; if (!(r[C.born] > 0)) continue; bornAll += r[C.born];
      if (r[C.d] + YEAR - 1 > lastD || i + YEAR > n) continue;
      bornWin += r[C.born];
      const ratio = (cF[i + YEAR] - cF[i]) / Math.max(1, cN[i + YEAR] - cN[i]);
      ratioAll.push(ratio);
      const sd = (r[C.FE] || 0) / (r[C.N0] + 1), rr = r[C.t1306R] == null ? 1 : r[C.t1306R];
      if (ratio < 1) { unfeed += r[C.born]; ratioU.push(ratio); stockDaysU.push(sd); if (rr >= 1) uState.r1 += r[C.born]; else uState.rG += r[C.born]; }
      else { stockDaysF.push(sd); if (rr >= 1) fState.r1 += r[C.born]; else fState.rG += r[C.born]; }
    }
  }
  // ── 3. 떠남 · 첫 떠남 앞 30날 출생 · 굶어 죽음 · 끝 사람 ──
  let leaves = 0, vLeft = 0, v0 = 0, starve = 0, endN = 0, bornTot = 0, want = 0, lost = 0, wV = 0, wV0 = 0; const pre30 = [], wFirst = {}, wPre = [];
  for (const L of byV) {
    if (!L.length) continue; const last = L[L.length - 1];
    leaves += last[C.emig] || 0; starve += last[C.fdDead] || 0; endN += last[C.N1];
    let first = -1, prev = L[0][C.emig] || 0;
    for (let i = 0; i < L.length; i++) {
      bornTot += L[i][C.born]; const e = L[i][C.emig] || 0; if (first < 0 && e > prev) first = i; prev = e;
      const q = L[i][C.q1641]; if (Number.isFinite(q)) { const g = Math.floor(q + 1e-9); want += g; if (g >= 1 && wFirst[L[i][C.vi]] == null) wFirst[L[i][C.vi]] = i; }
    }
    lost += last[C.emigLost] || 0;
    const wf = wFirst[L[0][C.vi]];
    if (wf != null) { wV++; let b = 0; for (let j = Math.max(0, wf - 30); j < wf; j++) b += L[j][C.born]; wPre.push(b); if (b === 0) wV0++; }
    if (first >= 0) { vLeft++; let b = 0; for (let j = Math.max(0, first - 30); j < first; j++) b += L[j][C.born]; pre30.push(b); if (b === 0) v0++; }
  }
  const emig0 = byV.reduce((s, L) => s + (L.length ? (L[0][C.emig] || 0) : 0), 0);
  // ── 4. 마을 안 기울기(철 걷음) ──
  const doyM = new Float64Array(YEAR), doyN = new Float64Array(YEAR);
  const fOf = (r) => ((r[C.prodFE] || 0) + (r[C.impFE] || 0) - (r[C.expFE] || 0)) / Math.max(1, r[C.N0]);
  for (const r of rows) { if (!(r[C.N0] > 0)) continue; const k = r[C.d] % YEAR; doyM[k] += fOf(r); doyN[k]++; }
  for (let k = 0; k < YEAR; k++) doyM[k] = doyN[k] ? doyM[k] / doyN[k] : 0;
  const gm = rows.reduce((s, r) => s + fOf(r), 0) / rows.length;
  let sxy = 0, sxx = 0; const vs = [], vRows = [];
  for (let vi = 0; vi < nV; vi++) {
    const L = byV[vi]; if (L.length < 60) continue;
    // 30날 덩이(하루 잡음 걷기) · 철 걷은 f
    const ch = [];
    for (let i = 0; i + 30 <= L.length; i += 30) { let f = 0, n = 0; for (let j = i; j < i + 30; j++) { f += fOf(L[j]) - doyM[L[j][C.d] % YEAR] + gm; n += L[j][C.N0]; } ch.push([n / 30, f / 30]); }
    if (ch.length < 4) continue;
    const mN = ch.reduce((s, c) => s + c[0], 0) / ch.length, mF = ch.reduce((s, c) => s + c[1], 0) / ch.length;
    let a = 0, b = 0; for (const c of ch) { a += (c[0] - mN) * (c[1] - mF); b += (c[0] - mN) ** 2; }
    sxy += a; sxx += b;
    const sl = b > 0 ? a / b : NaN; if (Number.isFinite(sl)) vs.push(sl);
    const last = L[L.length - 1];
    let kS = 0, kP = 0, kF = 0, m = 0; for (const r of L.slice(-100)) { kS += r[C.slot]; kP += r[C.prod]; kF += r[C.fuel]; m++; }
    vRows.push({ vi, mN, mF, sl, endN: last[C.N1], kS: kS / m, kP: kP / m, kF: kF / m });
  }
  const pooled = sxx > 0 ? sxy / sxx : NaN;
  const near = { '자리': 0, '생산': 0, '땔감': 0, '끝 사람': 0 }, rat = [], ratV = [];
  for (const v of vRows) {
    if (!(pooled < 0)) break;
    v.Nstar = v.mN + (1 - v.mF) / pooled;   // 1인 흐름 + (N − N̄) × 기울기 = 1
    if (v.endN > 0) rat.push(v.Nstar / v.endN);
    if (v.sl < 0 && v.endN > 0) ratV.push((v.mN + (1 - v.mF) / v.sl) / v.endN);
    const c = [['자리', v.kS], ['생산', v.kP], ['땔감', v.kF], ['끝 사람', v.endN]];
    let bk = null, bd = Infinity; for (const [k, x] of c) { const d = Math.abs(Math.log(Math.max(1e-3, v.Nstar) / Math.max(1e-3, x))); if (d < bd) { bd = d; bk = k; } }
    near[bk]++;
  }
  const nearK = { '자리': 0, '생산': 0, '땔감': 0 };
  for (const v of vRows) { if (!(pooled < 0)) break; let bk = null, bd = Infinity; for (const [k, x] of [['자리', v.kS], ['생산', v.kP], ['땔감', v.kF]]) { const d = Math.abs(Math.log(Math.max(1e-3, v.Nstar) / Math.max(1e-3, x))); if (d < bd) { bd = d; bk = k; } } nearK[bk]++; }
  // ── 쓰기 ──
  const S = { arm, file, days: lastD, nV, tot, bins: [...bins.entries()].sort((a, b) => a[0] - b[0]).map(([k, b]) => ({ from: k * 100 + 1, ...b })),
    bornAll, bornWin, unfeed, uState, fState, stockU: med(stockDaysU), stockF: med(stockDaysF), ratioU: med(ratioU), ratioAll: med(ratioAll),
    leaves: leaves - emig0, vLeft, v0, pre30med: med(pre30), pre30sum: pre30.reduce((s, x) => s + x, 0), starve, endN, bornTot, want, lost, wV, wV0, wPreSum: wPre.reduce((a, x) => a + x, 0), wPreMed: med(wPre),
    pooled, vsMed: med(vs), vsNeg: vs.filter((x) => x < 0).length, vsN: vs.length, ratMed: med(rat), ratVMed: med(ratV), near, nearK,
    t1641: J.meta.t1641 || null, err: J.meta.err || null, err2: J.meta.err2 || null };
  sum[arm] = S;
  P(`\n## ${arm} — ${file.split('/').pop()} (${lastD}날 · ${nV}마을${S.err || S.err2 ? ' · ⚠관찰기 오류' : ''})\n`);
  const row = (lab, b) => `| ${lab} | ${b.n} | ${pct(b.cutDays, b.n)} | ` + DEV.map((k) => (b.win[k] ? pct(b.win[k], b.cutDays) : '·')).join(' | ') + ' |';
  P('### ① 그날 늘림을 가장 많이 깎은 장치(마을-날 몫 % · 깎인 날 가운데)\n');
  P('| 날 | 마을-날 | 깎인 날 % | ' + DEV.join(' | ') + ' |'); P('|' + '---|'.repeat(DEV.length + 3));
  for (const b of S.bins) P(row(`${b.from}–${b.from + 99}`, b));
  P(row('**전체**', tot));
  P('\n### ① 깎인 몫(사람/날 합 · 전체에서 장치별 %)\n');
  const vt = Object.values(tot.vol).reduce((s, x) => s + x, 0);
  P('| ' + DEV.join(' | ') + ' |'); P('|' + '---|'.repeat(DEV.length)); P('| ' + DEV.map((k) => pct(tot.vol[k] || 0, vt)).join(' | ') + ' |');
  P('\n### ① 문 앞 늘림 > 0 인 날만 — 그 늘림을 깎은 문\n');
  const GK = ['집 문', '먹을 것 문', 'T1641:먹을 것', 'T1641:침상', '하루 상한', '낳기 고리', '안 깎임'];
  P('| 날 | 문 앞 > 0 마을-날 | ' + GK.join(' | ') + ' |'); P('|' + '---|'.repeat(GK.length + 2));
  for (const b of [...S.bins, { from: '전체', ...tot }]) P(`| ${b.from === '전체' ? '**전체**' : b.from + '–' + (b.from + 99)} | ${b.pos} | ` + GK.map((k) => (b.posWin[k] ? pct(b.posWin[k], b.pos) : '·')).join(' | ') + ' |');
  P(`\n### ② 먹일 수 없는 출생 — 태어난 날부터 365날 실제 들어옴(거둠 + 들여옴 − 내보냄) ÷ 그 창 사람-날 < 1\n`);
  P(`- 태어남 ${bornAll} · 창이 판 안에 드는 출생(날 ≤ ${lastD - YEAR + 1}) ${bornWin} · **먹일 수 없는 출생 ${unfeed}(${pct(unfeed, bornWin)} %)**`);
  P(`- 그 출생을 통과시킨 문 상태: 곳간 문(T1306) 비율 1(곳간이 문턱 위) ${uState.r1} · 문턱 밑 깎인 채 통과 ${uState.rG} — 먹일 수 있는 출생은 ${fState.r1} · ${fState.rG}`);
  P(`- 태어난 날 곳간(사람 + 1 당 날치) 가운데: 먹일 수 없는 ${f2(S.stockU, 0)} · 먹일 수 있는 ${f2(S.stockF, 0)} · 그 창의 1인 들어옴 가운데(먹일 수 없는) ${f2(S.ratioU)} · 전체 출생 ${f2(S.ratioAll)}`);
  P(`\n### ③ 떠남 · 굶어 죽음 · 끝 사람\n`);
  P(`- 떠남 ${S.leaves} · 떠난 적 있는 마을 ${vLeft}/${nV} · 첫 떠남 앞 30날 출생 0 인 마을 ${v0}/${vLeft}(그 30날 출생 합 ${S.pre30sum} · 가운데 ${f2(S.pre30med, 0)})`);
  if (t1641) P(`- 랩엔 걷기 호스트가 없어 실제 떠남은 0 — **식이 원한 떠남(그날 q* 의 정수 몫 합) ${want}** · 원한 적 있는 마을 ${wV}/${nV} · 첫 원한 떠남 앞 30날 출생 0 인 마을 **${wV0}/${wV}**(그 30날 출생 합 ${S.wPreSum} · 가운데 ${f2(S.wPreMed, 0)})`);
  else P(`- 랩엔 걷기 호스트가 없어 실제 떠남은 0 — 불행 떠남 압력(T1134 · 갈 곳 없어 버린 몫 \`_emigLost\`) 합 ${f2(lost, 0)}`);
  P(`- 굶어 죽음 ${starve} · 태어남 ${bornTot} · 끝 사람 ${endN}`);
  if (S.t1641) P(`- T1641 장부: ${JSON.stringify(S.t1641).slice(0, 300)}`);
  P(`\n### ④ 마을 안 기울기(30날 덩이 · 철 걷음 · 1인 먹을 것 순 흐름 ↔ 사람 수)\n`);
  P(`- 모은 마을 안 기울기 **${f2(pooled, 4)} 하루치/인** · 마을별 가운데 ${f2(S.vsMed, 4)} · 음수 ${S.vsNeg}/${S.vsN} 마을 (서버 S8 T1675 −0.0056)`);
  P(`- 그 기울기로 읽은 N*(1인 흐름 + (N − N̄) × 기울기 = 1) ÷ 끝 사람 가운데 **${f2(S.ratMed)}**(마을별 기울기로 ${f2(S.ratVMed)})`);
  P(`- N* 에 가장 가까운 칸(로그 차): ${Object.entries(near).map(([k, x]) => k + ' ' + x).join(' · ')} — K 셋만 견주면 ${Object.entries(nearK).map(([k, x]) => k + ' ' + x).join(' · ')}`);
}

for (const a of process.argv.slice(2)) { const i = a.indexOf(':'); analyse(a.slice(0, i), a.slice(i + 1)); }
process.stdout.write('# T1719 표\n' + out.join('\n') + '\n');
if (process.env.T1719_SUM) fs.writeFileSync(process.env.T1719_SUM, JSON.stringify(sum, null, 1));
