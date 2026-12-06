// @harness-only
// (@regress 없음 — 표 자 · 판정 0 · 제품 무접촉 · `t1696-bronze-observe.cjs` 가 쓴 JSON(끔 · 켬)을 견줘 마크다운 표로)
// === scripts/t1708-table.js — T1708 원석 · 금속 파생수요 끔 ↔ 켬 견줌 ==========
//   node scripts/t1708-table.js <폴더>   (폴더 안 off<시드>.json · on<시드>.json · off<시드>.log · on<시드>.log)
'use strict';
const fs = require('fs'), path = require('path');
const DIR = process.argv[2] || '.';
const C = { d: 0, bz: 7, cuOnly: 8, bzV: 9, why: 10, mTin: 11, mCu: 12, sCu: 13, sTin: 14, stoneSw: 15, starve: 20, satT: 21, satC: 22, nT: 23, nBelow: 24, pOT: 25, pOC: 26, pCu: 27, pTin: 28 };
const f1 = (x) => (x == null ? '-' : (Math.round(x * 10) / 10).toLocaleString('en-US'));
const f2 = (x) => (x == null ? '-' : (Math.round(x * 100) / 100).toString());
const pc = (a, b) => (b > 0 ? (Math.round(1000 * a / b) / 10) + ' %' : '-');
const sum = (D, k) => D.reduce((n, r) => n + (r[C[k]] || 0), 0);
const pop = (log) => { const m = /여덟 수\s+인구 (\d+)/.exec(log || ''); return m ? +m[1] : null; };
const load = (a, s) => { const f = path.join(DIR, `${a}${s}.json`); if (!fs.existsSync(f)) return null; const j = JSON.parse(fs.readFileSync(f, 'utf8')); j.pop = pop(fs.existsSync(path.join(DIR, `${a}${s}.log`)) ? fs.readFileSync(path.join(DIR, `${a}${s}.log`), 'utf8') : ''); return j; };
const summ = (j) => {
  const D = j.days, last = D.slice(-100);
  const nT = sum(D, 'nT'), nB = sum(D, 'nBelow');
  const BZ = /^(ore_tin|ore_copper|copper|tin)$/, L = (j.ship.log || []).filter((x) => BZ.test(x[1]));   // 쇠붙이 짐 = 청동 재료(구리 · 주석 원석 · 금속)만 — 금 · 은 원석은 뺀다
  const shipN = L.length, recv = new Set(L.map((x) => x[3]).filter(Boolean));
  const bzVil = Object.entries(j.per || {}).filter(([, p]) => (p.bz || 0) > 0).map(([n]) => n);
  return { mTin: sum(D, 'mTin'), mCu: sum(D, 'mCu'), sCu: sum(D, 'sCu'), sTin: sum(D, 'sTin'), bz: sum(D, 'bz'), bzLast: sum(last, 'bz'), below: pc(nB, nT), belowN: [nB, nT],
    shipN, recv: recv.size, recvNames: [...recv], bzVil, stone: sum(D, 'stoneSw'), starve: sum(D, 'starve'), pop: j.pop };
};
const seeds = (process.argv[3] || '1020,7,42').split(',').map(Number);   // [T1718] 시드를 둘째 인자로(쉼표)
const S = {};
for (const s of seeds) { const off = load('off', s), on = load('on', s); if (off && on) S[s] = { off, on, a: summ(off), b: summ(on) }; }
console.log('## 끔 ↔ 켬 한 줄씩(800날)\n');
console.log('| 시드 | 캔 주석 원석 | 캔 구리 원석 | 제련 구리 · 주석 | 청동 부음 | 마지막 100날 부음 | 광부 배수 0.05 밑(주석 땅 광부 마을-날) | 쇠붙이 짐 수(받은 마을) | 청동 부은 마을 | 인구 | 굶어 죽음 | 석검 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const s of Object.keys(S)) { const { a, b } = S[s];
  console.log(`| ${s} | ${f1(a.mTin)} → ${f1(b.mTin)} | ${f1(a.mCu)} → ${f1(b.mCu)} | ${f1(a.sCu)} · ${f1(a.sTin)} → ${f1(b.sCu)} · ${f1(b.sTin)} | ${f1(a.bz)} → ${f1(b.bz)} | ${f1(a.bzLast)} → ${f1(b.bzLast)} | ${a.below} → ${b.below} | ${a.shipN}(${a.recv}) → ${b.shipN}(${b.recv}) | ${a.bzVil.length} → ${b.bzVil.length}/51 | ${a.pop} ↔ ${b.pop} | ${a.starve} ↔ ${b.starve} | ${f1(a.stone)} ↔ ${f1(b.stone)} |`); }
