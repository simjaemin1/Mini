'use strict';
// T2387 — 존에 `--require` 로 실어 팔마다 날이 열린 때 · 마감이 끝난 때(첫 틱부터 초)를 적는다(읽기만 · 제품 무접촉)
//   쓰기: DAYTRACE_OUT=<파일> NODE_OPTIONS="--require $PWD/계측/T2387_2026-12-25/날자취.js" node scripts/test-tick-slicer.js
const M = require('module'), fs = require('fs'), OUT = process.env.DAYTRACE_OUT, load = M._load;
let hooked = false;
if (OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) M._load = function (q) {
  const m = load.apply(this, arguments);
  if (!hooked && /[\\/]villages(\.js)?$/.test(String(q)) && m && typeof m.__p3Bind === 'function') {
    hooked = true;
    const ms = () => Number(process.hrtime.bigint()) / 1e9, arm = (/slicer-(\w+)-z\.db/.exec(process.env.DB_PATH || '') || [])[1] || '?';
    let st = null, t0 = null, day = null, n = 0, open = [], end = [], done = false; const tick = m.onGameTick;
    m.onGameTick = function () {
      if (!st) { try { st = m.__p3Bind({}).state; } catch (e) {} }
      const on = st && st.ready && st.world; if (on && t0 == null) { t0 = ms(); day = st.world.day; }
      const j = !!(st && st.tickJobs), r = tick.apply(this, arguments);
      if (on) {
        n++; const t = +(ms() - t0).toFixed(1);
        if (st.world.day !== day) { day = st.world.day; open.push([day, t, n]); }
        if ((j || open.length > end.length) && !st.tickJobs && !st._t731 && end.length < open.length) end.push([day, t, n]);
        if (!done && st.dayFreeze && !st.tickJobs && !st._t731) { done = true; fs.appendFileSync(OUT, JSON.stringify({ arm, open, end }) + '\n'); }
      }
      return r;
    };
  }
  return m;
};
