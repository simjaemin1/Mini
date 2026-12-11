#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t2062-house-reserve.js — 집 문 닫힌 마을의 집 나무는 안 판다 `T2062_HOUSE_RESERVE`(기본 끔) ============
//
// ★왜 [T2062 · T2059 회부]
//   집 문이 닫힌 마을(`_gated` — 아이를 못 낳는 마을)이 제 곳간 나무를 수레로 남에게 판다(T2059 · 닫힌 32 곳 나감의 15 %).
//   켜면 닫힌 날 그 마을의 모자란 집 칸(사람 × HOUSE_BUFFER − 주거) × HOUSE_WOOD 를 `v._t2062Res` 에 적고, 수출 문이 보는
//   비축(`seedReserveHeld` — T692 의 같은 문: 첫 짐 후보 · 되사 감 · 발주 사 감)에 더한다. 마을 안 쓰임은 손대지 않는다.
//
// ★★이 하네스가 지키는 것
//   ⓐ 끔(기본) = 종전: 손잡이 거짓 · `_t2062Res` 를 아무 마을도 안 가짐 · 쥔 양 = T692 끔과 같음(0) · `=0` = 미설정
//   ⓑ 켬 — 쥔 양: 곳간 100 · 집 몫 12 → 12 · 곳간 5 → 5(곳간을 넘지 않음) · 통나무 밖 0 · 집 몫 0 → 0 · T692 비축 10 과 함께 → 22 ·
//      수출이 보는 곳간 = 곳간 − 쥔 양 · 되사 감 수량(`_impactBuyV2` held) ≤ 곳간 − 쥔 양
//   ⓒ 켬 — 작은 세계(createWorldV2 seed 11 · 8마을 · 60일): 집 몫 > 0 인 마을-날 = 그날 문 닫힌 마을-날(어긋남 0 · 닫힌 날이 있어야 함) ·
//      집 몫 ≤ 사람 × 1.15 × 1.5
//   ⓓ 자리: 손잡이 읽기 하나 · 집 몫이 서는 줄 하나(`_gated` 바로 뒤) · 쥔 양에 더하는 줄 하나(`seedReserveHeld` 머리)
//   ⓔ 3사본: 번들이 같은 줄을 싣는다 · 랩 두 벌 인라인 = 번들
//   ⓕ 미끼: 집 몫이 서는 줄을 뺀 v1 사본 → 켬에서도 집 몫 0 ⇒ ⓒ 가 빨개진다 · 쥔 양에 더하는 줄을 뺀 사본 → ⓑ 가 빨개진다
//
// 실행: node scripts/test-t2062-house-reserve.js
'use strict';
process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '0';
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra !== undefined && extra !== '' ? `  ${extra}` : '')); };

const V1_PATH = path.join(ROOT, 'sim', 'economy-sim.js');
const V2_PATH = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const S1 = fs.readFileSync(V1_PATH, 'utf8');
const SET_LINE = '  if (T2062_HOUSE_RESERVE) v._t2062Res = _gated ? Math.max(0, _homeN * HOUSE_BUFFER - (v.housing !== undefined ? v.housing : _homeN)) * HOUSE_WOOD : 0;';
const HELD_LINE = "  if (T2062_HOUSE_RESERVE && r === 'wood' && v && v._t2062Res > 0) return Math.min(((T692_SEED_RESERVE && v._seedReserve > 0) ? v._seedReserve : 0) + v._t2062Res, Math.max(0, (v.storage && v.storage[r]) || 0));";
const KNOB_LINE = "const T2062_HOUSE_RESERVE = (typeof process !== 'undefined' && process.env && process.env.T2062_HOUSE_RESERVE === '1');";

