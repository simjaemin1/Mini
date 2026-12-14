#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2081-game-eat.js — 판 사냥 고기를 마을이 열량대로 먹는다(T2081 · 손잡이 `T2081_GAME_EAT=1` 켬 · 끔 기본) · 정본 모듈 · 자식 판 · 미끼 둘 =====
//
// ★왜 [T2075 판뒤 표 · PM 결정] 플레이어가 곳간 · 거래소에 낸 사냥 고기는 econ `meat_game` 칸에 드는데 그 칸을 먹는 NPC 가 없어 썩기만 했다.
//   또 플레이어 넣기 단위는 열량 ÷ 하루치(2,450 kcal)인데 NPC 칸 단위는 보존식 1 = 2.5 하루치 · 조리식 1 = 1.12 하루치라
//   훈제 · 구운 것을 내면 NPC 가 × 2.5 · × 1.12 로 먹어 열량이 불었다. PM 결정 = 단위는 NPC 쪽이 정본 · 넣는 쪽이 맞춘다(먹는 쪽 배수 무접촉).
//   ① [상황] 끔 = 종전: 사다리 · 예산 어디서도 `meat_game` 안 먹음 · 넣는 단위 = 하루치(훈제 6 kg 넣고 먹은 열량 = 넣은 열량 × 2.5)
//   ② 켬 = 날마다 사냥 고기 6 kg 을 곳간에 넣는 마을(14날) — 그 마을이 먹는다 · ★넣은 열량 = 먹은 열량 + 남은 열량 + 썩은 열량(정본 `tickDecay`)
//   ③ 켬 = 훈제 · 구운 사냥 고기 · 구운 사냥 고기를 곳간 넣기 → 그 칸만 있는 마을이 다 먹을 때까지 → ★넣은 열량 = 먹은 열량(칸 배수 × 하루치)
//   ④ 켬 = 식단 예산 길(그림자 값 캐시 있음)에서도 `meat_game` 이 `meat` 군으로 먹힘 · 넣는 단위가 바뀌는 칸은 훈제 · 조리 · 보존식뿐(나무 · 날고기 그대로)
//   ⑤ 배선 = 존 `_unitsOfFor` 가 `t2081Wrap` 을 거친다(거래소 · 게시판 · 곳간 · 회관이 같이 쓰는 환산 하나)
//   ⑥ [T2093 덧] 켬 = 받는 쪽(거래소 받기 · 꺼내기)도 같은 칸 단위 — 곳간에서 나간 단위 × 칸 배수 × 하루치 = 받은 낱개 열량
// 미끼(MUT · 빨강이어야 한다 · 바꾼 자리): unit(넣는 단위 나눔이 보존식 칸에서 1 → ③ 훈제) · ladder(사다리에서 `meat_game` 빠짐 → ②)
// 실행: node scripts/test-t2081-game-eat.js   (존 0 · DB 0 · 몇 초)
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const MODE = process.env.T2081_TB_MODE || '';
const MUT_SWAP = {
  unit: ['villages.js', '!require(\'./fish-goods\').isItem(col)) return E.preservedFactor(col);', '!require(\'./fish-goods\').isItem(col)) return 1;'],
  ladder: ['economy-sim.js', "(T2081_GAME_EAT ? ['fish', 'meat', 'meat_game'] : ['fish', 'meat'])", "['fish', 'meat']"],
};
if (MODE) child(); else parent();

