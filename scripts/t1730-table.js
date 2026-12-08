// (@regress 없음 — 표 기계 · 러너 밖 · T1730 · 판정 0 · 제품 무접촉)
// === scripts/t1730-table.js — t1719-observe 원자료(칸 37 + deaths) → 해마다 · 첫 해 해부 · 철 걷은 기울기 · "1인 흐름 < 1" 셈 ===
//   node scripts/t1730-table.js <팔>:<파일.json> … > 표.md   (요약 JSON 은 T1730_SUM=<파일>)
//   흐름 = 거둠(`totalFoodProductionEquivalent`) + 들여옴 − 내보낸 먹을 것 짐(식량 환산) · 1인 흐름 = 흐름 합 ÷ 사람-날.
//   굶는 마을-날 = 그날 굶는 사람(`foodDebtOf().starving` · 빚 > 14 날치) > 0 · 굶어 죽음 = `_fdDeadTot` 차 · 태어난 날 = 관찰기가 본 출생 날(처음부터 있던 사람 −1).
//   ㉮ 먹일 수 없는 출생 · ㉯ 뒤 365날 안에 그 마을이 굶은 출생(T1724 의 자) · 묶은 장치 = T1719 깎임 사다리(T1641 끔 판 — 깎인 날 가운데 가장 큰 장치).
'use strict';
const fs = require('fs'), zlib = require('zlib');
const YEAR = 365, R = 0.04;
const load = (f) => JSON.parse(/\.gz$/.test(f) ? zlib.gunzipSync(fs.readFileSync(f)) : fs.readFileSync(f, 'utf8'));
const qs = (a) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return [NaN, NaN, NaN]; const q = (p) => { const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); }; return [q(0.25), q(0.5), q(0.75)]; };
const f2 = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
const pc = (a, b) => (b > 0 ? (100 * a / b).toFixed(1) : '—');
const YR = (d) => (d <= 365 ? 0 : d <= 730 ? 1 : d <= 1095 ? 2 : 3), YN = ['해 1(1–365)', '해 2(366–730)', '해 3(731–1095)', '남은 날(1096–)'];
const kind = (name) => (/^농촌/.test(name) ? '농' : /^어촌/.test(name) ? '어' : /^광산/.test(name) ? '광' : /^임업/.test(name) ? '임' : '그 밖');
const DEV = ['집 문', 'K:자리', 'K:생산', 'K:땔감', '먹을 것 문', '그 밖'];
const out = [], sum = {}; const P = (s) => out.push(s);

