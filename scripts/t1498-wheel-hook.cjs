// (@regress 없음 — 계측 훅 · 러너 밖 · T1498 바퀴 ② 값 재기 · 판정 0 · 제품 무접촉)
// === scripts/t1498-wheel-hook.cjs — 색인(`_rebuildSpatialInc`) · 밀기(`sepNpcs`) 바퀴의 틱당 시간 · 활성 몸 · 민 몸 · 사람 수 ===
//   쓰는 법(t646 판): us-line `--arm <팔>=<커밋>:T646_PRELOAD=<이 파일>,T1498_WHEEL_OUT=<파일>` (봇 판은 봇 프리로드와 같이 — 쉼표 대신 `T1498_BOTS` 를 이 훅이 읽어 봇 훅을 부른다)
//   존 글자를 컴파일 때 덧붙인다(사본 트리 · 제품 파일 무접촉). 30초마다 누계를 파일에 한 줄(JSON) — 국면(`worldPhase`) · 틱 · 색인 ns · 밀기 ns · 활성 몸(색인 열 `act`) ·
//   밀기 줄(`_sepMovers` — T676 켬) · 사람(players 의 비 NPC) · 관측자.
'use strict';
const OUT = process.env.T1498_WHEEL_OUT;
if (process.env.T1498_BOTS) require('./t1498-bots.cjs');
if (OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
  const fs = require('fs'), Module = require('module'), _c = Module.prototype._compile, ZP = require('path').join('server', 'zone.js');
  const H = { t: 0, idx: 0n, sep: 0n, act: 0, mov: 0, hum: 0, obs: 0, n: 0 };
  globalThis.__T98W = H;
  Module.prototype._compile = function (content, filename) {
    if (filename.endsWith(ZP) && content.indexOf('let _npcCursor = null;') >= 0) {
      content += `
;(function () {   // [T1498 바퀴 훅 · 계측기가 박았다 · 제품엔 없다]
  const H = globalThis.__T98W;
  { const f0 = _rebuildSpatialInc; _rebuildSpatialInc = function () { const a = process.hrtime.bigint(); try { return f0.apply(this, arguments); } finally { H.idx += process.hrtime.bigint() - a; H.t++;
      if (H.t % 10 === 0) { let ac = 0; const A = _spInc.act; for (let i = 0; i < A.length; i++) if (A[i]) ac++; H.act += ac; H.n++; } } }; }   // 활성 몸은 10 틱에 한 번 센다(훅 몫을 덩이에 덜 얹게)
  { const f0 = sepNpcs; sepNpcs = function () { const a = process.hrtime.bigint(); try { return f0.apply(this, arguments); } finally { H.sep += process.hrtime.bigint() - a; H.mov += _sepMovers.length; } }; }
  setInterval(() => { let hu = 0; for (const p of players.values()) if (!p.isNpc) hu++;
    try { require('fs').appendFileSync(${JSON.stringify(OUT)}, JSON.stringify({ at: Date.now(), ph: typeof worldPhase === 'function' ? worldPhase() : null, t: H.t, idxNs: Number(H.idx), sepNs: Number(H.sep), act: H.act, actN: H.n, mov: H.mov, hum: hu, obs: observers.size, npcs: npcs.size, players: players.size }) + '\\n'); } catch (e) {} }, 30000).unref();
})();
`;
    }
    return _c.call(this, content, filename);
  };
}
