'use strict';
// === scripts/slicer-loop-days.js — `test-tick-slicer` ⑥ 의 증인: **날마다 가장 길게 막힌 한 번**(존에 `--require` 로 싣는다 · 제품 무접촉) [T2376 · 2026-12-25] ===
//
// ★왜: ⑥ 은 종전에 `/perf` 루프 히스토그램의 **창 최댓값 하나**를 팔끼리 견줬다. 그 하나가 셋에 흔들렸다(잰 것 · 보고 T2376):
//   ⓐ 창의 머리 — 대조군은 첫 며칠을 몇 초에 몰아 마감해서, 하네스의 `reset=1` 이 그 앞에 닿느냐 뒤에 닿느냐로 둘째 · 셋째 날이 들고 난다
//   ⓑ 창의 꼬리 — 2초 폴링이 마지막 날의 가장 긴 막힘 앞에서도 뒤에서도 선다
//   ⓒ 조각내기 팔의 최댓값은 늘 부팅에 한 번 있는 조각(첫 하루 끝 쉼터 백필 · `events`)이라 하루하루의 조각내기를 안 잰다
//   ⇒ 막힘을 **게임 날과 함께** 적어 두면 같은 날끼리 견주고, 날들의 가운데 값을 볼 수 있다(⑩ 의 "같은 마을 · 같은 날"과 같은 결).
// ★어떻게: 10 ms 타이머가 제 앞 차례부터 흐른 시간을 재고, 그날의 가장 긴 값이 커질 때마다 `SLICER_LOOP_OUT` 에 한 줄 `[날, ms]` 를 이어 적는다.
//   날 = `slicer-day-stop.js` 가 잡은 존 상태의 `world.day`(아직 못 잡은 부팅 동안은 안 적는다).
const fs = require('fs');
const OUT = process.env.SLICER_LOOP_OUT || '';
if (OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
  const ms = () => Number(process.hrtime.bigint()) / 1e6, top = new Map();
  let last = ms();
  setInterval(() => {
    const t = ms(), gap = t - last, day = globalThis.__slicerDay ? globalThis.__slicerDay() : null;
    if (day != null && gap > (top.get(day) || 0)) { top.set(day, gap); try { fs.appendFileSync(OUT, JSON.stringify([day, +gap.toFixed(1)]) + '\n'); } catch (e) {} }
    last = ms();
  }, 10).unref();
}