function analyse(arm, file) {
  const J = load(file), C = {}; J.cols.forEach((c, i) => (C[c] = i));
  const nV = J.vill.length, lastD = J.rows.reduce((m, r) => Math.max(m, r[C.d]), 0);
  const byV = Array.from({ length: nV }, () => []); for (const r of J.rows) byV[r[C.vi]].push(r);
  const flow = (r) => (r[C.prodFE] || 0) + (r[C.impFE] || 0) - (r[C.expFE] || 0);
  const binding = (r) => {   // T1719 사다리(A 꼴) — 깎인 날 가운데 가장 큰 장치
    const N = r[C.N0], nat = r[C.nat] || 0, logi = r[C.logi] || 0, cut = {};
    const add = (k, x) => { if (x > 1e-9) cut[k] = (cut[k] || 0) + x; };
    const km = Math.min(r[C.slot], r[C.prod], r[C.fuel]);
    add(r[C.slot] === km ? 'K:자리' : r[C.prod] === km ? 'K:생산' : 'K:땔감', R * N - logi);
    const s0 = logi + nat + (r[C.hunger] || 0), hp = r[C.happy] || 0, he = r[C.health] || 0, pr = r[C.prest] || 0;
    let d1; if (hp < 0) { const o = s0 + he + pr; d1 = o > 0 ? Math.max(0, o + hp) : o; if (o > 0) add('그 밖', o - d1); } else d1 = s0 + hp + he + pr;
    add('그 밖', -he);
    let d2 = d1; if (r[C.gated]) { add('집 문', d1); d2 = 0; }
    if (d2 > 0) add('먹을 것 문', d2 * (1 - (r[C.t1306R] == null ? 1 : r[C.t1306R])));
    const dP = r[C.dP] || 0, mx = 0.06 * N; add('그 밖', dP - mx);
    add('그 밖', (r[C.acc0] || 0) + Math.max(-mx, Math.min(mx, dP)) - r[C.born] - (r[C.acc1] || 0));
    let bk = null, bv = 1e-3; for (const k in cut) if (cut[k] > bv) { bv = cut[k]; bk = k; } return bk;
  };
  // ── 마을마다 누적 ──
  const Y = [0, 1, 2, 3].map(() => ({ born: 0, bornW: 0, A: 0, B: 0, deadAt: 0, deadOfBorn: 0, starveVD: 0, endN: 0, endFE: 0, cutDays: 0, dev: {} }));
  const M12 = Array.from({ length: 12 }, () => ({ born: 0, B: 0, sv: 0, dead: 0, flow: 0, nd: 0, endN: 0, endFE: 0 }));
  const births = [];   // { y, A, B, g1, b, f, gate }
  const vInfo = [];
  const dPairs = [];   // 철 걷은 덩이 차 [ΔN, Δf, ΔF, kind, N/slot]
  const slopeNeg = { neg: 0, n: 0 };
  for (let vi = 0; vi < nV; vi++) {
    const L = byV[vi].sort((a, b) => a[C.d] - b[C.d]), n = L.length; if (!n) continue;
    const cF = new Float64Array(n + 1), cN = new Float64Array(n + 1), cS = new Int32Array(n + 1);
    let firstStarve = -1;
    for (let i = 0; i < n; i++) {
      const r = L[i], y = YR(r[C.d]), st = (r[C.starveN] || 0) > 0 ? 1 : 0;
      cF[i + 1] = cF[i] + flow(r); cN[i + 1] = cN[i] + r[C.N1]; cS[i + 1] = cS[i] + st;
      if (st && firstStarve < 0) firstStarve = i;
      Y[y].born += r[C.born]; Y[y].starveVD += st;
      const b = binding(r); if (b) { Y[y].cutDays++; Y[y].dev[b] = (Y[y].dev[b] || 0) + 1; }
      if (r[C.d] <= 360) { const m = M12[Math.floor((r[C.d] - 1) / 30)]; m.born += r[C.born]; m.sv += st; m.flow += flow(r); m.nd += r[C.N0]; if (r[C.d] % 30 === 0) { m.endN += r[C.N1]; m.endFE += r[C.FE] || 0; } }
      if (r[C.d] === 365 || r[C.d] === 730 || r[C.d] === 1095 || r[C.d] === lastD) { Y[y].endN += r[C.N1]; Y[y].endFE += r[C.FE] || 0; }
    }
    for (let i = 0; i < n; i++) {
      const r = L[i]; if (!(r[C.born] > 0)) continue;
      if (r[C.d] + YEAR - 1 > lastD || i + YEAR > n) continue;
      const A = (cF[i + YEAR] - cF[i]) / Math.max(1, cN[i + YEAR] - cN[i]) < 1, B = cS[i + YEAR] - cS[i] > 0, y = YR(r[C.d]);
      const N = r[C.N0], N1 = N + 1, F = r[C.FE] || 0, cntF = r[C.cntF] || 0, capF = r[C.capF] || 0, a = cntF > 0 ? (r[C.prodFE] || 0) / cntF : 0;
      const H = r[C.H] > 0 ? r[C.H] : 30, W1 = Math.min(cntF, N1) + Math.min(1, Math.max(0, capF - cntF));
      const rec = { y, A, B, g1: i >= 30 ? (cF[i] - cF[i - 30]) / Math.max(1, cN[i] - cN[i - 30]) : NaN, b: i >= YEAR ? (cF[i] - cF[i - YEAR]) / Math.max(1, cN[i] - cN[i - YEAR]) : NaN,
        f: F / H + (r[C.impFE] || 0) + a * W1 - N1, gate: F < N1 * H ? 1 : 0 };
      for (let k = 0; k < r[C.born]; k++) births.push(rec);
      Y[y].bornW += r[C.born]; if (A) Y[y].A += r[C.born]; if (B) Y[y].B += r[C.born];
      if (B && r[C.d] <= 360) M12[Math.floor((r[C.d] - 1) / 30)].B += r[C.born];
    }
    // 첫 해 굶은 마을
    const name = J.vill[vi];
    const info = { name, kind: kind(name), N1: L[0][C.N0], fe1: (L[0][C.FE] || 0) / Math.max(1, L[0][C.N0]), firstProd: -1, firstStarve: firstStarve >= 0 ? L[firstStarve][C.d] : -1 };
    for (let i = 0; i < n; i++) if ((L[i][C.prodFE] || 0) > 0) { info.firstProd = L[i][C.d]; break; }
    if (firstStarve >= 0) { let b = 0; for (let i = 0; i <= firstStarve; i++) b += L[i][C.born]; info.bornTo = b; const j = Math.max(0, firstStarve - 30); info.fe30 = (L[j][C.FE] || 0) / Math.max(1, L[j][C.N0]); }
    vInfo.push(info);
    // 철 걷은 덩이 차(해 2 → 해 3 · 같은 30날 덩이)
    const blk = (d0) => { const o = []; for (let k = 0; k < 12; k++) { let N = 0, Fl = 0, c = 0, sl = 0; for (let i = 0; i < n; i++) { const d = L[i][C.d]; if (d >= d0 + 30 * k && d < d0 + 30 * k + 30) { N += L[i][C.N0]; Fl += flow(L[i]); c++; sl += L[i][C.slot]; } } o.push(c >= 25 ? { N: N / c, F: Fl / c, f: Fl / Math.max(1, N), slot: sl / c } : null); } return o; };
    const b2 = blk(366), b3 = blk(731), pts = [];
    for (let k = 0; k < 12; k++) { const p = b2[k], q = b3[k]; if (!p || !q) continue; const dN = q.N - p.N; if (!(Math.abs(dN) >= 0.05 * p.N) || !(p.N > 0)) continue; const pt = [dN, q.f - p.f, (q.F - p.F) / dN, info.kind, p.N / Math.max(1e-6, p.slot)]; pts.push(pt); dPairs.push(pt); }
    if (pts.length >= 4) { const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length; let a = 0, bb = 0; for (const p of pts) { a += (p[0] - mx) * (p[1] - my); bb += (p[0] - mx) ** 2; } slopeNeg.n++; if (bb > 0 && a / bb < 0) slopeNeg.neg++; }
  }
  // 굶어 죽음: 난 날의 해 · 태어난 해
  const D = J.deaths || []; let deadInit = 0;
  for (const [d, , bd] of D) { if (d <= 360) M12[Math.floor((d - 1) / 30)].dead++; Y[YR(d)].deadAt++; if (bd < 0) deadInit++; else Y[YR(bd)].deadOfBorn++; }
  // ── 쓰기 ──
  const S = { arm, Y, deadTot: D.length, deadInit, slopeNeg };
  P(`\n## ${arm} (${lastD}날 · ${nV}마을 · 굶어 죽음 ${D.length} · 처음부터 있던 사람의 굶어 죽음 ${deadInit}${J.meta.deathMiss ? ' · 못 짚은 ' + J.meta.deathMiss : ''})\n`);
  P('### 1. 해마다\n');
  P('| 해 | 출생 | 창 안 출생 · ㉮ · ㉯ | 굶어 죽음(난 해) | 굶어 죽음(태어난 해) | 굶는 마을-날 | 해 끝 사람 | 세계 곳간 날치(해 끝) | 묶은 장치(깎인 날 %) ' + DEV.join(' · ') + ' |');
  P('|---|---|---|---|---|---|---|---|---|');
  Y.forEach((y, i) => P(`| ${YN[i]} | ${y.born} | ${y.bornW} · ${y.A}(${pc(y.A, y.bornW)} %) · ${y.B}(${pc(y.B, y.bornW)} %) | ${y.deadAt} | ${y.deadOfBorn} | ${y.starveVD} | ${y.endN} | ${f2(y.endFE / Math.max(1, y.endN), 1)} | ${DEV.map((k) => pc(y.dev[k] || 0, y.cutDays)).join(' · ')} |`));
  P(`\n(굶어 죽음 태어난 해 칸: 처음부터 있던 사람 ${deadInit} 은 빠짐 · 창 안 출생 = 뒤 365날이 판 안에 드는 출생 — 해 3 은 날 835 까지)\n`);
  P('### 2. 첫 해 해부(30날 덩이)\n');
  P('| 날 | 출생 | 덩이 끝 사람 | 세계 곳간 날치(끝) | 1인 순 흐름(ⓖ1 꼴 · 덩이) | ㉯ 출생 | 굶는 마을-날 | 굶어 죽음 |'); P('|---|---|---|---|---|---|---|---|');
  M12.forEach((m, k) => P(`| ${k * 30 + 1}–${k * 30 + 30} | ${m.born} | ${m.endN} | ${f2(m.endFE / Math.max(1, m.endN), 1)} | ${f2(m.flow / Math.max(1, m.nd))} | ${m.B} | ${m.sv} | ${m.dead} |`));
  const sv = vInfo.filter((x) => x.firstStarve > 0 && x.firstStarve <= 365);
  const [, fsM] = qs(sv.map((x) => x.firstStarve)), [, btM] = qs(sv.map((x) => x.bornTo)), [, f30M] = qs(sv.map((x) => x.fe30));
  const kc = {}; for (const x of sv) kc[x.kind] = (kc[x.kind] || 0) + 1; const kAll = {}; for (const x of vInfo) kAll[x.kind] = (kAll[x.kind] || 0) + 1;
  P(`\n- 첫 해에 굶기 시작한 마을 ${sv.length}/${vInfo.length} · 굶기 시작한 날 가운데 ${f2(fsM, 0)} · 날 1 ~ 그날 출생 가운데 ${f2(btM, 0)} · 굶기 30날 전 곳간 날치 가운데 ${f2(f30M, 1)} · 종류 ${Object.entries(kc).map(([k, x]) => k + ' ' + x + '/' + kAll[k]).join(' · ')}`);
  const later = vInfo.filter((x) => x.firstStarve > 365); P(`- 해 2 뒤에 처음 굶은 마을 ${later.length}`);
  const [, n1M] = qs(vInfo.map((x) => x.N1)), [, fe1M] = qs(vInfo.map((x) => x.fe1)), [, fpM] = qs(vInfo.map((x) => x.firstProd));
  P(`- 부팅 값(날 1 틱 뒤 · 곳간은 그날 먹은 뒤): 마을당 사람 가운데 ${f2(n1M, 0)} · 곳간 날치 가운데 ${f2(fe1M, 1)} · 첫 먹을 것 거둠 날 가운데 ${f2(fpM, 0)}`);
  S.firstYear = { nStarveV: sv.length, fsM, btM, f30M, kc, n1M, fe1M, fpM, M12 };
  // 3
  P('\n### 3. 철 걷은 기울기(해 2 → 해 3 · 같은 30날 덩이 차 · |ΔN| ≥ N 의 5 %)\n');
  const mg = dPairs.map((p) => p[2]), [q1, q2, q3] = qs(mg);
  P(`- 남은 덩이 ${dPairs.length} · 마을 안 기울기(Δ1인 흐름 ↔ ΔN · 덩이 넷 이상 마을) 음수 ${slopeNeg.neg}/${slopeNeg.n}`);
  P(`- 더해진 한 사람이 실제로 더 들인 순 흐름 ΔF ÷ ΔN(하루치/인): 가운데 ${f2(q2)} · 사분위 ${f2(q1)} ~ ${f2(q3)} · 1 보다 위인 덩이 ${pc(mg.filter((x) => x > 1).length, mg.length)} %`);
  const grp = (keyf) => { const g = {}; for (const p of dPairs) { const k = keyf(p); (g[k] || (g[k] = [])).push(p[2]); } return Object.entries(g).map(([k, a]) => { const [x1, x2, x3] = qs(a); return `${k} ${f2(x2)}(${f2(x1)} ~ ${f2(x3)} · ${a.length})`; }).join(' · '); };
  P(`- 마을 종류별: ${grp((p) => p[3])}`);
  P(`- N ÷ 자리 칸 띠별: ${grp((p) => (p[4] < 0.5 ? '< 0.5' : p[4] < 0.8 ? '0.5–0.8' : '≥ 0.8'))}`);
  S.slope = { n: dPairs.length, q: [q1, q2, q3], above1: mg.filter((x) => x > 1).length / Math.max(1, mg.length), neg: slopeNeg };
  // 4
  P('\n### 4. "1인 흐름 < 1" 자리의 셈(세기만 · 1 = 한 사람 하루치)\n');
  P('| 읽을거리 | 해 | 출생(값 있음) | ㉯ 잡음 % | ㉯ 아닌 출생 막음 % | ㉮ 잡음 % | ㉮ 아닌 출생 막음 % |'); P('|---|---|---|---|---|---|---|');
  S.cnt = {};
  for (const [k, lab, test] of [['g1', 'ⓖ1 < 1', (x) => x.g1 < 1], ['b', 'ⓑ < 1', (x) => x.b < 1], ['f', 'ⓕ < 0', (x) => x.f < 0], ['gate', '곳간 < 문턱(ⓐ)', (x) => x.gate === 1]]) {
    for (const [yl, ys] of [['해 1', [0]], ['해 2 뒤', [1, 2, 3]]]) {
      const Bs = births.filter((x) => ys.includes(x.y) && (k === 'gate' || Number.isFinite(x[k])));
      const bad = Bs.filter((x) => x.B), good = Bs.filter((x) => !x.B), badA = Bs.filter((x) => x.A), goodA = Bs.filter((x) => !x.A);
      const c = (a) => a.filter(test).length;
      const row = { n: Bs.length, catchB: c(bad) / Math.max(1, bad.length), blockB: c(good) / Math.max(1, good.length), nB: bad.length, catchA: c(badA) / Math.max(1, badA.length), blockA: c(goodA) / Math.max(1, goodA.length), nA: badA.length };
      S.cnt[k + '|' + yl] = row;
      P(`| ${lab} | ${yl} | ${Bs.length} | ${bad.length ? pc(c(bad), bad.length) : '—'}(${bad.length}) | ${pc(c(good), good.length)} | ${badA.length ? pc(c(badA), badA.length) : '—'}(${badA.length}) | ${pc(c(goodA), goodA.length)} |`);
    }
  }
  sum[arm] = S;
}
for (const a of process.argv.slice(2)) { const i = a.indexOf(':'); analyse(a.slice(0, i), a.slice(i + 1)); }
process.stdout.write('# T1730 표\n' + out.join('\n') + '\n');
if (process.env.T1730_SUM) fs.writeFileSync(process.env.T1730_SUM, JSON.stringify(sum, null, 1));
