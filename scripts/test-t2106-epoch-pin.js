#!/usr/bin/env node
// @regress
// @bait 1
// @date-ok 주입 고정 시각(② 의 now0 — 판마다 같은 시각에서 셈)
// @old-red-also scripts/lib-epoch-pin.js (T2126 — 재는 고침이 제품이 아니라 이 판 도구라, 옛 판에서는 도구도 옛 것으로 되돌려야 빨강이 선다 · `@harness-only` 는 못 담 — `../server/zone-config` 를 불러 test-harness-lint ⑳ 이 막는다)
// === scripts/test-t2106-epoch-pin.js — 세계 시각 못 박기(`lib-epoch-pin` `todShift` · `E2E_NOW_SHIFT_MS`) [T2106 덧] ===
//   제품 0 · 그림 판(`shot-*`) 도구의 자. 볼 것:
//   ① 이름 · 수 → 시: day 12 · night 1 · dusk = 해 짐(낮 몫 끝) 48분 전 · 모르는 이름은 던짐.
//   ② `todShift(tod, x)` 만큼 민 시각에서 서버 현지 시각(`localTod`)이 그 시 — 자리 셋(서 · 가운데 · 동) × 시각 넷.
//   ③ 밀 몫은 하루보다 짧다(0 ≤ 몫 < 하루).
//   ④ 아이 프로세스가 프리로드(`epochPinEnv`)로 같은 몫을 받으면 그 아이의 `Date.now` 가 그만큼 앞 · 현지 시각이 그 시(±2분 — 아이 뜨는 몫).
//   ⑤ env 가 없으면 프리로드는 아무것도 안 한다(`Date.now` 그대로 · 종전 E2E_WORLD_EPOCH 길 그대로).
//   미끼(바꾼 자리 하나): `T2106_BAIT=sign` — 밀 몫의 부호를 뒤집은 사본(아이 판으로 다시 돌림) → ② 가 빨강이어야 한다.
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const EP = require('./lib-epoch-pin');
const C = require('../server/zone-config');
let pass = 0, fail = 0;
const ok = (c, name, detail) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${detail ? '  ' + detail : ''}`); };
const BAIT = process.env.T2106_BAIT === 'sign';
const shift = (t, x, now) => { const s = EP.todShift(t, x, now); return BAIT ? -s : s; };
const d = C.WORLD.dayLengthMs;
const hourOf = (x, now) => 24 * (C.T720_LON_DAY ? C.localTod(x, now) : (C.worldPhase(now) + C.SUNRISE_FRAC) % 1);
const near = (a, b, tol) => { const e = Math.abs(((a - b + 36) % 24) - 12); return e <= tol; };

// ①
ok(EP.todHour('day') === 12 && EP.todHour('night') === 1, '① day 12 · night 1');
const sunset = 24 * (C.SUNRISE_FRAC + C.WORLD.dayPhaseRatio);
ok(Math.abs(EP.todHour('dusk') - (sunset - 0.8)) < 1e-9, '① dusk = 해 짐 48분 전', `${EP.todHour('dusk').toFixed(2)}시 · 해 짐 ${sunset.toFixed(2)}시`);
let threw = false; try { EP.todHour('noon?'); } catch (e) { threw = true; }
ok(threw, '① 모르는 이름은 던진다');

// ② ③
const W = C.WORLD.worldWidth, now0 = Date.UTC(2026, 11, 12, 3, 17, 41);
let bad = 0, n = 0, maxS = 0, minS = Infinity;
for (const x of [W * 0.05, W * 0.5, W * 0.93]) for (const t of ['day', 'dusk', 'night', '7.5']) {
  const s = shift(t, x, now0); n++; maxS = Math.max(maxS, s); minS = Math.min(minS, s);
  if (!near(hourOf(x, now0 + s), EP.todHour(t), 1 / 60)) bad++;
}
ok(bad === 0, '② ★민 시각에서 서버 현지 시각이 그 시(자리 셋 × 시각 넷)', `어긋남 ${bad}/${n}`);
ok(minS >= 0 && maxS < d, '③ 밀 몫은 0 이상 · 하루 밑', `${minS} ~ ${maxS} ms · 하루 ${d}`);

// ④ ⑤ — 아이 프로세스
const probe = "const t=Date.now();const C=require(process.argv[1]);process.stdout.write(JSON.stringify({t, h: C.T720_LON_DAY ? 24*C.localTod(+process.argv[2], t) : null}))";
const x0 = W * 0.7, s0 = shift('night', x0, Date.now());
const env = Object.assign({}, process.env, EP.epochPinEnv(s0, ''));
const t0 = Date.now();
const r = spawnSync(process.execPath, ['-e', probe, path.join(__dirname, '..', 'server', 'zone-config.js'), String(x0)], { env, encoding: 'utf8' });
let J = null; try { J = JSON.parse(r.stdout); } catch (e) {}
const t1 = Date.now();
ok(!!J && J.t - t1 <= s0 + 50 && J.t - t0 >= s0 - 50, '④ 아이 `Date.now` 가 민 몫만큼 앞', J ? `앞선 몫 ${J.t - t0} ~ ${J.t - t1} ms · 민 몫 ${s0}` : `아이 실패 ${String(r.stderr).slice(0, 160)}`);
ok(!!J && (J.h == null || near(J.h, 1, 2 / 60)), '④ 아이의 서버 현지 시각 = night(01시 · ±2분)', J ? `${J.h == null ? '경도 하루 끔' : J.h.toFixed(3) + '시'}` : '');
const env2 = Object.assign({}, process.env, { NODE_OPTIONS: `-r ${path.join(__dirname, 'lib-epoch-pin.js')}` }); delete env2.E2E_NOW_SHIFT_MS;
const t2 = Date.now();
const r2 = spawnSync(process.execPath, ['-e', probe, path.join(__dirname, '..', 'server', 'zone-config.js'), String(x0)], { env: env2, encoding: 'utf8' });
let J2 = null; try { J2 = JSON.parse(r2.stdout); } catch (e) {}
ok(!!J2 && J2.t >= t2 - 5 && J2.t <= Date.now() + 5, '⑤ env 없으면 프리로드는 시계를 안 민다', J2 ? `차 ${J2.t - t2} ms` : '아이 실패');

// 미끼 — 같은 하네스를 부호 뒤집은 사본으로 아이 판에 돌려 ② 가 빨강인지
if (!BAIT) {
  const rb = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2106_BAIT: 'sign' }), encoding: 'utf8' });
  ok(rb.status !== 0 && /✗ ② /.test(rb.stdout), '미끼 · 바꾼 자리: 밀 몫 부호를 뒤집은 사본 = ② 빨강', `아이 RC ${rb.status}`);
}
console.log(`\n=== ${pass} 통과 / ${fail} 실패 ===${BAIT ? ' (미끼 sign — ② 빨강이어야)' : ''}`);
process.exit(fail ? 1 : 0);
