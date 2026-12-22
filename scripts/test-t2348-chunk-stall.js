#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2348-chunk-stall.js — 산 첫 덩이 높이장 · 물 흐름 무늬가 한 프레임에 몰리지 않는다 (T2348) ====
// ★왜 [지시 T2348] 걷다가 새 산 덩이가 창에 들면 높이장 하나(64×64칸)의 바위 물음과 잡음을 한 프레임에 다 내어 100 ~ 200 ms 멎었고, 처음 닿은 물가는 흐름 무늬 한 장을
//   한 프레임에 구워 41 ~ 150 ms 멎었다. 조각(8×8칸)으로 한 번만 내고 프레임마다 시간 몫만큼 잇게 고쳤다 — **그림은 비트까지 같아야 한다**.
// 재는 것(제품 `10-r1-terrain.js` · `11-r1-mountain.js` 의 토막을 거짓 세계에 올림 · 시계도 거짓 — 물음 하나 · 시계 읽기 하나가 정한 만큼 흐른다 = 벽시계 0):
//   ① 높이장이 옛 글(`fixture-t2348-old-field.js`)과 비트까지 같다(걷는 덩이 · 음수 좌표 · 둥글기 손잡이 · 파낸 칸 · 덜 채운 조각에서 이어 짠 것)
//   ② 이웃 덩이로 넘어갈 때 칸 해시(잡음의 낱셈)를 옛 글의 절반 아래로 부른다
//   ③ 굽는 문 `_mt3Bake` 가 한 프레임에 묻는 시간이 몫을 안 넘고 · 다 찰 때까지 null(안 그림) · 그 프레임은 딴 덩이도 안 굽는다 · 끝내 다 선다
//   ④ 나눠 구운 흐름 무늬가 한 번에 구운 것과 바이트까지 같고 · 한 프레임 몫을 안 넘는다 · 창이 바뀌면 굽던 것을 버린다 · 그리는 쪽이 그 문을 쓴다
// 화면째 화소 맞대기는 `계측/T2348_2026-12-23/sameprobe.js`(산 가장자리 넷 · 물가 넷).
// 미끼: ㉠ 잡음을 32비트로 담으면 → ① 빨강 · ㉡ 높이장 몫을 끝없음으로 하면 → ③ 빨강 · ㉢ 무늬 몫을 끝없음으로 하면 → ④ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs'), path = require('path'), vm = require('vm');
const LB = require('./lib-bait');
const { t2348OldField } = require('./fixture-t2348-old-field');
const rd = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', 'client', f), 'utf8');
const TER = rd('10-r1-terrain.js'), MTN = rd('11-r1-mountain.js');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? `  ${x}` : '')); };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); return i < 0 || j < 0 ? '' : s.slice(i, j); };
const done = () => { console.log(`\n결과: ${pass} 통과 / ${fail} 실패`); process.exit(fail ? 1 : 0); };
console.log('\n=== T2348 산 첫 덩이 · 물 흐름 무늬 — 한 프레임에 안 몰린다 ===');

