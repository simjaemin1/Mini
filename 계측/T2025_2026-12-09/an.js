// T2025 표 — node an.js <시드>
const s = process.argv[2]; const o = require('/tmp/t2025/obs-canon.s' + s + '.json'); const t17 = require('/tmp/t2025/t17-canon.s' + s + '.json');
const T12 = ['광산3','광산6','광산7','농촌3','농촌9','농촌10','농촌14','농촌15','농촌18','농촌20','농촌21','농촌7'];
const CAT = { 'economy-sim.js:6494': '벰', 'economy-sim-v2.js:2850': '들어옴(남이 보냄)', 'economy-sim-v2.js:2960': '들어옴(제 캐러밴 되사 옴)',
  'economy-sim-v2.js:2206': '나감(내보냄)', 'economy-sim-v2.js:2893': '나감(되사 감)', 'economy-sim-v2.js:2966': '나감(교역세)', 'economy-sim.js:7401': '땔감', 'economy-sim-v2.js:1273': '생계(취사)',
  'economy-sim.js:7447': '집', 'economy-sim.js:5812': '숯', 'economy-sim.js:5801': '숯가마 짓기', 'economy-sim.js:7047': '활', 'economy-sim-v2.js:3271': '썩음' };
const cat = (k) => CAT[k] || ('기타 ' + k);
const typ = (n) => n.replace(/[0-9]+$/, '');
const G = {}; const add = (g, c, a, b) => { const X = G[g] || (G[g] = {}); const e = X[c] || (X[c] = [0, 0]); e[0] += a; e[1] += b; };
for (const [v, X] of Object.entries(o.LED)) for (const [k, [a, b]] of Object.entries(X)) { const c = cat(k); add('세계', c, a, b); add(typ(v), c, a, b); if (T12.includes(v)) add('덫 열둘', c, a, b); }
const f0 = (x) => Math.round(x).toLocaleString('en-US');
console.log(`## 시드 ${s} 나무 장부(날 36 ~ 400 · 든 것 + / 나간 것 −)`);
for (const g of ['세계', '광산', '어촌', '임업', '농촌', '덫 열둘']) { const X = G[g] || {}; const tin = Object.values(X).reduce((t, e) => t + e[0], 0), tout = Object.values(X).reduce((t, e) => t + e[1], 0);
  console.log(`[${g}] 든 것 ${f0(tin)} · 나간 것 ${f0(tout)} · ` + Object.entries(X).sort((a, b) => (b[1][0] + b[1][1]) - (a[1][0] + a[1][1])).map(([c, e]) => `${c} ${e[0] ? '+' + f0(e[0]) : ''}${e[1] ? '−' + f0(e[1]) : ''}`).join(' · ')); }
console.log(`\n## 곳간 나무 위 다섯`);
for (const d of ['100', '250', '400']) { const W = o.WOOD_BY_DAY[d]; if (!W) continue; const tot = W.reduce((t, x) => t + x[1], 0); const top = W.slice().sort((a, b) => b[1] - a[1]).slice(0, 5); const z = W.filter((x) => x[1] < 1).length;
  console.log(`날 ${d}: 세계 ${f0(tot)} · 위 다섯 ${(100 * top.reduce((t, x) => t + x[1], 0) / tot).toFixed(1)} % = ${top.map((x) => `${x[0]} ${f0(x[1])}(사람 ${x[2]})`).join(' · ')} · 1 밑 ${z} 곳`); }
console.log(`\n## 나무꾼 명-날 ÷ 자리(날 36 ~ 400)`);
for (const g of ['세계', '광산', '어촌', '임업', '농촌', '덫 열둘']) { let a = 0, b = 0; for (const [v, L] of Object.entries(o.LJ)) if (g === '세계' || typ(v) === g || (g === '덫 열둘' && T12.includes(v))) { a += L[0]; b += L[1]; } console.log(`[${g}] 나무꾼 명-날 ${f0(a)} ÷ 자리 ${f0(b)} = ${(100 * a / b).toFixed(1)} %`); }
// ── 숲 > 0.3 · 곳간 나무 < 1 마을-날 가름
console.log(`\n## 숲 있는데(땅 숲 > 0.3) 곳간 나무 < 1 인 마을-날`);
const K = { '㉠ 나무꾼 0': 0, '㉡ 나무꾼 있음 · 벤 것이 적음': 0, '㉢ 벤 만큼 그날 탐': 0, '㉣ 벤 것이 나감': 0 }; const A = {}; let cut1 = 0, lj1 = 0; const sub = {}; let unc = 0, uncN = 0;
for (const r of o.VD) { const [day, v, lj, cap, lw, wd, pk, S] = r; const g = (k) => S[k] || 0;
  const cut = g('economy-sim.js:6494'), burn = -(g('economy-sim.js:7401') + g('economy-sim-v2.js:1273')), out = -(g('economy-sim-v2.js:2206') + g('economy-sim-v2.js:2893') + g('economy-sim-v2.js:2966')), inn = g('economy-sim-v2.js:2850') + g('economy-sim-v2.js:2960');
  let k; if (lj === 0) { k = '㉠ 나무꾼 0'; let why;
    if (!pk) why = '그날 피커 안 부름'; else if (!pk.r) why = '값 비교 앞 문에서 돌아감(' + pk.ret + ')'; else { const c = pk.r.c; const lc = c.find((x) => x[0] === 'lumberjack'); if (!lc) why = '나무꾼 자리 없음(후보 밖)'; else { const best = c.filter((x) => x[0] !== 'lumberjack').reduce((m, x) => x[1] > m[1] ? x : m, ['-', -1]); if (lc[1] >= best[1]) why = '값 비교에서 나무꾼이 이김(' + pk.ret + ')'; else { why = '값 비교에서 짐(→ ' + best[0] + ')'; uncN++; if (pk.r.pw != null && pk.r.wc > 0) { const u = lc[1] * Math.max(0.05, pk.r.pw) / pk.r.wc; if (u > best[1]) unc++; } } } }
    sub[why] = (sub[why] || 0) + 1; }
  else { cut1 += cut; lj1 += lj; if (out > 0 && out >= burn) k = '㉣ 벤 것이 나감'; else if (cut > 0 && burn >= 0.9 * (cut + inn)) k = '㉢ 벤 만큼 그날 탐'; else k = '㉡ 나무꾼 있음 · 벤 것이 적음'; }
  K[k]++; }
