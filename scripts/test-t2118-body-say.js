#!/usr/bin/env node
// @regress
// @bait 1
// === scripts/test-t2118-body-say.js — 몸이 체력을 깎을 때 화면이 까닭을 말하나 [T2118 · 추위 · 배고픔 · 목마름 같은 틀] ===
//   까닭(T2116 화면 표): 추위로 여섯 시간 깎이는 동안 새 글 0 · 체력 풀이 "아물지 않습니다" · 날씨 풀이는 지붕 아래를 "들판" · 쓰러짐 창 까닭 0.
//   제품 글자를 그대로 떼어(50-i-panel 의 T2118 덩이) 한 상자에서 돌린다 — 사본 식 0. 받는 자리는 글자로 본다.
//   ① 알림: 깎기 시작한 첫 순간 한 번 · 체력 절반 밑에서 한 번 더 · 그 뒤 되풀이 0 · 12 게임시간 안 깎이면 · 쓰러지거나 다 차면 다시 셈 · why 가 extreme 아니면 0 · 축마다 제 글.
//   ② 체력 풀이 · 받는 자리: hp_changed(why extreme) → t2118OnHp · 풀이 = "<축>(으)로 체력이 깎이고 있습니다." · 깎는 동안만(15초).
//   ③ 날씨 풀이: 서버 `weather.indoor`(T526)면 "들판" 대신 "지붕 아래 …".
//   ④ 쓰러짐 창 까닭: `player_downed.source` 를 받아 둠 · 다섯 갈래(추위 · 배고픔 · 목마름 · 짐승 · 사람) 글.
//   ⑤ 깎는 축 무드 칸 붉은 테(data-drain).
//   미끼(바꾼 자리 하나): `T2118_BAIT=nocall` — 30-n-net 받는 자리에서 t2118OnHp 부름을 뺀 사본 → ② 빨강.
//   `T2118_SRC=<폴더>` 면 그 폴더의 public 을 읽는다(옛 코드 빨강 확인용).
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');
const ROOT = process.env.T2118_SRC || path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, name, detail) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${detail ? '  ' + detail : ''}`); };
const BAIT = process.env.T2118_BAIT === 'nocall';
const rd = (f) => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return ''; } };
const PANEL = rd('public/client/50-i-panel.js'), HUD = rd('public/client/44-h-hud.js'), CONST = rd('public/client/00-const.js'), HTML = rd('public/index.html');
let NET = rd('public/client/30-n-net.js');
if (BAIT) NET = NET.split('\n').map((l) => l.replace(/ if \(msg\.why === 'extreme'\) t2118OnHp\(msg\.hp, msg\.why\);/, '')).join('\n');

// ① — 덩이를 떼어 돌린다
const i0 = PANEL.indexOf('  const T2118_KO = '), i1 = PANEL.indexOf('window.__t2118 = ');
const blk = (i0 >= 0 && i1 > i0) ? PANEL.slice(i0, PANEL.indexOf('\n', i1)) : null;
ok(!!blk, '① T2118 덩이가 있다(50-i-panel)');
let T = null, N = [], clock = 0;
const S = { myBody: null, myMaxHp: 100, performance: { now: () => clock }, showNotice: (t) => N.push(t), renderMoodles: () => {}, window: {} };
if (blk) { try { vm.runInNewContext(blk, S); T = S.window.__t2118; } catch (e) { ok(false, '① 덩이 돌리기', String(e).slice(0, 120)); } }
if (T) {
  const SAYC = '추워서 몸이 상하고 있습니다. 불 곁으로 가거나 옷을 입으십시오.';
  S.myBody = { moodles: [{ axis: 'cold', stage: 3, sev: 1 }, { axis: 'carry', stage: 1 }] };
  T.onHp(99, 'damage'); ok(N.length === 0, '① why 가 extreme 아니면 알림 0');
  T.onHp(99, 'extreme'); ok(N.length === 1 && N[0] === SAYC, '① 추위 — 깎기 시작한 첫 순간 한 번(PM 글 그대로)', JSON.stringify(N));
  for (let h = 98; h >= 50; h--) { clock += 3600; T.onHp(h, 'extreme'); }
  ok(N.length === 1, '① 절반 위에서 되풀이 0', `알림 ${N.length}`);
  clock += 3600; T.onHp(49, 'extreme');
  ok(N.length === 2 && N[1] === '체력이 절반 아래입니다. ' + SAYC, '① 체력 절반 밑에서 한 번 더', N[1]);
  for (let h = 48; h >= 1; h--) { clock += 3600; T.onHp(h, 'extreme'); }
  ok(N.length === 2, '① 그 밤 되풀이 0(절반 밑 두 번째 0)', `알림 ${N.length}`);
  clock += 11 * 60000; T.onHp(90, 'extreme'); ok(N.length === 2, '① 11 게임시간 쉬었다 다시 깎여도 0(같은 밤)', `알림 ${N.length}`);
  clock += 13 * 60000; T.onHp(95, 'extreme'); ok(N.length === 3 && N[2] === SAYC, '① 13 게임시간 안 깎인 뒤(다음 밤) 다시 한 번', `알림 ${N.length}`);
  clock += 60000; T.reset(); T.onHp(94, 'extreme'); ok(N.length === 4 && N[3] === SAYC, '① 쓰러졌거나 다 찼으면(t2118Reset) 12시간 안이어도 다시 한 번', `알림 ${N.length}`);
  N = []; clock += 20 * 60000;
  S.myBody = { moodles: [{ axis: 'hunger', stage: 3, sev: 1 }] }; T.onHp(80, 'extreme');
  S.myBody = { moodles: [{ axis: 'thirst', stage: 3, sev: 1 }] }; T.onHp(79, 'extreme');
  ok(N[0] === '배가 고파 몸이 상하고 있습니다. 무엇이든 먹으십시오.' && N[1] === '목이 말라 몸이 상하고 있습니다. 물을 마시십시오.', '① 배고픔 · 목마름도 같은 틀 · 제 글', JSON.stringify(N));
  ok(JSON.stringify(T.draining()) === '["thirst"]', '② 깎는 동안 축 = 그 순간 3단계 깎는 축', JSON.stringify(T.draining()));
  clock += 16000; ok(T.draining().length === 0, '② 15초 안 깎이면 깎는 축 없음');
  ok(T.join(['cold']) === '추위로' && T.join(['hunger']) === '배고픔으로' && T.join(['thirst']) === '목마름으로' && T.join(['cold', 'thirst']) === '추위 · 목마름으로', '② 축 이름 + 로/으로', [T.join(['cold']), T.join(['hunger']), T.join(['thirst'])].join(' '));
  const dc = (s) => T.downCause(s);
  ok(dc('extreme:cold') === '추위로 쓰러졌습니다.' && dc('extreme:hunger') === '배고픔으로 쓰러졌습니다.' && dc('extreme:thirst') === '목마름으로 쓰러졌습니다.'
    && dc('mob:wolf') === '짐승에게 당해 쓰러졌습니다.' && dc('wild:습격') === '짐승에게 당해 쓰러졌습니다.' && dc('player:철수') === '철수에게 맞아 쓰러졌습니다.' && dc('arrow:p3') === '화살에 맞아 쓰러졌습니다.',
    '④ 쓰러짐 까닭 다섯 갈래(추위 · 배고픔 · 목마름 · 짐승 · 사람)', [dc('extreme:cold'), dc('mob:wolf'), dc('player:철수')].join(' / '));
  ok(dc('extreme:cold+thirst') === '추위 · 목마름으로 쓰러졌습니다.' && dc('') === '' && dc('fall') === '높은 데서 떨어져 쓰러졌습니다.', '④ 겹친 축 · 까닭 없음(빈 줄) · 떨어짐');
}
// ② 받는 자리 · 풀이
const hpLine = NET.split('\n').find((l) => /msg\.type === 'hp_changed'/.test(l) ? false : /myHp = msg\.hp;.*updateHud/.test(l) && /msg\.pid === myPid/.test(l));
ok(!!hpLine && /if \(msg\.why === 'extreme'\) t2118OnHp\(msg\.hp, msg\.why\)/.test(hpLine), '② hp_changed 받는 자리가 why extreme 이면 t2118OnHp 를 부른다', hpLine ? '' : '줄 없음');
ok(/const _dr = (?:typeof t2118Draining === 'function' \? t2118Draining\(\) : \[\]|t2118Draining\(\));[\s\S]{0,200}`\$\{t2118Join\(_dr\)\} 체력이 깎이고 있습니다\.`/.test(HUD), '② 체력 풀이 = "<축>(으)로 체력이 깎이고 있습니다." (깎는 동안 · 44 쪽은 50 이 실리기 전 typeof 지킴 — T2328)');
// ③
ok(/myWeather\.indoor \? \([\s\S]{0,120}' · 지붕 아래지만 불이 멀어 춥습니다' : ' · 지붕 아래입니다'\) : ' · 들판이라 막아 주는 것이 없습니다'/.test(HUD), '③ 지붕 아래(weather.indoor)면 "들판" 대신 "지붕 아래 …"');
// ④ 받는 자리
ok(/myDownSource = msg\.source \|\| '';/.test(NET) && /let myDownSource = '';/.test(CONST), '④ player_downed 의 source 를 받아 둔다');
ok(/id="downCause"/.test(HTML) && /getElementById\('downCause'\)[\s\S]{0,120}t2118DownCause\(myDownSource\)/.test(PANEL), '④ 쓰러짐 창 첫 줄 아래 까닭 칸(#downCause)');
ok(/myDownSource = msg\.source \|\| '';[^\n]*\n\s*t2118Reset\(\);/.test(NET) && /if \(myHp >= myMaxHp\) t2118Reset\(\);/.test(NET), '① 다시 셈 자리 둘: 쓰러짐(player_downed) · 체력 다 참(gauges)');
// ⑤
ok(/const _dr = t2118Draining\(\);[\s\S]{0,300}_dr\.includes\(m\.axis\) \? ' data-drain="1" style="outline:2px solid var\(--hp\)/.test(PANEL), '⑤ 깎는 축 무드 칸 붉은 테');
if (!BAIT) {
  const rb = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2118_BAIT: 'nocall' }), encoding: 'utf8' });
  ok(rb.status !== 0 && /✗ ② hp_changed/.test(rb.stdout), '미끼 · 바꾼 자리: 받는 자리에서 t2118OnHp 부름을 뺀 사본 = ② 빨강', `아이 RC ${rb.status}`);
}
console.log(`\n=== ${pass} 통과 / ${fail} 실패 ===${BAIT ? ' (미끼 nocall — ② 빨강이어야)' : ''}`);
process.exit(fail ? 1 : 0);
