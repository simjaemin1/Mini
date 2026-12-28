#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 3
// === scripts/test-t2437-pick-wear.js — T2437(판정 138 「닳기만 천천히」): 곡괭이만 깎은 kg 만큼 닳고 나머지는 그대로 ==========
// ★왜: 곡괭이 한 자루가 100타(덩이 1.7개)에 부서져 광석 판의 5분의 1 이 다시 만들기였다(보고/T2396). 재민이 닳는 식만 돌 규칙에서 떼어 켜라고 골랐다.
//   ① 진짜 존 · 진짜 `mineOreCell` — 한 타 닳기 0.00389(덩이 3.5 kg ÷ 60타 × 100 ÷ 1,500 kg) · 한 자루로 덩이 400개 넘게 · 다 닳으면 깨짐 알림과 함께 손에서 사라짐
//   ② 곡괭이로 바위(`gatherResource`) — 떨어진 돌 kg 만큼(돌 하나 4 kg = 0.267) · 돌 수 · 바위 hp 는 끔과 같음
//   ③ 안 바뀌는 것 — 덩이 문턱 타수 · 맥석 폐석 · 레시피 · 최대 내구 · 도끼 · 조잡한 돌괭이 · 조잡한 돌도끼 한 타 1 · 마을 사람 파일에 손잡이 없음
//   ④ 끔(`T2437_PICK_WEAR=0`) = 종전 한 타 1 · 돌 규칙 켬(`T1146_STONE_RULE=1`)이면 새 손잡이가 켜지든 꺼지든 같은 답
//   ⑤ 소수 내구 — 몸 저장 글(`tools_json`) → 되살림에서 그대로 · 화면 글은 정수(안 깨진 도구가 0 으로 안 보임)
// 실행: node scripts/test-t2437-pick-wear.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const swap = (s, a, b) => { const n = s.split(a).length - 1; return { n, src: n === 1 ? s.replace(a, () => b) : s }; };
const BAITS = {   // 존 글자에서 한 곳만
  oldore: ["if (T1146_STONE_RULE || T2437_PICK_WEAR) _t1186Wear(", 'if (T1146_STONE_RULE) _t1186Wear('],
  anytool: ["T1126_ROCK_YIELD && eqInst.type === 'pickaxe' && best.type", 'T1126_ROCK_YIELD && best.type'],
};
const ENV = { on: {}, off: { T2437_PICK_WEAR: '0' }, stone: { T1146_STONE_RULE: '1' }, stoneoff: { T1146_STONE_RULE: '1', T2437_PICK_WEAR: '0' }, oldore: {}, anytool: {} };

