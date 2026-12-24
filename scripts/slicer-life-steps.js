'use strict';
// === scripts/slicer-life-steps.js — `test-tick-slicer` ⑩ 의 증인(존에 `--require` 로 싣는다 · 제품 무접촉) [T2375 · 2026-12-24] =========
//
// ★왜: ⑩ "쉼표 조각이 안 나눈 한 마을 생활층보다 길지 않다" 를 종전엔 `/perf` 의 창 최댓값 둘(정수 ms)로 봤다. 창 최댓값은 조각 수천 개 가운데
//   **가장 운 나쁜 하나**라 러너가 한 번 멈칫하면(쓰레기 줍기 · 다른 프로세스) 구조와 무관하게 뛴다(CI 22 ≤ 21 · 16 ≤ 14 빨강).
//   ⇒ 조각을 **어느 마을 · 어느 날** 것인지와 함께 적어 두면, 같은 일(같은 마을 · 같은 날)을 여러 팔에서 잰 값의 최솟값으로 멈칫을 뺄 수 있다.
// ★어떻게: `villages.js` 를 읽어들일 때 생활층 조각을 도는 두 자리(쉼표 한 걸음 · 되돌림 한 마을)를 시계로 감싼 글자로 바꾼다(부름 차례 · 값 무변).
//   존이 하루에 한 번 이상 `SLICER_LIFE_OUT` 에 이어 적는다 — 한 줄 = `[날, 마을 번호, 걸린 ms, 갈래]`(갈래 s = 쉼표 조각 · w = 안 나눈 한 마을).
//   바꾼 자리 수를 첫 줄에 적는다 — 제품 글자가 바뀌어 못 물면 하네스 [전제] 가 빨강이다(조용히 0줄로 초록 안 됨).
// ★미끼 `SLICER_LIFE_BAIT=again`: 쉼표 조각을 다 돈 마을의 마지막 조각이 **그 마을 하루의 여섯 배만큼 더** 붙잡는다(조각내기가 한 덩이를 되풀이하는 꼴).
const fs = require('fs');
const OUT = process.env.SLICER_LIFE_OUT || '';
if (OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
  const Module = require('module'), _c = Module.prototype._compile;
  const AGAIN = process.env.SLICER_LIFE_BAIT === 'again';
  const buf = [], sum = new Map();
  const ms = () => Number(process.hrtime.bigint()) / 1e6;
  const put = () => { if (!buf.length) return; const s = buf.join('\n') + '\n'; buf.length = 0; try { fs.appendFileSync(OUT, s); } catch (e) {} };
  const add = (day, vil, t, k) => { buf.push(JSON.stringify([day, vil, +t.toFixed(3), k])); };
  globalThis.__slicerLife = {
    step(g, vil, day) {
      const a = ms(), r = g.next(), key = day + ':' + vil.dbId, s = (sum.get(key) || 0) + (ms() - a);
      sum.set(key, s);
      if (r.done && AGAIN) { const u = ms() + 6 * s; while (ms() < u) { /* 미끼 — 한 덩이를 여섯 번 더 하는 시간 */ } }
      add(day, vil.dbId, ms() - a, 's');
      return r;
    },
    whole(f, vil, day) { const a = ms(); f(vil); add(day, vil.dbId, ms() - a, 'w'); },
  };
  setInterval(put, 500).unref();
  const SWAP = [['const _gd = g.next().done;', 'const _gd = globalThis.__slicerLife.step(g, vil, state.world.day | 0).done;'],
    ['try { _lifeDaily(vil); } catch (e) { console.error(`[${state.zoneId}] 생활층 일일 훅 실패', 'try { globalThis.__slicerLife.whole(_lifeDaily, vil, state.world.day | 0); } catch (e) { console.error(`[${state.zoneId}] 생활층 일일 훅 실패']];
  Module.prototype._compile = function (src, filename) {
    if (/server[\\/]villages\.js$/.test(filename) && typeof src === 'string') {
      const n = SWAP.map(([a]) => src.split(a).length - 1);
      for (const [a, b] of SWAP) src = src.split(a).join(b);
      try { fs.writeFileSync(OUT, JSON.stringify({ swap: n }) + '\n'); } catch (e) {}
    }
    return _c.call(this, src, filename);
  };
}
