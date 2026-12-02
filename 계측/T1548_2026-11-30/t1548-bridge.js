'use strict';
// (@regress 없음 — 러너 밖 · T1548 곁 하네스 · 제품 무변 · 프리로드로만 실린다)
// === t1548-bridge.js — 다리 손질 조건 판 전용: ① 다리 시계를 K 배(`__t1455.clock`) ② 지름길 후보를 첫 틱에 다 선 것으로(`__t1455.complete`) ===
//   T1455 계측기(`t1455-bridge-probe.js`)는 시계 바닥 `b` 를 프로세스마다 첫 값으로 잡아 껐다 켜면 다리 시각 영역이 어긋난다(저장한 낡음 시각 ↔ 다시 뜬 시계).
//   이 파일은 바닥을 0 으로 고정(`t * K`)해 두 프로세스가 같은 시계를 쓰게 한다 · 이미 선 다리(`done`)는 다시 안 짓는다.
//   env: T1548_BR_CLOCK=<배> · T1548_BR_BUILD=1
const path = require('path'), Module = require('module');
if (!/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js'), K = +process.env.T1548_BR_CLOCK || 0;
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  const r = _p(m, filename);
  if (filename === VF) {
    const g = m.exports.onGameTick; let clk = false, forced = false;
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const st = m.exports.__t740 ? m.exports.__t740() : null;
        if (st && m.exports.__t1455) {
          if (!clk && K > 0 && st.deps && st.deps.t1438Now) { clk = true; m.exports.__t1455.clock((t) => t * K); }
          if (!forced && process.env.T1548_BR_BUILD === '1' && st.ready) { forced = true; for (const s of (m.exports.__t1455.sites() || [])) if (!s.done) m.exports.__t1455.complete(s); }
        }
      } catch (e) {}
      return out;
    };
  }
  return r;
};