if (process.env.T2437_CHILD) {   // 아이 — 진짜 존 하나
  const mode = process.env.T2437_CHILD, TMP = path.join(require('./lib-tmp').dir('t2437'), `w-${process.pid}.db`);
  delete process.env.T2437_PICK_WEAR; delete process.env.T1146_STONE_RULE;
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46150)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000' }, ENV[mode]);
  let baitN = 0;
  const M = require('module'), c0 = M.prototype._compile, zf = path.join(ROOT, 'server', 'zone.js');   // 존 글자 끝에 저장 · 되살림 함수를 내는 줄만 더한다(제품 0줄) · 미끼 판은 한 곳을 바꿈
  M.prototype._compile = function (src, f) { if (f === zf) { if (BAITS[mode]) { const r = swap(src, BAITS[mode][0], BAITS[mode][1]); baitN = r.n; src = r.src; } src += '\nmodule.exports.__t2437 = { _savePatch, parseBody, trySortOre };\n'; } return c0.call(this, src, f); };
  console.log = console.warn = console.error = () => {};
  const Z = require(path.join(ROOT, 'server', 'zone.js')), H = Z.__testBind(), X = Z.__t2437, CH = require(path.join(ROOT, 'server', 'chunk.js'));
  const biome = require(path.join(ROOT, 'server', 'zone-config.js')).ZONES.hanbando.biome, pool = [];
  for (let k = 0; k < 60; k++) for (const r of CH.generateChunkResources('hanbando', biome, k, k, CH.CHUNK_SIZE, new Set(), 0) || []) pool.push(r);
  const pick1 = (t, hp) => { const i = pool.findIndex((r) => r.type === t && r.hp >= hp), r = pool.splice(i, 1)[0]; if (!H.resources.has(r.id)) H.resources.set(r.id, r); return r; };
  const cell = pool.map((r) => ({ x: Math.floor(r.x / 32) * 32 + 16, y: Math.floor(r.y / 32) * 32 + 16 })).find((c) => !H.isWaterTileLocal(c.x, c.y) && !H.isTerrainBlockedLocal(c.x, c.y));
  let pid = 0;
  const mk = (x, y, tool) => { const got = [], p = { pid: `t2437${++pid}`, playerId: `anon_t2437_${pid}`, name: '캐는 손', ws: { readyState: 1, send: (s) => { try { got.push(JSON.parse(s)); } catch (e) {} } }, x, y, floor: 0, inventory: {}, equipment: [], equipSlots: {}, toolItems: [], equipped: null, hotkey1: null,
    tribeId: null, hunger: 100, thirst: 100, oreCarry: {}, oreLedger: {}, craftSkill: {}, vp: 0, isDown: false, persistent: false, got }; H.players.set(p.pid, p);
    Object.assign(p.inventory, H.RECIPES[tool].cost); H.doCraft(p, tool); H.doEquip(p, p.toolItems[0].id); p.inventory = {}; got.length = 0; return p; };
  const says = (p) => p.got.filter((m) => m.type === 'notice').map((m) => m.text);
  const o = { baitN, cost: H.RECIPES.pickaxe.cost, max: H.TOOL_MAX_DURABILITY };
  { // 광맥 — 덩이 하나가 나올 때까지(끔도 100타 안)
    const p = mk(cell.x, cell.y, 'pickaxe'), t = p.toolItems[0], d0 = t.d; let n = 0;
    while (n < 99 && !p.inventory.ore_chunk) { p._mineT = 0; H.mineOreCell(p); n++; }
    o.ore = { swings: n, per: (d0 - t.d) / n, d: t.d, sent: (p.got.filter((m) => m.type === 'tools').pop() || { toolItems: [{}] }).toolItems[0].d };
    const back = X.parseBody(JSON.parse(X._savePatch(p).tools_json)).toolItems[0]; o.back = back && back.d;
    p.oreLedger = { stone: 7 }; p.inventory = { ore_chunk: 7 }; p.got.length = 0; X.trySortOre(p); o.sort = { say: says(p).join(' '), stone: p.inventory.stone || 0 };
    t.d = 0.003; p.got.length = 0; p.inventory = {}; p._mineT = 0; H.mineOreCell(p); o.brk = { left: p.toolItems.length, held: p.equipped, say: says(p).some((s) => /깨졌습니다/.test(s)) };
  }
  o.res = {};
  for (const [tool, type] of [['pickaxe', 'rock'], ['crude_pick', 'rock'], ['axe', 'tree'], ['crude_axe', 'tree']]) {
    const r = pick1(type, type === 'rock' ? 8 : 1), p = mk(r.x + 20, r.y, tool), t = p.toolItems[0], d0 = t.d, h0 = r.hp;
    H.gatherResource(p, r); o.res[tool] = { wear: +(d0 - t.d).toFixed(6), hp: +(h0 - r.hp).toFixed(6), stone: p.inventory.stone || 0 };
  }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (mode) => new Promise((res) => {
  const c = spawn(process.execPath, [__filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2437_CHILD: mode }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { ore: {}, brk: {}, sort: {}, res: {}, cost: {}, max: {}, err: e.slice(-400) }); });
});
const near = (a, b, e) => Math.abs(a - b) < (e || 1e-5), J = JSON.stringify;
const S = require(path.join(ROOT, 'server/specialty.js')), KG = require(path.join(ROOT, 'server/weights.js')).kgOf('stone'), PER = 100 / require(path.join(ROOT, 'server/stone-rule.js')).LIFE_SRC.rock.kg;
const oreSlow = (R) => near(R.ore.per, S.CHUNK_KG / S.MINE_SWINGS_PER * PER) && 100 / R.ore.per / S.MINE_SWINGS_PER > 400;
const others1 = (R) => ['crude_pick', 'axe', 'crude_axe'].every((t) => R.res[t] && R.res[t].wear === 1);
// 화면 — 제품 글자 그대로(`toolDurTxt`)
const txt = (src, d) => { const m = /function toolDurTxt\(t\) \{[^\n]*\}/.exec(src); const X = {}; vm.createContext(X); return vm.runInContext(`${m ? m[0] : 'function toolDurTxt() { return null; }'}; toolDurTxt({ d: ${d}, max: 100 })`, X); };
const scr = (src) => txt(src, 100) === '100/100' && txt(src, 99.996111) === '100/100' && txt(src, 42.3) === '43/100' && txt(src, 0.003) === '1/100' && txt(src, 7) === '7/100';

