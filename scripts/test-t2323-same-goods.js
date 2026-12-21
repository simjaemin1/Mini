#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 1
// === scripts/test-t2323-same-goods.js — "같은 물건" 표(손 이름 → econ 재화 · kg당 열량이 같은 줄만)를 CI 안에서 잰다 (T2323) ==========
// ★왜 [지시 T2323 ①]: `test-war-world` ⓧ① 이 land1174(T2311 먹을 것 값 열량대로 켬 기본) 뒤로 main 에서 늘 빨강이었다 —
//   T2311 켬이 villages.js T2075 줄(낚은 종 물고기 → `fish` 칸)을 같이 세워, 제 열량 줄 없는 민물 종 아홉(붕어 · 메기 …)이
//   열량 정본의 잡어 통마리 밀도(`fish` 495 · kcal.js T1128 · freshfish 머리)를 그대로 쓰니 `_econSameOf` 가 "같은 물건"이라 말한다.
//   그 하네스는 서버를 띄워 CI 밖(`ci-class` core 거짓 · 야간 · 전수)이라 아무도 못 봤다. 이 판은 같은 표를 망 0 · 1초로 CI core 에서 잰다.
// 뜻(정본에서 다시 읽음 — `_econSameOf` 를 다시 부르지 않고 표 밖에서 센다):
//   같은 물건 = berry → fruit · meat_raw → meat · **제 열량 줄이 없는 낚은 종 → fish**(그 밀도가 곧 fish 밀도).
//   바꿔 받는 물건(빠짐) = 가공 · 제련 대응(→ cooked_food · iron …) · 사냥 고기(곰고기 1,610 ≠ 들짐승고기 1,200 · 익힌 둘) · 제 열량 줄 있는 종.
// 잴 것: ① 켬(기본) — 같은 물건 = 위 뜻 그대로 · 낚은 종 ≥ 1 · ② 끔(`T2311_FOOD_KCAL_PRICE=0`) — 종전 둘 그대로(낚은 종 0)
//   ③ 사냥 고기 셋 · 가공 대응은 빠진다 · ④ 미끼(파일 안): 곰고기 열량을 들짐승고기와 같게(열량 표 한 칸) → ① 빨강(뜻 밖의 "같은 물건").
// 실행: node scripts/test-t2323-same-goods.js
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');

if (process.env.T2323_CHILD) {
  const K = require(path.join(ROOT, 'server/kcal.js'));
  let n = 0;
  if (process.env.T2323_CHILD === 'bait') {   // 미끼 한 칸 — 곰고기 = 들짐승고기 열량
    if (K.KCAL_PER_KG.meat_bear !== K.kcalPerKg('meat_game')) { K.KCAL_PER_KG.meat_bear = K.kcalPerKg('meat_game'); n = 1; }
  }
  const V = require(path.join(ROOT, 'server/villages.js'));
  const HV = V.__p3Bind({});
  const M = V.playerVillageDepositMap();
  const renamed = Object.keys(M).filter((k) => M[k] !== k);
  const own = (k) => Object.prototype.hasOwnProperty.call(K.KCAL_PER_KG, k);
  process.stdout.write(JSON.stringify({
    n, renamed: renamed.map((k) => [k, M[k], own(k)]),
    same: renamed.filter((k) => HV._econSameOf(k)),
    trade: !!require(path.join(ROOT, 'server/trade.js')).T2311_ON,
  }));
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function run(mode, env) {
  const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2323_CHILD: mode }, env || {}), encoding: 'utf8', timeout: 60000 });
  try { return JSON.parse(r.stdout); } catch (e) { return { err: (r.stderr || '').slice(-400) }; }
}
// 뜻 — 표 밖에서 센다
function want(R) {
  const fish = R.renamed.filter(([k, e, own]) => e === 'fish' && !own).map(([k]) => k);
  return { fish, list: ['berry', 'meat_raw'].concat(fish) };
}
const HUNT = ['meat_bear', 'meat_game_cooked', 'meat_bear_cooked'];
const PROC = ['fish_cooked', 'meat_cooked', 'berry_jam', 'food_cooked', 'iron_ore'];

console.log('[T2323] 같은 물건 표 — 손 이름 → econ 재화 · kg당 열량이 같은 줄만');
const on = run('on'), off = run('off', { T2311_FOOD_KCAL_PRICE: '0', T2075_FISH_SELL: '0' }), bait = run('bait');
ok(!on.err && !off.err && !bait.err && on.renamed.length >= 10, '[전제] 세 판이 섰다(켬 · 끔 · 미끼) · 이름 다른 줄 10 이상', `${on.renamed && on.renamed.length} · ${off.renamed && off.renamed.length} · ${on.err || off.err || bait.err || ''}`);
if (on.err || off.err || bait.err) { console.log(`결과: ${pass} 통과 / ${fail} 실패`); process.exit(1); }

const wOn = want(on);
ok(on.trade && on.same.join('·') === wOn.list.join('·') && wOn.fish.length >= 1,
  '① 켬(기본) — 같은 물건 = berry · meat_raw · 제 열량 줄 없는 낚은 종(→ fish) · 낚은 종 ≥ 1', `${on.same.join(' ')}`);
const wOff = want(off);
ok(!off.trade && off.same.join('·') === 'berry·meat_raw' && wOff.fish.length === 0,
  '② 끔(T2311_FOOD_KCAL_PRICE=0) — 종전 둘 그대로 · 낚은 종 줄 0', off.same.join(' '));
const rn = new Set(on.renamed.map(([k]) => k));
ok(HUNT.every((k) => rn.has(k) && !on.same.includes(k)) && PROC.filter((k) => rn.has(k)).length >= 4 && PROC.every((k) => !on.same.includes(k)),
  '③ 사냥 고기 셋 · 가공 · 제련 대응은 "바꿔 받는 물건" — 같은 물건에서 빠진다', `가공 줄 ${PROC.filter((k) => rn.has(k)).join(' ')}`);
const wB = want(bait);
ok(bait.n === 1 && bait.same.includes('meat_bear') && bait.same.join('·') !== wB.list.join('·'),
  '④ 미끼 — 곰고기 열량 = 들짐승고기(열량 표 한 칸) → ① 이 빨강(뜻 밖의 같은 물건)', `바꾼 자리 ${bait.n} · ${bait.same.join(' ')}`);
console.log(`결과: ${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
