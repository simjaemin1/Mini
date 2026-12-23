#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly C   ← 야간 분할(T238) — 실서버 판 셋(판당 1~2분)
// === scripts/test-t986-bandit-day.js — 도적 하루가 econ 날 자리(날을 올린 머리 바로 뒤)에서 돌면 **두 시계가 같은 자리를 본다** · 벽시계 판 = 가상 시계 판(T986 · 2026-10-28) =====
//
// 판정 사본 0: 진짜 서버 판 자(`t577-server-run.js` — 하루 250ms · 서버 기준선 자 조건 `VILLAGE_CARAVAN_MAX=0` · `T400_BUILD_ACT=0` · 쉼터 `T969_SHELTER_DAY=1`)를
//   시드 42 로 40일 세 판(벽시계 켬 · 가상 시계 켬 · 가상 시계 끔) 띄우고 관찰기(`t986-bandit-witness.js` — 읽기만)가 남긴 것을 본다:
//   도적 하루마다 부른 길(존 틱 · 하루 마감) · 날 올림(econ `head`) 뒤 그때까지 결산한 마을 수 · 그 앞 econ 마을 상태 지문.
//   ★[T990 2026-10-28] T986 끔 발급 → 켬 기본(PM · T986 회부 1 · T974 의 T969 켬 기본과 같은 판 · 되돌림 `=0`). 판은 끔/켬 짝 그대로 — 켬 = 미설정(기본) · 끔 = `=0`.
//     쉼터(T969)도 T974 로 켬 기본이라 env 를 안 싣는다(미설정 = 켬).
//   지키는 것:
//     ⓪ 정적 — 손잡이 글자 `!== '0'` 두 자리(bandits 모듈 상수 · zone `SimVillages.init` 의 `dayBandits`) · env 를 읽는 자리 둘뿐
//     ① 켬(미설정 — 기본) — 두 시계 다 도적 하루가 날마다 하루 마감 자리(`dayTick`)에서 돌고, 머리 뒤 결산 수 = **0**(날을 올린 머리 바로 뒤 · 마을 조각 앞)
//     ② 그리고 두 판의 판 JSON 이 **바이트 같다**
//     ③ ★자명 통과 금지 — 끔(`=0` · 종전 · 존 틱이 부른다)이면 가상 시계 판(결정론)에서도 도적 하루는 머리가 든 틱 **끝**에 돈다 —
//        그 틱에 든 마을 결산 뒤(머리 뒤 결산 수 > 0 인 날이 있다) · 길 = 틱. 벽시계 판에선 그 수가 틱 몫 · 밀림에 달린다(보고 T986 §2)
//   ★[T2347 · 2026-12-23] ② 가 가끔 빨강이던 뿌리 = **띄운 실제 시각**이었다(둘 다 하네스에서 못 박는다):
//     몸이 남는 시간 일에 쓴 실제 ms(틱 간격)를 econ 여가에서 빼는 갈래(T1444)는 벽시계 판에만 선다 — 가상 시계 판은 하루가 250 ms 라 물음 0.
//     벽시계 판은 econ 하루가 실제 수 초라 마을 하루에 사람-날 백여가 실린다(날 6 곳간 · 날 30 인구부터 갈림). 그런데 게임 밤(16.8시 뒤)에 띄운 판은 몸이 내내 자서 0 —
//     게임 2시에 띄우면 빨강 · 17시에 띄우면 초록(게임 하루 = 실제 24분).
//     ㉠ 세 판 모두 `T1422_LEISURE=idle`(t1043 의 T2300 줄과 같은 핀 · 부르는 쪽 값을 덮는다) — 박으면 econ 이 2 · 9 · 17시 판 다 날마다 가상 시계 판과 같다.
//     ㉡ 벽시계 판은 게임 0시에서 띄운다(`phase-pin` · 가상 시계 V0 와 같은 위상) — 몸이 깨어 있는 판이라, 몸 → econ 새 갈래가 생기면 가끔이 아니라 늘 빨강이다.
//     ㉢ 남은 뿌리는 제품이었다(보고 T2347 §1 · ★고침 T2351): 캐러밴 귀로 출발 한 틱 몫 실제 50 ms(`villages.js` `_t2132RetMs`)를 넘긴 몸이 econ 이 밀린 판에선 하루 늦게 떠났다 —
//     이제 미룬 몸도 그날 떠난다(`T2351_RET_DEFER_SAME_DAY` 켬 기본 · 늘 물리는 하네스 = `test-t2351-ret-defer`).
//   T986_KEEP=1 = 판 폴더를 안 지우고 자리를 찍는다(빨강의 첫 갈림을 볼 때).
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게 닿지 않는 주소를 준다
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't986bd-'));
const DAYS = 40, SEED = 42;
function collect(dir) {
  let json = null, wit = null;
  try { json = fs.readFileSync(path.join(dir, `base-${SEED}.json`)); } catch (e) {}
  try { wit = JSON.parse(fs.readFileSync(path.join(dir, `base-${SEED}.t986.json`), 'utf8')); } catch (e) {}
  return { json, wit };
}
function run(tag, env) {
  return new Promise((resolve) => {
    const dir = path.join(TMP, tag);
    const E = Object.assign({}, process.env, { VILLAGE_CARAVAN_MAX: '0', T400_BUILD_ACT: '0', T577_DIR: dir, T577_TAG: 'base', T577_PAR: '1' }, env);
    if (!env.T745_VCLOCK) delete E.T745_VCLOCK;
    if (!env.T986_BANDIT_DAY) delete E.T986_BANDIT_DAY;
    delete E.T969_SHELTER_DAY;   // ★[T990] 쉼터는 기본(T974 켬)
    E.T1422_LEISURE = 'idle';   // ★[T2347] 세 판 모두 — 머리 주석 ㉠
    //   관찰기를 가상 시계보다 앞에(t969-trace 와 같은 차례) — 읽기만
    E.NODE_OPTIONS = `--require ${path.join(__dirname, 't986-bandit-witness.js')}` + ` --require ${path.join(__dirname, env.T745_VCLOCK ? 't745-vclock.js' : 'phase-pin.js')}`;
    delete E.T1299_PHASE_OFF; if (env.T745_VCLOCK) delete E.T1299_PHASE_HOUR; else E.T1299_PHASE_HOUR = '0';   // ★[T2347] 머리 주석 ㉡
    const ch = spawn(process.execPath, [path.join(__dirname, 't577-server-run.js'), String(DAYS), String(SEED)], { cwd: ROOT, env: E, stdio: 'ignore' });
    ch.on('exit', () => resolve(collect(dir)));
  });
}
// 도적 하루마다 — [견준 날 수, 머리 뒤 결산 0 인 날 수, 결산 수 > 0 인 날 수, 길 셈]
function match(w) {
  if (!w) return { n: 0, zero: 0, pos: 0, via: {} };
  let n = 0, zero = 0, pos = 0; const via = {};
  for (const [, [, v, k]] of Object.entries(w.bandit)) { via[v] = (via[v] || 0) + 1; n++; if (k === 0) zero++; else if (k > 0) pos++; }
  return { n, zero, pos, via };
}
(async () => {
  console.log(`\n=== 도적 하루 econ 날 자리 — 벽시계 · 가상 시계(T986 · 시드 ${SEED} · ${DAYS}일) ===`);
  {
    const strip = (f) => fs.readFileSync(path.join(ROOT, 'server', f), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    const B = strip('bandits.js'), Z = strip('zone.js');
    const nB = (B.match(/process\.env\.T986_BANDIT_DAY/g) || []).length, nZ = (Z.match(/process\.env\.T986_BANDIT_DAY/g) || []).length;
    ok(/const T986_BANDIT_DAY = typeof process !== 'undefined' && !!process\.env && process\.env\.T986_BANDIT_DAY !== '0';/.test(B)
      && /dayBandits: process\.env\.T986_BANDIT_DAY !== '0' \? \(\) => Bandits\.dayTick\(\) : null,/.test(Z) && nB === 1 && nZ === 1,
      "⓪ 손잡이 — `!== '0'` 두 자리(★[T990] 켬 기본 · 되돌림 `=0`) · env 를 읽는 자리 둘뿐", `bandits ${nB} · zone ${nZ}`);
  }
  const [w1, v1, v0] = await Promise.all([run('wall-on', {}), run('vc-on', { T745_VCLOCK: '1' }), run('vc-off', { T986_BANDIT_DAY: '0', T745_VCLOCK: '1' })]);
  const mw = match(w1.wit), mv = match(v1.wit), m0 = match(v0.wit);
  ok(mw.n >= DAYS - 3 && mv.n >= DAYS - 3 && m0.n >= DAYS - 3, '[상황] 세 판 다 도적 하루가 날마다 돌았고 관찰기가 그 자리를 적었다(못 읽으면 아래가 자명 통과다)', `견준 날 벽 켬 ${mw.n} · 가 켬 ${mv.n} · 가 끔 ${m0.n}`);
  ok(mw.zero === mw.n && mv.zero === mv.n && !mw.via.tick && !mv.via.tick && mw.via.day === mw.n && mv.via.day === mv.n,
    '★① 켬(미설정 — 기본) — 두 시계 다 도적 하루가 하루 마감 자리(`dayTick`)에서 돌고, 머리 뒤 결산 수 = 0(날을 올린 머리 바로 뒤 · 날마다)', `벽 ${mw.zero}/${mw.n} · 가 ${mv.zero}/${mv.n} · 길 ${JSON.stringify(mw.via)} ${JSON.stringify(mv.via)}`);
  ok(!!(w1.json && v1.json) && Buffer.compare(w1.json, v1.json) === 0, '★② 켬 — 판 JSON 바이트 같음(벽시계 = 가상 시계)', w1.json && v1.json ? `${w1.json.length} B` : '판 JSON 없음');
  ok(m0.n > 0 && m0.pos >= 1 && m0.via.tick === m0.n && !m0.via.day,
    '[미끼 · ③] 끔(`=0` · 종전 · 존 틱) — 가상 시계 판에서도 도적 하루는 머리가 든 틱 끝에 돈다(그 틱에 든 마을 결산 뒤 — 결산 수 > 0 인 날이 있다)', `결산 수 > 0 ${m0.pos}/${m0.n} · 0 ${m0.zero} · 길 ${JSON.stringify(m0.via)}`);
  if (process.env.T986_KEEP === '1') console.log(`판 폴더 ${TMP}`); else fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\n=== PASS ${pass} / FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
