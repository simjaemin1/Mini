'use strict';
// node t1676-table.js <base.json> <민감도 폴더> <표 .md>   (t1676-sim.js 출력 → 표)
const fs = require('fs'), path = require('path');
const [BASE, SDIR, OUT] = process.argv.slice(2);
const B = JSON.parse(fs.readFileSync(BASE, 'utf8')), CELL_M = 15.811;
const f = (x, n = 1) => (x == null || !isFinite(x) ? '-' : x.toFixed(n));
const med = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
const LO = 2.2, HI = 6.4;            // 고증 하루 범위(Ellender 2010 · T1218 표)
const rowsOf = (J) => J.rows.filter((r) => !r.ref);
function gate(J, m, win) {           // win: 'fin' | 'a200'
  const R = rowsOf(J);
  const ok = R.filter((r) => { const x = r[m]; return x.fin.ratio <= 1.02 && x.sAll >= 0.1; }).length;
  const mc = med(R.map((r) => r[m][win].perFisher)), ms = med(R.map((r) => r[m][win].share * 100));
  const inR = R.filter((r) => r[m][win].perFisher >= LO && r[m][win].perFisher <= HI).length;
  return { ok, n: R.length, mc, ms, inR, pass: ok > R.length / 2 && mc >= LO && mc <= HI };
}
const L = [];
const P = (s = '') => L.push(s);
const tab = (m, title) => {
  P(`### ${title}`); P();
  P('| 마을 | 어부 N | 수요 D kg/일 | Σ MSY kg/일 | 한 사람 하루 잡이 kg 정착(첫 200날) | 일한 시간 시/사람 정착(첫 200날) | 일한 사람 수 정착 | 한 해 잡힘 ÷ 한 해 자람 첫해 → 정착 | 정착 재고 s(물 전체 kg 가중) | 한 해 잡힘 ÷ Σ MSY | 수요 대는 몫 % 정착(첫 200날) | 쓴 가장 먼 띠 칸(m) / 물 끝 칸 | 먼 띠까지 | 잡힘 ≤ 자람(s ≥ 0.1) |');
  P('|---|---:|---:|---:|---|---|---:|---|---:|---:|---|---|---|---|');
  for (const r of J_.rows) {
    const x = r[m], tag = r.ref ? ' (참고 · 14곳 밖)' : '', nn = r.fisherRaw < 1 ? `${r.N}(eat-r ${f(r.fisherRaw, 1)}→1)` : `${r.N}`;
    const far = x.used >= 0 ? `${f(x.usedCell, 0)}(${f(x.usedCell * CELL_M, 0)} m)` : '-';
    const okc = x.fin.ratio <= 1.02 && x.sAll >= 0.1;
    P(`| ${r.name}${tag} | ${nn} | ${f(r.D)} | ${f(x.msyDay)} | ${f(x.fin.perFisher, 2)} (${f(x.a200.perFisher, 1)}) | ${f(x.fin.hours)} (${f(x.a200.hours)}) | ${f(x.fin.working)} | ${f(x.y1.ratio)} → ${f(x.fin.ratio, 2)} | ${f(x.sAll, 2)} | ${f(x.msyRatio, 2)} | ${f(x.fin.share * 100, 0)} (${f(x.a200.share * 100, 0)}) | ${far} / ${f(x.lastCell, 0)} | ${x.used >= x.last ? '예(창 끝 — 더 먼 물은 안 셌다)' : '아니오'} | ${okc ? '예' : '아니오'} |`);
  }
  P();
  for (const w of [['fin', '정착(60해째 마지막 10해)'], ['a200', '첫 200날']]) {
    const g = gate(J_, m, w[0]);
    P(`- ${w[1]} — 어촌 14곳 중 잡힘 ≤ 자람 **${g.ok}/${g.n}**(정착 기준) · 한 사람 하루 잡이 가운데 **${f(g.mc, 2)} kg**(고증 ${LO} ~ ${HI}: ${g.mc >= LO && g.mc <= HI ? '안' : '밖'} · 범위 안 마을 ${g.inR}/14) · 수요 대는 몫 가운데 ${f(g.ms, 0)} %`);
  }
  P();
};
let J_ = B;
P('# T1676 할 일 1 — 마을 낚시 몫 mQ 를 걷으면 어촌 14곳 어부 하루가 얼마가 되고 물이 버티는가 (분석 전용 · 제품 코드 무변 · 서버 판 0)');
P();
P('스크립트: `t1676-sim.js`(하루 단위 기댓값 모형 · 띠 재고 + 로지스틱 + 어부 짐 고르기) → `t1676-table.js`(이 표). 입력: T1659 `water.json`(정의 C 100 m 띠별 물 칸) · `runs.tgz` 의 `eat-r-1020.json`(어부 수). 괄호 거리 단위: 칸 · 걸음 게임 2 칸/초 — m 는 괄호.');
P();
P('## 0. 모형 · 가정 (제품 코드 읽은 자리)');
P();
P('- **하루 몫 식**(`villages.js` `_t1659Batch` · `_t1659Rate`): 한 사람의 한 짐 = 띠 b 까지 왕복 `d`초(칸 거리 d ÷ 2칸/초 × 2) + 짐 마리 × 입질 기댓값 `ew = kgF × 60 ÷ (KG_HOUR · s)`초. **짐마다 한 짐 시간이 가장 짧은(= 하루 몫이 가장 큰) 띠**로 간다 → 가까운 띠가 얕아지면 먼 띠가 같아지는 데까지 넓어진다. 한 마리 kg `kgF` = 7/3 kg(T1218 표 "잉어 세 마리 = 7 kg") 짐 = ⌊25 ÷ kgF⌋ = 10마리. 마리 수는 온전한 마리(`mT = floor((낮 − 왕복) ÷ ew)` · 수요 `floor(left ÷ 한 마리 단위)` · 띠 재고 `floor`)라 입질이 하루보다 길어지는 재고(s ≈ kgF ÷ 117 ≈ 0.02) 밑으로는 못 잡는다.');
P('- **㉠ = `m = min(짐 · 남은 낮 · 수요 mD · 그 띠 재고)`** — 마을 낚시 몫 mQ 만 뺐다. mD(`E.fishDemandLeft` = `actDemandLeft`)는 그날 남은 수요 kg 로 둔다: 수요 = **T1654 · T1659 표와 같은 값** = 끈 판(off) 200날 곳간 물고기 econ 단위 ÷ 200 × 4.949 kg(`water.json` `offFishUnits`). 하루 총 잡이가 D 에 차면 나머지 일꾼은 쉰다(코드 `stop = true`). 실제 mD 는 곳간 · 그날 들어온 양에 따라 움직이는 값이지만(식은 `actDemandLeft` — 판 상태가 필요) 오프라인이라 이 고정 D 로 대신했다.');
P('- **㉡ = mD · mQ 둘 다 없음**(`T1217_MARGIN`: `fishDemandLeft` = Infinity · `_t312Take` 몫 없음). 멈춤 = **한 시간 일해 잡을 값 ≤ 한 시간 쉰 값**(`_t1217HourFish` · `v2.t1217Value`). `t1217Value` 는 마을 시세 그림자값(`computeShadowPrices` — 곳간 · 목표 상태)이 필요해 **오프라인으로 못 잰다**. 그래서 식을 풀어 문턱만 둔다:');
P('  - 쉰 값 rest = `LEISURE_HAPPY_W ÷ (N × H)` = 0.25 ÷ (N × 16.8)  ·  한 단위 값 unit = (빚이 있으면) 1 ÷ (N × 14)(`t1197DieDays` 끔 = 14) · (빚 없으면) max(생선 · 식량 값 · 순수출가) × λ(λ = 행복 물건 한 단위 기울기 ÷ 그 값 — 시세 의존).');
P('  - 한 시간 잡이 kg/시 = 짐 시간 안의 kg(왕복 포함) ; 한 단위 = 4.949 kg. 멈춤 조건 kg/시 ≤ rest × 4.949 ÷ unit = 0.0149 × 4.949 ÷ (N·unit). **N 이 지워진다.** 빚 값(N·unit = 0.0714)이면 **h\\* = 1.03 kg/시**(중심값 · 이 표) · N·unit = 0.25(요리 · 곡류 같은 값 큰 물건으로 바꿀 때 상한)이면 0.295 kg/시 · N·unit = 0.02(바꿀 값이 작을 때)이면 3.68 kg/시. 민감도(§3)에 셋 다 있다.');
P('  - 한 사람이 멈추면 그날 쉰다 · 같은 시간엔 모두 같은 값을 본다(T1217 보고: 일괄 어부는 같은 마을 값) — 그래서 모형은 가장 좋은 띠가 문턱 밑이면 그날을 끝낸다.');
P('- **물:** `water.json` 정의 C 100 m 띠(바다 칸 26.0 · 민물 7.55 kg/칸) · 창 ±6 km(380칸 — **하루 걸음 안 반경 `rMax`는 1,008칸 = 15.9 km 라 창이 더 좁다 → 물 · Σ MSY 는 하한**, 창 끝 띠까지 쓰면 더 먼 물은 안 센 것) · r = 0.8/365.24일 · 로지스틱 정확해(일 한 걸음) · 처음 재고 s = 1 · **60해** 돌려 마지막 10해(= 정착) 와 그 앞 10해를 견줌(표 "정착" 열 = 마지막 10해 · 앞 10해와 잡힘 ÷ 자람이 같은지는 60해 · 100해 두 번 돌려 본다 — 민감도 마지막 줄 같음. 어촌15 ㉠ 은 앞 10해 비 1.31 로 늦게 가라앉는 마을).');
P('- **걸음 · 짐 · 낮:** 걸음 64 px/s = 2 칸/초(`zone.js` MOVE_SPEED) · 짐 25 kg · 낮 1,008 실초(= 게임 16.8시간) · 게임 한 시간 = 실 60초. KG_HOUR = **7.0 kg/시**(`fishing.js:93` · 가장 좋은 자리 가득 찬 물 · 중심값). 보통 자리 3.68 kg/시는 민감도. (T1659 reach 판 마을별 쓴 물 표 `workMs` 로 거꾸로 센 일한 시간당 kg = 3.3 ~ 5.2 kg/시(왕복 포함) — 7.0 × 재고 0.8 × 걷는 몫 0.8 ≈ 4.5 와 맞는다 = 7.0 이 판의 실제 눈금.)');
P('- **어부 수 N:** `eat-r-1020.json`(e + reach 판 · 시드 1020) 어촌별 `fisher` 마지막 20날 평균을 반올림. mQ 를 걷으면 물고기가 늘어 어부가 더 느는 되먹임이 있지만(곳간 → 인구 → 직업) 오프라인이라 **N 을 고정**했다 — N 두 배는 민감도. **어촌10(0.0) · 어촌14(0.4)는 eat-r 어부가 1 미만이라 1명으로 셌다**(표에 표시 · 이 둘은 한 사람이 하루 16시간 내내라 잡이가 커 보인다).');
P('- 14곳 = T1659 table1 의 환산 어부 ≥ 1 인 어촌(어촌6 · 13 제외). 참고로 어촌6 · 13 도 표 끝에 둔다(게이트 셈에서 뺌).');
P('- **"한 해 잡힘 ÷ 한 해 자람"**: 정착 = 마지막 10해 잡힘 ÷ 그 10해 로지스틱 자람(물 전체). 정착에서는 정의상 1.00 이다(재고가 안 변하니) — 그래서 **가르는 것은 정착 재고 s**(어디에 서나)이고, 게이트 셈은 "비 ≤ 1.02 이고 s ≥ 0.1"(T1659 판의 "재고 0.1 밑" 줄 · 바닥에 닿아 하루 몇 마리만 잡는 상태는 "자람을 따라 잡는" 것이지 물이 버티는 것이 아니다)로 했다. 첫해 비 = 처음 가득 찬 물(자람 0)을 파먹는 해 — 4 ~ 8배. 이어서 "÷ Σ MSY" 는 정착 한 해 잡힘 ÷ (r K ÷ 4 합 · 최대 지속 몫).');
P();
P('## 1. 고증 범위 (어부 한 사람 하루 잡이)');
P();
P('**T1218 보고 표(`보고/T1218_2026-11-08.md` 26행 "어부 한 시간 7.0 kg" — T1610 · T1659 가 같은 출처를 씀): 하루 2.2 ~ 6.4 kg(Ellender et al. 2010 *Water SA* 36 — 손줄 · 낚싯대 하루 6.0 ~ 7.3시간 · 시간당 0.65 kg).** 시간당 범위는 Cocamilla 0.29 ~ 7.00 kg/시(Gragson 1992 · 남미 저지 가운데 ≈ 0.5) — 하루로 곱하면 일한 시간 만큼(이 표는 시간당 값도 함께 본다). 현대 강 하구 상업 어민은 하루 83 ~ 138 kg(Liotta 2020)이나 원주민 범위의 위 끝(7.0)을 이미 넘는 도구라 고증 범위로 안 쓴다. **이 표의 범위 안/밖 판정 = 2.2 ~ 6.4 kg/일.**');
P();
P('## 2. 표 (기본값: KG_HOUR 7.0 · h* 1.03 · kgF 7/3 kg · N = eat-r 끝 20날 · 60해)');
P();
P('각 칸 "정착 (첫 200날)": 정착 = 60해째 마지막 10해 · 괄호 = 시작(재고 1) 첫 200날 평균(T1659 판 200날이 보는 것).');
P();
tab('A', '㉠ mQ 만 걷음 — 수요 문 mD 는 둠');
tab('B', '㉡ mQ · mD 둘 다 걷음 — T1217 멈춤(h* = 1.03 kg/시)');
const gA = gate(B, 'A', 'fin'), gB = gate(B, 'B', 'fin');
P('## 3. 민감도 (정착 · 14곳)');
P();
P('| 가정 | ㉠ 잡힘≤자람 | ㉠ 하루 잡이 가운데 kg | ㉠ 수요 몫 가운데 % | ㉡ 잡힘≤자람 | ㉡ 하루 잡이 가운데 kg | ㉡ 수요 몫 가운데 % | ㉡ 정착 재고 s 가운데 |');
P('|---|---|---|---|---|---|---|---|');
const SC = [['base', '기본 (KG_HOUR 7.0 · h* 1.03 · N eat-r · kgF 7/3)'], ['h0295', '㉡ h* 0.295 kg/시 (한 단위 값 큼 · 더 오래 낚음)'], ['h368', '㉡ h* 3.68 kg/시 (한 단위 값 작음 · 일찍 멈춤)'], ['kgh368', 'KG_HOUR 3.68(보통 자리)'], ['nx2', '어부 수 × 2'], ['kgf1', '한 마리 1.0 kg(짐 25마리)'], ['y100', '100해로 길게']];
for (const [k, lab] of SC) {
  const J = JSON.parse(fs.readFileSync(path.join(SDIR, k + '.json'), 'utf8')), a = gate(J, 'A', 'fin'), b = gate(J, 'B', 'fin');
  const sm = med(rowsOf(J).map((r) => r.B.sAll));
  P(`| ${lab} | ${a.ok}/14 | ${f(a.mc, 2)}${a.mc >= LO && a.mc <= HI ? ' (안)' : ' (밖)'} | ${f(a.ms, 0)} | ${b.ok}/14 | ${f(b.mc, 2)}${b.mc >= LO && b.mc <= HI ? ' (안)' : ' (밖)'} | ${f(b.ms, 0)} | ${f(sm, 2)} |`);
}
P();
P('### ㉡ 문턱 h* 훑기 (40해 · 정착 · 14곳) — 쉰 값 ↔ 한 단위 값 가정이 갈라놓는 자리');
P();
P('| h* kg/시 | N × 한 단위 값 | 잡힘 ≤ 자람(s ≥ 0.1) | 하루 잡이 가운데 kg | 정착 재고 s 가운데 | 수요 몫 가운데 % |');
P('|---:|---:|---|---|---:|---:|');
for (const h of ['0.3', '0.5', '0.7', '1.0', '1.5', '2.0', '3.0']) {
  const fp = path.join(SDIR, 'hs' + h + '.json'); if (!fs.existsSync(fp)) continue;
  const J = JSON.parse(fs.readFileSync(fp, 'utf8')), R = rowsOf(J), ok = R.filter((r) => r.B.fin.ratio <= 1.02 && r.B.sAll >= 0.1).length, mc = med(R.map((r) => r.B.fin.perFisher));
  P(`| ${h} | ${f(0.0149 * 4.949 / +h, 3)} | ${ok}/14 | ${f(mc, 2)}${mc >= LO && mc <= HI ? ' (안)' : ' (밖)'} | ${f(med(R.map((r) => r.B.sAll)), 2)} | ${f(med(R.map((r) => r.B.fin.share * 100)), 0)} |`);
}
P();
P('h* ≈ 0.6 ~ 3.3 kg/시(= 한 단위 값 N·unit 0.02 ~ 0.12) 안이면 ㉡ 은 문을 넘는다. 빚 값 0.0714(h* 1.03)는 그 한가운데 · 요리 같은 값 큰 물건으로 바꾸는 상한 0.25(h* 0.295)는 밖이다. 한 단위 값 = 시세 그림자값 × λ 는 판 상태가 있어야 해서 이 표에서 못 구했다 — **서버 판의 `t1217Stat().samples`(한 단위 값 · 일한 ÷ 쉰) 가 있으면 닫힌다**(T1217 때는 "일한 ÷ 쉰 0.43 ~ 0.53" 이 15 g 물고기 표본이었다).');
P();
P('## 4. 문 (카드: 잡힘 ≤ 자람 인 어촌 > 7/14 이고 하루 잡이 가운데 가 고증 안)');
P();
for (const [m, lab, g] of [['A', '㉠', gA], ['B', '㉡', gB]]) {
  const g2 = gate(B, m, 'a200');
  P(`- **${lab}: ${g.pass ? 'PASS' : 'FAIL'}**(정착) — 잡힘 ≤ 자람 ${g.ok}/14 · 하루 잡이 가운데 ${f(g.mc, 2)} kg(고증 ${LO} ~ ${HI}) · 수요 몫 가운데 ${f(g.ms, 0)} %.  첫 200날 창으로 보면: 하루 잡이 가운데 ${f(g2.mc, 1)} kg(${g2.mc >= LO && g2.mc <= HI ? '안' : '밖'}) · 수요 몫 ${f(g2.ms, 0)} % → ${g2.pass ? 'PASS' : 'FAIL'}.`);
}
fs.writeFileSync(OUT, L.join('\n') + '\n'); console.log('wrote', OUT);
