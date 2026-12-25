#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly C   ← 야간 분할(T238) — 실서버 판 넷(한꺼번에)
// === scripts/test-t969-shelter-day.js — 쉼터 백필이 econ 날 자리에서 서면 **벽시계 판 = 가상 시계 판**(T969 · 2026-10-28) =====================
//
// 판정 사본 0: 진짜 서버 판 자(`t577-server-run.js` — 하루 250ms · 서버 기준선 자 조건 `VILLAGE_CARAVAN_MAX=0` · `T400_BUILD_ACT=0`)를 시드 42 로 61일
//   벽시계 · 가상 시계(`t745-vclock`) 두 판 띄워 판 JSON 과 쉼터가 선 날(존 기록 `🛖 공용 쉼터 백필` 줄 앞의 econ 날)을 본다.
//   ★[T974 2026-10-28] T969 끔 발급 → 켬 기본(PM · 열일곱째 판 · 되돌림 `=0`). 판은 끔/켬 짝 그대로 — 켬 = 미설정(기본) · 끔 = `=0`.
//   지키는 것:
//     ⓪ 정적 — 손잡이 글자 `!== '0'` 두 자리(모듈 상수 · `SimVillages.init` 의 `dayShelter` — 그 줄은 상수보다 앞이라 env 를 직접 읽는다) · env 를 읽는 자리 둘뿐
//     ① 켬(미설정 — 기본) — 두 판의 쉼터가 같은 econ 날에 선다(첫 판 = ⌈15,000 ms ÷ 250 ms⌉ = 60 째 마감 · 그 줄 앞 마지막 `마을 econ day` 줄은 59)
//     ② 그리고 두 판의 판 JSON 이 **바이트 같다**(econ · 마을 칸 · 판 끝 수)
//     ②′ ★[T2381] 미끼 — 자정 창 차례를 끄면(`T2302_WINDOW_SEQ=0`) 밀린 벽시계 판이 가상 시계 판과 다시 갈린다(= ② 는 그 줄이 잡고 있다)
//     ③ ★자명 통과 금지 — 끔(`=0` · 종전 벽시계 타이머)이면 벽시계 판의 쉼터가 켬 판과 다른 날에 선다(기동 · 마감이 실제 시간을 먹는다 — 이 판이 잡은 갈림의 첫 칸)
//   ★[T2379 · 2026-12-25] ② 가 빨강이던 뿌리는 둘 — 하네스 하나 · 제품 하나(둘 다 고침 · 보고 T2379 · T2381):
//     (하네스) 벽시계 판에서만 몸이 남는 시간 일에 쓴 실제 ms 가 econ 여가에서 빠진다(T1444 · 날 2 마을 `_t1444Rest` → 날 5 여가 → 판 JSON 날 30). 밤에 띄우면 몸이 자서 0.
//       ㉠ 세 판 모두 `T1422_LEISURE=idle` ㉡ 벽시계 판은 게임 0시에서 띄운다(`phase-pin`) — `test-t986-bandit-day` 머리 주석 T2347 ㉠ ㉡ 과 같은 핀.
//     (제품) 밀린 벽시계 판은 자정 창이 한 마감으로 뭉쳐 도적 하루와 econ:caravan 사이에 몸 틱이 안 낀다 → 날 47 길목 만남 둘이 빠진다(`villages.js _t731Tick` · T2300 ③).
//       ★[T2381] `T2302_WINDOW_SEQ` 가 켬 기본이 되어 ② 가 초록이다(머리 창과 꼬리 창 사이에 몸 틱이 늘 낀다). 그 전에는 늘 빨강이었다.
//     T969_OLDPIN=1 = 핀을 빼고 게임 2시(몸이 깬 때)에 띄운다 — 손잡이를 켜도 옛 빨강이 다시 선다. T969_KEEP=1 = 판 폴더를 안 지우고 자리를 찍는다.
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게 닿지 않는 주소를 준다
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't969sd-'));
const DAYS = 61, SEED = 42;
const OLDPIN = process.env.T969_OLDPIN === '1';   // 옛 꼴(핀 없음) 재현 — 머리 주석 T2379
function collect(dir) {   // 판 JSON 과 쉼터가 선 날(백필 줄 앞 가장 가까운 `마을 econ day N` 줄의 N)
  let json = null, day = null;
  try { json = fs.readFileSync(path.join(dir, `base-${SEED}.json`)); } catch (e) {}
  try {
    const L = fs.readFileSync(path.join(dir, `base-${SEED}.log`), 'utf8').split('\n');
    const i = L.findIndex((l) => /공용 쉼터 백필 — \d+곳에 세웠다/.test(l));
    // ★[PM land1084] 백필 줄이 첫 `마을 econ day` 줄보다 앞이면 0(= 첫 하루 마감 전에 섰다) — 줄이 아예 없을 때만 null.
    //   `T1327_ROUTE_FIX` 켬 기본 뒤 새 판 폴더 기동(교역로를 새로 판다)이 길어져 끔(벽시계 15초 타이머) 판의 쉼터가 첫 요약 줄 앞에 선다(main 은 날 4).
    //   ★[T1383] 0 은 그 뒤에 요약 줄이 실제로 있을 때만(판이 하루 마감까지 돌았다) — 백필 뒤 판이 죽은 끔 판이 0 으로 읽혀 ③ 이 초록이 되던 틈을 막는다
    //     (`계측/T1383_2026-11-19/t969-공격.js` — 죽은 판 · 요약 줄 0 · 판 JSON 0 → 고침 전 0 · 뒤 null).
    if (i >= 0) { day = L.slice(i + 1).some((l) => /마을 econ day \d+/.test(l)) ? 0 : null; for (let j = i; j >= 0; j--) { const m = /마을 econ day (\d+)/.exec(L[j]); if (m) { day = +m[1]; break; } } }
  } catch (e) {}
  return { json, day };
}
function run(tag, env) {
  return new Promise((resolve) => {
    const dir = path.join(TMP, tag);
    const E = Object.assign({}, process.env, { VILLAGE_CARAVAN_MAX: '0', T400_BUILD_ACT: '0', T577_DIR: dir, T577_TAG: 'base', T577_PAR: '1' }, env);
    if (!env.T745_VCLOCK) delete E.T745_VCLOCK;
    if (!env.T969_SHELTER_DAY) delete E.T969_SHELTER_DAY;
    if (!env.T2302_WINDOW_SEQ) delete E.T2302_WINDOW_SEQ;   // ★[T2381] 켬 팔 = 미설정(기본) — 부르는 쪽 값이 새지 않게
    if (OLDPIN) delete E.T1422_LEISURE; else E.T1422_LEISURE = 'idle';   // ★[T2379] 머리 주석 ㉠
    E.NODE_OPTIONS = `--require ${path.join(__dirname, env.T745_VCLOCK ? 't745-vclock.js' : 'phase-pin.js')}`;
    delete E.T1299_PHASE_OFF; if (env.T745_VCLOCK) delete E.T1299_PHASE_HOUR; else E.T1299_PHASE_HOUR = OLDPIN ? '2' : '0';   // ★[T2379] 머리 주석 ㉡
    //   판 자는 스스로 닫히는 판(T577_DAYS) — 끝(exit)을 기다린다(판 자 안에서 존 준비 증인 `FB.waitUp` 이 기동을 본다)
    const ch = spawn(process.execPath, [path.join(__dirname, 't577-server-run.js'), String(DAYS), String(SEED)], { cwd: ROOT, env: E, stdio: 'ignore' });
    ch.on('exit', () => resolve(collect(dir)));
  });
}
(async () => {
  console.log(`\n=== 쉼터 백필 econ 날 자리 — 벽시계 · 가상 시계(T969 · 시드 ${SEED} · ${DAYS}일) ===`);
  {
    const Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    const n = (Z.match(/process\.env\.T969_SHELTER_DAY/g) || []).length;
    ok(/const T969_SHELTER_DAY = process\.env\.T969_SHELTER_DAY !== '0';/.test(Z) && /dayShelter: process\.env\.T969_SHELTER_DAY !== '0' \? \(d\) => _t969ShelterDay\(d\) : null,/.test(Z) && n === 2,
      "⓪ 손잡이 — `!== '0'` 두 자리(★[T974] 켬 기본 · 되돌림 `=0`) · env 를 읽는 자리 둘뿐", `${n}자리`);
  }
  //   ★[T2381] 네 판을 한꺼번에 — 판마다 존 하나(코어 하나 · 약 1 GB). 둘씩 돌면 이 상자에서 23분이라 CI 긴 판 시한(35분)에 빠듯하다. 벽시계 판은 어차피 늘 밀려 있어 답이 짐을 안 탄다.
  const [w1, v1, w0, wq] = await Promise.all([run('wall-on', {}), run('vc-on', { T745_VCLOCK: '1' }), run('wall-off', { T969_SHELTER_DAY: '0' }), run('wall-seq0', { T2302_WINDOW_SEQ: '0' })]);
  ok(w1.day != null && w1.day === v1.day && w1.day === 59, '★① 켬(미설정 — 기본) — 두 판의 쉼터가 같은 econ 날(60 째 마감 — 앞 요약 줄 59)에 선다', `벽시계 ${w1.day} · 가상 시계 ${v1.day}`);
  ok(!!(w1.json && v1.json) && Buffer.compare(w1.json, v1.json) === 0, '★② 켬 — 판 JSON 바이트 같음(벽시계 = 가상 시계)', w1.json && v1.json ? `${w1.json.length} B` : '판 JSON 없음');
  ok(!!(wq.json && v1.json) && wq.day === v1.day && Buffer.compare(wq.json, v1.json) !== 0, '★[미끼 · ②′] 자정 창 차례 끔(`T2302_WINDOW_SEQ=0`) — 쉼터 날은 같은데 판 JSON 이 가상 시계 판과 갈린다', wq.json && v1.json ? `쉼터 ${wq.day} · ${wq.json.length} B ↔ ${v1.json.length} B` : '판 JSON 없음');
  ok(w0.day != null && w0.day !== w1.day, '[미끼 · ③] 끔(`=0` · 종전 벽시계 타이머) — 벽시계 판 쉼터는 켬 판과 다른 날(이 갈림의 첫 칸)', `벽시계 끔 ${w0.day} ↔ 켬 ${w1.day}`);
  if (process.env.T969_KEEP === '1') console.log(`판 폴더 ${TMP}`); else fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\n=== PASS ${pass} / FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