function child() {
  const MUT = process.env.T2081_MUTANT || '';
  if (MUT) {   // 메모리 안 글자 바꿈(정본 파일 무접촉)
    const [f, needle, rep] = MUT_SWAP[MUT];
    const orig = Module.prototype._compile;
    Module.prototype._compile = function (src, fn) { if (fn.endsWith(path.sep + f)) { if (src.indexOf(needle) < 0) throw new Error('미끼 바꾼 자리 못 찾음 ' + MUT); src = src.split(needle).join(rep); } return orig.call(this, src, fn); };
  }
  const V = require(path.join(ROOT, 'server/villages.js')), K = require(path.join(ROOT, 'server/kcal.js')), GM = require(path.join(ROOT, 'server/game-meat.js'));
  const E = require(path.join(ROOT, 'sim/economy-sim.js')), E2 = require(path.join(ROOT, 'sim/economy-sim-v2.js'));
  K.installCookRecipes(Object.assign({}, GM.cookMap()));   // 존 `installCookRecipes` 그 문(test-t1128-kcal-tidy 꼴)
  const DAY = 2450;
  const uo = V.t2081Wrap((item, n) => { const b = K.econUnitsOf(item, n); return b > 0 ? b : n; });   // 존 `_unitsOfFor` 꼴(무게 · 신선도 = 갓 잡은 것)
  const FOODS = ['food', 'fish', 'meat', 'cooked_food', 'meat_game', 'smoked_meat'];
  const mkV = (n, st) => { const v = E.createVillage({ name: '시험마을', size: n }); for (const k of Object.keys(v.storage)) v.storage[k] = 0; Object.assign(v.storage, st); delete v._priceCache; return { name: '시험마을', econ: v }; };
  const out = { on: !!E.T2081_GAME_EAT };
  // ② 날마다 사냥 고기 6 kg(사슴 · 들짐승 고기 낱개 = 1 kg)
  {
    const vil = mkV(10, { food: 30 }), v = vil.econ, N = v.npcs.length || 1;
    let depK = 0, eatU = 0, rotU = 0; const days = [];
    for (let d = 1; d <= 14; d++) {
      const inv = { meat_game: 6 }; const r = V.playerVillageDeposit(vil, inv, { meat_game: 6 }, uo);
      if (r && r.ok) depK += 6 * K.kcalOf('meat_game');
      if ((v.storage.food || 0) < N) v.storage.food = 30;   // 곡식은 모자라지 않게(사냥 고기 몫만 본다)
      const g0 = v.storage.meat_game || 0;
      E.consumeFood(v, N);
      const ate = (v._foodEaten || {}).meat_game || 0; eatU += ate;
      const g1 = v.storage.meat_game || 0;
      E2.tickDecay(v);
      const rot = g1 - (v.storage.meat_game || 0); rotU += rot;
      days.push([d, +g0.toFixed(4), +ate.toFixed(4), +rot.toFixed(5), +(v.storage.meat_game || 0).toFixed(4), +(g0 - g1 - ate).toFixed(6)]);
    }
    out.daily = { depK, eatK: eatU * DAY, rotK: rotU * DAY, leftK: (v.storage.meat_game || 0) * DAY, days };
  }
  // ③ 훈제 · 구운 것 — 그 칸만 든 마을이 다 먹을 때까지(썩음 0 · 곳간 넣기 정본 문)
  const one = (item, n, col) => {
    const vil = mkV(5, {}), v = vil.econ; const inv = { [item]: n };
    const r = V.playerVillageDeposit(vil, inv, { [item]: n }, uo);
    const put = v.storage[col] || 0; let eat = 0;
    for (let i = 0; i < 400 && (v.storage[col] || 0) > 1e-9; i++) { E.consumeFood(v, 5); eat += (v._foodEaten || {})[col] || 0; }
    return { ok: !!(r && r.ok), err: (r && r.err) || '', put: +put.toFixed(6), per: E.storageFoodPer(v, col), depK: n * K.kcalOf(item), eatK: eat * E.storageFoodPer(v, col) * DAY };
  };
  out.smoked = one('smoked_meat_game', 6, 'smoked_meat');
  out.cooked = one('meat_game_cooked', 6, 'cooked_food');
  out.cookedBear = one('meat_bear_cooked', 2, 'cooked_food');
  // ④ 예산 길 · 단위가 바뀌는 칸
  {
    const vil = mkV(10, { food: 50, meat_game: 50 }), v = vil.econ; v._priceCache = { food: 1, meat_game: 1 };
    E.consumeFood(v, 10); out.budget = { mg: +((v._foodEaten || {}).meat_game || 0).toFixed(4), food: +((v._foodEaten || {}).food || 0).toFixed(4) };
  }
  // ⑥ [T2093 덧] 받는 쪽 — 거래소에서 곡식을 내고 훈제를 받을 때 곳간에서 나간 단위 × 칸 배수 × 하루치 = 받은 낱개 열량(낱개 끝수 하나 안)
  {
    const T = require(path.join(ROOT, 'server/trade.js')), Ev = require(path.join(ROOT, 'server/events.js'));
    const D = Ev.buildDeliverable(V.playerVillageDepositMap()), L = { deliverable: D };
    const P = { food: 1, smoked_meat: 3 };
    const econV2 = { computeShadowPrices: () => Object.assign({}, P), shadowPricesOf: (v, keys) => { const o = {}; for (const k of keys) if (P[k] !== undefined) o[k] = P[k]; return o; } };
    const vil = { name: '시험마을', econ: { storage: { food: 100000, smoked_meat: 20 } } }, inv = { food: 500 };
    const r = T.exchange({ ledger: L, econV2, vil, vid: 0, inventory: inv, giveRes: 'food', takeRes: 'smoked_meat', giveQty: 60, unitsOf: uo, deposit: V.playerVillageDeposit, takeKcal: V.t2081Kcal(K) });
    const it = D.toEcon.get('smoked_meat');
    out.take = { ok: !!r.ok, err: r.err || '', item: it, take: r.take, units: +(20 - vil.econ.storage.smoked_meat).toFixed(6), itemK: K.kcalOf(it), per: V.t2081Per(it) };
  }
  out.per = {}; for (const k of ['meat_game', 'meat_raw', 'smoked_meat_game', 'meat_game_cooked', 'log', 'dried_fish', 'cooked_food']) out.per[k] = V.t2081Per(k);
  out.tfe = E.totalFoodEquivalent({ storage: { food: 0, fish: 0, meat: 0, cooked_food: 0, meat_game: 3 }, npcs: [] });
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
}

