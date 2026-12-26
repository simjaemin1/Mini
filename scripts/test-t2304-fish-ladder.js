#!/usr/bin/env node
// @regress
// @bait 7
// === scripts/test-t2304-fish-ladder.js — 겨울 새 손님 배고픔 칸 ②: 낚아 구워 먹는 사다리를 실제로 엶 (T2304 · 판정 130 · 손잡이 없음 · 값 무변) ==========
// ★왜 [지시 T2304 · 판정 130 "열매는 6 ~ 7월만 · 겨울 새 손님의 첫 끼는 낚시를 안내"] T2282 첫 판에서 낚시 사다리는 "둘레에 보이는 덤불이 없습니다"(철 밖 덤불은 잔가지를 안 줌)에서
//   33분 멈춰 뺐다 — 칸은 보이는 덤불만 잔가지 출처로 셌다. S8 T2283 봇은 잔가지를 숲 바닥에서 · 풀을 갈대 물가에서 얻어 5 ~ 22분에 먹었다. 그 걸음을 칸이 말하게:
//   서버 칸 물음(T2262 `reach_ask`)에 갈래 넷(twig · reed · fish · cook) — "그 칸에 서서 맨손 E 를 누르면 실제로 드는가"로 센다.
// 가. 서버(존 아이 · 새 세계 · `T2261_BERRY_SEASON=1` = 철 밖 덤불이 있는 세계 · 쉼터 문 앞 손님마다 · 답의 걸음 끝 칸 ex · ey 에 몸을 세워 제품 동사를 그대로 부름):
//   ① twig — 답이 있는 손님마다(걸음 끝 칸에 서서 다시 물어 같은 칸이 나올 때까지 따름 — 먼 청크는 다가가야 켜짐 · 클라도 칸마다 다시 물음) 그 칸에서 `tryGather`(E) 한 번 → 가방 잔가지 +1 (전부) · 답 있는 손님 30 넘음(새 세계 51 가운데 33 — 나머지는 155걸음 안 숲 바닥 · 철 맞는 덤불 없음)
//   ② reed — 그 칸에서 E(갈증 가득 — 마시기 갈래 비킴) → 가방 풀 +1 (전부) · 답 있는 손님 20 넘음
//   ③ fish — 그 칸에서 낚을 자리(`_castTargetFor`)가 섬 (전부)
//   ④ cook — 그 칸에서 요리 시설(`facilityFor(.., 'cook')` · 내 것)이 섬 (전부) · 답에 불 이름(bk)
//   ⑤ ★철 밖 덤불이 있는 세계(전제) · 잔가지 칸 술어에서 철 밖 덤불을 빼지 않으면 E 가 덤불에 걸리는 손님이 생긴다(미끼 ㉠)
// 나. 클라 칸(vm · `onbNextPlan` — 제품 글자 그대로):
//   ⑥ 먹을 것 답 없음 · 빈손 → 낚싯대 재료: 서버 답 잔가지 · 갈대 가운데 걸음 적은 것("걸어서 닿는 잔가지 자리는 …") · 걸음 끝 칸이면 "여기서 [E]" ·
//      모자란 재료의 자리가 상한 안에 없으면 사다리를 안 싣고 종전 글(끊는 규칙 — 열리는 자리에서만)
//   ⑦ 갈대 답 → "걸어서 닿는 갈대 물가는 … 물가에 서서 [E] 키로 갈대를 베십시오" · ★날 열쇠 글자(reed · twig · fiber · crude_rod) 0 — 보이는 갈대가 건너편일 때도
//   ⑧ 재료 다 있음 → 제작 [K] · 낚싯대 있음 → 손에 들기 [I] · 든 뒤 낚을 물 답 → 쪽 · 걸음 + [Shift F] · 물가 → 던지기
//   ⑨ 날 물고기 → 굽는 불 답(마을 화덕) → 쪽 · 걸음 · 불 곁(요리 창 열림) → "모닥불 창에서 ○의 만들기를 누르십시오" · 걸어 둔 굽기 다 됨 → 받기
//   ⑩ 게시판 줄은 지금 가방의 것으로 채울 수 있고 삯이 먹을 것인 부탁만(`onbBoardFoodPick` — 가방 0 · 삯 0 이면 없음) · 낚시 사다리가 먼저
// 미끼: ㉠ 잔가지 칸에서 철 밖 덤불을 안 뺌 → ①⑤ 빨강 · ㉡ 잔가지 칸에서 E 가 고르는 자연물을 안 봄 → ① 빨강 · ㉢ 클라 낚시 사다리 부름을 뺌 → ⑥ 빨강 · ㉣ 갈대 이름 대신 날 열쇠 → ⑦ 빨강 · ㉦ 쪽 없는 답(이미 선 칸)을 버림 → ⑥ 빨강(T2366)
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
  b1: [['T.has(pk.best.type) && !pk.best.bsOff && !pk.best.wsOff && (+(', 'T.has(pk.best.type) && (+(']],
  b2: [['    const pk = _t2208Pick(p, x, y);\n    if (pk.best) return', '    const pk = { best: null };\n    if (pk.best) return']],
  b3: [[' && (+(_t495RestOf(pk.best) || {}).twig || 0) >= 1) ? [tx, ty]', ') ? [tx, ty]']],
  b4: [['      if (nr && nr.b === b) out.set(k, [tx, ty, b.x, b.y, bk]);', '      out.set(k, [tx, ty, b.x, b.y, bk]);']],
};
const CBAITS = {
  c1: ['  if (RF && !RF.ok) { const fl = onbFishLadder(I, K, at); if (fl) { if (r) fl.foodCut = onbFoodKey(r); return wn(fl); } }', ''],
  c2: ['noun = bw ? (bw.reed ? ONB_REED_NOUN : onbResKo(I, bw.res)) : it;', 'noun = bw ? ko(bw.res) : it;'],
  c3: ['if (A && A.ok && (A.here || A.dir) && A.steps >= 1', 'if (A && A.ok && A.dir && A.steps >= 1'],
};

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2304'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39990)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '0' });   // ★[T2333] 겨울 덤불 잔가지(켬 기본)는 `test-t2316-winter-twig` 가 잰다 — 여기는 땅 줍기 사다리(E 한 번)만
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
  const out = { twig: [], reed: [], fish: [], cook: [] };
  const mk = (id, x, y) => { const got = []; const p = { playerId: id, id, name: id, x, y, isNpc: false, hunger: 100, thirst: 100, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; p.got = got; return p; };
  try {
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
    const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
    for (const v of all) { const sh = SV.shelterOf(v.id); H._t2182Wake(sh.x, sh.y); }
    let offB = 0, bush = 0; for (const r of H.resources.values()) if (r && r.type === 'berry_bush') { bush++; if (r.bsOff) offB++; }
    out.bush = bush; out.offBush = offB;
    async function ask(p, kind) {
      H._t2262Last.delete(p.playerId + '|' + kind);
      const n0 = p.got.length; H._t2262Ask(p, { kind });
      for (let i = 0; i < 20000 && H._t2262Q.length; i++) H._t2262Tick(2);
      const a = p.got.slice(n0).filter((m) => m.type === 'reach_hint'); return a.length ? a[a.length - 1] : null;
    }
    const g = mk('t2304-g', 0, 0); H.players.set('sess-' + g.playerId, g);
    const has = (k) => +(g.inventory[k] || 0);
    for (const v of all) {
      const sh = SV.shelterOf(v.id);
      for (const kind of ['twig', 'reed', 'fish', 'cook']) {
        g.x = sh.x; g.y = sh.y; g.hunger = 100; g.thirst = 100; g.inventory = {}; g._forageAt = 0;
        let A = await ask(g, kind);
        const row = { name: v.name, ok: !!(A && A.ok), steps: A && A.steps, bk: A && A.bk, hops: 0 };
        //   손님은 걷는 동안 선 칸마다 다시 묻는다(클라 `onbReachGet`) — 먼 칸의 청크(자연물)는 몸이 다가가야 켜지므로, 끝 칸에 서서 다시 물어 같은 칸이 나올 때까지(다섯 번까지) 따른다
        while (A && A.ok && A.ex != null && row.hops < 5) {
          g.x = A.ex; g.y = A.ey; H._t2182Wake(g.x, g.y); row.hops++;
          const B = await ask(g, kind);
          if (!(B && B.ok)) { A = B; break; }
          const same = Math.floor(B.ex / 32) === Math.floor(g.x / 32) && Math.floor(B.ey / 32) === Math.floor(g.y / 32);
          A = B; if (same) { row.stable = true; row.here = !!B.here; break; }
        }
        row.ok2 = !!(A && A.ok);
        if (A && A.ok && A.ex != null) {
          g.x = A.ex; g.y = A.ey; H._t2182Wake(g.x, g.y);
          if (kind === 'twig' || kind === 'reed') {
            const k = kind === 'twig' ? 'twig' : 'fiber', n0 = has(k), m0 = g.got.length;
            g._forageAt = 0; g.thirst = 100; H.tryGather(g);
            row.got = has(k) - n0;
            if (process.env.T2304_PROBE) { const cx = g.x, cy = g.y; row.off = []; for (const [ox, oy] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) { g.x = cx + ox; g.y = cy + oy; const inv0 = Object.assign({}, g.inventory); g._forageAt = 0; g.thirst = 100; H.tryGather(g); row.off.push(Object.keys(g.inventory).filter((q) => (g.inventory[q] || 0) > (inv0[q] || 0)).join('+') || '-'); } g.x = cx; g.y = cy; }
            if (!(row.got >= 1)) row.why = g.got.slice(m0).filter((m) => m.type === 'notice').map((m) => m.text).slice(-1)[0] || Object.keys(g.inventory).join(',');
          } else if (kind === 'fish') row.got = H._castTargetFor(g) ? 1 : 0;
          else { const f = H.facilityFor(g, 'cook'); row.got = (f && H._facilityMine(g, f.b) && f.b.hearth !== 'in' && Math.round(f.b.x) === A.gx && Math.round(f.b.y) === A.gy) ? 1 : 0; if (!row.got) row.why = f ? `${f.b.type}${f.b.hearth ? '/' + f.b.hearth : ''}@${Math.round(f.b.x)},${Math.round(f.b.y)} ↔ 답 ${A.gx},${A.gy}` : '불 없음'; }
        }
        out[kind].push(row);
      }
    }
    //   ⑫ 움집 안 — 집 안 화덕 곁에 선 손님(창이 저절로 안 열리는 불 · 칸 굽기 말 안 냄)이 물은 굽는 불: 걸음 끝 칸에서 창이 고르는 불이 답의 불이어야(벽 안 칸 아님)
    out.cookIn = [];
    for (const b of H._facilities().filter((q) => q.hearth === 'in').slice(0, 20)) {
      g.x = b.x; g.y = b.y; H._t2182Wake(g.x, g.y);
      let A = await ask(g, 'cook'); let hops = 0;
      while (A && A.ok && !A.here && A.ex != null && hops < 5) { g.x = A.ex; g.y = A.ey; hops++; A = await ask(g, 'cook'); }
      if (!(A && A.ok)) continue;
      const f = H.facilityFor(g, 'cook'), good = !!(f && f.b.hearth !== 'in' && Math.round(f.b.x) === A.gx && Math.round(f.b.y) === A.gy);
      out.cookIn.push({ name: b.id, ok: true, ok2: true, got: good ? 1 : 0, why: f ? `${f.b.hearth || f.b.type}` : '불 없음' });
    }
    //   ⑪ 덤불 곁 칸 — 그 덤불의 잔가지 몫을 부분 수확 장부(T495 `pickedSeeds`)에 다 거둔 것으로 적으면 잔가지 자리가 아니다(다 자란 세계에서 E 가 열매 · 풀만 준 칸)
    //     이 세계(철 켬 · 봄 첫날)는 덤불이 다 철 밖이라 그 덤불만 잠깐 철 안으로 둔다(`bsOff` 거짓 — 끝나면 되돌림)
    out.bushTaken = [];
    { const G = H._t2304TwigGoal(g);
      for (const r of H.resources.values()) {
        if (out.bushTaken.length >= 20) break;
        if (!r || r.type !== 'berry_bush' || !r.seedKey || H.pickedSeeds.get(r.seedKey)) continue;
        const off0 = r.bsOff; r.bsOff = false;
        const tx = Math.floor(r.x / 32), ty = Math.floor(r.y / 32); let cell = null;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = G(tx + dx, ty + dy); if (c && H._t2208Pick(g, (tx + dx) * 32 + 16, (ty + dy) * 32 + 16).best === r) { cell = [tx + dx, ty + dy]; break; } }
        if (cell) { H.pickedSeeds.set(r.seedKey, { twig: 99 }); out.bushTaken.push({ after: !!G(cell[0], cell[1]) }); H.pickedSeeds.delete(r.seedKey); }
        r.bsOff = off0;
      } }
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
  const FX = { berry: { hunger: 6, thirst: 4 }, grilled_fish_crucian: { hunger: 9, thirst: 0 }, food: { hunger: 40 } };
  const BARE = { berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'] };
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 } };
  vm.createContext(Cx);
  vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' });
  vm.runInContext(VVJ, Cx);
  vm.runInContext(rd('public/water-e.js'), Cx, { filename: 'public/water-e.js' });
  Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false;
  const me = { x: (CX + 0.5) * CELL, y: (CY + 0.5) * CELL };
  const ko = { berry: '열매', berry_bush: '덤불', twig: '잔가지', fiber: '풀', crude_rod: '막대 낚싯대', fish_crucian: '붕어', grilled_fish_crucian: '구운 붕어', stone: '돌', ore_gold: '금 광석', food: '곡식' };
  const asked = [];
  const RH = (ans) => (k, it) => { asked.push(k); return ans[k] === undefined ? (k === 'ores' ? { ok: false, item: it, list: {} } : null) : ans[k]; };
  const ROD = { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } };
  const CR = { grilled_fish_crucian: { cost: { fish_crucian: 1 }, label: '구운 붕어', forItem: 'fish_crucian' } };
  const base = (extra) => Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', ''] }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null,
    itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, toolCfg: { bare: BARE }, bodyNeed: { thirst: 0, hunger: 3 }, bag: {},
    nearRes: () => null, boardFood: () => null, recipes: ROD, cookRecipes: CR, tools: [], held: null, fishWater: () => null }, extra || {});
  const plan = (I) => { Cx.__I = I; return JSON.parse(JSON.stringify(vm.runInContext('onbNextPlan(__I)', Cx))); };
  const txt = (p) => (p ? (p.guide || []).map((x) => (x && x.k ? `[${x.k}]` : x)).join('') : '(칸 없음)');
  const NO = { food: { ok: false } };
  const r = { all: [] };
  const T = (name, p) => { const t = txt(p); r[name] = t; r.all.push(t + ' ' + (p && p.item || '')); return t; };
  // ⑥ 재료 — 잔가지 12걸음 · 갈대 30걸음 → 잔가지 · 걸음 끝 칸 → 여기서
  const tw = { ok: true, dir: '해 지는 쪽', steps: 12, around: false, x: me.x, y: me.y, ex: me.x - 12 * CELL, ey: me.y };
  const rd2 = { ok: true, dir: '북쪽', steps: 30, around: true, x: me.x, y: me.y, ex: me.x, ey: me.y - 30 * CELL };
  T('twig', plan(base({ reach: RH(Object.assign({ twig: tw, reed: rd2 }, NO)) })));
  r.twigOk = r.twig === '배가 고픕니다. 물가에서 물고기를 낚아 구워 먹을 수 있습니다. 막대 낚싯대를 만들려면 잔가지 1개와 풀 2개가 있어야 합니다. 지금 잔가지 0개, 풀 0개가 있습니다. 걸어서 닿는 잔가지 자리는 해 지는 쪽으로 12걸음입니다. 거기서 [E] 키로 잔가지를 주우십시오.';
  T('here', plan(base({ reach: RH(Object.assign({ twig: Object.assign({}, tw, { steps: 1, ex: me.x, ey: me.y, here: true }), reed: rd2 }, NO)) })));
  r.hereOk = /여기서 \[E\] 키로 잔가지를 주우십시오\.$/.test(r.here);
  //   ★[T2366] 갈대 물가에 이미 섰으면(서버 답 `here` · 쪽 없음) 더 먼 잔가지로 보내지 않는다 — 가을 광산4 가 다섯 걸음을 9분 오갔다
  T('reedHere', plan(base({ reach: RH(Object.assign({ twig: tw, reed: { ok: true, dir: null, steps: 1, around: false, x: me.x, y: me.y, ex: me.x, ey: me.y, here: true } }, NO)) })));
  r.reedHereOk = /여기가 갈대 물가입니다\. \[E\] 키로 갈대를 베십시오\(한 번에 풀 1개\)\.$/.test(r.reedHere);
  // ⑦ 갈대 — 잔가지는 가졌음 → 갈대 답 · 보이는 갈대가 건너편
  T('reed', plan(base({ bag: { twig: 1 }, reach: RH(Object.assign({ twig: tw, reed: rd2 }, NO)) })));
  r.reedOk = r.reed.indexOf('걸어서 닿는 갈대 물가는 북쪽으로 돌아 30걸음입니다. 풀은 물가 갈대에서도 얻습니다. 물가에 서서 [E] 키로 갈대를 베십시오(한 번에 풀 1개).') >= 0;
  T('reedCut', plan(base({ bag: { twig: 1 }, nearReed: () => ({ x: me.x, y: me.y - 64, d: 64, type: 'reed', reed: true, cut: true }), reach: RH(Object.assign({ reed: { ok: false } }, NO)) })));
  r.reedCutOk = r.reedCut.indexOf('보이는 갈대 물가는 물이나 바위 건너에 있어') >= 0;
  T('noMat', plan(base({ bag: {}, reach: RH(Object.assign({ twig: { ok: false }, reed: rd2 }, NO)) })));
  T('seen', plan(base({ bag: {}, nearRes: () => ({ type: 'berry_bush', x: me.x + 6 * CELL, y: me.y, d: 6 * CELL, cut: true }), reach: RH(Object.assign({ twig: tw, reed: rd2 }, NO)) })));
  r.seenOk = r.seen.indexOf('낚아') >= 0 && !/덤불은 물이나 바위 건너에 있어/.test(r.seen);   // ★[T2346 ① · PM] 보이기만 하고 걸어서 안 닿는 것(건너편)은 사다리를 안 막는다 — T2304 의 "보이면 안 세움"을 뒤집음(`test-t2346-reach-ladder` 가 잼)
  r.noMatOk = r.noMat === '배가 고픕니다. 둘레에 보이는 먹을 것이 없습니다. 조금 걸어 보십시오.';   // 잔가지 자리 없음 → 사다리 안 실음(종전 글 — 걸으며 다시 물음)
  // ⑧ 제작 · 들기 · 물
  T('craft', plan(base({ bag: { twig: 1, fiber: 2 }, reach: RH(NO) })));
  r.craftOk = /제작 창에서 막대 낚싯대를 만드십시오\. 제작 창은 \[K\] 키로 엽니다\.$/.test(r.craft);
  const rod = [{ id: 'r1', type: 'crude_rod', d: 25 }];
  T('hold', plan(base({ tools: rod, reach: RH(NO) })));
  r.holdOk = /막대 낚싯대를 손에 들어야 낚을 수 있습니다\. 가방에서 골라 손에 드십시오\. 가방은 \[I\] 키로 엽니다\.$/.test(r.hold);
  T('water', plan(base({ tools: rod, held: 'r1', reach: RH(Object.assign({ fish: { ok: true, dir: '해 뜨는 남쪽', steps: 40, x: me.x, y: me.y, ex: 0, ey: 0 } }, NO)) })));
  r.waterOk = r.water === '배가 고픕니다. 걸어서 닿는 낚을 물은 해 뜨는 남쪽으로 40걸음입니다. 물가에 서서 낚싯줄을 던지십시오. 던지기는 [Shift F] 키입니다.';
  T('cast', plan(base({ tools: rod, held: 'r1', fishWater: () => ({ adj: true }), reach: RH(NO) })));
  r.castOk = /\[Shift F\] 키로 낚싯줄을 던지십시오\./.test(r.cast);
  // ⑨ 굽기
  const ck = { ok: true, dir: '해 뜨는 쪽', steps: 25, bk: '화덕', x: me.x, y: me.y, ex: 0, ey: 0 };
  T('cookWalk', plan(base({ bag: { fish_crucian: 3 }, reach: RH(Object.assign({ cook: ck }, NO)) })));
  r.cookWalkOk = r.cookWalk === '배가 고픕니다. 가방의 붕어를 구워 드십시오. 걸어서 닿는 화덕은 해 뜨는 쪽으로 25걸음입니다. 화덕 곁에 서면 모닥불 창으로 굽습니다.';
  T('cook', plan(base({ bag: { fish_crucian: 3 }, cookHere: true, reach: RH(Object.assign({ cook: ck }, NO)) })));
  r.cookOk = /모닥불 창에서 구운 붕어의 만들기를 누르십시오\.$/.test(r.cook);
  T('collect', plan(base({ cookJob: { label: '구운 붕어', done: true, near: true }, reach: RH(NO) })));   // ★[T2322] 불 곁 — 멀면 걷는 칸(test-t2322-ladder-take)
  r.collectOk = /구운 붕어가 다 구워졌습니다\. 모닥불 창에서 받기를 누르십시오\./.test(r.collect);
  // ⑩ 게시판 — 낚시 사다리가 먼저 · 사다리가 없으면 채울 수 있는 부탁
  const BF = () => ({ item: 'stone', give: 'stone', n: 2, rew: 'food', rewN: 1, vid: 1 });
  T('boardLadder', plan(base({ bag: { stone: 2 }, boardFood: BF, reach: RH(Object.assign({ twig: tw }, NO)) })));
  r.boardLadderOk = r.boardLadder.indexOf('잔가지 자리') >= 0 && r.boardLadder.indexOf('부탁') < 0;
  T('board', plan(base({ bag: { stone: 2 }, recipes: {}, boardFood: BF, reach: RH(NO) })));
  r.boardOk = r.board === '배가 고픕니다. 가방의 돌 2개로 마을 부탁을 채우면 곡식 1개를 받습니다. 마을 한복판에서 [Shift N] 키로 납품하십시오.';
  const FXs = JSON.stringify({ food: { hunger: 40 }, stone: {} });
  const pick = (bd, bag) => vm.runInContext(`onbBoardFoodPick(${JSON.stringify(bd)}, ${FXs}, ${JSON.stringify(bag)})`, Cx);
  const rows = [{ item: 'ore_gold', rewItem: 'food', remain: 1, qty: 1, rewQty: 9 }, { item: 'stone', rewItem: 'food', remain: 10, qty: 10, rewQty: 1 }];
  r.pickNo = pick({ vid: 1, rows }, { stone: 2 }) === null;     // 금 광석은 가방에 없음 · 돌 2개 몫 삯 = round(0.2) = 0
  const p2 = pick({ vid: 1, rows }, { stone: 6, ore_gold: 1 }); r.pickYes = !!p2 && p2.give === 'ore_gold' && p2.rewN === 9 && p2.vid === 1;
  r.leak = r.all.filter((t) => /\b(reed|twig|fiber|crude_rod|fish_crucian)\b/.test(t));
  r.asked = asked.slice();
  return r;
}
const LSRC = fs.readFileSync(LFILE, 'utf8');
console.log('\n=== 겨울 새 손님 — 낚아 구워 먹는 사다리 (T2304) ===');
const CRn = clientRun(LSRC);
ok(CRn.twigOk, '⑥ 먹을 것 답 없음 · 빈손 → 걸음 적은 재료(잔가지) 서버 답 쪽 · 걸음 + [E]', CRn.twig);
ok(CRn.hereOk, '⑥ 걸음 끝 칸에 섬 → "여기서 [E]"', CRn.here);
ok(CRn.reedHereOk, '⑥ ★갈대 물가에 이미 섬(답에 쪽 없음) → "여기가 갈대 물가" — 더 먼 잔가지로 안 보냄(T2366)', CRn.reedHere);
ok(CRn.seenOk, '⑥ ★보이는 먹을 것이 건너편뿐이고 서버 답이 없음이면 사다리를 세움(T2346 — 종전 "조금 걸어"를 뒤집음)', CRn.seen);
ok(CRn.noMatOk, '⑥ ★끊는 규칙 — 걸어서 닿는 잔가지 자리가 없으면(상한 안) 사다리를 안 싣고 종전 글(걷는 동안 다시 물음)', CRn.noMat);
ok(CRn.reedOk, '⑦ 갈대 답 → 갈대 물가 쪽 · 돌아 · 걸음 + [E] 갈대 베기', CRn.reed);
ok(CRn.reedCutOk, '⑦ 보이는 갈대가 건너편 · 서버 답 없음 → 갈대 물가 이름으로 종전 글', CRn.reedCut);
ok(CRn.leak.length === 0, '⑦ ★칸 글 · 이름표에 날 열쇠 글자 0', JSON.stringify(CRn.leak.slice(0, 2)));
ok(CRn.craftOk && CRn.holdOk, '⑧ 재료 다 → 제작 [K] · 낚싯대 → 손에 들기 [I]', `${CRn.craft} | ${CRn.hold}`);
ok(CRn.waterOk && CRn.castOk, '⑧ 낚을 물 답 → 쪽 · 걸음 + [Shift F] · 물가 → 던지기', `${CRn.water} | ${CRn.cast}`);
ok(CRn.cookWalkOk && CRn.cookOk && CRn.collectOk, '⑨ 날 물고기 → 화덕 쪽 · 걸음 · 불 곁 → 모닥불 창 만들기 · 다 됨 → 받기', `${CRn.cookWalk} | ${CRn.cook} | ${CRn.collect}`);
ok(CRn.boardLadderOk && CRn.boardOk, '⑩ 낚시 사다리가 게시판보다 먼저 · 사다리 없으면 채울 수 있는 부탁(가방 것 · 받는 수 · [Shift N])', `${CRn.boardLadder} | ${CRn.board}`);
ok(CRn.pickNo && CRn.pickYes, '⑩ 부탁 고르기 — 가방에 없거나 삯 0 이면 없음 · 있으면 삯 큰 것', `${CRn.pickNo} · ${CRn.pickYes}`);

