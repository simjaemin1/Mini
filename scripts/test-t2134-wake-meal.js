#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2134-wake-meal.js — 들에서 쓰러져 마을 쉼터 갈래로 깨는 그때 T88 ② 그 한 그릇 (T2134 · T2144 켬 기본 `T2134_WAKE_MEAL` · 굶은 손님만) ==========
// ★왜 [지시 T2134 · T2125 §3 봇 실측] T88 ②(마을 안 구제 = 죽 한 그릇)는 "마을 안에서 쓰러진 길"에만 서 있다. 들에서 쓰러져 마을 쉼터 갈래로
//   옮겨진 손님은 허기 0 · 갈증 0 그대로 깨어 4.8분 뒤 다시 눕는다. 켬 = 깨는 그 틱에 같은 함수(`_villageMeal`)로 한 끼(때만 앞당김 · 새 수 0).
// 판(운영 함수 그대로 — 존 아이가 마을 켜고 뜬다 · 쓰러짐 `damagePlayer` → 창 소진 `resolveDowned` → 깨어남 `tickDowned`):
//   ⓐ 끔(`'0'`) — 깬 틱 허기 0 · 갈증 0 그대로 · 그 마을 곳간 그대로 · 화면 글에 "죽" 없음(= 종전 글자)
//   ⓑ 켬(미설정 = 켬 · T2144) — 깬 틱 허기 = 한 끼(+50) · 갈증 = T88 ② 문턱 바로 위 · 곳간 한 끼만큼 줄음 · 화면 글 "죽 한 그릇"
//   ⓒ 켬 — 곳간에서 나간 양 = 마을 안 구제(T88 ②) 한 끼와 같음(때만 앞당김 — 두 그릇 아님)
//   ⓓ 켬 · 곳간 빈 마을 — 안 먹임(허기 0 그대로 · 곳간 0 그대로)
//   ⓔ 켬 · `T88_MEAL=0` — 안 먹임(같은 함수라 T88 되돌림이 이쪽도 끈다)
//   ⓕ 켬 · 추위로 쓰러져 배부른 손님(허기 · 갈증 100) — 안 먹임 · 곳간 0(T2144 ⓐ · 극단 술어 `Body.extremeness`)
// 미끼: ㉠ 깨는 자리에서 안 부름(종전 그대로) → ⓑ 빨강 · ㉡ 끔 기본 사본(`=== '1'`) → ⓑ 빨강 · ㉢ 굶음 조건을 뺀 사본(T2134 꼴) → ⓕ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  b1: [["(_t2134WakeMeal() && p._diedInWild && sp && sp.vid != null && _t2144Starved(p)) ? _villageMeal(p, sp.vid) : null", 'null']],
  b2: [["const _t2134WakeMeal = () => process.env.T2134_WAKE_MEAL !== '0';", "const _t2134WakeMeal = () => process.env.T2134_WAKE_MEAL === '1';"]],
  b3: [[' && _t2144Starved(p)) ?', ') ?']],
};

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2134'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39960)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0',
    DOWN_RESCUE_WINDOW_MS: '2000', DOWN_WAKE_GAMEMIN: '1', T88_WAKE_DIST: '0' });
  delete process.env.T2134_WAKE_MEAL; delete process.env.T88_MEAL;
  const pairs = BAITS[arm];
  if (pairs) {
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) for (const [a, b] of pairs) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: 'bait ' + a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE); console.log = _l;
  const H = Zone.__testBind(), Bd = H.Body, SV = H.SimVillages;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  let n = 0;
  const mk = (name, x, y) => { const msgs = []; const p = { pid: 'p_' + (++n) + name, playerId: 't2134_' + name, name, persistent: false, ws: { readyState: 1, send: (s) => { try { msgs.push(JSON.parse(s)); } catch (e) {} } },
    x, y, vx: 0, vy: 0, floor: 0, hp: 100, maxHp: 100, hunger: 100, thirst: 100, vp: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, craftLog: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {},
    isNpc: false, isDown: false, tribeId: null, tribeName: null, _homeZone: null, lastDamagedAt: 0, lastSeen: Date.now() };
    p.notes = () => msgs.filter((m) => m.type === 'notice').map((m) => m.text); Bd.ensure(p); H.players.set(p.pid, p); return p; };
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  const vils = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
  out.vils = vils.length;
  // 곳간에서 나간 양 = 정본 인출(`playerVillageWithdraw`)이 그 마을에서 낸 수(곳간 재고는 마을 틱이 함께 움직여 차로 못 잰다)
  const WD = {}; const _wd = SV.playerVillageWithdraw;
  SV.playerVillageWithdraw = function (vil, inv, item, qty) { const r = _wd.apply(this, arguments); if (r && r.ok) { const k = vil && (vil.dbId != null ? vil.dbId : vil.id); WD[k] = (WD[k] || 0) + (Number(r.qty) || 0); } return r; };
  const food = (vid) => -(WD[vid] || 0);
  // 들 자리: 마을 쉼터에서 바깥으로 걸어 완충 0 · 막히지 않은 첫 칸 — 그 자리의 깨는 갈래는 가장 가까운 마을 쉼터(`__shelter__`)
  const wildNear = (v) => { const sh = SV.shelterOf(v.id); for (let d = 400; d < 8000; d += 64) for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = sh.x + ux * d, y = sh.y + uy * d; if (H.isTerrainBlockedLocal(x, y)) continue; if ((SV.shelterAt(x, y) || 0) > 0) continue;
    const w = H.nearestVillageWake(x, y); if (w && w.vid === v.id) return { x, y }; } return null; };
  async function wildRun(tag, v, env, empty, cold) {
    for (const k of ['T2134_WAKE_MEAL', 'T88_MEAL']) { if (env[k] == null) delete process.env[k]; else process.env[k] = env[k]; }
    const at = wildNear(v); if (!at) return { err: 'no wild spot ' + v.id };
    let keep = null; const g = SV.villageByDbId(v.id);
    if (empty) { keep = Object.assign({}, g.econ.storage); for (const k of Object.keys(g.econ.storage)) g.econ.storage[k] = 0; }
    const p = mk(tag, at.x, at.y); if (!cold) { p.hunger = 0; p.thirst = 0; }
    H.damagePlayer(p, 200, cold ? 'extreme:cold' : 'extreme:hunger+thirst');
    const down = !!p.isDown;
    H.resolveDowned(p);
    const wild = p._diedInWild === true;
    const f0 = food(v.id);
    for (let i = 0; i < 40 && p.isDown; i++) { await sleep(150); H.tickDowned(Date.now()); }
    const f1 = food(v.id);
    const r = { down, wild, up: !p.isDown, hunger: Math.round(p.hunger), thirst: Math.round(p.thirst), hp: Math.round(p.hp), dFood: +(f0 - f1).toFixed(4), note: p.notes().filter((t) => /깨어났습니다/.test(t)).pop() || '' };
    if (keep) Object.assign(g.econ.storage, keep);
    H.players.delete(p.pid);
    return r;
  }
  try {
    const v1 = vils[1] || vils[0], v2 = vils[2] || vils[0], v3 = vils[3] || vils[0], v4 = vils[4] || vils[0];
    out.a = await wildRun('off', v1, { T2134_WAKE_MEAL: '0' });
    out.b = await wildRun('on', v2, {});
    // ⓒ 마을 안 구제(T88 ②) 한 끼 — 같은 마을 쉼터에서 쓰러짐
    { process.env.T2134_WAKE_MEAL = '0'; const sh = SV.shelterOf(v2.id); const q = mk('inv', sh.x, sh.y); q.hunger = 0; q.thirst = 0; const f0 = food(v2.id);
      H.damagePlayer(q, 200, 'extreme:hunger+thirst'); H.resolveDowned(q); out.c = { inVil: q._diedInWild === false, dFood: +(f0 - food(v2.id)).toFixed(4), hunger: Math.round(q.hunger), thirst: Math.round(q.thirst) }; H.players.delete(q.pid); }
    out.d = await wildRun('empty', v3, {}, true);
    out.e = await wildRun('t88off', v4, { T88_MEAL: '0' });
    out.f = await wildRun('coldfull', vils[5] || vils[0], {}, false, true);
    out.floorT = Math.floor(100 * (1 - Bd.extremeAt('thirst'))) + 1;
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 400); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function run(arm) {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 600000 });
  const line = String(r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).pop();
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc=${r.status} ${String(r.stderr || '').slice(-300)}` }; }
}
console.log('\n=== 업혀 와 깨는 자리에서 그 한 그릇 (T2134) ===');
const R = run('real'), M1 = run('b1'), M2 = run('b2'), M3 = run('b3');
ok(!R.err && !M1.err && !M2.err && !M3.err, '[전제] 아이 넷이 다 돌았다', [R.err, M1.err, M2.err, M3.err].filter(Boolean).join(' | '));
ok(R.vils >= 5 && R.a && R.a.down && R.a.wild && R.a.up && R.b && R.b.wild && R.b.up, '[전제] 쉼터 선 마을 다섯 넘음 · 들에서 쓰러져(사망 갈래) 마을 쉼터 갈래에서 깼다', `${R.vils} · ${JSON.stringify(R.a)}`);
const A_ = (o) => o && o.hunger === 0 && o.thirst === 0 && o.dFood === 0 && !/죽 한 그릇/.test(o.note);
const B_ = (o) => o && o.hunger === 50 && o.thirst === R.floorT && o.dFood > 0 && /죽 한 그릇/.test(o.note);
ok(A_(R.a), 'ⓐ 끔(`\'0\'`) — 깬 틱 허기 0 · 갈증 0 · 곳간 그대로 · 화면 글 종전', JSON.stringify(R.a));
ok(B_(R.b), 'ⓑ ★★켬(미설정 = 켬) — 깬 틱 허기 +50 · 갈증 문턱 바로 위 · 곳간 줄음 · "죽 한 그릇"', `${JSON.stringify(R.b)} · 갈증 문턱 위 ${R.floorT}`);
ok(R.c && R.c.inVil && R.b && Math.abs(R.c.dFood - R.b.dFood) < 1e-6 && R.c.hunger === R.b.hunger && R.c.thirst === R.b.thirst, 'ⓒ ★켬 한 끼 = 마을 안 구제(T88 ②) 한 끼와 같은 양 · 같은 몸(때만 앞당김)', `${JSON.stringify(R.c)} ↔ ${R.b && R.b.dFood}`);
ok(R.d && R.d.up && R.d.hunger === 0 && R.d.dFood === 0 && !/죽 한 그릇/.test(R.d.note), 'ⓓ 켬 · 곳간 빈 마을 — 안 먹임', JSON.stringify(R.d));
ok(R.e && R.e.up && R.e.hunger === 0 && R.e.dFood === 0, 'ⓔ 켬 · `T88_MEAL=0` — 안 먹임(같은 함수)', JSON.stringify(R.e));
const F_ = (o) => o && o.down && o.wild && o.up && o.hunger === 100 && o.dFood === 0 && !/죽 한 그릇/.test(o.note);
ok(F_(R.f), 'ⓕ ★켬 · 추위로 쓰러져 배부른 손님 — 안 먹임 · 곳간 0(T2144 ⓐ)', JSON.stringify(R.f));
console.log('\n미끼');
const SRC = fs.readFileSync(ZFILE, 'utf8');
const k1 = LB.count(SRC, BAITS.b1[0][0]), k2 = LB.count(SRC, BAITS.b2[0][0]), k3 = LB.count(SRC, BAITS.b3[0][0]);
ok(k1 === 1 && !M1.err && !B_(M1.b), '미끼 ㉠ — 바꾼 자리 1곳(깨는 자리에서 안 부름 = 종전) → ⓑ 빨강', `${k1} · ${JSON.stringify(M1.b)}`);
ok(k2 === 1 && !M2.err && !B_(M2.b), '미끼 ㉡ — 바꾼 자리 1곳(끔 기본 사본 `=== \'1\'`) → ⓑ 빨강', `${k2} · ${JSON.stringify(M2.b)}`);
ok(k3 === 1 && !M3.err && !F_(M3.f), '미끼 ㉢ — 바꾼 자리 1곳(굶음 조건 뺌 = T2134 꼴) → ⓕ 빨강', `${k3} · ${JSON.stringify(M3.f)}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
// [T2266 탐침] 긴 판 전부 만짐 — 조각 분 재기(되돌림)
