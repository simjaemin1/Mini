'use strict';
// T1659 할 일 1 표 — t1654-water.js 출력(water.json)을 읽어 마크다운 표를 쓴다. 분석 전용.
const fs = require('fs');
const D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), OUT = process.argv[3];
const CAP = 25, WORK_S = 1008, KGH = 7.0, HOUR_S = 60;           // 짐 25 kg · 낮 1008 실초(=24분×0.7) · 한 시간 = 실 60초
const SPEEDS = { game: D.CELL_M * 2, m2: 2.0, real: 70 / 60 };    // m/s — 게임 64 px/s = 2 칸/초 · 주석 2 m/s · 실제 70 m/분
const V = SPEEDS.game;
const kgCell = (b, mode) => (mode === 'C' ? b.seaC * D.kgSea + b.freshC * D.kgFresh : mode === 'A' ? b.seaAll * D.kgSea + b.freshAll * D.kgFresh : b.sea * D.kgSea + b.fresh * D.kgFresh);
const nCell = (b, mode) => (mode === 'C' ? b.seaC + b.freshC : mode === 'A' ? b.seaAll + b.freshAll : b.sea + b.fresh);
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
P('# T1659 할 일 1 — 어촌 표 · 정의 C 추가 (분석 전용 · 새 판 없음 · 제품 코드 무변)');
P();
P('지도 한반도(`hanbando`) · 시드 1020 · 팔 e 200날 원자료(`/tmp/t1610/all/p10-*-1020.json`) 위에서 식만 대 본 것. T1654 `table1.md` 의 스크립트를 이 폴더로 복사해 C 만 더했다(T1654 원본 무변): `t1659-water.js`(지도 · 띠 · C) → `t1659-table.js`(표). A · B 띠는 T1654 `water.json` 과 칸수까지 같다(6 km 창).');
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
P(`- **정의 C (이번에 더함):** 마을 중심에서 **뭍 칸 위 최단 걸음**(Dijkstra · 8방 · 대각 = √2 · 대각 칸은 두 L 길 중 하나라도 뭍이면 통과 — \`zone.js:21032\` 걸음 규칙과 같게 · 물 칸 = \`kind\` 1·2 만 막힘, 바위는 B 와 같이 뭍으로 셈(지형 바위 칸은 안 막았다 — 한계)) → 물 칸에 곁한 뭍 칸 s 마다 걸음 길이 D(s). 물은 창 안 4방 연결 덩이로 갈라, 물 칸 w 의 C 거리 = **min_s D(s) + |s − w|** (s = w 와 같은 덩이에 곁한 물가 뭍 칸 · **근사 없는 정확한 직선** — 물가 칸을 D 순으로 두고 D ≥ 현재 최소면 끊는 가지치기로 전수 비교). 덩이에 닿는 물가가 창 안에 하나도 없으면 안 센다(못 닿는 물 %). 길이는 칸 단위 계산 후 ×${fmt(D.CELL_M, 2)} m. 걸음이 창(±${Math.ceil(D.RMAX_M / D.CELL_M)}칸 = ±6 km) 밖으로 도는 길은 못 쓴다 · 직선이 뭍 위를 지나도 안 따진다(물 안 직선 가정).`);
P(`- ⚠ 6 km 창 가장자리: C 의 끝이 379칸(6,000 m)이면 창 끝에서 잘렸다는 뜻(어촌10 · 15) — 더 먼 물은 안 셌다.`);
P(`- ⚠ \`지시/지시_T1659.md\` 카드 파일은 저장소에 없어서(지시_T1658 까지만 있음) 요청 글만 따랐다.`);
P(`- 어부 수: 서버 판 자료엔 마을별 어부 수가 없다(\`p10\` 의 \`pv\` 는 name · pop · fish · starve · fd 뿐 · fd = \`econ._fdDeadTot\` 곧 굶어 죽은 수 누계 — 어부 수 아님 · 전 마을 0). 그래서 \`scripts/econ-lab-real.js\` 를 \`SEED_ALL=1\` 로 200날 돌려(서버 아님 · 35초) 마을별 \`counts.fisher\` 를 얻고 **어부 비율 × 서버 e 판 200날째 인구**로 환산했다. 랩 합계 680/3,346(20 %) ↔ 서버 e 판 전체 422/2,609(16 %, \`funnel-e\` jobs) — 마을별은 ±수 명 오차로 읽는다.`);
P(`- 마을 수요(kg/일) = **끈 판(off · 종전 일괄) 200날 곳간 물고기 econ 단위 ÷ 200 × ${fmt(D.kgPerUnit, 3)} kg/단위**(= \`kcal.DAY_KCAL ÷ kcalPerKg('fish')\` · T1610 보고의 4.84 와 1.5 % 다름 — 통마리 열량 가중 차). 끈 판이 수요 문(\`fishDemandLeft\`)에서 막혔으므로 "종전에 곳간이 받은 만큼"이 수요다. 몸 + 일괄 합.`);
P();
function row(v, mode) { const a = analyze(v, mode, V); return a; }
P('## 1. 어촌 ' + fish.length + '곳(환산 어부 1명 이상 ' + fish.filter(v => v.fisherEst >= 1).length + '곳) — 정의 A · B · C 나란히 (걸음 게임 ' + fmt(V, 1) + ' m/s)');
P();
P('거리 단위 = 칸(한 변 ' + fmt(D.CELL_M, 2) + ' m) · 걸음 = 게임 2 칸/초(64 px/s) — m 는 괄호. 띠 = 칸 6.3(≈100 m). 칸 = "넓이 km²" 는 물 칸수 × 250 m². **대나(Y/N)** = §4 규칙: ① 어부 1명 하루 몫(s = 0.5 · 띠 가운데)이 자기 수요 몫 이상인 가장 먼 띠까지 걸어 닿고 ② 그 안 Σ MSY ≥ 마을 수요. 끝 = 쓴 마지막 띠의 바깥 가장자리 · 왕복 % = 끝 띠 한 번 왕복(2d/v, d = 끝 − 반 띠) ÷ 낮 1008초.');
P();
P('| 마을 | 어부(환산) | 수요 kg/일 | A 대나 | A 넓이 km² | A 끝 칸(m) | A 왕복 % | B 대나 | B 넓이 km² | B 끝 칸(m) | B 왕복 % | C 대나 | C 넓이 km² | C 끝 칸(m) | C 왕복 % | C 못 닿는 물 % |');
P('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const cellsOf = (m) => fmt(m / D.CELL_M, 0) + '(' + m + ')';
function line(v) {
  const r = ['A', 'B', 'C'].map(m => analyze(v, m, V));
  const cols = r.map(a => a.met ? `${v.fisherEst >= 1 ? 'Y' : 'Y*'} | ${fmt(a.area, 3)} | ${cellsOf(a.far)} | ${fmt(2 * (a.far - 50) / V / WORK_S * 100, 1)}` : `N | (MSY ${fmt(a.cum, 1)}/${fmt(a.dem, 1)}) | - | -`);
  return `| ${v.name} | ${fmt(v.fisherEst, 1)} | ${fmt(r[0].dem, 1)} | ${cols.join(' | ')} | ${fmt(v.unreachFrac * 100, 0)} |`;
}
for (const v of fish) P(line(v));
P();
P('N 칸의 괄호 = 걸어 닿는 띠 안의 Σ MSY / 수요(kg/일). "Y*" = 환산 어부 1명 미만(분모에서 뺀다). "C 못 닿는 물 %" = 창(±6 km) 안 물 칸 가운데 걸어 닿는 물가가 하나도 없는 덩이(호수·바다 조각)의 비율 — C 는 이 칸들을 아예 안 센다.');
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
P('## 4. 대는 마을 수 (걸음 세 자 · 직선 A / 걸어 닿는 B / 뭍길+물 안 직선 C)');
P();
P('"대는" = ① 한 어부의 하루 몫(s = 0.5 · 띠 가운데 거리)이 자기 수요 몫(수요 ÷ 어부 수) 이상인 띠까지 걸어 닿고 ② 그 안의 Σ MSY 가 마을 수요 이상.');
P();
P('| 걸음 | 어촌 A | 어촌 B | 어촌 C | 어부 있는 비어촌 A | B | C |');
P('|---|---|---|---|---|---|---|');
const sum = {};
for (const [nm, spd] of Object.entries(SPEEDS)) {
  const c = (arr, mode) => arr.filter(v => v.fisherEst >= 1 && analyze(v, mode, spd).met).length;
  const nf = (arr) => arr.filter(v => v.fisherEst >= 1).length;
  sum[nm] = { fa: c(fish, 'A'), fb: c(fish, 'B'), fc: c(fish, 'C'), oc: c(others, 'C'), oa: c(others, 'A'), ob: c(others, 'B'), nf: nf(fish), no: nf(others) };
  P(`| ${nm} (${fmt(spd, 2)} m/s = ${fmt(spd / D.CELL_M, 3)} 칸/초) | ${sum[nm].fa}/${sum[nm].nf} | ${sum[nm].fb}/${sum[nm].nf} | ${sum[nm].fc}/${sum[nm].nf} | ${sum[nm].oa}/${sum[nm].no} | ${sum[nm].ob}/${sum[nm].no} | ${sum[nm].oc}/${sum[nm].no} |`);
}
P();
P('분모 = 어부가 환산 1명 이상인 마을(어촌은 환산 어부 0 이면 뺐다).');
P();
P('## 5. 어부 있는 비어촌(' + others.length + '곳 · 환산 어부 ≥ 1 · 끈 판 물고기 > 0)');
P();
P('| 마을 | 어부 | 수요 kg/일 | 필요(A) km² · 끝 m | 필요(B) km² · 끝 m | 필요(C) km² · 끝 m |');
P('|---|---|---|---|---|---|');
for (const v of others) { const A = analyze(v, 'A', V), B = analyze(v, 'B', V), C = analyze(v, 'C', V); const c = (a) => a.met ? `${fmt(a.area, 3)} · ${a.far}` : `못 채움(MSY ${fmt(a.cum, 1)}/${fmt(a.dem, 1)})`; P(`| ${v.name} | ${fmt(v.fisherEst, 1)} | ${fmt(A.dem, 1)} | ${c(A)} | ${c(B)} | ${c(C)} |`); }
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
const med = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? (a.length % 2 ? a[a >> 1 || (a.length >> 1)] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2) : null; };
const stat = (mode, spd) => { const r = tot.map(v => analyze(v, mode, spd)).filter(x => x.met); return { n: r.length, area: med(r.map(x => x.area)), rt: med(r.map(x => 2 * (x.far - 50) / spd / WORK_S * 100)), far: med(r.map(x => x.far)) }; };
P('| 정의 | 대나 어촌 | 넓이 km² 중앙값(채운 곳) | 왕복 % 중앙값 | 끝 거리 중앙값 칸(m) |');
P('|---|---|---|---|---|');
for (const m of ['A', 'B', 'C']) { const t = stat(m, V); P(`| ${m} | ${t.n}/${nf} | ${t.area == null ? '-' : fmt(t.area, 2)} | ${t.rt == null ? '-' : fmt(t.rt, 1)} | ${t.far == null ? '-' : cellsOf(t.far)} |`); }
P();
P(`- **게임 걸음 대나 어촌:** A ${sum.game.fa}/${nf} · B ${sum.game.fb}/${nf} · **C ${sum.game.fc}/${nf}**. 2 m/s: A ${sum.m2.fa} · B ${sum.m2.fb} · C ${sum.m2.fc}. 실제 걸음(1.17 m/s): A ${sum.real.fa} · B ${sum.real.fb} · C ${sum.real.fc} (분모 ${nf}).`);
P(`- **끊는 줄(카드: C < 4/14 이면 거기서 끊고 보고):** C = ${sum.game.fc}/${nf} → ${sum.game.fc >= 4 ? 'C ≥ 4 — 안 끊는다' : 'C < 4 — 끊는다'}.`);
fs.writeFileSync(OUT, o.join('\n') + '\n');
console.log(JSON.stringify(sum), 'met(A game)=' + metF.length);
