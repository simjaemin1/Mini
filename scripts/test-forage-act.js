#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 9   ← [T1383] 옛 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
// === scripts/test-forage-act.js — 채집 행위 이식 (T347) ====================================
//
// ★왜 [설계/설계_생산_실체.md §1 · 재민 09-22 · 지시 T347]
//   *"따는 순간 열매가 손에 든다."* 이 하네스가 지키는 것은 그 문장 여섯 조각이다:
//     ⓐ 관측자 무관 — 같은 씨면 **청크가 켜졌든 꺼졌든 같은 군락**이 거기 있다(색인 = 청크 · T301)
//     ⓑ 낙하       — 죽은 채집꾼 손의 열매는 **플레이어 낙하 함수 그 자리**로 간다(경로 0)
//     ⓒ 이중 0     — 켠 마을에서 걷는 품목의 `addProduce` 호출이 **0**(공존 = 이중 생산 · T135 규약)
//     ⓓ 장부 = 손  — 곳간에 든 합 = 손에서 넣은 합(넣으면 그 품목 손을 비운다)
//     ⓔ 유한·재생  — 군락 개체 수 = **초기 − 딴 것 + 재생**(T146 로지스틱 · T341 과 같은 몸통)
//     ⓕ 등가       — 30일 창에서 실체가 내는 합이 수식의 그 몫과 만난다(T252 자 · 첫날이 아니다)
//   그리고 **끄면 비트 동일**(손잡이 규약)을 일곱째로 지킨다.
//
// ★★이 카드의 고유한 어려움 — **실체와 수식이 서로 다른 품목을 말한다.**
//   그래서 여기엔 나무 카드에 없던 절이 하나 더 있다: ⓖ **걷는 목록이 유도값인가**
//   (실체가 대는 품목 ∩ 수식 믹스 — 하네스가 목록을 옮겨 적지 않고 정본에서 다시 계산해 대조한다).
//
// ⚠존을 부팅하지 않는다 — 존 소스는 **글자로** 읽고(정적), 셀 색인·엔진은 **불러서** 잰다(기능).
//   그 갈래는 `test-fish-act.js`·`test-wood-act.js` 가 이미 쓴 문법이다(사본 0 · 새 자 0).
//
// 실행: node scripts/test-forage-act.js
'use strict';
const LB = require('./lib-bait');   // [T1383] 미끼 사본을 지으며 바꾼 자리를 센다
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게 닿지 않는 주소를 준다
process.env.T449_BODY_DAY = '0';
process.env.T491_BATCH_FROM_BODY = '0';
// [T1183] 이 하네스의 옛 압축 시계·econ 명부 대조 판을 명시한다.
process.env.T627_TRIP_DAY = '0';
process.env.T561_ROSTER_BODY = '0';
// T1180: 기존 끔 대조를 명시한다. 새 기본값 계약은 test-t1180-produce-defaults가 잰다.
process.env.T312_FISH_ACT='0';
process.env.T325_WOOD_ACT='0';
process.env.T347_FORAGE_ACT='0';

process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '0';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const { execFileSync } = require('child_process');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const SRC = fs.readFileSync(path.join(ROOT, 'sim', 'economy-sim.js'), 'utf8');
const VSRC = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
const ZSRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const codeOf = (s) => s.split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n').replace(/\/\*[\s\S]*?\*\//g, ' ');
const probe = (env, js) => JSON.parse(execFileSync(process.execPath, ['-e', js],
  { env: Object.assign({}, process.env, { T720_LON_DAY: '0', T724_MINE_ACT: '0' }, env), stdio: 'pipe' }).toString());   // ★[PM 10-14] T720 · T724 기본 켬 — 이 하네스는 그 둘 끈 갈래(경계 일괄 손 → 곳간)를 문다
const EP = JSON.stringify(path.join(ROOT, 'sim', 'economy-sim.js'));

console.log('\n=== 채집 행위 이식 (T347) ===');

// ── ① 손잡이 — 명시한 끔 대조 · 끄면 문이 하나도 안 열린다 ─────────────────────────────
console.log('\n① 손잡이 — 명시한 끔 대조');
{
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  ok(E.T347_FORAGE_ACT === false, '① ★★`T347_FORAGE_ACT` 가 명시한 `=0` 대조에서 **끔**이다');
  ok(typeof E.forageActOn === 'function' && typeof E.forageToGranary === 'function'
    && typeof E.forageActItemsOf === 'function' && typeof E.forageRegrowR === 'function',
    '① 문 넷을 정본이 내준다(게이트 · 곳간 입구 · 걷는 목록 · 재생 r)');
  ok(E.forageActOn({ _t347Cells: 9 }) === false, '① ★끄면 군락이 있어도 게이트가 **안 열린다**');
  ok(E.forageToGranary({ storage: {} }, 'fruit', 5) === 0, '① ★끄면 곳간 입구가 **0** 을 낸다(회계가 안 돈다)');
  const on = probe({ T347_FORAGE_ACT: '1' }, `const E=require(${EP});
    console.log(JSON.stringify({ h: E.T347_FORAGE_ACT, g0: E.forageActOn({_t347Cells:0}), g1: E.forageActOn({_t347Cells:7}),
      inj0: E.forageActItemsOf({_t347Cells:7}), inj1: E.forageActItemsOf({_t347Cells:7,_world:{forageActItems:['twig','herb']}}) }))`);
  ok(on.h === true && on.g0 === false && on.g1 === true,
    '① ★켜면 게이트가 **군락 있는 마을에서만** 열린다(손잡이 ∧ 군락 셀 — 둘 다여야 한다)');
  ok(on.inj0 === null && Array.isArray(on.inj1),
    '① ★★켜도 **주입이 없으면 걷는 목록이 없다**(폴백이 곧 종전 = 비트 동일 · `forageRealItems` 선례)');
}