const FIELD = cut(TER, '  const MT3_CH = 16;', '  // ═══') + '\n';
const FIELD2 = cut(TER, '  function _mt3Field(', '  // ═══');
const BODY = FIELD.includes('function _mt3Field(') ? FIELD : cut(TER, '  const MT3_CH = 16;', '  function _mt3Field(') + FIELD2;
const BAKE = cut(MTN, '  let _mt3BakeMs = 0', '  // 사각형 하나 — 화면 픽셀 기준 적응 분할');
const FLOW = cut(TER, '  const WF_N = 128;', "  const WATER_VS = ").replace(/^\s*let _hardTerrain = .*$/m, '');
ok(BODY && BAKE && FLOW, '제품 토막 셋을 찾음');
if (!/function _mt3FieldTiles\(/.test(BODY) || !/function _flowTexStep\(/.test(FLOW)) { ok(false, '★높이장 조각(`_mt3FieldTiles`)과 무늬 나눠 굽기(`_flowTexStep`)가 있다'); done(); }

const ASK = 0.05;                                    // 거짓 시계 — 바위 물음 하나 0.05 ms(상자에서 잰 25 ~ 150 µs 의 가운데)
const hash = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const rockAt = (cx, cy) => { const a = Math.sin(cx / 19) * 9 + Math.cos(cy / 23) * 11, d = Math.abs(((cx + cy * 0.4 + a) % 90 + 90) % 90 - 45); return d < 26 && hash(cx >> 1, cy >> 1, 5) > 0.03; };   // 굽이치는 산줄기 + 드문 구멍
function mt(body, bake) {
  const X = { t: 0, ask: 0, hash: 0 };
  const C = { console, Math, performance: { now: () => X.t }, _cellHash: (x, y, s) => { X.hash++; return hash(x, y, s); }, isRockAtAbs: (x, y) => { X.ask++; X.t += ASK; return rockAt(Math.floor(x / 32), Math.floor(y / 32)); },
    _mtRockAt: (z, x, y) => rockAt(Math.floor(x / 32), Math.floor(y / 32)), _mtDestroyed: new Set(), _t19: {}, uiCfg: {}, HIDPI: 1, location: { search: '' }, URLSearchParams, document: {}, GTEX: {} };
  C._mtRockAt0 = (z, x, y) => C.isRockAtAbs(x, y); C._mtIsCut = (z, x, y) => C._mtDestroyed.has(z + '_' + x + '_' + y); C.window = C; vm.createContext(C);
  X.api = vm.runInContext(`(function(){${body}\n${t2348OldField.toString()}\nconst OLD = t2348OldField(); let _mt3Budget = 0, MT3_DUAL = 1;\n${bake || ''}
    return { neu: (a, b) => _mt3Field('z', a, b), old: (a, b) => OLD._mt3Field('z', a, b), tiles: (a, b, ms) => _mt3FieldTiles('z', a, b, ms), clear: () => { _mt3Tiles.clear(); OLD.clear(); }, round: (v) => { MT3_ROUND = v; }, ms: typeof MT3_FIELD_MS === 'number' ? MT3_FIELD_MS : NaN,
      bake: ${bake ? "(a, b, bud) => { _mt3Budget = bud; const r = _mt3Bake('z', a, b); return { r, bud: _mt3Budget }; }" : 'null'} }; })()`, C, { filename: 'mt.js' });
  X.C = C; return X;
}
const eq = (p, q) => { if (!p !== !q) return false; if (!p) return true; if (p.N !== q.N || p.i0 !== q.i0 || p.j0 !== q.j0) return false; for (let j = -1; j <= p.N; j++) for (let i = -1; i <= p.N; i++) if (!Object.is(p.hAt(i, j), q.hAt(i, j)) || p.isRock(i, j) !== q.isRock(i, j) || p.isCut(i, j) !== q.isCut(i, j)) return false; return true; };
function fieldRun(body) {
  const X = mt(body), o = { bad: 0, n: 0, rocky: 0, hNew: 0, hOld: 0 };
  for (const [x0, y0, r] of [[40, 25, 0], [-3, -7, 0], [-1, 12, 0.6]]) {
    X.api.round(r); X.api.clear(); if (r) for (let i = 0; i < 40; i++) X.C._mtDestroyed.add('z_' + (x0 * 16 + i) + '_' + (y0 * 16 + 5));
    for (let k = 0; k < 5; k++) { const a = x0 + (k + 1 >> 1), b = y0 + (k >> 1); if (k === 2) X.api.tiles(a, b, 1.7);   // 덜 채운 조각에서 잇기
      let h = X.hash; const N = X.api.neu(a, b); if (k) o.hNew += X.hash - h; h = X.hash; const O = X.api.old(a, b); if (k) o.hOld += X.hash - h; o.n++; if (O) o.rocky++; if (!eq(N, O)) o.bad++; }
  }
  return o;
}
const A = fieldRun(BODY);
ok(A.bad === 0 && A.rocky >= 12, '★① 높이장이 옛 글과 비트까지 같다', `덩이 ${A.n} · 산 있는 것 ${A.rocky} · 어긋남 ${A.bad}`);
ok(A.hNew > 0 && A.hNew < A.hOld / 2, '★② 이웃 덩이의 칸 해시가 옛 글의 절반 아래', `${A.hOld} → ${A.hNew}`);

function bakeRun(body) {   // 산이 빽빽한 자리 — 재료가 차는 동안 프레임마다 문을 부른다(그림 굽기 몸통은 산 없는 덩이로 지나가게 높이장만 null)
  const X = mt(body, BAKE.replace('F: _mt3Field(zid, gx, gy)', 'F: (globalThis.__n = (globalThis.__n || 0) + 1, null)')), o = { frames: 0, max: 0, budBad: 0, early: 0, set: false };
  for (; o.frames < 400;) { const t = X.t, k = X.ask, q = X.api.bake(40, 25, 1); o.frames++; o.max = Math.max(o.max, X.t - t); if (q.r) { o.set = true; break; } if (q.bud > 0) o.budBad++; if (X.C.__n) o.early++; if (X.ask === k) break; }
  o.ask = X.ask; o.lim = X.api.ms + 16 * ASK; return o;
}
const B = bakeRun(BODY);
ok(B.set && B.ask === 4096 && B.max <= B.lim + 1e-6, '★③ 한 프레임이 묻는 시간이 몫을 안 넘고 끝내 다 선다', `프레임 ${B.frames} · 한 프레임 최대 ${B.max.toFixed(1)} ms(거짓 시계) · 몫 ${B.lim.toFixed(1)} · 물음 ${B.ask}(옛 글은 한 프레임에 ${(4096 * ASK).toFixed(0)} ms)`);
ok(B.frames > 5 && B.budBad === 0 && B.early === 0, '③ 덜 찬 동안은 null · 높이장을 안 짜고 · 그 프레임 예산을 다 쓴 것으로 친다', `예산 남긴 프레임 ${B.budBad}`);
{ const X = mt(BODY, BAKE.replace('F: _mt3Field(zid, gx, gy)', 'F: null')); X.api.tiles(40, 25, Infinity); const q = X.api.bake(40, 25, 1); ok(!!q.r, '③ 미리 찬 덩이는 첫 프레임에 선다(늦지 않는다)'); }

// ④ 흐름 무늬 — 강 하나 + 호수
const wetAt = (x, y) => { const cx = x / 32, cy = y / 32; return Math.abs(cy - 100 - Math.sin(cx / 14) * 12) < 9 || Math.hypot(cx - 150, cy - 135) < 11; };
function fl(body) {
  const X = { t: 0, tick: 0 }, C = { console, Math, performance: { now: () => (X.t += X.tick) }, _t19: {}, uiCfg: {}, zonesMeta: { z: { worldOffsetX: 0, worldOffsetY: 0, zoneWidth: 2e5, zoneHeight: 2e5 } },
    _hardTerrain: { z: { rivers: [{ path: Array.from({ length: 40 }, (_, i) => ({ pos: [i * 256, (100 + Math.sin(i * 8 / 14) * 12) * 32], width: 560 })) }] } }, isWaterAtAbs: (x, y) => { X.t += X.tick / 8; return wetAt(x, y); } };
  C.window = C; vm.createContext(C); X.api = vm.runInContext(`(function(){${body}\nreturn { once: (x, y) => _buildFlowTex(null, x, y), step: (k, x, y) => _flowTexStep(k, x, y), job: () => _wfJob, ms: WF_ASK_MS, forget: () => { _wfPrev.wet = null; _wfJob = null; } }; })()`, C, { filename: 'flow.js' }); return X;
}
const same = (a, b) => Buffer.compare(Buffer.from(a.lin), Buffer.from(b.lin)) === 0 && Buffer.compare(Buffer.from(a.msk), Buffer.from(b.msk)) === 0 && JSON.stringify(a.bbox) === JSON.stringify(b.bbox) && a.pending === b.pending;
function flowRun(body) {
  const O = fl(body), S = fl(body), o = { bad: 0, n: 0, frames: 0, max: 0, wet: 0 };
  for (const [x, y] of [[60, 40], [76, 40], [76, 56], [92, 56]]) {
    let a; do a = O.api.once(x, y); while (a.pending);   // 시계가 안 흐른다 = 한 번에 끝
    S.tick = 0.4; let b = null, g = 0; for (; g < 5000; g++) { const t = S.t, q = S.api.step(x + '_' + y, x, y); o.frames++; o.max = Math.max(o.max, S.t - t); if (q && !q.pending) { b = q; break; } } S.tick = 0;
    o.n++; if (!b || !same(a, b)) o.bad++; else for (let i = 3; i < b.msk.length; i += 4) if (b.msk[i]) o.wet++;
  }
  o.lim = S.api.ms + 64 * 0.05 + 4 * 0.4; return o;
}
const D = flowRun(FLOW);
ok(D.bad === 0 && D.wet > 4000, '★④ 나눠 구운 무늬가 한 번에 구운 것과 바이트까지 같다', `창 ${D.n} · 젖은 칸 ${D.wet} · 어긋남 ${D.bad}`);
ok(D.frames > D.n * 3 && D.max <= D.lim, '★④ 한 프레임이 시간 몫을 안 넘는다', `프레임 ${D.frames} · 최대 ${D.max.toFixed(1)} · 몫 ${D.lim.toFixed(1)}(거짓 시계)`);
{ const S = fl(FLOW); S.tick = 0.4; const a = S.api.step('a', 60, 40), j = S.api.job(); S.api.step('b', 200, 40); ok(a === null && j && S.api.job() && S.api.job().key === 'b' && S.api.job() !== j, '④ 창이 바뀌면 굽던 것을 버리고 새 창을 굽는다'); }
ok(/_flowTexStep\(key, ocx, ocy\)/.test(cut(TER, '  function _drawWaterLayer(', '  const _prismCell')) && /_wfJob = null/.test(rd('99-main.js')) && /_wfJob = null/.test(rd('34-m-renderloop.js')), '④ 그리는 쪽이 나눠 굽는 문을 쓰고 · 지형이 갈리는 자리와 계측 훅이 굽던 것을 버린다');

const b1 = LB.swap(BODY, 'T.v = new Float64Array(', 'T.v = new Float32Array('), q1 = fieldRun(b1.src);
ok(b1.n === 1 && q1.bad > 0, `★미끼 ㉠ 잡음을 32비트로 담으면(바꾼 자리 ${b1.n}) ① 이 빨강`, `어긋남 ${q1.bad}`);
const b2 = LB.swap(BODY, 'const MT3_FIELD_MS = 8;', 'const MT3_FIELD_MS = 1e9;'), q2 = bakeRun(b2.src);
ok(b2.n === 1 && q2.max > B.lim, `★미끼 ㉡ 높이장 몫을 없애면(바꾼 자리 ${b2.n}) ③ 이 빨강`, `한 프레임 ${q2.max.toFixed(0)} ms`);
const b3 = LB.swap(FLOW, '_wfDue = t0 + WF_ASK_MS;', '_wfDue = Infinity;'), q3 = flowRun(b3.src);
ok(b3.n === 1 && q3.max > D.lim, `★미끼 ㉢ 무늬 몫을 없애면(바꾼 자리 ${b3.n}) ④ 가 빨강`, `한 프레임 ${q3.max.toFixed(0)} ms`);
done();
