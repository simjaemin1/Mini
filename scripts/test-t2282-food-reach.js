#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2282-food-reach.js — 배고픈데 먹을 것이 안 보일 때: 걸어서 닿는 먹을 것 → 마을 부탁 (T2282 · PM 결정 · 손잡이 없음 · 값 무변) ==========
// ★왜 [지시 T2282 · S8 T2261] 덤불 열매가 안 열리는 겨울 새 손님 셋이 한 시간 동안 0 kcal · 「지금 할 일」은 31 · 38 · 34분 동안
//   "둘레에 보이는 먹을 것이 없습니다. 조금 걸어 보십시오."만 말했다(낚시 · 마을 부탁을 권하지 않음). 서버 칸 물음(T2262 `reach_ask`)에 먹을 것 갈래를 더한다(낚시 사다리는 끊는 규칙으로 뺌 — 보고/T2282).
// 가. 서버(존 아이 · 새 세계 · 쉼터 백필 · 쉼터 문 앞 손님마다):
//   ① 먹을 것 — 서버 걸음 = 하네스 따로 짠 길(8방 · 대각 모서리 자르기 금지 · 땅 + 벽 · 155걸음)로 닿는 가장 가까운 먹을 것 자연물
//      (전리품 `lootOfResource` 에 허기가 오르는 것이 있는 종류 · hp > 0 · 철 밖 `wsOff` 아님 · 남의 마을 땅 밖) · 답 `res` = 그 종류(없으면 둘 다 없음)
//   ② ★철 밖 군락이 있는 세계(전제) — 철 밖을 셈에 넣으면 걸음이 달라지는 손님이 있다(그래도 ① 이 맞음)
//   ③ ★둘레 끝 손님(마을 반지름 + 140걸음 자리 · 마을마다 하나) — 먹을 것 자리도 물음을 받는 둘레(마을 반지름 + 155걸음) 안 것만(① 에 같이 셈) ·
//      둘레를 안 보면 걸음이 달라지는 손님이 있다(전제 · T2282 뒤 판 끈 세계 겨울 어촌1 이 둘레 끝 덤불로 나가 "밖" 답 → 게시판 말 43분)
// 나. 클라 칸(vm · `onbNextPlan`):
//   ④ 먹을 것 답 → "걸어서 닿는 덤불은 ○으로 n걸음입니다. 덤불 곁에서 [E] 키로 열매를 얻어 가방에서 드십시오." · 군락은 동사 이름표
//   ⑤ 먹을 것 답 없음 + 본 낚을 물이 있어도 낚시 사다리는 안 냄(뺌)
//   ⑥ 먹을 것 답 없음 + 부탁 삯이 먹을 것 → 부탁 · 둘 다 없음 → 종전 "조금 걸어 보십시오" · 먹을 것 답 전(첫 물음) → 종전 글
// 미끼: ㉠ 철 밖 군락도 셈 → ① 빨강 · ㉡ 답에 종류(`res`)를 안 실음 → ① 빨강 · ㉢ 클라 먹을 것 답 갈래를 뺌 → ④ 빨강 · ㉣ 둘레 밖 먹을 것도 셈 → ① 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const LFILE = path.join(ROOT, 'public', 'client', '70-lobby.js');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const BAITS = {
  b1: [['T.has(r.type) && !r.wsOff && !r.bsOff && _t2262Known(r.x, r.y) != null); }', 'T.has(r.type) && _t2262Known(r.x, r.y) != null); }']],
  b2: [["r.goal && q.kind === 'food' ? { res: r.goal[4] } : {}", '{}']],
  b3: [['T.has(r.type) && !r.wsOff && !r.bsOff && _t2262Known(r.x, r.y) != null); }', 'T.has(r.type) && !r.wsOff && !r.bsOff); }']],
};
const CBAITS = {
  c1: ['  if (RF && RF.ok && RF.res) {', '  if (false) {'],
};
const CAP = 155;   // = 서버 T2190_FAR_STEPS(아래 [전제]에서 글자로 맞춤)

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2282'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39980)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T2261_BERRY_SEASON: '0' });   // ★[T2333] 새 세계 날 0(3월) 덤불을 먹을 것으로 세어 길 찾기를 잰다 — 열매 철(켬 기본)은 끈다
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
  const H = Zone.__testBind(), SV = H.SimVillages;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  const mk = (id, x, y) => { const got = []; const p = { playerId: id, id, name: id, x, y, isNpc: false, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; p.got = got; return p; };
  try {
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
    const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
    for (const v of all) { const sh = SV.shelterOf(v.id); H._t2182Wake(sh.x, sh.y); }   // 쉼터 둘레 청크를 먼저 다 깨움(자원 · 철 칸이 선 뒤에 셈)
    const C = (t) => t * 32 + 16;
    const pass = (tx, ty, nx, ny) => !H.isTerrainBlockedLocal(C(nx), C(ny)) && !H.isBlockedByWall(C(nx), C(ny), C(tx), C(ty), 0);
    function walk(x, y, hit) {   // 8방 · 대각은 두 곧은 이웃도 지나야 · CAP 걸음(T2262 하네스와 같은 짜임)
      const sx = Math.floor(x / 32), sy = Math.floor(y / 32), D = new Map([[sx * 131072 + sy, 0]]), open = [[0, sx, sy]];
      const hp = (e) => { open.push(e); let i = open.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (open[j][0] <= open[i][0]) break; [open[i], open[j]] = [open[j], open[i]]; i = j; } };
      const hpop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === i) break; [open[i], open[m]] = [open[m], open[i]]; i = m; } } return top; };
      while (open.length) {
        const [d, tx, ty] = hpop(); if (d > D.get(tx * 131072 + ty)) continue; if (d > CAP) break;
        const h = hit(tx, ty); if (h) return { d, tx, ty, h };
        for (const [dx, dy, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]]) {
          const nx = tx + dx, ny = ty + dy;
          if (!pass(tx, ty, nx, ny) || (dx && dy && (!pass(tx, ty, tx + dx, ty) || !pass(tx, ty, tx, ty + dy)))) continue;
          const k = nx * 131072 + ny, nd = d + c; if (nd <= CAP + 0.5 && nd < (D.has(k) ? D.get(k) : Infinity)) { D.set(k, nd); hp([nd, nx, ny]); }
        }
      }
      return null;
    }
    //   먹을 것 종류 — 하네스 따로: 세계에 있는 자연물 종류마다 전리품(`lootOfResource`)에 허기가 오르는 품목(먹을 것 표 · 반올림 1 이상)이 있나 · 맨손(문 걸린 종류 = 도끼 · 곡괭이 빼기: 나무 · 바위)
    const types = new Set(); for (const r of H.resources.values()) if (r && r.type) types.add(r.type);
    const FT = new Set();
    for (const t of types) { if (t === 'tree' || t === 'rock') continue; let L = {}; try { L = H.lootOfResource({ type: t, x: 0, y: 0 }) || {}; } catch (e) { L = {}; } if (Object.keys(L).some((k) => H.FOOD_EFFECTS[k] && Math.round(+H.FOOD_EFFECTS[k].hunger || 0) >= 1)) FT.add(t); }
    out.foodTypes = [...FT].sort();
    let offN = 0; for (const r of H.resources.values()) if (r && r.wsOff) offN++;
    out.offN = offN;
    const VS = SV.clientVillages() || [];
    const known = (x, y) => VS.some((v) => v && Number.isFinite(v.cx) && Number.isFinite(v.cy) && Math.hypot(x - C(v.cx), y - C(v.cy)) <= (+v.r || 0) + CAP * 32);   // 물음을 받는 둘레(하네스 따로)
    const foodCells = (x, y, withOff, withOut) => {
      const M = new Map(), R = CAP * 32;
      for (const r of H.resources.values()) {
        if (!r || !FT.has(r.type) || !(r.hp > 0) || (!withOff && r.wsOff) || Math.abs(r.x - x) > R || Math.abs(r.y - y) > R) continue;
        if (!withOut && !known(r.x, r.y)) continue;
        const rx = Math.floor(r.x / 32), ry = Math.floor(r.y / 32);
        let own = null; try { own = SV.villageOfCell(rx, ry); } catch (e) { own = null; } if (own) continue;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (rx + a) * 131072 + (ry + b); if (!M.has(k)) M.set(k, r.type); }
      }
      return M;
    };
    async function ask(p, kind) {
      H._t2262Last.delete(p.playerId + '|' + kind);
      const n0 = p.got.length; H._t2262Ask(p, { kind });
      for (let i = 0; i < 5000 && H._t2262Q.length; i++) H._t2262Tick(2);
      const a = p.got.slice(n0).filter((m) => m.type === 'reach_hint'); return a.length ? a[a.length - 1] : null;
    }
    const g = mk('t2282-g', 0, 0); H.players.set('sess-' + g.playerId, g);
    out.rows = [];
    for (const v of all) {
      const sh = SV.shelterOf(v.id); g.x = sh.x; g.y = sh.y;
      H._t2182Wake(sh.x, sh.y);
      const FC = foodCells(sh.x, sh.y, false, false), FO = foodCells(sh.x, sh.y, true, false);
      const rf = walk(sh.x, sh.y, (tx, ty) => FC.get(tx * 131072 + ty) || null), ro = walk(sh.x, sh.y, (tx, ty) => FO.get(tx * 131072 + ty) || null);
      const A = await ask(g, 'food');
      out.rows.push({ name: v.name, food: A, ref: rf ? { s: Math.max(1, Math.round(rf.d)), t: rf.h } : null, refOff: ro ? Math.max(1, Math.round(ro.d)) : null });
    }
    out.edge = [];   // ③ 둘레 끝 손님 — 마을 가운데에서 반지름 + 140걸음 · 여덟 쪽 가운데 땅인 첫 자리
    for (const v of all) {
      const cx = C(v.cx), cy = C(v.cy), L = (+v.r || 0) + 140 * 32;
      let P = null;
      for (let k = 0; k < 8 && !P; k++) { const a = k * Math.PI / 4, x = cx + Math.cos(a) * L, y = cy + Math.sin(a) * L; if (!H.isTerrainBlockedLocal(x, y)) P = [x, y]; }
      if (!P) continue;
      g.x = P[0]; g.y = P[1]; H._t2182Wake(P[0], P[1]);
      const FC = foodCells(P[0], P[1], false, false), FW = foodCells(P[0], P[1], false, true);
      const rf = walk(P[0], P[1], (tx, ty) => FC.get(tx * 131072 + ty) || null), rw = walk(P[0], P[1], (tx, ty) => FW.get(tx * 131072 + ty) || null);
      const A = await ask(g, 'food');
      out.edge.push({ name: v.name + '@끝', food: A, ref: rf ? { s: Math.max(1, Math.round(rf.d)), t: rf.h } : null, refOut: rw ? Math.max(1, Math.round(rw.d)) : null });
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// ── 나. 클라 칸(vm) ──
const DW = require(path.join(ROOT, 'public/dir-word.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
function fakeDom() {
  const byId = new Map();
  const mk = (tag) => ({ tagName: tag, id: '', className: '', style: {}, dataset: {}, children: [], textContent: '', classList: { add() {}, remove() {}, contains: () => false },
    appendChild(c) { this.children.push(c); if (c.id) byId.set(c.id, c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const doc = { getElementById: (id) => byId.get(id) || null, createElement: (t) => mk(t), body: null }; doc.body = mk('body'); return doc;
}
function clientRun(src) {
  const CELL = 32, CX = 100, CY = 100;
  const FX = { berry: { hunger: 6, thirst: 4 }, mushroom: { hunger: 2, thirst: 1 }, fish_cooked: { hunger: 8, thirst: 0 }, food: { hunger: 40 } };
  const BARE = { berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'], mushroom: ['mushroom_patch'] };
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 } };
  vm.createContext(Cx);
  vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' });
  vm.runInContext(VVJ, Cx);
  vm.runInContext(rd('public/water-e.js'), Cx, { filename: 'public/water-e.js' });
  Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false;
  const me = { x: (CX + 0.5) * CELL, y: (CY + 0.5) * CELL };
  const ko = { berry: '열매', berry_bush: '덤불', mushroom: '버섯', mushroom_patch: '버섯밭', twig: '잔가지', fiber: '풀', crude_rod: '막대 낚싯대', fish_carp: '잉어', fish_cooked: '구운 생선' };
  const asked = [];
  const RH = (ans) => (k, it) => { asked.push(k); return ans[k] === undefined ? (k === 'ores' ? { ok: false, item: it, list: {} } : null) : ans[k]; };
  const base = (extra) => Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', ''] }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null,
    itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, toolCfg: { bare: BARE }, bodyNeed: { thirst: 0, hunger: 3 }, bag: {},
    nearRes: () => null, boardFood: () => null, recipes: { crude_rod: { cost: { twig: 2, fiber: 2 }, label: '막대 낚싯대' } }, resVerb: { mushroom_patch: '버섯 따기' } }, extra || {});
  const plan = (I) => { Cx.__I = I; return JSON.parse(JSON.stringify(vm.runInContext('onbNextPlan(__I)', Cx))); };
  const txt = (p) => (p.guide || []).map((x) => (x && x.k ? `[${x.k}]` : x)).join('');
  const r = {};
  const pa = plan(base({ reach: RH({ food: { ok: true, res: 'berry_bush', dir: '해 지는 남쪽', steps: 37, around: true } }) }));
  r.food = txt(pa); r.foodOk = pa.stage === 'eat' && !pa.target && r.food === '배가 고픕니다. 걸어서 닿는 덤불은 해 지는 남쪽으로 돌아 37걸음입니다. 덤불 곁에서 [E] 키로 열매를 얻어 가방에서 드십시오.';
  const pg = plan(base({ reach: RH({ food: { ok: true, res: 'mushroom_patch', dir: '북쪽', steps: 12, around: false } }) }));
  r.grove = txt(pg); r.groveOk = r.grove === '배가 고픕니다. 걸어서 닿는 버섯밭은 북쪽으로 12걸음입니다. 버섯밭 곁에서 [E] 키로 버섯 따기를 하십시오. 버섯을 얻습니다.';
  const fw = { x: me.x + 5 * CELL, y: me.y, d: 5 * CELL };
  //   ★[T2304 · 판정 130] ⑤ 를 뒤집음 — 먹을 것 답 없음이면 낚시 사다리가 선다(재료 자리는 서버 칸 물음 · 하네스 `test-t2304-fish-ladder`)
  const pf = plan(base({ reach: RH({ food: { ok: false } }), fishWater: () => fw, bag: { twig: 1 } }));
  r.noFish = txt(pf); r.noFishOk = r.noFish.indexOf('물가에서 물고기를 낚아 구워 먹을 수 있습니다. 막대 낚싯대를 만들려면') >= 0;
  //   ★[T2304 ③] 부탁 줄은 지금 가방의 것으로 채울 수 있는 부탁(`onbBoardFood` → { give · n · rew · rewN · vid })만 — 낚시 사다리가 없는 판(레시피 없음)에서 본다
  const pb = plan(base({ reach: RH({ food: { ok: false } }), recipes: {}, boardFood: () => ({ item: 'stone', give: 'stone', n: 2, rew: 'berry', rewN: 3, vid: 1 }) }));
  r.board = txt(pb); r.boardOk = r.board.indexOf('가방의 stone 2개로 마을 부탁을 채우면 열매 3개를 받습니다.') >= 0 && r.board.indexOf('[Shift N]') >= 0;
  const pn = plan(base({ reach: RH({ food: { ok: false } }), recipes: {} }));
  r.none = txt(pn); r.noneOk = r.none === '배가 고픕니다. 둘레에 보이는 먹을 것이 없습니다. 조금 걸어 보십시오.';
  asked.length = 0;
  const pw = plan(base({ reach: RH({}), fishWater: () => null }));
  r.wait = txt(pw); r.waitOk = r.wait === '배가 고픕니다. 둘레에 보이는 먹을 것이 없습니다. 조금 걸어 보십시오.' && asked.indexOf('food') >= 0;
  r.asked = asked.slice();
  return r;
}
const LSRC = fs.readFileSync(LFILE, 'utf8');
console.log('\n=== 배고픈데 먹을 것이 안 보일 때 — 걸어서 닿는 먹을 것 → 마을 부탁 (T2282) ===');
const SRC = fs.readFileSync(ZFILE, 'utf8');
ok(LB.count(SRC, `const T2190_FAR_STEPS = ${CAP};`) === 1, '[전제] 하네스 걸음 상한 = 서버 먼 물 상한 글자', String(CAP));
const CR = clientRun(LSRC);
ok(CR.foodOk, '④ 먹을 것 답 → 걸어서 닿는 덤불 쪽 · 돌아 · 걸음 + [E] 로 열매', CR.food);
ok(CR.groveOk, '④ 군락 답 → 동사 이름표(버섯 따기)', CR.grove);
ok(CR.noFishOk, '⑤ 먹을 것 답 없음 + 본 낚을 물 — 낚시 사다리(★T2304 에서 다시 엶)', CR.noFish);
ok(CR.boardOk, '⑥ 먹을 것 답 없음 + 지금 채울 수 있고 삯이 먹을 것인 부탁 → 부탁(가방 것 · 받는 수 · [Shift N])', CR.board);
ok(CR.noneOk, '⑥ 둘 다 없음 → 종전 "조금 걸어 보십시오"', CR.none);
ok(CR.waitOk, '⑥ 먹을 것 답 전(첫 물음) → 종전 글 · 먹을 것을 물음', `${CR.wait} · 물음 ${JSON.stringify(CR.asked)}`);

function run(arm) {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
  const line = String(r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).pop();
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc=${r.status} ${String(r.stderr || '').slice(-300)}` }; }
}
const ARMS = process.env.T2282_ARMS ? process.env.T2282_ARMS.split(',') : ['real', 'b1', 'b2', 'b3'];
const O = {}; for (const a of ARMS) O[a] = run(a);
if (process.env.T2282_DUMP) fs.writeFileSync(process.env.T2282_DUMP, JSON.stringify(O, null, 1));
const R = O.real || {};
ok(ARMS.every((a) => O[a] && !O[a].err), '[전제] 아이가 다 돌았다', ARMS.filter((a) => O[a] && O[a].err).map((a) => a + ': ' + O[a].err).join(' | '));
const rows = (o) => ((o && o.rows) || []).concat((o && o.edge) || []);
ok(rows(R).length >= 40 && (R.foodTypes || []).indexOf('berry_bush') >= 0, '[전제] 쉼터 선 마을 40곳 넘음 · 먹을 것 종류에 덤불', `${rows(R).length} · ${JSON.stringify(R.foodTypes)}`);
const foodSame = (o) => { const L = rows(o); return L.length >= 40 && L.every((r) => (r.ref == null ? !!(r.food && r.food.ok === false) : !!(r.food && r.food.ok && r.food.steps === r.ref.s && r.food.res === r.ref.t))); };
const foodBad = (o) => rows(o).filter((r) => !(r.ref == null ? (r.food && r.food.ok === false) : (r.food && r.food.ok && r.food.steps === r.ref.s && r.food.res === r.ref.t))).map((r) => [r.name, r.ref, r.food && r.food.steps, r.food && r.food.res]).slice(0, 4);
ok(foodSame(R), '① 먹을 것 — 서버 걸음 · 종류 = 하네스 길(철 밖 뺌 · 남의 땅 뺌 · 없으면 둘 다 없음)', `닿음 ${rows(R).filter((r) => r.ref != null).length}/${rows(R).length} · 어긋남 ${JSON.stringify(foodBad(R))}`);
const offDiff = (o) => rows(o).filter((r) => r.refOff != null && (r.ref == null || r.ref.s !== r.refOff));
ok(R.offN > 0 && offDiff(R).length >= 1, '② ★철 밖 군락이 있는 세계 — 철 밖을 셈에 넣으면 걸음이 달라지는 손님이 있다', `철 밖 개체 ${R.offN} · 달라지는 손님 ${offDiff(R).length}`);
const E = (R.edge || []), outDiff = E.filter((r) => r.refOut != null && (r.ref == null || r.ref.s !== r.refOut));
ok(E.length >= 40 && outDiff.length >= 1, '③ ★둘레 끝 손님 — 둘레 밖 먹을 것을 셈에 넣으면 걸음이 달라지는 손님이 있다(그래도 ① 이 맞음)', `끝 손님 ${E.length} · 달라지는 손님 ${outDiff.length} · 그 손님 답 ${JSON.stringify(outDiff.slice(0, 3).map((r) => [r.name, r.ref && r.ref.s, r.refOut, r.food && r.food.ok && r.food.steps]))}`);
console.log('\n미끼');
if (O.b1) ok(LB.count(SRC, BAITS.b1[0][0]) === 1 && !O.b1.err && !foodSame(O.b1), '미끼 ㉠ 철 밖 군락도 셈 → ① 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b1[0][0])} · ${JSON.stringify(foodBad(O.b1))}`);
if (O.b2) ok(LB.count(SRC, BAITS.b2[0][0]) === 1 && !O.b2.err && !foodSame(O.b2), '미끼 ㉡ 답에 종류(res)를 안 실음 → ① 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b2[0][0])} · ${JSON.stringify(foodBad(O.b2))}`);
if (O.b3) ok(LB.count(SRC, BAITS.b3[0][0]) === 1 && !O.b3.err && !foodSame(O.b3), '미끼 ㉣ 둘레 밖 먹을 것도 셈 → ① 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b3[0][0])} · ${JSON.stringify(foodBad(O.b3))}`);
for (const [k, [a, b]] of Object.entries(CBAITS)) {
  const n = LB.count(LSRC, a), cr = n === 1 ? clientRun(LSRC.split(a).join(b)) : {};
  if (k === 'c1') ok((n) === 1 && (!cr.foodOk && !cr.groveOk), '미끼 ㉢ 클라 먹을 것 답 갈래를 뺌 → ④ 빨강 — 바꾼 자리 1곳', `${n} · ${cr.food}`);
}
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