// ── ② 정본 — 사본 0 ────────────────────────────────────────────────────────────
console.log('\n② 사본 0 — 몸통은 하나, 표는 남의 것');
{
  const C = codeOf(SRC), VC = codeOf(VSRC), ZC = codeOf(ZSRC);
  ok(/function actToGranary\(v, item, units, todayKey, countKey\)/.test(C)
    && /const got = actToGranary\(v, item, actDemandCap\([\s\S]*?'_t347InflowToday', '_t347PickN'\);/.test(C),
    '② ★★곳간 입구가 어부·나무꾼과 **같은 몸통**이다(`actToGranary` — 새 회계 0 · 같은 세금)');
  ok(/return actToGranary\(v, 'fish', actDemandCap\(/.test(C) && /return actToGranary\(v, 'wood', actDemandCap\(/.test(C),
    '② ★★[T374] 셋 다 곳간 입구에서 **같은 수요 문**을 지난다(`actDemandCap` — 사본 0)');
  ok(/const _t347In = T347_FORAGE_ACT \? \(v\._t347InflowToday \|\| 0\) : 0;/.test(C)
    && /v\._t347InflowToday = 0;/.test(C),
    '② ★★[T374 · T347 의 빚] 채집 오늘치가 **장부에 오르고 리셋된다**(어부·나무꾼과 같은 자리·같은 꼴)');
  ok(/function _actRegrowR\(day, K, meanUnitsPerEntity\)/.test(C)
    && /return _actRegrowR\(day, K, meanUnitsPerTree\);/.test(C)
    && /return _actRegrowR\(day, K, meanUnitsPerGrove\);/.test(C),
    '② ★★재생 `r` 유도가 **한 몸통**이다 — 나무·채집이 분자만 갈린다(`_woodOutLast` / `_forageOutLast`)');
  ok(/function actRegrowPerDay\(N, K, r\)/.test(C)
    && /function woodRegrowPerDay\(N, K, r\) \{ return actRegrowPerDay\(N, K, r\); \}/.test(C)
    && /function forageRegrowPerDay\(N, K, r\) \{ return actRegrowPerDay\(N, K, r\); \}/.test(C),
    '② ★로지스틱도 한 몸통이고 이름만 갈렸다(래퍼 · 식은 한 벌)');
  ok(/function _actEntitiesAtCell\(cellX, cellY, types, raw\)/.test(ZC)
    && /return _actEntitiesAtCell\(cellX, cellY, _T325_TYPES, raw\);/.test(ZC)
    && /return _actEntitiesAtCell\(cellX, cellY, _t347Types\(\), raw\);/.test(ZC),   // ★[T462] 종 집합 = 정본 `forageKinds` 의 조회 표
    '② ★★색인 규칙(T301 활성 청크 우선 · 없으면 수확 장부·게임일)이 **한 벌**이다 — 종 집합만 갈린다');
  ok(/function _actTakeAtCell\(cellX, cellY, find, ctx\)/.test(ZC),
    '② ★빼는 규칙도 한 벌이다(활성 개체면 개체를, 꺼져 있으면 장부만)');
  ok(!/const FORAGE_ITEMS\s*=|const T347_ITEMS\s*=/.test(C) && !/const T347_ITEMS\s*=\s*\[/.test(VC),
    '② ★★품목 표를 **어디에도 새로 안 적었다**(걷는 목록은 유도값이다 — ⓖ 가 잰다)');
  // ★반경은 **유도값**이다 — 정본 셋(걸음 속도 · 도보 15초 · 셀)에서 다시 계산해 대조한다
  const F = require(path.join(ROOT, 'server', 'forage.js'));
  const rBody = VC.match(/function _t347R\(\)[\s\S]*?\n\}/)[0];
  ok(/Math\.ceil\(sp \* sec \/ cell\)/.test(rBody) && !/\b(30|960|512|16)\b/.test(rBody),
    '② ★★군락 반경이 **유도값**이다(`⌈걸음속도 × 도보초 ÷ 셀⌉`) — 30 도 960 도 안 적었다');
  ok(F.CFG.WALK_SEC === 15 && Math.ceil(64 * F.CFG.WALK_SEC / F.CFG.CELL_PX) === 30,
    '② ★그 유도가 채집 감사 기준 그 수다(`forage.js CFG.WALK_SEC` · 64×15÷32 = 30셀 = 960px)',
    `${64 * F.CFG.WALK_SEC}px`);
  ok(/String\(F\.CFG\.WALK_SEC\)/.test(fs.readFileSync(path.join(ROOT, 'scripts', 'audit-village-forage.js'), 'utf8')),
    '② ★★감사 스크립트도 **같은 정본**을 읽는다(15 가 두 벌이면 "감사는 통과인데 채집꾼은 못 간다"가 된다)');
}

// ── ③ ⓒ 이중 0 — 켠 마을에서 걷는 품목의 `addProduce` 호출 0 ────────────────────
console.log('\n③ ⓒ 이중 0 — 걷는 품목은 `addProduce` 를 안 탄다');
{
  const C = codeOf(SRC);
  ok(/if \(_actSet && _actSet\.indexOf\(r\) >= 0\) continue;/.test(C),
    '③ ★★믹스 루프에 게이트 한 줄이 있다 — 걷는 품목은 거기서 끝난다');
  const blk = C.slice(C.indexOf('const _actSet = forageActItemsOf(v);'));
  const after = blk.slice(0, blk.indexOf('workNPC(npc);'));
  ok(!/_actSet[\s\S]*?addProduce\(/.test(after.split('continue;')[1] || ''),
    '③ ★★그 `continue` 뒤에 **대체 호출이 없다** — 대체는 생활층(걷기 → 손 → 곳간)이 한다(있으면 그게 이중 생산이다)');
  // 기능 — 켠 판에서 믹스 게이트가 실제로 그 품목을 뺀다
  const r = probe({ T347_FORAGE_ACT: '1' }, `const E=require(${EP});
    const v={ _t347Cells:5, _world:{ forageActItems:['twig','herb'] }, land:{fertility:1,wood:1,stone:1} };
    console.log(JSON.stringify({ set: E.forageActItemsOf(v), mix: Object.keys(E.foragerYieldsFor(v)) }))`);
  ok(Array.isArray(r.set) && r.set.length === 2 && r.set.every((k) => r.mix.includes(k)),
    '③ ★걷는 목록은 **믹스 안의 품목**이다(믹스 밖 품목을 걷는 일이 없다)', r.set.join('·'));
}

// ── ④ ⓓ 장부 = 손 ────────────────────────────────────────────────────────────
console.log('\n④ ⓓ 장부 = 손 — 넣으면 그 품목 손을 비운다');
{
  const VC = codeOf(VSRC);
  const d = VC.match(/function _t347Deliver\(vil, npc\)[\s\S]*?\n\}/)[0];
  //   ★[T458] 손의 이름(`h` — 덤불 `berry`)과 곳간의 이름(`k` — econ `fruit`)이 갈린다(같은 물건 · `_t347HandsOf`). 뜻은 그대로다.
  //   ★[T544] 넣은 **만큼만** 뺀다 — 곳간 입구가 그날 몫까지만 받으면 나머지는 손에 남는다(종전 `= 0` 은 안 받은 몫을 세계에서 지웠다)
  ok(/for \(const k of keep\) for \(const h of _t347HandsOf\(k\)\)/.test(d) && /const r = \+\(u - g\)\.toFixed\(6\);/.test(d) && /npc\.inventory\[h\] = r > 1e-9 \? r : 0;/.test(d) && !/npc\.inventory\[h\] = 0;/.test(d),
    '④ ★★걷는 목록의 품목만 넣고, 넣은 **만큼** 손에서 뺀다(이중 0 · ★[T544] 곳간이 안 받은 몫은 손에 남는다)');
  ok(/const u = npc\.inventory\[h\] \|\| 0;/.test(d) && /const g = _lifeEcon\(\)\.forageToGranary\(vil\.econ, k, u\)/.test(d),
    '④ ★★넣는 양이 **손에 든 그 수**다 — 군락 전리품의 낱개가 그대로 econ 단위다(환산식 0)');
  ok(!/npc\.inventory\.fiber|npc\.inventory\.seed_/.test(d),
    '④ ★`fiber`·씨앗은 **안 건드린다** — econ 재화가 아니다(손에 남는다 · 보고 §회부)');
  // 짐당 개체 — 정본에서 다시 계산해 대조(하네스에 수 0)
  const V = require(path.join(ROOT, 'server', 'villages.js'));
  const CC = require(path.join(ROOT, 'server', 'carry.js'));
  const W = require(path.join(ROOT, 'server', 'weights.js'));
  ok(typeof V._t347PerLoad === 'function' && typeof V._t347ActItems === 'function',
    '④ 걷는 목록·짐당 개체를 정본이 내준다(하네스가 유도를 옮겨 적지 않는다)');
  ok(V._t347PerLoad(0) === 1, '④ ★낱개가 0 이면 짐당 **1**(0 개가 되지 않는다 — 나무와 같은 규약)');
  ok(typeof W.kgOfOrDefault === 'function' && W.kgOfOrDefault('walnut') === W.DEFAULT_KG,
    '④ ⚠`walnut` 은 `weights.js` 에 무게가 **없다** — `kgOfOrDefault` 그물로 받는다(값은 안 짓는다 · 회부)',
    `${W.kgOf('walnut')} → ${W.DEFAULT_KG}`);
  ok(CC.CFG.CAP_KG > 0, '④ 짐 상한은 `carry.js` 정본이다', String(CC.CFG.CAP_KG));
}

// ── ⑤ ⓑ 낙하 — 플레이어 함수 그 자리 ──────────────────────────────────────────
console.log('\n⑤ ⓑ 낙하 — 죽은 채집꾼 손의 열매는 그 자리에 떨어진다');
{
  const ZC = codeOf(ZSRC);
  ok(/function _deathDrop\(p\)/.test(ZC), '⑤ 낙하 정본이 존에 있다(플레이어와 같은 함수)');
  ok(!/_t347Drop|forageDrop/.test(ZC),
    '⑤ ★★채집 전용 낙하 함수를 **안 만들었다** — 손이 `inventory` 니 플레이어 낙하가 그대로 집는다(경로 0)');
  const VC = codeOf(VSRC);
  ok(!/inventory\[k\] = 0[\s\S]{0,80}_deathDrop/.test(VC),
    '⑤ 생활층이 낙하를 흉내내지 않는다(죽음은 존의 일)');
}

// ── ⑥ ⓐ 관측자 무관 · ⓔ 유한 — 색인이 청크와 같은 답을 낸다 ──────────────────────
console.log('\n⑥ ⓐ 관측자 무관 · ⓔ 딴 개체는 없어지고 딴 날이 남는다');
{
  const ZC = codeOf(ZSRC);
  //   ★[T440] 색인은 청크 한 판(`_idxAtCell` → `_ringBuild`)으로 묻는다 — 판을 낳는 인자에 장부·날이 들고, 원시 판엔 안 든다
  ok(/_idxAtCell\(cellX \| 0, cellY \| 0, !!raw, raw \? undefined : gameDayNow\(\)\)/.test(ZC) && /_ringBuild\(qx, qy, harvestedSeeds, day\)/.test(ZC),
    '⑥ ★색인에 **수확 장부와 게임일**을 넘긴다 — 청크가 꺼져 있어도 같은 답(T301 규칙 표 · ★[T440] 청크 판이 그 둘로 낳는다)');
  ok(/_ringBuild\(qx, qy, undefined, undefined\)/.test(ZC),
    '⑥ ★★`raw` 는 장부를 **안 넘긴다** — *"교란 전 그 셀에 무엇이 있었나"*(로지스틱 `K` · ★[T440] 원시 판은 장부·날 없이 낳는다)');
  //   ★[T462] 종 집합은 **정본 하나**(`chunk.js forageKinds`)다 — 종전엔 존·생활층 두 글자를 여기서 맞대 봤다(사본 둘).
  //     이제 두 자리 다 그 함수를 읽고 글자는 정본 한 곳(`FORAGE_RING`)에만 있다. 끔이면 그 둘 그대로(비트 동일).
  const CC6 = codeOf(fs.readFileSync(path.join(ROOT, 'server', 'chunk.js'), 'utf8'));
  ok(/const FORAGE_RING = Object\.freeze\(\['berry_bush', 'herb'\]\);/.test(CC6) && /function forageKinds\(\) \{\s*if \(!WILD\.ON\(\)\) return FORAGE_RING;/.test(CC6),
    '⑥ ★★[T462] 군락 종 집합의 정본이 **하나**다 — `chunk.js forageKinds`(끔 = 덤불·풀 그 둘 · 켬이면 야생 군락 종이 든다)');
  const VC = codeOf(VSRC);
  ok(!/berry_bush: 1, herb: 1/.test(ZC) && /const \{ forageKinds: _forageKinds \} = require\('\.\/chunk'\);/.test(ZC) && /const a = _forageKinds\(\);/.test(ZC)
    && !/forager: \['berry_bush', 'herb'\]/.test(VC) && /get forager\(\) \{[^}]*C\.forageKinds\(\)/.test(VC),
    '⑥ ★★존 `_T347_TYPES` 와 생활층 `JOB_RES.forager` 가 **그 함수를 읽는다** — 글자 사본 0(종전 두 벌)');
  const CH6 = require(path.join(ROOT, 'server', 'chunk.js'));
  const _w6 = process.env.T450_WILD_GROVES; process.env.T450_WILD_GROVES = '0';   // ★[T2206 켬 기본] 끔 팔 = '0'(지우면 켬)
  const off6 = CH6.forageKinds();
  if (_w6 != null) process.env.T450_WILD_GROVES = _w6; else delete process.env.T450_WILD_GROVES;
  ok(off6 === CH6.FORAGE_RING && off6.join('|') === 'berry_bush|herb',
    '⑥ ★끔 — 그 집합이 **종전 두 글자 그대로**다(덤불·풀 · 같은 차례)', off6.join('·'));
  // 기능 — 색인이 실제로 군락을 찾고, 딴 뒤 하나 줄고, 장부에 남는다
  const chunk = require(path.join(ROOT, 'server', 'chunk.js'));
  const terr = require(path.join(ROOT, 'server', 'terrain.js'));
  const { ZONES } = require(path.join(ROOT, 'server', 'zone-config.js'));
  if (terr.setZonesMeta) terr.setZonesMeta(ZONES);
  const ZID = 'hanbando';
  const gv = ((terr.ZONE_TERRAIN && terr.ZONE_TERRAIN[ZID] && terr.ZONE_TERRAIN[ZID].groves) || []);
  ok(gv.length > 0, '⑥ [상황] 지형이 군락 데이터를 갖고 있다(`groves`)', `${gv.length}개`);
  let hit = null;
  for (const g of gv.slice(0, 40)) {
    if (!g || !g.center) continue;
    const cx = Math.floor(g.center[0] / 32), cy = Math.floor(g.center[1] / 32);
    for (let dy = -4; dy <= 4 && !hit; dy++) for (let dx = -4; dx <= 4 && !hit; dx++) {
      let a = [];
      try { a = chunk.resourcesAtCell(ZID, cx + dx, cy + dy, { biome: ZONES[ZID].biome, chunkSize: 512 }) || []; } catch (e) { a = []; }
      const e0 = a.find((r) => r.type === 'berry_bush' || r.type === 'herb');
      if (e0) hit = { cx: cx + dx, cy: cy + dy, e: e0, n: a.filter((r) => r.type === 'berry_bush' || r.type === 'herb').length };
    }
    if (hit) break;
  }
  ok(!!hit, '⑥ [상황] 색인이 군락 개체 하나를 찾았다', hit ? `${hit.cx},${hit.cy} · ${hit.e.seedKey} · ${hit.e.type}` : '못 찾았다');
  if (hit) {
    const opt = { biome: ZONES[ZID].biome, chunkSize: 512 };
    const hs = new Set([hit.e.seedKey]);
    const after = (chunk.resourcesAtCell(ZID, hit.cx, hit.cy, Object.assign({ harvestedSet: hs, gameDay: 10 }, opt)) || [])
      .filter((r) => r.type === 'berry_bush' || r.type === 'herb').length;
    ok(after === hit.n - 1, '⑥ ★★ⓔ 딴 개체는 **세계에서 없어진다**(장부를 넘기면 색인이 하나 덜 낸다)', `${hit.n} → ${after}`);
    const back = (chunk.resourcesAtCell(ZID, hit.cx, hit.cy, opt) || [])
      .filter((r) => r.type === 'berry_bush' || r.type === 'herb').length;
    ok(back === hit.n, '⑥ ★★ⓔ 장부에서 지우면 **같은 자리에 다시 선다**(T341 `t341Unharvest` 가 그 문)', `${back}개`);
    const a1 = JSON.stringify((chunk.resourcesAtCell(ZID, hit.cx, hit.cy, opt) || []).map((r) => r.seedKey));
    const a2 = JSON.stringify((chunk.resourcesAtCell(ZID, hit.cx, hit.cy, opt) || []).map((r) => r.seedKey));
    ok(a1 === a2, '⑥ ★★ⓐ 같은 씨면 **같은 답**이다(관측자와 무관 · 결정론 · 주사위 0)');
  }
}

// ── ⑦ 주사위 0 — 야생 채종이 자리로 정해진다 ────────────────────────────────────
console.log('\n⑦ 주사위 0 — 덤불 씨앗이 뽑기가 아니다 (T347 결함 수정)');
{
  const ZC = codeOf(ZSRC);
  const loot = ZC.match(/function lootOfResource\(r, ctx\)[\s\S]*?\n\}/)[0];
  //   ★잰 범위는 **채집꾼이 닿는 갈래**다(`JOB_RES.forager` = 덤불·풀). 표 전체가 아니다 —
  //     `meteorite` 에 아직 `Math.random` 이 하나 남아 있고(운철 낱개), 그건 **광부 카드(#43·#47)의 것**이다.
  //     여기서 고치면 플레이어 채광 산출이 같이 바뀐다 ⇒ 보고 §회부로 올린다(범위 밖을 몰래 건드리지 않는다).
  const bushBlk = loot.slice(loot.indexOf("t === 'berry_bush'"), loot.indexOf("t === 'ore'"));
  ok(!/Math\.random\(\)/.test(bushBlk),
    '⑦ ★★★채집꾼이 닿는 갈래(덤불·풀)에 **`Math.random` 이 하나도 없다**(캐논 "같은 씨로 같은 결과" · 설계 §3)');
  ok(!/Math\.random/.test(loot),
    '⑦ 표에 남은 주사위 0 — 운철 낱개도 T350 이 씨 흐름으로 바꿨다(PM 착지 09-22 · 종전 "운철 하나 남음" 단정을 뒤집음)');
  ok(/_gidHash\(`seedberry:\$\{Math\.round\(r\.x\)\}:\$\{Math\.round\(r\.y\)\}`\)/.test(ZC),
    '⑦ ★그 자리를 **자리 해시**가 정한다(`_gidHash` — T124 도토리가 쓴 정본 · 사본 0)');
  ok(/< 0\.3\) l\.seed_berry = 1;/.test(ZC),
    '⑦ ★비율 `0.3` 은 **종전 그 수 그대로**다(새 수 0) · 품목도 `seed_berry` 그대로(NPC 밭 게이트 보존)');
  ok(/{ day: zoneGameDay\(\) }/.test(ZC),
    '⑦ ★행위 갈래는 `{ day }` 를 넘긴다 — 계절 채종이 `Crops.wildSeedAt` 정본을 지난다');
  // 자명 통과 금지 — 표에 랜덤을 되살린 판을 만들면 문다
  const mut = bushBlk.replace('l.seed_berry = 1;', 'if (Math.random() < 1) l.seed_berry = 1;');
  ok(/Math\.random\(\)/.test(mut), '⑦ [자명 통과 금지] 덤불 갈래에 랜덤을 되살린 판을 만들면 이 검사가 **문다**');
}

// ── ⑧ 끄면 비트 동일 — 새 줄이 전부 손잡이 뒤 ─────────────────────────────────
console.log('\n⑧ 끄면 비트 동일 — 새 줄이 전부 손잡이 뒤에 있다');
{
  const C = codeOf(SRC), VC = codeOf(VSRC);
  ok(/function forageToGranary\(v, item, units\) \{\n\s*if \(!T347_FORAGE_ACT/.test(C),
    '⑧ ★곳간 입구 첫 줄이 손잡이다');
  ok(/function forageActOn\(v\) \{ return !!\(T347_FORAGE_ACT &&/.test(C),
    '⑧ ★게이트 첫 항이 손잡이다');
  ok(/if \(vil\.econ && _lifeEcon\(\)\.T347_FORAGE_ACT\) \{/.test(VC),
    '⑧ ★생활층 하루 경계 절이 **손잡이 뒤**에 있다');
  ok(/if \(!forageActOn\(v\)\) return null;\n|if \(!forageActOn\(v\)\) return null;/.test(C) || /if \(!forageActOn\(v\)\) return null;/.test(C),
    '⑧ ★걷는 목록도 게이트 뒤다(끈 판에서 `null`)');
  ok(/const _needK = \(vil\._t347K == null\) && _lifeEcon\(\)\.T347_FORAGE_ACT/.test(VC),
    '⑧ ★군락 스캔의 `K` 도 손잡이 뒤다 — 끈 판은 셀 스캔을 **한 번도 안 한다**');
  ok(/function foragePerf\(\) \{\n\s*if \(!_lifeEcon\(\)\.T347_FORAGE_ACT\) return null;/.test(VC),
    '⑧ ★`/perf` 채집 절도 끈 판에서 `null`');
}

// ── ⑨ 안 만진 것 — T345(이동 루프)·T346·T329 · 어부·나무꾼 값 ─────────────────────
console.log('\n⑨ 안 만진 것 — T345 이동 루프 · 어부·나무꾼');
{
  const VC = codeOf(VSRC), ZC = codeOf(ZSRC);
  //   ★걷기 술어는 **`server/zone.js`** 에 산다(생활층이 아니다) — 거기 T347 항이 없어야 한다.
  const walk = (ZC.match(/function _t316WalkAlways\(npc\)[\s\S]*?\n\}/) || [''])[0];
  ok(walk.length > 0 && /T312_FISH_ACT/.test(walk) && walk.includes("(_t316Econ.T347_FORAGE_ACT && npc.simJob === 'forager')") && walk.includes("(_t316Econ.T325_WOOD_ACT && npc.simJob === 'lumberjack')"),
    '⑨ T1180 채집·벌목 단독 켬도 같은 관측자 없는 이동 문을 연다');
  ok(/function _t312Take\(vil, day, key, want\)/.test(VC) && /fishBudgetPerCell/.test(VC),
    '⑨ 어부도 기존 예산 정본을 읽는다(마을 총량 · 실제 한 마리 계약은 새 자가 검증)');
  ok(/function _t341TripsPerDay\(vil, distPx, unitsPerTree\)/.test(VC),
    '⑨ ★나무꾼의 걸음 유도를 **그대로 쓴다**(사본 0 · 채집이 같은 함수를 부른다)');
  ok(/const _trips = _t341TripsPerDay\(vil, Math\.sqrt\(_bd\), _w\);/.test((VC.match(/T347_FORAGE_ACT\) \{[\s\S]*?\n  \}/)[0] + (VC.match(/function _lifeForageBatch\([^)]*\) \{[\s\S]*?\n\}/) || [''])[0])),
    '⑨ ★★채집 하루 한도가 **그 함수**에서 나온다(걸음·낮 길이·짐 — 새 수 0)');
  ok(!/_t329|T346_/.test((VC.match(/T347_FORAGE_ACT\) \{[\s\S]*?\n  \}/)[0] + (VC.match(/function _lifeForageBatch\([^)]*\) \{[\s\S]*?\n\}/) || [''])[0])),
    '⑨ 그 절이 T329·T346 을 안 건드린다');
}

// ── ⑩ ⓖ 걷는 목록이 유도값인가 — 하네스가 목록을 다시 계산해 대조한다 ─────────────
console.log('\n⑩ ⓖ 걷는 목록 — 실체가 대는 품목 ∩ 수식 믹스 (하네스에 표 0)');
{
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  const V = require(path.join(ROOT, 'server', 'villages.js'));
  const mix = Object.keys(E.foragerYieldsFor({ land: { fertility: 1, wood: 1, stone: 1 } }));
  ok(mix.length === 10, '⑩ [상황] 채집 믹스 품목 수', `${mix.length}종 · ${mix.join('·')}`);
  // 실체가 대는 품목 — 존 전리품 표에서 **읽어서** 센다(옮겨 적지 않는다)
  const ZC = codeOf(ZSRC);
  // ★[T372] 덤불 `berry` 의 양이 **이름을 갖게 됐다**(`BUSH_BERRY_N`) — 군락 종 넷의 전리품 양이
  //   그 한 칸을 읽기 때문이다(두 자리가 갈릴 수 없게). 그래서 이 자는 **이름을 지나 수를 읽는다**:
  //   수를 여기 옮겨 적지 않는다는 이 절의 뜻은 그대로다.
  const bushN = (ZC.match(/const BUSH_BERRY_N = (\d+);/) || [])[1];
  const bush = (ZC.match(/const l = \{ berry: BUSH_BERRY_N, fiber: 1, twig: 1 \};/) || [])[0];
  ok(!!bush && bushN === '2', '⑩ [상황] 덤불 전리품이 존 정본에 있다(`berry 2 · fiber 1 · twig 1`)',
     `BUSH_BERRY_N=${bushN}`);
  ok(/const gk = GROVE_KINDS\[t\];[\s\S]{0,120}\[gk\.item\]: BUSH_BERRY_N/.test(ZC),
     '⑩ ★[T372] 군락 종 넷은 그 **같은 칸**을 읽는다(양을 옮겨 적지 않았다)');
  ok(/if \(t === 'herb'\)\s*return \{ herb: 2 \};/.test(ZC), '⑩ [상황] 풀 전리품도 있다(`herb 2`)');
  const ent = ['berry', 'fiber', 'twig', 'herb'];
  //   ★[T458 · ★PM "실물이 정본"] 교집합은 **이름이 아니라 물건**이다 — 손 이름을 대응 정본(`PV_DEPOSIT_MAP`)으로 옮기되
  //     열량 정본(`kcal.js` kg당)이 같을 때만(같은 물건). 이름 교집합(T347)은 `twig`·`herb` 둘이었다.
  const M = V.playerVillageDepositMap();
  const KC = require(path.join(ROOT, 'server', 'kcal.js'));
  const same = (n) => { const m = M[n]; if (!m || m === n) return n; const a = KC.kcalPerKg(n), b = KC.kcalPerKg(m); return (a > 0 && a === b) ? m : n; };
  const byName = mix.filter((k) => ent.includes(k)).sort();
  const want = mix.filter((k) => ent.some((n) => same(n) === k)).sort();
  ok(want.join('|') === 'fruit|herb|twig' && byName.join('|') === 'herb|twig', '⑩ ★★교집합(물건)이 **`fruit`·`twig`·`herb` 셋**이다 — 이름으로만 잡으면 `twig`·`herb` 둘(T347 · T458 전)', `물건 ${want.join('·')} · 이름 ${byName.join('·')}`);
  ok(!ent.some((k) => k === 'berry' && mix.includes('berry')),
    '⑩ ★`berry` 는 믹스에 **없다** — econ 은 그것을 `fruit` 이라 부른다(★T458: 같은 물건 한 줄로 걷는다 · 새 이름 0)');
  ok(M.berry === 'fruit', '⑩ ★그 동의어가 **이미 정본에 있다**(`PV_DEPOSIT_MAP` 첫 줄 — T302/T328 문법)', `berry → ${M.berry}`);
  ok(M.fiber === undefined, '⑩ ★`fiber` 는 econ 재화가 **아니다**(그 표에도 없다 — 걷을 것이 없다)');
  // 정본이 내는 목록과 위 유도가 같은가
  const got = V._t347ActItems();
  ok(got === null || JSON.stringify(got.slice().sort()) === JSON.stringify(want),
    '⑩ ★★정본이 내는 목록 = 위에서 다시 계산한 교집합(끈 판·deps 없으면 `null`)', got === null ? 'null(끈 판)' : got.join('·'));
}

// ── ⑪ ⓔ 재생 — 로지스틱이 채집에도 그대로 선다 ──────────────────────────────────
console.log('\n⑪ ⓔ 재생 — `r = 4h/K` 가 채집에도 선다');
{
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  const K = 190, w = 2, F = 16.0136, h = F / w;
  const r = E.forageRegrowR({ _forageOutLast: F }, K, w);
  ok(Math.abs(E.forageRegrowPerDay(K / 2, K, r) - h) < 1e-9,
    '⑪ ★★★N=K/2 에서 재생 = **수식 하루 합 그 자체**(MSY 역산이 선다)',
    `${E.forageRegrowPerDay(K / 2, K, r).toFixed(6)} = ${h.toFixed(6)}`);
  ok(E.forageRegrowPerDay(K, K, r) === 0, '⑪ ★군락이 가득이면 재생 **0**(로지스틱)');
  ok(E.forageRegrowPerDay(K - 1, K, r) + (K - 1) <= K + 1e-9, '⑪ ★교란 전 수(`K`)를 **안 넘는다**');
  ok(E.forageRegrowR({ _forageOutLast: F }, 0, w) === 0 && E.forageRegrowR({ _forageOutLast: 0 }, K, w) === 0,
    '⑪ 군락이 없거나 수식이 0 이면 재생도 0(0 으로 안 나눈다)');
  ok(E.forageRegrowPerDay(95, 190, r) === E.woodRegrowPerDay(95, 190, r),
    '⑪ ★★나무와 **같은 값**을 낸다(같은 함수라서 — 사본 0 의 실측)');
  // ⓕ 30일 창 모형 — 한도가 MSY 를 넘으면 군락이 줄고, 근처면 수렴한다(수는 전부 정본에서)
  const msy = F / w;
  for (const cap of [1, 2, 3, 6]) {
    let N = K, took = 0;
    for (let d = 0; d < 30; d++) { const c = Math.min(cap, N); N -= c; took += c; N += E.forageRegrowPerDay(N, K, r); }
    ok(took > 0, `⑪ ⓕ 하루 한도 ${cap}개 → 30일 합 ${(took * w).toFixed(0)}단 / 수식 ${(30 * F).toFixed(0)}단 = ${(100 * took * w / (30 * F)).toFixed(0)}% · 남은 군락 ${N.toFixed(1)}/${K}`);
  }
  let Nb = K, tb = 0;
  for (let d = 0; d < 30; d++) { const c = Math.min(Math.ceil(msy), Nb); Nb -= c; tb += c; Nb += E.forageRegrowPerDay(Nb, K, r); }
  ok(tb * w >= 30 * F * 0.5, '⑪ ★한도를 MSY 근처로 두면 30일 합이 수식의 절반을 넘는다(수렴 쪽)', `${(100 * tb * w / (30 * F)).toFixed(0)}%`);
  let Nc = K, tc = 0;
  for (let d = 0; d < 30; d++) { const c = Math.min(12, Nc); Nc -= c; tc += c; Nc += E.forageRegrowPerDay(Nc, K, r); }
  ok(Nc < K * 0.5, '⑪ ★★한도가 MSY 를 크게 넘으면 **군락이 준다**(30일 뒤 교란 전의 절반 아래)', `${Nc.toFixed(1)}/${K}`);
}

// ── ⑪b 관측 함수가 서로 섞이지 않았나 — 두 `return` 이 같은 꼬리를 쓴다(내가 한 번 틀렸다)
console.log('\n⑪b 관측 함수 — 나무와 채집이 안 섞였다');
{
  const VC = codeOf(VSRC);
  const wp = (VC.match(/function woodPerf\(\)[\s\S]*?\n\}/) || [''])[0];
  const fp = (VC.match(/function foragePerf\(\)[\s\S]*?\n\}/) || [''])[0];
  ok(wp.length > 0 && fp.length > 0, '⑪b [상황] 두 관측 함수가 다 있다');
  //   ★자기신고: `formulaActPerDay` 를 처음엔 **`woodPerf` 에** 넣었다(두 함수의 `return` 꼬리가 같아서
  //     치환이 앞엣것을 물었다). 켠 팔에서 `ReferenceError` 가 났을 자리다 — 손잡이가 꺼져 있어 안 보였다.
  ok(!/formulaAct/.test(wp), '⑪b ★★`woodPerf` 에 채집 칸(`formulaAct`)이 **없다**(그 함수의 스코프에 없는 이름이다)');
  ok(/formulaActPerDay: \+formulaAct\.toFixed\(4\)/.test(fp) && /let [^;]*formulaAct = 0;/.test(fp),
    '⑪b ★★`foragePerf` 는 선언과 사용이 **같은 스코프**에 있다(등가의 분모 = 걷은 몫)');
  for (const [n, body] of [['woodPerf', wp], ['foragePerf', fp]]) {
    const used = new Set((body.match(/\b(formula|formulaAll|formulaAct|deliv|cells|popAll)\b/g) || []));
    const declared = new Set((body.match(/let ([^;]+);/g) || []).join(' ').match(/\b\w+\b/g) || []);
    const bad = [...used].filter((v) => !declared.has(v));
    ok(bad.length === 0, `⑪b ★\`${n}\` 이 쓰는 누적 변수는 전부 **그 함수가 선언한 것**이다`, bad.join(',') || '0개');
  }
}

// ── ⑬ [T359] 군락은 지형의 것 — ⓐ 간격이 유도값 ⓑ 켬/끔 ⓒ 링과 겹침 0 ────────────────
console.log('\n⑬ [T359] 군락 지형 생성 (#58 ⓐ′ · 손잡이 기본 끔)');
{
  const CH = require(path.join(ROOT, 'server', 'chunk.js'));
  const F2 = require(path.join(ROOT, 'server', 'forage.js'));
  const ZC = codeOf(fs.readFileSync(path.join(ROOT, 'server', 'chunk.js'), 'utf8'));
  ok(typeof CH.GROVE === 'object' && CH.GROVE.ON() === false,
    '⑬ ★★손잡이 `T359_GROVE_TERRAIN` 이 **기본 끔**이다(켜기는 재민)');
  ok(/if \(GROVE\.ON\(\)\) \{/.test(ZC),
    '⑬ ★군락 갈래 전체가 **손잡이 뒤**에 있다 — 끄면 한 번도 안 돈다(청크 산출 비트 동일)');
  // ⓐ 간격이 **유도값**인가 — T357 앵커에서 다시 계산해 상수와 맞댄다(하네스에 새 수 0)
  const CELL = F2.CFG.CELL_PX, R = Math.ceil(64 * F2.CFG.WALK_SEC / CELL);
  ok(R === 30 && CELL === 32,
    'ⓐ 생활권 자 = 채집 반경(걸음 64 × 도보 초 ÷ 셀)', `${R}셀 · ${R * CELL}px`);
  //   ★앵커는 **셀당 밀도의 중앙값** 둘이다(카드 ①의 그 방법: 마을마다 `K ÷ 셀` 을 내고 중앙값 하나).
  //     실측(보고/T359 §1 · 계측기 `t359-grove-density.js`): 숲 10곳 **0.309525** · 초지·물가 35곳 **0.088724**.
  //     간격 = 셀 ÷ √밀도 ⇒ 정수 반올림이 `GROVE.SP_*` 와 **정확히** 같아야 한다(하네스에 간격 수 0).
  const spOf = (dens) => CELL / Math.sqrt(dens);
  const bush = spOf(0.309525), herb = spOf(0.088724);
  ok(Math.round(bush) === CH.GROVE.SP_BUSH,
    'ⓐ ★★덤불 간격이 **유도값**이다(숲 마을 밀도 중앙값에서 다시 계산)', `${bush.toFixed(1)} → ${Math.round(bush)} = ${CH.GROVE.SP_BUSH}`);
  ok(Math.round(herb) === CH.GROVE.SP_HERB,
    'ⓐ ★★풀 간격도 유도값이다(초지·물가 밀도 중앙값)', `${herb.toFixed(1)} → ${Math.round(herb)} = ${CH.GROVE.SP_HERB}`);
  ok(CH.GROVE.SP_BUSH < 60 && CH.GROVE.SP_HERB > 96,
    'ⓐ ★그 둘이 나무 간격 띠(60~96px)의 **아래·위**다 — 덤불은 숲만큼 촘촘, 풀은 더 듬성',
    `${CH.GROVE.SP_BUSH} / ${CH.GROVE.SP_HERB}`);
  ok(/if \(G\.forest \? !\(fm > FOREST_MIN_COV\) : \(fm > FOREST_MIN_COV\)\) continue;/.test(ZC),
    'ⓐ ★★지형을 가르는 문턱이 **숲 그리드의 그 문턱 하나**다(새 문턱 0 · `FOREST_MIN_COV`)');
  ok(/GAP: FOREST_GAP,/.test(ZC), 'ⓐ 빈자리 비율도 숲 그리드의 그 수다(사본 0)');
  ok(!/SP_BUSH: \d+[\s\S]{0,40}Math\.|forestSpacing\(fCov\)[\s\S]{0,20}GROVE/.test(ZC),
    'ⓐ 군락 간격이 나무 간격식을 덮어쓰지 않는다(둘은 따로 산다)');
  // ⓑ 켬 판 군락 > 0 · 끔 판 = 0 (청크 갈래만)
  const vs = require(path.join(ROOT, 'server', 'terrain.js'));
  const { ZONES } = require(path.join(ROOT, 'server', 'zone-config.js'));
  if (vs.setZonesMeta) vs.setZonesMeta(ZONES);
  const one = (vs.getZoneVillages('hanbando') || [])[0];
  ok(!!one, 'ⓑ [상황] 마을 하나를 잡았다', one ? one.name : '못 잡았다');
  if (one) {
    const cx = Math.floor(one.x / 512), cy = Math.floor(one.y / 512);
    const cnt = (env) => {
      const js = `const {ZONES}=require(${JSON.stringify(path.join(ROOT, 'server', 'zone-config.js'))});`
        + `const T=require(${JSON.stringify(path.join(ROOT, 'server', 'terrain.js'))});if(T.setZonesMeta)T.setZonesMeta(ZONES);`
        + `const CH=require(${JSON.stringify(path.join(ROOT, 'server', 'chunk.js'))});`
        + `const a=CH.generateChunkResources('hanbando',ZONES['hanbando'].biome,${cx},${cy},512)||[];`
        + `console.log(JSON.stringify({g:a.filter(r=>/_g[bh]\\d/.test(r.seedKey||'')).length,n:a.length}))`;
      return probe(env, js);
    };
    const off = cnt({}), on = cnt({ T359_GROVE_TERRAIN: '1' });
    ok(off.g === 0, 'ⓑ ★★끔 판 청크에 지형 군락이 **0** 이다', String(off.g));
    ok(on.g > 0, 'ⓑ ★★켬 판엔 **난다**', String(on.g));
    ok(on.n === off.n + on.g, 'ⓑ ★늘어난 개체가 **정확히 군락 수만큼**이다(다른 종이 안 움직였다)',
      `${off.n} + ${on.g} = ${on.n}`);
  }
  // ⓒ 링 군락과 겹침 0 — 정본 무접촉 + 자리 회피
  ok(/const _inRing = \(x, y\) =>/.test(ZC) && /if \(_inRing\(x, y\)\) continue;/.test(ZC),
    'ⓒ ★★링 군락 자리를 **비켜 준다**(링이 먼저 심은 자리가 정본 · `groves` 무접촉)');
  ok(!/t\.groves\s*=|\.groves\.push/.test(ZC),
    'ⓒ ★이 갈래가 링 군락 데이터를 **쓰지 않는다**(읽기만)');
  ok(/`\$\{cx\}_\$\{cy\}_\$\{G\.tag\}\$\{gx\}_\$\{gy\}`/.test(ZC),
    'ⓒ 씨 키가 숲(`ft`)·링(`gv`)과 안 겹친다(`gb`·`gh`)');
  ok(/const st2 = _stage\(seedKey, G\.type, null\);/.test(ZC),
    'ⓒ ★재생 회계가 **같은 함수**다(`_stage` — T122 덤불 1년 · 풀 반년 · 사본 0)');
}

// ── ⑭ [T374] 채취는 수요가 멈춘다 — ⓐ D 에 닿으면 그날 0 ⓑ D=0 마을 0 ⓒ 나무·물고기 같은 규칙 ──
console.log('\n⑭ [T374] 수요 멈춤 (★[T544 추신 ⓐ] 손잡이 기본 켬 · 되돌림 `=0`)');
{
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  const C = codeOf(SRC), VC = codeOf(VSRC);
  //   ★[T544 추신 ⓐ · 재민 #94] 기본 켬 — 키를 지워(`undefined`) 기본을 재고 `'0'` 으로 끈다(빈 문자열은 켬 — T510 `T495_PARTIAL_PICK` 과 같은 규약).
  //     하네스 자신이 부른 econ(`E`)은 바깥 env 를 따르므로 여기서는 자식에서 잰다(바깥 env 가 새지 않게).
  const d74 = probe({ T374_DEMAND_STOP: undefined }, `const E=require(${EP}); console.log(JSON.stringify({ on:E.T374_DEMAND_STOP }))`);
  const e74 = probe({ T374_DEMAND_STOP: '' }, `const E=require(${EP}); console.log(JSON.stringify({ on:E.T374_DEMAND_STOP }))`);
  const o74 = probe({ T374_DEMAND_STOP: '0' }, `const E=require(${EP}); console.log(JSON.stringify({ on:E.T374_DEMAND_STOP, inf:String(E.actDemandLeft({}, 10, '_x')), cap:E.actDemandCap({}, 99, 10, '_x') }))`);
  ok(d74.on === true && e74.on === true && o74.on === false && /const T374_DEMAND_STOP = process\.env\.T374_DEMAND_STOP !== '0';/.test(C),
    '⑭ ★★손잡이 `T374_DEMAND_STOP` 이 **기본 켬**이다(★[T544 추신 ⓐ] · 빈 문자열도 켬 · `0` 만 끔)', `기본 ${d74.on} · '' ${e74.on} · '0' ${o74.on}`);
  ok(o74.inf === 'Infinity' && o74.cap === 99,
    '⑭ ★끄면(`=0`) 자르는 문이 **아예 없다**(`Infinity` · 끈 팔 비트 동일)', `${o74.inf} · ${o74.cap}`);
  ok(/if \(!T374_DEMAND_STOP\) return Infinity;/.test(C),
    '⑭ ★그 폴백이 함수 **첫 줄**이다(손잡이 뒤에 전부)');
  //   ★상한이 **정본 관측 칸**인가 — 지어낸 수가 없어야 한다
  const dbody = (C.match(/function actDemandLeft\(v, D, todayKey, held\)[\s\S]*?\n\}/) || [''])[0];
  ok(dbody.length > 0, '⑭ 수요 몸통이 **하나**다(`actDemandLeft(v, D, todayKey, held)`)');
  const lits = (dbody.match(/\b\d+(\.\d+)?\b/g) || []).filter((x) => x !== '0');
  ok(lits.length === 0, '⑭ ★★그 식에 **지어낸 수가 없다** — 상한은 수식이 그날 내겠다고 한 몫이다', lits.join(',') || '0개');
  ok(/_forageOutLast\) \|\| 0\) \* share, '_t347InflowToday'/.test(C)
    && /function woodShareD\(v\) \{ return \(\(v && \(T1135_FUEL_EQ \? v\._t1135Need : v\._woodOutLast\)\) \|\| 0\) \+ \(\(v && v\._t1207Need\) \|\| 0\); \}/.test(C) && /actDemandLeft\(v, woodShareD\(v\), '_t325InflowToday'/.test(C)   // ★[T1135] 나무 분자 = 한 함수(끔 = `_woodOutLast`) · ★[T1207] + 영토 말뚝 모자람(정본 칸 `_t1207Need` — 서버 생활층이 적는다 · 끔이면 칸이 없어 0)
    && /\(v && v\._fishOutLast\) \|\| 0, '_t312InflowToday'/.test(C),
    '⑭ ★★`D` 를 셋 다 **정본 칸**에서 읽는다(채집은 걷는 몫을 곱한다 · 새 수 0)');
  // ⓐ 기능 — D 에 닿으면 남은 수요가 0 이고, 곳간 입구가 더 안 받는다
  const on = probe({ T374_DEMAND_STOP: '1' }, `const E=require(${EP});
    const v={ storage:{}, treasury:{}, _forageOutLast:10, _t347MixShare:0.5, _t347InflowToday:0 };
    const a=E.actDemandLeft(v,5,'_t347InflowToday');
    v._t347InflowToday=3; const b=E.actDemandLeft(v,5,'_t347InflowToday');
    v._t347InflowToday=5; const c=E.actDemandLeft(v,5,'_t347InflowToday');
    const cap=E.actDemandCap({_t347InflowToday:3},99,5,'_t347InflowToday');
    const z=E.actDemandLeft({_t347InflowToday:0},0,'_t347InflowToday');
    console.log(JSON.stringify({a,b,c,cap,z,fd:E.forageDemandLeft(v)}))`);
  ok(on.a === 5 && on.b === 2 && on.c === 0,
    'ⓐ ★★오늘 넣은 만큼 남은 수요가 준다(5 → 2 → **0**)', `${on.a} → ${on.b} → ${on.c}`);
  ok(on.cap === 2, 'ⓐ ★★곳간 입구가 **남은 만큼만** 받는다(99 를 넣어도 2)', String(on.cap));
  ok(on.z === 0, 'ⓑ ★★`D` 가 0 인 마을은 남은 수요가 **0** 이다 ⇒ 안 딴다', String(on.z));
  ok(on.fd === 0, 'ⓑ ★채집 `D` 도 그 규칙이다(오늘치가 목표를 넘었다)', String(on.fd));
  // ⓐ' 손에 든 것 — 카드 ① "손에 든 것 + 오늘 곳간에 넣은 것이 D 에 닿으면"
  //   관측 갈래는 낮 내내 손에 쥐고 `_lifeDaily` 에 곳간에 넣는다 ⇒ 곳간만 보면 낮 동안 멈춤이 한 번도 안 선다.
  const hd = probe({ T374_DEMAND_STOP: '1' }, `const E=require(${EP});
    const v={ storage:{}, treasury:{}, _forageOutLast:10, _t347MixShare:0.5, _t347InflowToday:0, _woodOutLast:4, _t325InflowToday:1 };
    const a=E.actDemandLeft(v,5,'_t347InflowToday',2);
    v._t347InflowToday=3; const b=E.actDemandLeft(v,5,'_t347InflowToday',2);
    const c=E.actDemandLeft(v,5,'_t347InflowToday',99);
    const cap=E.actDemandCap({_t347InflowToday:3},99,5,'_t347InflowToday');
    v._t347InflowToday=0; const f=E.forageDemandLeft(v,1), f0=E.forageDemandLeft(v);
    const w=E.woodDemandLeft(v,3), w0=E.woodDemandLeft(v);
    console.log(JSON.stringify({a,b,c,cap,f,f0,w,w0}))`);
  ok(hd.a === 3 && hd.b === 0 && hd.c === 0,
    'ⓐ\' ★★손에 든 것도 **뺀다**(D 5 · 손 2 → 3 · 오늘 3 + 손 2 → **0** · 손이 넘치면 0)', `${hd.a} · ${hd.b} · ${hd.c}`);
  ok(hd.cap === 2, 'ⓐ\' ★곳간 입구는 손을 **안 뺀다** — 넣는 그것이 바로 그 손이다(두 번 빼면 손이 스스로를 막는다)', String(hd.cap));
  ok(hd.f === 4 && hd.f0 === 5 && hd.w === 0 && hd.w0 === 3,
    'ⓐ\' ★품목별 자리도 손을 넘긴다(채집 5 − 1 = 4 · 나무 4 − 1 − 3 = 0 · 안 넘기면 종전 값)', `${hd.f}/${hd.f0} · ${hd.w}/${hd.w0}`);
  ok(/function woodDemandLeft\(v, held\)/.test(C) && /function forageDemandLeft\(v, held\)/.test(C) && /function fishDemandLeft\(v, held\)/.test(C),
    'ⓐ\' ★세 자리가 **같은 인자**를 받는다(몸통 하나 · 사본 0)');
  // ⓐ 생활층 — 헤드리스 루프와 관측 갈래 둘 다 그 문을 본다
  ok(/if \(!\((?:\(_bodyFirstOn\('forager'\) \? _bodyFirstLeft\(vil, 'forager'\) : )?_lifeEcon\(\)\.forageDemandLeft\(vil\.econ\)\)? > 0\)\) \{ vil\._t347Dbg\.stop = 1; break; \}/.test(VC),   // ★[T1528] 켬 갈래 = 한 함수 `_bodyFirstLeft`(끔 = 옛 식 그대로)
    'ⓐ ★★헤드리스 채집 루프가 수요에서 **멈춘다**(그날 끝 · 손은 이미 비웠다 — 그래서 손을 안 넘긴다)');
  //   관측 갈래 — **퇴근**이다(농부의 "창 밖 = 오늘 휴무" 와 같은 한 줄). `return false` 가 아니다:
  //   레거시 폴스루는 `zone.js` ④ "가까운 자원 채집"이라 멈춤이 아니라 **아무 자원이나** 따는 것이다.
  const stopLine = "if (_t374Done(vil, job)) { _lifeGoHome(npc, '휴식'); return true; }";
  const iStop = VC.indexOf(stopLine), iJob = Math.max(VC.indexOf('const job = npc.simJob;'), VC.indexOf('const job = _t1422J || npc.simJob;')),   // ★[T1422] 켬 = 그날 남는 시간 직업(끔 = `npc.simJob` · 같은 자리)
       
        iT325 = VC.indexOf("if (job === 'lumberjack' && vil.econ && _lifeEcon().woodActOn(vil.econ)) {"),
        iLegacy = VC.indexOf("if (job === 'lumberjack' || job === 'miner' || job === 'forager') {");
  ok(iStop > 0 && iJob > 0 && iJob < iStop && iStop < iT325 && iT325 < iLegacy,
    'ⓐ ★★관측 갈래는 **퇴근**한다 — 직업 실작업 머리(배정 뒤 · 나무꾼·채집꾼 두 갈래 앞)에 한 줄', `${iJob} < ${iStop} < ${iT325} < ${iLegacy}`);
  ok(VC.split(stopLine).length === 2, 'ⓐ ★그 줄은 **한 자리**다(두 직업이 같은 줄 · 사본 0)');
  ok(!/DemandLeft\(vil\.econ[^)]*\) > 0\)\) return false;/.test(VC),
    'ⓐ ★★`return false`(레거시 폴스루 = `zone.js` ④ 가까운 자원 채집)로 **멈추지 않는다**');
  const doneBody = (VC.match(/function _t374Done\(vil, job\) \{[\s\S]*?\n\}/) || [''])[0];
  ok(/^function _t374Done\(vil, job\) \{\s*const E = _lifeEcon\(\);\s*if \(!E\.T374_DEMAND_STOP \|\| !vil \|\| !vil\.econ\) return false;/.test(doneBody),
    'ⓐ ★★손잡이가 **첫 줄**이다 — 끄면 손 합도 안 센다(비트 동일 · 비용 0)');
  ok(/job === 'forager' && E\.forageActOn\(vil\.econ\)\) return !\(E\.forageDemandLeft\(vil\.econ, _t374Held\(vil, _t347KeepOf\(vil\)\)\) > 0\);/.test(doneBody)   // ★[T475] 그 마을이 걷는 목록(없으면 세계 목록)
    && /job === 'lumberjack' && E\.woodActOn\(vil\.econ\)\) return !\(E\.woodDemandLeft\(vil\.econ, _t374Held\(vil, _T374_WOOD\)\) > 0\);/.test(doneBody),
    'ⓐ ★★행위 층이 켜진 마을·그 직업만 — 안 켜진 마을은 수식이 낸다(무접촉) · 손을 넘긴다');
  const heldBody = (VC.match(/function _t374Held\(vil, items\) \{[\s\S]*?\n\}/) || [''])[0];
  ok(/for \(const pid of \(vil\.npcPids \|\| \[\]\)\)/.test(heldBody) && /state\.deps\.players/.test(heldBody) && !/inventory\[[^\]]*\] *=[^=]/.test(heldBody),
    'ⓐ ★손은 **곳간 다리가 비울 그 손**이다(같은 사람 목록 `vil.npcPids` · 세기만 — 쓰기 0)');
  //   [자명 통과 금지] 문자열이 아니라 **정본 함수 그대로**를 돌린다(`__labProbe._t374Probe` · 최소 주입구 하나).
  //   ⚠`94db6dd8` 의 `return false` 는 문자열 핀을 통과했다 — 그래서 여기서는 판정을 **실제로** 부른다.
  const VP = JSON.stringify(path.join(ROOT, 'server', 'villages.js'));
  const obs = probe({ T374_DEMAND_STOP: '1', T347_FORAGE_ACT: '1', T325_WOOD_ACT: '1' }, `const V=require(${VP}); const P=V.__labProbe._t374Probe;
    const pl=new Map([[1,{inventory:{wood:3,herb:1}}],[2,{inventory:{wood:2,twig:2}}],[3,{inventory:{}}]]);
    P.setDeps({ players: pl, t347LootOf: () => ({ herb: 2, twig: 1, fiber: 1 }) });
    const vil={ npcPids:[1,2,3], econ:{ storage:{}, _t325Cells:3, _woodOutLast:10, _t325InflowToday:4, _t347Cells:2, _forageOutLast:20, _t347MixShare:0.5, _t347InflowToday:4 } };
    const hw=P.held(vil,['wood']); const d1=P.done(vil,'lumberjack'); pl.get(3).inventory.wood=1; const d2=P.done(vil,'lumberjack');
    const items=V._t347ActItems(); const hf=P.held(vil, items); const f1=P.done(vil,'forager'); vil.econ._t347InflowToday=7; const f2=P.done(vil,'forager');
    const nonAct={ npcPids:[1,2,3], econ:{ storage:{}, _t325Cells:0, _woodOutLast:0, _t347Cells:0, _forageOutLast:20 } };
    console.log(JSON.stringify({hw,d1,d2,items,hf,f1,f2,n1:P.done(nonAct,'lumberjack'),n2:P.done(nonAct,'forager'),m:P.done(vil,'miner')}))`);
  ok(obs.hw === 5 && obs.d1 === false && obs.d2 === true,
    'ⓐ ★★[실행] 나무꾼 — D 10 · 오늘 4 · 손 5 ⇒ 1 남아 **일한다** · 손 6 ⇒ 0 ⇒ **퇴근**', `손 ${obs.hw} · ${obs.d1} → ${obs.d2}`);
  ok(obs.hf === 3 && obs.f1 === false && obs.f2 === true,
    'ⓐ ★★[실행] 채집꾼 — D 20×0.5 · 손은 **걷는 품목만**(herb 1 + twig 2 = 3 · 나무·fiber 안 셈) ⇒ 오늘 4 → 일한다 · 오늘 7 → **퇴근**',
    `손 ${obs.hf}(${(obs.items || []).join('·')}) · ${obs.f1} → ${obs.f2}`);
  ok(obs.n1 === false && obs.n2 === false && obs.m === false,
    'ⓐ ★★[실행] 행위 층이 **안 켜진 마을**(셀 0 · D 0)은 안 막는다 · 광부도 무관 — `94db6dd8` 의 자리 결함이 없다');
  const obsOff = probe({ T347_FORAGE_ACT: '1', T325_WOOD_ACT: '1', T374_DEMAND_STOP: '0' }, `const V=require(${VP}); const P=V.__labProbe._t374Probe;
    let calls=0; P.setDeps({ players: { get: () => { calls++; return { inventory: { wood: 99 } }; } } });
    const vil={ npcPids:[1,2,3], econ:{ storage:{}, _t325Cells:3, _woodOutLast:1, _t325InflowToday:4 } };
    console.log(JSON.stringify({ d: P.done(vil,'lumberjack'), calls }))`);
  ok(obsOff.d === false && obsOff.calls === 0,
    'ⓐ ★★[실행] 손잡이 끔 — 넘쳐도 **안 막고**, 손을 **한 명도 안 센다**(비트 동일 · 비용 0)', `${obsOff.d} · 센 사람 ${obsOff.calls}`);
  //   [실행 · 정본 `npcLifeTick` 그대로] 그 판정이 **제자리에서** 퇴근으로 이어지는가 — 낮(위상 0.4) · 반일 아님 · 과업 없음.
  //   ⚠나무 셀 스캔(`_t325Cells`)은 deps 에 나무가 없으면 0 으로 다시 센다(그게 정본 — 갈 자리가 없는 마을은 행위 마을이 아니다).
  //     그래서 둘째 판 앞에 셀 수를 되돌린다(스캔 규약을 시험하는 것이 아니다).
  const lifeJs = `const V=require(${VP}); const P=V.__labProbe; const pl=new Map(); const H={x:1000,y:1000};
    const mk=(pid,job,inv)=>({pid,simJob:job,simVillageId:1,x:3000,y:3000,hp:100,maxHp:100,npcHomeX:H.x,npcHomeY:H.y,inventory:inv||{},simLonOff:0});
    const f=mk(11,'forager',{herb:1}), l=mk(12,'lumberjack',{wood:2}), m=mk(13,'miner',{}); for (const n of [f,l,m]) pl.set(n.pid,n);
    const vil={dbId:1,ccx:10,ccy:10,npcPids:[11,12,13],_terrSet:new Set(['10,10']),_farmSet:new Set(),_claim:new Set(),_cropClaim:new Set(),_clearCrew:0,_buildCrew:0,
      econ:{storage:{},_t347Cells:2,_forageOutLast:20,_t347MixShare:0.5,_t347InflowToday:0,_t325Cells:3,_woodOutLast:10,_t325InflowToday:0,_idleFrac:0}};
    P._memberProbe.setup({},[vil]); P._t374Probe.setDeps({players:pl,worldPhase:()=>0.4,dayPhaseRatio:0.7,t347LootOf:()=>({herb:2,twig:1})});
    const run=(n)=>{ n.targetX=null; n.targetY=null; n._lifeAct=null; const r=V.npcLifeTick(n,1e6); return (r===true && n.targetX===H.x && n.targetY===H.y) ? (n._lifeAct||'?') : ''; };
    const A=[run(f),run(l),run(m)];
    vil.econ._t347InflowToday=9; vil.econ._t325InflowToday=8; vil.econ._t325Cells=3;
    const B=[run(f),run(l),run(m)];
    f.inventory.herb=0; const C=run(f);
    console.log(JSON.stringify({A,B,C}))`;
  const lifeOn = probe({ T374_DEMAND_STOP: '1', T347_FORAGE_ACT: '1', T325_WOOD_ACT: '1' }, lifeJs);
  const lifeOff = probe({ T347_FORAGE_ACT: '1', T325_WOOD_ACT: '1', T374_DEMAND_STOP: '0' }, lifeJs);   // ★[T544 추신 ⓐ] 끔 = `'0'`
  ok(lifeOn.A.join('|') === '||' && lifeOn.B[0] === '귀가' && lifeOn.B[1] === '귀가' && lifeOn.B[2] === '',
    'ⓐ ★★★[실행 · 정본 `npcLifeTick`] 수요가 남으면 일터 · **차면 채집꾼·나무꾼이 집으로 간다**(목표 = 집 · 라벨 `귀가`) · 광부 무관',
    `남음 [${lifeOn.A.map((x) => x || '일터').join(' · ')}] → 참 [${lifeOn.B.map((x) => x || '일터').join(' · ')}]`);
  ok(lifeOn.C === '', 'ⓐ ★[실행] 손을 곳간에 넣으면(손 0) 1 이 남아 **다시 일터**다(하루 안에서도 규칙이 산다)');
  ok(lifeOff.A.join('|') === '||' && lifeOff.B.join('|') === '||' && lifeOff.C === '',
    'ⓐ ★★[실행 · 끔] 같은 상태에서 **아무도 퇴근 안 한다**(끈 팔 무접촉)', JSON.stringify(lifeOff));
  // ⓒ 나무·물고기도 같은 규칙 — 같은 함수 · 같은 자리
  ok(/if \(!\(_lifeEcon\(\)\.woodDemandLeft\(vil\.econ\) > 0\)\) \{ vil\._t325Dbg\.stop = 1; break; \}/.test(VC),
    'ⓒ ★★나무 헤드리스 루프도 **같은 규칙**이다(사본 0)');
  ok(/function fishToGranary\(v, units\)[\s\S]{0,200}actDemandCap/.test(C),
    'ⓒ ★어부는 곳간 입구에서 같은 문을 지난다(걷는 갈래는 T312·T340 몫이라 안 만졌다)');
  //   [자명 통과 금지] 손잡이를 켠 판에서 상한이 실제로 무는가
  const bite = probe({ T374_DEMAND_STOP: '1' }, `const E=require(${EP});
    const v={ storage:{}, treasury:{}, _woodOutLast:4, _t325InflowToday:0 };
    const g1=E.woodDemandLeft(v); v._t325InflowToday=4; const g2=E.woodDemandLeft(v);
    console.log(JSON.stringify({g1,g2}))`);
  ok(bite.g1 === 4 && bite.g2 === 0, '⑭ [자명 통과 금지] 켠 판에서 상한이 실제로 **문다**', `${bite.g1} → ${bite.g2}`);
}