// 아이 프로세스 — env 를 바꿔 v1 · v2 를 새로 적재하고 값을 JSON 으로 돌려준다(손잡이는 적재 때 읽는다)
//   mutate: [파일, 찾을 글자, 바꿀 글자] — 적재 때 그 사본 글자만 바꾼다(미끼 — 디스크 무변)
function child(env, mutate) {
  const code = `
    process.env.ENABLE_VILLAGES = '0';
    const fs = require('fs'), Module = require('module');
    const MUT = ${JSON.stringify(mutate || null)};
    if (MUT) { const _l = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
      if (f === MUT[0]) { const c = fs.readFileSync(f, 'utf8'); if (!c.includes(MUT[1])) throw new Error('MUT_MISS'); m._compile(c.replace(MUT[1], MUT[2]), f); return; }
      return _l(m, f); }; }
    const l = console.log; console.log = () => {};
    const v1 = require(${JSON.stringify(V1_PATH)}), v2 = require(${JSON.stringify(V2_PATH)});
    const out = { K: v1.T2062_HOUSE_RESERVE };
    try {
      const mk = (wood, res, seed) => ({ storage: { wood, stone: 50 }, _t2062Res: res, _seedReserve: seed });
      out.held = {
        a: v1.seedReserveHeld(mk(100, 12), 'wood'), b: v1.seedReserveHeld(mk(5, 12), 'wood'), c: v1.seedReserveHeld(mk(100, 12), 'stone'),
        d: v1.seedReserveHeld(mk(100, 0), 'wood'), e: v1.seedReserveHeld(mk(100, 12, 10), 'wood'), av: v1.seedReserveAvail(mk(100, 12), 'wood'),
      };
      const world = v2.createWorldV2({ seed: 11, villageCount: 8 });
      let n = 0, g = 0, r = 0, mis = 0, over = 0, anyRes = false;
      for (let d = 0; d < 60; d++) { v2.tickWorldV2(world);
        for (const v of world.villages) { n++; const gd = !!(v._dpDebug && v._dpDebug.gated); if ('_t2062Res' in v) anyRes = true;
          if (gd) g++; if (v._t2062Res > 0) r++;
          if ((v._t2062Res > 0) && !gd) mis++;
          if (v._t2062Res > v.npcs.length * 1.15 * 1.5 + 1e-9) over++; } }
      const bv = world.villages[0]; bv.storage.wood = 100; bv._t2062Res = 30;
      const held = v1.seedReserveHeld(bv, 'wood');
      const buy = v2._impactBuyV2(bv, 'wood', 1e12, held);
      out.world = { n, g, r, mis, over, anyRes, held, buyQ: buy.qty };
    } catch (e) { out.err = String(e && e.stack || e).slice(0, 400); }
    console.log = l; console.log(JSON.stringify(out));`;
  try {
    const o = execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: Object.assign({}, process.env, { T2062_HOUSE_RESERVE: '' }, env), encoding: 'utf8', maxBuffer: 1 << 26 });
    return JSON.parse(o.trim().split('\n').pop());
  } catch (e) { return { err: String(e && e.message || e).slice(0, 300) }; }
}
const bOk = (H) => !!H && H.a === 12 && H.b === 5 && H.c === 0 && H.d === 0 && H.e === 22 && H.av === 88;

console.log('\nⓐ 끔(기본) = 종전');
const OFF = child({}), Z = child({ T2062_HOUSE_RESERVE: '0' });
ok(OFF.K === false && Z.K === false, 'ⓐ 손잡이 거짓(미설정 · =0)', OFF.err || Z.err || '');
ok(!!OFF.world && OFF.world.anyRes === false && OFF.world.r === 0, 'ⓐ 끔 — 집 몫 칸을 가진 마을 0(60일 · 8마을)', OFF.world ? `닫힌 마을-날 ${OFF.world.g}` : '');
ok(!!OFF.held && OFF.held.a === 0 && OFF.held.e === 0 && OFF.held.av === 100, 'ⓐ 끔 — 쥔 양 0 · 수출이 보는 곳간 = 곳간', JSON.stringify(OFF.held));
ok(!!OFF.world && !!Z.world && JSON.stringify(OFF.world) === JSON.stringify(Z.world), 'ⓐ =0 = 미설정(같은 판)');

console.log('\nⓑ 켬 — 쥔 양');
const ON = child({ T2062_HOUSE_RESERVE: '1' }), ON692 = child({ T2062_HOUSE_RESERVE: '1', T692_SEED_RESERVE: '1' });
ok(ON.K === true && !!ON.held && ON.held.a === 12 && ON.held.b === 5 && ON.held.c === 0 && ON.held.d === 0 && ON.held.av === 88, 'ⓑ 곳간 100 · 집 몫 12 → 12 · 곳간 5 → 5 · 통나무 밖 0 · 집 몫 0 → 0 · 수출 곳간 88', JSON.stringify(ON.held));
ok(bOk(ON692.held), 'ⓑ T692 비축 10 과 함께 → 22', JSON.stringify(ON692.held));
ok(!!ON.world && ON.world.held === 30 && ON.world.buyQ <= 70 + 1e-9 && ON.world.buyQ > 0, 'ⓑ 되사 감 수량(`_impactBuyV2` held) ≤ 곳간 − 쥔 양', ON.world ? `쥔 ${ON.world.held} · 사 감 ${ON.world.buyQ}` : ON.err);

