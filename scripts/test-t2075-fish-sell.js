#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t2075-fish-sell.js — 낚은 종 물고기를 곳간 · 거래소가 있는 `fish` 칸으로 받는다(T2075 · 손잡이 `T2075_FISH_SELL=1` 켬 · 끔 기본) · 정본 모듈 · 자식 판 · 미끼 하나 =====
//
// ★왜 [T2060 봇] 플레이어 낚시는 가방에 종 이름(붕어 · 메기 …)으로 넣는데 곳간 넣기 표(`PV_DEPOSIT_MAP`)에 그 이름이 없어
//   곳간 · 거래소 어디에도 못 냈다(거래소 "그만큼 갖고 있지 않습니다"). PM 결정 = 빠진 것 → 있는 `fish` 칸으로 열량대로 접는다(새 econ 칸 0).
//   ① [상황] 끔 = 종전 글자(곳간 "넣을 수 있는 물건이 없습니다" · 거래소 "그만큼 갖고 있지 않습니다" · 표에 종 이름 없음)
//   ② 켬 = 종 둘 섞어 곳간 넣기 — 가방에서 빠짐 · ★열량 보존(넣은 열량 = 곳간 `fish` 에 는 단위 × 하루치 2,450 kcal)
//   ③ 켬 = 거래소 — 섞인 가방에서 견적 받을 양 = 실행 받은 양 · 낸 개수만큼 빠짐 · 곳간 `fish` 에 든 단위 = 빠진 물고기 열량
//   ④ 켬 = 제 칸이 있는 종(연어 · 게 · 새우)은 그 칸 그대로 · `fish` 대표 품목(toEcon) 그대로 · 다른 칸 무접촉
// 미끼(MUT · 빨강이어야 한다 · 바꾼 자리): gone(켬 줄이 접지 않음 → ② ③)
// 실행: node scripts/test-t2075-fish-sell.js   (존 0 · DB 0 · 몇 초)
'use strict';
const path = require('path'), Module = require('module'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const MODE = process.env.T2075_TB_MODE || '';
const MUT_SWAP = { gone: ['villages.js', "if (!PV_DEPOSIT_MAP[k]) PV_DEPOSIT_MAP[k] = 'fish'; }", 'void 0; }'] };
if (MODE) child(); else parent();

function child() {
  const MUT = process.env.T2075_MUTANT || '';
  if (MUT) {   // 메모리 안 글자 바꿈(정본 파일 무접촉)
    const [f, needle, rep] = MUT_SWAP[MUT];
    const orig = Module.prototype._compile;
    Module.prototype._compile = function (src, fn) { if (fn.endsWith(path.sep + f)) { if (src.indexOf(needle) < 0) throw new Error('미끼 바꾼 자리 못 찾음 ' + MUT); src = src.split(needle).join(rep); } return orig.call(this, src, fn); };
  }
  const V = require(path.join(ROOT, 'server/villages.js')), Ev = require(path.join(ROOT, 'server/events.js')), T = require(path.join(ROOT, 'server/trade.js')), K = require(path.join(ROOT, 'server/kcal.js'));
  const P = { food: 1, fish: 3, salmon: 5, crab: 4 };
  const econV2 = { computeShadowPrices: () => Object.assign({}, P), shadowPricesOf: (v, keys) => { const o = {}; for (const k of keys) if (P[k] !== undefined) o[k] = P[k]; return o; } };
  const M = V.playerVillageDepositMap(), D = Ev.buildDeliverable(M), L = { deliverable: D };
  const uo = (item, n) => { const b = K.econUnitsOf(item, n); return b > 0 ? b : n; };
  const vil = () => ({ name: '시험마을', econ: { storage: { food: 100000, fish: 10 } } });
  const kc = (inv0, inv1) => Object.keys(inv0).reduce((s, k) => s + (inv0[k] - (inv1[k] || 0)) * K.kcalOf(k), 0);
  const out = { map: { crucian: M.crucian || null, catfish: M.catfish || null, salmon: M.salmon || null, crab: M.crab || null }, fishList: D.items.get('fish'), toEcon: D.toEcon.get('fish'), dayKcal: K.econUnitsOf('food', 1) > 0 ? 2450 : 0 };
  { const v = vil(), inv = { crucian: 3, catfish: 2 }, inv0 = Object.assign({}, inv); const d = V.playerVillageDeposit(v, inv, { crucian: 3, catfish: 2 }, uo);
    out.dep = { ok: !!d.ok, err: d.err || '', inv: Object.assign({}, inv), dFish: +(v.econ.storage.fish - 10).toFixed(6), kcal: kc(inv0, inv) }; }
  { const inv = { crucian: 50, catfish: 20 }, inv0 = Object.assign({}, inv);
    const q = T.quote(L, econV2, vil(), 0, 'fish', 'food', uo('crucian', 30), { inventory: Object.assign({}, inv), unitsOf: uo, giveCount: 30 });
    const v = vil(); const r = T.exchange({ ledger: L, econV2, vil: v, vid: 0, inventory: inv, giveRes: 'fish', takeRes: 'food', giveQty: 30, unitsOf: uo, deposit: V.playerVillageDeposit });
    out.ex = { qErr: q.err || '', qTake: q.take, ok: !!r.ok, err: r.err || '', take: r.take, gone: (inv0.crucian - inv.crucian) + (inv0.catfish - inv.catfish), dFish: +(v.econ.storage.fish - 10).toFixed(6), kcal: kc({ crucian: 50, catfish: 20 }, inv) }; }
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
}

function parent() {
  let pass = 0, fail = 0;
  const ok = (c, msg, ex) => { if (c) { pass++; console.log(`  ✓ ${msg}${ex != null ? '  ' + ex : ''}`); } else { fail++; console.log(`  ✗ ${msg}${ex != null ? '  ' + ex : ''}`); } };
  const run = (env) => {
    // ★[T2311] 켬 기본이면 이 줄(낚은 종 접기)이 같이 선다 — 이 하네스는 T2075 손잡이 하나만 잰다(T2311 끔 · 켬은 test-t2311)
    const r = spawnSync(process.execPath, [__filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2075_TB_MODE: '1', T2075_FISH_SELL: '', T2311_FOOD_KCAL_PRICE: '0' }, env), encoding: 'utf8', maxBuffer: 1 << 26 });
    const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
    if (!line) { console.log(String(r.stderr || '').slice(-1500)); return null; }
    return JSON.parse(line.slice(2));
  };
  const near = (a, b) => Math.abs(a - b) < 0.01;
  const verdicts = (A) => ({ dep: !!A && A.dep.ok && near(A.dep.dFish * 2450, A.dep.kcal), ex: !!A && A.ex.ok && A.ex.gone === 30 && near(A.ex.dFish * 2450, A.ex.kcal) });
  console.log('[① 끔(미설정) — 종전 글자]');
  const O = run({});
  ok(O && O.map.crucian == null && O.map.catfish == null, '표에 종 이름 없음', O && JSON.stringify(O.map));
  ok(O && !O.dep.ok && /^넣을 수 있는 물건이 없습니다\./.test(O.dep.err), '곳간 넣기 — 종전 거절 글', O && O.dep.err);
  ok(O && !O.ex.ok && O.ex.err === '그만큼 갖고 있지 않습니다.' && O.ex.gone === 0, '거래소 — 종전 거절 글 · 가방 그대로', O && O.ex.err);

  console.log('\n[② ~ ④ 켬 `T2075_FISH_SELL=1`]');
  const A = run({ T2075_FISH_SELL: '1' });
  ok(A && A.map.crucian === 'fish' && A.map.catfish === 'fish', '종 물고기 → 있는 `fish` 칸', A && JSON.stringify(A.map));
  ok(A && A.dep.ok && A.dep.inv.crucian === 0 && A.dep.inv.catfish === 0, '② 섞어 넣기 — 가방에서 빠짐', A && JSON.stringify(A.dep));
  ok(A && near(A.dep.dFish * 2450, A.dep.kcal), `★② 열량 보존 — 곳간 fish +${A && A.dep.dFish} 단위 × 2,450 = 넣은 ${A && A.dep.kcal} kcal`);
  ok(A && A.ex.ok && A.ex.qTake === A.ex.take && A.ex.take > 0, '③ 거래소 — 견적 받을 양 = 실행 받은 양', A && `${A.ex.qTake} · ${A.ex.take}`);
  ok(A && A.ex.gone === 30 && near(A.ex.dFish * 2450, A.ex.kcal), '③ 낸 30 마리가 가방에서 빠지고 곳간 fish 에 그 열량', A && `${A.ex.gone} · ${A.ex.dFish} · ${A.ex.kcal}`);
  ok(A && A.map.salmon === 'salmon' && A.map.crab === 'crab' && A.toEcon === 'fish' && A.fishList[0] === 'fish', '④ 제 칸 있는 종 그대로 · 대표 품목 fish 그대로', A && JSON.stringify(A.map));

  console.log('\n[미끼 — 빨강이어야 한다 · 바꾼 자리 하나]');
  const vA = verdicts(A);
  ok(vA.dep && vA.ex, '본 판 판정 둘 다 참', JSON.stringify(vA));
  const Mu = run({ T2075_FISH_SELL: '1', T2075_MUTANT: 'gone' }), vM = Mu ? verdicts(Mu) : null;
  ok(vM && !vM.dep && !vM.ex, '미끼 gone(켬 줄이 접지 않음) → ② ③ 빨강 · 바꾼 자리 `villages.js` 접는 줄', JSON.stringify(vM));
  console.log(`\n=== T2075 낚은 물고기 팔기: ${pass} 통과 / ${fail} 실패 ===`);
  process.exit(fail ? 1 : 0);
}
