// economy-engine 브라우저 번들 빌더.
// server/specialty.js + sim/economy-sim.js + sim/economy-sim-v2.js 를
// 브라우저용 단일 모듈(sim/economy-engine.browser.js)로 묶는다.
// require/module은 closure shim으로 처리, CLI(main)는 require.main 가드로 자동 비활성.
// 사용: node sim/build-econ-bundle.js  → 회귀검증: node sim/build-econ-bundle.js --check
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/^#!.*\n/, '');

const sharedLabRules = rd('sim/shared-lab-rules.js');
const _warRules = require('./war-core');
const warRuleValues = { WAR_MARCH: _warRules.WAR_MARCH, WAR_RAID_MIN: _warRules.WAR_RAID_MIN };
const era = rd('server/era.js');          // ★[2026-08-01] 시대 게이트 — specialty 가 이걸 파생한다. 빠지면 랩이 폴백표로 조용히 갈린다.
const fishNames=['freshfish','seafish','fish-goods','fish-preserve','sustain','fishing','kcal'];
const fishMods=Object.fromEntries(fishNames.map(k=>[k,rd('server/'+k+'.js')]));
const oreKinds = rd('server/hanbando-minerals.js');
const oreGoods = rd('server/ore-goods.js');
const specialty = rd('server/specialty.js');
const econ1 = rd('sim/economy-sim.js');
const econ2 = rd('sim/economy-sim-v2.js');
// ★[T400] 움집 공정·자재 정본(server/hut-stages.js) + 채당 정원(server/village-layout.js) — econ 이 T400_BUILD_ACT 켬일 때 집 자재를
//   이 두 정본에서 **유도**한다(사본 0). 끔이면 호출되지 않아 번들 결과 불변. village-layout 은 window.VillageLayout 을 덮지 않게 window 를 가린다.
const hut = rd('server/hut-stages.js');
const vlayout = rd('server/village-layout.js');
// ★[T419] 돌 쓰는 실물 정본(작업대 장비 재료 수 · 조잡한 석기) — econ 이 T419_STONE_REAL 켬일 때 단가를 유도한다(끔이면 안 불린다).
const stoneu = rd('server/stone-uses.js');
// ★[T435] 곳간 재료 정본(판자 12·돌 8) — econ 이 T435_GRANARY_ACT 켬일 때 곳간 원자재를 유도한다(끔이면 안 불린다).
const granst = rd('server/granary-stages.js');
// ★[T443] 노·숯가마·제련 연료 정본 — econ 이 T443_SMELT_FUEL 켬일 때 원석당 숯·숯당 통나무를 유도한다(끔이면 안 불린다).
const smeltu = rd('server/smelt-uses.js');
// ★[T471] 하루 길이 정본(`WORLD.dayLengthMs` · 단일 노브) — econ 숯가마(T452 `kilnBatchesPerDay`)가 읽는다. 없으면 번들에서 하루 0배치가 되어
//   랩이 CLI 와 갈린다(T471 에서 기본 켬이 되자 `--check` 가 7/8 불일치로 잡았다). window 를 가린다(설정 파일은 브라우저 전역을 안 만진다).
const zcfg = rd('server/zone-config.js');
// ★[T517] 무게 정본(`weights.kgOf` — 돌 한 단위 kg) — econ 주춧돌 팔(`T517_HUT_STONE`)이 kg 을 돌 단위로 바꾼다. specialty 뒤에 싣는다(그것을 require 한다).
const wts = rd('server/weights.js');
// ★[T570] 달력 정본(그레고리력 · 게임일 0 = 1년 3월 1일 · 계절 = 달) — econ `seasonOf`·`temperatureAt`·풍흉일·첫 계절 길이가 이걸 부른다.
//   **맨 앞에** 싣는다(econ 두 파일이 로드 때 require 한다). 빠지면 랩이 `{}` 를 받아 계절 함수가 없어 즉사한다.
const cal = rd('server/calendar.js');
// ★★[T648 2026-10-05] 작물 정본을 싣는다 — `server/crops.js` + 그 표 `crops.json` + 고증 표 `crop-cal.js` + 계절·달력 래퍼 `events.js`.
//   랩 밭 상태기(돌봄 일감 · 품질 감점)가 서버 T99 ②③ 휴면 술어(`crops.dormantAt` — 휴면 중 돌봄·품질 정지 · 다년생 휴면)를
//   **그 함수 그대로** 부른다(사본 0 · 랩은 `EconEngine.Crops`). crops.js 는 계절을 `events.seasonOf`·`calendarOf` 로 묻는다
//   (그 파일 머리 — "econ 정본 래퍼를 부르기만") ⇒ events.js 도 손대지 않고 싣는다. crop-cal.js 는 crops.js 의 T594 갈래(`calDaysOf`)가 늦게 부른다.
//   ⚠econ 결과 무변 — econ 은 `T100_FIELD_YIELD` 켬 팔에서만 crops 를 부른다(`seedFoodDays`) · `--check` 8/8.
//   ⚠weights.js 의 `require('./crops')` 도 이제 진짜 정본을 받는다(종전 `{}` — 작물 kg 갈래에서 던지던 자리 · econ 은 그 갈래를 안 지난다).
//   ⚠crops.js 의 늦은 짝 둘(`kcal` · `weather`)은 안 싣는다 — 랩이 부르는 `dormantAt` 은 그 둘을 안 탄다
//     (`weather` 는 없으면 "비 없음" 으로 도는 규약 · `hungerOf`·`payload` 는 `kcal` 이 없어 던진다 — 랩은 안 부른다).
const cropsData = rd('server/crops.json');
const cropcal = rd('server/crop-cal.js');
const events = rd('server/events.js');
const crops = rd('server/crops.js');
// ★★[T784 2026-10-18] 부패 정본 사슬을 싣는다 — `server/spoil.js`(곡선 `freshnessOf` · 보관일 표) + `server/lots.js`(늙는 품목 `isLot`)
//   + 그 둘이 로드 때 부르는 짝(`salt` ← `tidal` · `animals` ← `game-meat`). econ 캐러밴 짐 늙음(`T784_CARGO_AGE`)이 이 둘을 **그 함수 그대로** 부른다
//   (사본 0 · 보관일 표가 서버와 한 벌 — 갯벌 · 사냥 고기 줄까지). 끔이면 econ 이 안 불러 결과 무변(`--check` 8/8).
//   ⚠spoil 의 늦은 짝(`fishing` · `kcal` · `weather`)은 안 싣는다 — 곡선 · `isLot` 은 그 셋을 안 탄다. animals 는 window 를 가린다(`window.Animals` 안 덮음).
const salt = rd('server/salt.js');
const tidal = rd('server/tidal.js');
const animals = rd('server/animals.js');
const gmeat = rd('server/game-meat.js');
const spoil = rd('server/spoil.js');
const lots = rd('server/lots.js');
// ★★[T812 2026-10-19] 날씨 정본(`server/weather.js`)을 싣는다 — 짐 늙기의 장부 시계(`T812_CARGO_TEMP` · 다리 노출 = `spoil.dayExposure` 합)가
//   그날의 낮 · 밤 기온을 이 파일에게 묻는다. 없으면 `dayExposure` 가 1/일로 떨어져 랩이 서버와 갈린다.
//   ⚠이것을 싣으면 `crops.rainedOn`(T112 · 비 온 날 = 물 준 날)도 하늘을 본다 — 랩 밖 코드도 econ 도 그 함수를 안 부른다(번들 밖 0회 · `--check` 8/8 ·
//     끔 판 랩 세계 바이트 같음 — test-cargo-age ⑧). 날씨의 늦은 짝 `climate-normals`(존 기후 — 서버가 존마다 꽂는다)는 안 싣는다(랩 = 기본 기후).
const weather = rd('server/weather.js');
// ★★[T1050 2026-11-01] 짐 무게 정본(`server/carry.js` — `CFG.CAP_KG`)을 싣는다 — 집 크루 하루(econ `houseCrewDay` · 서버 생활층과 랩 몸 없는 마을이 같은 함수)의
//   한 짐(`crewPerLoad` = ⌊CAP_KG ÷ kgOf⌋)이 이것을 읽는다. 없으면 번들에서 한 짐이 1 로 떨어져 랩이 CLI 와 갈린다. 짝(`weights` · `lots`)은 이미 실려 있다(그 둘 뒤에 싣는다).
//   ⚠econ 결과 무변 — `labHouseAttach` 로 붙인 마을만 그 함수를 부른다(`--check` 의 붙인 판이 그 길을 잰다).
const carry = rd('server/carry.js');
// ★★[T1197 2026-11-06] 몸 정본(`server/body.js` — 허기 감쇠 `decayStep` · 극단 `extremeness` · 단계 표)을 싣는다 — econ 의 몸 게이지 끼니(T1197)가 플레이어 몸과 같은 함수를 읽는다(못 읽으면 econ 이 T1074 로 내려가 노드와 갈린다).
const body = rd('server/body.js');
// ★★[T1147 2026-11-04] 평형 회귀 정본(`sim/equilibrium.js` — T1075 · T1076 · T1134 가 같이 쓴다)을 싣는다. 종전엔 번들에 없어 `require('./equilibrium.js')` 가 `{}` 를 받았다 —
//   T1075 가 끔 기본이라 안 불려 드러나지 않았고, T1134 를 켬 기본으로 바꾸자 번들 판 첫 날 `Equilibrium.keep is not a function` 으로 멈췄다. window 를 가린다(`window.Equilibrium` 안 덮음).
const equil = rd('sim/equilibrium.js');
// ★★[PM land1045 · ★재민 11-04 "걸음도 반드시 켜야 해"] 몸 걸음 정본(`public/move-model.js` — `DEFAULTS.baseSpeed`)을 싣는다 — 캐러밴 시계(`T474_CARAVAN_WALK` 켬 기본)가
//   `caravanWalkPerDay()` 로 이것을 읽는다. 없으면 번들(랩)에서 켬 판이 소리 내 던진다(랩 = 목표 — 서버와 같은 시계). window 를 가린다(`window.MoveModel` 안 덮음).
const movem = rd('public/move-model.js');
// ★★[T599 2026-10-03] 번들 안의 두 정본을 랩 쪽 코드에도 내놓는다 — 달력(`EconEngine.Calendar` · 랩 화면 날짜·달·철)과 마을 꼴(`EconEngine.Layout` ·
//   영토 목표·상한 `territoryTarget`). 이미 번들 안에 실려 있던 모듈 그대로다(사본 0 · econ 결과 무변 — `--check` 8/8). 랩이 손으로 옮겨 적던 식을 이 문으로 부른다.

