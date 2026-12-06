// @harness-only
// (@regress 없음 — 표 자 · 판정 0 · 제품 무접촉 · 관찰기 `t1696-bronze-observe.cjs` 가 쓴 JSON 을 읽어 마크다운 표로)
// === scripts/t1696-table.js — 청동 사슬 고리마다 100날 표 · 막는 까닭 몫 · 마을 너비 · 짐 ==========
//   node scripts/t1696-table.js <s1020.json> [<s7.json> …]
'use strict';
const fs = require('fs');
const C = { d: 0, ore: 1, cu: 2, tin: 3, miner: 4, smith: 5, mason: 6, bz: 7, cuOnly: 8, bzV: 9, why: 10, mTin: 11, mCu: 12, sCu: 13, sTin: 14, stoneSw: 15, oTin: 16, oCu: 17, bTool: 18, charc: 19 };
const f0 = (x) => (Math.round(x)).toLocaleString('en-US');
const f1 = (x) => (Math.round(x * 10) / 10).toLocaleString('en-US');
const pc = (a, b) => b > 0 ? (Math.round(1000 * a / b) / 10) + ' %' : '-';
for (const file of process.argv.slice(2)) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  const D = j.days, N = j.names, M = j.meta;
  console.log(`\n## ${file.replace(/.*\//, '')} — 마을 ${N.length} · 날 ${D.length}\n`);
  // 1) 100날 표
  console.log('| 날 | 캔 주석 원석 | 캔 구리 원석 | 제련 구리 | 제련 주석 | 청동 부음 | 순동 부음 | 석검 | 곳간 주석 원석 · 구리 원석 · 구리 · 주석 | 광부 · 대장장이 · 석공(끝날) | 청동 부은 마을-날 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  const tot = { mTin: 0, mCu: 0, sCu: 0, sTin: 0, bz: 0, cuOnly: 0, stoneSw: 0 };
  const slope = [];
  for (let a = 0; a < D.length; a += 100) {
    const W = D.slice(a, a + 100), e = W[W.length - 1];
    const s = {}; for (const k in tot) { s[k] = W.reduce((n, r) => n + (r[C[k]] || 0), 0); tot[k] += s[k]; }
    const bzD = W.reduce((n, r) => n + r[C.bzV], 0);
    slope.push(s.bz);
    console.log(`| ${W[0][0]}–${e[0]} | ${f1(s.mTin)} | ${f1(s.mCu)} | ${f1(s.sCu)} | ${f1(s.sTin)} | ${f1(s.bz)} | ${f1(s.cuOnly)} | ${f1(s.stoneSw)} | ${f1(e[C.oTin])} · ${f1(e[C.oCu])} · ${f1(e[C.cu])} · ${f1(e[C.tin])} | ${e[C.miner]} · ${e[C.smith]} · ${e[C.mason]} | ${bzD} |`);
  }
  console.log(`| **합** | **${f1(tot.mTin)}** | **${f1(tot.mCu)}** | **${f1(tot.sCu)}** | **${f1(tot.sTin)}** | **${f1(tot.bz)}** | **${f1(tot.cuOnly)}** | **${f1(tot.stoneSw)}** | 청동 도구 곳간 끝 ${f1(D[D.length - 1][C.bTool])} | | |`);
  console.log(`\n100날마다 청동 부음: ${slope.map(f1).join(' → ')}`);
  // 2) 까닭 몫(마을-날) · 100날마다
  const keys = Object.keys(j.cum.why).sort((a, b) => j.cum.why[b] - j.cum.why[a]);
  console.log('\n| 까닭(마을-날) | ' + keys.join(' | ') + ' |');
  console.log('|---|' + keys.map(() => '---').join('|') + '|');
  for (let a = 0; a < D.length; a += 100) {
    const W = D.slice(a, a + 100), c = {}; let n = 0;
    for (const r of W) for (const k in r[C.why]) { c[k] = (c[k] || 0) + r[C.why][k]; n += r[C.why][k]; }
    console.log(`| ${W[0][0]}–${W[W.length - 1][0]} | ` + keys.map((k) => pc(c[k] || 0, n)).join(' | ') + ' |');
  }
  const all = j.cum.vDays, sm = j.cum.smithDays;
  console.log(`| 800날 마을-날 ${f0(all)} | ` + keys.map((k) => `${f0(j.cum.why[k])} (${pc(j.cum.why[k], all)})`).join(' | ') + ' |');
  const smKeys = keys.filter((k) => k !== '대장장이 없음');
  console.log(`\n대장장이가 있는 마을-날 ${f0(sm)} 가운데: ` + smKeys.map((k) => `${k} ${pc(j.cum.why[k], sm)}`).join(' · '));
  // 3) 마을 너비
  const P = j.per || {};
  const metal = (i) => { const m = (M.oreMix && M.oreMix[i]) || {}; return { tin: m.tin || 0, cu: m.copper || 0 }; };
  console.log('\n| 마을 | 땅 주석 · 구리 몫(oreMix) | 땅 주석(land.tin) | 캔 주석 원석 · 구리 원석 | 제련 구리 · 주석 | 청동 부음 · 순동 | 대장장이 날 · 광부 날 | 가장 잦은 막음(대장장이 날 가운데) |');
  console.log('|---|---|---|---|---|---|---|---|');
  const rows = N.map((n, i) => ({ n, i, p: P[n] || {}, m: metal(i) }));
  const shown = rows.filter((r) => r.m.tin > 0 || r.m.cu > 0 || (r.p.bz || 0) > 0 || (r.p.mTin || 0) + (r.p.mCu || 0) > 0 || (r.p.sCu || 0) > 0);
  for (const r of shown) {
    const w = r.p.why || {}; const wk = Object.keys(w).filter((k) => k !== '대장장이 없음' && k !== '청동 부음').sort((a, b) => w[b] - w[a]);
    const top = wk.length ? `${wk[0]} ${pc(w[wk[0]], r.p.smD)}` : (r.p.smD ? '-' : '대장장이 없음');
    console.log(`| ${r.n} | ${r.m.tin} · ${r.m.cu} | ${M.landTin[r.i]} | ${f1(r.p.mTin || 0)} · ${f1(r.p.mCu || 0)} | ${f1(r.p.sCu || 0)} · ${f1(r.p.sTin || 0)} | ${f1(r.p.bz || 0)} · ${f1(r.p.cu || 0)} | ${r.p.smD || 0} · ${r.p.miD || 0} | ${top} |`);
  }
  const bzVil = rows.filter((r) => (r.p.bz || 0) > 0).map((r) => r.n);
  const metalVil = rows.filter((r) => r.m.tin > 0 || r.m.cu > 0).map((r) => r.n);
  console.log(`\n청동 부은 마을 ${bzVil.length}/${N.length}: ${bzVil.join(' · ')}`);
  console.log(`땅에 주석이나 구리가 있는 마을 ${metalVil.length}: ${metalVil.join(' · ')} · 그 가운데 청동 부음 ${metalVil.filter((n) => bzVil.includes(n)).length}`);
  console.log(`땅 주석 마을(land.tin > 0) ${M.landTin.filter((x) => x > 0).length}: ${N.filter((n, i) => M.landTin[i] > 0).join(' · ')}`);
  // 4) 짐
  console.log('\n짐(캐러밴 · 가는 바구니 + 되사 온 바구니):');
  const sk = Object.keys(j.ship.n);
  if (!sk.length) console.log('- 원석 · 구리 · 주석 짐 0');
  for (const k of sk) {
    const to = Object.entries(j.ship.to[k] || {}).sort((a, b) => b[1] - a[1]).map(([n, q]) => `${n} ${f1(q)}`).join(' · ');
    const fr = Object.entries(j.ship.from[k] || {}).sort((a, b) => b[1] - a[1]).map(([n, q]) => `${n} ${f1(q)}`).join(' · ');
    console.log(`- ${k}: ${j.ship.n[k]}번 · ${f1(j.ship.amt[k])} — 보낸 곳 ${fr} → 받은 곳 ${to}`);
  }
}
