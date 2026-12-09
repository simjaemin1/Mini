// T1920 ② — 날 110 ~ 190 에 두 마을이 내보낸 먹을 것(제 원정 첫 · 둘째 화물 + 찾아온 남의 캐러밴이 되사 간 것) 하나하나
const { J, NM, ix, FEU, fe, legs, byId } = require('./an20.js');
const FOODR = { food: 1, fish: 1, meat: 1, cooked_food: 1 };
const out = []; const P = (s) => out.push(s);
for (const vn of ['농촌10', '농촌18']) { const i = ix(vn); const R = new Map(J.V.filter((x) => x[1] === i).map((x) => [x[0], x]));
  P(`\n#### ${vn} — 제 원정(첫 · 둘째 화물에 먹을 것)\n`);
  P('| 떠난 날 | # | 받는 마을 | 실은 먹을 것 (낱 · FE) | 받아 올 것(정한 것) | 실제 받아 온 것 | 떠난 날 곳간 FE(끝 + 실은 것) ÷ 사람 = 날치 | 허락한 줄 | 문이 읽은 수 ↔ 문턱 |'); P('|---|---|---|---|---|---|---|---|---|');
  let n = 0, fsum = 0;
  for (const c of J.C) { if (c[2] !== i || c[0] < 110 || c[0] > 190) continue; const items = []; if (c[6] > 0) items.push([c[4], c[5], c[6]]); if (c[9] > 0) items.push([c[7], c[8], c[9]]); if (!items.length) continue;
    const r = R.get(c[0]); const N = c[12]; const tfe0 = c[11] + items.reduce((s, x) => s + x[2], 0); n++;
    const ret = legs.find((l) => l.k === 'ret' && l.id === c[1]);
    for (const [res, q, f] of items) { fsum += f;
      const gate = FOODR[res] ? `v2 :1380 · :1421(먹을 것 네 품목 — 그 품목 곳간 > 그 품목 하루 몫 × 사람 × 30 × 1.4)` : `v2 :1411 ~ :1418(T825 · 곳간 식량 환산 − 사람 × 하루 1 > 0)`;
      const rd = FOODR[res] ? `${res} 곳간 ? ↔ ${(1.0 * N * 30 * 1.4).toFixed(0)}` : `${tfe0.toFixed(0)} − ${N} = ${(tfe0 - N).toFixed(0)} > 0`;
      P(`| ${c[0]} | ${c[1]} | ${typeof c[3] === 'number' ? NM[c[3]] : c[3]} | ${res} ${q} · ${f.toFixed(1)} | ${c[10] || '-'} | ${ret ? (ret.res ? ret.res + ' ' + ret.q : '빈손') : '?'} | ${tfe0.toFixed(0)} ÷ ${N} = ${(tfe0 / N).toFixed(1)} | ${gate} | ${rd} |`); } }
  P(`\n제 원정 ${n}번 · 실은 먹을 것 ${fsum.toFixed(0)} FE`);
  // 남의 캐러밴이 이 마을에서 되사 간 먹을 것(귀환 출발: 마을→X 먹을 것)
  P(`\n#### ${vn} — 찾아온 남의 캐러밴이 대금으로 되사 간 먹을 것(날 110 ~ 190)\n`);
  P('| 되사 간 날(귀환 출발) | # | 그 캐러밴의 집 | 가져온 것 | 되사 간 먹을 것 (낱 · FE) | 그 날 이 마을 곳간 FE ÷ 사람 | 그 캐러밴 집이 굶는 중(surplusEMA.food < 0)? |'); P('|---|---|---|---|---|---|---|');
  let m = 0, msum = 0;
  for (const l of legs) { if (l.k !== 'ret' || l.from !== vn || !l.res || !(FEU[l.res] > 0)) continue; const o = byId.get(l.id); const dd = o ? o.arr : l.arr; if (dd < 110 || dd > 190) continue;
    const r = R.get(dd); const home = l.to; const hi = ix(home); const hr = J.V.find((x) => x[1] === hi && x[0] === dd); m++; msum += fe(l.res, l.q);
    P(`| ${dd} | ${l.id} | ${home} | ${o ? o.res + ' ' + o.q : '?'} | ${l.res} ${l.q} · ${fe(l.res, l.q).toFixed(1)} | ${r ? (r[4] / r[2]).toFixed(1) : '-'} | ${hr ? (hr[8] < 0 ? '예 ' + hr[8] : '아니오 ' + hr[8]) : '-'} |`); }
  P(`\n되사 간 것 ${m}번 · ${msum.toFixed(0)} FE`);
}
require('fs').writeFileSync('exp.md', out.join('\n') + '\n'); console.log(out.join('\n'));