// ★★[T1056 2026-11-01 · T1050 회부 2] 집 크루 두 수(`LIFE_CREW` · `LIFE_STAGE_PDAY`)를 랩 HTML 에도 — 정본은 서버 `server/villages.js` 의 그 두 줄이다(이 파일은 그 글자를 읽어 굽기만 한다 · 사본 0 · 새 수 0).
//   랩 HTML 둘의 생활층 집 고리가 econ `labSiteCrewDay`(t17 · t176 의 몸 없는 크루와 같은 함수)에 이 두 수를 준다(`EconEngine.LifeCrew`).
//   아래 `--check` 의 붙인 판도 같은 두 수를 쓴다(하네스 `test-headless-parity` 와 같은 읽기). 글자를 못 찾으면 굽기를 멈춘다(조용히 다른 수로 돌지 않게).
// ★★[T1468 2026-11-23 · 판정 81] 랩 땅 구운 표(`sim/lab-land-hanbando.json` — `scripts/t1468-land-bake.js` 가 서버 정본 고르기로 굽는다)를 싣는다 —
//   econ `T1468_LAB_LAND` 켬이 `require('./lab-land-hanbando.json')` 로 읽는 그 표 그대로(t17 · 두 랩 HTML 이 한 벌 · 사본 0). 끔이면 econ 이 안 읽어 결과 무변.
const labLand = fs.existsSync(path.join(root, 'sim/lab-land-hanbando.json')) ? rd('sim/lab-land-hanbando.json').trim() : 'null';
// ★★[T1497 ② · 판정 81 · T1468 회부 1] 한반도 51마을 랩 세계 — 판 자(t17)와 같은 차례로 세우는 함수(`sim/lab-hanbando.js`)와 그 재료(`sim/lab-hanbando-pack.json` —
//   `scripts/t1497-hanbando-pack.js` 가 판 자 시딩 캐시 · 거리 행렬에서 굽는다) · 판 자가 붙이는 나무 층 문(`server/trees.js` + `trees.json`)을 싣는다(사본 0).
//   브라우저 랩은 `?map=hanbando` 에서만 부른다 — 부르지 않으면 econ 결과 무변(`--check`). 나무 모듈은 실을 때 `__dirname` 을 읽는다(종 이름 표 길 — 브라우저엔 없다) ⇒ 그 모듈 감싸개에만 빈 `__dirname`(이름 표는 try 로 아이디로 떨어진다 · econ 무관).
const treesData = rd('server/trees.json').trim();
const trees = rd('server/trees.js');
const labHb = rd('sim/lab-hanbando.js');
// ★[T1497] 나무 층의 두 문 — `livelihood`(FLOOR/GAIN.wood) · `chunk`(숲 셀 · 흩어진 나무 수)는 지형 전체를 끌고 오니 번들이 못 싣는다.
//   짐(`hbPack.trees` — node 에서 같은 함수를 불러 구운 다섯 수)이 있으면 그 수를 주고, 없으면 던진다(나무 층이 try 로 받아 0 — 옛 `{}` 처럼 터지지 않는다).
const TREES_SHIM = "require=function(p){var K=modules.hbPack&&modules.hbPack.trees;if(/(^|[/])livelihood$/.test(p)){if(!K)throw new Error('no livelihood');return {FLOOR:{wood:K.floorWood},GAIN:{wood:K.gainWood}};}if(/(^|[/])chunk$/.test(p)){if(!K)throw new Error('no chunk');return {scatterTreesPerCell:function(){return K.scatter;},forestTreesPerCellMean:function(){return K.perMean;},forestTreesPerCell:function(){return K.perMax;}};}if(/(^|[/])(villages|region-profiles)$/.test(p))throw new Error('no '+p);return req(p);};\n";
const hbPack = fs.existsSync(path.join(root, 'sim/lab-hanbando-pack.json')) ? rd('sim/lab-hanbando-pack.json').trim() : 'null';
// ★[T1642 ㉯] 랩 숲 끝 거리 표(`sim/t1642-forest.json` — `scripts/t1642-forest-table.js` 가 지도에서 뽑는다) — econ `T1642_WOOD_SHARE` 켬이 `window.__T1642_FOREST` 로 읽는다(끔이면 안 읽어 결과 무변).
const t1642Forest = fs.existsSync(path.join(root, 'sim/t1642-forest.json')) ? rd('sim/t1642-forest.json').trim() : 'null';
const t1650Forest = fs.existsSync(path.join(root, 'sim/t1650-forest.json')) ? rd('sim/t1650-forest.json').trim() : 'null';   // ★[T1650 ㉰] 보로노이 표 — econ `T1650_WOOD_VALUE` 켬이 `window.__T1650_FOREST` 로 읽는다
const VSRC = rd('server/villages.js');
const _lc = VSRC.match(/const LIFE_CREW = (\d+)/), _lp = VSRC.match(/const LIFE_STAGE_PDAY = (\d+)/);
if (!_lc || !_lp) { console.error('[build] server/villages.js 에서 LIFE_CREW · LIFE_STAGE_PDAY 줄을 못 찾았다 — 굽기를 멈춘다(T1056)'); process.exit(1); }
const LIFE = { crew: +_lc[1], pday: +_lp[1] };

