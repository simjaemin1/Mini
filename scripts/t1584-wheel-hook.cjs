// (@regress 없음 — 계측 훅 · 러너 밖 · T1584 깬 몸 줄 셋째 바퀴 값 재기 · 판정 0 · 제품 무접촉)
// === scripts/t1584-wheel-hook.cjs — 색인(`_rebuildSpatialInc`) · 밀기(`sepNpcs`)를 몫으로 가른다 ===
//   T1498 바퀴 훅(`t1498-wheel-hook.cjs`)과 같은 꼴 — 존 글자를 컴파일 때 고친다(사본 트리 · 제품 파일 무접촉).
//   색인 = 주민 고리(plLoop) · 주민 나무 통째 세움/지킴(plBuild) · 몹(mob) · 건물(bld). 밀기 = 버킷 짓기(sepPut) · 깬 몸 9칸 합(sum9) · 쓰기(sepW).
//   9칸 합 · 쓰기는 몸마다 시계를 두 번 읽어야 해서 4틱에 한 번만 잰다(`s4*` — 곱하기 4 를 하지 않은 날값).
//   쓰는 법: us-line `--arm <팔>=<커밋>:T646_PRELOAD=<이 파일>,T1584_WHEEL_OUT=<파일>,T1498_BOTS=20`
//   30초마다 누계 한 줄(JSON) · 횟수: 주민 나무 통째 세움(plRe) · 지킴(plKeep) · 몹 세움(mobRe) · 건물 세움(bldRe) · 주민 나무 항목(plN) · 밀기 줄(mov).
'use strict';
const OUT = process.env.T1584_WHEEL_OUT;
if (process.env.T1498_BOTS) require('./t1498-bots.cjs');
if (OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
  const Module = require('module'), _c = Module.prototype._compile, ZP = require('path').join('server', 'zone.js');
  const H = { t: 0, a: 0n, b: 0n, c: 0n, d: 0n, plLoop: 0n, plBuild: 0n, mob: 0n, bld: 0n, idx: 0n,
    s0: 0n, s1: 0n, sepPut: 0n, sepLoop: 0n, sep: 0n, st: 0, s4n: 0, m0: 0n, s4sum: 0n, s4w: 0n, s4loop: 0n, s4mov: 0, mov: 0, plN: 0 };
  globalThis.__T84W = H;
  const rep = (s, a, b) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0) throw new Error('[t1584 훅] 표지 ' + JSON.stringify(a)); return s.slice(0, i) + b + s.slice(i); };
  Module.prototype._compile = function (content, filename) {
    if (filename.endsWith(ZP) && content.indexOf('let _npcCursor = null;') >= 0) {
      const T = 'process.hrtime.bigint()';
      content = rep(content, '  if (ok && j !== S.pl.length) ok = false;', `globalThis.__T84W.b = ${T};\n`);
      content = rep(content, '  if (T1554_ZV) _zVerify(S);', `globalThis.__T84W.c = ${T};\n`);
      content = rep(content, '  // ── 건물 — 활성 청크 건물', `globalThis.__T84W.d = ${T};\n`);
      content = rep(content, '  const R2 = SEP_SOFT_PX * SEP_SOFT_PX;', `{ const __H = globalThis.__T84W, __n = ${T}; __H.sepPut += __n - __H.s0; __H.s1 = __n; }\n`);
      content = rep(content, '    if (!n && !hn) continue;', `if (globalThis.__T84W.st) { const __H = globalThis.__T84W, __n = ${T}; __H.s4sum += __n - __H.m0; __H.m0 = __n; }\n`);
      // 몸 머리 시계(4틱에 한 번) — `for (const p of movers) {` 바로 뒤 줄 앞에 넣는다
      content = rep(content, '    let sx = 0, sy = 0, n = 0, hx = 0, hy = 0, hn = 0;\n    const bx = (p.x / SEP_BK) | 0', `if (globalThis.__T84W.st) { const __H = globalThis.__T84W, __n = ${T}; if (__H.m0) __H.s4w += __n - __H.m0; __H.m0 = __n; __H.s4mov++; }\n`);
      content += `
;(function () {   // [T1584 바퀴 훅 · 계측기가 박았다 · 제품엔 없다]
  const H = globalThis.__T84W;
  { const f0 = _rebuildSpatialInc; _rebuildSpatialInc = function () { const r0 = _spInc.rebuilt.pl, k0 = _spInc.kept.pl, m0 = _spInc.rebuilt.mob, b0 = _spInc.rebuilt.bld;
      const a = process.hrtime.bigint(); H.b = H.c = H.d = a; try { return f0.apply(this, arguments); } finally { const e = process.hrtime.bigint();
        H.idx += e - a; H.plLoop += H.b - a; H.plBuild += H.c - H.b; H.mob += H.d - H.c; H.bld += e - H.d; H.t++;
        H.plRe += _spInc.rebuilt.pl - r0; H.plKeep += _spInc.kept.pl - k0; H.mobRe += _spInc.rebuilt.mob - m0; H.bldRe += _spInc.rebuilt.bld - b0; H.plN += _spInc.pl.length; } }; }
  H.plRe = 0; H.plKeep = 0; H.mobRe = 0; H.bldRe = 0;
  { const f0 = sepNpcs; sepNpcs = function () { H.st = (H.t % 4 === 0) ? 1 : 0; H.m0 = 0n; const a = process.hrtime.bigint(); H.s0 = a; H.s1 = a;
      try { return f0.apply(this, arguments); } finally { const e = process.hrtime.bigint(); H.sep += e - a; H.sepLoop += e - H.s1; H.mov += _sepMovers.length;
        if (H.st) { if (H.m0) H.s4w += e - H.m0; H.s4loop += e - H.s1; H.s4n++; } H.st = 0; } }; }
  setInterval(() => { let hu = 0; for (const p of players.values()) if (!p.isNpc) hu++;
    const N = (x) => Number(x);
    try { require('fs').appendFileSync(${JSON.stringify(OUT)}, JSON.stringify({ at: Date.now(), ph: typeof worldPhase === 'function' ? worldPhase() : null, t: H.t,
      idxNs: N(H.idx), plLoopNs: N(H.plLoop), plBuildNs: N(H.plBuild), mobNs: N(H.mob), bldNs: N(H.bld), plRe: H.plRe, plKeep: H.plKeep, mobRe: H.mobRe, bldRe: H.bldRe, plN: H.plN,
      sepNs: N(H.sep), sepPutNs: N(H.sepPut), sepLoopNs: N(H.sepLoop), mov: H.mov, s4n: H.s4n, s4mov: H.s4mov, s4sumNs: N(H.s4sum), s4wNs: N(H.s4w), s4loopNs: N(H.s4loop),
      hum: hu, obs: observers.size, npcs: npcs.size, players: players.size, mobs: mobs.size }) + '\\n'); } catch (e) {} }, 30000).unref();
})();
`;
    }
    return _c.call(this, content, filename);
  };
}
