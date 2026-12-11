// 덧 ㉡ — 나무꾼이 있는데 벤 것이 적은 마을-날: 벰 ÷ (나무꾼 × 0.9 × 땅 숲 × 0.97) = 숙련 × 연장 배수 (economy-sim.js:254 · 6435 · 6494)
for (const s of [1020, 7]) { globalThis.E0 = 0; const o = require('/tmp/t2025/obs-canon2.s' + s + '.json'); const F = []; let n = 0, need = [], cutA = [], ljA = [], lwA = [];
  for (const r of o.VD) { const [day, v, lj, cap, lw, wd, pk, S] = r; if (!(lj > 0)) continue; const g = (k) => S[k] || 0;
    const cut = g('economy-sim.js:6494'), burn = -(g('economy-sim.js:7401') + g('economy-sim-v2.js:1273')), out = -(g('economy-sim-v2.js:2206') + g('economy-sim-v2.js:2893') + g('economy-sim-v2.js:2966')), inn = g('economy-sim-v2.js:2850') + g('economy-sim-v2.js:2960');
    if (out > 0 && out >= burn) continue; if (cut > 0 && burn >= 0.9 * (cut + inn)) continue; if (!Object.keys(S).length) { E0 = (typeof E0 === "undefined" ? 0 : E0) + 1; continue; } n++;
    F.push(cut / (lj * 0.9 * lw * 0.97)); need.push(burn); cutA.push(cut); ljA.push(lj); lwA.push(lw); }
  const md = (a) => { a = a.slice().sort((x, y) => x - y); return a[a.length >> 1]; }; const q = (a, p) => { a = a.slice().sort((x, y) => x - y); return a[Math.floor(a.length * p)]; };
  const z = F.filter((x) => x === 0).length, low = F.filter((x) => x > 0 && x < 0.5).length;
  console.log(`시드 ${s} ㉡ 가운데 그날 창에 나무 움직임이 아예 없음(마을 틱이 창 밖) ${E0} · 남은 ㉡ ${n} 마을-날 · 숙련 × 연장 배수 가운데 ${md(F).toFixed(2)}(사분 ${q(F, .25).toFixed(2)} ~ ${q(F, .75).toFixed(2)}) · 0 인 날 ${z} · 0.5 밑 ${low} · 나무꾼 가운데 ${md(ljA)} · 땅 숲 가운데 ${md(lwA)} · 벰 가운데 ${md(cutA).toFixed(2)} · 그날 땔감 + 취사 가운데 ${md(need).toFixed(2)}`); }