for (const s of Object.keys(S)) {
  const { off, on, a, b } = S[s];
  console.log(`\n## 시드 ${s} — 100날마다(끔 → 켬)\n`);
  console.log('| 날 | 캔 주석 원석 | 캔 구리 원석 | 제련 구리 | 제련 주석 | 청동 부음 | 청동 부은 마을-날 | 주석 원석 배수 가운데(날 평균) | 값÷기준 주석 원석 · 구리 원석 · 구리 · 주석(켬 · 금속 땅 마을 평균) | 쇠붙이 짐 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|');
  for (let i = 0; i < 800; i += 100) {
    const A = off.days.slice(i, i + 100), B = on.days.slice(i, i + 100);
    const m = (D, k) => { const x = D.map((r) => r[C[k]]).filter((v) => v != null); return x.length ? x.reduce((p, q) => p + q, 0) / x.length : null; };
    const sh = (j) => (j.ship.log || []).filter((x) => /^(ore_tin|ore_copper|copper|tin)$/.test(x[1]) && x[0] > i && x[0] <= i + 100).length;
    console.log(`| ${i + 1}–${i + 100} | ${f1(sum(A, 'mTin'))} → ${f1(sum(B, 'mTin'))} | ${f1(sum(A, 'mCu'))} → ${f1(sum(B, 'mCu'))} | ${f1(sum(A, 'sCu'))} → ${f1(sum(B, 'sCu'))} | ${f1(sum(A, 'sTin'))} → ${f1(sum(B, 'sTin'))} | ${f1(sum(A, 'bz'))} → ${f1(sum(B, 'bz'))} | ${sum(A, 'bzV')} → ${sum(B, 'bzV')} | ${f2(m(A, 'satT'))} → ${f2(m(B, 'satT'))} | ${f2(m(B, 'pOT'))} · ${f2(m(B, 'pOC'))} · ${f2(m(B, 'pCu'))} · ${f2(m(B, 'pTin'))} | ${sh(off)} → ${sh(on)} |`);
  }
  console.log(`\n청동 부은 마을 끔 ${a.bzVil.join(' · ') || '-'} → 켬 ${b.bzVil.join(' · ') || '-'} · 켬 쇠붙이 짐 받은 마을 ${b.recvNames.join(' · ') || '-'}`);
  const kinds = {}; for (const x of (on.ship.log || [])) kinds[x[1]] = (kinds[x[1]] || 0) + 1; console.log(`켬 짐 품목: ${JSON.stringify(kinds)}`);
  // 남는 막음(켬)
  const w = on.cum.why, sm = on.cum.smithDays; const ks = Object.keys(w).filter((k) => k !== '대장장이 없음').sort((x, y) => w[y] - w[x]);
  const w0 = off.cum.why, sm0 = off.cum.smithDays;
  console.log(`\n남는 막음(대장장이가 있는 마을-날 끔 ${sm0} → 켬 ${sm}): ` + ks.map((k) => `${k} ${pc(w0[k] || 0, sm0)} → ${pc(w[k], sm)}`).join(' · '));
}
