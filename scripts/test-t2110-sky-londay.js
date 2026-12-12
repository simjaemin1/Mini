#!/usr/bin/env node
// @regress
// @bait 1
// @date-ok 주입 고정 시각(판마다 같은 순간에서 견줌)
// === scripts/test-t2110-sky-londay.js — 화면 하늘(클라 `gameTimeString`)이 서버 현지 시각(`zone-config.localTod`)과 같은가 [T2110] ===
//   까닭: 서버는 welcome `worldClock` 에 경도 하루 세 칸(`lonDay · worldWidth · sunrise` — T720)을 싣는데 클라 `30-n-net.js` 의 받는 자리가 셋을 안 옮겨
//   하늘만 옛 식(존 안 x × 0.045 + 06:00)으로 그렸다(첫 마을 14분 · 존 서쪽 끝 109분 · 세계 서쪽 끝 6시간 갈림 — 보고/T2110).
//   제품 글자를 그대로 떼어(받는 자리 블록 · `worldPhase` · `gameTimeString` · `_lonView` 두 줄) 한 상자에서 돌린다 — 사본 식 0.
//   ① 받는 자리가 세 칸을 옮긴다(켬 welcome) · 안 주면 칸이 없다(끔 welcome = 종전).
//   ② ★켬: 자리 일곱(세계 서쪽 끝 · 한반도 존 서쪽 끝 · 첫 마을 · 가운데 · 동쪽 끝 · 세계 동쪽 끝 · 날짜선 곁) × 순간 넷에서 화면 시각 = 서버 현지 시각(1분 안).
//   ③ 끔(서버가 칸을 안 줌): 종전 식 그대로(옛 식 값과 같음 — 바이트 같은 갈래).
//   ④ 덧(밤 불빛 시안 · 끔 기본): 꼬리표가 없으면 `T2110_FIRE_GLOW` = 0 · 불빛 줄(쌓기 · 지붕 렉트 · 밤 칠 갈래)은 다 그 이름 뒤 = 끔 화면 무변.
//   미끼(바꾼 자리 하나): `T2110_BAIT=nocopy` — 받는 자리에서 T2110 줄을 뺀 사본 → ② 빨강.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const C = require('../server/zone-config');
let pass = 0, fail = 0;
const ok = (c, name, detail) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${detail ? '  ' + detail : ''}`); };
const BAIT = process.env.T2110_BAIT === 'nocopy';

const NET = fs.readFileSync(path.join(ROOT, 'public/client/30-n-net.js'), 'utf8');
const VIS = fs.readFileSync(path.join(ROOT, 'public/client/20-r2-visibility.js'), 'utf8');
const LOOP = fs.readFileSync(path.join(ROOT, 'public/client/34-m-renderloop.js'), 'utf8');
// 받는 자리 블록 — `if (msg.worldClock) {` 부터 짝 괄호까지
function block(src, head) {
  const i = src.indexOf(head); if (i < 0) return null;
  let j = src.indexOf('{', i + head.length - 1), dep = 0;
  for (let k = j; k < src.length; k++) { const ch = src[k]; if (ch === '{') dep++; else if (ch === '}') { dep--; if (dep === 0) return src.slice(i, k + 1); } }
  return null;
}
let recv = block(NET, 'if (msg.worldClock) {');
ok(!!recv, '받는 자리 블록을 찾았다(`if (msg.worldClock) {`)');
if (BAIT && recv) recv = recv.split('\n').filter((l) => !/\[T2110\]|worldClock\.lonDay = msg/.test(l)).join('\n');
const fnWP = block(VIS, 'function worldPhase() {'), fnGT = block(VIS, 'function gameTimeString() {');
const lv0 = (LOOP.match(/\{ const _lz = clientFindZoneAt\(_camAbs\.x, _camAbs\.y\); _lonView = [^\n]*\}/) || [])[0];
const lv1 = (LOOP.match(/if \(worldClock && worldClock\.lonDay\) _lonView = [^\n]*;/) || [])[0];
ok(!!(fnWP && fnGT && lv0 && lv1), '클라 하늘 글자 넷을 찾았다(worldPhase · gameTimeString · _lonView 두 줄)');

const zoneAt = (x, y) => { for (const z of Object.values(C.ZONES)) if (x >= z.worldOffsetX && x < z.worldOffsetX + z.zoneWidth && y >= z.worldOffsetY && y < z.worldOffsetY + z.zoneHeight) return z; return null; };
function makeBox() {
  const code = `let worldClock = null, _lonView = 0, _camAbs = { x: 0, y: 0 }, __now = 0;
function worldNow() { return __now; }
function clientFindZoneAt(x, y) { return __zoneAt(x, y); }
${fnWP}
${fnGT}
function __recv(msg) { ${recv} }
function __at(x, y, t) { __now = t; _camAbs = { x, y }; ${lv0} ${lv1} return gameTimeString(); }
this.__recv = __recv; this.__at = __at; this.__wc = () => worldClock;`;
  const box = { __zoneAt: zoneAt, Date };
  vm.createContext(box); vm.runInContext(code, box);
  return box;
}
const W = C.WORLD.worldWidth;
const welcome = (on, t) => ({ worldClock: Object.assign({ epoch: C.WORLD.worldEpoch, dayLengthMs: C.WORLD.dayLengthMs, dayPhaseRatio: C.WORLD.dayPhaseRatio, serverNow: t },
  on ? { lonDay: 1, worldWidth: W, sunrise: C.SUNRISE_FRAC } : null) });   // 서버 zone.js welcome 꼴(8966 · 9627 · 11208)
const hOf = (s) => +s.split(':')[0] + +s.split(':')[1] / 60;
const dmin = (a, b) => { let d = Math.round((a - b) * 60); if (d > 720) d -= 1440; if (d < -720) d += 1440; return d; };

// ①
const t0 = Date.UTC(2026, 11, 12, 1, 30, 0);
const B1 = makeBox(); B1.__recv(welcome(true, t0));
const wc1 = B1.__wc();
ok(!!wc1 && wc1.lonDay === 1 && wc1.worldWidth === W && wc1.sunrise === C.SUNRISE_FRAC, '① 켬 welcome — 세 칸을 옮긴다', wc1 ? `lonDay ${wc1.lonDay} · worldWidth ${wc1.worldWidth} · sunrise ${wc1.sunrise}` : '');
const B0 = makeBox(); B0.__recv(welcome(false, t0));
const wc0 = B0.__wc();
ok(!!wc0 && !('lonDay' in wc0) && !('worldWidth' in wc0) && !('sunrise' in wc0), '① 끔 welcome — 칸이 없다(종전)');

// ② 자리 일곱 × 순간 넷
const H = C.ZONES.hanbando, CAN = C.ZONES.canadia, PAC = C.ZONES.pacific;
const spots = [['세계 서쪽 끝', CAN.worldOffsetX + 600, CAN.worldOffsetY + 600], ['존 서쪽 끝', H.worldOffsetX + 61 * 32 + 16, H.worldOffsetY + 1797 * 32], ['첫 마을', H.worldOffsetX + 2120 * 32 + 16, H.worldOffsetY + 2117 * 32],
  ['가운데', H.worldOffsetX + 1115 * 32 + 16, H.worldOffsetY + 2912 * 32], ['존 동쪽 끝', H.worldOffsetX + H.zoneWidth - 40, H.worldOffsetY + 3000], ['세계 동쪽 끝', PAC.worldOffsetX + PAC.zoneWidth - 40, PAC.worldOffsetY + 9000], ['날짜선 곁', W - 1, 60000]];
let worst = 0, n = 0, oldWorst = 0;
for (const k of [0, 1, 2, 3]) {
  const t = t0 + k * 377777;
  const Bo = makeBox(); Bo.__recv(welcome(true, t));
  const Bf = makeBox(); Bf.__recv(welcome(false, t));
  for (const [, x, y] of spots) {
    const loc = C.localTod(x, t) * 24, d = Math.abs(dmin(hOf(Bo.__at(x, y, t)), loc));
    worst = Math.max(worst, d); n++;
    oldWorst = Math.max(oldWorst, Math.abs(dmin(hOf(Bf.__at(x, y, t)), loc)));
  }
}
ok(worst <= 1, '② ★켬 — 화면 시각 = 서버 현지 시각(1분 안 · 자리 일곱 × 순간 넷)', `가장 큰 차 ${worst}분 / ${n}판`);
// ③ 끔 = 종전 식(존 안 x × 0.045 + 06:00)
{
  const t = t0 + 123456, x = H.worldOffsetX + 30000, y = H.worldOffsetY + 3000;
  const Bf = makeBox(); Bf.__recv(welcome(false, t));
  const d = C.WORLD.dayLengthMs, ph = (((t - C.WORLD.worldEpoch) % d) / d + (30000 / H.zoneWidth) * 0.045) % 1;
  const want = ((ph * 24) + 6) % 24, got = hOf(Bf.__at(x, y, t));
  ok(Math.abs(dmin(got, want)) <= 1, '③ 끔(칸 없음) — 종전 식 그대로', `화면 ${got.toFixed(2)}시 · 옛 식 ${want.toFixed(2)}시 · (끔 갈래가 서버 현지와 갈린 가장 큰 차 ${oldWorst}분 — 고치기 전 꼴)`);
}
// ④ 덧 — 불빛 시안 끔 = 무변(글자)
{
  const BLD = fs.readFileSync(path.join(ROOT, 'public/client/36-r2-building.js'), 'utf8');
  const m = BLD.match(/(?:const|let) T2110_FIRE_GLOW = (\(\(\) => \{[^\n]*\}\)\(\));/);
  let v0 = null, v1 = null, v2 = null;
  if (m) { const ev = (q) => vm.runInNewContext(m[1], { location: { search: q }, URLSearchParams }); v0 = ev(''); v1 = ev('?T2110_FIRE_GLOW=1'); v2 = ev('?T2110_FIRE_GLOW=2'); }
  const setter = BLD.split('\n').filter((l) => /__t2110Set =|T2115_DOOR = new URLSearchParams/.test(l));
  ok(setter.length >= 1 && setter.every((l) => /^\s*if \(T2110_FIRE_GLOW\)/.test(l)), '④ [T2115] 팔 바꾸기 손잡이 · 문 빛 읽기는 꼬리표가 있을 때만 선다', `줄 ${setter.length}`);
  ok(v0 === 0 && v1 === 1 && v2 === 2, '④ 꼬리표 없음 = 0(끔) · =1 작게 · =2 크게', `${v0} · ${v1} · ${v2}`);
  const lines = (BLD + '\n' + LOOP).split('\n').filter((l) => /_t2110G\.push|_t2110Roofs\.push|_t2110Night\(nightGrad/.test(l));
  const ungated = lines.filter((l) => !/T2110_FIRE_GLOW/.test(l));
  ok(lines.length >= 5 && ungated.length === 0, '④ 불빛 줄(쌓기 · 지붕 렉트 · 밤 칠 갈래)은 다 `T2110_FIRE_GLOW` 뒤 = 끔 화면 무변', `줄 ${lines.length} · 문 밖 ${ungated.length}`);
}
if (!BAIT) {
  const rb = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2110_BAIT: 'nocopy' }), encoding: 'utf8' });
  ok(rb.status !== 0 && /✗ ② /.test(rb.stdout), '미끼 · 바꾼 자리: 받는 자리에서 T2110 줄을 뺀 사본 = ② 빨강', `아이 RC ${rb.status}`);
}
console.log(`\n=== ${pass} 통과 / ${fail} 실패 ===${BAIT ? ' (미끼 nocopy — ② 빨강이어야)' : ''}`);
process.exit(fail ? 1 : 0);