const wrap = (name, body) =>
  `  modules[${JSON.stringify(name)}]=(function(){var module={exports:{}};Object.defineProperty(module,"exports",{get:function(){return modules[${JSON.stringify(name)}];},set:function(v){modules[${JSON.stringify(name)}]=v;}});module.exports={};var exports=module.exports;var require=req;\n${body}\n;return module.exports;})();\n`;

const wrapNoWin = (name, body) =>
  `  modules[${JSON.stringify(name)}]=(function(){var module={exports:{}};Object.defineProperty(module,"exports",{get:function(){return modules[${JSON.stringify(name)}];},set:function(v){modules[${JSON.stringify(name)}]=v;}});module.exports={};var exports=module.exports;var require=req;var window=undefined;\n${body}\n;return module.exports;})();\n`;

// ★[T1497] 판 자 쪽 모듈(`server/trees.js` · `sim/lab-hanbando.js`)은 **글자 문자열**로 싣고 `new Function` 으로 돌린다 — 돌아가는 글자는 원본과 바이트 같다.
//   까닭: 많은 하네스가 랩 HTML 글자에서 `function 이름(` 의 첫 자리를 찾는다(`test-lab-trees` `bodyOf('fellOK')` 등). 이 두 파일은 랩 함수와 이름이 겹친다
//   (`fellOK` · `get` · `ids` · `koOf` · `seasonOfDay` · `fruitSettle` · `tick` · `draw` · `step` · `loop` …) — 날 글자로 실으면 하네스가 랩 것 대신 이것을 읽는다.
//   문자열 안에서는 선언 낱말 뒤 빈칸을 `\u0020` 으로 적어 `function 이름(` · `const 이름` 이 HTML 글자에 안 나온다.
const escSrc = (body) => JSON.stringify(body).replace(/(function|const|let|var|class) /g, '$1\\u0020').replace(/<\/script>/gi, '<\\/script>');
const wrapStr = (name, prelude, body) =>
  `  modules[${JSON.stringify(name)}]=(function(){var module={exports:{}};Object.defineProperty(module,"exports",{get:function(){return modules[${JSON.stringify(name)}];},set:function(v){modules[${JSON.stringify(name)}]=v;}});module.exports={};var exports=module.exports;var require=req;${prelude}\n(new Function("module","exports","require","window","__dirname",${escSrc(body)}))(module,exports,require,undefined,'');return module.exports;})();\n`;

