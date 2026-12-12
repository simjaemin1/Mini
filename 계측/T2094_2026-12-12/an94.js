// an87.js <o87> [마을,] — 석공 수 식 ↔ 실제 표(구간 1 ~ 100 · 101 ~ 250 · 251 ~ 400)
const fs = require('fs'); const [F, VS] = process.argv.slice(2); const j = JSON.parse(fs.readFileSync(F)); const c = j.cols; const ix = (n) => c.indexOf(n); const g = (r, n) => r[ix(n)] || 0;
const W = [[1, 100], [101, 250], [251, 400]];
const vill = VS ? VS.split(',') : j.names.filter((n) => /^농촌/.test(n));
const rows = [];
for (const n of vill) { const k = j.names.indexOf(n); if (k < 0) continue;
  for (const [a, b] of W) { const o = { n, a, b, fw: 0, aw: 0, use: 0, dec: 0, subs: 0, rot: 0, td: 0, des: 0, mt: 0, ma: 0, under: 0, uFood: 0, uStone: 0, uBoth: 0, made: 0, maDays: 0, sw: 0, taper: 0, nd: 0, short: 0, mtTool: 0 };
    for (const [d, R] of j.D) { if (d < a || d > b || d < 2) continue; const r = R[k]; if (!r || r.length < 30) continue;
      o.nd++; o.fw += g(r, 'fWear'); o.use += g(r, 'wear'); o.dec += g(r, 'decay'); o.subs += g(r, 'subs'); o.rot += g(r, 'rot'); o.td += g(r, 'toolDeps'); o.des += g(r, 'desired');
      const mt = r[ix('mTarget')], ma = g(r, 'mason'); o.mt += mt || 0; o.ma += ma; o.mtTool += g(r, 'mToolPart');
      if (mt != null && ma < mt) { o.under++; const fg = r[ix('foodGate')], sg = r[ix('stoneGate')]; if (!fg && !sg) o.uBoth++; else if (!fg) o.uFood++; else if (!sg) o.uStone++; }
      o.made += g(r, 'madeNet'); if (ma > 0) o.maDays += ma; o.sw += g(r, 'swordMade'); if (g(r, 'cov') > 2.5) o.taper++; const sh = r[ix('toolShare')]; if (sh != null && sh < 1) o.short++; }
    o.aw = o.use + o.dec + o.subs + o.rot; rows.push(o); } }
const f = (x, p = 1) => (+x).toFixed(p);
console.log('| 마을 | 구간 | 식 닳음 ÷ 실제 닳음 넷(쓰임 · 삭음 · 생활 · 썩음 몫) | 식 목표 곳간 ÷ 도구 쓰는 이 | 식 석공(도구 몫) ↔ 실제 석공(평균) | 석공 < 식 날(식량 문 닫힘 · 돌 문 · 둘 다 · 그 밖) | 석공 1인 하루 석기(식 0.5) | 석검 만듦 | 덮개(곳간 ÷ 일꾼 > 2.5) 날 | 도구 < 일꾼 날 |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const o of rows) { const other = o.under - o.uFood - o.uStone - o.uBoth;
  console.log(`| ${o.n} | ${o.a} ~ ${o.b} | ${f(o.fw / Math.max(1e-9, o.aw), 2)}(${f(100 * o.use / o.aw, 0)} · ${f(100 * o.dec / o.aw, 0)} · ${f(100 * o.subs / o.aw, 0)} · ${f(100 * o.rot / o.aw, 0)} %) | ${f(o.des / Math.max(1e-9, o.td), 2)} | ${f(o.mt / o.nd)}(${f(o.mtTool / o.nd)}) ↔ ${f(o.ma / o.nd)} | ${o.under}(${o.uFood} · ${o.uStone} · ${o.uBoth} · ${other}) | ${o.maDays ? f(o.made / o.maDays, 3) : '–'} | ${f(o.sw)} | ${o.taper} | ${o.short} |`); }
// 합
console.log('\n| 구간 | 마을 | 식 닳음 ÷ 실제 닳음(합) | 썩음 몫 | 식 석공 ÷ 실제 석공(합) | 석공 < 식 마을-날(식량 문 · 돌 문 · 둘 · 그 밖) | 석공 1인 하루 석기(합) | 덮개 날 | 도구 < 일꾼 날 |\n|---|---|---|---|---|---|---|---|---|');
for (const [a] of W) { const R = rows.filter((o) => o.a === a); const S = (k) => R.reduce((s, o) => s + o[k], 0); const aw = S('aw');
  console.log(`| ${a} ~ | ${R.length} | ${f(S('fw') / aw, 2)} | ${f(100 * S('rot') / aw, 0)} % | ${f(S('mt') / Math.max(1, S('ma')), 2)} | ${S('under')}(${S('uFood')} · ${S('uStone')} · ${S('uBoth')} · ${S('under') - S('uFood') - S('uStone') - S('uBoth')}) | ${f(S('made') / Math.max(1, S('maDays')), 3)} | ${S('taper')} | ${S('short')} |`); }
