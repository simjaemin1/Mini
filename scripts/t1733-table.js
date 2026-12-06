// (@regress 없음 — 표 기계 · 러너 밖 · T1733 · 판정 0 · 제품 무접촉)
// === scripts/t1733-table.js — 뜬 세계(날 800)에서 이어 돌린 판(t1719-observe 원자료 · 칸 41 + deaths) → 켠 뒤 30날 덩이 · 켠 뒤 365날 줄 ===
//   node scripts/t1733-table.js <팔>:<파일.json> … > 표.md   (요약 JSON 은 T1733_SUM=<파일>)
//   자는 T1724 · T1730 그대로: 굶는 마을-날 = 굶는 사람 > 0 · 굶어 죽음 = 관찰기 사람 장부 · ㉯ = 뒤 365날 안에 그 마을이 굶은 출생 ·
//   묶은 장치 = T1719 깎임 사다리(깎인 날 가운데 가장 큰 장치) · 1인 순 흐름 = (거둠 + 들여옴 − 내보낸 먹을 것 짐) ÷ 사람-날.
'use strict';
const fs = require('fs'), zlib = require('zlib');
const R = 0.04, YEAR = 365;
const load = (f) => JSON.parse(/\.gz$/.test(f) ? zlib.gunzipSync(fs.readFileSync(f)) : fs.readFileSync(f, 'utf8'));
const f2 = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
const pc = (a, b) => (b > 0 ? (100 * a / b).toFixed(1) : '—');
const DEV = ['집 문', 'K:자리', 'K:생산', 'K:땔감', '먹을 것 문', '그 밖'];
const out = [], sum = {}; const P = (s) => out.push(s);
function analyse(arm, file) {
  const J = load(file), C = {}; J.cols.forEach((c, i) => (C[c] = i));
  const d0 = J.rows.reduce((m, r) => Math.min(m, r[C.d]), Infinity), lastD = J.rows.reduce((m, r) => Math.max(m, r[C.d]), 0);
  const nV = J.vill.length, byV = Array.from({ length: nV }, () => []); for (const r of J.rows) byV[r[C.vi]].push(r);
  const flow = (r) => (r[C.prodFE] || 0) + (r[C.impFE] || 0) - (r[C.expFE] || 0);
  const binding = (r) => {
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
  const NB = Math.ceil((lastD - d0 + 1) / 30), B = Array.from({ length: NB }, () => ({ born: 0, B: 0, sv: 0, dead: 0, flow: 0, nd: 0, endN: 0, endFE: 0, cut: 0, dev: {}, jF: 0, jS: 0, jL: 0, jM: 0, jN: 0 }));
  const bi = (d) => Math.floor((d - d0) / 30);
  const Y = { born: 0, sv: 0, dead: 0, cut: 0, dev: {}, B: 0, bornW: 0, N0: 0, N1: 0, minN: Infinity };
  const dayN = new Map();
  for (const L of byV) {
    L.sort((a, b) => a[C.d] - b[C.d]); const n = L.length;
    const cS = new Int32Array(n + 1); for (let i = 0; i < n; i++) cS[i + 1] = cS[i] + ((L[i][C.starveN] || 0) > 0 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const r = L[i], b = B[bi(r[C.d])], st = (r[C.starveN] || 0) > 0 ? 1 : 0, dv = binding(r), inY = r[C.d] < d0 + YEAR;
      dayN.set(r[C.d], (dayN.get(r[C.d]) || 0) + r[C.N1]);
      b.born += r[C.born]; b.sv += st; b.flow += flow(r); b.nd += r[C.N0];
      if (dv) { b.cut++; b.dev[dv] = (b.dev[dv] || 0) + 1; }
      b.jF += r[C.jFarm] || 0; b.jS += r[C.jFish] || 0; b.jL += r[C.jLumb] || 0; b.jM += r[C.jMine] || 0; b.jN += r[C.N1];
      if ((r[C.d] - d0 + 1) % 30 === 0 || r[C.d] === lastD) { b.endN += r[C.N1]; b.endFE += r[C.FE] || 0; }
      if (inY) { Y.born += r[C.born]; Y.sv += st; if (dv) { Y.cut++; Y.dev[dv] = (Y.dev[dv] || 0) + 1; } }
      if (r[C.born] > 0 && i + YEAR <= n) { const bad = cS[i + YEAR] - cS[i] > 0; if (bad) b.B += r[C.born]; if (inY) { Y.bornW += r[C.born]; if (bad) Y.B += r[C.born]; } }
    }
  }
  for (const [d] of J.deaths || []) { const b = B[bi(d)]; if (b) b.dead++; if (d < d0 + YEAR) Y.dead++; }
  Y.N0 = dayN.get(d0) || 0; Y.N1 = dayN.get(d0 + YEAR - 1) || 0; Y.Nend = dayN.get(lastD) || 0;
  for (const [d, x] of dayN) if (d < d0 + YEAR && x < Y.minN) Y.minN = x;
  const deadAll = (J.deaths || []).length;
  sum[arm] = { d0, lastD, Y, deadAll, B };
  P(`\n## ${arm} (날 ${d0} ~ ${lastD} · ${nV}마을 · 굶어 죽음 ${deadAll})\n`);
  P(`- 켠 뒤 365날(날 ${d0} ~ ${d0 + YEAR - 1}): 굶어 죽음 **${Y.dead}** · 굶는 마을-날 ${Y.sv} · 사람 ${Y.N0} → ${Y.N1}(가장 낮은 날 ${Y.minN}) · 출생 ${Y.born} · ㉯ 출생 ${Y.B}/${Y.bornW} · 묶은 장치(깎인 날 %) ${DEV.map((k) => k + ' ' + pc(Y.dev[k] || 0, Y.cut)).join(' · ')} · 날 ${lastD} 사람 ${Y.Nend}`);
  P('\n| 날 | 덩이 끝 사람 | 출생 | 굶어 죽음 | 굶는 마을-날 | 세계 곳간 날치 | 1인 순 흐름 | 묶은 장치 % ' + DEV.join(' · ') + ' | 직업 몫 % 농 · 어 · 나무꾼 · 광 | ㉯ 출생 |');
  P('|---|---|---|---|---|---|---|---|---|---|');
  B.forEach((b, k) => P(`| ${d0 + 30 * k}–${Math.min(lastD, d0 + 30 * k + 29)} | ${b.endN} | ${b.born} | ${b.dead} | ${b.sv} | ${f2(b.endFE / Math.max(1, b.endN), 1)} | ${f2(b.flow / Math.max(1, b.nd))} | ${DEV.map((x) => pc(b.dev[x] || 0, b.cut)).join(' · ')} | ${[b.jF, b.jS, b.jL, b.jM].map((x) => pc(x, b.jN)).join(' · ')} | ${b.B} |`));
}
for (const a of process.argv.slice(2)) { const i = a.indexOf(':'); analyse(a.slice(0, i), a.slice(i + 1)); }
process.stdout.write('# T1733 표 — 날 800 뜬 세계에서 이어 돌림(AA = A 그대로 · Cm = main 코드 C 묶음 · Cs = S5 가지 코드 C 묶음)\n' + out.join('\n') + '\n');
if (process.env.T1733_SUM) fs.writeFileSync(process.env.T1733_SUM, JSON.stringify(sum, null, 1));