const bundle = `// AUTO-GENERATED by sim/build-econ-bundle.js — 직접 수정 금지.
// 소스: server/calendar.js + server/era.js + server/specialty.js + server/crops.json + server/crop-cal.js + server/events.js + server/crops.js + server/hut-stages.js + server/stone-uses.js + server/granary-stages.js + server/smelt-uses.js + server/zone-config.js + server/weights.js + server/village-layout.js + server/salt.js + server/tidal.js + server/animals.js + server/game-meat.js + server/spoil.js + server/lots.js + server/weather.js + server/carry.js + server/body.js + sim/economy-sim.js + sim/economy-sim-v2.js
;(function(root){
  var modules={};
  // ★process shim(2026-08-01) — 엔진 소스는 process.env 를 튜닝 손잡이로 읽는다(PEACE_W 등).
  //   브라우저엔 process 가 없어, 그 코드가 **처음 호출되는 순간** ReferenceError 로 터진다.
  //   실제로 터졌다: rational picker 에 전사 줄을 넣자 warriorTarget(process.env.PEACE_W)이
  //   랩에서 처음 호출돼 즉사했다 — CLI 하네스는 못 잡는 브라우저 전용 지뢰라 여기서 구조적으로 막는다.
  var process=(typeof root.process!=='undefined'&&root.process)?root.process:{env:{}};
  function req(p){ if(/shared-lab-rules$/.test(p))return modules.sharedLabRules; if(p==='path')return {join:function(){return Array.prototype.join.call(arguments,'/');}}; if(/trees[.]json$/.test(p))return modules.treesData; if(/(^|[/])trees$/.test(p))return modules.trees; if(/lab-hanbando$/.test(p))return modules.labHb; if(/lab-land-hanbando/.test(p)){ if(!modules.labLand)throw new Error('lab-land 표 없음'); return modules.labLand; } for(var k of ${JSON.stringify(fishNames)})if(p.endsWith('/'+k))return modules[k]; if(/hanbando-minerals$/.test(p))return modules.oreKinds; if(/ore-goods$/.test(p))return modules.oreGoods; if(/move-model/.test(p))return modules.movem; if(/equilibrium/.test(p))return modules.equil; if(/(^|[/])carry$/.test(p))return modules.carry; if(/(^|[/])body$/.test(p))return modules.body; if(/(^|[/])weather$/.test(p))return modules.weather; if(/(^|[/])salt$/.test(p))return modules.salt; if(/(^|[/])tidal$/.test(p))return modules.tidal; if(/(^|[/])animals$/.test(p))return modules.animals; if(/(^|[/])game-meat$/.test(p))return modules.gmeat; if(/(^|[/])spoil$/.test(p))return modules.spoil; if(/(^|[/])lots$/.test(p))return modules.lots; if(/crops[.]json$/.test(p))return modules.cropsData; if(/crop-cal/.test(p))return modules.cropcal; if(/(^|[/])events$/.test(p))return modules.events; if(/(^|[/])crops$/.test(p))return modules.crops; if(/calendar/.test(p))return modules.cal; if(/zone-config/.test(p))return modules.zcfg; if(/weights$/.test(p))return modules.wts; if(/hut-stages/.test(p))return modules.hut; if(/stone-uses/.test(p))return modules.stoneu; if(/granary-stages/.test(p))return modules.granst; if(/smelt-uses/.test(p))return modules.smeltu; if(/village-layout/.test(p))return modules.vlayout; if(/era/.test(p))return modules.era; if(/specialty/.test(p))return modules.specialty; if(/economy-sim-v2/.test(p))return modules.v2; if(/economy-sim/.test(p))return modules.v1; return {}; }
${wrap('sharedLabRules', sharedLabRules)}${wrapNoWin('cal', cal)}${wrap('era', era)}${wrap('oreKinds', oreKinds)}${wrap('oreGoods', oreGoods)}${fishNames.filter(k=>k!=='kcal').map(k=>wrapNoWin(k,fishMods[k])).join('')}${wrap('specialty', specialty)}  modules["cropsData"]=${cropsData.trim()};
  modules["labLand"]=${labLand};
  modules["treesData"]=${treesData};
  modules["hbPack"]=${hbPack};
  root.__T1642_FOREST=${t1642Forest};
  root.__T1650_FOREST=${t1650Forest};
${wrapNoWin('cropcal', cropcal)}${wrapNoWin('events', events)}${wrapNoWin('crops', crops)}${wrapNoWin('wts', wts)}${wrap('hut', hut)}${wrap('stoneu', stoneu)}${wrap('granst', granst)}${wrap('smeltu', smeltu)}${wrapNoWin('zcfg', zcfg)}${wrapNoWin('vlayout', vlayout)}${wrapNoWin('salt', salt)}${wrapNoWin('tidal', tidal)}${wrapNoWin('animals', animals)}${wrapNoWin('gmeat', gmeat)}${wrapNoWin('spoil', spoil)}${wrapNoWin('lots', lots)}${wrapNoWin('weather', weather)}${wrapNoWin('carry', carry)}${wrapNoWin('body', body)}${wrapNoWin('movem', movem)}${wrapNoWin('equil', equil)}${wrapStr('trees', TREES_SHIM, trees)}${wrapStr('labHb', '', labHb)}${wrapNoWin('kcal',fishMods.kcal)}${wrap('v1', econ1)}${wrap('v2', econ2)}
  root.EconEngine=Object.assign({},modules.v1,modules.v2); root.EconEngine.Rules=modules.sharedLabRules; root.EconEngine.WarRuleValues=${JSON.stringify(warRuleValues)}; root.EconEngine.Era=modules.era; root.EconEngine.Calendar=modules.cal; root.EconEngine.Layout=modules.vlayout; root.EconEngine.Crops=modules.crops; root.EconEngine.ZoneCfg=modules.zcfg; root.EconEngine.LifeCrew=${JSON.stringify(LIFE)}; root.EconEngine.LabLand=modules.labLand; root.EconEngine.LabHanbando=modules.labHb; root.EconEngine.HanbandoPack=modules.hbPack;
})(typeof window!=='undefined'?window:globalThis);
`;