function parent() {
  let pass = 0, fail = 0;
  const ok = (c, msg, ex) => { if (c) { pass++; console.log(`  ✓ ${msg}${ex != null ? '  ' + ex : ''}`); } else { fail++; console.log(`  ✗ ${msg}${ex != null ? '  ' + ex : ''}`); } };
  const run = (env) => {
    const r = spawnSync(process.execPath, [__filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2081_TB_MODE: '1', T2081_GAME_EAT: '' }, env), encoding: 'utf8', maxBuffer: 1 << 26 });
    const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
    if (!line) { console.log(String(r.stderr || '').slice(-1500)); return null; }
    return JSON.parse(line.slice(2));
  };
  const rel = (a, b) => Math.abs(a - b) <= 1e-3 * Math.max(1, Math.abs(b));
  const vDaily = (A) => !!A && A.daily.eatK > 0 && rel(A.daily.eatK + A.daily.leftK + A.daily.rotK, A.daily.depK) && A.daily.days.every((d) => Math.abs(d[5]) < 1e-6);
  const vSmoked = (A) => !!A && A.smoked.ok && rel(A.smoked.eatK, A.smoked.depK);
  console.log('[① 끔(미설정) — 종전]');
  const O = run({});
  ok(O && !O.on, '손잡이 끔');
  ok(O && O.daily.eatK === 0, '날마다 넣은 사냥 고기를 아무도 안 먹음', O && `넣은 ${Math.round(O.daily.depK)} kcal · 먹은 0 · 남은 ${Math.round(O.daily.leftK)} · 썩은 ${Math.round(O.daily.rotK)}`);
  ok(O && O.budget.mg === 0, '예산 길에서도 안 먹음', O && JSON.stringify(O.budget));
  ok(O && rel(O.smoked.eatK, O.smoked.depK * 2.5), '훈제 넣은 열량 × 2.5 를 먹음(종전 단위 어긋남)', O && `넣은 ${Math.round(O.smoked.depK)} · 먹은 ${Math.round(O.smoked.eatK)}`);
  ok(O && Object.values(O.per).every((x) => x === 1), '넣는 단위 나눔 없음', O && JSON.stringify(O.per));
  console.log('[② 켬 — 날마다 사냥 고기 6 kg 넣는 마을 14날]');
  const A = run({ T2081_GAME_EAT: '1' });
  ok(A && A.on, '손잡이 켬');
  ok(vDaily(A), '넣은 열량 = 먹은 + 남은 + 썩은 · 날마다 곳간 줄어든 몫 = 먹은 몫', A && `넣은 ${Math.round(A.daily.depK)} · 먹은 ${Math.round(A.daily.eatK)} · 남은 ${Math.round(A.daily.leftK)} · 썩은 ${Math.round(A.daily.rotK)}`);
  if (A) for (const d of A.daily.days.filter((x) => [1, 3, 7, 14].includes(x[0]))) console.log(`      날 ${d[0]}: 넣은 뒤 ${d[1]} · 먹음 ${d[2]} · 썩음 ${d[3]} · 남음 ${d[4]}`);
  ok(A && A.tfe === 3, '곳간 식량 합계에 든다(K)', A && A.tfe);
  console.log('[③ 켬 — 훈제 · 구운 것 넣은 열량 = 먹은 열량]');
  ok(vSmoked(A), '훈제 사냥 고기 6 kg', A && `칸 ${A.smoked.put} (배수 ${A.smoked.per}) · 넣은 ${Math.round(A.smoked.depK)} · 먹은 ${Math.round(A.smoked.eatK)}`);
  ok(A && A.cooked.ok && rel(A.cooked.eatK, A.cooked.depK), '구운 사냥 고기 6', A && `칸 ${A.cooked.put} (배수 ${A.cooked.per}) · 넣은 ${Math.round(A.cooked.depK)} · 먹은 ${Math.round(A.cooked.eatK)}`);
  ok(A && A.cookedBear.ok && rel(A.cookedBear.eatK, A.cookedBear.depK), '구운 곰고기 2', A && `넣은 ${Math.round(A.cookedBear.depK)} · 먹은 ${Math.round(A.cookedBear.eatK)}`);
  console.log('[④ 켬 — 예산 길 · 단위 바뀌는 칸]');
  ok(A && A.budget.mg > 0, '그림자 값이 있는 마을도 meat_game 을 meat 군으로 먹음', A && JSON.stringify(A.budget));
  ok(A && A.per.meat_game === 1 && A.per.meat_raw === 1 && A.per.log === 1 && A.per.smoked_meat_game === 2.5 && Math.abs(A.per.meat_game_cooked - 1.12) < 1e-9, '날고기 · 나무 1 · 훈제 2.5 · 구운 것 1.12', A && JSON.stringify(A.per));
  console.log('[⑥ 받는 쪽(T2093 덧) — 곳간에서 나간 단위 × 칸 배수 × 하루치 = 받은 열량(낱개 끝수 안)]');
  const takeOK = (X, per) => !!X && X.take.ok && X.take.take > 0 && Math.abs(X.take.take * X.take.itemK - X.take.units * per * 2450) < X.take.itemK;
  ok(takeOK(O, 1), '끔 — 1 단위 = 하루치(종전)', O && JSON.stringify(O.take));
  ok(takeOK(A, 2.5) && A.take.per === 2.5, '켬 — 훈제 1 단위 = 2.5 하루치어치 낱개', A && JSON.stringify(A.take));
  console.log('[⑤ 배선 — 존 환산 하나]');
  const Z = fs.readFileSync(path.join(ROOT, 'server', 'zon' + 'e.js'), 'utf8')   // 글자로만 읽는다(존을 띄우지 않음);
  const zi = Z.indexOf('function _unitsOfFor(player) {');
  ok(zi >= 0 && /return SimVillages\.t2081Wrap\(\(item, n\) => \{/.test(Z.slice(zi, zi + 200)), '`_unitsOfFor` 가 `t2081Wrap` 을 거침');
  console.log('[미끼 — 빨강이어야 한다]');
  const mU = run({ T2081_GAME_EAT: '1', T2081_MUTANT: 'unit' });
  ok(mU && !vSmoked(mU), '미끼 unit(넣는 단위 나눔 빠짐) — ③ 이 문다(바꾼 자리 villages.js t2081Per)', mU && `먹은 ${Math.round(mU.smoked.eatK)} ↔ 넣은 ${Math.round(mU.smoked.depK)}`);
  const mL = run({ T2081_GAME_EAT: '1', T2081_MUTANT: 'ladder' });
  ok(mL && !vDaily(mL), '미끼 ladder(사다리에서 meat_game 빠짐) — ② 가 문다(바꾼 자리 economy-sim.js 사다리)', mL && `먹은 ${Math.round(mL.daily.eatK)}`);
  console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
  process.exit(fail ? 1 : 0);
}
