'use strict';
// @harness-only  T1960 앞문 몸 셈(읽기만 · 값 무변 · NODE_OPTIONS 맨 앞): zone.js `_wwPreOne` · `_wwPre` 글자에 셈 줄만 덧붙인다(메모리 안 · 파일 안 만짐).
//   셈: 틱 · 앞문에 든 몸(all) · 걸음 문 밖(out: handingOff · 비 NPC · 캐러밴 · 전쟁) · T1467 건넘(sk) · 갈래 0 · 1 · 2 · 3 · 농부 판시계 물음(fq)
//   4096 틱마다 누계를 econ 날과 함께 T1960_OUT jsonl 에 — 날 71 몫 = 누계 차.
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1960_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const C = globalThis.__t1960 = { t: 0, all: 0, out: 0, sk: 0, fq: 0, c: [0, 0, 0, 0] };
let VS = null;
const snap = () => { try { if (!VS) for (const k of Object.keys(require.cache)) if (/server\/villages\.js$/.test(k)) VS = require.cache[k].exports;
  const d = VS && VS.__t1440.state().world.day; fs.appendFileSync(OUT, JSON.stringify({ d, t: C.t, all: C.all, out: C.out, sk: C.sk, fq: C.fq, c: C.c, up: process.uptime() }) + '\n'); } catch (e) {} };
C.snap = snap; process.on('exit', snap);
const orig = Module.prototype._compile;
const rep = (s, a, b, tag) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0 && tag !== 'first') throw new Error('T1960 훅 자리 못 찾음/둘: ' + tag); return s.slice(0, i) + b + s.slice(i + a.length); };
Module.prototype._compile = function (src, fn) {
  if (/server\/zone\.js$/.test(fn)) {
    const a = src.indexOf('function _wwPreOne(p) {'), b = src.indexOf('function _wwPre(moveDt) {');
    let one = src.slice(a, b);
    one = rep(one, 'const _si = T774_ACTIVE_COL ? _t774I++ : 0;', 'const _si = T774_ACTIVE_COL ? _t774I++ : 0; globalThis.__t1960.all++;', 'si');
    one = rep(one, 'if (p.handingOff || !p.isNpc || p.simCaravan || p.simWar) return;', 'if (p.handingOff || !p.isNpc || p.simCaravan || p.simWar) { globalThis.__t1960.out++; return; }', 'out');
    one = rep(one, '(p.simJob !== \'farmer\' || !(SimVillages.t1295S && SimVillages.t1295S(p) > 1))) { _t67Q.push(p); return; }', '(p.simJob !== \'farmer\' || (globalThis.__t1960.fq++, !(SimVillages.t1295S && SimVillages.t1295S(p) > 1)))) { globalThis.__t1960.sk++; _t67Q.push(p); return; }', 'sk');
    one = rep(one, '_wwSeq.push(p); _wwCode.push(c);', 'globalThis.__t1960.c[c]++; _wwSeq.push(p); _wwCode.push(c);', 'c');
    src = src.slice(0, a) + one + src.slice(b);
    src = rep(src, 'function _wwPre(moveDt) {', 'function _wwPre(moveDt) { if ((++globalThis.__t1960.t & 4095) === 0) globalThis.__t1960.snap();', 'pre');
    process.stderr.write('[t1960] 셈 훅 걸림 ' + fn + '\n');
  }
  return orig.call(this, src, fn);
};
