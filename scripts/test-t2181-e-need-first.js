#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 2
// === scripts/test-t2181-e-need-first.js — 칸이 하라는 E 는 그 일을 한다 (T2181) · 실제 존 ===========================
//
// ★왜: T2173 화면 손님(임업2)이 칸 "물가에서 [E]"를 1,439초 따랐는데 E 는 숲 바닥 잔가지만 주웠다(목마름 0 · 체력 42).
//   그 자리는 개울이 X 자로 지나는 칸 — 손님이 개울 칸 위에 서 있고 개울은 대각 칸에만 있다.
//   서버 E 물가 갈래는 네 이웃(±32)만 봐서 못 찾고, 클라 칸은 "개울 칸 위"를 물가로 쳤다(`onbWaterNear`).
// ★이 하네스가 지키는 계약(`server/zone.js` `_t2181NeedFirst` · `tryGather` 머리 · 손잡이 없음):
//   ① 목마름 단계 2 이상 + 줍기 거리(`GATHER_RANGE`) 안 마실 민물(큰 물 · 우물 · 개울 · 대각 · 발밑 포함) → E = 마시기
//   ② 배고픔 단계 2 이상 + 닿는 맨손 자연물 가운데 먹을 것이 나오는 것(덤불) → E = 그 덤불(①이 먼저)
//   ③ 그 밖(단계 0 · 1 · 닿는 것 없음) = 종전 차례 — 옛 코드(새 줄 뺀 사본)와 결과 바이트가 같다
//   ④ 칸 말 ⊂ 서버 손 — 클라 칸이 "물가에서 [E]"라 하는 자리(`onbWaterNear` adj)에서는 목마른 몸의 E 가 늘 마신다(칸 글 그대로 · 클라 0 바이트)
//   미끼 둘 — 새 줄을 빼면(①이 숲 바닥으로 샌다) · 개울을 안 보면(대각 개울을 못 찾는다) 이 하네스가 문다
// 실행: node scripts/test-t2181-e-need-first.js
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const ZP = path.join(ROOT, 'server', 'zone.js');
const ARM = process.argv[2] === '--arm' ? process.argv[3] : null;
const SPOT_STREAM = { x: 1199 * 32 + 16, y: 3090 * 32 + 16 };   // T2173 임업2 손님이 선 개울 칸(가운데) — 개울은 대각 넷 · 네 이웃은 마름
const SPOT_SHORE = { x: 38928, y: 98896 };                       // 그 동쪽 민물 호숫가(동쪽 이웃이 큰 물 · 바다 아님)
//   사본 — 'old' = 새 한 줄을 뺀 종전 코드 · 'bait2' = 개울 술어를 뺀 사본
const NEW_CALL = '  if (_t2181NeedFirst(player)) return;';
const STREAM_OR = ' || _streamDrinkAt(cx, cy);';

