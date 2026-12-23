#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2344-miss-press.js — 낚시: 놓친 바로 뒤의 채는 누름은 새 던지기가 아니다 (T2344 · `T2344_MISS_PRESS_MS`) ====
// ★왜 [지시 T2344 · T2336 §2] 던지기와 챔질이 같은 키(Shift+F)라, 화면이 늦은 사람의 챔질이 서버가 줄을 거둔 뒤에 닿으면 새 던지기로 읽혔다
//   (늦은 누름 92 가운데 71) — 놓칠 때마다 낚싯대(던짐 25번에 부러짐)가 한 번 더 닳았다. 이제 놓침 뒤 1.5초 안의 누름은 "놓쳤습니다"로만 답한다.
// 존 아이 · 가짜 소켓 사람 · 정본 함수(`tryFishCast` · `_fishPoll`)만 부른다 · 시계는 하네스가 쥔다(`Date.now` 고정 — 잠 0):
//   ① 틱이 거둔 놓침(`_fishPoll`): 0.3 · 1.0초 누름 = 던지기 0 · 낚싯대 · 던짐 수 · 놓침 수 그대로 · "놓쳤습니다" / 2초 누름 = 던지기 1 · 낚싯대 −1
//   ② 늦은 챔질이 스스로 놓침을 정한 길(틱보다 먼저 닿음): 같은 답
//   ③ 낚은 뒤 · 너무 일찍 챈 뒤 0.3초 누름 = 종전 그대로 새 던지기
//   ④ 끔(`=0`): 놓친 뒤 0.3초 누름 = 새 던지기(종전)
// 미끼: ㉠ 던지기 머리의 거름을 뺌 → ① 빨강 · ㉡ 틱이 거둘 때 놓친 때를 안 적음 → ① 빨강(② 는 초록)
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  b1: ['  if (_t2344LatePress(player, now)) return;', '  '],
  b2: ['p._fish = null; p._fishMissAt = now; _fishStats2.expired++;', 'p._fish = null; _fishStats2.expired++;'],
};

