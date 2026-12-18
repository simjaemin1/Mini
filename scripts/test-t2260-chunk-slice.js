#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 1
// === scripts/test-t2260-chunk-slice.js — 새 청크 깸을 여러 틱에 편다 · 발밑은 그 틱 그대로 (T2260 · 값 무변 · `T2260_CHUNK_SLICE=0` = 종전 한 틱) · 실제 존 ==========
//
// ★왜: 걷는 손님이 청크 경계를 넘을 때마다 바깥 겹 다섯 청크를 한 틱에 깨워(굽기 · 넘침 · 건물 · 방송) 그 틱이 15 ~ 50 ms 늘었다(T2237 덧 · T2260 걷는 판).
//   PM 결정: 같은 내용을 여러 틱에 나눠 깬다 · 손님 발밑(선 청크와 둘레 한 겹)은 늦으면 안 된다.
// ★이 하네스가 지키는 계약(`server/zone.js` `updateActiveChunks` · `_t2260Near` · `_t2260Drain`):
//   ㉠ 같은 길(들어옴 · 서쪽 곧게 · 대각 · 순간 옮김)을 걸은 뒤 깬 청크 집합 · 청크마다 자원 내용 지문이 종전(`=0`)과 같다
//   ㉡ 틱마다 손님이 선 청크와 둘레 한 겹(3×3)이 이미 활성이고 그 청크 자원이 손님 소켓에 와 있다(빈 땅 밟음 0)
//   ㉢ 깸이 든 틱의 가장 긴 ms 가 종전보다 짧다(느슨한 문턱 — 0.8 배 밑) · 줄은 끝에 비고 · 늦게 깬 청크의 기다림(틱 수)을 적는다
//   ㉣ 미끼 — 발밑 술어를 걷으면(바꾼 자리 1) ㉡ 이 빨강
// 실행: node scripts/test-t2260-chunk-slice.js
'use strict';
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const ZP = path.join(ROOT, 'server', 'zone.js');
const ARM = process.argv[2] === '--arm' ? process.argv[3] : null;
const NEAR_LINE = '      if (near.has(k)) { const [cx, cy] = k.split(\'_\').map(Number); activateChunk(cx, cy); _t2260Stat.now++; }';
const START = { x: 27376, y: 112176 };   // 임업1 둘레(T2260 걷는 판 자리) · 서쪽 40 km 막힘 0
const TAG = '@@T2260@@';