if (ARM) {
  require('./lib-port').noCentral();
  const SRC = fs.readFileSync(ZP, 'utf8');
  const LB = require('./lib-bait');
  let swapN = 0;
  if (ARM !== 'new') {
    const M = require('module');
    const orig = M.prototype._compile;
    M.prototype._compile = function (content, filename) {
      if (filename === ZP) {
        const B = ARM === 'old' ? LB.swap(content, NEW_CALL, '  // (T2181 뺌)') : LB.swap(content, STREAM_OR, ';');
        swapN = B.n; content = B.src;
      }
      return orig.call(this, content, filename);
    };
  }
  const LT = require('./lib-tmp');
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(38420 + ({ new: 0, old: 1, bait2: 2 }[ARM] | 0)));
  process.env.DB_PATH = LT.file('t2181_' + ARM, '.db');
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  process.env.T2261_BERRY_SEASON = '0';   // ★[T2333] 새 세계 날 0(3월) 덤불에 열매가 있어야 차례를 잰다 — 열매 철(켬 기본)은 끈다
  const _l = console.log, _w = console.warn, _e = console.error;
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZP);
  const H = Zone.__testBind();
  console.log = _l; console.warn = _w; console.error = _e;
  //   주사위 고정 — 옛 · 새 두 판이 같은 수를 굴리게
  let seed = 2181; Math.random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
  let pid = 0;
  function mkPlayer(at, o) {
    const notices = [];
    const ws = { readyState: 1, send: (s) => { try { const m = JSON.parse(s); if (m.type === 'notice') notices.push(m.text); } catch (e) {} } };
    return { playerId: `t2181_${++pid}`, pid: `p2181_${pid}`, name: `손${pid}`, ws, x: at.x, y: at.y, floor: 0, inventory: {}, toolItems: [], equipped: null, tribeId: null,
      hunger: o.hunger == null ? 100 : o.hunger, thirst: o.thirst == null ? 100 : o.thirst, oreCarry: {}, lots: {}, notices, persistent: false,
      body: { cold: 0, fatigue: 0, injury: 0, morale: 0, herbUntil: 0, stages: { thirst: o.st | 0, hunger: o.sh | 0 } } };
  }
  let rid = 0;
  const BUSH_HP = require(path.join(ROOT, 'server', 'chunk')).RESOURCE_HP_TABLE.berry_bush || 3;   // 정본 hp(시드 덤불과 같은 수)
  function bush(x, y) { const r = { id: `t2181b${++rid}`, x, y, type: 'berry_bush', hp: BUSH_HP, maxHp: BUSH_HP, r: 8, isSeed: false }; H.resources.set(r.id, r); return r; }
  function unbush(r) { H.resources.delete(r.id); }
  //   E 를 n 번(클라 E 반복 = 1초마다 같은 `gather` 하나) — 덤불은 hp 가 0 이 되는 타에서 베리가 난다
  function E(p, n) { for (let i = 0; i < (n || 1); i++) H.tryGather(p); return { thirst: Math.round(p.thirst * 10) / 10, hunger: Math.round(p.hunger * 10) / 10, inv: Object.keys(p.inventory).sort().map((k) => `${k}:${p.inventory[k]}`).join(','), notices: p.notices.slice() }; }
  const out = { swapN, near: { own: H._streamDrinkAt(SPOT_STREAM.x, SPOT_STREAM.y),
    four: [[32, 0], [-32, 0], [0, 32], [0, -32]].map(([dx, dy]) => H.isWaterTileLocal(SPOT_STREAM.x + dx, SPOT_STREAM.y + dy) || H._streamDrinkAt(SPOT_STREAM.x + dx, SPOT_STREAM.y + dy) ? 1 : 0).join(''),
    diag: [[32, 32], [-32, 32], [32, -32], [-32, -32]].map(([dx, dy]) => H._streamDrinkAt(SPOT_STREAM.x + dx, SPOT_STREAM.y + dy) ? 1 : 0).join(''),
    shoreE: H.isWaterTileLocal(SPOT_SHORE.x + 32, SPOT_SHORE.y) && !H.isSeaTileLocal(SPOT_SHORE.x + 32, SPOT_SHORE.y) } };
  //   ③ 같은 판(옛 = 새)부터 — 세계 상태(숲 바닥 고갈 등)가 두 판에서 같게 앞에 둔다
  out.a1 = E(mkPlayer(SPOT_STREAM, { thirst: 20, st: 1 }));                    // 목마름 1단계 — 종전
  out.a2 = E(mkPlayer(SPOT_STREAM, { thirst: 100 }));                          // 안 목마름 — 종전(숲 바닥)
  { const b = bush(SPOT_SHORE.x - 20, SPOT_SHORE.y); out.a3 = E(mkPlayer(SPOT_SHORE, { hunger: 40, sh: 1, thirst: 90 }), BUSH_HP); unbush(b); }   // 배고픔 1단계 — 종전(물가 갈래)
  { const b = bush(SPOT_SHORE.x - 60, SPOT_SHORE.y); out.a4 = E(mkPlayer(SPOT_SHORE, { hunger: 20, sh: 2, thirst: 90 }), BUSH_HP); unbush(b); }   // 덤불이 48 밖 — 종전
  //   ①② 새 차례
  out.b1 = E(mkPlayer(SPOT_STREAM, { thirst: 20, st: 2 }));                    // 목마름 2단계 + 대각 개울 → 마심
  { const b = bush(SPOT_SHORE.x - 20, SPOT_SHORE.y); out.b2 = E(mkPlayer(SPOT_SHORE, { hunger: 20, sh: 2, thirst: 90 }), BUSH_HP); unbush(b); }   // 배고픔 2단계 + 물가 덤불 → 베리
  { const b = bush(SPOT_SHORE.x - 20, SPOT_SHORE.y); out.b3 = E(mkPlayer(SPOT_SHORE, { hunger: 20, sh: 2, thirst: 20, st: 2 })); unbush(b); }   // 둘 다 2단계 → 마시기가 먼저
  { const b = bush(SPOT_STREAM.x + 20, SPOT_STREAM.y); out.b4 = E(mkPlayer(SPOT_STREAM, { hunger: 20, sh: 2, thirst: 100 }), BUSH_HP); unbush(b); }   // 개울 칸 덤불 + 배고픔 → 베리
  //   ④ 칸 말 ⊂ 서버 손 — 클라 칸이 "물가에서 [E]"라 하는 자리(`onbWaterNear` adj: 네 이웃 점이 민물 · 우물 · 개울이거나 발밑이 개울)마다 목마른 몸(2단계)의 E 가 정말 마신다
  //     (클라 술어를 같은 서버 래스터로 옮겨 잰다 — 개울 칸 둘레 · 호숫가 둘레를 8 px 걸음으로)
  { const fresh = (x, y) => H._wellCellAt(x, y) || H._streamDrinkAt(x, y) || (H.isWaterTileLocal(x, y) && !H.isSeaTileLocal(x, y));
    let adj = 0, drank = 0; const miss = [];
    for (const S of [SPOT_STREAM, SPOT_SHORE]) for (let dy = -48; dy <= 48; dy += 8) for (let dx = -48; dx <= 48; dx += 8) {
      const x = S.x + dx, y = S.y + dy;
      if (H.isWaterTileLocal(x, y) && !H._streamDrinkAt(x, y)) continue;   // 큰 물 위는 설 수 없다
      const a = [[32, 0], [-32, 0], [0, 32], [0, -32]].some(([ax, ay]) => fresh(x + ax, y + ay)) || H._streamDrinkAt(x, y);
      if (!a) continue; adj++;
      const r = E(mkPlayer({ x, y }, { thirst: 20, st: 2 }));
      if (r.thirst === 50) drank++; else if (miss.length < 4) miss.push(`${dx},${dy}`);
    }
    out.c = { adj, drank, miss }; }
  process.stdout.write('@@T2181@@' + JSON.stringify(out) + '\n');
  process.exit(0);
}