// ── ⑫ 접점 심볼 — 카드가 지목한 이름이 전부 제자리에 ────────────────────────────
// ── ⑮ [T450] 야생 군락 — 서식이 낳는다(T415 표 · 수동 군락 53 의 지형별 밀도 · 손잡이 기본 끔) ──────────
//   ⓐ 유도 — 밀도·모양·서식 술어가 **정본에서 다시 계산한 값**과 같다(하네스에 수 0 · 계산은 `_wildClass` 가 아니라 지형 함수로 다시)
//   ⓑ 켬/끔 — 끄면 0 · 켜면 **더해지기만** 한다(다른 개체 비트 동일)
//   ⓒ ★미끼 — 서식을 `_wildClass` 가 아니라 **지형 함수로 직접** 다시 본다(술어를 늘 참으로 하면 들에 군락이 서서 빨갛다)
//   ⓓ 색인 = 청크(T301) · 청크 경계 넘는 군락은 한 점도 두 번 안 난다
//   ⓔ 링 군락 무접촉 · 재생은 그 종의 주기(`GROVE_KINDS` · T122 `_stage`)
//   ⓕ 채집꾼·원정군의 종 집합 — ★[T462] 정본 `forageKinds`: 끔이면 야생 종 0(마을 채집이 보는 개체 비트 동일) · 켬이면 든다
console.log('\n⑮ [T450] 야생 군락 — 서식이 낳는다 (T415 표 · 손잡이 기본 끔)');
{
  const CH = require(path.join(ROOT, 'server', 'chunk.js'));
  const F2 = require(path.join(ROOT, 'server', 'forage.js'));
  const TT = require(path.join(ROOT, 'server', 'terrain.js'));
  const { ZONES } = require(path.join(ROOT, 'server', 'zone-config.js'));
  if (TT.setZonesMeta) TT.setZonesMeta(ZONES);
  const CSRC = fs.readFileSync(path.join(ROOT, 'server', 'chunk.js'), 'utf8');
  const CC = codeOf(CSRC);
  const Z = 'hanbando', ZN = ZONES[Z], cs = CH.CHUNK_SIZE;
  const W = CH.WILD, HAB = CH.WILD_HAB;
  delete process.env.T450_WILD_GROVES;
  ok(!!W && W.ON() === true, '⑮ ★★[T2206 켬 기본 · 승인 대기] 손잡이 `T450_WILD_GROVES` 가 **기본 켬**이다');
  process.env.T450_WILD_GROVES = '0';
  ok(W.ON() === false, "⑮ ★되돌림 `T450_WILD_GROVES=0` 이면 끔('0' 만 끔)");
  ok(/if \(WILD\.ON\(\) && WILD_PMAX > 0\) \{/.test(CC), '⑮ ★야생 군락 갈래 전체가 **손잡이 뒤**다 — 끄면 한 번도 안 돈다(청크 산출 비트 동일)');
  // ⓐ 서식 술어는 **있는 둘**(`decideVillageType` 의 물가 거리·깊은 숲 문턱) + 숲 그리드 문턱 — 글자로 맞댄다
  const dv = /function decideVillageType\(x, y\) \{[\s\S]*?\n  \}/.exec(CSRC);
  const dvD = dv && +((/const D = (\d+);/.exec(dv[0]) || [])[1]), dvF = dv && +((/getForestMultiplier\(zone\.id, x, y\) > ([\d.]+)\)/.exec(dv[0]) || [])[1]);
  ok(dv && dvD === W.RIV_D && dvF === W.FOREST, 'ⓐ ★서식 술어의 두 수가 `decideVillageType` 의 그 줄 그대로다(물가 거리 · 깊은 숲)', `${dvD} · ${dvF}`);
  // ⓐ 종 = T415 표 — 표에 없는 종(링 군락 종 · 채집꾼 종)은 안 깐다 · 종은 전부 T372 정의에 있다
  const DOC = fs.readFileSync(path.join(ROOT, '설계', '고증_군락.md'), 'utf8');
  const kinds = Object.values(HAB).flat();
  ok(kinds.every((k) => !!CH.GROVE_KINDS[k]) && !kinds.some((k) => ['berry_bush', 'herb', 'rock', 'water_pool'].includes(k)),
    'ⓐ ★종은 T372 네 종 안에서만(표에 없는 덤불·풀·돌·둠벙은 안 깐다)', JSON.stringify(HAB));
  ok(/반음지/.test(DOC) && /산림 유형 혼합/.test(DOC) && /\*\*물가\*\*/.test(DOC) && HAB.edge[0] === 'greens_patch' && HAB.riverside[0] === 'wild_vine' && HAB.forest.includes('beehive'),
    'ⓐ 서식이 T415 표 그대로다 — 나물=반음지(가장자리) · 벌집=산림 · 머루=물가');
  // ⓐ 밀도 — 수동 군락 53 의 중심을 **지형 함수로** 가르고 51마을 채집 원판 셀로 나눈다(`WILD.D` 와 맞댄다)
  const riv = (x, y) => { const D = dvD; return TT.isWaterCellLocal(Z, x - D, y) || TT.isWaterCellLocal(Z, x + D, y) || TT.isWaterCellLocal(Z, x, y - D) || TT.isWaterCellLocal(Z, x, y + D); };
  const cls = (x, y) => {   // ★`_wildClass` 를 부르지 않는다 — 지형 함수를 직접(미끼가 술어를 바꿔도 이쪽은 안 바뀐다)
    if (TT.isWaterCellLocal(Z, x, y) || (TT.isRockCellLocal && TT.isRockCellLocal(Z, x, y))) return null;
    if (riv(x, y)) return 'riverside';
    const fm = TT.getForestMultiplier(Z, x, y);
    return fm > dvF ? 'forest' : (fm > CH.FOREST_MIN_COV ? 'edge' : 'plain');
  };
  const R30 = Math.round(64 * F2.CFG.WALK_SEC / F2.CFG.CELL_PX);
  const G53 = (TT.ZONE_TERRAIN[Z] && TT.ZONE_TERRAIN[Z].groves) || [];
  const gByC = {}; for (const g of G53) { const c = cls(g.center[0], g.center[1]) || 'x'; gByC[c] = (gByC[c] || 0) + 1; }
  const seen = new Set(), cByC = {};
  for (const v of (TT.getZoneVillages(Z) || [])) { const vx = Math.floor(v.x / 32), vy = Math.floor(v.y / 32);
    for (let dy = -R30; dy <= R30; dy++) for (let dx = -R30; dx <= R30; dx++) { if (dx * dx + dy * dy > R30 * R30) continue;
      const k = (vx + dx) * 65536 + (vy + dy); if (seen.has(k)) continue; seen.add(k); const c = cls((vx + dx) * 32 + 16, (vy + dy) * 32 + 16) || 'x'; cByC[c] = (cByC[c] || 0) + 1; } }
  const same = Object.keys(W.D).every((c) => W.D[c][0] === (gByC[c] || 0) && W.D[c][1] === (cByC[c] || 0));
  // ★[T816] 수동 군락은 **뒤에만** 붙는다(seedKey = 배열 인덱스 · `plan-village-forage --apply` 접두 검사) — 53(T14) → 56(T816 어촌6 C2 자리 셋). 수는 줄지 않는다.
  ok(G53.length >= 53 && same, `ⓐ ★★밀도가 **유도값**이다 — 수동 군락 ${G53.length} × 51마을 채집 원판(반경 = 걸음 × 도보 초 ÷ 셀)을 지형 함수로 다시 세면 \`WILD.D\` 그대로`,
    `${JSON.stringify(W.D)} · 다시 센 것 ${JSON.stringify(Object.fromEntries(Object.keys(W.D).map((c) => [c, [gByC[c] || 0, cByC[c] || 0]])))} · 반경 ${R30}셀`);
  const nr = G53.filter((g) => g.kind !== 'water_pool'); const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  ok(W.N === med(nr.map((g) => g.n)) && W.R === med(nr.map((g) => g.r)), 'ⓐ 군락 모양 = 수동 군락(돌·덤불)의 점 수·반경 그대로', `${W.N} · ${W.R}px`);
  // ⓑ 켬/끔 — 한반도 청크 셋 중 하나씩(989청크)
  const scan = (on) => { if (on) process.env.T450_WILD_GROVES = '1'; else process.env.T450_WILD_GROVES = '0';
    const m = new Map(); for (let cy = 0; cy < Math.ceil(ZN.zoneHeight / cs); cy += 3) for (let cx = 0; cx < Math.ceil(ZN.zoneWidth / cs); cx += 3) m.set(cx * 1000 + cy, CH.generateChunkResources(Z, ZN.biome, cx, cy, cs, null, 0));
    process.env.T450_WILD_GROVES = '0'; return m; };
  const isW = (e) => /_wg\d+_\d+_\d+$/.test(e.seedKey || '');
  const OFF = scan(false), ON = scan(true);
  let wOff = 0, wOn = 0, restSame = true; const wild = [];
  for (const [k, a] of OFF) { wOff += a.filter(isW).length; const b = ON.get(k); const bw = b.filter(isW); wOn += bw.length; for (const e of bw) wild.push(e);
    if (JSON.stringify(b.filter((e) => !isW(e))) !== JSON.stringify(a)) restSame = false; }
  ok(wOff === 0, 'ⓑ ★★끔 판 청크에 야생 군락이 **0** 이다', `${OFF.size}청크`);
  ok(wOn > 0 && restSame, 'ⓑ ★★켬 판엔 **난다** — 그리고 다른 개체는 끔 판과 비트 동일(더해지기만 한다)', `야생 ${wOn}개체 · 나머지 같다 ${restSame}`);
  // ⓒ ★미끼 — 서식을 지형 함수로 직접(중심 = 씨 키의 셀) · 종이 그 서식의 종인가 · 들·물·바위엔 0
  const ctr = new Map(); for (const e of wild) { const m = /_wg(\d+)_(\d+)_\d+$/.exec(e.seedKey); const ck = m[1] + ',' + m[2]; if (!ctr.has(ck)) ctr.set(ck, { gx: +m[1], gy: +m[2], kind: e.type }); }
  let habBad = 0, plain = 0; const byC = {};
  for (const g of ctr.values()) { const c = cls(g.gx * 32 + 16, g.gy * 32 + 16); byC[c] = (byC[c] || 0) + 1; if (c === 'plain' || c === null) plain++; if (!c || !(HAB[c] || []).includes(g.kind)) habBad++; }
  ok(ctr.size > 0 && habBad === 0 && plain === 0,
    'ⓒ ★★미끼 — 군락 중심의 서식을 **지형 함수로 직접** 보면 전부 그 종의 서식이다(술어를 늘 참으로 하면 들에 서서 빨갛다)', `군락 ${ctr.size} · 서식 ${JSON.stringify(byC)} · 어긋남 ${habBad} · 들·물·바위 ${plain}`);
  let pBad = 0; for (const e of wild) if (TT.isWaterCellLocal(Z, e.x, e.y) || (TT.isRockCellLocal && TT.isRockCellLocal(Z, e.x, e.y))) pBad++;
  ok(pBad === 0, 'ⓒ 점은 물·바위에 안 선다', `${pBad}`);
  // ⓓ 색인 = 청크(T301) — 야생 개체가 든 셀을 색인으로 물으면 그 개체들이 같은 차례로 나온다 · 한 점은 한 번만
  process.env.T450_WILD_GROVES = '1';
  let idxBad = 0, dup = 0; const keys = new Set();
  for (const e of wild) { if (keys.has(e.seedKey)) dup++; keys.add(e.seedKey); }
  const byCell = new Map(); for (const e of wild) { const k = Math.floor(e.x / 32) + ',' + Math.floor(e.y / 32); (byCell.get(k) || byCell.set(k, []).get(k)).push(e); }
  for (const [k, a] of byCell) { const [x, y] = k.split(',').map(Number);
    const got = CH.resourcesAtCell(Z, x, y, { biome: ZN.biome, chunkSize: cs }).filter(isW);
    if (JSON.stringify(got) !== JSON.stringify(a)) idxBad++; }
  //   청크 경계를 넘는 군락 — 이웃 넷을 다 낳아 그 군락의 점을 모으면 한 점도 두 번 안 난다
  let crossN = 0, crossBad = 0;
  for (const g of ctr.values()) {
    const pcx = Math.floor((g.gx * 32 + 16) / cs), pcy = Math.floor((g.gy * 32 + 16) / cs);
    const got = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (pcx + dx < 0 || pcy + dy < 0) continue;
      for (const e of CH.generateChunkResources(Z, ZN.biome, pcx + dx, pcy + dy, cs, null, 0)) { const m = /_wg(\d+)_(\d+)_(\d+)$/.exec(e.seedKey || ''); if (m && +m[1] === g.gx && +m[2] === g.gy) got.push(+m[3]); } }
    if (new Set(got).size !== got.length) crossBad++;
    if (got.length > W.N) crossBad++;
    crossN++;
  }
  process.env.T450_WILD_GROVES = '0';
  ok(idxBad === 0 && dup === 0, 'ⓓ ★★색인(`resourcesAtCell`) = 청크 — 야생 개체가 든 셀 전부 · 같은 차례(T301)', `셀 ${byCell.size} · 어긋남 ${idxBad} · 겹친 씨 ${dup}`);
  ok(crossBad === 0, 'ⓓ 군락 하나의 점은 이웃 청크를 다 합쳐도 한 번씩만 난다(그 점이 든 청크만 낳는다)', `군락 ${crossN} · 어긋남 ${crossBad}`);
  // ⓔ 링 군락 무접촉 — 야생 중심은 링 원판과 안 겹친다 · 재생은 그 종의 주기
  let ringHit = 0; for (const g of ctr.values()) for (const r of G53) { const dx = g.gx * 32 + 16 - r.center[0], dy = g.gy * 32 + 16 - r.center[1]; if (dx * dx + dy * dy < ((r.r || 140) + W.R) ** 2) ringHit++; }
  ok(ringHit === 0 && !/t\.groves\s*=|\.groves\.push/.test(CC), 'ⓔ ★링 군락(수동 53) 원판과 겹치는 야생 군락 0 · 링 데이터는 읽기만', `${ringHit}`);
  const YD = require(path.join(ROOT, 'server', 'events.js')).yearDaysOf();
  const e0 = wild[0];
  if (e0) {
    process.env.T450_WILD_GROVES = '1';
    const _s22 = process.env.T2222_WILD_SEASON; process.env.T2222_WILD_SEASON = '0';   // ★[T2222] 이 줄은 종전 주기 규칙(끔 팔) — 철 규칙은 ㉔ 가 잰다
    const ecx = Math.floor(e0.x / 32), ecy = Math.floor(e0.y / 32);
    const per = CH.REGROW[CH.GROVE_KINDS[e0.type].regrow]() * YD, d0 = 1000;
    const at = (day) => CH.resourcesAtCell(Z, ecx, ecy, { biome: ZN.biome, chunkSize: cs, harvestedSet: new Map([[e0.seedKey, d0]]), gameDay: day }).some((q) => q.seedKey === e0.seedKey);
    const r1 = at(d0 + 1), r2 = at(d0 + Math.ceil(per) - 1), r3 = at(d0 + Math.ceil(per));
    process.env.T450_WILD_GROVES = '0';
    if (_s22 != null) process.env.T2222_WILD_SEASON = _s22; else delete process.env.T2222_WILD_SEASON;
    ok(!r1 && !r2 && r3, 'ⓔ ★딴 자리는 **그 종의 주기**가 지나야 다시 난다(`GROVE_KINDS[kind].regrow` · T122 `_stage` 그 함수)', `${e0.type} · 주기 ${Math.ceil(per)}일 · 다음날 ${r1} · 하루 전 ${r2} · 그날 ${r3}`);
  } else ok(false, 'ⓔ [상황] 야생 개체가 없다');
  // ⓕ ★[T462] 채집꾼·원정군의 종 집합 = 정본 `forageKinds`(존 `_T347_TYPES` · 생활층 `JOB_RES.forager` 가 읽는 그 함수)
  //   끔 — 야생 군락 종이 **없다**(덤불·풀 그 둘) ⇒ 마을 채집이 보는 개체가 T450 전과 비트 동일.
  //   켬 — 세계에 서고 품목을 kcal.js 가 아는 야생 종이 **든다** ⇒ 덤불·풀 개체는 그대로이고 야생 개체가 **더해진다**.
  const pickOf = (on) => { if (on) process.env.T450_WILD_GROVES = '1'; else process.env.T450_WILD_GROVES = '0'; const P = new Set(CH.forageKinds()); process.env.T450_WILD_GROVES = '0'; return P; };
  const PICK0 = pickOf(false), PICK1 = pickOf(true);
  ok(PICK0.size > 0 && !kinds.some((k) => PICK0.has(k)), 'ⓕ ★끔 — 채집꾼·원정군이 따는 종(정본 `forageKinds`)엔 야생 군락 종이 **없다** — 끔 판 마을 채집 비트 동일의 근거', `{${[...PICK0].join(', ')}}`);
  ok([...PICK0].every((k) => PICK1.has(k)) && kinds.some((k) => PICK1.has(k)), 'ⓕ ★★[T462] 켬 — 야생 군락 종이 **든다**(덤불·풀은 그대로)', `{${[...PICK1].join(', ')}}`);
  // ★[T808] 마을 고르기 — 숲·가장자리 마을 중 원판 안에 야생 개체가 **하나라도 서는** 첫 마을(초기화 판 31곳 자리 옮김 뒤 첫 숲 마을(어촌2) 원판엔 야생이 0 이었다 —
  //   야생은 셀 해시로 서는 지형 산물이라 어느 마을 원판에 드는지는 자리 운이다 · 이 줄이 무는 것은 "선 야생을 채집꾼 종 집합이 본다"이다). 그런 마을이 없으면 종전 고르기.
  const _vs = (TT.getZoneVillages(Z) || []).filter((v) => { const c = cls(v.x, v.y); return c === 'forest' || c === 'edge'; });
  const _wildIn = (v) => { process.env.T450_WILD_GROVES = '1'; let k = 0; const vx = Math.floor(v.x / 32), vy = Math.floor(v.y / 32);
    for (let dy = -R30; dy <= R30 && !k; dy++) for (let dx = -R30; dx <= R30; dx++) { if (dx * dx + dy * dy > R30 * R30) continue; if (CH.resourcesAtCell(Z, vx + dx, vy + dy, { biome: ZN.biome, chunkSize: cs }).some(isW)) { k = 1; break; } }
    process.env.T450_WILD_GROVES = '0'; return k; };
  const vv = _vs.find(_wildIn) || _vs[0] || (TT.getZoneVillages(Z) || [])[0];
  const viewOf = (on) => { const P = on ? PICK1 : PICK0; if (on) process.env.T450_WILD_GROVES = '1'; else process.env.T450_WILD_GROVES = '0'; let s = '', n = 0, w = 0, other = 0;
    const vx = Math.floor(vv.x / 32), vy = Math.floor(vv.y / 32);
    for (let dy = -R30; dy <= R30; dy++) for (let dx = -R30; dx <= R30; dx++) { if (dx * dx + dy * dy > R30 * R30) continue;
      for (const e of CH.resourcesAtCell(Z, vx + dx, vy + dy, { biome: ZN.biome, chunkSize: cs })) {
        if (P.has(e.type) && !isW(e)) { s += `${e.id}|${e.x}|${e.y};`; n++; } else if (P.has(e.type)) w++; else if (isW(e)) other++; } }
    process.env.T450_WILD_GROVES = '0'; return { s, n, w, other }; };
  const v0 = viewOf(false), v1 = viewOf(true);
  ok(v0.s === v1.s && v0.w === 0, 'ⓕ ★마을 채집 원판(반경 30셀)에서 덤불·풀 개체는 켬/끔 **비트 동일** · 끔 판 야생 0', `${vv.name} · 덤불·풀 ${v0.n} = ${v1.n}`);
  ok(v1.w > 0, 'ⓕ ★★[T462] 켬 판엔 채집꾼이 야생 개체를 **본다**(종 집합 안 · 종 집합 밖 야생은 따로 센다)', `${vv.name} · 딸 야생 ${v1.w} · 종 집합 밖 야생 ${v1.other}`);
}

