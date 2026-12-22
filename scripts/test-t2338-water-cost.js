#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2338-water-cost.js — 물 그림의 셈 몫: 흐름 무늬 굽기 · 물가 단면이 같은 답을 되풀이해 안 낸다 (T2338) ====
// ★왜 [지시 T2338] ㉮ 흐름 무늬 굽기 `_buildFlowTex` 는 위상을 서른여섯 번 고르는 동안 안 바뀌는 길이 · 방향 몫을 칸 × 이웃마다 다시 냈고(도착한 프레임이 멎는다),
//   ㉯ 물가 단면 `_drawPrisms` 는 프레임마다 화면 칸 수천 개에 물을 세 번씩 다시 묻고 빛깔을 다시 지었다. 둘 다 한 번만 내게 고쳤다 — **그림은 비트까지 같아야 한다**.
// 재는 것(제품 `10-r1-terrain.js` 의 물 토막과 고치기 앞 글 `fixture-t2338-old-water.js` 를 같은 거짓 세계에 올림 · 값은 부름 수 — 벽시계 0):
//   ① 흐름 무늬 · 마스크 · 물 상자의 바이트가 옛 글과 같다(무작위 강 세계 4 × 걷는 창 여섯 · 합류 · 맞부딪침 · 호수 · 창을 되돌려 놓는 계측 훅 꼴)
//   ② 그 굽기가 길이 셈(`Math.hypot`)을 옛 글의 1/10 아래로 부른다
//   ③ 물가 단면이 낸 그리기 명령이 옛 글과 글자까지 같다 · 같은 화면 둘째 판은 물을 한 번도 안 묻는다(옛 글은 수천 번) · 지형이 갈려 칸 표를 비우면 새 답
// 화소째 맞대기(셰이더 · 화면 전체)는 `e2e-t2338-water-same`.
// 미끼: ㉠ 이웃 몫의 부호를 뒤집으면 → ① 빨강 · ㉡ 직전 창 흐름을 짝 안 맞추고 베끼면 → ① 빨강(창을 되돌려 놓은 판)
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs'), path = require('path'), vm = require('vm');
const LB = require('./lib-bait');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'public', 'client', '10-r1-terrain.js'), 'utf8');
const { t2338OldWater } = require('./fixture-t2338-old-water');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? `  ${x}` : '')); };
let seed = 2338; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const NEW = (() => { const a = SRC.indexOf('  const WF_N = 128;'), b = SRC.indexOf('  // ═══', SRC.indexOf('  function _drawPrisms(')); return SRC.slice(a, b).replace(/^\s*let _hardTerrain = .*$/m, ''); })();
const RET = 'return { _buildFlowTex, _drawPrisms, _wfPrev, _wfCache, WATER_FS, clearPrism: () => { if (typeof _prismCell !== "undefined") _prismCell.clear(); } };';