console.log('\nⓒ 켬 — 작은 세계 60일');
ok(!!ON.world && ON.world.g > 0 && ON.world.r > 0 && ON.world.mis === 0 && ON.world.r <= ON.world.g, 'ⓒ 집 몫 > 0 인 마을-날은 다 문 닫힌 날(닫힌 날이 있어야 함)', ON.world ? `닫힘 ${ON.world.g} · 집 몫 ${ON.world.r} · 어긋남 ${ON.world.mis}` : ON.err);
ok(!!ON.world && ON.world.over === 0, 'ⓒ 집 몫 ≤ 사람 × 1.15 × 1.5', ON.world ? `넘음 ${ON.world.over}` : '');

console.log('\nⓓ 자리');
const cnt = (s, x) => s.split(x).length - 1;
ok(cnt(S1, KNOB_LINE) === 1 && cnt(S1, 'process.env.T2062_HOUSE_RESERVE') === 1, 'ⓓ 손잡이 읽기 한 자리');
ok(cnt(S1, SET_LINE) === 1 && cnt(S1, 'v._t2062Res =') === 1 && S1.indexOf(SET_LINE) > S1.indexOf('  if (_gated) dP = 0;') && S1.indexOf(SET_LINE) - S1.indexOf('  if (_gated) dP = 0;') < 40, 'ⓓ 집 몫이 서는 줄 하나(`_gated` 바로 뒤)');
ok(cnt(S1, HELD_LINE) === 1 && S1.indexOf(HELD_LINE) > S1.indexOf('function seedReserveHeld(v, r) {') && S1.indexOf(HELD_LINE) - S1.indexOf('function seedReserveHeld(v, r) {') < 120, 'ⓓ 쥔 양에 더하는 줄 하나(`seedReserveHeld` 머리)');

console.log('\nⓔ 3사본');
const BUN = fs.readFileSync(path.join(ROOT, 'sim', 'economy-engine.browser.js'), 'utf8');
ok(cnt(BUN, SET_LINE) === 1 && cnt(BUN, HELD_LINE) === 1 && cnt(BUN, KNOB_LINE) === 1, 'ⓔ 번들이 같은 줄 셋을 싣는다');
for (const lab of ['마을실험실.html', '전쟁실험실.html']) {
  const p = path.join(ROOT, 'lab', lab); const L = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  ok(cnt(L, SET_LINE) === 1 && cnt(L, HELD_LINE) === 1, `ⓔ 랩 ${lab} 인라인 = 번들`);
}

console.log('\nⓕ 미끼 — 줄을 뺀 사본');
//   ★바꾼 자리 = 찾을 글자가 정본 파일에 있는 수(1 이 아니면 사본이 엉뚱한 줄을 바꾼다)
const nSet = cnt(S1, SET_LINE), nHeld = cnt(S1, HELD_LINE);
const BS = child({ T2062_HOUSE_RESERVE: '1' }, [V1_PATH, SET_LINE, '']);
ok(nSet === 1 && !!BS.world && BS.K === true && BS.world.g > 0 && BS.world.r === 0, 'ⓕ 미끼 [자명 통과 금지] 집 몫이 서는 줄을 뺀 v1 사본 — 켬에서도 집 몫 0 ⇒ ⓒ 빨강', `바꾼 자리 ${nSet} · ` + (BS.world ? `닫힘 ${BS.world.g} · 집 몫 ${BS.world.r}` : BS.err));
const BH = child({ T2062_HOUSE_RESERVE: '1' }, [V1_PATH, HELD_LINE, '']);
ok(nHeld === 1 && BH.K === true && !!BH.held && !bOk(BH.held) && BH.held.a === 0, 'ⓕ 미끼 [자명 통과 금지] 쥔 양에 더하는 줄을 뺀 v1 사본 — 쥔 양 0 ⇒ ⓑ 빨강', `바꾼 자리 ${nHeld} · ` + JSON.stringify(BH.held || BH.err));

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
