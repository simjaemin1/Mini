#!/usr/bin/env node
// @regress
// @bait 2
// (CI 자리 · T2326: 분류표 `ci-class.json` 긴 판(다 · 60초 넘음) — CI 잡 `long` 이 제품을 만진 가지에서만 돈다)
// === scripts/test-t2322-ladder-take.js — 낚시 사다리 남은 멈춤 둘: 불에서 먼 「받기」 · 칸 물음 줄 차례 (T2322) ====
// ★왜 [지시 T2322] T2320 켠 겨울 판(guest12 세 마을 60분): 셋 다 24 ~ 31분에 붕어를 불에 걸어 두고 물가로 간 뒤
//   칸이 「구운 붕어가 다 구워졌습니다. 모닥불 창에서 받기를 누르십시오」만 끝까지 말함 — 불에서 멀어 받기 단추가 안 됨(판틀 누름 661번 · 허기 0 47 ~ 51분).
//   그리고 칸 물음 줄(`_t2262Q`)은 큐 머리 한 물음이 끝날 때까지 틱마다 그것만 돌려, 먹을 것 "없음" 찾기(물음마다 121 ~ 248 조각) 뒤에서
//   cook · water · fish 답이 약 20초 묵었다(끔 세계에도 있음).
// 가. 클라 칸(vm · 제품 글자 그대로 `onbNextPlan`):
//   ① 걸어 둔 굽기가 다 됐고 불 곁(창이 그 불 · `cj.near`)이면 종전 「모닥불 창에서 받기를 누르십시오」 · 목표 없음
//   ② 다 됐고 불에서 멀면 — `onbSelfFoodPlan` T2289 글 그대로(앞머리 "배가 고픕니다. "만 사다리 꼴) + 목표 = 그 불 자리(`cj.at`) · 「받기를 누르십시오」 0
//   ③ 굽는 중이면 기다림 글 · 불에서 멀면 그 불로 돌아가기(T2418)
//   ⑦ 불 자리 — 건물 칸에 없는 화덕(마을 집 · 움집)은 서버 대기열 쪽지(`craftQueuePayload` x · y)의 자리(T2322 뒤 판: 목표 없이 33 · 44분 제자리)
// 나. 서버(존 아이 · 새 세계 · 켬 `T2261_BERRY_SEASON` — 먹을 것 "없음" 자리가 많음):
//   ④ 같은 자리 두 손님 — 먼저 먹을 것(food "없음" · 긴 찾기) · 다음 물(water · 짧은 찾기)을 물으면 물 답이 먹을 것 답보다 먼저 옴(줄 번갈아)
//   ⑤ 그 물 답은 혼자 물었을 때 답과 같다(쪽 · 걸음 · 목표 자리 — 값 무변 · 때만)
//   ⑥ 틱 몫 그대로 — 조각 하나가 받은 몫(2 ms)을 크게 넘지 않음(가장 긴 조각 CPU < 몫 + 8 ms · 짐 몰린 상자에서도 벽시계가 아니라 이 실의 CPU 로 잼)
//   ★[T2450] ④ ⑤ 의 찾기 조각은 벽시계가 아니라 **일 시계**(찾기가 시계를 한 번 볼 때 = 칸 하나마다 0.02 ms 씩 감)로 끊는다 — 조각 하나 = 늘 같은 칸 수.
//     종전은 조각을 벽시계 2 ms 로 끊어, 물 찾기가 먹을 것 찾기와 거의 같은 값인 자리(광산1 · 42 ÷ 61 조각)에서 붐빈 러너가 물 조각을 굶기면 동시(39 = 39)에 끝나 빨강이었다(보고 T2450).
//     ⑥ 은 진짜 시계로 같은 물음을 한 번 더 돌려 잰다. 붐빈 상자 흉내 = 프리로드 `계측/T2450_2026-12-30/water-stall.js`(물 찾기가 칸마다 0.2 ms 더 걸림).
// 미끼: ㉠ 클라 불 곁 확인을 뺌(`cj.near && cj.done` → `cj.done`) → ② 빨강 · ㉡ 서버 줄 번갈아 줄을 뺌 → ④ 빨강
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
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BAITS = {
  b2: [['    if (!q.S.done) { if (_t2262Q.length > 1) _t2262Q.push(_t2262Q.shift()); return; }\n', '    if (!q.S.done) return;\n']],
};
const CBAITS = { c1: ["    if (cj.near && cj.done) return out({ item: `${nm} 받기`", "    if (cj.done) return out({ item: `${nm} 받기`"] };

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2322'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39994)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T2261_BERRY_SEASON: '1' });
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
  const out = { rows: [], sliceMax: 0 };
  const mk = (id) => { const got = []; return { got, g: { playerId: id, id, name: id, x: 0, y: 0, isNpc: false, hunger: 30, thirst: 30, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } } }; };
  const A = mk('t2322-a'), B = mk('t2322-b');
  const C = (t) => t * 32 + 16;
  try {
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
    const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
    for (const v of all) { const sh = SV.shelterOf(v.id); H._t2182Wake(sh.x, sh.y); }
    H.players.set('sess-a', A.g); H.players.set('sess-b', B.g);
    const at = (x, y) => { for (const o of [A, B]) { o.g.x = x; o.g.y = y; } H._t2182Wake(x, y); };
    const clr = () => { for (const o of [A, B]) for (const k of ['food', 'water']) H._t2262Last.delete(o.g.playerId + '|' + k); };
    //   ★[T2450] 일 시계 — `_t2262Tick` 안에서만 `process.hrtime` 을 갈아 끼운다(찾기는 칸마다 한 번 봄).
    const HR = process.hrtime, CELL_NS = 0.02e6;   // 칸 하나 = 0.02 ms → 2 ms 몫 = 칸 약 백
    const tick = (real) => {
      let c = 0;
      const clk = (p) => { const ns = ++c * CELL_NS; return p ? [0, ns - p[1]] : [0, ns]; };
      clk.bigint = HR.bigint; if (!real) process.hrtime = clk;
      try { H._t2262Tick(2); } finally { process.hrtime = HR; }
    };
    //   혼자 물음 — 답과 조각 수
    const alone = (o, kind) => { clr(); const n0 = o.got.length; H._t2262Ask(o.g, { kind }); let t = 0; for (; t < 400000 && H._t2262Q.length; t++) tick(); const a = o.got.slice(n0).filter((m) => m.type === 'reach_hint').pop() || null; return { a, ticks: t }; };
    for (const v of all) {
      if (out.rows.length >= 8) break;
      const sh = SV.shelterOf(v.id);
      at(sh.x, sh.y);
      const F = alone(A, 'food'); if (!F.a || F.a.ok !== false || F.ticks < 6) { (out.skip = out.skip || []).push([v.name, F.a && F.a.ok, F.ticks]); continue; }   // 먹을 것 "없음" · 긴 찾기 자리만
      const W = alone(B, 'water'); if (!W.a || !W.a.ok || W.ticks >= F.ticks) { (out.skip = out.skip || []).push([v.name, 'w', W.a && W.a.ok, W.ticks, F.ticks]); continue; }
      //   함께 — 먹을 것 먼저 · 물 다음(같은 틱 앞)
      clr(); const na = A.got.length, nb = B.got.length;
      H._t2262Ask(A.g, { kind: 'food' }); H._t2262Ask(B.g, { kind: 'water' });
      let tf = -1, tw = -1;
      for (let t = 1; t < 400000 && H._t2262Q.length; t++) {
        tick();
        if (tf < 0 && A.got.slice(na).some((m) => m.type === 'reach_hint')) tf = t;
        if (tw < 0 && B.got.slice(nb).some((m) => m.type === 'reach_hint')) tw = t;
      }
      const w2 = B.got.slice(nb).filter((m) => m.type === 'reach_hint').pop() || {};
      const same = w2.ok === W.a.ok && w2.dir === W.a.dir && w2.steps === W.a.steps && w2.gx === W.a.gx && w2.gy === W.a.gy && w2.around === W.a.around;
      //   ⑥ 진짜 시계로 한 번 더(같은 두 물음) — 조각마다 이 실의 CPU
      clr(); H._t2262Ask(A.g, { kind: 'food' }); H._t2262Ask(B.g, { kind: 'water' });
      for (let t = 1; t < 400000 && H._t2262Q.length; t++) { const c0 = process.threadCpuUsage(); tick(true); const c1 = process.threadCpuUsage(c0), el = (c1.user + c1.system) / 1e3; out.slices = (out.slices | 0) + 1; if (el > out.sliceMax) out.sliceMax = el; }
      out.rows.push({ name: v.name, foodAlone: F.ticks, waterAlone: W.ticks, tf, tw, same });
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// ── 가. 클라 칸(vm) ──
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
  const ko = { berry: '열매', berry_bush: '덤불', twig: '잔가지', fiber: '풀', crude_rod: '막대 낚싯대', fish_crucian: '붕어', grilled_fish_crucian: '구운 붕어', food: '곡식' };
  const RH = (ans) => (k, it) => (ans[k] === undefined ? (k === 'ores' ? { ok: false, item: it, list: {} } : null) : ans[k]);
  const ROD = { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } };
  const CR = { grilled_fish_crucian: { cost: { fish_crucian: 1 }, label: '구운 붕어', forItem: 'fish_crucian' } };
  const base = (extra) => Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', ''] }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null,
    itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, toolCfg: { bare: BARE }, bodyNeed: { thirst: 0, hunger: 3 }, bag: {},
    nearRes: () => null, boardFood: () => null, recipes: ROD, cookRecipes: CR, tools: [], held: null, fishWater: () => null }, extra || {});
  const plan = (I) => { Cx.__I = I; return JSON.parse(JSON.stringify(vm.runInContext('onbNextPlan(__I)', Cx))); };
  const txt = (p) => (p ? (p.guide || []).map((x) => (x && x.k ? `[${x.k}]` : x)).join('') : '(칸 없음)');
  const NO = { food: { ok: false } };
  const fire = { x: me.x + 20 * CELL, y: me.y - 5 * CELL };
  const near = plan(base({ cookJob: { label: '구운 붕어', done: true, near: true, at: fire }, reach: RH(NO) }));
  const far = plan(base({ cookJob: { label: '구운 붕어', done: true, near: false, at: fire }, reach: RH(NO) }));
  const farNoAt = plan(base({ cookJob: { label: '구운 붕어', done: true, near: false, at: null }, reach: RH(NO) }));
  const cooking = plan(base({ cookJob: { label: '구운 붕어', done: false, near: false, at: fire }, reach: RH(NO) }));
  //   T2289 글(`onbSelfFoodPlan` · 집 있는 손님) — 같은 cookJob 로 그 갈래를 직접 부름(새 글 0 견줌)
  Cx.__I = base({ homeOwn: true, cookJob: { label: '구운 붕어', done: true, near: false, at: fire } });
  const sf = JSON.parse(JSON.stringify(vm.runInContext('onbSelfFoodPlan(__I, (k) => ({ k }))', Cx)));
  //   ⑦ 건물 칸에 없는 화덕(마을 집 · 움집) — 대기열 쪽지의 시설 자리(존 로컬 + 존 원점)가 `at`
  Cx.myFacility = { near: null, queue: [{ bid: 'h9', type: 'hearth', x: 300, y: 400, jobs: [{ recipe: 'grilled_fish_crucian', label: '구운 붕어', done: true }] }] };
  Cx.cookRecipes = CR;
  const cjH = JSON.parse(JSON.stringify(vm.runInContext("onbCookJob({ buildings: new Map(), meta: { worldOffsetX: 1000, worldOffsetY: 2000 } })", Cx)));
  return { cjH, near, far, farNoAt, cooking, sf, nearT: txt(near), farT: txt(far), farNoAtT: txt(farNoAt), cookingT: txt(cooking), sfT: txt(sf), fire };
}
const LSRC = fs.readFileSync(LFILE, 'utf8');
console.log('\n=== 낚시 사다리 — 불에서 먼 받기 · 칸 물음 줄 차례 (T2322) ===');
const CRn = clientRun(LSRC);
const H0 = '배가 고픕니다. ';
const farOk = (c) => c.far && c.far.fishLadder && c.farT === H0 + c.sfT && c.far.target && c.far.target.x === c.fire.x && c.far.target.y === c.fire.y && c.farT.indexOf('받기를 누르십시오') < 0;
ok(CRn.near && CRn.near.fishLadder && /구운 붕어가 다 구워졌습니다\. 모닥불 창에서 받기를 누르십시오\. 닫혔으면 \[Shift K\] 키로 엽니다\.$/.test(CRn.nearT) && !CRn.near.target, '① 다 됨 · 불 곁 → 종전 「모닥불 창에서 받기를 누르십시오」 · 목표 없음', CRn.nearT);
ok(farOk(CRn), '② 다 됨 · 불에서 멂 → T2289 글 그대로(앞머리만 사다리 꼴) · 목표 = 그 불 자리 · 「받기를 누르십시오」 0', `${CRn.farT} | ${JSON.stringify(CRn.far && CRn.far.target)}`);
ok(CRn.farNoAt && CRn.farNoAtT === CRn.farT && CRn.farNoAt.target === null, '② 불 자리를 모르면(집 안 화덕) 같은 글 · 목표 없음', CRn.farNoAtT);
ok(CRn.cjH && CRn.cjH.done && CRn.cjH.near === false && CRn.cjH.at && CRn.cjH.at.x === 1300 && CRn.cjH.at.y === 2400, '⑦ 건물 칸에 없는 화덕 → 대기열 쪽지의 시설 자리가 불 자리(존 원점 더함)', JSON.stringify(CRn.cjH));
const SQ = fs.readFileSync(ZFILE, 'utf8'), iq = SQ.indexOf('function craftQueuePayload('), bq = SQ.slice(iq, SQ.indexOf('\n}\n', iq));
ok(/out\.push\(\{ bid: b\.id,[^\n]*x: Math\.round\(b\.x\), y: Math\.round\(b\.y\)/.test(bq), '⑦ 서버 대기열 쪽지에 그 시설 자리(x · y)', '');
ok(/불에 구운 붕어를 걸어 두었습니다\. 그 불 곁으로 돌아가 다 되면 받기를 누르십시오\.$/.test(CRn.cookingT), '③ 굽는 중 · 불에서 멂 → 그 불로 돌아가라는 말(T2418)', CRn.cookingT);

function run(arm) {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
  const line = String(r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).pop();
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc=${r.status} ${String(r.stderr || '').slice(-300)}` }; }
}
const SRC = fs.readFileSync(ZFILE, 'utf8');
const ARMS = process.env.T2322_ARMS ? process.env.T2322_ARMS.split(',') : ['real', 'b2'];
const O = {}; for (const a of ARMS) O[a] = run(a);
if (process.env.T2322_DUMP) fs.writeFileSync(process.env.T2322_DUMP, JSON.stringify(O, null, 1));
ok(ARMS.every((a) => O[a] && !O[a].err), '[전제] 아이가 다 돌았다', ARMS.filter((a) => O[a] && O[a].err).map((a) => a + ': ' + O[a].err).join(' | '));
const R = O.real || {};
const rows = (o) => (o && o.rows) || [];
const early = (o) => rows(o).filter((x) => x.tw > 0 && x.tf > 0 && x.tw < x.tf);
ok(rows(R).length >= 3, '[전제] 먹을 것 "없음" 긴 찾기 자리 셋 넘게(물 답은 짧음)', JSON.stringify(rows(R).map((x) => [x.name, x.foodAlone, x.waterAlone])));
ok(rows(R).length >= 3 && early(R).length === rows(R).length, '④ 먹을 것 먼저 · 물 다음 → 물 답이 먼저 옴(줄 번갈아)', JSON.stringify(rows(R).map((x) => [x.name, x.tw, x.tf])));
ok(rows(R).length >= 3 && rows(R).every((x) => x.same), '⑤ 그 물 답 = 혼자 물은 답(쪽 · 걸음 · 목표 · 돌아)', JSON.stringify(rows(R).filter((x) => !x.same).map((x) => x.name)));
ok(R.sliceMax > 0 && R.sliceMax < 10, '⑥ 틱 몫 그대로 — 가장 긴 조각 CPU < 2 ms 몫 + 8 ms', `${R.sliceMax && R.sliceMax.toFixed(2)} ms · 조각 ${R.slices | 0}`);
console.log('\n미끼');
if (O.b2) ok(LB.count(SRC, BAITS.b2[0][0]) === 1 && !O.b2.err && rows(O.b2).length >= 3 && early(O.b2).length === 0, '미끼 ㉡ 줄 번갈아를 뺌 → ④ 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b2[0][0])} · ${JSON.stringify(rows(O.b2).map((x) => [x.name, x.tw, x.tf]))}`);
for (const [k, [a, b]] of Object.entries(CBAITS)) {
  const n = LB.count(LSRC, a), cr = n === 1 ? clientRun(LSRC.split(a).join(b)) : {};
  if (k === 'c1') ok(n === 1 && !farOk(cr), '미끼 ㉠ 클라 불 곁 확인을 뺌 → ② 빨강 — 바꾼 자리 1곳', `${n} · ${cr.farT}`);
}
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
