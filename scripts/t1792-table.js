// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1792 할 일 1 · 2 · 덧붙임) Ⓑ 판(관찰기 imp92 · leave74)에서 "앞으로 들어올 식량" 읽기 다섯 ÷ 실제
// 쓰는 법: node scripts/t1792-table.js <판 폴더> <내보낼 폴더>
//   실제 R(t) = t + 1 ~ t + H 날 곳간에 닿은 주식 넷(food · cooked_food · fish · meat — `foodImported` 가 세는 넷 · 제 캐러밴이 집에 내린 것 · 안 판 짐 뺌)의 하루 평균.
//     H = 그날 떠남 줄의 H(t1297NeedDays). t + H > 400 인 날은 셈 밖.
//   읽기(같은 단위): P0 = `_importEMA`(α 0.01 · 그날 셈이 읽은 값) · P1 = 같은 날 계열의 α = 1 ÷ H(그날 H) EMA(첫날 0 · `_importEMA` 와 같은 시작)
//     P2 = t − H + 1 ~ t 날 실제 평균(날이 모자라면 있는 날 수로) · P3 = 그날 길 위 제 캐러밴의 돌아오는 짐 가운데 주식 넷 ÷ H
//     P4 = P2 + P3(지난 H 날 흐름 + 이미 길 위의 것 — 겹치지 않는 두 칸의 합 · 새 수 0)
//   묶음: 세계 51 · 들여옴으로 사는 다섯(T1785 Ⓑ 순) · T1770 여섯 × 봄 ~ 가을(겨울 밖) · 겨울(275 ~ 364) · 곳간 0 뒤 30날(그 마을 곳간 F < N 첫날부터 30날)
//   칸: 읽기 ÷ 실제의 p10 · 가운데 · p90 · > 1.5 몫 · < 0.67 몫(R > 0 인 마을-날) · R = 0 인 마을-날 수와 그 가운데 읽기 > 0.1 × N(하루 먹을 것의 10 %) 몫
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DIR, OUTD] = process.argv.slice(2);
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR, f))));
const R2 = (x) => x == null || !isFinite(x) ? null : Math.round(x * 100) / 100;
const IM = gz('imp92.json.gz').rows, LV = gz('leave74.json.gz').rows;
const lv = new Map(); for (const r of LV) lv.set(r.v + '|' + r.d, r);
const byV = {}; for (const r of IM) (byV[r.v] || (byV[r.v] = [])).push(r);
const FIVE = ['광산7', '광산1', '농촌10', '농촌18', '농촌14'], SIX = ['광산5', '농촌11', '농촌17', '어촌8', '광산6', '농촌10'];
const PS = ['P0', 'P1', 'P2', 'P3', 'P4'];
const pts = [];   // { v, d, N, R, Rfe, P0..P4, seas, after0 }
let chk = { own4: 0, dI: 0 };
for (const [v, rs0] of Object.entries(byV)) {
  const rs = rs0.slice().sort((a, b) => a.d - b.d), by = new Map(rs.map((r) => [r.d, r]));
  const last = rs[rs.length - 1].d;
  let p1 = 0, d0 = null;
  for (const r of rs) { const l = lv.get(v + '|' + r.d); if (d0 == null && l && l.F < l.N) d0 = r.d; }
  chk.own4 += rs.reduce((s, r) => s + (r.own4 || 0), 0); chk.dI += (rs[rs.length - 1].I || 0);
  for (const r of rs) {
    const l = lv.get(v + '|' + r.d); if (!l) continue;
    const H = Math.max(1, Math.round(l.H || 30));
    p1 = (1 - 1 / H) * p1 + (1 / H) * (r.own4 || 0);
    if (r.d + H > last) continue;
    let s = 0, sf = 0; for (let k = r.d + 1; k <= r.d + H; k++) { const x = by.get(k); if (x) { s += x.own4 || 0; sf += (x.ownFE || 0) + (x.visFE || 0); } }
    let q = 0, n = 0; for (let k = r.d - H + 1; k <= r.d; k++) { const x = by.get(k); if (x) { q += x.own4 || 0; n++; } }
    const P2 = n ? q / n : 0, P3 = (r.in4 || 0) / H;
    pts.push({ v, d: r.d, N: r.N || l.N, R: s / H, Rfe: sf / H, P0: l.Imp != null ? l.Imp : r.E, P1: p1, P2, P3, P4: P2 + P3,
      seas: r.d >= 275 && r.d <= 364 ? 'win' : 'grow', after0: d0 != null && r.d >= d0 && r.d < d0 + 30 });
  }
}
function stat(list, P) {
  const pos = list.filter((x) => x.R > 0), zero = list.filter((x) => !(x.R > 0));
  const q = pos.map((x) => x[P] / x.R).sort((a, b) => a - b);
  const at = (f) => q.length ? q[Math.min(q.length - 1, Math.floor(f * q.length))] : null;
  return { n: pos.length, p10: R2(at(0.1)), med: R2(at(0.5)), p90: R2(at(0.9)), over: R2(q.filter((x) => x > 1.5).length / Math.max(1, q.length)), under: R2(q.filter((x) => x < 0.67).length / Math.max(1, q.length)),
    zero: zero.length, zeroHi: R2(zero.filter((x) => x[P] > 0.1 * x.N).length / Math.max(1, zero.length)) };
}
const GR = { '세계': () => true, '다섯': (x) => FIVE.includes(x.v), '여섯': (x) => SIX.includes(x.v) };
const SE = { '봄 ~ 가을': (x) => x.seas === 'grow', '겨울': (x) => x.seas === 'win', '곳간 0 뒤 30날': (x) => x.after0, '다': () => true };
const out = { tab: {}, chk, n: pts.length };
const L = ['# T1792 표 — "앞으로 들어올 식량" 읽기 ÷ 실제(Ⓑ 400날 판 · 시드 1020)', '', `마을-날 ${pts.length}(t + H ≤ 마지막 날) · 관찰기 주식 넷 합 ${R2(chk.own4)} ↔ foodImported 끝 합 ${R2(chk.dI)}`, ''];
for (const [g, gf] of Object.entries(GR)) for (const [s, sf] of Object.entries(SE)) {
  const list = pts.filter((x) => gf(x) && sf(x)); if (!list.length) continue;
  L.push(`### ${g} · ${s}`, '', '| 읽기 | R > 0 마을-날 | p10 | 가운데 | p90 | > 1.5 몫 | < 0.67 몫 | R = 0 마을-날 · 읽기 > 하루 먹을 것 10 % 몫 |', '|---|---|---|---|---|---|---|---|');
  for (const P of PS) { const o = stat(list, P); (out.tab[g + '|' + s] || (out.tab[g + '|' + s] = {}))[P] = o; L.push(`| ${P} | ${o.n} | ${o.p10} | ${o.med} | ${o.p90} | ${o.over} | ${o.under} | ${o.zero} · ${o.zeroHi} |`); }
  const rr = list.filter((x) => x.R > 0); const oth = rr.reduce((a, x) => a + x.Rfe, 0), r4 = rr.reduce((a, x) => a + x.R, 0);
  L.push('', `(같은 마을-날 곳간에 닿은 먹을 것 전부(제 것 + 남이 와서 판 것 · 식량 등가) ÷ 주식 넷 = ${R2(oth / Math.max(1e-9, r4))})`, '');
}
// 고르기
const W = out.tab['세계|다'], WW = out.tab['세계|겨울'];
const ok = PS.filter((P) => P !== 'P0' && W[P].over < W.P0.over && W[P].under < W.P0.under);
const pick = ok.length ? ok.sort((a, b) => WW[a].over - WW[b].over)[0] : null;
out.ok = ok; out.pick = pick;
L.push('## 고르기(세계 · 다 · 넘친 몫과 모자란 몫이 둘 다 P0 보다 작은 읽기 → 겨울 넘친 몫이 가장 작은 하나)', '', `P0 넘친 ${W.P0.over} · 모자란 ${W.P0.under}`, ...PS.filter((P) => P !== 'P0').map((P) => `- ${P}: 넘친 ${W[P].over} · 모자란 ${W[P].under} · 겨울 넘친 ${WW[P].over}${ok.includes(P) ? ' ← 둘 다 작음' : ''}`), '', `고른 읽기: ${pick || '없음'}`, '');
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'reads.md'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUTD, 'reads.json'), JSON.stringify(out, null, 1));
console.log(L.join('\n'));
