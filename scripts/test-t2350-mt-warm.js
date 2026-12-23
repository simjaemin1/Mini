#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2350-mt-warm.js — 산을 처음 그리는 프레임이 셰이더 서기를 안 기다린다 (T2350) ==========
// ★왜 [지시 T2350] 산을 처음 그리는 프레임이 200 ms 안팎 멎었다. 값은 화소 읽기 `_mt3ReadBox` 에 찍혔지만 읽는 네모는 100×88 이고, 실제로는 **첫 그리기에서 셰이더가
//   기계어로 서는 값**을 바로 뒤의 `readPixels` 가 기다린 것이다. 접속 화면에서 텍스처가 오면 `_mt3GlWarm` 이 작은 삼각형 하나를 그려만 두고(읽지 않음) 그 값을 거기서 치른다.
// 재는 것(제품 `11-r1-mountain.js` 의 토막을 거짓 GL 에 올림 · 시계도 거짓 = 벽시계 0). 거짓 GL 의 규칙(상자에서 잰 대로): 새 꼴(꼭짓점 칸 · 텍스처 꼴 · 섞기)로 처음 그리면
//   200 ms 일이 생기고, 그 일은 **그리던 판이 끝날 때**(화면을 텍스처로 옮김 · 답을 돌려받음) 시작된다 — `flush` 만으로는 안 시작된다. 주 스레드는 답을 돌려받는 부름(`readPixels` · `finish`)에서만 기다린다.
//   ① 데우기 자체는 주 스레드를 안 붙든다(읽기 · finish 0 · 기다림 0)
//   ② 데운 뒤 첫 산 그리기(제품 `_mt3GlDraw`)가 안 기다린다 — 데우는 꼴이 진짜 꼴과 같아야 선다 · 안 데우면 200 ms(대조)
//   ③ 남기는 것 없음 — 높이 텍스처 열쇠가 비어 첫 청크가 제 높이를 올린다 · 캔버스가 비어 있다
//   ④ 텍스처가 한 장이라도 안 왔으면 손대지 않는다(켜면 캔버스 판으로 굳는다) · 두 번째 부름은 아무 일 없음
//   ⑤ 그림이 오는 문(00-const)과 맨 끝 조각(99-main)이 데우기를 부른다
// 화면째 화소 맞대기는 `계측/T2350_2026-12-23/sameprobe.js`(산 가장자리 넷 · 물가 넷).
// 데우기 값이 접속 화면에서 정말 치러지는지는 `계측/T2350_2026-12-23/lobbyprobe.js`(진짜 크롬).
// 미끼: ㉠ 데우기가 판을 안 끝내면(`flush` 만) → ② 빨강 · ㉡ 데우고 바로 읽으면 → ① 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs'), path = require('path'), vm = require('vm');
const LB = require('./lib-bait');
const rd = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', 'client', f), 'utf8');
const MTN = rd('11-r1-mountain.js');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? `  ${x}` : '')); };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); return i < 0 || j < 0 ? '' : s.slice(i, j); };
const done = () => { console.log(`\n결과: ${pass} 통과 / ${fail} 실패`); process.exit(fail ? 1 : 0); };
console.log('\n=== T2350 산 GL 데우기 — 첫 산이 셰이더 서기를 안 기다린다 ===');

