'use strict';
// T1654 할 일 1 표 — t1654-water.js 출력(water.json)을 읽어 마크다운 표를 쓴다. 분석 전용.
const fs = require('fs');
const D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), OUT = process.argv[3];
const CAP = 25, WORK_S = 1008, KGH = 7.0, HOUR_S = 60;           // 짐 25 kg · 낮 1008 실초(=24분×0.7) · 한 시간 = 실 60초
const SPEEDS = { game: D.CELL_M * 2, m2: 2.0, real: 70 / 60 };    // m/s — 게임 64 px/s = 2 칸/초 · 주석 2 m/s · 실제 70 m/분
const V = SPEEDS.game;
const kgCell = (b, mode) => (mode === 'A' ? b.seaAll * D.kgSea + b.freshAll * D.kgFresh : b.sea * D.kgSea + b.fresh * D.kgFresh);
const nCell = (b, mode) => (mode === 'A' ? b.seaAll + b.freshAll : b.sea + b.fresh);
const trip = (d, s, v) => 2 * d / v + CAP / (KGH * s) * HOUR_S;    // 한 짐 시간(초)
const daily = (d, s, v) => WORK_S / trip(d, s, v) * CAP;           // 하루 kg(소수 왕복)
const fmt = (x, n = 1) => (x == null || !isFinite(x) ? '-' : x.toFixed(n));
function analyze(v, mode, spd) {
  const N = Math.max(0, v.fisherEst), dem = v.offFishUnits / 200 * D.kgPerUnit;
  const share = dem / Math.max(1, N);   // 어부 1명 미만 마을은 1명으로 센다(표에서 어부 0 표시 · 대는 수 분모에선 뺀다)
  // 걸음 닿는 한계: 한 어부의 하루 몫(s = 0.5)이 자기 수요 몫 이상인 가장 먼 띠
  let reachB = -1; for (let i = 0; i < v.bands.length; i++) { if (daily((i + .5) * 100, .5, spd) >= share) reachB = i; else break; }
  let cum = 0, cumAll = 0, used = -1, cells = 0, wsum = 0, wd = 0, met = false;
  for (let i = 0; i < v.bands.length; i++) {
    const m = D.rDay * kgCell(v.bands[i], mode) / 4; cumAll += m;
    if (i <= reachB) { if (!met) { cum += m; cells += nCell(v.bands[i], mode); wsum += m; wd += m * (i + .5) * 100; used = i; if (cum >= dem) met = true; } }
  }
  return { N, dem, share, reachB, met, cum, cumAll, used, cells, area: cells * D.CELL_M ** 2 / 1e6, far: (used + 1) * 100, avgD: wsum ? wd / wsum : 0 };
}
const fish = D.villages.filter(v => /어촌/.test(v.name)), others = D.villages.filter(v => !/어촌/.test(v.name) && v.fisherEst >= 1 && v.offFishUnits > 0);
let o = [];
const P = (s = '') => o.push(s);
P('# T1654 할 일 1 — 어촌 표 (분석 전용 · 새 판 없음 · 제품 코드 무변)');
P();
P('지도 한반도(`hanbando`) · 시드 1020 · 팔 e 200날 원자료(`/tmp/t1610/all/p10-*-1020.json`) 위에서 식만 대 본 것. 스크립트: 같은 폴더 `t1654-water.js`(지도 · 띠) → `t1654-table.js`(표).');
P();
P('## 0. 쓴 수와 출처 · 가정');
P();
P(`- 칸 한 변 ${fmt(D.CELL_M, 2)} m(칸 = ${D.CELL_M ** 2} m²) — \`server/crops.js:439\` FIELD_CELL_M2 = 250 · \`fishing.js:94\` \`_t1218Derive\` 가 같은 수로 칸 kg 를 낸다. 지도 한 칸 = 32 px(\`zone.js:3106\` BUILDING_SIZE).`);
P(`- 칸 kg: 바다 ${fmt(D.kgSea, 1)} (1,040 kg/ha) · 민물 ${fmt(D.kgFresh, 2)} (302 kg/ha) — \`fishing.js:93\`. r = 0.8 ÷ ${fmt(D.YEAR_D, 2)}일(400년 평균 \`calendar.yearLen\`) = ${D.rDay.toFixed(6)}/일(\`fishing.js:97\`). 오래 낼 몫 MSY = rK/4 (재고 0.5).`);
P(`- 낚는 빠르기 7.0 kg/시(\`fishing.js:93\` KG_HOUR) × 재고 비율 s · 짐 25 kg(\`carry.js:20\` CAP_KG) · 한 시간 = 실 60초(하루 24분 ÷ 24 — \`zone-config.js:550\`) · 낮 1008 실초(= 24분 × dayPhaseRatio 0.7 · \`zone-config.js:551\` · \`_t1202FishBatch\` 의 dayMs).`);
P(`- 걸음 64 px/s(\`zone.js:2846\` MOVE_SPEED) = 2 칸/초 = **${fmt(SPEEDS.game, 1)} m/s**(칸 ${fmt(D.CELL_M, 2)} m 로 센 게임 자). ⚠같은 줄 주석은 "32 px = 1 m → 2 m/s" 라고 적었다 — 칸 250 m² 정본과 둘이 다르다. 그래서 걸음 2 m/s · 실제 걸음(분당 70 m = 1.17 m/s)으로도 센 민감도 줄을 §4 에 둔다.`);
P(`- 한 짐 시간 = 2d/v + 25 ÷ (7.0·s) × 60초 · 하루 kg = 1008 ÷ 한 짐 시간 × 25 (소수 왕복 그대로 · \`_t1202FishBatch\` 의 floor 계단 아님).`);
P(`- 거리 d = 마을 중심(랩 시딩 칸 \`ccx,ccy\`)에서 물 칸까지 직선(코드도 \`hypot\` 직선 · \`villages.js:23211\` 근처 round). 띠 = 100 m. 어부가 물가에 서므로 실제 d 는 약 한 칸(16 m) 짧다 — 무시.`);
P(`- 물 칸 종류: 바다 = 해안선 띠 ∧ ¬강·호수(\`zone.js:2356\` isSeaTileLocal) · 민물 = 강·호수(\`terrain.isWaterCellLocal\`). 해안선은 \`chunk.generateCoastlineWaterTiles\` 를 \`zone.js:2205\` 와 같은 인자로 불러 얻었다(기본 손잡이).`);
P(`- **걸어 닿는 물 두 정의:** (A) 직선 거리만(막힘 무시 · 상한) · (B) 마을 중심에서 뭍(4방)으로 이어진 칸에 곁한 물만(강 · 바다를 건너지 않음 · 다리 없음 · 창 ±${Math.ceil(D.RMAX_M / D.CELL_M)}칸 안 — 하한). 코드는 가까운 물가 고리(반경 140칸 · \`_t1202Shore\`)만 쓰고 길 막힘을 안 본다.`);
P(`- 어부 수: 서버 판 자료엔 마을별 어부 수가 없다(\`p10\` 의 \`pv\` 는 name · pop · fish · starve · fd 뿐 · fd = \`econ._fdDeadTot\` 곧 굶어 죽은 수 누계 — 어부 수 아님 · 전 마을 0). 그래서 \`scripts/econ-lab-real.js\` 를 \`SEED_ALL=1\` 로 200날 돌려(서버 아님 · 35초) 마을별 \`counts.fisher\` 를 얻고 **어부 비율 × 서버 e 판 200날째 인구**로 환산했다. 랩 합계 680/3,346(20 %) ↔ 서버 e 판 전체 422/2,609(16 %, \`funnel-e\` jobs) — 마을별은 ±수 명 오차로 읽는다.`);
P(`- 마을 수요(kg/일) = **끈 판(off · 종전 일괄) 200날 곳간 물고기 econ 단위 ÷ 200 × ${fmt(D.kgPerUnit, 3)} kg/단위**(= \`kcal.DAY_KCAL ÷ kcalPerKg('fish')\` · T1610 보고의 4.84 와 1.5 % 다름 — 통마리 열량 가중 차). 끈 판이 수요 문(\`fishDemandLeft\`)에서 막혔으므로 "종전에 곳간이 받은 만큼"이 수요다. 몸 + 일괄 합.`);
P();
function row(v, mode) { const a = analyze(v, mode, V); return a; }
P('## 1. 어촌 ' + fish.length + '곳 — 어부 · 물 · 필요한 넓이 (걸음 ' + fmt(V, 1) + ' m/s)');
P();
P('열: 어부 = 환산 명(랩 비율 × 서버 인구) · 수요 = kg/일 · 물(≤6 km) = 직선 A 칸수 / 걸어 닿는 B 칸수(바다 칸수) · 원판 = 지금 한 일터 원판(반경 3 · 물 칸만) 넓이와 마을 일터 합집합(`vs.nW`) · 필요 = 가까운 띠부터 MSY 합(Σ rK/4)이 수요에 닿는 데까지.');
P();
P('| 마을 | 어부(환산/랩) | 수요 kg/일 | 어부 1명 몫 | 물 A 칸(바다) | 물 B 칸(바다) | 지금 일터 합집합 칸·ha | 필요(A) km² · 끝 m | 필요(B) km² · 끝 m | 왕복(끝 띠) % | 걷는 몫 % | B 로 못 채움 |');
P('|---|---|---|---|---|---|---|---|---|---|---|---|');
const disc29 = 29;
function line(v) {
  const A = analyze(v, 'A', V), B = analyze(v, 'B', V);
  const tA = v.bands.reduce((s, b) => s + b.seaAll + b.freshAll, 0), sA = v.bands.reduce((s, b) => s + b.seaAll, 0);
  const tB = v.bands.reduce((s, b) => s + b.sea + b.fresh, 0), sB = v.bands.reduce((s, b) => s + b.sea, 0);
  const cell = (a) => a.met ? `${fmt(a.area, 3)} · ${a.far}` : `못 채움(MSY ${fmt(a.cum, 1)}/${fmt(a.dem, 1)})`;
  const rt = A.met ? (2 * (A.far - 50) / V / WORK_S * 100) : null;
  const wk = A.met ? (2 * A.avgD / V / (2 * A.avgD / V + CAP / (KGH * .5) * HOUR_S) * 100) : null;
  return `| ${v.name} | ${fmt(v.fisherEst, 1)}/${v.labFisher} | ${fmt(A.dem, 1)} | ${fmt(A.share, 2)} | ${tA}(${sA}) | ${tB}(${sB}) | ${v.nW} · ${fmt(v.nW * D.CELL_M ** 2 / 1e4, 2)} | ${cell(A)} | ${cell(B)} | ${fmt(rt, 1)} | ${fmt(wk, 1)} | ${B.met ? '아니오' : '예'} |`;
}
for (const v of fish) P(line(v));
P();
P('"왕복(끝 띠) %" = 가장 먼 띠 한 번 왕복(2d/v) ÷ 낮 1008초 · "걷는 몫 %" = 쓴 띠들 MSY 가중 평균 거리에서 s = 0.5 로 일할 때 한 짐 시간 가운데 걷는 시간(둘 다 A 기준 · B 는 같은 식에 B 거리).');
P();
P('## 2. 거리 띠 표 (어촌 대표 — 띠마다 물 칸 · 재고 kg · 오래 낼 몫 · 어부 1명 하루 몫)');
P();
P('띠 = 그 띠의 물 칸(바다/민물). "재고 K" = Σ 칸 kg. "MSY" = r·K/4 (kg/일). 하루 몫 = 띠 가운데 거리에서 한 어부가 s = 1 · 0.5 로 낚는 kg/일(왕복 포함 · 걸음 ' + fmt(V, 1) + ' m/s). 둘 다 직선(A) 기준 · 걸어 닿는 B 칸수는 괄호.');
P();
const REP = fish.filter(v => ['어촌1', '어촌6', '어촌12'].includes(v.name));
for (const v of REP) {
  P(`### ${v.name} (어부 ${fmt(v.fisherEst, 1)} · 수요 ${fmt(v.offFishUnits / 200 * D.kgPerUnit, 1)} kg/일)`);
  P();
  P('| 띠 m | 바다 | 민물 | (B 닿는) | 재고 K kg | MSY kg/일 | 누계 MSY | 1명 하루 s=1 | 1명 하루 s=0.5 | 왕복 s |');
  P('|---|---|---|---|---|---|---|---|---|---|');
  let cum = 0;
  for (let i = 0; i < 20; i++) { const b = v.bands[i], K = kgCell(b, 'A'), m = D.rDay * K / 4; cum += m; const d = (i + .5) * 100;
    P(`| ${i * 100}–${(i + 1) * 100} | ${b.seaAll} | ${b.freshAll} | ${b.sea + b.fresh} | ${fmt(K, 0)} | ${fmt(m, 2)} | ${fmt(cum, 2)} | ${fmt(daily(d, 1, V), 1)} | ${fmt(daily(d, .5, V), 1)} | ${fmt(2 * d / V, 0)} |`); }
  P('(20 띠 = 2 km 까지 · 그 밖은 `water.json`)'); P();
}
P('## 3. 어부 1명의 하루 몫(거리 · 재고) — 마을과 무관한 식');
P();
P('| 거리 m | 왕복 초 | 한 짐 s=1 초 | 한 짐 s=0.5 초 | 하루 s=1 kg | 하루 s=0.5 kg | 걷는 몫 % (s=0.5) |');
P('|---|---|---|---|---|---|---|');
for (const d of [50, 150, 250, 500, 1000, 2000, 3000]) P(`| ${d} | ${fmt(2 * d / V, 0)} | ${fmt(trip(d, 1, V), 0)} | ${fmt(trip(d, .5, V), 0)} | ${fmt(daily(d, 1, V), 1)} | ${fmt(daily(d, .5, V), 1)} | ${fmt(2 * d / V / trip(d, .5, V) * 100, 1)} |`);
P();
P('가득 찬 물(s = 1) · 거리 0 의 하루 상한 = 1008 ÷ 214.3초 × 25 = 117.6 kg(= 16.8시간 × 7.0).');
P();
P('## 4. 대는 마을 수 (걸음 세 자 · 직선 A / 걸어 닿는 B)');
P();
P('"대는" = ① 한 어부의 하루 몫(s = 0.5 · 띠 가운데 거리)이 자기 수요 몫(수요 ÷ 어부 수) 이상인 띠까지 걸어 닿고 ② 그 안의 Σ MSY 가 마을 수요 이상.');
P();
P('| 걸음 | 어촌 A | 어촌 B | 어부 있는 비어촌 A | 어부 있는 비어촌 B |');
P('|---|---|---|---|---|');
const sum = {};
for (const [nm, spd] of Object.entries(SPEEDS)) {
  const c = (arr, mode) => arr.filter(v => v.fisherEst >= 1 && analyze(v, mode, spd).met).length;
  const nf = (arr) => arr.filter(v => v.fisherEst >= 1).length;
  sum[nm] = { fa: c(fish, 'A'), fb: c(fish, 'B'), oa: c(others, 'A'), ob: c(others, 'B'), nf: nf(fish), no: nf(others) };
  P(`| ${nm} (${fmt(spd, 2)} m/s) | ${sum[nm].fa}/${sum[nm].nf} | ${sum[nm].fb}/${sum[nm].nf} | ${sum[nm].oa}/${sum[nm].no} | ${sum[nm].ob}/${sum[nm].no} |`);
}
P();
P('분모 = 어부가 환산 1명 이상인 마을(어촌은 환산 어부 0 이면 뺐다).');
P();
P('## 5. 어부 있는 비어촌(' + others.length + '곳 · 환산 어부 ≥ 1 · 끈 판 물고기 > 0)');
P();
P('| 마을 | 어부 | 수요 kg/일 | 필요(A) km² · 끝 m | 필요(B) km² · 끝 m |');
P('|---|---|---|---|---|');
for (const v of others) { const A = analyze(v, 'A', V), B = analyze(v, 'B', V); const c = (a) => a.met ? `${fmt(a.area, 3)} · ${a.far}` : `못 채움(MSY ${fmt(a.cum, 1)}/${fmt(a.dem, 1)})`; P(`| ${v.name} | ${fmt(v.fisherEst, 1)} | ${fmt(A.dem, 1)} | ${c(A)} | ${c(B)} |`); }
P();
// 요약
const metF = fish.filter(v => v.fisherEst >= 1 && analyze(v, 'A', V).met);
const areaMed = (arr, mode) => { const a = arr.filter(v => v.fisherEst >= 1).map(v => analyze(v, mode, V)).filter(x => x.met).map(x => x.area).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
const rtMed = (arr) => { const a = arr.filter(v => v.fisherEst >= 1).map(v => analyze(v, 'A', V)).filter(x => x.met).map(x => 2 * (x.far - 50) / V / WORK_S * 100).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
const wkMed = (arr) => { const a = arr.filter(v => v.fisherEst >= 1).map(v => analyze(v, 'A', V)).filter(x => x.met).map(x => 2 * x.avgD / V / (2 * x.avgD / V + CAP / (KGH * .5) * HOUR_S) * 100).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
const nf = sum.game.nf;
const tot = fish.filter(v => v.fisherEst >= 1);
P('## 6. 요약 (볼 것)');
P();
P(`- **어촌 하나가 쓰는 물(고증 수 · 수요를 오래 대려면):** 직선 A 중앙값 ${fmt(areaMed(fish, 'A'), 2)} km²(원판 0.7 ha 의 약 ${fmt(areaMed(fish, 'A') * 100 / 0.725, 0)}배) · 걸어 닿는 B 로 채운 곳 중앙값 ${areaMed(fish, 'B') == null ? '-' : fmt(areaMed(fish, 'B'), 2) + ' km²'}.`);
P(`- **오가는 시간:** 끝 띠 한 번 왕복이 낮의 중앙값 ${fmt(rtMed(fish), 1)} % · 일하는 동안 걷는 몫(s = 0.5) 중앙값 ${fmt(wkMed(fish), 1)} % (걸음 ${fmt(V, 1)} m/s · 끝 띠가 수 km 라 걸음이 늦으면 §4 처럼 대는 수가 준다).`);
P(`- **수요를 대는 어촌:** 게임 걸음 ${sum.game.fa}/${nf}(A 직선) · ${sum.game.fb}/${nf}(B 걸어 닿는 뭍 이어짐) · 2 m/s ${sum.m2.fa}/${nf} · ${sum.m2.fb}/${nf} · 실제 걸음 ${sum.real.fa}/${nf} · ${sum.real.fb}/${nf}.`);
const half = nf / 2;
P(`- **끊는 줄(대는 어촌이 절반 미만이면 거기서 끊고 보고):** 게임 걸음 A ${sum.game.fa >= half ? '절반 이상 — 안 끊는다' : '절반 미만 — 끊는다'} · B ${sum.game.fb >= half ? '절반 이상 — 안 끊는다' : '절반 미만 — 끊는다'} (절반 = ${fmt(half, 1)}곳).`);
fs.writeFileSync(OUT, o.join('\n') + '\n');
console.log(JSON.stringify(sum), 'met(A game)=' + metF.length);