const ZW = 200000, wetKey = (x, y) => Math.floor(x / 32) * 65536 + Math.floor(y / 32);
function world(g) {   // 강 몇 줄기(마디 · 폭) — 서로 만나거나 맞부딪치고 · 강 영향권 밖 호수 하나
  const rivers = [], wet = new Set(), n = g === 2 ? 1 : 2 + g % 3;
  for (let r = 0; r < n; r++) {
    let x = 3000 + rnd() * 5000, y = 3000 + rnd() * 5000, a = rnd() * 6.28; const w = g === 2 ? 130 : 120 + rnd() * 700, path = [];
    for (let i = 0; i < 9; i++) { path.push({ pos: [x, y], width: w * (0.8 + rnd() * 0.4) }); a += (rnd() - 0.5) * 1.2; x += Math.cos(a) * 700; y += Math.sin(a) * 700; }
    rivers.push({ path });
    for (let i = 0; i + 1 < path.length; i++) { const p = path[i], q = path[i + 1]; for (let t = 0; t <= 1; t += 0.02) { const cx = p.pos[0] + (q.pos[0] - p.pos[0]) * t, cy = p.pos[1] + (q.pos[1] - p.pos[1]) * t, h = p.width / 2; for (let dx = -h; dx <= h; dx += 32) for (let dy = -h; dy <= h; dy += 32) if (dx * dx + dy * dy <= h * h) wet.add(wetKey(cx + dx, cy + dy)); } }
  }
  for (let a = 0; a < 22; a++) for (let b = 0; b < 16; b++) if ((a - 11) ** 2 / 121 + (b - 8) ** 2 / 64 <= 1) wet.add(wetKey(5200 + a * 32, 5600 + b * 32));
  return { rivers, wet };
}
function load(body, W) {
  const X = { n: { water: 0, hypot: 0 }, wet: W.wet }, M = Object.create(null, Object.getOwnPropertyDescriptors(Math));
  M.hypot = (a, b) => { X.n.hypot++; return Math.hypot(a, b); };
  const hash = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const C = { console, Math: M, performance: { now: () => 0 }, _t19: {}, uiCfg: {}, zonesMeta: { z: { worldOffsetX: 0, worldOffsetY: 0, zoneWidth: ZW, zoneHeight: ZW } }, _hardTerrain: { z: { rivers: W.rivers } },
    isWaterAtAbs: (x, y) => { X.n.water++; return X.wet.has(wetKey(x, y)); }, _cellHash: hash, _shoreMargin: (x, y, k) => 13 * hash(x >> 2, y >> 2, k), w2i: (x, y) => ({ x: x - y, y: (x + y) / 2 }), document: {} };
  C.window = C; vm.createContext(C); X.api = vm.runInContext(`(function(){${body}\n${RET}})()`, C, { filename: 'water.js' }); X.C = C; return X;
}
const OLDBODY = t2338OldWater.toString().replace(/^function t2338OldWater\(\) \{/, '').replace(/\}$/, '').replace(/\n\s*return \{ _drawWaterLayer[^\n]*\n/, '\n');
const same = (a, b) => a.lin.length === b.lin.length && Buffer.compare(Buffer.from(a.lin), Buffer.from(b.lin)) === 0 && Buffer.compare(Buffer.from(a.msk), Buffer.from(b.msk)) === 0 && JSON.stringify(a.bbox) === JSON.stringify(b.bbox) && a.pending === b.pending;
function flowRun(body) {   // 어긋난 창 수 · 잰 창 수 · 젖은 칸 · 길이 셈 수
  seed = 2338; let bad = 0, n = 0, wet = 0, flow = 0, still = 0, hOld = 0, hNew = 0;
  for (let g = 0; g < 4; g++) {
    const W = world(g), O = load(OLDBODY, W), N = load(body, W); let ox = 60 + (g * 13) % 60, oy = 70 + (g * 29) % 60;
    for (let k = 0; k < 6; k++) {
      const a = O.api._buildFlowTex(null, ox, oy), b = N.api._buildFlowTex(null, ox, oy); n++; if (!same(a, b)) bad++;
      for (let i = 0; i < a.msk.length; i += 4) if (a.msk[i + 3]) { wet++; if (Math.abs(a.lin[i] - 127) > 3 || Math.abs(a.lin[i + 1] - 127) > 3) flow++; else still++; }
      if (k === 3) for (const S of [O, N]) {   // 계측 훅 `__wfProbe` 꼴 — 딴 창을 구운 뒤 물 판정만 되돌려 놓는다
        const p = S.api._wfPrev, keep = [p.wet, p.ox, p.oy]; S.api._buildFlowTex(null, ox + 16, oy + 32); [p.wet, p.ox, p.oy] = keep; }
      ox += [16, 0, 16, -16, 48, 0][k]; oy += [0, 16, 16, 0, -32, 0][k];
    }
    hOld += O.n.hypot; hNew += N.n.hypot;
  }
  return { bad, n, wet, flow, still, hOld, hNew };
}
function pen() { const L = []; const g = { set fillStyle(v) { L.push('색 ' + v); } }; for (const k of ['beginPath', 'closePath', 'fill', 'moveTo', 'lineTo']) g[k] = (...a) => L.push(k + a.join(',')); return { g, L }; }

console.log('\n=== T2338 물 그림의 셈 몫 — 같은 답을 되풀이해 안 낸다 ===');
const r = flowRun(NEW);
ok(r.bad === 0 && r.wet > 5000 && r.flow > 2000 && r.still > 200, '★① 흐름 무늬 · 마스크 · 물 상자가 옛 글과 바이트까지 같다', `창 ${r.n} · 어긋남 ${r.bad} · 젖은 칸 ${r.wet}(흐름 있는 ${r.flow} · 고인 ${r.still})`);
ok(r.hNew * 10 < r.hOld, '★② 길이 셈을 옛 글의 1/10 아래로 부른다', `${r.hOld} → ${r.hNew}`);
{
  seed = 99; const W = world(1), O = load(OLDBODY, W), N = load(NEW, W), toS = (x, y) => ({ x: Math.round(x), y: Math.round(y) }), box = [110, 110, 230, 230];
  const run = (S, b) => { const p = pen(); S.n.water = 0; const n = S.api._drawPrisms(p.g, toS, ...b); return { n, L: p.L.join('\n'), water: S.n.water }; };
  const a = run(O, box), b = run(N, box), a2 = run(O, box), b2 = run(N, box);
  ok(a.n > 50 && a.L === b.L && a2.L === b2.L && a.n === b.n, '★③ 물가 단면이 낸 그리기 명령이 옛 글과 글자까지 같다', `단면 ${a.n}`);
  ok(b2.water === 0 && a2.water > 5000, '★③ 같은 화면 둘째 판은 물을 안 묻는다', `옛 ${a2.water} → ${b2.water}`);
  const W2 = new Set([...W.wet].filter((k, i) => i % 3)); O.wet = N.wet = W2; N.api.clearPrism();
  ok(run(O, box).L === run(N, box).L, '③ 지형이 갈려 칸 표를 비우면 새 답을 낸다');
  const files = ['00-const.js', '30-n-net.js', '99-main.js', '34-m-renderloop.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'public', 'client', f), 'utf8'));
  ok(files.every((s) => /_prismCell\.clear\(\)/.test(s)), '③ 물 칸 캐시를 비우는 네 자리(지형 다시 굽기 · welcome · 선로딩 · 계측 훅)가 단면 칸 표도 비운다');
}
{
  const B1 = LB.swap(NEW, 'rC.push(32 * (di * cux0 + dj * cuy0));', 'rC.push(-32 * (di * cux0 + dj * cuy0));'), q = flowRun(B1.src);
  ok(B1.n === 1 && q.bad > 0, '★미끼 ㉠ 이웃 몫의 부호를 뒤집으면(바꾼 자리 1) ① 이 빨강', `어긋남 ${q.bad}`);
  const B2 = LB.swap(NEW, 'P && _wfPrev.flow && _wfPrev.flow.wet === P ? _wfPrev.flow : null', 'P && _wfPrev.flow ? _wfPrev.flow : null'), q2 = flowRun(B2.src);
  ok(B2.n === 1 && q2.bad > 0, '★미끼 ㉡ 직전 창 흐름을 짝 안 맞추고 베끼면(바꾼 자리 1) ① 이 빨강', `어긋남 ${q2.bad}`);
}
console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
