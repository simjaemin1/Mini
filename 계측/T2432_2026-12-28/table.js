#!/usr/bin/env node
// [T2432] near-hook.js 가 뜬 json → 마을마다 "여기서 모아 지고 가기" ↔ "맨몸으로 가서 빈터 둘레에서 모으기" 분 견줌
//   node table.js [-v] 이름=near.json …   (걸음 2칸/초 · 무게 곡선 = 서버 Carry · 재료 = 터 값 · 때리는 초는 양쪽 같아 뺌)
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..'), fs = require('fs');
const Carry = require(path.join(ROOT, 'server/carry.js')), W = { wood: 3, stone: 4 }, COST = { wood: 12, stone: 8 }, CAP = 25, V = 2;
const mul = (kg) => { const C = Carry.MOVE_CURVE, r = kg / CAP; if (r <= C[0][0]) return C[0][1]; for (let i = 1; i < C.length; i++) if (r <= C[i][0]) return C[i - 1][1] + (C[i][1] - C[i - 1][1]) * (r - C[i - 1][0]) / (C[i][0] - C[i - 1][0]); return C[C.length - 1][1]; };
const min = (steps, kg) => steps / (V * mul(kg)) / 60;
// 한 자리(tree · rock 걸음)에서 둘을 모으고 D 걸음을 가는 분 — 가까운 것부터(사이 걸음은 두 걸음의 합을 넘지 않는다 → 그 합으로 넉넉히)
const tour = (n, kg0, D) => { const a = n.tree.d <= n.rock.d ? ['tree', 'rock'] : ['rock', 'tree'], w = { tree: W.wood * COST.wood, rock: W.stone * COST.stone };
  return min(n[a[0]].d, kg0) + min(Math.hypot(n.tree.at[0] - n.rock.at[0], n.tree.at[1] - n.rock.at[1]), kg0 + w[a[0]]) + min(D == null ? n[a[1]].d : D, kg0 + w.tree + w.rock); };
const both = (n) => !!(n && n.tree && n.rock), q = (L, p) => { const s = L.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
module.exports = { tour, both, min };
if (require.main === module) main();
function main() { const vb = process.argv.includes('-v'), all = {};
for (const a of process.argv.slice(2).filter((x) => x.includes('='))) {
  const [nm, f] = a.split('='), R = JSON.parse(fs.readFileSync(f, 'utf8')), rows = [];
  const lots = R.filter((v) => v.lotNear), ok = lots.filter((v) => both(v.lotNear));
  console.log(`\n== ${nm}: 마을 ${R.length} · 터 자리 있음 ${lots.length} · 빈터에서 나무 닿음 ${lots.filter((v) => v.lotNear.tree).length} · 바위 닿음 ${lots.filter((v) => v.lotNear.rock).length} · 둘 다 ${ok.length}`);
  console.log(`   빈터 → 나무 걸음 가운데/90%/최대 ${[.5, .9, 1].map((p) => q(ok.map((v) => v.lotNear.tree.d), p)).join('/')} · 바위 ${[.5, .9, 1].map((p) => q(ok.map((v) => v.lotNear.rock.d), p)).join('/')}`);
  for (const v of R) { if (!v.lotNear) { rows.push({ v: v.name, k: '터 자리 없음' }); continue; }
    const P = [{ at: '제 마을', D: v.home.D, near: v.home.near, home: 1 }].concat((v.nbr || []).map((x) => ({ at: x.name, D: x.D != null ? x.D : x.route, est: x.D == null, near: x.near })));
    for (const p of P) { if (p.D == null) continue; const o = { v: v.name, at: p.at, home: !!p.home, D: p.D, est: p.est, lt: v.lotNear.tree && v.lotNear.tree.d, lr: v.lotNear.rock && v.lotNear.rock.d, ht: p.near && p.near.tree && p.near.tree.d, hr: p.near && p.near.rock && p.near.rock.d };
      for (const kg of [0, 50]) { const h = both(p.near) ? tour(p.near, kg, p.D) : null, t = both(v.lotNear) ? min(p.D, kg) + tour(v.lotNear, kg) : null; o['h' + kg] = h; o['t' + kg] = t; o['g' + kg] = h != null && t != null ? h - t : null; }
      rows.push(o); } }
  for (const [lab, S] of [['제 마을에서 문', rows.filter((r) => r.home)], ['이웃 마을에서 문', rows.filter((r) => r.at && !r.home)]]) for (const kg of [0, 50]) { const G = S.filter((r) => r['g' + kg] != null), w = G.filter((r) => r['g' + kg] > 0);
    console.log(`   ${lab} · 다른 짐 ${kg} kg: 자리 ${S.length}(마을 ${new Set(S.map((r) => r.v)).size}) · 셈 됨 ${G.length} · 빈터 둘레가 빠름 ${w.length}(마을 ${new Set(w.map((r) => r.v)).size}) · 줄어드는 분 가운데/최대 ${[.5, 1].map((p) => (q(w.map((r) => r['g' + kg]), p) || 0).toFixed(1)).join('/')} · 여기가 빠름 ${G.length - w.length}`); }
  const best = new Map(); for (const r of rows) if (r.g0 != null && (!best.has(r.v) || r.g0 > best.get(r.v).g0)) best.set(r.v, r);
  const T = [...best.values()].sort((a, b) => b.g0 - a.g0); console.log(`   한 자리라도 빈터 둘레가 빠른 마을 ${T.filter((r) => r.g0 > 0).length} ÷ ${R.length}`); all[nm] = T;
  const show = (r) => `   ${r.v} ← ${r.at} ${r.D}${r.est ? '(길)' : ''}걸음 · 여기 나무 ${r.ht} 바위 ${r.hr} · 빈터 나무 ${r.lt} 바위 ${r.lr} · 여기서 ${r.h0 && r.h0.toFixed(1)}분 ↔ 빈터 ${r.t0 && r.t0.toFixed(1)}분 = ${r.g0 && r.g0.toFixed(1)} (50 kg 짐: ${r.g50 && r.g50.toFixed(1)})`;
  console.log((vb ? rows.filter((r) => r.at) : T.slice(0, 6)).map(show).join('\n'));
  const no = lots.filter((v) => !both(v.lotNear)); if (no.length) console.log('   빈터 둘레 모자람: ' + no.map((v) => `${v.name}(나무 ${v.lotNear.tree && v.lotNear.tree.d} · 바위 ${v.lotNear.rock && v.lotNear.rock.d})`).join(' · '));
}
}
