'use strict';
// T2430 — 판 기록에서 내려놓기 단추 토막 세기: 그때 칸 · 내려놓은 것이 그 칸(과 이어 만들 것)의 재료였나 · 그 뒤 같은 것을 도로 채운 분
// 쓰는 법: node drops.js [-v] 이름=run.json …      (판틀 guest88 ~ 92 의 run.json · 삯 내려놓기 `onbPayPack` 은 단추 누름으로만 남는다)
const fs = require('fs'), V = process.argv.includes('-v'), KO = { 돌: 'stone', 나무: 'wood', 잔가지: 'twig', 풀: 'fiber', 자갈: 'pebble' };
const RC = { 곡괭이: { wood: 3, stone: 5 }, '조잡한 돌도끼': { pebble: 2, twig: 1, fiber: 2 }, '조잡한 돌괭이': { pebble: 3, twig: 1, fiber: 2 }, 도끼: { wood: 5, stone: 2 } };
const LOT = { wood: 12, stone: 8 };
function matOf(g) {   // 칸 글이 말하는 만들 것 → 재료
  const m = {}, add = (c) => { for (const k of Object.keys(c)) m[k] = (m[k] || 0) + c[k]; };
  for (const k of Object.keys(RC)) if (new RegExp(`제작 창에서 ${k}[을를] 만드|(^|[ .])${k}[을를] 만들려면|(^|[ .])${k}에 .+ 듭니다|(^|[ .])${k}[이가] 있어야 .+제작 창에서 만들 수`).test(g)) add(RC[k]);
  return m;
}
console.log('| 판 · 손님 | 내려놓은 번 | 만들 재료를 버린 번 | 터 재료(배고픔 · 목마름 걸음 · 돌아와 줍기) | 재료 아님 | 도로 채우는 데 든 분 |\n|---|---|---|---|---|---|');
for (const a of process.argv.slice(2).filter((x) => x !== '-v')) {
  const [nm, f] = a.split(/=(.*)/), R = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const g of R.guests) {
    const n = { all: 0, mat: 0, lot: 0, no: 0, min: 0 }, segs = g.segs || [];
    for (const ac of g.acts || []) {
      const b = ac.acts.map((x) => /^단추 (?:사라짐 )?(\S+) (\d+)개 내려놓기$/.exec(x)).find(Boolean); if (!b) continue;
      n.all++;
      const k = KO[b[1]] || b[1], i = segs.findIndex((s) => s.start <= ac.sec && s.end >= ac.sec), s = segs[i] || {}, txt = `${s.item} ${s.guide || ''}`, m = matOf(String(s.guide || ''));
      const next = segs.slice(i + 1).find((q) => q.inv && q.start > ac.sec), left = next ? next.inv[k] || 0 : 0;   // 내려놓은 뒤 첫 토막의 가방
      let kind = 'no'; if (m[k] && left < m[k]) kind = 'mat'; else if (LOT[k] && left < LOT[k] && /배가 고픕|목이 마릅|터 잡|터에 쓸|빈터/.test(txt)) kind = 'lot';
      let min = 0; if (kind === 'mat') { const q = segs.slice(i + 1).find((x) => x.inv && x.start > ac.sec && (x.inv[k] || 0) >= m[k]); min = ((q ? q.start : (segs[segs.length - 1] || {}).end || ac.sec) - ac.sec) / 60; }
      n[kind]++; n.min += min;
      if (V) console.log(`  ${(ac.sec / 60).toFixed(1)}분 ${b[1]} ${b[2]} · 남은 ${left} · ${kind}${min ? ` · ${min.toFixed(1)}분` : ''} · ${s.item} | ${String(s.guide || '').slice(-90)}`);
    }
    console.log(`| ${nm} ${g.vname} | ${n.all} | ${n.mat} | ${n.lot} | ${n.no} | ${n.min.toFixed(1)} |`);
  }
}
