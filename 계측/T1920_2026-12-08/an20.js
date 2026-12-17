// T1920 표 — 끔 정본 판(off.json · obs20) + 존 로그(/tmp/sbc-xZcEBu)
const fs = require('fs');
const J = require('./off.json'); const LOG = fs.readFileSync(process.env.LOG || '/tmp/sbc-xZcEBu/sbc-1020.log', 'utf8');
const NM = J.names; const ix = (n) => NM.indexOf(n);
// 낱 → FE (보낸 원정 줄의 FE ÷ 낱 가운데 · 품목별)
const per = {}; for (const c of J.C) { if (c[5] > 0 && c[6] > 0) (per[c[4]] = per[c[4]] || []).push(c[6] / c[5]); if (c[8] > 0 && c[9] > 0) (per[c[7]] = per[c[7]] || []).push(c[9] / c[8]); }
const FEU = {}; for (const k in per) { const s = per[k].sort((a, b) => a - b); FEU[k] = s[s.length >> 1]; }
const fe = (r, q) => (FEU[r] || 0) * q;
const GR = new Set(['wheat', 'rice', 'barley', 'millet', 'soybean', 'sorghum', 'bean', 'beans']);
const ANIM = new Set(['meat', 'fish', 'salmon', 'shrimp', 'crab', 'oyster', 'shellfish', 'seaweed']);
// 로그 줄
const legs = []; let m;
const reO = /캐러밴#(\d+) 출발: (\S+)→(\S+) ([a-z_]+)×([\d.]+)[^\n]*?econ d(\d+)→d(\d+)/g;
while ((m = reO.exec(LOG))) legs.push({ k: 'out', id: +m[1], from: m[2], to: m[3], res: m[4], q: +m[5], d: +m[6], arr: +m[7] });
const reR = /캐러밴#(\d+) 귀환 출발: (\S+)→(\S+)(?: ([a-z_]+)×([\d.]+))?[^\n]*?econ d(\d+) 도착/g;
while ((m = reR.exec(LOG))) legs.push({ k: 'ret', id: +m[1], from: m[2], to: m[3], res: m[4] || null, q: m[5] ? +m[5] : 0, arr: +m[6] });
const byId = new Map(); for (const l of legs) if (l.k === 'out') byId.set(l.id, l);
module.exports = { J, NM, ix, FEU, fe, legs, byId, GR, ANIM };
if (require.main === module) {
  const out = []; const P = (s) => out.push(s);
  for (const vn of ['농촌10', '농촌18']) { const i = ix(vn);
    const rows = new Map(J.V.filter((x) => x[1] === i).map((x) => [x[0], x]));
    P(`\n### ${vn} — 끔 정본(1020 · 400날 · 열흘 덩이 · FE = 사람 하루 먹는 양 1)\n`);
    P('| 날 | 달 | 사람 · 농부(끝) | 든 곡식 FE | 든 그 밖 FE(채집 · 고기 · food) | 먹은 FE | 남이 실어 옴 FE(번) | 제 캐러밴이 사 옴 FE(번) | 내보낸 먹을것 FE(번) · 받아 올 것 | 곳간 FE(끝) · 날치 | 쌀 값 ÷ 세계 가운데 |'); P('|---|---|---|---|---|---|---|---|---|---|---|');
    const CAL = require('/home/user/Mini/server/calendar');
    for (let d0 = 60; d0 < 260; d0 += 10) { let gr = 0, ot = 0, eat = 0; let end = null;
      for (let d = d0; d < d0 + 10; d++) { const r = rows.get(d); if (!r || !r[2]) continue; end = r; for (const [k, q] of Object.entries(r[11])) { const f = fe(k, q) || 0; } gr += 0; eat += r[6]; }
      // 든 것: 품목별 FE(관찰기 P 칸은 낱 · 품목 FE 는 그 마을 장부 환산과 같게 FEU)
      for (let d = d0; d < d0 + 10; d++) { const r = rows.get(d); if (!r || !r[2]) continue; for (const [k, q] of Object.entries(r[11])) { const f = (FEU[k] != null ? FEU[k] : (k === 'food' ? 1 : 0)) * q; if (GR.has(k)) gr += f; else ot += f; } }
      let ain = 0, an = 0, bin = 0, bn = 0, xo = 0, xn = 0; const rr = {};
      for (const l of legs) { if (l.k === 'out' && l.to === vn && l.arr >= d0 && l.arr < d0 + 10 && FEU[l.res] > 0) { ain += fe(l.res, l.q); an++; }
        if (l.k === 'ret' && l.to === vn && l.arr >= d0 && l.arr < d0 + 10 && l.res && FEU[l.res] > 0) { bin += fe(l.res, l.q); bn++; }
        if (l.k === 'out' && l.from === vn && l.d >= d0 && l.d < d0 + 10 && FEU[l.res] > 0) { xo += fe(l.res, l.q); xn++; } }
      for (const c of J.C) if (c[2] === i && c[0] >= d0 && c[0] < d0 + 10 && c[6] > 0) rr[c[10]] = (rr[c[10]] || 0) + 1;
      const dt = CAL.dateOf(d0); const pr = end ? end[7] : null;
      P(`| ${d0} ~ ${d0 + 9} | ${dt.month}월 ${dt.dom}일 | ${end ? end[2] + ' · ' + end[3] : '-'} | ${gr.toFixed(0)} | ${ot.toFixed(0)} | ${eat.toFixed(0)} | ${ain.toFixed(0)}(${an}) | ${bin.toFixed(0)}(${bn}) | ${xo.toFixed(0)}(${xn})${Object.keys(rr).length ? ' · ' + Object.entries(rr).map(([k, n]) => k + ' ' + n).join(' ') : ''} | ${end ? end[4].toFixed(0) + ' · ' + (end[4] / end[2]).toFixed(1) : '-'} | ${pr == null ? '-' : pr} |`); }
  }
  fs.writeFileSync('cal.md', out.join('\n') + '\n'); console.log(out.join('\n'));
  console.log('\nFEU', JSON.stringify(Object.fromEntries(Object.entries(FEU).filter(([k, v]) => v > 0).map(([k, v]) => [k, +v.toFixed(3)]))));
}