const INIT = cut(MTN, '  function _mt3GlInit(', '  // ── 띠 하나를 GPU 로 그려 띠 캔버스에 붙인다');
const DRAW = cut(MTN, '  function _mt3GlDraw(', '  // 시험 손잡이 — 짝 비교 프로파일러');
ok(INIT && DRAW, '제품 토막 둘을 찾음');
if (!/function _mt3GlWarm\(/.test(INIT)) { ok(false, '★산 GL 데우기 `_mt3GlWarm` 이 있다'); done(); }

const BUILD = 200;                                   // 거짓 GL — 새 꼴 하나가 서는 값(상자에서 잰 180 ~ 210 ms)
function world(body, loaded) {
  const X = { t: 0, wait: 0, busy: 0, todo: 0, calls: {}, built: new Set(), ups: [], dirty: false };
  const st = { tex: {}, unit: 0, att: {}, on: new Set(), caps: new Set(), scissor: null };
  const start = () => { if (X.todo) X.busy = Math.max(X.busy, X.t) + X.todo; X.todo = 0; };
  const block = () => { start(); if (X.busy > X.t) { X.wait += X.busy - X.t; X.t = X.busy; } };
  const base = {
    getShaderParameter: () => true, getProgramParameter: () => true, getAttribLocation: (p, n) => ['p', 'c', 'm', 'hh'].indexOf(n), getUniformLocation: (p, n) => n,
    createTexture: () => ({ id: (X.tid = (X.tid || 0) + 1) }), createShader: () => ({}), createProgram: () => ({}), createBuffer: () => ({}),
    activeTexture: (u) => { st.unit = u; }, bindTexture: (k, t) => { st.tex[st.unit] = t; },
    texImage2D: (...a) => { const t = st.tex[st.unit]; t.fmt = a.length + ':' + a[2] + ':' + (a.length > 6 ? a[3] + 'x' + a[4] : 'im'); X.ups.push(a); },
    enableVertexAttribArray: (l) => st.on.add(l), vertexAttribPointer: (l, n, ty, nm, stride, off) => { st.att[l] = [n, ty, nm, stride, off]; },
    enable: (c) => st.caps.add(c), disable: (c) => st.caps.delete(c),
    clear: () => { if (!st.caps.has('SCISSOR_TEST')) X.dirty = false; },
    drawArrays: (mode, i, n) => { if (!(n > 0)) return; const k = JSON.stringify([mode, st.att, [...st.on], [0, 1, 2].map((u) => (st.tex['TEXTURE' + u] || {}).fmt), st.caps.has('BLEND'), st.caps.has('DEPTH_TEST')]);
      if (!X.built.has(k)) { X.built.add(k); X.todo += BUILD; } X.dirty = true; },
    copyTexImage2D: (k, l, f, x, y, w, h) => { st.tex[st.unit].fmt = 'copy:' + w + 'x' + h; start(); },
    readPixels: block, finish: block,
  };
  const gl = new Proxy(base, { get: (o, k) => { if (typeof k !== 'string') return undefined; if (/^[A-Z0-9_]+$/.test(k)) return k; return (...a) => { X.calls[k] = (X.calls[k] || 0) + 1; return o[k] ? o[k](...a) : undefined; }; } });
  const im = (on) => ({ naturalWidth: on ? 512 : 0, naturalHeight: on ? 256 : 0 });
  const C = { console: { log() {}, warn() {} }, Math, performance: { now: () => X.t }, document: { createElement: () => ({ width: 0, height: 0, getContext: () => gl }) }, uiCfg: { mtReadPx: true }, GTEX: { rock_angled: im(loaded[0]), grass_angled: im(loaded[1]) } };
  C.window = C; vm.createContext(C);
  X.api = vm.runInContext(`(function(){
    const _mgl = { cv: null, gl: null, pr: null, ok: null, uni: {}, hTex: null, rTex: null, gTex: null, vbo: null, buf: null, hKey: '', lp: -1, lc: -1, lm: -1, lh: -1 };
    let MT3_GL = 1; const MT3_CV0 = 128, MT3_VS = '', MT3_FS = '', MT3_HTEX = 64, MT3_HMAX = 35, MT3_L = [0, 0, 1], MT3_TW = 512, MT3_TH = 256, MT3_ROCKS = 0.35, MT3_TEXON = 1, MT3_AOON = 1, MT3_AOBOX = 0, MT3_FRINGE = 1, MT3_FR_H = 1.6, MT_FADE_PLANE = 1;
    const _mtP = { draw: 0, blit: 0, n: 0, tri: 0, cvpx: 0 };
    ${body}\n${DRAW}
    return { warm: _mt3GlWarm, mgl: _mgl, first: () => { if (!_mt3GlInit()) return false; const g = { createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} };
      return _mt3GlDraw(g, { i0: 0, j0: 0, N: 64, cor: () => 3 }, 'z_0_0', new Float32Array(18), 18, 0, 0, 100, 88, null, null); } }; })()`, C, { filename: 'warm.js' });
  return X;
}
function run(body) {   // 접속 화면에서 데움 → 1초 지남 → 첫 산
  const X = world(body, [true, true]), o = {}; o.did = X.api.warm(); o.warmWait = X.wait; o.sync = (X.calls.readPixels || 0) + (X.calls.finish || 0); o.dirty = X.dirty; o.key = X.api.mgl.hKey; o.draws = X.calls.drawArrays || 0;
  o.again = X.api.warm(); X.t += 1000; const u = X.ups.length; o.drew = X.api.first(); o.firstWait = X.wait - o.warmWait; o.up = X.ups.length - u; o.hh = o.up ? X.ups[u][8][0] : 0; o.key2 = X.api.mgl.hKey; return o;
}
const A = run(INIT);
ok(A.did === true && A.warmWait === 0 && A.sync === 0, '★① 데우기가 주 스레드를 안 붙든다', `읽기 · finish ${A.sync} · 기다림 ${A.warmWait} ms(거짓 시계)`);
{ const X = world(INIT, [true, true]); X.api.first(); ok(X.wait === BUILD, '② 대조 — 안 데우면 첫 산이 그 값을 다 기다린다', `${X.wait} ms`); }
ok(A.drew === true && A.firstWait === 0, '★② 데운 뒤 첫 산은 안 기다린다', `${A.firstWait} ms`);
ok(A.key === '' && A.up === 1 && A.hh > 0 && A.key2 === 'z_0_0' && A.dirty === false, '★③ 남기는 것 없음 — 첫 청크가 제 높이를 올리고 · 캔버스는 비어 있다', `높이 올림 ${A.up}`);
ok([[true, false], [false, true], [false, false]].every((l) => { const X = world(INIT, l); return X.api.warm() === false && X.api.mgl.ok === null && !X.calls.drawArrays; }), '★④ 텍스처가 덜 왔으면 손대지 않는다(나중에 그대로 켜진다)');
ok(A.draws === 1 && A.again === false, '④ 두 번째 부름은 아무 일 없음');
ok(/im\.onload = \(\) => \{[^\n]*_mt3GlWarm\(\)/.test(cut(rd('00-const.js'), '  const GTEX = {};', 'GTEX[k] = im;')) && /^_mt3GlWarm\(\);/m.test(rd('99-main.js')), '⑤ 그림이 오는 문과 맨 끝 조각이 데우기를 부른다');

const b1 = LB.swap(INIT, 'gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, 8, 8, 0);', ''), q1 = run(b1.src);
ok(b1.n === 1 && q1.firstWait === BUILD && q1.sync === 0, `★미끼 ㉠ 데우기가 판을 안 끝내면(바꾼 자리 ${b1.n}) ② 가 빨강`, `첫 산 ${q1.firstWait} ms`);
const b2 = LB.swap(INIT, 'gl.flush();', 'gl.finish();'), q2 = run(b2.src);
ok(b2.n === 1 && q2.warmWait === BUILD && q2.firstWait === 0, `★미끼 ㉡ 데우고 바로 기다리면(바꾼 자리 ${b2.n}) ① 이 빨강`, `데우기 ${q2.warmWait} ms`);
done();
