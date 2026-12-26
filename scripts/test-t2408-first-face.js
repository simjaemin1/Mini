#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 3
// === scripts/test-t2408-first-face.js — 첫 화면은 서버가 상태를 먼저 밀어도 마을을 바라본다 (T2408) ====================
//
// ★왜: 새 세계에서 쉼터가 막 선 순간(`_shelterBackfillSteps` → `Onboarding.pushState`) 들어온 손님은 도착 자리(`arrive`)가 없는 상태 한 통을
//   제 첫 물음(0.8초마다)보다 먼저 받는다. 옛 클라는 "상태가 있으니 안 묻는다"여서 영영 마을을 안 바라봤다(웹킷 e2e-onboarding cos −0.766 = 처음 값 동쪽).
// ★재는 것 — 제품 `70-lobby.js` 통째를 vm 에 올려 진짜 `onbTick` · `onbOnMessage` 를 부른다(서버 0):
//   ① 민 상태가 먼저 → 다음 박자에 묻고, 답이 오면 마을을 본다 · 도착 자리를 안다
//   ② 보통 차례(물음 → 답)도 같은 답 · 답 뒤에는 다시 안 묻는다 · ③ 고른 마을이 없는 답(null)도 답이다(끝없이 안 묻는다)
//   ④ 나중에 온 상태(도착 자리 없음)는 몸을 다시 안 돌린다 · ⑤ 서버 글자 — 민 상태엔 `arrive` 칸이 없고 물음의 답엔 늘 있다(이 약속 위에 ① 이 선다)
// 실행: node scripts/test-t2408-first-face.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const SRC = rd('public/client/70-lobby.js'), SRV = rd('server/onboarding.js');

function world(src) {
  const sent = [], el = { classList: { contains: () => false } };
  const ctx = { console, document: { getElementById: (id) => (id === 'game' ? el : null) },
    window: { __getMyAbs: () => ({ x: 1000, y: 1000 }) }, uiCfg: {}, conns: new Map(), primaryZoneId: 'z', innerWidth: 1280, innerHeight: 800,
    sendPrimary: (o) => sent.push(o.type), updateHud: () => {}, showNotice: () => {}, needsRedraw: false, myFacingVx: 1, myFacingVy: 0 };
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: 'public/client/70-lobby.js' });
  const asks = () => sent.filter((t) => t === 'onboarding_state').length;
  return { tick: () => vm.runInContext('onbTick()', ctx), got: (m) => { ctx.__m = JSON.parse(JSON.stringify(m)); vm.runInContext('onbOnMessage(__m)', ctx); },
    asks, face: () => [ctx.myFacingVx, ctx.myFacingVy], arrive: () => vm.runInContext('onbArrive', ctx), err: () => ctx.window.__onbTickErr || '' };
}
const ST = { vid: 1, contrib: 0, need: 3 };
const PUSH = { type: 'onboarding_state', state: ST };                                   // 서버가 먼저 민 것(도착 자리 없음)
const REPLY = { type: 'onboarding_state', state: ST, arrive: { vid: 1, name: '농촌1', faceX: -0.766, faceY: 0.643 } };
const NONE = { type: 'onboarding_state', state: ST, arrive: null };
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const F = [-0.766, 0.643];
const T = {
  a: (src) => { const w = world(src); w.got(PUSH); w.tick(); const n = w.asks(); if (n) w.got(REPLY); return { good: n === 1 && same(w.face(), F) && !!w.arrive() && !w.err(), s: `물음 ${n} · 방향 ${w.face()} ${w.err()}` }; },
  b: (src) => { const w = world(src); w.tick(); w.got(REPLY); w.tick(); w.tick(); return { good: w.asks() === 1 && same(w.face(), F), s: `물음 ${w.asks()} · 방향 ${w.face()}` }; },
  c: (src) => { const w = world(src); w.tick(); w.got(NONE); w.tick(); w.tick(); return { good: w.asks() === 1 && same(w.face(), [1, 0]), s: `물음 ${w.asks()}` }; },
  d: (src) => { const w = world(src); w.tick(); w.got(REPLY); w.got(PUSH); w.tick(); w.got({ ...REPLY, arrive: { ...REPLY.arrive, faceX: 0, faceY: 1 } }); return { good: w.asks() === 1 && same(w.face(), F), s: `물음 ${w.asks()} · 방향 ${w.face()}` }; },
};
console.log('\n=== 첫 화면은 마을을 바라본다 — 서버가 상태를 먼저 밀어도 (T2408) ===');
const R = {}; for (const k in T) R[k] = T[k](SRC);
ok(R.a.good, '① 도착 자리 없는 상태가 먼저 와도 묻고 → 마을을 본다', R.a.s);
ok(R.b.good, '② 보통 차례 — 한 번 묻고 마을을 본다(다시 안 묻는다)', R.b.s);
ok(R.c.good, '③ 고른 마을이 없다는 답(null)도 답이다 — 끝없이 안 묻는다', R.c.s);
ok(R.d.good, '④ 뒤에 온 상태는 몸을 다시 안 돌린다', R.d.s);
const lines = SRV.split('\n').filter((l) => /type: 'onboarding_state'/.test(l) && /publicState\(/.test(l));
const withArr = lines.filter((l) => /arrive: arrivalOf\(/.test(l));
ok(lines.length >= 3 && withArr.length === 1 && /return a \|\| null;/.test(SRV), '⑤ 서버 — `arrive` 칸은 물음의 답 한 자리에만 실린다', `상태 보내는 줄 ${lines.length} · 도착 자리 든 줄 ${withArr.length}`);

console.log('\n미끼');
const BT = {
  a: ['㉠ 상태만 있으면 안 묻는다(옛 꼴) → ①', 'if (!onbState || !onbArrAnswered) {', 'if (!onbState) {'],
  c: ['㉡ 답을 받은 표를 도착 자리가 있을 때만 → ③', 'if (msg.arrive !== undefined) onbArrAnswered = true;', 'if (msg.arrive) onbArrAnswered = true;'],
  d: ['㉢ 이미 본 표를 안 본다 → ④', 'if (!a || onbArrived) return false;', 'if (!a) return false;'],
};
const bait = (k) => { const [, x, y] = BT[k], n = SRC.split(x).length - 1, red = n === 1 ? Object.keys(T).filter((j) => !T[j](SRC.split(x).join(y)).good) : []; return { good: n === 1 && red.join() === k, s: `자리 ${n} · 빨강 ${red.join() || '없음'}` }; };
{ const b = bait('a'); ok(b.good, `미끼 ${BT.a[0]} 만 빨강 — 바꾼 자리 1곳`, b.s); }
{ const b = bait('c'); ok(b.good, `미끼 ${BT.c[0]} 만 빨강 — 바꾼 자리 1곳`, b.s); }
{ const b = bait('d'); ok(b.good, `미끼 ${BT.d[0]} 만 빨강 — 바꾼 자리 1곳`, b.s); }
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