const outPath = path.join(root, 'sim/economy-engine.browser.js');
fs.writeFileSync(outPath, bundle);
console.log(`[build] economy-engine.browser.js 생성: ${(bundle.length / 1024).toFixed(0)} KB`);

// --check: 원본 모듈과 번들이 동일 시나리오서 정확히 일치하는지 회귀검증
if (process.argv.includes('--check')) {
  const Orig = require('./economy-sim-v2.js');
  delete require.cache[require.resolve(outPath)];
  require(outPath);
  const Bun = globalThis.EconEngine;
  // ★[T1050] `house` = 마을마다 `labHouseAttach(v, 2, 크루 두 수)`(몸 없는 랩 마을의 집 — 크루 하루 · 한 짐이 번들의 carry 를 읽는 길)를 붙인 판 — 끔(`T1050_LAB_HOUSE=0`)이면 문이 안 붙어 종전 판과 같다.
  //   크루 두 수는 서버 정본(`server/villages.js` 의 `LIFE_CREW` · `LIFE_STAGE_PDAY` 줄)에서 글자로 읽는다(하네스 `test-headless-parity` 와 같은 읽기 · 사본 0).
  //   (두 수 `LIFE` 는 위 T1056 줄이 읽은 그것 — 번들의 `EconEngine.LifeCrew` 와 같은 값)
  const run = (Eng, seed, days, house) => {
    const w = Eng.createWorldV2({ seed, villageCount: 5, namePool: ['가','나','다','라','마'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
    if (house) { const att = Eng.labHouseAttach || require('./economy-sim.js').labHouseAttach; for (const v of w.villages) att(v, 2, LIFE); }   // CLI 쪽은 v1 모듈이 문을 갖는다(번들은 v1 · v2 를 합친다)
    for (let d = 0; d < days; d++) Eng.tickWorldV2(w);
    return w.villages.map(v => `${v.name}:${v.npcs.length}/f${Math.floor(v.storage.food)}` + (house ? `/h${(+v.housing || 0).toFixed(3)}/w${(+v.storage.wood || 0).toFixed(3)}` : '')).join(' ');
  };
  let pass = 0, fail = 0;
  for (const house of [false, true]) for (const seed of [7, 42, 99, 1234]) for (const days of [150, 400]) {
    const ok = run(Orig, seed, days, house) === run(Bun, seed, days, house);
    ok ? pass++ : fail++;
  }
  console.log(`[check] 회귀검증 ${pass} 일치 / ${fail} 불일치` + (fail ? ' ❌' : ' ✅'));
  process.exit(fail ? 1 : 0);
}
