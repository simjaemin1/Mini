// [T2422] 존에 덧붙이는 판 꾸밈(`node -r`) — 들어온 손님마다 빈터 문을 연다(부탁 셋 몫) · 터 재료는 탐침이 `__e2e_give` 로 준다. 제품 글자 0줄 · 판정 문 0줄
'use strict';
const Module = require('module'), path = require('path');
const c0 = Module.prototype._compile, ZF = path.join(process.env.CODE_ROOT || path.join(__dirname, '..', '..'), 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;setInterval(() => { for (const p of players.values()) { if (!p || p.isNpc || !p.ws || p._t2422) continue; const s = Onboarding.stateOf(p.playerId); if (s.start_vid == null) continue; p._t2422 = 1; s.lot_ok = 1; s.first_done = 1; s.contrib = 3; Onboarding.__probe.save(p.playerId, s); Onboarding.pushState(p); } }, 1000);
`;
  return c0.call(this, src, f);
};
