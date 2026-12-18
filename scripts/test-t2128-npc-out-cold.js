#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
if (require.main === module) require('./lib-port').noCentral();
// === scripts/test-t2128-npc-out-cold.js — 마을 몸도 밖에서 추위를 탄다(T2128 · `T2128_NPC_OUT_COLD` · T2136 부터 켬 기본) ===
//   까닭(T2078 덧 · 재민 "플레이어와 NPC 같은 규칙"): 마을 몸은 집 안 갈래에서만 몸 추위를 밟고 밖에서는 0 이었다 — 플레이어는 밖에서도 밟는다.
//   켬 = 밖인 마을 몸이 플레이어 `_gaugeStep` 의 몸 칸 그대로(`_t2128Env`)로 `Body.coldStep` · `hpDebtStep` · `takeHpDamage` → `damagePlayer`.
//   판(운영 함수 그대로 — 존 한 프로세스 · 임시 DB · 마을 끔 · 얼린 시계 겨울 밤 · 집 안 술어 = 늘 밖):
//   ⓐ 끔('0' · T2136 뒤 · 그 전엔 미설정) = 종전 — 밖 마을 몸은 몸 칸이 안 서고 체력 그대로 · 걸음 셈 0
//   ⓑ 켬 = 같은 자리 · 같은 옷(맨몸)의 플레이어(`Body.tick` + 같은 칸)와 300 걸음(1분씩 · 5시간) 추위 · 체력 차 0 · 체력이 실제로 깎임
//   ⓒ 켬 = 밖 걸음 셈이 섬 · 집 안 갈래는 무변(집 안 몸은 밖 걸음 0)
//   ⓓ 글자 — `_t2128Env` 의 칸 목록이 플레이어 `_gaugeStep` 의 `Body.tick` 칸(추위 축 · 움직임 칸 뺌)과 같다 · env 읽는 자리 하나 · `!== '0'`(T2136 미설정 = 켬)
// 미끼(제품 한 곳씩): call = 밖 갈래에서 부름을 뺌 → ⓑ 빨강 · debt = 밖 걸음에서 `hpDebtStep` 을 뺌 → ⓑ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  call: ["if (T2128_NPC_OUT_COLD) _t2128OutStep(p, last, now); return; }", "return; }"],
  debt: ["Body.coldStep(p, dt, env); Body.hpDebtStep(p, dt);", "Body.coldStep(p, dt, env);"],
};
if (process.argv.includes('--worker')) {
  const bait = process.env.T2128_BAIT;
  if (bait) {
    const [from, to] = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== ZFILE) return original(m, file);
      const src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T2128_BAIT_SITES=1\n');
      m._compile(src.replace(from, to), file);
    };
  }
  const TMP = require('./lib-tmp').dir('t2128') + '/w.db';
  // ★[T2303 뒤] 평년값 켬 기본이면 이 자리 · 시각이 따뜻해 맨몸 플레이어도 안 깎임(ⓐ 의 "플레이어 < 100" 이 무너짐) — 이 하네스는 '마을 몸 = 플레이어' 규칙을 보므로 날씨는 종전(평년값 끔)에 못 박는다(env 로 주면 그 값)
  if (process.env.T2147_HANBANDO_NORMALS === undefined) process.env.T2147_HANBANDO_NORMALS = '0';
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(38770)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const done = (o) => { process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0); };
  process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 600) }));
  const Zone = require(ZFILE);
  const H = Zone.__t1861Bind(), T = Zone.__testBind(), Body = require(path.join(ROOT, 'server', 'body')), Ev = require(path.join(ROOT, 'server', 'events'));
  const out = { on: !!T.T2128_NPC_OUT_COLD, fuelCold: !!H.T1518_FUEL_COLD };
  let wd = 0; for (let d = 0; d < 400; d++) if (Ev.seasonOf(d) === 'winter') { wd = d; break; }
  H.setClock({ day: wd, night: true });
  H.setIndoor((p) => !!p._in);
  const X = 64000, Y = 64000;
  const npc = { pid: 'n2128', id: 'n2128', isNpc: true, simVillageId: 901, hp: 100, maxHp: 100, x: X, y: Y, floor: 0, _in: false, inventory: {}, equipment: [], equipSlots: {} };
  const inn = { pid: 'i2128', id: 'i2128', isNpc: true, simVillageId: 901, hp: 100, maxHp: 100, x: X, y: Y, floor: 0, _in: true, inventory: {}, equipment: [], equipSlots: {} };
  const pl = { pid: 'q2128', id: 'q2128', playerId: 'tc_q', hp: 100, maxHp: 100, x: X, y: Y, floor: 0, inventory: {}, equipment: [], equipSlots: {}, hunger: 100, thirst: 100, ws: { readyState: 1, send: () => {} } };
  const S = T._t2128Stat || { n: 0, hpLost: 0 }, s0 = S.n;
  const t0 = Date.now(); let maxD = 0, maxC = 0, minHp = 100, steps = 0, inOut0 = S.n;
  H._t1518NpcCold(npc, t0); H._t1518NpcCold(inn, t0);
  for (let k = 1; k <= 300; k++) {
    const now = t0 + k * 60000;
    H._t1518NpcCold(npc, now);
    inOut0 = S.n; H._t1518NpcCold(inn, now); if (S.n !== inOut0) out.innOut = (out.innOut || 0) + 1;
    pl.hunger = 100; pl.thirst = 100;
    if (T._t2128Env) { Body.tick(pl, 60, Object.assign(T._t2128Env(pl, now), { moving: false })); const n = Body.takeHpDamage(pl); if (n > 0) pl.hp -= n; }
    steps++;
    const bn = Body.ensure(npc), bp = Body.ensure(pl);
    maxC = Math.max(maxC, Math.abs((bn.cold || 0) - (bp.cold || 0))); maxD = Math.max(maxD, Math.abs(npc.hp - pl.hp)); minHp = Math.min(minHp, npc.hp);
    if (!(npc.hp > 0) || !(pl.hp > 0)) break;
  }
  Object.assign(out, { steps, outN: S.n - s0, npcHp: npc.hp, plHp: pl.hp, npcCold: +(Body.ensure(npc).cold || 0).toFixed(4), plCold: +(Body.ensure(pl).cold || 0).toFixed(4), maxD, maxC: +maxC.toFixed(6), minHp });
  const z = fs.readFileSync(ZFILE, 'utf8');
  const keys = (lit) => (lit.match(/(?:^|[{,\s])([a-zA-Z]+):/g) || []).map((m) => m.replace(/[{,\s:]/g, '')).filter((k, i, a) => a.indexOf(k) === i).sort();
  const g0 = z.indexOf('    Body.tick(p, dt, { day: _day'), g1 = z.indexOf('now });', g0);
  const e0 = z.indexOf('function _t2128Env('), e1 = z.indexOf('\n}', e0), e2 = z.indexOf('  return { day: _day', e0);
  const gk = keys(z.slice(g0 + 'Body.tick(p, dt, '.length + 4, g1 + 5)).filter((k) => !['moving', 'sprint', 'carryRatio'].includes(k));
  const ek = e2 > 0 && e2 < e1 ? keys(z.slice(e2 + 9, e1)) : [];
  out.keys = { g: gk.join(','), e: ek.join(','), same: gk.length > 8 && gk.join(',') === ek.join(',') };
  out.env1 = (z.match(/process\.env\.T2128_NPC_OUT_COLD/g) || []).length; out.eq1 = z.includes("const T2128_NPC_OUT_COLD = process.env.T2128_NPC_OUT_COLD !== '0';");   // ★[T2136] 미설정 = 켬
  done(out);
}
function run(env) {
  const r = spawnSync(process.execPath, [__filename, '--worker'], { env: Object.assign({}, process.env, env), encoding: 'utf8', timeout: 240000 });
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  return { o: line ? JSON.parse(line.slice(2)) : { err: 'no result · ' + (r.stderr || '').slice(-400) }, sites: /T2128_BAIT_SITES=1/.test(r.stderr || '') };
}
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
function checks(o, tag) {
  const r = [];
  r.push(['ⓑ', o.on && o.steps > 0 && o.maxD === 0 && o.maxC < 1e-9 && o.npcHp < 100, `${tag} 켬 — 밖 마을 몸 = 같은 자리 플레이어(걸음 ${o.steps} · 체력 ${o.npcHp} ↔ ${o.plHp} · 추위 ${o.npcCold} ↔ ${o.plCold} · 차 ${o.maxD} · ${o.maxC})`]);
  return r;
}
function main() {
  const isBait = process.argv.includes('--bait');
  const off = run({ T2128_NPC_OUT_COLD: '0' }).o, on = run({ T2128_NPC_OUT_COLD: '' }).o;   // ★[T2136] 끔 팔 = '0' · 켬 = 미설정
  if (off.err || on.err) { console.log('✗ 판 오류', off.err || on.err); process.exit(1); }
  console.log('[ⓐ 끔]'); ok(!off.on && off.fuelCold, `손잡이 끔 · T1518 켬 기본`); ok(off.outN === 0 && off.npcHp === 100 && off.npcCold === 0 && off.plHp < 100, `밖 마을 몸 추위 ${off.npcCold} · 체력 ${off.npcHp}(같은 자리 플레이어 ${off.plHp}) · 밖 걸음 ${off.outN}`);
  console.log('[ⓑ 켬 = 플레이어]'); for (const [, c, m] of checks(on, '')) ok(c, m);
  console.log('[ⓒ 셈 · 집 안 무변]'); ok(on.outN > 0 && !on.innOut, `밖 걸음 ${on.outN} · 집 안 몸 밖 걸음 ${on.innOut || 0}`);
  console.log('[ⓓ 글자]'); ok(on.keys.same, `몸 칸 목록 같음 — ${on.keys.e}`); ok(on.env1 === 1 && on.eq1, `env 읽는 자리 ${on.env1} · !== '0'(미설정 켬)`);
  if (isBait || process.argv.includes('--bait-only')) {
    console.log('[미끼]');
    const B = (b) => { const r = run({ T2128_NPC_OUT_COLD: '', T2128_BAIT: b }); return { sites: r.sites, red: !!(r.o.err || checks(r.o, b).some(([, c]) => !c)) }; };
    const b1 = B('call'); ok(b1.sites && b1.red, `미끼 call(밖 갈래 부름 뺌) 바꾼 자리 1 → ${b1.red ? '빨강' : '초록(✗)'}`);
    const b2 = B('debt'); ok(b2.sites && b2.red, `미끼 debt(밖 걸음 hpDebtStep 뺌) 바꾼 자리 1 → ${b2.red ? '빨강' : '초록(✗)'}`);
  }
  console.log(`${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
}
main();
