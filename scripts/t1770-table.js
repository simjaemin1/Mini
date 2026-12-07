// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1770 할 일 1 · 2) Ⓑ 판 폴더(probe · leave74 · food70)에서 여섯 마을 날 줄과 셈 셋
// 쓰는 법: node scripts/t1770-table.js <판 폴더> <내보낼 폴더>
//   날 줄 칸(사람-날 단위 · 하루치 1 = DAILY_FOOD_CONSUMPTION 1):
//     N 아침 사람 · H 탐침 지평(t1297NeedDays) · 곳간 ÷ H ÷ N(떠남 셈이 본 F) · 흐름 EMA ÷ N(떠남 셈의 P · Ⓑ = 한 사람 거둠 EMA α 1/H × 그날 일꾼) · 들여옴 EMA ÷ N
//     그날 들어온 먹을 것 ÷ N: 생산 버퍼 품목을 원천 넷(곡식 — 밭 작물 포함 · 물고기 · 사냥 · 채집) · 밭 입고(`_t368FoodTot` 차 · 참고 — 곡식 칸 안에 이미 듦) · 틱 밖 곳간 변화(어제 저녁 → 오늘 아침 − 그 사이 밭 입고 · 캐러밴 · 몸 · 썩음)
//     그날 먹은 양 ÷ N(끼니 앞 곳간 − 끼니 뒤 곳간) · 그날 몫(need) ÷ N · 못 먹은 몫(gap) · 빚 진 사람 수 · 빚 합 · 몫 c(N) · 출생 · 떠남 · 굶어 죽음
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DIR, OUTD] = process.argv.slice(2);
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR, f))));
const VIL = ['광산5', '농촌11', '농촌17', '어촌8', '광산6', '농촌10'];
const P = gz('probe.json.gz'), ci = Object.fromEntries(P.cols.map((c, i) => [c, i]));
const pr = new Map(); for (const r of P.rows) pr.set(P.names[r[ci.v]] + '|' + r[ci.d], r);
const lv = new Map(); for (const r of gz('leave74.json.gz').rows) lv.set(r.v + '|' + r.d, r);
const fd = new Map(); for (const r of gz('food70.json.gz').rows) fd.set(r.v + '|' + r.d, r);
const FISH = /fish|shrimp|shell|crab|clam|oyster|eel|squid|octopus|abalone|seaweed|mackerel|cod|herring|salmon|sardine|anchovy|carp|catfish|loach|mullet|sea|조개|새우|물고기/i;
const MEAT = /meat|venison|boar|game|hare|rabbit|bird|fowl|deer|고기/i;
const GRAIN = /^(food|wheat|rice|barley|millet|sorghum|bean|beans|soy|soybean|foxtail|grain|oat|oats|rye|buckwheat|cooked_food|bread)$/i;
const src = (k) => GRAIN.test(k) ? 'grain' : FISH.test(k) ? 'fish' : MEAT.test(k) ? 'hunt' : 'forage';
const keys = new Map();
const R2 = (x) => x == null || !isFinite(x) ? null : Math.round(x * 100) / 100;
const out = {}, md = [];
for (const v of VIL) {
  const rows = [];
  let dH = null;
  for (let d = 1; d <= 400; d++) { const l = lv.get(v + '|' + d); if (l && d >= 260 && l.F < l.N * l.H) { if (dH == null) dH = d; } else if (d < 327) dH = null; }
  let prevF1 = null, prevT1 = null;
  for (let d = 1; d <= 400; d++) {
    const f = fd.get(v + '|' + d), l = lv.get(v + '|' + d), p = pr.get(v + '|' + d);
    if (!f) { prevF1 = null; continue; }
    if (d >= dH && p) {
      const N = Math.max(1, f.N0), s = { grain: 0, fish: 0, hunt: 0, forage: 0 };
      for (const [k, e] of Object.entries(f.prod || {})) { s[src(k)] += e; keys.set(k, (keys.get(k) || 0) + e); }
      const farmIn = (f.T1 - f.T0);   // 틱 안 밭(있으면)
      const night = prevF1 == null ? null : (f.F0 - prevF1);   // 어제 저녁 → 오늘 아침 곳간 변화(틱 밖 · 밭 · 캐러밴 · 썩음 · 몸 걷기 다)
      const nightFarm = prevT1 == null ? null : (f.T0 - prevT1);
      const eaten = (f.Fb != null && f.Fc != null) ? f.Fb - f.Fc : null;
      const inflow = s.grain + s.fish + s.hunt + s.forage;   // 밭 입고(`_t368Credit`)는 같은 날 생산 버퍼에 작물 품목으로 든다(economy-sim T368 넷째 적용) — 곡식 칸 안 · 따로 안 더한다
      rows.push({ d, N: f.N0, H: l ? l.H : null, FH: l ? R2(l.F / l.H / N) : null, Pema: l ? R2(l.P / N) : null, Imp: l ? R2(l.Imp / N) : null,
        grain: R2(s.grain / N), fish: R2(s.fish / N), hunt: R2(s.hunt / N), forage: R2(s.forage / N), farm: R2(((farmIn > 0 ? farmIn : 0) + (nightFarm > 0 ? nightFarm : 0)) / N),
        night: night == null ? null : R2((night - (nightFarm > 0 ? nightFarm : 0)) / N), inN: R2(inflow / N),
        eat: eaten == null ? null : R2(eaten / N), need: R2(f.need / N), gap: R2(f.gap), dn: f.dn, ds: R2(f.ds), F0: R2(f.F0),
        c: l ? l.cN : null, born: p[ci.born] || 0, out: p[ci.out] || 0, starve: (p[ci.fdel] || 0) + (p[ci.fdd] || 0) });
    }
    prevF1 = f.F1; prevT1 = f.T1;
  }
  const first = (fn) => { const r = rows.find(fn); return r ? r.d : null; };
  const d0 = first((r) => r.F0 < 1), dc = first((r) => r.c != null && r.c < 1), dIn = first((r) => r.inN != null && r.inN < 1), dGap = first((r) => r.gap > 0), dOut = first((r) => r.out > 0);
  // ⓐ 곳간 0 첫날 뒤 출생 — 그날 못 먹음(gap > 0) · 빚 진 사람 있음(dn > 0)
  let b0 = 0, bGap = 0, bDebt = 0; for (const r of rows) if (d0 != null && r.d >= d0 && r.born > 0) { b0 += r.born; if (r.gap > 0) bGap += r.born; if (r.dn > 0) bDebt += r.born; }
  out[v] = { dH, d0, dc, dIn, dGap, dOut, b0, bGap, bDebt, rows };
}
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'rows.json'), JSON.stringify({ keys: Object.fromEntries([...keys].map(([k, e]) => [k, [src(k), R2(e)]])), vil: out }, null, 0));
const H = '| 날 | 사람 | H | 곳간÷H÷N | 흐름EMA÷N | 들여옴÷N | 곡식 | 물고기 | 사냥 | 채집 | 밭 입고(참고) | 틱 밖 곳간 변화 | 들어온 합÷N | 먹은÷N | 몫 need÷N | 못 먹은 몫 | 빚 사람 · 합 | 몫 c | 출생 | 떠남 | 굶어 죽음 |';
const S = '|' + '---|'.repeat(21);
const line = (r) => `| ${r.d} | ${r.N} | ${r.H} | ${r.FH} | ${r.Pema} | ${r.Imp} | ${r.grain} | ${r.fish} | ${r.hunt} | ${r.forage} | ${r.farm} | ${r.night} | ${r.inN} | ${r.eat} | ${r.need} | ${r.gap} | ${r.dn} · ${r.ds} | ${r.c} | ${r.born} | ${r.out} | ${r.starve} |`;
for (const [v, o] of Object.entries(out)) {
  md.push(`### ${v} — 곳간 < H 줄기 첫날 ${o.dH} · 들어온 합 ÷ N < 1 첫날 ${o.dIn} · 못 먹은 첫날 ${o.dGap} · 몫 < 1 첫날 ${o.dc} · 처음 떠남 ${o.dOut} · 곳간 0 첫날 ${o.d0} · 곳간 0 뒤 출생 ${o.b0}(못 먹은 날 ${o.bGap} · 빚 진 사람 있는 날 ${o.bDebt})`, '', H, S);
  for (const r of o.rows) md.push(line(r));
  md.push('');
}
fs.writeFileSync(path.join(OUTD, 'rows.md'), md.join('\n') + '\n');
for (const [v, o] of Object.entries(out)) console.log(v, JSON.stringify({ dH: o.dH, dIn: o.dIn, dGap: o.dGap, dc: o.dc, dOut: o.dOut, d0: o.d0, b0: o.b0, bGap: o.bGap, bDebt: o.bDebt }));
console.log('품목', JSON.stringify(Object.fromEntries([...keys].map(([k, e]) => [k, [src(k), R2(e)]]))));
// ⓐ 모든 마을(T1752 겨울 줄과 같은 셈: 날 327 ~ 400 에 곳간 0 이 하루라도 있는 마을 · 곳간 0 첫날 ~ 끝) — 출생이 난 날 그날 못 먹었나
{
  const byV = {}; for (const r of P.rows) (byV[P.names[r[ci.v]]] || (byV[P.names[r[ci.v]]] = [])).push(r);
  let b = 0, bg = 0, bd = 0, bdd = 0; const per = [];
  for (const [v, rows] of Object.entries(byV)) {
    rows.sort((x, y) => x[ci.d] - y[ci.d]);
    const z = rows.find((r) => r[ci.d] >= 327 && r[ci.fe] < 1); if (!z) continue;
    let pb = 0, pg = 0, pd = 0;
    for (const r of rows) { if (r[ci.d] < z[ci.d] || !(r[ci.born] > 0)) continue; const f = fd.get(v + '|' + r[ci.d]); b += r[ci.born]; pb += r[ci.born]; if (f && f.gap > 0) { bg += r[ci.born]; pg += r[ci.born]; } if (f && f.dn > 0) { bd += r[ci.born]; pd += r[ci.born]; } if (f && f.ds > f.ds0) bdd += r[ci.born]; }
    per.push([v, z[ci.d], pb, pg, pd]);
  }
  console.log('ⓐ 곳간 0 뒤 출생', b, '· 그날 못 먹음(gap > 0)', bg, '· 그날 빚 진 사람 있음', bd, '· 그날 빚 합이 늘었음', bdd);
  console.log('ⓐ 마을', JSON.stringify(per));
  fs.writeFileSync(path.join(OUTD, 'births-after-empty.json'), JSON.stringify({ b, bg, bd, bdd, per }));
}
