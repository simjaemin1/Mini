// @harness-only
// (@regress 없음 — T1731 표 기계 · 판정 0 · 제품 무접촉)
// === scripts/t1731-ledger-table.js — 서버 1020 끔 ↔ 켬 마을 장부(t1696-bronze-observe.cjs 서버 꼴 `ledger` · `tlog`)로 더 죽은 굶어 죽음을 가른다 ===
//   node scripts/t1731-ledger-table.js <끔.json> <켬.json>  → 마크다운 표(표준 출력)
//   가르는 차례(마을마다 · 켬 − 끔 굶어 죽음 > 0 인 마을):
//     ㉠ 사람이 더 늘어   — 켬에서 그 마을이 처음 굶어 죽은 덩이의 바로 앞 덩이(50날)에 사람-날이 끔보다 5 % 넘게 많다
//     ㉡ 먹을 것 일꾼이 줄어 — ㉠ 아님 · 같은 덩이에 먹을 것 일꾼 몫(농부 · 어부 · 사냥꾼 · 채집꾼 · 목축)이 끔보다 5 %p 넘게 낮다
//     ㉢ 먹을 것이 더 나가 — ㉠ ㉡ 아님 · 같은 덩이에 먹을 것 순수출(나간 − 든 · 낱개)이 끔보다 사람당 1 넘게 많고 그 덩이에 쇠붙이를 들였다(원석 · 청동 값으로)
//        (순수출이 늘었는데 쇠붙이 교역이 0 이면 ㉤ "들어오던 먹을 것이 줄어")
//     ㉣ 때 갈림        — 위 셋 아님 · 끔에서도 그 마을이 굶어 죽는다(400날 안 · 켬보다 늦거나 같은 때)
//     ㉤ 그 밖
'use strict';
const fs = require('fs');
const [fa, fb] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(fa, 'utf8')), B = JSON.parse(fs.readFileSync(fb, 'utf8'));
const FOOD_JOBS = new Set(['farmer', 'fisher', 'hunter', 'forager', 'herder', 'shepherd', 'gardener']);
const FOOD_RX = /^(food|fish|meat|cooked_food|fruit|vegetable|veg|mushroom|forage|wheat|rice|barley|millet|sorghum|bean|soy|oat|rye|grain|.*_grain|salmon|trout|carp|cod|crab|shrimp|seaweed|anchovy|herring|octopus|pollock|sardine|squid|barbel|catfish|crucian|eel|loach|mandarin|minnow|snakehead|sweetfish|clam|oyster|mussel|abalone|venison|pork|beef|mutton|egg|milk|honey|nut|acorn|chestnut|berry|dried_.*|pickled_.*|smoked_.*|salted_.*)$/;
const METAL_RX = /^(ore_.*|ore|copper|tin|bronze.*|weapon|metal)$/;
const R1 = (x) => Math.round(x * 10) / 10;
const pct = (x) => (x * 100).toFixed(1) + ' %';
const blocks = (L) => (L && L.blk) || [];
const endCum = (L) => { const b = blocks(L).filter(Boolean); return b.length ? b[b.length - 1].cum : [0, 0, 0, 0]; };
const fdOf = (X) => X && X.cum && X.cum0 ? X.cum[0] - X.cum0[0] : 0;
const foodShare = (X) => { if (!X) return 0; let f = 0, t = 0; for (const j in X.jobs) { t += X.jobs[j]; if (FOOD_JOBS.has(j)) f += X.jobs[j]; } return t ? f / t : 0; };
const jobAvg = (X, j) => X ? (X.jobs[j] || 0) / 50 : 0;
// 교역: 마을 × 덩이 → 먹을 것 나감 · 듦 · 쇠붙이 듦 · 쇠붙이에 치른 것(보낸 짐의 떠날 때 값 × 양)
function trade(T) {
  const m = {};
  const G = (n, b) => { const x = (m[n] = m[n] || {}); return x[b] || (x[b] = { fOut: 0, fIn: 0, mIn: 0, mOut: 0, paidForMetal: 0, foodPaidForMetal: 0 }); };
  for (const r of T || []) {
    const [d, from, to, sres, samt, pFrom, basket, ret, bought] = r; const b = Math.floor((d - 1) / 50);
    const gone = []; if (Array.isArray(basket) && basket.length) for (const [k, q] of basket) gone.push([k, q]); else if (sres) gone.push([sres, samt]);
    const back = []; if (Array.isArray(ret)) for (const [k, q] of ret) back.push([k, q]); else if (bought) back.push(bought);
    const X = from ? G(from, b) : null, Y = to ? G(to, b) : null;
    let metalBack = 0; for (const [k, q] of back) if (METAL_RX.test(k)) metalBack += q;
    for (const [k, q] of gone) { if (FOOD_RX.test(k)) { if (X) X.fOut += q; if (Y) Y.fIn += q; } if (METAL_RX.test(k)) { if (X) X.mOut += q; if (Y) Y.mIn += q; } }
    for (const [k, q] of back) { if (FOOD_RX.test(k)) { if (Y) Y.fOut += q; if (X) X.fIn += q; } if (METAL_RX.test(k)) { if (Y) Y.mOut += q; if (X) X.mIn += q; } }
    if (metalBack > 0 && X) { for (const [k, q] of gone) { X.paidForMetal += q * (pFrom || 0); if (FOOD_RX.test(k)) X.foodPaidForMetal += q; } }
  }
  return m;
}
const TA = trade(A.tlog), TB = trade(B.tlog);
const names = B.names || A.names;
const rows = [];
let totA = 0, totB = 0;
for (const n of names) {
  const La = A.ledger[n], Lb = B.ledger[n];
  const fa0 = endCum(La)[0], fb0 = endCum(Lb)[0]; totA += fa0; totB += fb0;
  const dd = fb0 - fa0;
  const ba = blocks(La), bb = blocks(Lb);
  const first = (bl) => { for (let i = 0; i < bl.length; i++) if (fdOf(bl[i]) > 0) return i; return -1; };
  const iB = first(bb), iA = first(ba);
  let cls = '㉤', why = '';
  if (dd > 0) {
    const k = Math.max(0, iB - 1);   // 굶어 죽기 전 덩이
    const xa = ba[k], xb = bb[k];
    const pdA = xa ? xa.pd : 0, pdB = xb ? xb.pd : 0;
    const shA = foodShare(xa), shB = foodShare(xb);
    const ta = (TA[n] || {})[k] || { fOut: 0, fIn: 0 }, tb = (TB[n] || {})[k] || { fOut: 0, fIn: 0 };
    const netA = (ta.fOut - ta.fIn) / Math.max(1, pdA / 50), netB = (tb.fOut - tb.fIn) / Math.max(1, pdB / 50);
    if (pdA > 0 && pdB > pdA * 1.05) { cls = '㉠'; why = `날 ${k * 50 + 1}–${k * 50 + 50} 사람-날 ${pdA} → ${pdB}`; }
    else if (shB < shA - 0.05) { cls = '㉡'; why = `먹을 것 일꾼 몫 ${pct(shA)} → ${pct(shB)}`; }
    else if (netB > netA + 1 && ((tb.mIn || 0) > 0 || (tb.paidForMetal || 0) > 0)) { cls = '㉢'; why = `먹을 것 순수출 사람당 ${R1(netA)} → ${R1(netB)} · 쇠붙이 듦 ${R1(tb.mIn || 0)}`; }
    else if (netB > netA + 1) { cls = '㉤'; why = `들어오던 먹을 것이 줄어(쇠붙이 교역 0) — 먹을 것 순수출 사람당 ${R1(netA)} → ${R1(netB)} · 듦 ${R1(ta.fIn)} → ${R1(tb.fIn)}`; }
    else if (iA >= 0 && iA >= iB) { cls = '㉣'; why = `끔도 날 ${iA * 50 + 1}~ 덩이에 굶어 죽음`; }
    else { why = `사람-날 ${pdA} → ${pdB} · 몫 ${pct(shA)} → ${pct(shB)} · 순수출 ${R1(netA)} → ${R1(netB)}`; }
  }
  rows.push({ n, fa0, fb0, dd, iA, iB, cls, why });
}
const pos = rows.filter((r) => r.dd > 0).sort((x, y) => y.dd - x.dd), neg = rows.filter((r) => r.dd < 0);
const sumBy = {}; for (const r of pos) sumBy[r.cls] = (sumBy[r.cls] || 0) + r.dd;
const negSum = neg.reduce((s, r) => s + r.dd, 0);
console.log(`# T1731 마을 장부 — 굶어 죽음(마을 _fdDeadTot) 끔 ${totA} → 켬 ${totB}(차 ${totB - totA})\n`);
console.log(`- 켬에서 더 죽은 마을 ${pos.length}곳 합 +${pos.reduce((s, r) => s + r.dd, 0)} · 덜 죽은 마을 ${neg.length}곳 합 ${negSum}`);
console.log(`- 더 죽은 몫(죽음 수): ${['㉠', '㉡', '㉢', '㉣', '㉤'].map((c) => `${c} ${sumBy[c] || 0}`).join(' · ')}\n`);
console.log('| 마을 | 끔 | 켬 | 차 | 처음 굶어 죽은 덩이 끔 · 켬 | 가름 | 근거 |\n|---|---|---|---|---|---|---|');
for (const r of pos) console.log(`| ${r.n} | ${r.fa0} | ${r.fb0} | +${r.dd} | ${r.iA < 0 ? '—' : r.iA * 50 + 1} · ${r.iB < 0 ? '—' : r.iB * 50 + 1} | ${r.cls} | ${r.why} |`);
if (neg.length) { console.log('\n덜 죽은 마을: ' + neg.sort((x, y) => x.dd - y.dd).map((r) => `${r.n} ${r.dd}`).join(' · ')); }
// 세계 덩이 표
console.log('\n## 세계 50날 덩이(끔 → 켬)\n\n| 날 | 사람-날 | 출생 | 굶어 죽음 | 굶는 사람-날 | 곳간 날치(마을-날 평균) | 농부 · 어부 · 광부 · 대장장이(날 평균) | 먹을 것 교역 나감 | 쇠붙이 듦 · 쇠붙이에 치른 값 |\n|---|---|---|---|---|---|---|---|---|');
for (let b = 0; b < 8; b++) {
  const S = (D, T) => { let pd = 0, born = 0, fd = 0, sp = 0, fds = 0, nd = 0, j = { farmer: 0, fisher: 0, miner: 0, smith: 0 }, fo = 0, mi = 0, pm = 0;
    for (const n of names) { const X = blocks(D.ledger[n])[b]; if (!X) continue; pd += X.pd; born += X.born; fd += fdOf(X); sp += X.starvePD; fds += X.foodDaySum; nd += 50; for (const k in j) j[k] += jobAvg(X, k);
      const t = (T[n] || {})[b]; if (t) { fo += t.fOut; mi += t.mIn; pm += t.paidForMetal; } }
    return { pd, born, fd, sp, fd2: fds / Math.max(1, nd), j, fo, mi, pm }; };
  const a = S(A, TA), c = S(B, TB);
  const J = (x) => `${R1(x.j.farmer)} · ${R1(x.j.fisher)} · ${R1(x.j.miner)} · ${R1(x.j.smith)}`;
  console.log(`| ${b * 50 + 1}–${b * 50 + 50} | ${a.pd} → ${c.pd} | ${a.born} → ${c.born} | ${a.fd} → ${c.fd} | ${a.sp} → ${c.sp} | ${R1(a.fd2)} → ${R1(c.fd2)} | ${J(a)} → ${J(c)} | ${R1(a.fo)} → ${R1(c.fo)} | ${R1(a.mi)} · ${R1(a.pm)} → ${R1(c.mi)} · ${R1(c.pm)} |`);
}
// 원석 들어옴(몸 문) · 원석 문 상태
const mined = (D) => { let t = 0, c = 0, walk = 0, act = 0, out = 0; for (const n of names) for (const X of blocks(D.ledger[n])) if (X) { t += X.mTin; c += X.mCu; walk += X.walk || 0; act += X.mineAct || 0; out += X.oreOut || 0; } return { t, c, walk, act, out }; };
const ma = mined(A), mb = mined(B);
console.log(`\n캔 원석(몸 → 곳간 mineToGranary): 주석 ${R1(ma.t)} → ${R1(mb.t)} · 구리 ${R1(ma.c)} → ${R1(mb.c)} · 원석이 몸 문으로만 드는 마을-날(mineActOn) ${ma.act} → ${mb.act} · 광부 몸이 친 마을-날(_t724Walk) ${ma.walk} → ${mb.walk} · 식이 낼 몫 합(_oreOutLast) ${R1(ma.out)} → ${R1(mb.out)}`);
const metalShip = (T) => T.filter((r) => { const g = (r[6] || []).map((x) => x[0]).concat(r[3] ? [r[3]] : []).concat((r[7] || []).map((x) => x[0])).concat(r[8] ? [r[8][0]] : []); return g.some((k) => /^(ore_tin|ore_copper|copper|tin)$/.test(k)); }).length;
console.log(`쇠붙이(주석 · 구리 · 원석) 실린 교역 줄: ${metalShip(A.tlog)} → ${metalShip(B.tlog)} · 교역 줄 전체 ${A.tlog.length} → ${B.tlog.length}`);
// 덩이별 마을 칸(한 마을) — 둘째 인자 뒤에 이름을 주면
const only = process.argv[4];
if (only) {
  console.log(`\n## ${only} — 50날 덩이(끔 → 켬)\n\n| 날 | 사람(덩이 끝) | 출생 | 굶어 죽음 | 굶는 사람-날 | 곳간 날치 평균 | 먹을 것 일꾼 몫 | 직업(날 평균) 켬 | 먹을 것 나감 · 듦 | 끝 누계 굶음 · 자연 · 모든 죽음 · 떠남 |\n|---|---|---|---|---|---|---|---|---|---|`);
  for (let b = 0; b < 8; b++) {
    const xa = blocks(A.ledger[only])[b], xb = blocks(B.ledger[only])[b]; if (!xa || !xb) continue;
    const ta = (TA[only] || {})[b] || { fOut: 0, fIn: 0 }, tb = (TB[only] || {})[b] || { fOut: 0, fIn: 0 };
    const pe = (L, d) => (L.pop[d] != null ? L.pop[d] : '—');
    const jb = Object.entries(xb.jobs).sort((p, q) => q[1] - p[1]).slice(0, 4).map(([k, q]) => `${k} ${R1(q / 50)}`).join(' · ');
    console.log(`| ${b * 50 + 1}–${b * 50 + 50} | ${pe(A.ledger[only], b * 50 + 50)} → ${pe(B.ledger[only], b * 50 + 50)} | ${xa.born} → ${xb.born} | ${fdOf(xa)} → ${fdOf(xb)} | ${xa.starvePD} → ${xb.starvePD} | ${R1(xa.foodDaySum / 50)} → ${R1(xb.foodDaySum / 50)} | ${pct(foodShare(xa))} → ${pct(foodShare(xb))} | ${jb} | ${R1(ta.fOut)} · ${R1(ta.fIn)} → ${R1(tb.fOut)} · ${R1(tb.fIn)} | ${xa.cum.join(' · ')} → ${xb.cum.join(' · ')} |`);
  }
}