// ── 부모: 세 판(새 · 옛 · 미끼 2)을 자식으로 돌려 견준다 ─────────────────────────────────────────────
const { execFileSync } = require('child_process');
const LB = require('./lib-bait');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function run(arm) {
  const o = execFileSync(process.execPath, [__filename, '--arm', arm], { stdio: 'pipe', maxBuffer: 64 << 20, timeout: 300000 }).toString();
  const i = o.lastIndexOf('@@T2181@@'); return JSON.parse(o.slice(i + 9).split('\n')[0]);
}
const N = run('new'), O = run('old'), B2 = run('bait2');
const SRC = fs.readFileSync(ZP, 'utf8');
const has = (r, k) => new RegExp(`(^|,)${k}:`).test(r.inv);
const J = (r) => JSON.stringify(r);
console.log('\n=== T2181 칸이 하라는 E 는 그 일을 한다 ===');
console.log('\n⓪ 자리 — T2173 임업2 개울 칸');
ok(N.near.own && N.near.four === '0000' && /1/.test(N.near.diag), '⓪ 손님이 선 칸 = 개울 칸 · 네 이웃(±32)은 마름 · 개울은 대각에만(X 자가 지나는 칸) — 종전 E 물가 갈래가 못 보는 자리', `발밑 ${N.near.own} · 네 이웃 ${N.near.four} · 대각 ${N.near.diag}`);
ok(N.near.shoreE, '⓪ 호숫가 자리 — 동쪽 이웃이 민물 큰 물');
console.log('\n③ 안 급한 몸 · 닿는 것 없음 = 종전 차례(옛 코드와 바이트 같음)');
ok(O.swapN === 1, '③ [전제] 옛 사본 = 새 한 줄만 뺌', `뺀 자리 ${O.swapN}`);
for (const [k, m] of [['a1', '목마름 1단계 개울 칸'], ['a2', '안 목마름 개울 칸'], ['a3', '배고픔 1단계 · 물가 덤불'], ['a4', '배고픔 2단계 · 덤불이 48 밖']]) ok(J(N[k]) === J(O[k]), `③ ${m} — 새 ↔ 옛 바이트 같음`, `${N[k].thirst} · ${N[k].inv || '빈'} · ${(N[k].notices[0] || '').slice(0, 30)}`);
ok(!has(N.a2, 'berry') && N.a2.thirst === 100, '③ [자명 통과 금지] 안 목마른 개울 칸 E 는 정말 종전 갈래(숲 바닥)로 갔다', N.a2.inv);
console.log('\n① 목마름 2단계 → 마시기');
ok(N.b1.thirst === 50 && !N.b1.inv, '① 목마름 2단계 + 발밑 · 대각 개울 → E = 마심(20 → 50 · 줍기 0)', `${N.b1.thirst} · ${N.b1.inv || '빈'} · ${(N.b1.notices[0] || '').slice(0, 24)}`);
ok(O.b1.thirst === 20 && !!O.b1.inv, '① [종전 재현] 옛 코드는 같은 몸이 숲 바닥을 줍고 목은 그대로 — T2173 의 1,439초', `${O.b1.thirst} · ${O.b1.inv}`);
ok(N.b3.thirst === 50 && !has(N.b3, 'berry'), '① 목마름 · 배고픔 둘 다 2단계 → 마시기가 먼저', `${N.b3.thirst} · ${N.b3.inv || '빈'}`);
console.log('\n② 배고픔 2단계 → 닿는 덤불');
ok(has(N.b2, 'berry') && N.b2.thirst === 90, '② 배고픔 2단계 + 물가 덤불 → E = 베리(물은 안 마심)', `${N.b2.inv} · 목 ${N.b2.thirst}`);
ok(!has(O.b2, 'berry') && O.b2.thirst > 90, '② [종전 재현] 옛 코드는 물가 갈래가 먼저 — 마시고 베리 0', `${O.b2.inv || '빈'} · 목 ${O.b2.thirst}`);
ok(has(N.b4, 'berry'), '② 개울 칸 덤불 + 배고픔 2단계 → 베리', N.b4.inv);
console.log('\n④ 칸 말 ⊂ 서버 손');
ok(N.c.adj >= 50 && N.c.drank === N.c.adj, '④ 클라 칸이 "물가에서 [E]"라 하는 자리마다 목마른 몸의 E 가 정말 마신다(개울 칸 · 호숫가 둘레 8 px 걸음)', `칸 말 자리 ${N.c.adj} · 마심 ${N.c.drank}${N.c.miss.length ? ' · 못 마심 ' + N.c.miss.join(' ') : ''}`);
ok(O.c.drank < O.c.adj, '④ [종전 재현] 옛 코드는 그 자리 가운데 일부에서 못 마셨다(개울 칸 위 · 대각)', `칸 말 자리 ${O.c.adj} · 마심 ${O.c.drank}`);
console.log('\n미끼');
ok(O.swapN === 1 && O.b1.thirst === 20, '★미끼 ① — 새 한 줄을 빼면 목마른 몸이 개울 칸에서 못 마신다(이 하네스가 문다)', `바꾼 자리 ${LB.count(SRC, NEW_CALL)} · 목 ${O.b1.thirst}`);
ok(B2.swapN === 1 && B2.b1.thirst === 20 && B2.b3.thirst === 50, '★미끼 ② — 새 술어에서 개울을 빼면 대각 개울을 못 찾는다(호숫가는 그대로 마심 · 이 하네스가 문다)', `바꾼 자리 ${LB.count(SRC, STREAM_OR)} · 개울 칸 목 ${B2.b1.thirst} · 호숫가 ${B2.b3.thirst}`);
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
