'use strict';
// (@regress 없음 — 러너 밖 · T2092 · t1308 러너 감쌈) 러너가 띄우는 존 아이 env 만 바꾼다(제품 무변):
//   T2092_SHIFT_MS(꺼져 있던 시간) — 가상 시계 V0 = 멈춘 V + SHIFT(= 그만큼 꺼져 있다 다시 켬) · 판 자의 "날 뜀 0 고정"(T740_FORCE_JUMP=0)을 걷어 제품 규칙대로
//   T2092_ARM=B — 세계 시계 기점(epoch)을 SHIFT 만큼 뒤로(`lib-epoch-pin` · E2E_WORLD_EPOCH) — 앵커 칸은 run-arm.js 가 DB 에서 함께 민다
const cp = require('child_process'), path = require('path'), os = cp.spawn;
const SHIFT = Number(process.env.T2092_SHIFT_MS || 0), ARM = process.env.T2092_ARM || 'A';
cp.spawn = function (cmd, args, opts) {
  if (Array.isArray(args) && args.some((a) => /server[\\/]zone\.js$/.test(a)) && opts && opts.env) {
    const e = opts.env;
    if (e.T745_V0) e.T745_V0 = String(Number(e.T745_V0) + SHIFT);
    delete e.T740_FORCE_JUMP;
    if (ARM === 'B') { e.E2E_WORLD_EPOCH = String(SHIFT); e.NODE_OPTIONS = (e.NODE_OPTIONS || '') + ` --require ${path.join(__dirname, '..', '..', 'scripts', 'lib-epoch-pin.js')}`; }
    console.log(`[T2092 wrap] arm ${ARM} · V0 ${e.T745_V0} · FORCE_JUMP 걷음 · epoch ${e.E2E_WORLD_EPOCH || 0}`);
  }
  return os.apply(this, arguments);
};