// ── ⑯ [T462] 야생 군락을 딴다 — 종 집합 하나 · 품목 = T458 등가 문법 · 끔 비트 동일 ─────────────────
//   ⓐ 정본 하나 — `forageKinds` 가 끔/켬마다 같은 배열 객체 · 켬 집합 = 링 ∪ {서식 밀도 > 0 ∧ kcal.js 가 품목을 아는 야생 종}
//      (하네스가 정본 값 — `WILD.D`·`WILD_HAB`·`GROVE_KINDS`·`kcal.js`·econ 믹스 — 으로 **다시 센다**)
//   ⓑ 품목 표 — 야생 넷의 품목: econ 믹스에 있나 · kcal.js kg당 열량 · 같은 물건이면 econ(걷는다) · 아니면 서버 품목뿐
//   ⓒ 걷는 목록 — 끔 = fruit·twig·herb(T458 그대로) · 켬 = + vegetable·mushroom · 정본(`_t347ActItems`) = 다시 센 교집합
//   ⓓ 세는 것 = 따는 것 — 켬 집합의 **모든 종**이 걷는 단위를 낸다(채집꾼이 건너뛰는 종이 집합에 없다 · K·게이트가 안 부푼다)
//   ⓔ ★미끼 — 정본 함수 몸통에서 kcal 문 한 줄을 빼면 벌집이 들고(ⓐ 가 빨갛다), 밀도 문을 빼면 kcal 이 포도를 알게 된 날 머루가 든다
console.log('\n⑯ [T462] 야생 군락을 딴다 — 종 집합 하나 · 품목 = T458 등가 문법');
{
  const CH = require(path.join(ROOT, 'server', 'chunk.js'));
  const V = require(path.join(ROOT, 'server', 'villages.js'));
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  const KC = require(path.join(ROOT, 'server', 'kcal.js'));
  const M = V.playerVillageDepositMap();
  const env0 = process.env.T450_WILD_GROVES;
  const withWild = (on, f) => { if (on) process.env.T450_WILD_GROVES = '1'; else process.env.T450_WILD_GROVES = '0';
    try { return f(); } finally { if (env0 == null) delete process.env.T450_WILD_GROVES; else process.env.T450_WILD_GROVES = env0; } };
  // ⓐ 정본 하나
  const off = withWild(false, () => CH.forageKinds()), off2 = withWild(false, () => CH.forageKinds());
  const on = withWild(true, () => CH.forageKinds()), on2 = withWild(true, () => CH.forageKinds());
  ok(off === off2 && on === on2 && off !== on && Object.isFrozen(on) && Object.isFrozen(off),
    'ⓐ ★정본이 끔/켬마다 **같은 배열 객체**를 준다(받는 쪽 — 존 조회 표·걷는 목록 — 은 배열이 바뀔 때만 다시 짓는다)');
  const mixKeys = Object.keys(E.foragerYieldsFor({ land: { fertility: 1, wood: 1, stone: 1 } }));
  const P = {}; for (const c of Object.keys(CH.WILD.D)) { const [n, cells] = CH.WILD.D[c]; P[c] = cells > 0 ? n / cells : 0; }
  const want = CH.FORAGE_RING.slice(), table = [];
  for (const c of Object.keys(CH.WILD_HAB)) for (const k of CH.WILD_HAB[c]) {
    const it = CH.GROVE_KINDS[k].item, kc = KC.kcalPerKg(it), mix = mixKeys.includes(it);
    const stands = P[c] > 0, same = kc > 0;   // T458 — 이름이 같으니 kg당 열량이 서면(양쪽이 kcal.js 의 같은 줄) 같은 물건
    table.push({ k, hab: c, it, mix, pv: M[it] || null, kc, food: E.FORAGE_FOOD_FACTOR[it] || 0, stands, econ: mix && same });
    if (stands && mix && same && !want.includes(k)) want.push(k);
  }
  ok(on.join('|') === want.join('|'),
    'ⓐ ★★켬 집합 = 링(덤불·풀) ∪ {서식 밀도 > 0 ∧ 품목이 econ 믹스에 있고 kcal.js 가 아는 야생 종} — 정본 값으로 다시 센 것과 같다', on.join('·'));
  // ⓑ 품목 표
  ok(table.length === 4 && table.every((r) => r.mix),
    'ⓑ 야생 넷의 품목은 전부 econ 채집 믹스에 **있다**(econ 품목이 있나 — 넷 다 ○ · 새 품목 0)', table.map((r) => `${r.k}→${r.it}`).join(' · '));
  const econ = table.filter((r) => r.econ).map((r) => r.it).sort();
  //   ★[T2187 · T2206] 꿀이 kcal.js 에 줄을 얻었다(3,040 kcal/kg · USDA FDC 169640) → T458 문법 그대로 꿀도 econ 과 같은 물건이 된다(포도만 서버 품목).
  ok(econ.join('|') === 'honey|mushroom|vegetable',
    'ⓑ ★★kcal.js 가 같은 물건이라 하는 것 = **버섯·채소·꿀 셋**(250·250·3,040 · T2187) · 포도는 kcal.js 에 줄이 없다 → 서버 품목뿐(플레이어는 딴다)',
    table.map((r) => `${r.it} ${r.kc}kcal/kg ${r.econ ? 'econ' : '서버'}${r.stands ? '' : '(밀도 0)'}`).join(' · '));
  // ⓒ 걷는 목록 — 정본(`_t347ActItems`)과 다시 센 교집합(⑩ 의 T458 규칙 그대로)
  const ZC16 = codeOf(ZSRC);
  const BN = +((ZC16.match(/const BUSH_BERRY_N = (\d+);/) || [])[1]);
  const loot = (r) => { const t = r && r.type; if (t === 'berry_bush') return { berry: BN, fiber: 1, twig: 1 }; if (t === 'herb') return { herb: 2 };
    const g = CH.GROVE_KINDS[t]; return g ? { [g.item]: BN } : {}; };   // 존 `lootOfResource` 그 줄들(⑩ 이 글자로 대조한다)
  const S0 = V.__p3Bind({}).state, deps0 = S0.deps;
  V.__p3Bind({ deps: Object.assign({}, deps0 || {}, { t347LootOf: loot }) });
  try {
    const sameOf = (n) => { const m = M[n]; if (!m || m === n) return n; const a = KC.kcalPerKg(n), b = KC.kcalPerKg(m); return (a > 0 && a === b) ? m : n; };
    const walkOf = (kinds) => { const ent = new Set(); for (const t of kinds) for (const n in loot({ type: t })) ent.add(n); return mixKeys.filter((k) => [...ent].some((n) => sameOf(n) === k)); };
    const wOff = withWild(false, () => V._t347ActItems()) || [], wOn = withWild(true, () => V._t347ActItems()) || [];
    ok(wOff.join('|') === walkOf(off).join('|') && wOff.join('|') === 'fruit|twig|herb',
      'ⓒ ★끔 — 걷는 목록이 **T458 그대로**(fruit·twig·herb) · 끔 판 비트 동일', wOff.join('·'));
    ok(wOn.join('|') === walkOf(on).join('|') && wOn.includes('mushroom') && wOn.includes('vegetable') && wOn.includes('honey') && !wOn.includes('grape'),
      'ⓒ ★★켬 — + 채소·버섯·꿀(econ · 발이 곳간에 넣는다 · 꿀은 T2187 부터) · 포도는 안 걷는다(서버 품목뿐 — 수식이 종전대로 낸다)', wOn.join('·'));
    // ⓓ 세는 것 = 따는 것
    const u = withWild(true, () => on.map((k) => [k, V._lifeLootForage({ type: k, x: 0, y: 0 })]));
    ok(u.every(([, x]) => x > 0),
      'ⓓ ★★켬 집합의 **모든 종**이 걷는 단위를 낸다 — 채집꾼이 건너뛰는 종(벌집·머루)이 집합에 없다(K·군락 셀·게이트가 안 부푼다)', u.map(([k, x]) => `${k} ${x}`).join(' · '));
    //   재생 — 딴 야생 개체의 씨 키가 되돌림 문(`_t341Unharvest` → `_ringBump` → `seedGenChunkOf`)에서 **낳은 청크**로 풀린다
    const sg = CH.seedGenChunkOf('12_34_wg400_1100_2', 0, 0, CH.CHUNK_SIZE);
    ok(sg.cx === 12 && sg.cy === 34, 'ⓓ 되돌림 — 야생 씨 키(`<cx>_<cy>_wg…`)가 낳은 청크로 풀린다(T347 로지스틱이 되살리면 그 청크 판만 버린다 · T440)', JSON.stringify(sg));
    // ⓔ 미끼 — 정본 함수 몸통을 그대로 떠서(한 줄씩 빼서) 같은 입력에 돌린다
    const CS16 = fs.readFileSync(path.join(ROOT, 'server', 'chunk.js'), 'utf8');
    const at = CS16.indexOf('function forageKinds() {'), fb = CS16.slice(at, CS16.indexOf('\n}\n', at) + 2);
    const gateK = fb.split('\n').find((l) => /kcalPerKg\(g\.item\) > 0/.test(l)), gateP = fb.split('\n').find((l) => /WILD_P\[c\] > 0/.test(l));
    const mk = (src, kc) => new Function('WILD', 'WILD_HAB', 'WILD_P', 'GROVE_KINDS', 'FORAGE_RING', '_kcalMod', `let _FK_ON = null;\n${src}\nreturn forageKinds;`)(
      { ON: () => true }, CH.WILD_HAB, P, CH.GROVE_KINDS, CH.FORAGE_RING, () => kc)();
    //   ★[T2206] 꿀이 kcal.js 에 들어온 뒤(T2187)로는 야생 세 품목을 다 알아 문을 빼도 집합이 같다 → 꿀을 모르는 kcal(가정 · T2187 앞)로 문을 문다.
    const KH = { kcalPerKg: (it) => (it === 'honey' ? 0 : KC.kcalPerKg(it)) };
    const real = mk(fb, KC), realH = mk(fb, KH), noK = mk(fb.replace(gateK, ''), KH);
    ok(LB.spots(fb, fb.replace(gateK, '')) === 1 && (!!gateK && real.join('|') === want.join('|') && !realH.includes('beehive') && noK.includes('beehive')),
      `ⓔ ★미끼 — kcal 문 한 줄을 뺀 몸통은 kcal 이 모르는 **벌집을 넣는다**(꿀 없는 kcal 가정 · ⓐ 가 빨갛다 · 자명 통과 아님) · 미끼 바꾼 자리 ${LB.spots(fb, fb.replace(gateK, ''))}`, `정본 ${real.join('·')} · 꿀 모름 ${realH.join('·')} · 미끼 ${noK.join('·')}`);
    const KG = { kcalPerKg: (it) => (it === 'grape' ? 500 : KC.kcalPerKg(it)) };   // 가정 — kcal.js 가 포도를 알게 된 날
    const realG = mk(fb, KG), noP = mk(fb.replace(gateP, ''), KG);
    ok(LB.spots(fb, fb.replace(gateP, '')) === 1 && (!!gateP && !realG.includes('wild_vine') && noP.includes('wild_vine')),
      `ⓔ ★미끼 — kcal.js 가 포도를 알게 돼도 정본은 **머루를 안 넣는다**(물가 밀도 0 — 세계에 없다) · 밀도 문을 빼면 든다(공급원 없이 수식에서 걷어낸다) · 미끼 바꾼 자리 ${LB.spots(fb, fb.replace(gateP, ''))}`, `정본 ${realG.join('·')} · 미끼 ${noP.join('·')}`);
  } finally { V.__p3Bind({ deps: deps0 }); }
}