(async () => {
  const [A, F, G, G0] = await Promise.all(['on', 'off', 'stone', 'stoneoff'].map(run)), [B1, B2] = await Promise.all(['oldore', 'anytool'].map(run));
  ok(oreSlow(A), '① 광맥 한 타 닳기 = 덩이 kg ÷ 60 × 100 ÷ 1,500 · 한 자루로 덩이 400개 넘게', A.err || `${A.ore.per} · ${(100 / A.ore.per / 60).toFixed(1)}개`);
  ok(A.brk.left === 0 && A.brk.held === null && A.brk.say, '① 다 닳으면 깨짐 알림과 함께 손에서 사라짐', J(A.brk));
  const p = A.res.pickaxe || {}, q = F.res.pickaxe || {};
  ok(p.hp > 0 && near(p.wear, p.hp * KG * PER) && p.wear < 1, '② 곡괭이로 바위 — 떨어진 돌 kg 만큼 닳음', J(p));
  ok(p.hp === q.hp && p.stone === q.stone && p.stone > 0, '② 바위에서 돌 캐는 빠르기는 끔과 같음', `${p.hp} · ${q.hp}`);
  ok(A.ore.swings === F.ore.swings && A.ore.swings === S.MINE_SWINGS_PER, '③ 덩이 문턱 타수 그대로', `${A.ore.swings} · ${F.ore.swings}`);
  ok(J(A.sort) === J(F.sort) && /맥석 7kg은 버렸습니다/.test(A.sort.say) && A.sort.stone === 0, '③ 맥석은 종전대로 폐석', A.sort.say);
  ok(J(A.cost) === J({ wood: 3, stone: 5 }) && J(A.cost) === J(F.cost) && J(A.max) === J(F.max) && A.max.pickaxe === 100, '③ 곡괭이 재료 · 최대 내구 그대로', J(A.cost));
  ok(others1(A), '③ 도끼 · 조잡한 돌괭이 · 조잡한 돌도끼는 한 타 1', J(A.res));
  ok(!/T2437/.test(rd('server/villages.js')), '③ 마을 사람 쪽(villages.js)에 새 손잡이 없음');
  ok(F.ore.per === 1 && q.wear === 1 && others1(F), '④ 끔 = 종전 한 타 1(광맥 · 바위 · 그 밖)', J([F.ore.per, F.res]));
  ok(G.ore.per && J([G.ore, G.res, G.cost, G.sort]) === J([G0.ore, G0.res, G0.cost, G0.sort]) && G.cost.stone < 1 && G.res.axe.wear !== 1, '④ 돌 규칙 켬이면 새 손잡이와 무관하게 돌 규칙 그대로', J([G.ore, G.cost]));
  ok(A.back === A.ore.d && A.ore.sent === A.ore.d && A.back % 1 !== 0, '⑤ 소수 내구가 저장 글 → 되살림 · 화면 전문에서 그대로', `${A.ore.d} · ${A.back}`);
  const C0 = rd('public/client/00-const.js'), raw = ['00-const.js', '44-h-hud.js', '51-s-side.js'].filter((f) => /\$\{(inst|t)\.d\}\/\$\{(inst|t)\.max\}/.test(rd('public/client/' + f)));
  ok(scr(C0) && !raw.length, '⑤ 화면 글은 정수(99.996 → 100 · 0.003 → 1) · 날 소수를 찍는 자리 0', raw.join());

  console.log('\n미끼');
  ok(B1.baitN === 1 && !oreSlow(B1) && B1.ore.per === 1, '미끼 ㉠ 광맥 줄이 새 손잡이를 안 읽음 → ① 빨강 — 바꾼 자리 1곳', String(B1.ore.per));
  ok(B2.baitN === 1 && oreSlow(B2) && !others1(B2) && B2.res.crude_pick.wear !== 1, '미끼 ㉡ 바위 줄이 곡괭이만 안 가림(돌괭이도 느려짐) → ③ 빨강 — 바꾼 자리 1곳', J(B2.res.crude_pick));
  const s3 = swap(C0, 'Math.ceil(+(Number(t.d) || 0).toFixed(6))', 'Math.floor(Number(t.d) || 0)');
  ok(s3.n === 1 && !scr(s3.src), '미끼 ㉢ 화면이 내림(안 깨진 도구가 0) → ⑤ 빨강 — 바꾼 자리 1곳', txt(s3.src, 0.003));
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
