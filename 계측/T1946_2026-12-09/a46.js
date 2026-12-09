// a46.js — T1946 표: node a46.js table <tag> | arms <tag...> | clothes <tag>
const fs = require('fs'); const D = '/home/user/t1946/'; const [mode, ...tags] = process.argv.slice(2);
const SIX = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20'], WAT = ['농촌7', '농촌11', '농촌8'], OTH = ['농촌16', '농촌3', '임업6'], V12 = SIX.concat(WAT, OTH);
const L = (p) => JSON.parse(fs.readFileSync(p));
const TOOLS = { tool: 1, bronze_tool: 1, iron_tool: 1 };
const med = (a) => { const s = a.filter((x) => x != null && isFinite(x)).sort((p, q) => p - q); return s.length ? s[s.length >> 1] : null; };
const f2 = (x, d = 2) => x == null ? '—' : (+x).toFixed(d);
if (mode === 'table') { const tag = tags[0]; const E = L(D + tag + '.e.json'), J = L(D + tag + '.json');
  // 판 마을 돌 나감(날마다) — lab41 흐름
  const sOut = new Map(); for (const [d, , fl] of J.D) for (const vn in fl) { const o = fl[vn]; const a = o['out:stone'] || 0; if (a > 0) { if (!sOut.has(vn)) sOut.set(vn, new Map()); sOut.get(vn).set(d, a); } }
  const reOut = (vn, d, amt) => { const m = sOut.get(vn); if (!m) return false; let s = 0; for (let k = d; k <= d + 10; k++) s += m.get(k) || 0; return s >= amt; };
  const C = E.cols; const ix = (k) => C.indexOf(k);
  const rows = E.EV.filter((e) => TOOLS[e[4]]);
  const cls = (e) => { const cg = e[15] || []; const food = cg.filter((x) => x[2]).reduce((s, x) => s + x[1], 0), st = cg.filter((x) => x[0] === 'stone').reduce((s, x) => s + x[1], 0);
    if (food > 0 && food >= st) return e[14] < 30 ? 'A 먹을 것 · 30날치 밑' : 'B 먹을 것 · 30날치 위'; if (st > 0) return reOut(e[3], e[0], st) ? 'C 돌 · 열흘 안 다시 나감' : 'D 돌 · 남음'; return 'E 그 밖'; };
  const groups = V12.map((v) => [v, rows.filter((e) => e[3] === v)]).concat([['여섯 합', rows.filter((e) => SIX.includes(e[3]))], ['세계 합', rows]]);
  console.log('| 판 마을 | 나간 연장 | 줄 수 | 낱 캐러밴 : 바구니 | 고른 길(떠날 때 · 떠날 때 산 마을 굶음 · 정산 때 다시) | 값 비 가운데 | 둘째 값 비 가운데 | 문에 걸린 짐 가운데 | 곳간 연장 ÷ 사람(앞 → 뒤 · 가운데) | 먹을 것 날치 가운데 | 치른 값 ÷ 연장(가운데) | A 먹을 것 · 30날치 밑 | B 먹을 것 · 30날치 위 | C 돌 · 다시 나감 | D 돌 · 남음 | E 그 밖 |');
  console.log('|' + '---|'.repeat(16));
  for (const [nm, g] of groups) { const q = g.reduce((s, e) => s + e[5], 0); if (!g.length) { console.log(`| ${nm} | 0 |` + ' — |'.repeat(14)); continue; }
    const one = g.filter((e) => e[1] === 'one'), bk = g.filter((e) => e[1] === 'bask'); const qo = one.reduce((s, e) => s + e[5], 0), qb = q - qo;
    const hw = (h) => one.filter((e) => e[7] === h).reduce((s, e) => s + e[5], 0);
    const by = {}; for (const e of g) { const k = cls(e); by[k] = (by[k] || 0) + e[5]; }
    const pc = (k) => { const a = Object.keys(by).find((x) => x[0] === k); return a ? `${f2(by[a], 0)}(${f2(100 * by[a] / q, 0)} %)` : '0'; };
    const sb = med(g.map((e) => e[13] / Math.max(1, e[12]))), sa = med(g.map((e) => (e[13] - e[5]) / Math.max(1, e[12])));
    console.log(`| ${nm} | ${f2(q, 0)} | ${g.length} | ${f2(qo, 0)} : ${f2(qb, 0)} | ${f2(hw('dep'), 0)} · ${f2(hw('dep-crisis'), 0)} · ${f2(hw('settle'), 0)} | ${f2(med(one.map((e) => e[8])))} | ${f2(med(one.map((e) => e[10])))} | ${f2(med(one.map((e) => e[11])), 0)} | ${f2(sb)} → ${f2(sa)} | ${f2(med(g.map((e) => e[14])), 1)} | ${f2(med(one.map((e) => e[6] / e[5])))} | ${pc('A')} | ${pc('B')} | ${pc('C')} | ${pc('D')} | ${pc('E')} |`); }
  console.log('\n| 판 마을 | 연장을 사 간 캐러밴이 실어 온 짐: 먹을 것 · 돌 · 그 밖(낱 합) | 그 밖 위 셋 |'); console.log('|---|---|---|');
  for (const [nm, g] of groups) { let fo = 0, st = 0, ot = 0; const oth = {}; for (const e of g) for (const x of (e[15] || [])) { if (x[2]) fo += x[1]; else if (x[0] === 'stone') st += x[1]; else { ot += x[1]; oth[x[0]] = (oth[x[0]] || 0) + x[1]; } }
    console.log(`| ${nm} | ${f2(fo, 0)} · ${f2(st, 0)} · ${f2(ot, 0)} | ${Object.entries(oth).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([r, a]) => r + ' ' + a.toFixed(0)).join(', ') || '—'} |`); }
  // 값 줄
  console.log('\n| 판 마을 | 연장 한 개 쓰는 값 ÷ 받은 값(가운데 · 낱 캐러밴 줄) | 1 넘는 줄 몫 | 쓰는 값(먹을 것 낱 · 50 농부-날) |'); console.log('|---|---|---|---|');
  for (const nm of V12) { const g = rows.filter((e) => e[3] === nm && e[1] === 'one' && e[5] > 0); const r = g.map((e) => { const [fert, q] = e[18]; const gain = 1.5 * (fert || 0) * Math.max(0, (q || 1.4) - 0.25) * 50; const pf = e[17][1]; return [gain, pf > 0 ? gain * pf / (e[6] / e[5]) : null]; });
    console.log(`| ${nm} | ${f2(med(r.map((x) => x[1])))} | ${r.length ? f2(100 * r.filter((x) => x[1] > 1).length / r.length, 0) + ' %' : '—'} | ${f2(med(r.map((x) => x[0])), 1)} |`); }
  // 옷 줄
  const cl = E.EV.filter((e) => e[4] === 'clothes'); const cq = cl.reduce((s, e) => s + e[5], 0), cu = cl.filter((e) => e[13] / Math.max(1, e[12]) < 1).reduce((s, e) => s + e[5], 0);
  console.log(`\n옷: 되사 감으로 나간 옷 ${f2(cq, 1)} · 그 가운데 판 마을 옷 ÷ 사람 < 1 이던 몫 ${cq ? f2(100 * cu / cq, 1) : '—'} %(줄 ${cl.length})`);
  console.log(`훅: ${JSON.stringify(E.hit)} · 되사 감 연장 줄 ${rows.length} · 닿음 줄 ${E.ARR.length}`); }