// ── ⑰ [T475] 걷는 목록은 마을마다 · 두 시계 한 줄 ─────────────────────────────────────────────
//   ⓐ 목록 유도 — 마을 목록 = 세계 목록 ∩ (그 마을 원판 종의 전리품 → T458 같은 물건) · 하네스가 정본 값으로 **다시 센다**
//   ⓑ 스캔 — 종은 `_t347Scan` 이 N 을 셀 때 **오늘 서 있는** 개체에서 센다(하루 한 번 · 다 딴 종은 빠진다 — 그 품목은 수식이 낸다) · 정본 차례(`forageKinds`) 그대로
//   ⓒ econ 문 — 마을 목록이 먼저 · 없으면 세계 목록(종전) · 빈 목록 = 안 걷는다(수식 그대로) · 게이트가 닫히면 목록도 없다
//   ⓓ ★미끼 — 야생 없는 마을이 버섯을 걷으면 빨갛다: 스캔 → 심기 → **정본 econ 틱**(`tickVillage`) 한 줄기에서 그 마을 수식이
//      버섯·채소를 **낸다** · 마을 목록을 빼면(세계 목록 = T462 판) 버섯·채소가 0 이 된다 — 이 검사가 그 판을 문다
//   ⓔ 두 시계 한 줄 — econ 일 조각 안에서 손을 **틱 앞에** 곳간에 넣는다 · 기능: 손 → 곳간·오늘치(목록 밖 `fiber` 는 손에 남는다) ·
//      헤드리스(손 0)는 아무것도 안 쓴다 · 끄면 한 명도 안 센다 · ★정본 틱으로 8일: 틱 뒤에 넣으면 **하루걸러**, 앞에 넣으면 **매일**
//   ⓕ 끔 비트 동일 — 새 줄이 손잡이 뒤 · 직렬화 안 한다(`SERIALIZE_SKIP`) · 랩은 이 문을 안 연다
console.log('\n⑰ [T475] 걷는 목록은 마을마다 — 그 마을 원판에 선 종만 · 두 시계 한 줄');
{
  const CH = require(path.join(ROOT, 'server', 'chunk.js'));
  const V = require(path.join(ROOT, 'server', 'villages.js'));
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  const KC = require(path.join(ROOT, 'server', 'kcal.js'));
  const M = V.playerVillageDepositMap();
  const VC = codeOf(VSRC), C = codeOf(SRC);
  const VP = JSON.stringify(path.join(ROOT, 'server', 'villages.js'));
  const env0 = process.env.T450_WILD_GROVES;
  const withWild = (on, f) => { if (on) process.env.T450_WILD_GROVES = '1'; else process.env.T450_WILD_GROVES = '0';
    try { return f(); } finally { if (env0 == null) delete process.env.T450_WILD_GROVES; else process.env.T450_WILD_GROVES = env0; } };
  const ZC17 = codeOf(ZSRC);
  const BN = +((ZC17.match(/const BUSH_BERRY_N = (\d+);/) || [])[1]);
  const loot = (r) => { const t = r && r.type; if (t === 'berry_bush') return { berry: BN, fiber: 1, twig: 1 }; if (t === 'herb') return { herb: 2 };
    const g = CH.GROVE_KINDS[t]; return g ? { [g.item]: BN } : {}; };   // 존 `lootOfResource` 그 줄들(⑩ 이 글자로 대조한다)
  const sameOf = (n) => { const m = M[n]; if (!m || m === n) return n; const a = KC.kcalPerKg(n), b = KC.kcalPerKg(m); return (a > 0 && a === b) ? m : n; };
  // ⓐ 목록 유도 — 정본(`_t475Probe.itemsFor`)과 하네스가 다시 센 것
  const P = V.__labProbe._t475Probe;
  const S0 = V.__p3Bind({}).state, deps0 = S0.deps;
  V.__p3Bind({ deps: Object.assign({}, deps0 || {}, { t347LootOf: loot }) });
  try {
    const on = withWild(true, () => CH.forageKinds());
    const wild = on.filter((k) => !CH.FORAGE_RING.includes(k));
    const cases = [['berry_bush', 'herb'], ['berry_bush'], ['herb'], ['berry_bush', 'herb', wild[0]], on.slice(), []];
    const want = (world, kinds) => { const ent = new Set(); for (const t of kinds) for (const n in loot({ type: t })) if (loot({ type: t })[n] > 0) ent.add(sameOf(n));
      return world.filter((k) => ent.has(k)); };
    const got = withWild(true, () => { const w = V._t347ActItems(); return { w, l: cases.map((k) => P.itemsFor(k)), again: P.itemsFor(cases[0]) }; });
    ok(got.l.every((l, i) => Array.isArray(l) && l.join('|') === want(got.w, cases[i]).join('|')),
      'ⓐ ★★마을 목록 = 세계 목록 ∩ 그 마을 종의 전리품(T458 같은 물건) — 정본 값으로 다시 센 것과 **여섯 판 다** 같다',
      cases.map((k, i) => `[${k.join('+') || '없음'}]→${got.l[i].join('·') || '∅'}`).join(' · '));
    ok(got.l[0].join('|') === 'fruit|twig|herb' && !got.l[0].includes('mushroom') && !got.l[0].includes('vegetable'),
      'ⓐ ★★야생 없는 마을(덤불·풀) = fruit·twig·herb — 켬 판에서도 **버섯·채소를 안 걷는다**', got.l[0].join('·'));
    ok(got.l[1].join('|') === 'fruit|twig' && got.l[2].join('|') === 'herb',
      'ⓐ ★풀이 없는 마을은 약초를 안 걷고, 덤불이 없는 마을은 열매·잔가지를 안 걷는다(종마다 제 품목만)');
    ok(got.l[4].join('|') === got.w.join('|') && got.l[5].length === 0,
      'ⓐ 종이 다 서면 세계 목록 그대로 · 종이 없으면 빈 목록(목록이 **세계 목록의 부분집합**이다 · 새 품목 0)');
    ok(got.again === got.l[0], 'ⓐ 같은 종 집합이면 **같은 배열**(한 번만 센다 · 하루 한 번 심어도 새로 안 짓는다)');
    const offW = withWild(false, () => ({ w: V._t347ActItems(), l: P.itemsFor(cases[3]) }));
    ok(offW.l.join('|') === want(offW.w, cases[3]).join('|') && !offW.l.includes('mushroom'),
      'ⓐ ★끔 판(세계 목록 fruit·twig·herb)이면 야생 종이 있어도 세계 목록 밖이라 안 걷는다(열쇠가 세계 목록을 품는다)', offW.l.join('·'));
  } finally { V.__p3Bind({ deps: deps0 }); }
  // ⓑ 스캔 + ⓓ 미끼 — 한 줄기(스캔 → 심기 → econ 틱). 자식 프로세스: 손잡이는 모듈을 읽을 때 선다.
  const chain = probe({ T347_FORAGE_ACT: '1', T450_WILD_GROVES: '1' }, `const V=require(${VP}); const E=require(${EP}); const CH=require(${JSON.stringify(path.join(ROOT, 'server', 'chunk.js'))});
    const P=V.__labProbe._t475Probe; const BN=${BN};
    const loot=(r)=>{const t=r&&r.type; if(t==='berry_bush')return{berry:BN,fiber:1,twig:1}; if(t==='herb')return{herb:2}; const g=CH.GROVE_KINDS[t]; return g?{[g.item]:BN}:{};};
    const order=CH.forageKinds(), wild=order.filter((k)=>!CH.FORAGE_RING.includes(k)), wi=CH.GROVE_KINDS[wild[0]].item;
    //   원판: A(10,10) 덤불·풀 · B(80,80) 덤불·풀 + 야생 하나 · C(150,150) 덤불 + **다 딴** 풀(교란 전 원판 raw 에만 선다)
    const raw={'12,10':[{type:'berry_bush'}],'13,10':[{type:'herb'}],'80,80':[{type:'berry_bush'}],'82,80':[{type:'herb'}],'81,80':[{type:wild[0]}],
      '152,150':[{type:'berry_bush'}],'153,150':[{type:'herb'}]};
    const now={'12,10':[{type:'berry_bush'}],'13,10':[{type:'herb'}],'80,80':[{type:'berry_bush'}],'82,80':[{type:'herb'}],'81,80':[{type:wild[0]}],
      '152,150':[{type:'berry_bush'}]};
    P.setDeps({moveSpeed:64,t347LootOf:loot,t347GrovesAtCell:(x,y,r)=>(r?raw:now)[x+','+y]||null});
    const mkE=()=>{ const v=E.createVillage({initialPop:10,name:'픽스처',fertility:1.0}); for (const n of v.npcs) n.currentJob='forager'; v.counts.forager=10; return v; };
    const A={ccx:10,ccy:10,econ:mkE()}, B={ccx:80,ccy:80,econ:mkE()}, Cv={ccx:150,ccy:150,econ:mkE()};
    P.scan(A,1); P.scan(B,1); P.scan(Cv,1);
    const kA=A._t347Kinds, kB=B._t347Kinds, kC=Cv._t347Kinds, KC=Cv._t347K;
    const lA=P.plant(A), lB=P.plant(B), lC=P.plant(Cv); const W=V._t347ActItems();
    //   둘째 날 — A 네모에 야생이 **선다**(재생 · 가정) · 덤불은 다 땄다 ⇒ 종을 **다시 센다**(하루 한 번 · N 과 같은 훑기)
    now['14,10']=[{type:wild[0]}]; delete now['12,10']; P.scan(A,2); const kA2=A._t347Kinds.slice(), lA2=P.plant(A).slice(); A._t347Kinds=kA; A.econ._forageActItems=lA;
    const tick=(v,own)=>{ v._world={forageActItems:W}; if (own) v._forageActItems=own; E.tickVillage(v,1);
      const d=v.dailyProductionBuf; const o={}; for (const k of ['fruit','twig','herb','mushroom','vegetable']) o[k]=+(d[k]||0).toFixed(4); return { p:o, act:E.forageActItemsOf(v), share:v._t347MixShare }; };
    const bv=mkE(); bv._t347Cells=A.econ._t347Cells;   // 미끼 — A 와 같은 게이트 · 마을 목록만 없다(= T462 판: 세계 목록을 걷는다)
    const real=tick(A.econ,lA), bait=tick(bv,null), bW=tick(B.econ,lB), cT=tick(Cv.econ,lC);
    const gate={ own:E.forageActItemsOf({_t347Cells:3,_forageActItems:['herb'],_world:{forageActItems:W}}),
      world:E.forageActItemsOf({_t347Cells:3,_world:{forageActItems:W}}), empty:E.forageActItemsOf({_t347Cells:3,_forageActItems:[],_world:{forageActItems:W}}),
      shut:E.forageActItemsOf({_t347Cells:0,_forageActItems:['herb'],_world:{forageActItems:W}}) };
    console.log(JSON.stringify({order,wild,wi,kA,kB,kC,KC,kA2,lA,lB,lC,lA2,W,real,bait,bW,cT,gate,cellsA:A.econ._t347Cells}))`);
  const ORD = (ks) => ks.every((k, i) => chain.order.indexOf(k) >= 0 && (i === 0 || chain.order.indexOf(ks[i - 1]) < chain.order.indexOf(k)));
  ok(Array.isArray(chain.kA) && chain.kA.join('|') === 'berry_bush|herb' && chain.kB.join('|') === `berry_bush|herb|${chain.wild[0]}`,
    'ⓑ ★★종은 **오늘 서 있는** 개체에서 센다 — A 는 덤불·풀 · B 는 덤불·풀 + 야생', `A ${chain.kA.join('·')} · B ${chain.kB.join('·')}`);
  ok(chain.kC.join('|') === 'berry_bush' && chain.KC === 2 && chain.lC.join('|') === 'fruit|twig' && chain.cT.p.herb > 0 && chain.cT.p.fruit === 0,
    'ⓑ ★★★**다 딴 종은 빠진다** — C 의 풀은 교란 전 원판(K 2)에만 선다 ⇒ 목록 fruit·twig · 약초는 **수식이 낸다**(게이트 문법의 종 판 — 걷어내기만 하고 못 채우는 품목 0)',
    `C 종 ${chain.kC.join('·')} · K ${chain.KC} · 목록 ${chain.lC.join('·')} · 수식 약초 ${chain.cT.p.herb}`);
  ok(ORD(chain.kA) && ORD(chain.kB), 'ⓑ 종 차례 = 정본 `forageKinds` 차례(목록 열쇠가 흔들리지 않는다)', chain.order.join('·'));
  ok(chain.kA2.join('|') === `herb|${chain.wild[0]}` && chain.lA2.join('|') === chain.W.filter((k) => ['herb', chain.wi].includes(k)).join('|'),
    'ⓑ ★종은 **하루 한 번** 다시 센다(N 을 세는 그 훑기 · 새 조회 0) — 둘째 날 A: 덤불을 다 땄고 야생이 섰다 ⇒ 약초 + 그 야생 품목', `${chain.kA2.join('·')} → ${chain.lA2.join('·')}`);
  ok(chain.lA.join('|') === 'fruit|twig|herb' && chain.lB.join('|') === chain.W.filter((k) => ['fruit', 'twig', 'herb', chain.wi].includes(k)).join('|'),
    'ⓑ 심은 목록 — A 는 덤불·풀 품목 · B 는 + 그 야생 품목(세계 목록 차례)', `A ${chain.lA.join('·')} · B ${chain.lB.join('·')}`);
  ok(Array.isArray(chain.gate.own) && chain.gate.own.join('|') === 'herb' && chain.gate.world.join('|') === chain.W.join('|')
    && chain.gate.empty === null && chain.gate.shut === null,
    'ⓒ ★★econ 문 — 마을 목록이 **먼저** · 없으면 세계 목록(종전 · 랩·픽스처 무변) · 빈 목록 = 안 걷는다 · 게이트 닫히면 없다');
  const walksWild = (r) => !(r.p.mushroom > 0) || !(r.p.vegetable > 0);   // 야생 없는 마을의 수식이 버섯·채소를 **못 내면** = 걷어냈다
  ok(!walksWild(chain.real) && chain.real.p.fruit === 0 && chain.real.p.herb === 0 && chain.real.p.twig === 0,
    'ⓓ ★★★[정본 econ 틱] 야생 없는 마을 — 수식이 버섯·채소를 **그대로 낸다** · 딸 수 있는 fruit·twig·herb 만 걷는다(발이 곳간에 넣는다)',
    `버섯 ${chain.real.p.mushroom} · 채소 ${chain.real.p.vegetable} · 걷는 몫 ${chain.real.share}`);
  ok(walksWild(chain.bait) && chain.bait.p.mushroom === 0 && chain.bait.p.vegetable === 0,
    'ⓓ ★★★미끼 — 마을 목록을 빼면(세계 목록 = T462 판) 같은 마을이 버섯·채소를 **걷어낸다**(0 · 아무도 못 채운다) — 이 검사가 그 판을 **문다**',
    `버섯 ${chain.bait.p.mushroom} · 채소 ${chain.bait.p.vegetable} · 걷는 몫 ${chain.bait.share}`);
  ok(chain.real.share < chain.bait.share && chain.bW.share > chain.real.share,
    'ⓓ ★걷는 몫(= 수요 `D·share`)도 마을마다 — 야생 없는 마을은 작고 야생 있는 마을은 그 품목만큼 크다', `A ${chain.real.share} · B ${chain.bW.share} · 세계 ${chain.bait.share}`);
  // ⓔ 두 시계 한 줄 — 자리(정적)
  //   ★[T703] 첫 `add('econ', …)` 은 이제 T513 조각 판(`_econDayParts` · `T513_DAY_SLICE` **기본 켬**)의 머리 조각이다(그 함수가 위에 있다).
  //     둘 다 건다: 되돌림 판(`=0` — 한 조각 `tickWorldV2`)은 아래 iH < iT · 켬 판(조각)은 머리 조각 안에서 손 → `P.head()`(econ 정본 조각의 첫째)
  const econJob = ([...VC.matchAll(/add\('econ', \(\) => \{[\s\S]*?\n  \}\);/g)].map((m) => m[0]).find((b) => b.includes('state.econV2.tickWorldV2(state.world);')) || '');
  const iH = econJob.indexOf('for (const vil of C.vils) _lifeHandsIn(vil);'), iT = econJob.indexOf('state.econV2.tickWorldV2(state.world);');
  ok(iH > 0 && iT > iH, 'ⓔ ★★econ 일 조각 안에서 손이 **틱 앞에** 곳간에 든다(`_lifeHandsIn` → `tickWorldV2`) — 새 단계 0(조각 순서 캐논 무변)', `${iH} < ${iT}`);
  {   // ★[T703] 켬 판(T513 조각 · 기본) — 머리 조각 한 줄에서 손이 econ 정본 첫 조각(`P.head()`) 앞
    const parts = (VC.match(/function _econDayParts\([^)]*\) \{[\s\S]*?\n\}/) || [''])[0];
    const head = (parts.match(/add\('econ', \(\) => \{[^\n]*\}, 'econ:head'\);/) || [''])[0];
    const jH = head.indexOf('for (const vil of C.vils) _lifeHandsIn(vil);'), jP = head.indexOf('P.head()');
    const first = parts.indexOf("add('econ'") === parts.indexOf(head);
    ok(jH > 0 && jP > jH && first, 'ⓔ ★★[T513 조각 판 · 기본 켬] 머리 조각(econ 첫 조각)에서 손이 **econ 정본 조각 앞에** 곳간에 든다(`_lifeHandsIn` → `P.head()`)', `${jH} < ${jP} · 첫 조각 ${first}`);
  }
  //   ★[T538 추신 ⓪] T513 이 econ 하루를 조각으로 갈라(`_econDayParts` · `econ:head`) 부르는 자리가 **둘**이 됐다 — 사본이 아니라 **갈래**다:
  //     `_openDayJobs` 의 `if (T513_DAY_SLICE && …tickWorldV2Parts…) _econDayParts(C, add); else add('econ', …)` — 한 하루에 **둘 중 하나만** 돈다.
  //     ⇒ 계약을 제품 글자 그대로: 자리 둘 · 하나는 `econ:head` 조각(머리 `P.head()` 앞) · 하나는 끔 갈래 조각(`tickWorldV2` 앞) · 둘을 가르는 것은 그 `if/else` 한 줄.
  //   ★[T731] 켬 판(`T731_LOCAL_MIDNIGHT=1` · 기본 끔)은 창 조각 함수 `_t731Jobs` 하나에서 마을마다 손을 넣는다(그 마을 자정 · econ 마을 결산 앞) —
  //     종전 두 자리 계약은 그 함수를 뺀 글자에서 그대로 보고, 켬 자리는 아래 따로 본다(한 하루에 셋 중 하나만: `_openDayJobs(now, T)` 첫 줄이 T 면 거기로 간다).
  const T731J = (VC.match(/function _t731Jobs\(now, T\) \{[\s\S]*?\n\}/) || [''])[0];
  const VC0 = T731J ? VC.replace(T731J, '') : VC;
  const nHands = (VC0.match(/_lifeHandsIn\(vil\);/g) || []).length;
  const headLine = (VC0.match(/add\('econ', \(\) => \{[^\n]*\}, 'econ:head'\);/) || [''])[0];
  const iHh = headLine.indexOf('_lifeHandsIn(vil);'), iHp = headLine.indexOf('P.head()');
  const fork = /if \(T513_DAY_SLICE && [^\n]*tickWorldV2Parts[^\n]*\) _econDayParts\(C, add\);\s*\n\s*else add\('econ', \(\) => \{/.test(VC);
  ok(nHands === 2 && iHh > 0 && iHp > iHh && fork,
    'ⓔ 부르는 자리는 **둘 — 갈래**(T513 조각 켬 = `econ:head` 조각에서 머리 앞 · 끔 = econ 한 조각에서 틱 앞) · `if/else` 한 줄이 가른다 = 한 하루에 **하나만** 돈다',
    `자리 ${nHands} · econ:head 안 손 ${iHh} < 머리 ${iHp} · 갈래 ${fork ? '○' : '✗'}`);
  {   // ★[T731] 켬 자리 — 마을 조각(`econ:vil`) 안에서 손이 그 마을 econ 결산(`W.P.village`) 앞 · 창 머리 조각엔 손이 없다(하루에 한 번) · 창으로 가는 문은 손잡이 뒤
    const vilJob = (T731J.match(/add[HVT]?\('econ', \(\) => \{[\s\S]*?\}, 'econ:vil'\);/) || [''])[0];
    const k1 = vilJob.indexOf('_lifeHandsIn(vil);'), k2 = vilJob.indexOf('W.P.village(vil.econ)');
    const headT = (T731J.match(/add[HVT]?\('econ', \(\) => \{[^\n]*\}, 'econ:head'\);/) || [''])[0];
    const gate = /if \(T\) return _t731Jobs\(now, T\);/.test(VC) && /if \(T731_ON\) \{ _t731Tick\(now\); return; \}/.test(VC);
    ok(T731J && k1 > 0 && k2 > k1 && headT && !headT.includes('_lifeHandsIn') && (T731J.match(/_lifeHandsIn\(vil\);/g) || []).length === 1 && gate,
      'ⓔ [T731 켬] 손은 마을 조각에서 그 마을 econ 결산 앞에 한 번 · 창 머리엔 없다 · 창 문은 손잡이 뒤', `${k1} < ${k2} · 머리 손 ${headT.includes('_lifeHandsIn') ? '있음' : '없음'} · 문 ${gate ? '○' : '✗'}`); }
  { // 미끼 — 갈래를 없앤 판(두 자리가 한 하루에 **둘 다** 도는 꼴: `else` 를 지운다)이면 위 검사가 문다
    const bait = VC.replace(/(_econDayParts\(C, add\);\s*\n\s*)else (add\('econ')/, '$1$2');
    const forkB = /if \(T513_DAY_SLICE && [^\n]*tickWorldV2Parts[^\n]*\) _econDayParts\(C, add\);\s*\n\s*else add\('econ', \(\) => \{/.test(bait);
    ok(LB.spots(VC, bait) === 1 && (bait !== VC && !forkB), `ⓔ [자명 통과 금지] \`else\` 를 지운 미끼(손이 하루에 두 번 든다)면 갈래 검사가 **문다** · 미끼 바꾼 자리 ${LB.spots(VC, bait)}`, forkB ? '안 문다' : '문다'); }
  const hiBody = (VC.match(/function _lifeHandsIn\(vil\) \{[\s\S]*?\n\}/) || [''])[0];
  ok(/_t347Deliver\(vil, p\)/.test(hiBody) && /_t325Deliver\(vil, p\)/.test(hiBody) && !/ToGranary\(/.test(hiBody),
    'ⓔ ★같은 두 다리(`_t347Deliver`·`_t325Deliver`)를 부른다 — 회계를 새로 안 적었다(사본 0)');
  // ⓔ 기능 — 손이 곳간으로 · 목록 밖은 손에 · 헤드리스/끔은 아무것도 안 한다
  //   ★[T2206] 곁일(`T1422_SIDE_WORK` · T2130 켬 기본 b6d5482d6)은 `_lifeHandsIn` 첫 줄 `_t1422In` 에서 `vil._t1422Ms` · `_t1444Ms` 를 null 로 비워 칸을 남긴다 —
  //     이 절이 재는 것은 T347 · T325 손이라 곁일은 끔으로 못 박는다(그 칸은 곁일 하네스 몫).
  const hi = probe({ T347_FORAGE_ACT: '1', T325_WOOD_ACT: '1', T374_DEMAND_STOP: '1', T1422_SIDE_WORK: '0' }, `const V=require(${VP}); const P=V.__labProbe._t475Probe;
    const pl=new Map([[1,{inventory:{berry:3,herb:1,fiber:1}}],[2,{inventory:{wood:2}}],[3,{inventory:{}}]]);
    P.setDeps({players:pl,t347LootOf:()=>({berry:3,fiber:1,twig:1,herb:2})});
    const vil={npcPids:[1,2,3],econ:{storage:{},treasury:{},_t347Cells:2,_forageOutLast:20,_t347MixShare:0.5,_t347InflowToday:0,_t325Cells:3,_woodOutLast:10,_t325InflowToday:0,_forageActItems:['fruit','twig','herb']}};
    P.handsIn(vil);
    const r={ inv1:pl.get(1).inventory, inv2:pl.get(2).inventory, fin:vil.econ._t347InflowToday, win:vil.econ._t325InflowToday, pw:vil._t347PreWalked, pw2:vil._t325PreWalked, g:vil._t347Gran };
    const hl={npcPids:[3],econ:{storage:{},_t347Cells:2,_forageOutLast:20,_t347MixShare:0.5,_t347InflowToday:0,_t325Cells:3,_woodOutLast:10,_t325InflowToday:0}};
    P.handsIn(hl); r.hlKeys=Object.keys(hl).join(','); r.hlIn=hl.econ._t347InflowToday+hl.econ._t325InflowToday;
    console.log(JSON.stringify(r))`);
  ok(hi.inv1.berry === 0 && hi.inv1.herb === 0 && hi.inv1.fiber === 1 && hi.inv2.wood === 0,
    'ⓔ ★★[실행] 손 → 곳간(덤불 berry → fruit · 약초 · 목재) · 목록 밖 `fiber` 는 **손에 남는다**', JSON.stringify(hi.inv1));
  ok(hi.fin === 4 && hi.win === 2 && hi.g === 4 && hi.pw === 1 && hi.pw2 === 1,
    'ⓔ ★★[실행] 오늘치가 **이 틱 몫**으로 적힌다(채집 4 · 목재 2) · 곳간 계측 4 · 사람 수를 `_lifeDaily` 로 넘긴다(1 · 1)', `${hi.fin} · ${hi.win} · ${hi.g} · ${hi.pw}/${hi.pw2}`);
  ok(hi.hlKeys === 'npcPids,econ' && hi.hlIn === 0, 'ⓔ ★[실행] 헤드리스(손 0) — **아무것도 안 쓴다**(칸 하나도 안 생긴다 · 비트 동일)', hi.hlKeys);
  const hiOff = probe({ T347_FORAGE_ACT: '0', T325_WOOD_ACT: '0', T1422_SIDE_WORK: '0' }, `const V=require(${VP}); const P=V.__labProbe._t475Probe; let calls=0;
    P.setDeps({ players: { get: () => { calls++; return { inventory: { wood: 9, berry: 9 } }; } } });
    const vil={npcPids:[1,2],econ:{storage:{},_t347Cells:2,_t325Cells:3}}; P.handsIn(vil);
    console.log(JSON.stringify({ calls, keys:Object.keys(vil).join(',') }))`);
  ok(hiOff.calls === 0 && hiOff.keys === 'npcPids,econ', 'ⓔ ★★[실행 · 끔] 손잡이가 꺼지면 **한 명도 안 센다**(첫 줄에서 돌아간다 · 비트 동일)', `센 사람 ${hiOff.calls}`);
  // ⓔ ★정본 틱 8일 — 틱 **뒤**에 넣으면(종전 `_lifeDaily` 자리) 하루걸러 · **앞**에 넣으면 매일 (몸의 한 수는 "한 번 따면 손에 덤불 한 개체")
  const clk = probe({ T347_FORAGE_ACT: '1', T374_DEMAND_STOP: '1' }, `const V=require(${VP}); const E=require(${EP}); const P=V.__labProbe._t475Probe, P74=V.__labProbe._t374Probe;
    const run=(before)=>{ const v=E.createVillage({initialPop:10,name:'픽스처',fertility:1.0}); for (const n of v.npcs) n.currentJob='forager'; v.counts.forager=10;
      v._t347Cells=5; v._world={forageActItems:['fruit','twig','herb']}; const pl=new Map([[1,{inventory:{}}]]);
      P.setDeps({players:pl,t347LootOf:()=>({berry:${BN},fiber:1,twig:1})}); const vil={npcPids:[1],econ:v}; const picks=[], booked=[];
      for (let d=1; d<=8; d++) { if (before) P.handsIn(vil); E.tickVillage(v,d); if (!before) P.handsIn(vil);
        booked.push(+(v.dailyProductionBuf.fruit||0).toFixed(4)); let k=0; while(!P74.done(vil,'forager') && k<99){ pl.get(1).inventory.berry=(pl.get(1).inventory.berry||0)+${BN}; k++; } picks.push(k); }
      return { picks, booked, D:+((v._forageOutLast||0)*(v._t347MixShare||0)).toFixed(4) }; };
    console.log(JSON.stringify({ old: run(false), now: run(true) }))`);
  const zeroDays = (a) => a.filter((x) => x === 0).length;
  //   ★[T544] 곳간이 안 받은 몫이 손에 남아 이월되므로 종전 자리의 병은 "하루걸러 0" 이 아니라 **장부가 D 와 어긋나는 날**로 보인다(딴 날 0 도 한 번 이상)
  ok(clk.old.picks.length === 8 && zeroDays(clk.old.picks) >= 1 && clk.old.booked.slice(1).some((x) => Math.abs(x - clk.now.D) > 1e-6),
    'ⓔ ★★★[정본 틱 · 종전 자리] 틱 **뒤**에 손을 넣으면 어제 딴 것이 오늘 수요를 먹는다 ⇒ 딴 날·장부가 D 와 **어긋난다**', `딴 수 ${clk.old.picks.join(',')} · 장부 ${clk.old.booked.join(',')}`);
  ok(zeroDays(clk.now.picks) === 0 && clk.now.booked.slice(1).every((x) => x > 0 && Math.abs(x - clk.now.D) < 1e-6),
    'ⓔ ★★★[정본 틱 · 이 카드] 틱 **앞**에 넣으면 **매일** 따고 매일 장부에 `D·share` 가 오른다(두 시계가 한 시계)', `딴 수 ${clk.now.picks.join(',')} · 장부 ${clk.now.booked.join(',')} · D ${clk.now.D}`);
  // ⓕ 끔 비트 동일 · 직렬화 · 랩
  ok(/'_forageActItems',/.test(VC.slice(VC.indexOf('const SERIALIZE_SKIP'), VC.indexOf('const _serializeWarned'))),
    'ⓕ 마을 목록은 **저장 안 한다**(`SERIALIZE_SKIP` — 세는 값 · 하루 경계에서 다시 심는다 · 사본 0)');
  ok(/if \(!\(E\.T347_FORAGE_ACT \|\| E\.T325_WOOD_ACT(?: \|\| E\.T724_MINE_ACT)?\) \|\| !vil \|\| !vil\.econ\) return;/.test(hiBody),   // ★[PM 10-14] T724 셋째 항
    'ⓕ ★두 시계 한 줄은 손잡이 **첫 줄** 뒤다(끄면 곧장 돌아간다)');
  const labs = ['lab/마을실험실.html', 'lab/전쟁실험실.html'].map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n'));
  ok(labs.every((s) => !/_forageActItems\s*=[^=]/.test(s)), 'ⓕ 랩은 마을 목록 문을 **안 연다**(브라우저엔 군락이 없다 — T226·T347 과 같은 이유)');
  ok(/const own = Array\.isArray\(v\._forageActItems\) \? v\._forageActItems : null;\s*if \(own\) return own\.length \? own : null;/.test(C),
    'ⓕ ★econ 문은 **목록을 고르기만** 한다(표 0 · 수 0 — 마을 목록이 없으면 종전 한 글자도 안 바뀐다)');
}

// ── ⑱ [T490] 원판이 비면 밖으로 걷는다 — 팔 `T490_FORAGE_REACH`(★[T544 추신 ⓑ] 기본 켬 · 되돌림 `=0`) ─────────────────────────────
//   ⓐ 손잡이 기본 켬(★[T544 추신 ⓑ] 재민 #85) · 끄면(`=0`) 원판 그대로(밖 칸 0 · 칸 하나도 안 생긴다) · 켜면 원판 **뒤에** 붙는다
//   ⓑ 반경 = 하루 왕복 ∧ **도보 1시간**(★[T544 추신 ⓑ]) — `_t341TripsPerDay` 를 거리로 푼 값과 게임 1시간 걸음(정본 게임일) 중 가까운 쪽
//      (자의 60초 하루 42셀 = 왕복 · 실제 하루 120셀 = 도보 1시간 · 240초 하루 120셀 · 하네스가 정본 수로 다시 센다)
//   ⓒ 그날 몫만큼만 — 원판이 대면 0 · 모자라면 가까운 테두리부터 모자람이 찰 때까지 · 반경 밖은 안 본다
//   ⓓ path-core 걸음 — 물 건너 다리 없는 군락은 못 딴다 · 다리가 서면 딴다 · ★미끼: 직선만 보면 물 건너를 딴다(이 검사가 문다)
//   ⓔ 원판이 **비었으면** 그날 몫이 0 이어도 한 포기(게이트를 살린다) · ⓕ 수요 문이 없으면 아무것도 안 한다
//   ⓖ 원판 로지스틱·econ 무접촉 — 밖에서 딴 것은 `_t347Cut` 에 안 든다 · N·K 는 원판 · `sim/` 에 T490 글자 0
console.log('\n⑱ [T490] 원판이 비면 밖으로 걷는다 — 팔 `T490_FORAGE_REACH`(★[T544 추신 ⓑ] 기본 켬 · 되돌림 `=0`)');
{
  const VC = codeOf(VSRC), C = codeOf(SRC);
  const VP = JSON.stringify(path.join(ROOT, 'server', 'villages.js'));
  const MOVE = +((codeOf(ZSRC).match(/const MOVE_SPEED = (\d+);/) || [])[1]);
  const { WORLD } = require(path.join(ROOT, 'server', 'zone-config.js'));
  //   세계(자식 프로세스 공통): 마을 (100,100) · 원판 R · 원판 안 덤불 1 · 밖 (133,100)·(100,136) · 강 x=63 너머 (60,100) · 반경 밖 (150,100)
  const world = `const V=require(${VP}); const P=V.__labProbe._t490Probe, S=V.__labProbe._t400Probe, P75=V.__labProbe._t475Probe;
    const now={'110,100':[{type:'berry_bush',seedKey:'b0'}],'133,100':[{type:'berry_bush',seedKey:'b1'}],'100,136':[{type:'berry_bush',seedKey:'b2'}],'60,100':[{type:'berry_bush',seedKey:'b3'}],'150,100':[{type:'berry_bush',seedKey:'b4'}]};
    const water=new Set(); for (let y=0;y<200;y++) water.add('63,'+y);
    const mkTa=(bridge,none)=>({ isBlocked:(x,y)=> none ? false : (water.has(x+','+y) && !(bridge && x===63 && y===100)) });
    const deps={ moveSpeed:${MOVE}, dayPhaseRatio:${WORLD.dayPhaseRatio}, t347LootOf:()=>({berry:3,fiber:1,twig:1}), t347GrovesAtCell:(x,y,raw)=>now[x+','+y]||null };
    S.setup({ deps, ta: mkTa(false), dayMs: 60000 });
    const mk=(dem)=>({ ccx:100, ccy:100, econ:{ storage:{}, _t347Cells:1, _forageOutLast:dem*2, _t347MixShare:0.5, _t347InflowToday:0 } });
    const board=[{cx:110,cy:100,n:1}];`;
  const onEnv = { T347_FORAGE_ACT: '1', T374_DEMAND_STOP: '1', T490_FORAGE_REACH: '1' };
  // ⓐ 손잡이
  const k0 = probe({ T347_FORAGE_ACT: '1', T374_DEMAND_STOP: '1', T490_FORAGE_REACH: '0' }, `${world}
    const v=mk(7); const L=P75.scan(v,1); console.log(JSON.stringify({ on:P.on(), n:L.length, cells:v.econ._t347Cells, keys:Object.keys(v).filter((k)=>/_t490/.test(k)), list:L.map((c)=>c.cx+','+c.cy) }))`);
  const k1 = probe(onEnv, `${world}
    const v=mk(7); const L=P75.scan(v,1); console.log(JSON.stringify({ on:P.on(), n:L.length, cells:v.econ._t347Cells, ext:L.filter((c)=>c.ext).length, list:L.map((c)=>c.cx+','+c.cy), N:v._t347Groves.N, dbg:v._t490 }))`);
  ok(k0.on === false && k0.n === 1 && k0.cells === 1 && k0.keys.length === 0,
    'ⓐ ★★끄면(`=0`) 원판 그대로 — 밖 칸 0 · `_t490` 칸도 안 생긴다(비트 동일)', `목록 ${k0.list.join(' ')}`);
  const kd = probe({ T347_FORAGE_ACT: '1', T374_DEMAND_STOP: '1', T490_FORAGE_REACH: undefined }, `${world}
    const v=mk(7); const L=P75.scan(v,1); console.log(JSON.stringify({ on:P.on(), ext:L.filter((c)=>c.ext).length }))`);
  const ke = probe({ T347_FORAGE_ACT: '1', T374_DEMAND_STOP: '1', T490_FORAGE_REACH: '' }, `${world} console.log(JSON.stringify({ on:P.on() }))`);
  ok(kd.on === true && kd.ext === 1 && ke.on === true && /process\.env\.T490_FORAGE_REACH !== '0'/.test(VC),
    'ⓐ ★★★[T544 추신 ⓑ] 손잡이 **기본 켬**(키 없음 · 빈 문자열 둘 다 켬 · `0` 만 끔) — 기본 판이 밖 한 자리를 붙인다', `기본 ${kd.on}(밖 ${kd.ext}) · '' ${ke.on}`);
  ok(k1.on === true && k1.n === 2 && k1.ext === 1 && k1.list[0] === k0.list[0] && k1.cells === 2 && k1.N === 1,
    'ⓐ ★켜면 밖 자리가 원판 **뒤에** 붙는다(원판 먼저 딴다) · 게이트 칸에 든다 · N 은 원판 그대로', `목록 ${k1.list.join(' ')} · N ${k1.N}`);
  ok(/if \(_t490ReachOn\(\)\) \{ const ext = _t490Reach\(vil, cells, R\);/.test(VC) && (VC.match(/_t490Reach\(vil, cells, R\)/g) || []).length === 1,
    'ⓐ 부르는 자리는 `_t347Scan` 한 곳 · 손잡이 뒤');
  // ⓑ 반경 = 하루 왕복(정본 수로 다시 센다)
  const rb = probe(onEnv, `${world}
    const a=P.reachCells(); S.setup({ dayMs: ${WORLD.dayLengthMs} }); const b=P.reachCells(); S.setup({ dayMs: 240000 }); const c=P.reachCells(); S.setup({ dayMs: 60000 });
    const v={ ccx:100, ccy:100 }; console.log(JSON.stringify({ a, b, c, t1:P.trips(v, a*32, 1), t2:P.trips(v, (a+1)*32, 1), R:P.R() }))`);
  const trip = (dms) => Math.floor(MOVE * (dms * WORLD.dayPhaseRatio / 1000) / 2 / 32);
  const hour = Math.floor(MOVE * (WORLD.dayLengthMs / 24 / 1000) / 32);   // ★[T544 추신 ⓑ] 도보 1시간 = 게임 1시간(정본 게임일 ÷ 24) × 걸음
  const want = (dms) => Math.min(trip(dms), hour);
  ok(rb.a === want(60000) && rb.b === want(WORLD.dayLengthMs) && rb.c === want(240000),
    'ⓑ ★★반경 = min(하루 왕복 = 걸음 × 낮 초 ÷ 2 · 도보 1시간) — 정본 수(존 걸음 · `WORLD.dayPhaseRatio` · 정본 게임일)로 다시 센 값과 같다',
    `자의 하루 60초 ${rb.a}셀(왕복 ${trip(60000)}) · 240초 ${rb.c}셀(왕복 ${trip(240000)}) · 실제 하루 ${rb.b}셀(왕복 ${trip(WORLD.dayLengthMs)} · 도보 1시간 ${hour})`);
  ok(hour === 120 && rb.b === 120 && rb.c === 120 && trip(240000) > 120,
    'ⓑ ★★[T544 추신 ⓑ · 재민 #85] 실제 하루의 반경은 **도보 1시간 = 120셀(120 m)** — 하루 왕복(1,007셀)이 아니다 · 시험 시계가 길어도 120 에서 묶인다', `도보 1시간 ${hour}셀`);
  ok(rb.t1 >= 1 && rb.t2 === 0, 'ⓑ ★그 반경이 `_t341TripsPerDay` 의 경계다 — 반경까지 하루 한 번 오가고, 한 칸 더면 0', `${rb.t1} → ${rb.t2}`);
  // ⓒ 그날 몫만큼만
  const rc = probe(onEnv, `${world}
    const f=(dem)=>{ const r=P.reach(mk(dem), board, P.R()); return { n:r.cells.length, at:r.cells.map((c)=>c.cx+','+c.cy), dbg:r.dbg }; };
    console.log(JSON.stringify({ carry:f(2), need3:f(7), all:f(30) }))`);
  ok(rc.carry.n === 0, 'ⓒ ★원판이 그날 몫을 대면(단위 4 ≥ 몫 2) **밖에 안 나간다**', JSON.stringify(rc.carry.dbg));
  ok(rc.need3.n === 1 && rc.need3.at[0] === '133,100',
    'ⓒ ★★모자람 3 — 가장 가까운 테두리(33)의 한 포기에서 **멈춘다**(더 먼 (100,136) 은 안 본다)', rc.need3.at.join(' '));
  ok(rc.all.at.join(' ') === '133,100 100,136' && !rc.all.at.includes('150,100'),
    'ⓒ ★모자람이 커도 반경(42셀) 밖 (150,100)은 **안 본다** · 차례 = 가까운 테두리부터', `${rc.all.at.join(' ')} · 멀어 못 간 칸 ${rc.all.dbg.far}`);
  // ⓓ path-core 걸음 — 물 · 다리 · 미끼
  const rd = probe(onEnv, `${world}
    const g=(ta)=>{ S.setup({ ta }); const r=P.reach(mk(30), board, P.R()); return { at:r.cells.map((c)=>c.cx+','+c.cy+'@'+c.d), wet:r.dbg.wet }; };
    console.log(JSON.stringify({ river:g(mkTa(false)), bridge:g(mkTa(true)), straight:g(mkTa(false,true)) }))`);
  ok(!rd.river.at.some((s) => s.startsWith('60,100')) && rd.river.wet === 1,
    'ⓓ ★★물 건너 다리 없는 군락은 **못 딴다**(직선 40셀 < 반경 42 인데도 · path-core 가 길을 못 낸다)', `${rd.river.at.join(' ')} · 물에 막힘 ${rd.river.wet}`);
  ok(rd.bridge.at.some((s) => s.startsWith('60,100@')) && +rd.bridge.at.find((s) => s.startsWith('60,100@')).split('@')[1] >= 40,
    'ⓓ ★다리(63,100)가 서면 딴다 — 걸음 칸 수로(직선 이상)', rd.bridge.at.join(' '));
  ok(rd.straight.at.some((s) => s.startsWith('60,100')),
    'ⓓ ★★미끼 — 직선만 보면(막힘 0) 물 건너를 **딴다** — 이 검사가 그 판을 문다');
  // ⓔ 원판이 비면 · ⓕ 수요 문 끔
  const re = probe(onEnv, `${world}
    const r=P.reach(mk(0), [], P.R()); console.log(JSON.stringify({ n:r.cells.length, at:r.cells.map((c)=>c.cx+','+c.cy) }))`);
  ok(re.n === 1, 'ⓔ ★★원판이 **비었으면** 그날 몫이 0 이어도 한 포기를 찾는다(게이트를 살린다 — 이튿날 수요가 선다)', re.at.join(' '));
  const rf = probe({ T347_FORAGE_ACT: '1', T374_DEMAND_STOP: '0', T490_FORAGE_REACH: '1' }, `${world}
    const r=P.reach(mk(30), board, P.R()); const e=P.reach(mk(0), [], P.R()); console.log(JSON.stringify({ n:r.cells.length, e:e.cells.length }))`);
  ok(rf.n === 0 && rf.e === 0, 'ⓕ ★수요 문(`T374_DEMAND_STOP`)이 없으면 **아무것도 안 한다** — "그날 몫" 이 없다(끝없이 넓히지 않는다)');
  // ⓖ 원판 로지스틱·econ 무접촉
  ok(/if \(sk && !c\.ext\) \(vil\._t347Cut \|\| \(vil\._t347Cut = \[\]\)\)\.push\(sk\);/.test(VC),
    'ⓖ ★밖에서 딴 것은 원판 로지스틱(`_t347Cut`)에 **안 든다** — 그 종의 제 주기(T122)로 돌아온다');
  ok(!/T490/.test(C), 'ⓖ ★econ(`sim/economy-sim.js`)에 T490 글자 **0** — 여덟 수가 움직일 자리가 없다');
  ok(/if \(c\.ext\) vx \+= \(c\.n \| 0\); else groves \+= \(c\.n \| 0\);/.test(VC), 'ⓖ `/perf` 군락 합은 원판만 · 밖은 따로(`reach`)');
}

// ── ⑲ [T495] 부분 수확 — 개체가 아니라 단위로 딴다 · 팔 `T495_PARTIAL_PICK`(★[T510] 기본 켬 · 되돌림 `=0`) ──────────────────────
//   ⓐ 손잡이 기본 켬(T510 · ★PM 승격) · 끄면(`=0`) 문이 한 번도 안 불린다 · 계측 칸이 안 생긴다 · 존 장부를 짓지도 읽지도 않는다(끔 비트 동일)
//   ⓑ 생활층 한 번(`_t495Visit`) — 그날 남은 몫(⌈남은 수요⌉)까지만 · 그 마을 목록 차례로 · 곳간은 수요에서 자른다
//   ⓒ 빈 개체만 되살릴 목록(`_t347Cut`)에 든다 · 원판 밖(T490)은 안 든다 · 되살이는 개체 수로 그대로
//   ⓓ 존 문(`_t495PickAt`) — 존을 **자식 프로세스에서 띄워** 정본 문을 두드린다: 단위만 빠지고 개체는 서 있다 ·
//      장부·DB 에 딴 것이 적힌다 · 다 따면 벤 장부로(색인에서 빠진다 · 장부 줄 지움) · 되살면 온전 · 재부팅해도 남은 단위 그대로
//   ⓔ 플레이어·NPC 채집은 **남은 단위만** 받는다(두 자리 모두 같은 문 `_t495Rest`) · ⓕ econ 무접촉
console.log('\n⑲ [T495] 부분 수확 — 개체가 아니라 단위로 딴다 · 팔 `T495_PARTIAL_PICK`(★[T510] 기본 켬 · 되돌림 `=0`)');
{
  const VC = codeOf(VSRC), ZC = codeOf(ZSRC), C = codeOf(SRC);
  const VP = JSON.stringify(path.join(ROOT, 'server', 'villages.js'));
  // ⓐ 손잡이 · 끔 비트 동일(정적 — 부르는 자리는 손잡이 뒤 한 곳씩)
  //   ★[T510] 기본 켬 — 손잡이를 **안 주면** 켬(바깥 env 가 새지 않게 `undefined` 로 지운다) · `0` 만 끔
  const onOf = `const V=require(${VP}); console.log(JSON.stringify({ on: V.__labProbe._t495Probe.on() }))`;
  const def = probe({ T347_FORAGE_ACT: '1', T374_DEMAND_STOP: '1', T495_PARTIAL_PICK: undefined }, onOf);
  const off = probe({ T347_FORAGE_ACT: '1', T374_DEMAND_STOP: '1', T495_PARTIAL_PICK: '0' }, onOf);
  ok(def.on === true && off.on === false, 'ⓐ ★★`T495_PARTIAL_PICK` 가 **기본 켬**이다(★[T510] PM 승격 · 되돌림 `=0` 만 끔)', `기본 ${def.on} · =0 ${off.on}`);
  ok(/const _t495 = _t495On\(\) && !!state\.deps\.t495PickAt;/.test(VC) && (VC.match(/_t495Visit\(vil, c, peek\[0\]/g) || []).length === 1
    && /if \(_t495\) \{\s*_t495Order = \[\];[\s\S]{0,400}vil\._t347Dbg\.units = 0; vil\._t347Dbg\.empt = 0; vil\._t347Dbg\.part = 0;/.test(VC),
    'ⓐ ★끄면(`=0`) 헤드리스 루프가 **종전 갈래 그대로**다 — 단위 갈래는 손잡이 뒤 한 곳 · 계측 칸(units·empt·part)도 켠 팔만');
  const DBC = codeOf(fs.readFileSync(path.join(ROOT, 'server', 'zone-local-db.js'), 'utf8'));
  ok(/if \(_t495On\(\)\) \{[\s\S]{0,200}db\.getAllPickedSeeds\(\)/.test(ZC) && /function _picked\(\) \{\s*if \(_pickedStmts\) return _pickedStmts;\s*db\.exec\(`\s*CREATE TABLE IF NOT EXISTS picked_seeds/.test(DBC)
    && (DBC.match(/CREATE TABLE IF NOT EXISTS picked_seeds/g) || []).length === 1,
    'ⓐ ★끄면(`=0`) 존이 부분 수확 장부를 **읽지도 짓지도** 않는다(표는 처음 부를 때 짓는다 · DB 한 바이트도 안 바뀐다)');
  // ⓑⓒ 생활층 한 번 — 가짜 세계(개체 셋 · 딴 것 장부)는 이 하네스의 픽스처다 · 존 문 자체는 ⓓ 가 정본으로 두드린다
  const world = `const V=require(${VP}); const P=V.__labProbe._t495Probe, S=V.__labProbe._t400Probe;
    const L={b0:{berry:2,fiber:1,twig:1},b1:{berry:2,fiber:1,twig:1},h0:{herb:2}}; const taken={}; const gone=new Set();
    const rest=(k)=>{ const o={}; for (const [h,n] of Object.entries(L[k])) { const r=n-((taken[k]||{})[h]||0); if (r>0) o[h]=r; } return o; };
    const pickAt=(cx,cy,order,want,worth)=>{ const k=cx===110?'b0':cx===111?'b1':'h0'; if (gone.has(k)) return null; const r=rest(k); const took={}; let n=0;
      for (const h of order) { if (n>=want) break; const a=r[h]||0; if (!(a>0)) continue; const t=Math.min(a,want-n); took[h]=t; n+=t; }
      let left=0; for (const h of worth) left+=Math.max(0,(r[h]||0)-(took[h]||0));
      if (!(left>0)) { gone.add(k); delete taken[k]; return { took, n, emptied:1, seedKey:k }; }
      taken[k]=taken[k]||{}; for (const h in took) taken[k][h]=(taken[k][h]||0)+took[h]; return { took, n, emptied:0, seedKey:k }; };
    S.setup({ deps:{ t495RestOf:(e)=>rest(e.seedKey), t495PickAt:pickAt, t347LootOf:(e)=>(e.type==='herb'?{herb:2}:e.type==='berry_bush'?{berry:2,fiber:1,twig:1}:L[e.seedKey]) } });
    V.__labProbe._t475Probe.itemsFor(['berry_bush','herb']);   // 손 이름 짝(berry → fruit)은 세계 목록이 세운다(하루 머리에 이미 서 있는 그것)
    const mk=(D)=>({ econ:{ storage:{}, _forageOutLast:D*2, _t347MixShare:0.5, _t347InflowToday:0 }, _t347Dbg:{ pick:0 } });
    const order=['berry','twig','herb'], worth=['berry','twig','herb'], keep=['fruit','twig','herb'];
    const day=(v)=>{ v.econ._t347InflowToday=0; };`;
  const on5 = { T347_FORAGE_ACT: '1', T374_DEMAND_STOP: '1', T495_PARTIAL_PICK: undefined };   // ★[T510] 기본(켬)
  const rb = probe(on5, `${world}
    const v=mk(0.6); const c={cx:110,cy:100}; const out=[];
    for (let d=0; d<3; d++) { day(v); const r=P.visit(v,c,{seedKey:'b0'},order,worth,keep); out.push({ r, g:+(v._t347Gran||0).toFixed(4), cut:(v._t347Cut||[]).slice(), st:+(v.econ.storage.fruit||0).toFixed(4), tw:+(v.econ.storage.twig||0).toFixed(4) }); }
    const w=mk(2.3); day(w); const r2=P.visit(w,{cx:111,cy:100,ext:1},{seedKey:'b1'},order,worth,keep);
    const x=mk(0.6); day(x); const r3=P.visit(x,{cx:112,cy:100},{seedKey:'h0'},['berry','twig'],worth,['fruit','twig']);
    console.log(JSON.stringify({ out, r2, cut2:(w._t347Cut||[]).length, dbg2:w._t347Dbg, r3, on:P.on() }))`);
  ok(rb.on === true && rb.out[0].r.n === 1 && rb.out[0].r.emptied === 0 && rb.out[0].cut.length === 0 && Math.abs(rb.out[0].g - 0.6) < 1e-9,
    'ⓑ ★★몫 0.6 인 날 — **한 단위만** 딴다(열매 한 알 · 개체는 선 채) · 곳간엔 몫만큼(0.6 — 넘친 0.4 는 ★[T544] 짐에)', JSON.stringify(rb.out[0]));
  ok(rb.out[1].r.n === 1 && rb.out[1].r.emptied === 0 && rb.out[2].r.n === 1 && rb.out[2].r.emptied === 1 && rb.out[2].cut.join() === 'b0',
    'ⓒ ★★덤불 한 개체(걷는 단위 셋)가 **사흘**을 댄다 — 셋째 날 비어서야 되살릴 목록에 든다(되살이는 개체 수로 그대로)', rb.out.map((o) => `${o.r.n}${o.r.emptied ? '·빔' : ''}`).join(' → '));
  ok(rb.out[2].tw > 0 && rb.out[0].st > 0, 'ⓑ 차례는 **그 마을 목록 차례**(열매 먼저 · 잔가지는 열매가 다 한 뒤)', `열매 ${rb.out[2].st} · 잔가지 ${rb.out[2].tw}`);
  ok(rb.r2.n === 3 && rb.r2.emptied === 1 && rb.cut2 === 0 && rb.dbg2.units === 3 && rb.dbg2.empt === 1 && rb.dbg2.xpick === 1,
    'ⓒ ★몫 2.3 → ⌈2.3⌉ = 3 단위 · 개체가 비어도 **원판 밖(T490)** 은 되살릴 목록에 안 든다(제 주기)', JSON.stringify(rb.r2));
  ok(rb.r3 === null, 'ⓑ ★그 마을 목록에 없는 종(풀 — 목록 열매·잔가지)은 **손대지 않는다**(셀 넘김 · 개체 무변)');
  // ⓓ 존 문 — 자식 프로세스에서 존을 띄운다(임시 DB · 마을 끔 · T347 셀 색인은 관측자 없이 선다)
  const TMP = `/tmp/t495-forage-${process.pid}.db`;
  const rm = () => { for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } };
  rm();
  const ZP = JSON.stringify(path.join(ROOT, 'server', 'zone.js'));
  const zenv = (on) => ({ ZONE_ID: 'hanbando', DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0',
    PORT: String(require('./lib-port').port(39300)), T495_PARTIAL_PICK: on ? undefined : '0', T2261_BERRY_SEASON: '0' });   // ★[T510] 켬 = 기본(안 줌) · 끔 = `0` · ★[T2333] 새 세계 날 0(3월) 덤불로 장부를 재므로 열매 철은 끈다(철은 ㉕ 가 잰다)
  //   존은 부팅 말을 stdout 에 쓴다 — 답은 표지(`@@T495@@`) 뒤 한 줄만 읽는다
  const zprobe = (env, js) => { const o = execFileSync(process.execPath, ['-e', js], { env: Object.assign({}, process.env, env), stdio: 'pipe' }).toString(); const i = o.lastIndexOf('@@T495@@'); return JSON.parse(o.slice(i + 8).split('\n')[0]); };
  const zboot = `const _l=console.log; console.log=()=>{}; console.warn=()=>{}; const Z=require(${ZP}); const H=Z.__testBind(); console.log=_l;
    const OUT=(o)=>{ process.stdout.write('\\n@@T495@@'+JSON.stringify(o)+'\\n'); process.exit(0); };
    let F=null; for (let y=1000; y<1400 && !F; y++) for (let x=500; x<900 && !F; x++) { const a=H._t347GrovesAtCell(x,y); if (a && a.length && a[0].type==='berry_bush') F={x,y,k:a[0].seedKey}; }
    const at=()=> (H._t347GrovesAtCell(F.x,F.y)||[]).find((e)=>e.seedKey===F.k)||null;
    const O=['berry','twig','herb'];`;
  let rd = null, rr = null, ro = null;
  try {
    rd = zprobe(zenv(true), `${zboot}
      const e0=at(); const full=H.lootOfResource(e0); const rest0=H._t495RestOf(e0); const same=H._t495Rest(e0,full)===full;
      const p1=H._t495PickAt(F.x,F.y,O,1,O); const e1=at(); const rest1=H._t495RestOf(e1); const npc1=H._t495Rest(e1,H.lootOfResource(e1)); const led1=JSON.stringify(H.pickedSeeds.get(F.k)); const db1=H.db.getAllPickedSeeds().length;
      OUT({ F, same, rest0, p1, stand1:!!e1, rest1, npc1, led1, db1 });`);
    rr = zprobe(zenv(true), `${zboot}
      const e0=at(); const rest0=H._t495RestOf(e0);
      const p2=H._t495PickAt(F.x,F.y,O,9,O); const e2=at(); const harv=H.harvestedSeeds.has(F.k); const led2=H.pickedSeeds.has(F.k); const db2=H.db.getAllPickedSeeds().length;
      const u=H._t341Unharvest(F.k); const e3=at(); const rest3=e3?H._t495RestOf(e3):null;
      OUT({ rest0, p2, stand2:!!e2, harv, led2, db2, u, stand3:!!e3, rest3 });`);
    // 재부팅 판 — 한 단위를 딴 채 끝낸 DB 를 **끈 팔(`=0`)**로 다시 띄우면 장부를 안 읽는다(온전 · 비트 동일)
    zprobe(zenv(true), `${zboot} H._t495PickAt(F.x,F.y,O,1,O); OUT({});`);
    ro = zprobe(zenv(false), `${zboot} const e=at(); OUT({ n:H.pickedSeeds.size, loot:H._t495Rest(e,H.lootOfResource(e,{day:0})) });`);
  } catch (e) { console.log('  · [상황] 존 자식 프로세스 실패: ' + String(e.message || e).slice(0, 200)); }
  rm();
  ok(!!rd && rd.same === true && rd.rest0.berry === 2 && rd.rest0.twig === 1,
    'ⓓ ★장부가 비면 남은 전리품 = **정본 그 객체 그대로**(끔·온전 개체 비트 동일)', rd && JSON.stringify(rd.rest0));
  ok(!!rd && rd.p1.n === 1 && rd.p1.took.berry === 1 && rd.p1.emptied === 0 && rd.stand1 === true && rd.rest1.berry === 1 && rd.rest1.twig === 1,
    'ⓓ ★★존 문 — **한 단위만** 빠지고 개체는 **서 있다**(색인이 그대로 돌려준다 · 남은 열매 1 · 잔가지 1)', rd && JSON.stringify(rd.p1));
  ok(!!rd && rd.led1 === '{"berry":1}' && rd.db1 === 1, 'ⓓ ★딴 것이 장부와 DB 에 **같이** 적힌다(온전한 개체는 안 적는다 · `fish_cells` 문법)', rd && `${rd.led1} · DB ${rd.db1}행`);
  ok(!!rr && rr.rest0.berry === 1 && rr.p2.n === 2 && rr.p2.emptied === 1 && rr.stand2 === false && rr.harv === true && rr.led2 === false && rr.db2 === 0,
    'ⓓ ★★재부팅해도 남은 단위 그대로(열매 1) · 남은 것을 다 따면 **빈 개체** — 색인에서 빠지고 벤 장부로 · 장부 줄·DB 행을 지운다', rr && JSON.stringify(rr.p2));
  ok(!!rr && rr.u === 1 && rr.stand3 === true && rr.rest3 && rr.rest3.berry === 2 && rr.rest3.twig === 1,
    'ⓓ ★되살면(`_t341Unharvest` · 원판 로지스틱의 그 문) **온전하다**', rr && JSON.stringify(rr.rest3));
  ok(!!ro && ro.n === 0 && ro.loot && ro.loot.berry === 2,
    'ⓐ ★★끈 팔(`=0`)로 다시 띄우면 장부를 **안 읽는다** — 한 단위 딴 개체도 온전(끄면 종전 그대로)', ro && JSON.stringify(ro));
  // ⓔ 플레이어·NPC 채집 — 같은 문(`_t495Rest`)으로 남은 단위만
  ok(!!rd && rd.npc1.berry === 1, 'ⓔ ★NPC 채집이 받는 전리품 = **남은 단위**(한 알 딴 덤불은 열매 1)', rd && JSON.stringify(rd.npc1));
  ok(/const loot = _t495Rest\(r, lootOfResource\(r\)\);/.test(ZC) && /const loot = _t495Rest\(best, lootOfResource\(best, \{ day: zoneGameDay\(\) \}\)\);/.test(ZC),
    'ⓔ ★플레이어 채집(`gatherResource`)·NPC 채집(걷는 몸) **두 자리 모두** 같은 문을 지난다(세계가 단위를 새로 만들지 않는다)');
  // ⓕ econ 무접촉
  ok(!/T495/.test(C), 'ⓕ ★econ(`sim/economy-sim.js`)에 T495 글자 **0** — 곳간 입구·수요 문·로지스틱 그대로(여덟 수가 움직일 자리가 없다)');
}

// ── ⑳ [T544] 넘침의 행방 — 곳간이 안 받은 몫은 짐에 · 작은 몫은 내일과 합친다 ──────────────────────
//   ⓐ 정적 — 세 갈래(단위로 · 개체째 · 몸)가 곳간이 안 받은 몫을 **버리는 줄 0** · 바닥 떨굼 문 0
//   ⓑ 단위로 딴 날 — 딴 = 곳간 + 짐(항등) · 목록 밖 손(`extra` · 섬유)도 짐에
//   ⓒ 이튿날 짐이 먼저 든다(그날 몫만큼 · 나머지는 짐에)
//   ⓓ 작은 몫 — 한 단위 안 되면 오늘 안 따고(`hold`) 수요 문 오늘치에 음수로 남긴다 ⇒ 내일 몫과 합친다
//   ⓔ econ — 오늘치 음수는 남은 몫에 더해진다(채집만 · 어부·나무꾼 무변) · 틱은 음수를 안 비운다
//   ⓕ 몸 갈래 — 넣은 만큼만 손에서 뺀다 · ⓖ 수요 문 끔 — 미룸 0 · 짐 0(다 든다) · ⓗ 존 문 — 빈 개체의 목록 밖 손을 돌려준다
console.log('\n⑳ [T544] 넘침의 행방 — 곳간이 안 받은 몫은 짐에 · 작은 몫은 내일과 합친다');
{
  const VC = codeOf(VSRC), ZC = codeOf(ZSRC);
  const VP = JSON.stringify(path.join(ROOT, 'server', 'villages.js'));
  const body = (name) => (VC.match(new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}')) || [''])[0];
  const vis = body('_t495Visit'), del = body('_t347Deliver'), pin = body('_t544PackIn');
  const hl = VC.slice(VC.indexOf('const _t544Seen = new Set();'), VC.indexOf('vil._t347Deliv = +((vil._t347Deliv || 0) + u).toFixed(6);'));
  ok(/_t544PackPut\(vil, h, a - g\)/.test(vis) && /_t544PackPut\(vil, h, a - g\)/.test(hl) && /npc\.inventory\[h\] = r > 1e-9 \? r : 0;/.test(del),
    'ⓐ ★★★세 갈래 모두 곳간이 안 받은 몫(`a − g`)을 **어딘가에** 둔다 — 단위로·개체째는 짐 · 몸은 손(종전: 버림 · 손 0)');
  ok(!/Ground|Drop/.test(vis + del + pin + hl) && /if \(res\.extra\) for \(const h in res\.extra\) _t544PackPut\(vil, h, res\.extra\[h\]\)/.test(vis),
    'ⓐ ★바닥에 놓는 문은 **안 불린다**(바닥 실물은 회부) · 빈 개체가 들고 있던 목록 밖 손(`extra`)도 짐에');
  const world = `const V=require(${VP}); const P=V.__labProbe._t495Probe, P5=V.__labProbe._t544Probe, S=V.__labProbe._t400Probe;
    const L={b0:{berry:2,fiber:1,twig:1}}; const taken={}; const gone=new Set();
    const rest=(k)=>{ const o={}; for (const [h,n] of Object.entries(L[k])) { const r=n-((taken[k]||{})[h]||0); if (r>0) o[h]=r; } return o; };
    const pickAt=(cx,cy,order,want,worth)=>{ const k='b0'; if (gone.has(k)) return null; const r=rest(k); const took={}; let n=0;
      for (const h of order) { if (n>=want) break; const a=r[h]||0; if (!(a>0)) continue; const t=Math.min(a,want-n); took[h]=t; n+=t; }
      let left=0; for (const h of worth) left+=Math.max(0,(r[h]||0)-(took[h]||0));
      if (!(left>0)) { gone.add(k); const extra={}; for (const h in r) { const e=(r[h]||0)-(took[h]||0); if (e>0) extra[h]=e; } return { took, n, emptied:1, seedKey:k, extra }; }
      taken[k]=taken[k]||{}; for (const h in took) taken[k][h]=(taken[k][h]||0)+took[h]; return { took, n, emptied:0, seedKey:k }; };
    S.setup({ deps:{ t495RestOf:(e)=>rest(e.seedKey), t495PickAt:pickAt, t347LootOf:(e)=>(e.type==='herb'?{herb:2}:{berry:2,fiber:1,twig:1}) } });
    V.__labProbe._t475Probe.itemsFor(['berry_bush','herb']);
    const mk=(D)=>({ econ:{ storage:{}, _forageOutLast:D*2, _t347MixShare:0.5, _t347InflowToday:0 }, _t347Dbg:{ pick:0 } });
    const order=['berry','twig','herb'], worth=['berry','twig','herb'], keep=['fruit','twig','herb'];`;
  const on = { T347_FORAGE_ACT: '1', T374_DEMAND_STOP: '1', T495_PARTIAL_PICK: undefined };
  const r = probe(on, `${world}
    const v=mk(2.3); const r1=P.visit(v,{cx:110,cy:100},{seedKey:'b0'},order,worth,keep);
    const d1={ took:r1.n, gran:+(v._t347Gran||0).toFixed(4), pack:JSON.parse(JSON.stringify(v.econ._t544Pack||{})), sum:P5.sum(v) };
    v.econ._t347InflowToday=0; v.econ._forageOutLast=0.8;                      // 이튿날 — 틱이 양수 오늘치를 장부에 옮기고 비웠다 · 새 몫 0.4
    const g2=P5.packIn(v,keep); const d2={ g2:+g2.toFixed(4), pack:JSON.parse(JSON.stringify(v.econ._t544Pack||{})), inflow:v.econ._t347InflowToday };
    const w=mk(0.35); const h1=P5.hold(w); const i1=w.econ._t347InflowToday;   // 첫날 몫 0.35 — 미룬다
    w.econ._forageOutLast=0.8; const l2=V.__labProbe._t544Probe && require(${EP}).forageDemandLeft(w.econ); const h2=P5.hold(w); const i2=w.econ._t347InflowToday;
    const l3=require(${EP}).forageDemandLeft(w.econ); const h3=P5.hold(w);
    const cap3=require(${EP}).forageToGranary(w.econ,'fruit',2);                   // 한 단위가 찼다 — 미룬 몫까지 곳간이 받는다
    const npc={inventory:{berry:3,fiber:1}}; const b=mk(0.4); const gb=P5.deliver(b,npc);
    console.log(JSON.stringify({ d1, d2, h1, i1, l2:+l2.toFixed(4), h2, i2, l3:+l3.toFixed(4), h3, cap3:+cap3.toFixed(4), gb:+gb.toFixed(4), inv:npc.inventory }))`);
  ok(r.d1.took === 3 && Math.abs(r.d1.gran - 2.3) < 1e-9 && Math.abs(r.d1.sum.pk - 0.7) < 1e-9 && Math.abs(r.d1.took - r.d1.gran - r.d1.sum.pk) < 1e-9,
    'ⓑ ★★★몫 2.3 — ⌈2.3⌉ = 3 단위를 따서 곳간 2.3 · **짐 0.7**(딴 = 곳간 + 짐 · 항등 · 종전은 0.7 이 사라졌다)', JSON.stringify(r.d1));
  ok(r.d1.pack.fiber === 1 && r.d1.sum.pko === 1, 'ⓑ ★빈 개체의 목록 밖 손(섬유 1)도 짐에 — 곳간 재화가 아니라 안 든다(`pko`)', JSON.stringify(r.d1.sum));
  ok(Math.abs(r.d2.g2 - 0.4) < 1e-9 && Math.abs(r.d2.pack.twig - 0.3) < 1e-9 && r.d2.pack.fiber === 1 && Math.abs(r.d2.inflow - 0.4) < 1e-9,
    'ⓒ ★★이튿날 **짐이 먼저** 든다 — 그날 몫 0.4 만큼(잔가지 0.7 → 0.3) · 나머지는 짐에 그대로', JSON.stringify(r.d2));
  ok(r.h1 === 1 && Math.abs(r.i1 + 0.35) < 1e-9 && Math.abs(r.l2 - 0.75) < 1e-9 && r.h2 === 1 && Math.abs(r.i2 + 0.75) < 1e-9,
    'ⓓ ★★★몫 0.35 — 오늘 **안 딴다**(오늘치 −0.35) · 이튿날 몫 0.4 와 **합쳐** 0.75 — 또 안 딴다(−0.75)', `${r.h1} ${r.i1} → ${r.l2} ${r.h2} ${r.i2}`);
  ok(Math.abs(r.l3 - 1.15) < 1e-9 && r.h3 === 0 && Math.abs(r.cap3 - 1.15) < 1e-9,
    'ⓓ ★★셋째 날 1.15 — 한 단위가 차서 **딴다** · 곳간은 미룬 몫까지 받는다(1.15 · 새 상수 0)', `${r.l3} · 미룸 ${r.h3} · 곳간 ${r.cap3}`);
  ok(Math.abs(r.gb - 0.4) < 1e-9 && Math.abs(r.inv.berry - 2.6) < 1e-9 && r.inv.fiber === 1,
    'ⓕ ★★몸 갈래 — 손 열매 3 · 몫 0.4 → 곳간 0.4 · **손 2.6**(종전 0) · 목록 밖 섬유는 손에 그대로', JSON.stringify(r.inv));
  // ⓔ econ — 오늘치 음수 · 어부·나무꾼 무변 · 틱은 음수를 안 비운다
  const ec = probe(on, `const E=require(${EP});
    const f=E.forageDemandLeft({_forageOutLast:2,_t347MixShare:0.5,_t347InflowToday:-0.3});
    const fi=E.fishDemandLeft({_fishOutLast:2,_t312InflowToday:0.5}), wd=E.woodDemandLeft({_woodOutLast:2,_t325InflowToday:0});
    const v=E.createVillage({initialPop:10,name:'픽스처',fertility:1.0}); v._t347InflowToday=-0.3; E.tickVillage(v,1); const neg=v._t347InflowToday;
    const u=E.createVillage({initialPop:10,name:'픽스처2',fertility:1.0}); u._t347InflowToday=0.5; u._t347InByItem={fruit:0.5}; E.tickVillage(u,1); const pos=u._t347InflowToday;
    console.log(JSON.stringify({ f:+f.toFixed(4), fi, wd, neg, pos }))`);
  ok(Math.abs(ec.f - 1.3) < 1e-9 && ec.fi === 1.5 && ec.wd === 2,
    'ⓔ ★★econ `actDemandLeft` — 오늘치 **음수**는 남은 몫에 더해진다(1 + 0.3) · 어부·나무꾼은 종전 그대로(1.5 · 2)', JSON.stringify(ec));
  ok(ec.neg === -0.3 && ec.pos === 0, 'ⓔ ★★econ 틱은 **양수만** 장부에 옮기고 비운다 — 미룬 몫(음수)은 이튿날로 넘어간다(새 칸 0)', `음수 ${ec.neg} · 양수 ${ec.pos}`);
  // ⓖ 수요 문 끔 — 미룸 0 · 짐 0
  const off = probe({ T347_FORAGE_ACT: '1', T374_DEMAND_STOP: '0', T495_PARTIAL_PICK: undefined }, `${world}
    const v=mk(0.35); const h=P5.hold(v); const r1=P.visit(v,{cx:110,cy:100},{seedKey:'b0'},order,worth,keep);
    console.log(JSON.stringify({ h, n:r1.n, gran:+(v._t347Gran||0).toFixed(4), sum:P5.sum(v), inflow:v.econ._t347InflowToday }))`);
  ok(off.h === 0 && off.n === 3 && off.gran === 3 && off.sum.pk === 0,
    'ⓖ ★수요 문 끔(`=0` · `Infinity`) — 미룸 0 · 딴 3 이 **다** 곳간에(짐 0) · 끈 판 곳간 비트 동일', JSON.stringify(off));
  // ⓗ 존 문 — 빈 개체가 들고 있던 목록 밖 손을 돌려준다(자식 존 · 정본 문)
  const TMP = `/tmp/t544-forage-${process.pid}.db`;
  const rm = () => { for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } };
  rm();
  const ZP = JSON.stringify(path.join(ROOT, 'server', 'zone.js'));
  let rz = null;
  try {
    const o = execFileSync(process.execPath, ['-e', `const _l=console.log; console.log=()=>{}; console.warn=()=>{}; const Z=require(${ZP}); const H=Z.__testBind(); console.log=_l;
      let F=null; for (let y=1000; y<1400 && !F; y++) for (let x=500; x<900 && !F; x++) { const a=H._t347GrovesAtCell(x,y); if (a && a.length && a[0].type==='berry_bush') F={x,y,k:a[0].seedKey}; }
      const O=['berry','twig','herb']; const full=H.lootOfResource(H._t347GrovesAtCell(F.x,F.y)[0],{day:0}); const p=H._t495PickAt(F.x,F.y,O,9,O);
      process.stdout.write('\\n@@T544@@'+JSON.stringify({ full, took:p.took, extra:p.extra||null, emptied:p.emptied })+'\\n'); process.exit(0);`],
      { env: Object.assign({}, process.env, { ZONE_ID: 'hanbando', DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T2261_BERRY_SEASON: '0', PORT: String(require('./lib-port').port(39700)), T495_PARTIAL_PICK: undefined }), stdio: 'pipe' }).toString();
    const i = o.lastIndexOf('@@T544@@'); rz = JSON.parse(o.slice(i + 8).split('\n')[0]);
  } catch (e) { console.log('  · [상황] 존 자식 프로세스 실패: ' + String(e.message || e).slice(0, 200)); }
  rm();
  ok(!!rz && rz.emptied === 1 && rz.extra && rz.extra.fiber === 1 && Object.keys(rz.full).every((h) => ((rz.took[h] || 0) + ((rz.extra || {})[h] || 0)) === rz.full[h]),
    'ⓗ ★★존 문 — 빈 개체의 **목록 밖 손**(섬유 · 씨앗)을 돌려준다 · 딴 것 + 돌려준 것 = 정본 전리품(개체와 같이 사라지는 손 0)', rz && JSON.stringify({ took: rz.took, extra: rz.extra }));
}

// ── ㉑ [T561] 채집 일괄의 명부도 몸의 그날을 본다 — 손잡이 `T561_ROSTER_BODY`(기본 끔 · 끔 = econ 채집꾼 수 · 옛 줄) ──────────────
//   나무꾼 절과 **같은 한 함수**(`_t561Crew`) · 몸의 칸만(쓰러짐 · 죽음 · 요양 · 요양 문턱 · 시공 · 집 크루) · 한도의 꼴(짐 × 짐당 개체)은 그대로.
//   [실행] 정본 `_lifeDaily` 채집 절 — 군락 40 포기(마을에서 25셀 · 하루 60,000ms ⇒ 1짐 · 짐당 13개체 — 한도가 군락보다 작은 판)
console.log('\n㉑ [T561] 채집 일괄의 명부도 몸의 그날을 본다(나무꾼 절과 같은 한 함수 · 기본 끔)');
{
  const VC = codeOf(VSRC);
  const daily = (VC.match(/function _lifeDaily\(vil\) \{[\s\S]*?\n\}/) || [''])[0] + (VC.match(/function _lifeForageBatch\([^)]*\) \{[\s\S]*?\n\}/) || [''])[0];   // ★[T1528] 채집 일괄 몸통 = `_lifeForageBatch`
  ok(/const _t561F = T561_ROSTER_BODY \? _t561Crew\(vil, 'forager'\) : null;/.test(daily)
     && /const _fgE = _t561F \? _t561F\.length : \(\(vil\.econ\.counts && vil\.econ\.counts\.forager\) \|\| 0\);/.test(daily)
     && daily.includes("const _fg = _t1202G ? _t1202G.n : ((_t449S || _lifeEcon().productionFormulaOff?.(vil.econ,'forager')) ? 0 : _fgE);") && /const _cap = _trips \* _perLoad \* _fg;/.test(daily)   // ★[T1202] 실제 호스트만 T1202 명부(몸 없는 일꾼 · 왕복 못 하는 시계)
     && daily.includes("const _t1202G = (_on && _lifeEcon().productionFormulaOff?.(vil.econ,'forager')) ? _t1202Roster(vil, 'forager', _t561F, _walked, _t449S) : null;"),
    '㉑ ★★끔 = econ 채집꾼 수(옛 줄) · 켬 = 그날 **나설 수 있는** 채집꾼 몸 — 관측 마을 줄(T449) · 한도의 꼴(짐 × 짐당 개체 × 명부) 무변');
  const VP = JSON.stringify(path.join(ROOT, 'server', 'villages.js'));
  const run = (env, o) => probe(Object.assign({ T347_FORAGE_ACT: '1', T325_WOOD_ACT: '0', T561_ROSTER_BODY: '0', T374_DEMAND_STOP: '0', T490_FORAGE_REACH: '0', T449_BODY_DAY: '0' }, env),
   `const E=require(${EP}); const V=require(${VP}); const P=V.__labProbe;
    const ccx=100, ccy=100; const players=new Map();
    const b=(pid,x)=>Object.assign({pid,isNpc:true,simJob:'forager',hp:100,maxHp:100,inventory:{}},x||{});
    players.set(1,b(1,${JSON.stringify(o.b1 || {})})); players.set(2,b(2,${JSON.stringify(o.b2 || {})}));
    const now={}; for (let i=0;i<40;i++) now[(ccx+25)+','+(ccy-20+i)]=[{type:'berry_bush',seedKey:'b'+i}];
    let picks=0;
    const deps={players,broadcast(){},moveSpeed:64,dayPhaseRatio:0.7,worldPhase:()=>0.3,anyViewerNear:()=>false,
      t347LootOf:()=>({berry:3,fiber:1,twig:1}), t347GrovesAtCell:(x,y,raw)=>now[x+','+y]||null,
      t347PickAt:(cx,cy)=>{const k=cx+','+cy; const a=now[k]; if(!a||!a.length) return null; a.pop(); if(!a.length) delete now[k]; picks++; return {berry:3,fiber:1,twig:1};},
      t341Unharvest:()=>0};
    P._t400Probe.setup({deps,db:{insertVillageBuilding:()=>1},dayMs:60000,epoch:0,zoneId:'t561f',tickCtx:{now:60*60000}});   // 시계 고정(게임일 60)
    const ev=E.createVillage({initialPop:0,name:'x',fertility:1}); ev.counts=ev.counts||{}; ev.counts.forager=${o.fgE == null ? 2 : o.fgE};
    const terr=new Set(); for(let dx=-3;dx<=3;dx++) for(let dy=-3;dy<=3;dy++) terr.add((ccx+dx)+','+(ccy+dy));
    const vil={dbId:7,name:'x',ccx,ccy,econ:ev,npcPids:[1,2],_terrSet:terr,_farmSet:new Set(),_drySet:new Set(),_potSet:new Set(),_crop:new Map(),_cropClaim:new Set(),_claim:new Set(),_site:null,_houseCells:[],_granList:[],_maxRPx:200};
    const crew=P._t561Probe.crew(vil,'forager');
    P._t449Probe.daily(vil);
    const D=vil._t347Dbg||{};
    console.log(JSON.stringify({knob:P._t561Probe.T561_ROSTER_BODY,crew,picks,fg:D.fg,cap:D.cap,trips:D.trips,perLoad:D.perLoad,pick:D.pick,t561:D.t561||null}))`);
  const ON = { T561_ROSTER_BODY: '1' };
  const off = run({}, {}), on = run(ON, {});
  ok(off.knob === false && on.knob === true && off.trips === 1 && off.perLoad > 0 && off.cap === 2 * off.perLoad && off.pick === off.cap && off.pick < 40 && off.t561 === null,
    '㉑ [전제 · 자명 통과 금지] 판이 한도에 걸린다 — 1짐 × 짐당 개체 × econ 2 < 군락 40 · 끔은 T561 칸이 안 선다', `짐 ${off.trips} · 짐당 ${off.perLoad} · 한도 ${off.cap} · 딴 ${off.pick}`);
  ok(on.crew.join() === '1,2' && on.fg === 2 && on.pick === off.pick && on.t561 && on.t561.crew === 2 && on.t561.econ === 2,
    '㉑ [실행] 성한 몸 둘이면 켬·끔 같은 한도(명부 2)', `끔 ${off.pick} · 켬 ${on.pick}`);
  const sick1 = run(ON, { b2: { _rest: 1, hp: 30 } }), sick2 = run(ON, { b1: { _rest: 1, hp: 30 }, b2: { _rest: 1, hp: 30 } }), sick2off = run({}, { b1: { _rest: 1, hp: 30 }, b2: { _rest: 1, hp: 30 } });
  ok(sick1.fg === 1 && sick1.pick === off.perLoad && sick2.fg === 0 && sick2.pick === 0 && sick2off.pick === off.pick,
    '㉑ ★★★[실행] 채집꾼 하나 앓으면 명부 1 · **다 앓은 날은 일괄 0** — 끔은 그날도 econ 수만큼 딴다', `켬 ${sick1.pick} · ${sick2.pick} ↔ 끔 ${sick2off.pick}`);
  const lag = run(ON, { b1: { hp: 50 } }), down = run(ON, { b1: { isDown: true } }), hurt = run(ON, { b1: { hp: 70 } });
  ok(lag.fg === 1 && down.fg === 1 && hurt.fg === 2,
    '㉑ [실행] 요양 문턱 아래(hp 50) · 쓰러짐은 빠지고 · 부상(hp 70)은 든다(나무꾼 절과 같은 한 함수)', `${lag.fg} · ${down.fg} · ${hurt.fg}`);
  const e0on = run(ON, { fgE: 0 }), e0off = run({}, { fgE: 0 });
  ok(e0on.pick === off.pick && e0off.pick === 0, '㉑ ★[실행] 켬 명부는 **몸**이다 — econ 채집꾼 0 · 몸 2: 켬은 딴다 · 끔은 안 딴다', `${e0on.pick} · ${e0off.pick}`);
}

console.log('\n⑫ 접점 심볼');
{
  const all = SRC + VSRC + ZSRC;
  for (const sym of ['forageTakeFn', 'groves', 'resourcesAtCell', 'T146', 'actToGranary', 'weights', 'T347_FORAGE_ACT']) {
    ok(all.indexOf(sym) >= 0, `⑫ \`${sym}\` 가 제자리에 있다`);
  }
  ok(/world\.forageActItems/.test(VSRC), '⑫ 걷는 목록 주입이 생활층 한 곳이다(`world.forageActItems`)');
}

// ㉒ ★[T2210] 야생 군락 셋이 **화면에 그려지고 이름으로 불린다** — 종전엔 렌더 루프에 갈래가 없어 서버가 보낸 개체가 안 그려졌고(T2206 그림) 메뉴는 '채집' 한 단어였다.
{
  const RL = fs.readFileSync(path.join(ROOT, 'public', 'client', '34-m-renderloop.js'), 'utf8');
  const SPR = fs.readFileSync(path.join(ROOT, 'public', 'client', '40-r2-sprites.js'), 'utf8');
  const G3 = [['mushroom_patch', 'mushroom', '버섯 따기'], ['greens_patch', 'greens', '나물 뜯기'], ['beehive', 'hive', '꿀 따기']];
  const drawn = (src) => G3.filter(([t, c]) => src.includes(`item.r.type === '${t}') drawGroveIso('${c}',`) || src.includes(`item.r.type === '${t}') { if (!item.r.wsOff) drawGroveIso('${c}',`)).length;   // [T2222] 철 칸 감싸기 꼴도 같은 그리기 줄
  const loaded = G3.filter(([, c]) => SPR.includes(`add('${c}', '${c}', 1)`) && new RegExp(`NATURE_BASE_W = \\{[^}]*\\b${c}: \\d+`).test(SPR)).length;
  const IL = require(path.join(ROOT, 'server', 'itemlabel.js'));
  const named = G3.filter(([t, , w]) => IL.RESOURCE_VERBS[t] === w).length;
  ok(drawn(RL) === 3 && loaded === 3 && named === 3, '㉒ ★★[T2210] 버섯밭 · 나물밭 · 벌통 — 렌더 루프 갈래 셋 · 그림 싣기 · 기준 폭 · 메뉴 이름(버섯 따기 · 나물 뜯기 · 꿀 따기)', `그림 ${drawn(RL)} · 싣기 ${loaded} · 이름 ${named}`);
  const line = RL.split('\n').find((l) => l.includes("item.r.type === 'beehive') drawGroveIso("));
  const bait = line ? RL.replace(line + '\n', '') : RL;
  ok(!!line && LB.spots(RL, bait) === 1 && drawn(bait) === 2, `㉒ ★미끼 — 벌통 그리기 줄을 지운 렌더 루프면 닻이 문다(자명 통과 아님) · 미끼 바꾼 자리 ${LB.spots(RL, bait)}`, `미끼 그림 ${drawn(bait)}`);
}
// ㉓ ★[T2217 덧] 벌통(높이 선 그림)은 그림 위쪽 우클릭도 잡힌다 — 우클릭 집기(`46-h-verbs.js` 자연물 고리)의 대각 훑기 · 덤불 · 나무는 표 밖(종전 네모)
{
  const VB = fs.readFileSync(path.join(ROOT, 'public', 'client', '46-h-verbs.js'), 'utf8');
  const tbl = /const _PICK_TALL = \{([^}]*)\}/.exec(VB);
  const keys = tbl ? tbl[1].split(',').map((x) => x.split(':')[0].trim()).filter(Boolean) : [];
  const scan = /const tall = _PICK_TALL\[r\.type\];\s*\n\s*if \(tall\) for \(let t = 4; t <= tall; t \+= 4\) \{\s*\n\s*if \(Math\.abs\(absX - \(wx \+ t\)\) <= h && Math\.abs\(absY - \(wy \+ t\)\) <= h\) return \{ kind: 'nature'/;
  ok(keys.join('|') === 'beehive' && scan.test(VB), '㉓ ★[T2217] 벌통만 그림 높이 표에 있고(덤불 · 나무 무변) 우클릭 집기가 화면 위쪽(세계 −1, −1 대각)을 그 높이만큼 훑는다', `표 ${keys.join('·')} · 훑기 ${scan.test(VB)}`);
  const bait = VB.replace('absY - (wy + t)', 'absY - (wy - t)');
  ok(LB.spots(VB, bait) === 1 && !scan.test(bait), `㉓ ★미끼 — 훑는 쪽을 뒤집은(화면 아래로) 글자면 닻이 문다 · 미끼 바꾼 자리 ${LB.spots(VB, bait)}`);
}
// ㉔ ★[T2222 끔 기본] 야생 군락 철 — 켬('1')은 버섯 가을 · 나물 봄(그 봄 안에 봄 ÷ 3 날 뒤 다시 남) · 벌통 늘 서 있고 꿀 가을 · 버섯 · 꿀은 딴 해에 다시 안 남 / 끔 팔('0')은 재생 식 종전 그대로
{
  const CH2 = require(path.join(ROOT, 'server', 'chunk.js'));
  const TR2 = require(path.join(ROOT, 'server', 'trees.js'));
  const _s0 = process.env.T2222_WILD_SEASON;
  const Y = 365; let aut = -1, spr = -1; for (let d = 0; d < 2 * Y && (aut < 0 || spr < 0); d++) { const se = TR2.seasonOfDay(d); if (se === 'autumn' && aut < 0) aut = d; if (se === 'spring' && spr < 0) spr = d; }
  const next = (d0, se) => { let d = d0; while (TR2.seasonOfDay(d) === se) d++; while (TR2.seasonOfDay(d) !== se) d++; return d; };   // 다음 해 그 철 첫날
  const A = aut + 5, nA = next(A, 'autumn');
  const st = (t, el, today) => CH2.regrowStageOf(t, el, null, today);
  process.env.T2222_WILD_SEASON = '0';
  const off = [st('mushroom_patch', 100, A + 100), st('greens_patch', 40, spr + 40), st('beehive', 300, A + 300), st('mushroom_patch', 400, A + 400)].join('|');
  const offNoToday = [CH2.regrowStageOf('mushroom_patch', 100), CH2.regrowStageOf('greens_patch', 40), CH2.regrowStageOf('beehive', 300), CH2.regrowStageOf('mushroom_patch', 400)].join('|');
  ok(off === 'gone|gone|gone|mature' && off === offNoToday && CH2.WILD.SEASON() === false, "㉔ ★[T2222] 끔 팔('0') — 군락 재생은 종전 식(오늘을 넘겨도 무변)", off);
  delete process.env.T2222_WILD_SEASON;
  ok(CH2.WILD.SEASON() === true, '㉔ ★[T2234] 손잡이 `T2222_WILD_SEASON` 은 켬 기본(지우면 켬 · \'0\' 만 끔)');
  process.env.T2222_WILD_SEASON = '1';
  const S = CH2.WILD_SEASON_OF;
  const tbl = ['mushroom_patch', 'greens_patch', 'beehive'].map((k) => `${k}:${S[k].se}:${S[k].stand ? 1 : 0}`).join('|');
  ok(tbl === 'mushroom_patch:autumn:0|greens_patch:spring:0|beehive:autumn:1' && !S.wild_vine, '㉔ ★철 표 — 버섯 가을 · 나물 봄 · 벌통 가을(늘 서 있음) · 머루 표 밖', tbl);
  // ★[T2242] 버섯은 달로 7 ~ 10월(달력 정본의 달 · 6월 30일 닫힘 → 7월 1일 열림 · 10월 31일 열림 → 11월 1일 닫힘) · 나물 · 벌통은 달 칸 없음(철 낱말 그대로)
  { const EV = require(path.join(ROOT, 'server', 'events')); const mo = S.mushroom_patch.mo || [];
    let jul1 = -1, nov1 = -1; for (let d = 0; d < 400 && (jul1 < 0 || nov1 < 0); d++) { const c = EV.calendarOf(d); if (c.month === 7 && c.dom === 1 && jul1 < 0) jul1 = d; if (c.month === 11 && c.dom === 1 && nov1 < 0) nov1 = d; }
    const inS = (d) => mo.indexOf(EV.calendarOf(d).month) >= 0;
    ok(mo.join(',') === '7,8,9,10' && !S.greens_patch.mo && !S.beehive.mo && jul1 > 0 && !inS(jul1 - 1) && inS(jul1) && inS(nov1 - 1) && !inS(nov1),
      `㉔ ★[T2242] 버섯 철 = 7 ~ 10월 — 6월 30일(날 ${jul1 - 1}) 닫힘 · 7월 1일(${jul1}) 열림 · 10월 31일(${nov1 - 1}) 열림 · 11월 1일(${nov1}) 닫힘`, mo.join(','));
    const ZS0 = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
    const RX_MO = /if \(W\.mo\) \{ const m = _t2222MonthOf\(day\); if \(m != null\) return W\.mo\.indexOf\(m\) < 0; \}/, RX_SW = /Trees\.seasonOfDay\(d\) \+ '\|' \+ _t2222MonthOf\(d\)/;
    ok(RX_MO.test(ZS0) && RX_SW.test(ZS0), '㉔ ★[T2242] 존 닻 — 철 밖 가름이 달 칸을 읽고 · 철 훑기가 달이 바뀌는 날에도 돈다', `${RX_MO.test(ZS0) ? 1 : 0}${RX_SW.test(ZS0) ? 1 : 0}`);
    const bait3 = ZS0.replace("Trees.seasonOfDay(d) + '|' + _t2222MonthOf(d)", 'Trees.seasonOfDay(d)');
    ok(LB.spots(ZS0, bait3) === 1 && !RX_SW.test(bait3), `㉔ ★[T2242] 미끼 — 훑기 열쇠에서 달을 지운 글자면 닻이 문다 · 미끼 바꾼 자리 ${LB.spots(ZS0, bait3)}`); }
  const g = CH2.t2222GreensRegrowD(); let sprN = 0; for (let d = spr; TR2.seasonOfDay(d) === 'spring'; d++) sprN++;
  ok(g === Math.round(sprN / 3) && st('greens_patch', g - 1, spr + g - 1) === 'gone' && st('greens_patch', g, spr + g) === 'mature', `㉔ ★켬 — 나물은 봄 길이 ${sprN} ÷ 3 = ${g} 날 뒤 다시 난다(참취 한 해 세 번쯤)`);
  const yr1 = st('mushroom_patch', nA - 1 - A - 200, nA - 1 - 200), yr2 = st('mushroom_patch', nA - A, nA), hv = st('beehive', nA - A, nA);
  ok(yr1 === 'gone' && yr2 === 'mature' && hv === 'mature' && st('mushroom_patch', 400, undefined) === 'mature', '㉔ ★켬 — 버섯 · 꿀은 딴 해(봄 기점 해) 안엔 안 나고 다음 해엔 난다 · 오늘을 모르면 종전 식', `${yr1} ${yr2} ${hv}`);
  if (_s0 != null) process.env.T2222_WILD_SEASON = _s0; else delete process.env.T2222_WILD_SEASON;
  const ZS = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  const RL2 = fs.readFileSync(path.join(ROOT, 'public', 'client', '34-m-renderloop.js'), 'utf8');
  const anc = [/_t2222Stamp\(r\);\s+\/\/ ★\[T2222\][^\n]*\n\s*_fruitStamp\(r\);/.test(ZS), /_t2222SeasonSweep\(\);[^\n]*\n\s*_fruitSeasonSweep\(\);/.test(ZS),
    /if \(best\.wsOff && _t2222Off\(best\)\) \{ send\(player\.ws, \{ type: 'notice', text: _t2222Why\(best\)/.test(ZS),
    /if \(se === _t2222Se\) return;/.test(ZS), /'mushroom_patch'\) \{ if \(!item\.r\.wsOff\) drawGroveIso/.test(RL2), /'greens_patch'\) \{ if \(!item\.r\.wsOff\) drawGroveIso/.test(RL2)];
  ok(anc.every(Boolean), '㉔ ★존 · 클라 닻 — 개체가 설 때 철 칸 · 철 바뀌는 날 한 번 훑기(평시 낱말 비교) · 철 밖 따기 글 · 철 밖 버섯 · 나물 안 그림', anc.map((x) => x ? 1 : 0).join(''));
  const bait = ZS.replace('if (se === _t2222Se) return;', 'if (false) return;');
  ok(LB.spots(ZS, bait) === 1 && !/if \(se === _t2222Se\) return;/.test(bait), `㉔ ★미끼 — 철 훑기의 평시 되돌아감을 지운 글자면 닻이 문다 · 미끼 바꾼 자리 ${LB.spots(ZS, bait)}`);
  // ★[T2234] 「지금 할 일」(70-lobby `onbNearRes`)은 철 밖 군락(`wsOff`)을 권하지 않고 · 땅 E(`onbLandWarn`)는 안 보이는 철 밖 버섯 · 나물을 안 고른다(벌통은 서 있어 고름 — 서버 `_t2208Pick` 와 같은 가름)
  const LBY = fs.readFileSync(path.join(ROOT, 'public', 'client', '70-lobby.js'), 'utf8');
  const RX_NEAR = /types\.indexOf\(r\.type\) < 0 \|\| !\(r\.hp > 0\) \|\| r\.wsOff( \|\| r\.bsOff)?\) continue;/, RX_LAND = /!\(r\.hp > 0\) \|\| (\(?r\.bsOff( && !r\.bsTwig\))? \|\| )?\(r\.wsOff && r\.type !== 'beehive'\)\) continue;/;   // ★[T2261] 덤불 철 칸(`bsOff`)이 곁에 붙어도 같은 닻 · ★[T2316] 잔가지 덤불(`bsTwig` — 켬만 E 가 닿음)을 빼는 꼴도
  ok(RX_NEAR.test(LBY) && RX_LAND.test(LBY), '㉔ ★[T2234] 「지금 할 일」 닻 — 철 밖 군락은 권하지 않음 · 땅 E 는 안 보이는 철 밖 군락을 안 고름', `${RX_NEAR.test(LBY) ? 1 : 0}${RX_LAND.test(LBY) ? 1 : 0}`);
  const bait2 = LBY.replace('!(r.hp > 0) || r.wsOff || r.bsOff) continue;', '!(r.hp > 0)) continue;');
  ok(LB.spots(LBY, bait2) === 1 && !RX_NEAR.test(bait2), `㉔ ★[T2234] 미끼 — 권하기에서 철 칸 가름을 지운 글자면 닻이 문다 · 미끼 바꾼 자리 ${LB.spots(LBY, bait2)}`);
}
// ㉕ ★[T2261 끔 기본] 덤불 열매(산딸기) 철 — 켬('1')은 6 ~ 7월에만 열매(고증: 한국임학회지 105(2):193 "6~7월에 붉게 익는다") · 철 밖은 E 한 줄 거절 · 몸도 못 땀 · 「지금 할 일」 · 땅 E 가 안 권함 / 끔(기본)은 칸 · 가름 0
{
  const EV = require(path.join(ROOT, 'server', 'events'));
  const ZS = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  const LBY = fs.readFileSync(path.join(ROOT, 'public', 'client', '70-lobby.js'), 'utf8');
  const m = ZS.match(/const T2261_BERRY_MO = \[([0-9, ]+)\];/); const MO = m ? m[1].split(',').map(Number) : [];
  let jun1 = -1, aug1 = -1; for (let d = 0; d < 400 && (jun1 < 0 || aug1 < 0); d++) { const c = EV.calendarOf(d); if (c.month === 6 && c.dom === 1 && jun1 < 0) jun1 = d; if (c.month === 8 && c.dom === 1 && aug1 < 0) aug1 = d; }
  const inS = (d) => MO.indexOf(EV.calendarOf(d).month) >= 0;
  ok(MO.join(',') === '6,7' && jun1 > 0 && !inS(jun1 - 1) && inS(jun1) && inS(aug1 - 1) && !inS(aug1),
    `㉕ ★[T2261] 산딸기 철 = 6 ~ 7월 — 5월 31일(날 ${jun1 - 1}) 닫힘 · 6월 1일(${jun1}) 열림 · 7월 31일(${aug1 - 1}) 열림 · 8월 1일(${aug1}) 닫힘`, MO.join(','));
  const anc = [
    /function _t2261On\(\) \{ return process\.env\.T2261_BERRY_SEASON !== '0'; \}/.test(ZS),   // ★[T2333] 켬 기본(되돌림 `=0`)
    /if \(!\(ctx && ctx\.anySeason\) && _t2261Off\(r\)\) delete l\.berry;/.test(ZS),   // 친 몸은 열매 없이
    /function gatherResource\(player, best\) \{\n[^\n]*\n(\s*const _t2316W = [^\n]*\n)?\s*if \(best && best\.bsOff && _t2261Off\(best\)( && !_t2316W)?\) \{ send\(player\.ws, \{ type: 'notice', text: _T2261_WHY/.test(ZS),   // 땅 문 앞 거절(★[T2316] 끔 기본 손잡이 켬이면 남은 몫에 잔가지가 있는 덤불만 비켜 감 — `_t2316W` 는 끔이면 늘 거짓)
    /!\(b && _t2261Off\(r\)\)/.test(ZS),   // 몸 따기 거름
    /_t2261Stamp\(r\);\s+\/\/ ★\[T2261\]/.test(ZS), /_t2261Sweep\(\);[^\n]*\n\s*_t2222SeasonSweep\(\);/.test(ZS),   // 설 때 칸 · 달 바뀌는 날 훑기
    /r\.wsOff \|\| r\.bsOff\) continue;/.test(LBY), /!\(r\.hp > 0\) \|\| \(?r\.bsOff( && !r\.bsTwig\))? \|\| \(r\.wsOff/.test(LBY)];   // 「지금 할 일」 · 땅 E
  ok(anc.every(Boolean), '㉕ ★[T2261] 닻 — 끔 기본 · 철 밖 열매 0 · E 거절(땅 문 앞) · 몸 따기 거름 · 칸 · 훑기 · 「지금 할 일」 · 땅 E 안 권함', anc.map((x) => x ? 1 : 0).join(''));
  const bait = ZS.replace('    if (!(ctx && ctx.anySeason) && _t2261Off(r)) delete l.berry;', '');
  ok(LB.spots(ZS, bait) === 1 && !/_t2261Off\(r\)\) delete l\.berry;/.test(bait), `㉕ ★[T2261] 미끼 — 철 밖 열매 지우기를 뺀 글자면 닻이 문다 · 미끼 바꾼 자리 ${LB.spots(ZS, bait)}`);
  // 덧: 군락 자리 이름(이름표 정본에 없을 때만) — 글에 `mushroom_patch` 키가 그대로 뜨지 않게
  const rk = LBY.match(/const ONB_RES_KO = (\{[^\n]*\});/); let RK = {}; try { RK = rk ? Function(`return ${rk[1]}`)() : {}; } catch (e) {}
  const nUse = (LBY.match(/onbResKo\(I, r\.type\)/g) || []).length;
  ok(RK.mushroom_patch === '버섯밭' && RK.greens_patch === '나물밭' && nUse === 4 && !/const noun = ko\(r\.type\)/.test(LBY), `㉕ ★[T2261 덧] 먹을 것 글의 자리 이름 = 버섯밭 · 나물밭(키 그대로 0 · 쓰는 자리 ${nUse})`);
}
console.log(`\n=== 결과: ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