const n = o.VD.length; console.log(`마을-날 ${n} · ` + Object.entries(K).map(([k, x]) => `${k} ${x}(${(100 * x / n).toFixed(1)} %)`).join(' · '));
console.log(`  ㉠ 속: ` + Object.entries(sub).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, x]) => `${k} ${x}`).join(' · '));
console.log(`  값 비교에서 진 ${uncN} 번 중 min(200) 이 없었으면 이겼을 것 ${unc}(${uncN ? (100 * unc / uncN).toFixed(1) : '-'} %)`);
console.log(`  나무꾼 있는 마을-날의 벰 ÷ 나무꾼 명-날 ${(cut1 / Math.max(1, lj1)).toFixed(2)}`);
// 덫 열둘 집 한 채
let tc = 0, tl = 0; for (const v of T12) { const X = o.LED[v] || {}; tc += (X['economy-sim.js:6494'] || [0])[0]; tl += (o.LJ[v] || [0])[0]; }
console.log(`\n## 덫 열둘: 벰 ${f0(tc)} ÷ 나무꾼 명-날 ${f0(tl)} = 한 명-날 ${(tc / Math.max(1, tl)).toFixed(2)} → 집 한 채 나무 17 = +${(17 / Math.max(1e-9, tc / Math.max(1, tl))).toFixed(1)} 명-날`);
// 덧 — 광산 깃발 원정
const FOODS = /^(food|rice|wheat|barley|millet|meat|fish|walnut|acorn|fruit|mulberry_fruit|vegetable|seaweed|shellfish|cooked_food)/;
const S = t17.SET.filter((r) => r[0] >= 36 && /^광산/.test(r[1]) && r[3]); const TLm = new Map(); for (const x of o.TL) TLm.set(x[0] + '|' + x[1] + '|' + x[2], x);
const Nof = (v, d) => { const k = d < 175 ? '100' : d < 325 ? '250' : '400'; const W = o.WOOD_BY_DAY[k]; const x = W && W.find((y) => y[0] === v); return x ? x[2] : null; };
let fa = 0, dd = [], alt = {}, ret = {}, fpos = 0, d30 = 0; for (const r of S) { ret[r[6]] = (ret[r[6]] || 0) + 1; alt[r[8]] = (alt[r[8]] || 0) + 1; if (r[12] > 0) fpos++; if (r[11] > 30) d30++; const t = TLm.get(r[0] + '|' + r[1] + '|' + r[2]); const N = Nof(r[1], r[0]); if (t && t[3] && N) { const a = t[3].filter((x) => x[0] === 'food').reduce((m, x) => m + x[1], 0); if (a > 0) { fa++; dd.push(a / N); } } }
dd.sort((a, b) => a - b); const top = (X) => Object.entries(X).sort((a, b) => b[1] - a[1]).slice(0, 6).map((e) => e.join(':')).join(' ');
console.log(`\n## 덧 — 광산 깃발 원정(정산 · 날 36 ~ 400) ${S.length} 번 · 앞날 곳간 > 0 ${fpos} · 곳간 30날 위 ${d30} · 실제 짐 ${top(ret)} · 깃발 없었으면 ${top(alt)}`);
if (dd.length) console.log(`  먹을 것(food)을 사 온 원정 ${fa} 번 · 한 번에 곳간을 불린 날치 가운데 ${dd[dd.length >> 1].toFixed(2)} · 사분 ${dd[dd.length >> 2].toFixed(2)} ~ ${dd[(3 * dd.length) >> 2].toFixed(2)} · 합 ${dd.reduce((t, x) => t + x, 0).toFixed(0)} 날치`);