if (ARM) {
  require('./lib-port').noCentral();
  const LB = require('./lib-bait');
  let swapN = 0;
  if (ARM === 'bait') {
    const M = require('module');
    const orig = M.prototype._compile;
    M.prototype._compile = function (content, filename) {
      if (filename === ZP) { const B = LB.chain(content, [[NEAR_LINE, '      if (false) {}   // (T2260 발밑 뺌)']]); swapN = B.one ? 1 : B.n * 10; content = B.src; }
      return orig.call(this, content, filename);
    };
  }
  process.env.T2260_CHUNK_SLICE = ARM === 'off' ? '0' : '1';
  if (ARM !== 'off') process.env.T2260_BUDGET_MS = '1';   // 이 존은 마을 · 건물을 끈 가벼운 판이라 청크 하나가 1 ~ 3 ms — 제품 예산 8 ms 면 다섯이 한 틱에 다 든다 · 줄 길(틱마다 하나씩)을 보려고 예산을 1 ms 로
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(38520 + ({ on: 0, off: 1, bait: 2 }[ARM] | 0)));
  process.env.DB_PATH = require('./lib-tmp').file('t2260_' + ARM, '.db');
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  const _l = console.log, _w = console.warn, _e = console.error;
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZP);
  const H = Zone.__t2002Bind();
  console.log = _l; console.warn = _w; console.error = _e;
  const CM = H.chunkManager, CS = CM.chunkSize;
  const got = new Set();   // 손님 소켓에 온 자원 id
  const ws = { readyState: 1, bufferedAmount: 0, send: (raw) => { let m; try { m = JSON.parse(String(raw)); } catch (e) { return; } if (m.type === 'resources_spawn') for (const r of m.resources || []) got.add(r.id); } };
  const p = { playerId: 't2260', pid: 't2260', name: '걷는손', ws, x: START.x, y: START.y, floor: 0, hp: 100, isNpc: false, inventory: {}, toolItems: [], equipment: [] };
  H.players.set(p.playerId, p);
  const T = () => H.t2260();
  const keyAt = (x, y) => { const c = CM.chunkXY(x, y); return [c.cx, c.cy]; };
  const everAct = new Set();
  const out = { arm: ARM, swapN, on: T().on, budget: T().budget, ticks: 0, wakeTicks: 0, ms: [], walkMs: [], miss: [], missRes: 0, legs: {} };
  const resIn = (cx, cy) => { let n = 0, sent = 0; for (const r of T().resources.values()) { const c = keyAt(r.x, r.y); if (c[0] === cx && c[1] === cy) { n++; if (got.has(r.id)) sent++; } } return [n, sent]; };
  function tick(leg) {
    const a0 = new Set(T().active);
    const t0 = process.hrtime.bigint(); H.updateActive(); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const A = T().active; let fresh = 0; for (const k of A) { if (!a0.has(k)) fresh++; everAct.add(k); }
    out.ticks++; if (fresh) { out.wakeTicks++; out.ms.push(+ms.toFixed(2)); if (/걷기|뛰기|대각/.test(leg)) { out.walkMs.push(+ms.toFixed(2)); if (fresh > (out.walkMaxN || 0)) out.walkMaxN = fresh; } }
    // ㉡ 발밑 3×3
    const [pcx, pcy] = keyAt(p.x, p.y);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const cx = pcx + dx, cy = pcy + dy; if (cx < 0 || cy < 0 || cx >= CM.colsX || cy >= CM.colsY) continue;
      if (!A.has(CM.keyOf(cx, cy))) { if (out.miss.length < 20) out.miss.push([leg, out.ticks, cx, cy]); out.missN = (out.missN || 0) + 1; }
    }
    if (out.ticks % 25 === 0 || fresh) { const [n, sent] = resIn(pcx, pcy); if (n !== sent) out.missRes++; }
  }
  const walk = (leg, dx, dy, n) => { out.legs[leg] = n; for (let i = 0; i < n; i++) { p.x += dx; p.y += dy; tick(leg); } };
  tick('들어옴');                                  // 들어온 첫 틱(25 청크가 새로)
  walk('서쪽 걷기', -6.4, 0, 1500);                 // 64 px/s × 0.1 s — 9.6 km
  walk('서쪽 뛰기', -16, 0, 800);                    // 160 px/s — 12.8 km
  walk('대각', -11.3, -11.3, 600);                   // 대각 뛰기
  p.x = START.x - 3000; p.y = START.y + 2000; tick('순간 옮김');   // 둘레가 통째로 바뀜
  walk('옮긴 뒤 서쪽', -6.4, 0, 300);
  for (let i = 0; i < 60; i++) tick('선 채');        // 줄 비움
  // ㉠ 지문 — 깬 적 있는 청크 집합 · 지금 활성 청크마다 자원(id · 종 · 자리 · hp · 단계) 지문
  const per = new Map();
  for (const r of T().resources.values()) { const c = keyAt(r.x, r.y); const k = CM.keyOf(c[0], c[1]); if (!per.has(k)) per.set(k, []); per.get(k).push([r.id, r.type, Math.round(r.x * 100), Math.round(r.y * 100), r.hp, r.stage, r.seedKey].join(',')); }
  const fp = {}; for (const [k, L] of per) fp[k] = crypto.createHash('sha256').update(L.sort().join('|')).digest('hex').slice(0, 12);
  out.fp = fp; out.ever = [...everAct].sort(); out.active = [...T().active].sort(); out.stat = T().stat; out.want = T().want.length; out.nres = T().resources.size;
  out.ms.sort((a, b) => a - b);
  out.msMax = out.ms[out.ms.length - 1]; out.msMed = out.ms[out.ms.length >> 1];
  out.walkMs.sort((a, b) => b - a); out.msWalkMax = out.walkMs[0]; out.walkWakes = out.walkMs.length;
  out.top5 = +(out.walkMs.slice(0, 5).reduce((a, b) => a + b, 0) / Math.min(5, out.walkMs.length)).toFixed(2);
  delete out.ms; delete out.walkMs;
  process.stdout.write(TAG + JSON.stringify(out) + '\n');
  process.exit(0);
}