if (mode === 'arms') { console.log('| 팔 · 시드 | 세계 사람 | 빈 마을 | 여섯 사람 | 여섯 석기 쥔 몫(1 ~ 800 · 366 ~ 800) | 여섯 농부 1인 FE | 여섯에 닿은 캐러밴(낱 · 바구니) | 그 먹을 것 양 | 여섯이 내준 연장 | 물가 셋 석기 쥔 몫 |'); console.log('|' + '---|'.repeat(10));
  for (const tag of tags) { const J = L(D + tag + '.json'), E = L(D + tag + '.e.json'); const log = fs.readFileSync(D + tag + '.log', 'utf8'); const m = log.match(/여덟 수\s+인구 (\d+) · 소멸 (\d+)/);
    const last = J.D[J.D.length - 1][1]; const i6 = SIX.map((n) => J.names.indexOf(n)); const six = i6.reduce((s, i) => s + last[i][0], 0);
    const sh = (vs, a, b) => { let s = 0, n = 0; for (const [d, R] of J.D) { if (d < a || d > b) continue; for (const nm of vs) { const x = R[J.names.indexOf(nm)]; if (x[2]) { s += x[3] * x[2]; n += x[2]; } } } return n ? s / n : null; };
    let fa = 0, fe = 0; for (const [d, R] of J.D) for (const i of i6) { fa += R[i][1]; fe += R[i][11] + 0.72 * R[i][13]; }
    const ar = E.ARR.filter((a) => SIX.includes(a[3])); const ao = ar.filter((a) => a[1] === 's').length, ab = ar.length - ao; const af = ar.reduce((s, a) => s + a[4], 0);
    const tq = E.EV.filter((e) => TOOLS[e[4]] && SIX.includes(e[3])).reduce((s, e) => s + e[5], 0);
    console.log(`| ${tag} | ${m ? (+m[1]).toLocaleString() : '?'} | ${m ? m[2] : '?'} | ${six} | ${f2(100 * sh(SIX, 1, 800), 0)} % · ${f2(100 * sh(SIX, 366, 800), 0)} % | ${f2(fe / fa)} | ${ao} · ${ab} | ${f2(af, 0)} | ${f2(tq, 0)} | ${f2(100 * sh(WAT, 1, 800), 0)} % |`); } }