function run(arm) {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
  const line = String(r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).pop();
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc=${r.status} ${String(r.stderr || '').slice(-300)}` }; }
}
const SRC = fs.readFileSync(ZFILE, 'utf8');
const ARMS = process.env.T2304_ARMS ? process.env.T2304_ARMS.split(',') : ['real', 'b1', 'b2', 'b3', 'b4'];
const O = {}; for (const a of ARMS) O[a] = run(a);
if (process.env.T2304_DUMP) fs.writeFileSync(process.env.T2304_DUMP, JSON.stringify(O, null, 1));
const R = O.real || {};
ok(ARMS.every((a) => O[a] && !O[a].err), '[전제] 아이가 다 돌았다', ARMS.filter((a) => O[a] && O[a].err).map((a) => a + ': ' + O[a].err).join(' | '));
const okRows = (o, k) => ((o && o[k]) || []).filter((x) => x.ok && x.ok2);
const bad = (o, k) => okRows(o, k).filter((x) => !(x.got >= 1));
const sum = (o, k) => `답 ${okRows(o, k).length}/${((o && o[k]) || []).length} · 다시 물어 갈린 손님 ${((o && o[k]) || []).filter((x) => x.hops > 1).length} · 안 듦 ${bad(o, k).length} ${JSON.stringify(bad(o, k).slice(0, 3).map((x) => [x.name, x.steps, x.why]))}`;
ok(R.offBush > 0, '⑤ [전제] 철 밖 덤불이 있는 세계', `덤불 ${R.bush} · 철 밖 ${R.offBush}`);
ok(okRows(R, 'twig').length >= 30 && bad(R, 'twig').length === 0, '① 잔가지 — 답의 걸음 끝 칸에서 E 한 번에 잔가지가 듦(전부)', sum(R, 'twig'));
ok(okRows(R, 'reed').length >= 20 && bad(R, 'reed').length === 0, '② 갈대 — 그 칸에서 E 한 번에 풀이 듦(전부)', sum(R, 'reed'));
ok(okRows(R, 'fish').length >= 20 && bad(R, 'fish').length === 0, '③ 낚을 물 — 그 칸에서 낚을 자리가 섬(전부)', sum(R, 'fish'));
ok(okRows(R, 'cook').length >= 1 && bad(R, 'cook').length === 0 && okRows(R, 'cook').every((x) => typeof x.bk === 'string' && x.bk.length > 0), '④ 굽는 불 — 그 칸에서 요리 시설이 섬(전부) · 답에 불 이름', sum(R, 'cook') + ` · 이름 ${JSON.stringify([...new Set(okRows(R, 'cook').map((x) => x.bk))])}`);
ok(okRows(R, 'cookIn').length >= 3 && bad(R, 'cookIn').length === 0, '⑫ 움집 안에서 물은 굽는 불 — 걸음 끝 칸에서 창이 고르는 불이 그 불(집 안 화덕 아님 · 켠 겨울 판 15 ~ 17분 막힘)', sum(R, 'cookIn'));
const st = ['twig', 'reed'].flatMap((k) => okRows(R, k).filter((x) => x.stable));
ok(st.length >= 30 && st.every((x) => x.here), '①② 끝 칸에 서서 다시 물으면 답이 "여기"(here — 칸이 "여기서 [E]"를 말함)', `${st.filter((x) => x.here).length}/${st.length}`);
const bt = (o) => (o && o.bushTaken) || [];
ok(bt(R).length >= 5 && bt(R).every((x) => !x.after), '⑪ 잔가지 몫을 다 거둔 덤불(T495 장부) 곁 칸은 잔가지 자리가 아니다 — 다 자란 세계에서 E 가 풀만 준 칸', `${bt(R).filter((x) => !x.after).length}/${bt(R).length}`);
console.log('\n미끼');
if (O.b1) ok(LB.count(SRC, BAITS.b1[0][0]) === 1 && !O.b1.err && bad(O.b1, 'twig').length > 0, '미끼 ㉠ 잔가지 칸에서 철 밖 덤불을 안 뺌 → ①⑤ 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b1[0][0])} · ${sum(O.b1, 'twig')}`);
if (O.b2) ok(LB.count(SRC, BAITS.b2[0][0]) === 1 && !O.b2.err && bad(O.b2, 'twig').length > 0, '미끼 ㉡ 잔가지 칸에서 E 가 고르는 자연물을 안 봄 → ① 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b2[0][0])} · ${sum(O.b2, 'twig')}`);
if (O.b3) ok(LB.count(SRC, BAITS.b3[0][0]) === 1 && !O.b3.err && bt(O.b3).some((x) => x.after), '미끼 ㉤ 덤불의 남은 몫(T495)을 안 봄 → ⑪ 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b3[0][0])} · ${bt(O.b3).filter((x) => x.after).length}/${bt(O.b3).length}`);
if (O.b4) ok(LB.count(SRC, BAITS.b4[0][0]) === 1 && !O.b4.err && bad(O.b4, 'cookIn').length > 0, '미끼 ㉥ 선 칸에서 창이 고르는 불을 안 봄 → ⑫ 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b4[0][0])} · ${sum(O.b4, 'cookIn')}`);
for (const [k, [a, b]] of Object.entries(CBAITS)) {
  const n = LB.count(LSRC, a), cr = n === 1 ? clientRun(LSRC.split(a).join(b)) : {};
  if (k === 'c1') ok(n === 1 && !cr.twigOk, '미끼 ㉢ 클라 낚시 사다리 부름을 뺌 → ⑥ 빨강 — 바꾼 자리 1곳', `${n} · ${cr.twig}`);
  if (k === 'c3') ok(n === 1 && !cr.reedHereOk, '미끼 ㉦ 쪽 없는 답을 버림 → ⑥ 빨강 — 바꾼 자리 1곳', `${n} · ${cr.reedHere}`);
  if (k === 'c2') ok(n === 1 && (cr.leak || []).length > 0, '미끼 ㉣ 갈대 이름 대신 날 열쇠 → ⑦ 빨강 — 바꾼 자리 1곳', `${n} · ${JSON.stringify((cr.leak || []).slice(0, 1))}`);
}
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
