'use strict';
// @harness-only  T1923 세는 관찰기(읽기만 · 값 무변 · 시간 안 잼 · NODE_OPTIONS 맨 앞): 위 계통의 "부른 횟수 ÷ 달라진 횟수"를 econ 날 · 낮/밤 갈래로 T1923_OUT jsonl 에.
//   ① 걸음 커널 앞문 `_wwPreOne` 의 갈래(c 0 잠 · 1 커널 걸음 · 2 JS 정본 · 3 서 있음) × 앞 틱 뒤 그 몸 자리가 바뀌었나(x · y)
//   ② 다섯 걸음 쓸기 `_sweepOne` — 부름 · 몸 칸(x y z hp hunger thirst floor falling onStairId vx vy)이 바뀐 부름 · 허기 · 갈증 꽉(T1467 건넘 조건의 몸 쪽)
//   ③ 결정 `decideNpcBehavior` — 부름 · 박자 넘긴 부름 · 그중 고른 것이 같음(behavior · target · _lifeAct)
//   ④ 활성 판정 `_t774Act` — 부름 · 그 몸의 앞 답과 같음
//   글자 고침은 `Module.prototype._compile` 에서 같은 줄 안(줄 번호 무변).
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1923_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const C = {}; const inc = (k, n) => { C[k] = (C[k] || 0) + (n || 1); };
const LP = new WeakMap(), LA = new WeakMap();
let ZC = null, VS = null, dayK = null, ph = 'd', tickN = 0;
function bucket() {
  try {
    if (!ZC) { for (const k of Object.keys(require.cache)) { if (/server\/zone-config\.js$/.test(k)) ZC = require.cache[k].exports; if (/server\/villages\.js$/.test(k)) VS = require.cache[k].exports; } }
    const d = VS && VS.__t1440 && VS.__t1440.state().lastGameDay;
    const p = ZC ? ZC.worldPhase(Date.now()) : 0; const nph = p > 0.7 ? 'n' : 'd';
    if (dayK !== null && d !== dayK) flush();
    dayK = d; ph = nph;
  } catch (e) {}
}
function flush() { try { fs.appendFileSync(OUT, JSON.stringify({ d: dayK, c: C }) + '\n'); } catch (e) {} for (const k of Object.keys(C)) delete C[k]; }
process.on('exit', flush);
const FIELDS = ['x', 'y', 'z', 'hp', 'hunger', 'thirst', 'floor', 'falling', 'onStairId', 'vx', 'vy'];
globalThis.__t1923 = {
  ww(p, c) {
    if (++tickN % 4096 === 0) bucket();
    const l = LP.get(p); const k = ph + '.ww' + c;
    if (l && l[0] === p.x && l[1] === p.y) inc(k + '.same'); else inc(k + '.chg');
    if (l) { l[0] = p.x; l[1] = p.y; } else LP.set(p, [p.x, p.y]);
  },
  sw(f, p) {
    if (!p.isNpc) return f(p);
    const b = FIELDS.map((n) => p[n]); f(p);
    let ch = false, pos = false; for (let i = 0; i < FIELDS.length; i++) if (!Object.is(b[i], p[FIELDS[i]])) { ch = true; if (i < 2) pos = true; }
    const full = p.hunger === 100 && p.thirst === 100;
    inc(ph + '.sw.' + (ch ? 'chg' : 'same')); if (full) inc(ph + '.sw.full.' + (ch ? 'chg' : 'same'));
  },
  dec(f, npc, now) {
    inc(ph + '.dec.call');
    if (npc.canadiaVillage || now < npc.nextDecisionAt) return f(npc, now);
    const b0 = npc.behavior, x0 = npc.targetX, y0 = npc.targetY, a0 = npc._lifeAct;
    try { return f(npc, now); } finally {
      inc(ph + '.dec.' + ((npc.behavior === b0 && Object.is(npc.targetX, x0) && Object.is(npc.targetY, y0) && npc._lifeAct === a0) ? 'same' : 'chg'));
    }
  },
  act(f, p, i) {
    const v = f(p, i); const l = LA.get(p);
    inc(ph + '.act.' + (l === undefined ? 'new' : (l === v ? 'same' : 'chg'))); LA.set(p, v); return v;
  },
};
const REPL = [
  ['_wwSeq.push(p); _wwCode.push(c);', '_wwSeq.push(p); _wwCode.push(c); globalThis.__t1923.ww(p, c);'],
  ['    const _sweepOne = (p) => {\n', '    const _sweepOne = (p) => globalThis.__t1923.sw(_sweepOne0, p); const _sweepOne0 = (p) => {\n'],
  ['function _t774Act(p, i) {\n', 'function _t774Act(p, i) { return globalThis.__t1923.act(_t774Act0, p, i); } function _t774Act0(p, i) {\n'],
  ['function decideNpcBehavior(npc, now) {', 'function decideNpcBehavior(npc, now) { return globalThis.__t1923.dec(decideNpcBehavior0, npc, now); } function decideNpcBehavior0(npc, now) {'],
];
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/server\/zone\.js$/.test(fn)) {
    const hits = []; for (const [a, b] of REPL) { const n = src.split(a).length - 1; hits.push(n); if (n === 1) src = src.replace(a, b); }
    try { fs.appendFileSync(OUT, JSON.stringify({ hook: 't1923', file: fn, hits }) + '\n'); } catch (e) {}
  }
  return orig.call(this, src, fn);
};