// ── 부모 ─────────────────────────────────────────────────────────────────────────────────────────
const { execFile } = require('child_process');
const fs = require('fs');
const LB = require('./lib-bait');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function run(arm) {
  const env = Object.assign({}, process.env); delete env.T2260_CHUNK_SLICE; delete env.T2260_BUDGET_MS;
  return new Promise((res, rej) => execFile(process.execPath, [__filename, '--arm', arm], { maxBuffer: 64 << 20, timeout: 600000, env }, (err, stdout) => {
    const o = String(stdout || ''); const i = o.lastIndexOf(TAG); if (i < 0) return rej(new Error(`팔 ${arm} 결과 없음 ${err && err.message}`));
    res(JSON.parse(o.slice(i + TAG.length).split('\n')[0]));
  }));
}
(async () => {
  const OFF = await run('off'), ON = await run('on'), BA = await run('bait');   // ms 를 견주므로 차례로(나란히면 서로 흔듦)
  const SRC = fs.readFileSync(ZP, 'utf8');
  console.log('\n=== T2260 새 청크 깸 조각 ===');
  const sameSet = JSON.stringify(ON.ever) === JSON.stringify(OFF.ever) && JSON.stringify(ON.active) === JSON.stringify(OFF.active);
  const keys = new Set([...Object.keys(ON.fp), ...Object.keys(OFF.fp)]); let diff = 0; for (const k of keys) if (ON.fp[k] !== OFF.fp[k]) diff++;
  ok(ON.on && !OFF.on && sameSet && ON.ever.length > 100, '★㉠ 같은 길 뒤 깬 청크 집합 · 지금 활성 집합이 종전과 같음', `깬 적 있는 청크 ${ON.ever.length} ↔ ${OFF.ever.length} · 활성 ${ON.active.length} ↔ ${OFF.active.length}`);
  ok(diff === 0 && keys.size > 10 && ON.nres === OFF.nres, '★㉠ 청크마다 자원 내용 지문(id · 종 · 자리 · hp · 단계) 같음', `청크 ${keys.size} · 다름 ${diff} · 자원 ${ON.nres} ↔ ${OFF.nres}`);
  ok(!ON.missN && ON.missRes === 0, '★㉡ 틱마다 발밑 3×3 이 이미 활성 · 선 청크 자원이 손님 소켓에 와 있음(빈 땅 밟음 0)', `틱 ${ON.ticks} · 빠진 칸 ${ON.missN || 0} · 안 온 자원 칸 ${ON.missRes}`);
  ok(!OFF.missN && OFF.missRes === 0, '㉡ 종전(`=0`)도 같은 검사를 넘음(검사 자체 확인)', `빠진 칸 ${OFF.missN || 0}`);
  ok(ON.top5 < OFF.top5 * 0.8, '★㉢ 걷는 동안 깸이 든 틱 가장 긴 다섯의 평균 ms — 종전의 0.8 배 밑(느슨한 문턱 · 들어옴 · 순간 옮김 틱은 뺌)', `켬 ${ON.top5} ms(가장 긴 ${ON.msWalkMax}) ↔ 끔 ${OFF.top5} ms(가장 긴 ${OFF.msWalkMax}) · 걷는 동안 깸 틱 ${ON.walkWakes} ↔ ${OFF.walkWakes} · 한 틱에 깬 청크 최대 ${ON.walkMaxN} ↔ ${OFF.walkMaxN}(켬은 줄이 다 안 빈 채 발밑이 된 청크를 그 틱에 몰아 깸)`);
  ok(ON.want === 0 && ON.stat.late > 0, '㉢ 줄은 끝에 빔 · 늦게 깬 청크가 있음', `늦게 ${ON.stat.late} · 그 틱 ${ON.stat.now} · 버림 ${ON.stat.drop} · 줄 최대 ${ON.stat.maxQ} · 한 틱 줄 깸 최대 ${(+ON.stat.maxMs).toFixed(1)} ms`);
  console.log('\n미끼');
  ok(BA.swapN === 1 && BA.on && BA.missN > 0, '★㉣ 미끼 — 발밑 술어를 걷으면(바꾼 자리 1) 발밑이 늦어 ㉡ 빨강', `바꾼 자리 ${LB.count(SRC, NEAR_LINE)} · 빠진 칸 ${BA.missN || 0} · 첫 자리 ${JSON.stringify(BA.miss[0] || null)}`);
  console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('  ✗ 판 실패 ' + (e && e.message)); process.exit(1); });