function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2344'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39344)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000' });
  delete process.env.T2344_MISS_PRESS_MS; delete process.env.T1065_TOOL_GATE;
  if (arm === 'off') process.env.T2344_MISS_PRESS_MS = '0';
  if (BAITS[arm]) {
    const [a, b] = BAITS[arm], Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: 'bait ' + a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const H = require(ZFILE).__testBind(); console.log = _l;
  const F = H.Fishing, _now = Date.now; let T = _now();
  const out = {};
  try {
    Date.now = () => T;
    const mk = (id, at) => {
      const notes = [], ws = { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'notice') notes.push(m.text); } };
      return { pid: id, playerId: id, name: id, ws, x: at ? at.x : 0, y: at ? at.y : 0, floor: 0, hp: 100, maxHp: 100, hunger: 100, thirst: 100, inventory: {}, toolItems: [], equipment: [], equipSlots: {},
        craftSkill: {}, oreLedger: {}, oreCarry: {}, lots: {}, isDown: false, persistent: false, notes };
    };
    let at = null;
    for (let y = 0; y < H.ZONE.zoneHeight && !at; y += 389) for (let x = 0; x < H.ZONE.zoneWidth && !at; x += 389) {   // 던져지는 물(그 철에 무는 종이 있는 자리)
      if (!H.isWaterTileLocal(x, y)) continue; const p = mk('scan', { x, y }); p.toolItems = [{ id: 'r', type: 'crude_rod', d: 25 }]; p.equipSlots = {};
      const g = H._castTargetFor(p); if (g && H._t593Pool(g.sp, null, g.x, g.y).length) at = { x, y };
    }
    out.at = !!at;
    const rod = (p) => { for (const [k, v] of Object.entries(H.RECIPES.crude_rod.cost)) p.inventory[k] = v; H.doCraft(p, 'crude_rod'); const i = p.toolItems.find((t) => t.type === 'crude_rod'); if (i) H.doEquip(p, i.id); return i; };
    const read = (p, r) => ({ casts: H._fishStats(p).casts, missed: H._fishStats(p).missed, dura: r.d, line: p._fish ? p._fish.state : null, castN: p._castN, note: p.notes[p.notes.length - 1] || '' });
    // how = 줄이 끝나는 길: 'tick' 틱이 거둠 · 'late' 늦은 챔질 · 'catch' 낚음 · 'early' 너무 일찍
    const play = (how) => {
      const p = mk('t2344-' + how, at), r = rod(p), o = {};
      H.tryFishCast(p); o.cast = read(p, r); if (!p._fish) return o;
      H.players.set(p.ws, p);
      const close = p._fish.biteAt + p._fish.windowMs + F.CFG.WIN_LAT_MS;
      if (how === 'tick') { T = p._fish.biteAt + 1; H._fishPoll(T); T = close + 1; H._fishPoll(T); }
      else if (how === 'late') { T = close + 1; H.tryFishCast(p); }
      else if (how === 'catch') { T = p._fish.biteAt + 10; H.tryFishCast(p); if (p._fish && p._fish.state === 'fight') { T = p._fish.landAt + 1; H._fishPoll(T); } }
      else { T = p._fish.biteAt - 100; H.tryFishCast(p); }
      H.players.delete(p.ws);
      o.end = read(p, r); const t0 = T;
      for (const ms of [300, 1000, 2000]) { if (p._fish) break; T = t0 + ms; p.notes.length = 0; H.tryFishCast(p); o['a' + ms] = read(p, r); }
      return o;
    };
    for (const h of ['tick', 'late', 'catch', 'early']) { out[h] = play(h); T += 60000; }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  Date.now = _now;
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}
if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function run(arm) {
  const r = spawnSync(process.execPath, [__filename, '--child', arm], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 300000 });
  const line = String(r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).pop();
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc=${r.status} ${String(r.stderr || '').slice(-300)}` }; }
}
const S = (x) => JSON.stringify(x);
// 놓친 뒤 누름 하나 — 아무것도 안 닳고 "놓쳤습니다"만
const held = (o, k) => !!(o && o.end && o[k]) && o[k].line === null && o[k].casts === o.end.casts && o[k].dura === o.end.dura && o[k].missed === o.end.missed && o[k].castN === o.end.castN && /놓쳤습니다/.test(o[k].note);
const threw = (o, k) => !!(o && o.end && o[k]) && o[k].line === 'wait' && o[k].casts === o.end.casts + 1 && o[k].dura === o.end.dura - 1;
const missedOnce = (o) => !!(o && o.end) && o.cast.line === 'wait' && o.cast.casts === 1 && o.end.line === null && o.end.missed === 1;

const A = run('on'), O = run('off');
ok(!A.err && A.at, '[전제] 존 아이가 섰고 던져지는 물을 찾았다', A.err || '');
for (const [k, name] of [['tick', '① 틱이 거둔 놓침'], ['late', '② 늦은 챔질이 정한 놓침']]) {
  const o = A[k];
  ok(missedOnce(o), `${name} — [전제] 던짐 1 · 놓침 1 · 줄 없음`, o && S(o.end));
  ok(held(o, 'a300'), `★★${name} — 0.3초 누름 = 던지기 0 · 낚싯대 그대로 · "놓쳤습니다"`, o && S(o.a300));
  ok(held(o, 'a1000'), `★★${name} — 1.0초 누름 = 던지기 0 · 낚싯대 그대로 · "놓쳤습니다"`, o && S(o.a1000));
  ok(threw(o, 'a2000'), `★★${name} — 2초 누름 = 던지기 1 · 낚싯대 −1`, o && S(o.a2000));
}
ok(A.catch && A.catch.end && A.catch.end.missed === 0 && A.catch.end.line === null && threw(A.catch, 'a300'), '★③ 낚은 뒤 0.3초 누름 = 종전 그대로 새 던지기', A.catch && S(A.catch.a300));
ok(A.early && /너무 일찍/.test(A.early.end && A.early.end.note) && threw(A.early, 'a300'), '★③ 너무 일찍 챈 뒤 0.3초 누름 = 종전 그대로 새 던지기', A.early && S(A.early.a300));
ok(!O.err && missedOnce(O.tick) && threw(O.tick, 'a300') && missedOnce(O.late) && threw(O.late, 'a300'), '★④ 끔(`T2344_MISS_PRESS_MS=0`) — 놓친 뒤 0.3초 누름 = 새 던지기(종전)', O.err || S(O.tick && O.tick.a300));
const B1 = run('b1'), B2 = run('b2');
ok(!B1.err && missedOnce(B1.tick) && !held(B1.tick, 'a300') && threw(B1.tick, 'a300'), '미끼 ㉠ 던지기 머리의 거름을 뺌 → ① 빨강 · 바꾼 자리 1(`server/zone` tryFishCast)', B1.err || S(B1.tick && B1.tick.a300));
ok(!B2.err && missedOnce(B2.tick) && threw(B2.tick, 'a300') && held(B2.late, 'a300'), '미끼 ㉡ 틱이 놓친 때를 안 적음 → ① 빨강(② 는 초록) · 바꾼 자리 1(`server/zone` _fishPollOne)', B2.err || S(B2.tick && B2.tick.a300));
console.log(`\n=== T2344 놓친 직후 누름: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
