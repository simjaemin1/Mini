#!/usr/bin/env node
// @regress
// @bait 2
// (CI 자리 · T2326: 분류표 `ci-class.json` 긴 판(다 · 60초 넘음) — CI 잡 `long` 이 제품을 만진 가지에서만 돈다)
// === scripts/test-t2317-winter-reed.js — 켠 겨울: 풀(갈대 물가) 먼 찾기 · 가방에 먹을 것이 있으면 부탁 말보다 먹기 (T2317) ====
// ★왜 [지시 T2317] T2316 ⓑ 판(켠 겨울 `T2261_BERRY_SEASON=1` · `T2316_WINTER_TWIG=1` · 날 319)의 남은 조각:
//   ㉮ 임업1 — 잔가지는 2.8분에 얻었는데 낚싯대 재료 풀(섬유)의 칸 물음(reed)이 155걸음 안 "없음"이라 사다리가 끊는 규칙(T2304)으로 빠져 부탁 말 9분.
//     잔가지는 T2315 가 먼 찾기(650걸음 · 붙듦)를 했고 풀은 안 했다.
//   ㉯ 어촌1 · 광산4 — 구운 것을 6.6 ~ 7.5분에 가방에 넣고도 부탁 말이 서서 배고픔 2단계(12.5분)에야 먹음(T2316 ② 는 사다리 답일 때만 부탁 칸을 비켰다).
// 가. 서버(존 아이 · 새 세계 = 철 밖 달 · 마을 쉼터 문 앞 손님):
//   ① 켬: 155걸음 안에 갈대 물가가 없는 마을 쉼터에서 reed 물음 → 먼 찾기 답(`far` · 걸음 > 155) · 없음 0 · 같은 자리 다시 물음 → 붙든 길로 답(길 찾기 없이)
//   ② 켬: 그 답의 걸음 끝 칸에 서서 다시 물으면 155걸음 안 답(먼 찾기 아님) · 거기서 맨손 E → 풀 +1(전부)
//   ③ 끔(`T2261_BERRY_SEASON=0`): reed 물음에 먼 답 0 — 종전("없음" 그대로)
// 나. 클라 칸(vm · `onbNextPlan` 제품 글자 그대로):
//   ④ 켬 · 철 밖 · 배고픔 1 · 가방에 구운 것(성한 것) · 부탁 칸 자리 → 부탁 칸 대신 가방 먹기 칸(먹을 것 이름 · 먹기 단추)
//   ⑤ 배고픔 0 → 부탁 칸 그대로 · ★[T2383] 끔 · 철 안 달이라도 배고픔 1 이고 가방에 먹을 것이 있으면 같은 먹기 칸
// 미끼: ㉠ 먼 찾기 갈래에서 풀을 뺌 → ① 빨강 · ㉡ 클라 가방 먹기 줄을 뺌 → ④ 빨강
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
const BAITS = { b1: [["const _T2315_FAR_KINDS = new Set(['twig', 'reed']);", "const _T2315_FAR_KINDS = new Set(['twig']);"]] };
const CBAIT = ['const ep = onbBagEat(I, K);', 'const ep = null;'];   // ★[T2383] 가방 먹기 줄이 `onbWinterFish` 에서 `onbBagEat` 으로 옮겨 감(철과 상관없이)

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2317'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39995)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T2261_BERRY_SEASON: '1' });
  if (arm === 'off') process.env.T2261_BERRY_SEASON = '0';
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
  const out = { reed: [] };
  const got = [];
  const g = { playerId: 't2317-g', id: 't2317-g', name: 't2317-g', x: 0, y: 0, isNpc: false, hunger: 100, thirst: 100, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  const cell = (v) => Math.floor(v / 32);
  const at = (x, y) => { g.x = x; g.y = y; H._t2182Wake(x, y); };
  async function ask(kind) {
    H._t2262Last.delete(g.playerId + '|' + kind);
    const n0 = got.length; H._t2262Ask(g, { kind });
    for (let i = 0; i < 400000 && H._t2262Q.length; i++) H._t2262Tick(5);
    const a = got.slice(n0).filter((m) => m.type === 'reach_hint'); return a.length ? a[a.length - 1] : null;
  }
  try {
    for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
    const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
    for (const v of all) { const sh = SV.shelterOf(v.id); H._t2182Wake(sh.x, sh.y); }
    H.players.set('sess-' + g.playerId, g);
    out.farMonth = !!H._t2261Off({ type: 'berry_bush' });
    for (const v of all) {
      const sh = SV.shelterOf(v.id); at(sh.x, sh.y); g.inventory = {}; H._t2315Hold.delete(g.playerId + '|reed');
      const A = await ask('reed');
      const row = { name: v.name, ok: !!(A && A.ok), far: !!(A && A.far), steps: A && A.steps };
      if (A && A.ok && A.far) {
        const h0 = H._t2315Stat.held; const A2 = await ask('reed');   // 같은 자리 다시 — 붙든 길로 답(길 찾기 없이)
        row.held = H._t2315Stat.held > h0 && !!(A2 && A2.ok && A2.far && A2.steps === A.steps && A2.ex === A.ex && A2.ey === A.ey);
        //   걸음 끝 칸에 서서 다시 물음(청크가 켜진 뒤 같은 칸이 나올 때까지 다섯 번 — T2304 하네스와 같은 걸음)
        let B = A; for (let k = 0; k < 5; k++) { at(B.ex, B.ey); const N = await ask('reed'); if (!(N && N.ok)) { B = N; break; } const same = cell(N.ex) === cell(g.x) && cell(N.ey) === cell(g.y); B = N; if (same) break; }
        row.near2 = !!(B && B.ok && !B.far);
        if (B && B.ok) { at(B.ex, B.ey); const n0 = +(g.inventory.fiber || 0), m0 = got.length; g._forageAt = 0; g.thirst = 100; H.tryGather(g); row.got = +(g.inventory.fiber || 0) - n0;
          if (!(row.got >= 1)) row.why = got.slice(m0).filter((m) => m.type === 'notice').map((m) => m.text).slice(-1)[0] || Object.keys(g.inventory).join(',') || '빈손'; }
      }
      out.reed.push(row);
    }
    out.stat = H._t2315Stat;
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
  const CELL = 32, me = { x: 100.5 * CELL, y: 100.5 * CELL };
  const FX = { berry: { hunger: 6, thirst: 4 }, grilled_fish_crucian: { hunger: 9, thirst: 0 } };
  const BARE = { berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'] };
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 } };
  vm.createContext(Cx);
  vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' });
  vm.runInContext(VVJ, Cx);
  vm.runInContext(rd('public/water-e.js'), Cx, { filename: 'public/water-e.js' });
  Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false;
  const ko = { berry: '열매', berry_bush: '덤불', twig: '잔가지', fiber: '풀', crude_rod: '막대 낚싯대', ore_gold: '금 광석', grilled_fish_crucian: '구운 붕어' };
  const RH = (ans) => (k, it) => (ans[k] === undefined ? (k === 'ores' ? { ok: false, item: it, list: {} } : null) : ans[k]);
  const ROD = { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } };
  //   T2316 ⓑ 판 어촌1 7.5분 자리 — 촌장 첫 부탁(금 광석 1)을 받았고 · 낚아 구운 붕어를 가방에 넣음 · 배고픔 무들 1
  //   ★[T2414] 빈터는 이미 받음(own) — 여기서 재는 것은 부탁 칸 ↔ 먹기 칸이다. 빈터 없는 손님의 광석뿐인 부탁은 문 여는 길(그 안의 먹기)로 바뀌어 미끼가 안 문다
  const base = (extra) => Object.assign({ state: { vid: 1, own: { need: 5 } }, greet: { vid: 1, lines: ['', '', '금 광석 하나만 구해 오게'], quest: { item: 'ore_gold', remain: 1 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null,
    itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, toolCfg: { bare: BARE }, bodyNeed: { thirst: 0, hunger: 1, cold: 0 }, bag: { grilled_fish_crucian: 1 },
    nearRes: () => null, boardFood: () => null, recipes: ROD, cookRecipes: {}, tools: [{ id: 'r1', type: 'crude_rod', d: 10 }], held: 'r1', fishWater: () => null, winterOff: true, reach: RH({ food: { ok: false } }) }, extra || {});
  const plan = (I) => { Cx.__I = I; return JSON.parse(JSON.stringify(vm.runInContext('onbNextPlan(__I)', Cx))); };
  const txt = (p) => (p ? (p.guide || []).map((x) => (x && x.k ? `[${x.k}]` : x)).join('') : '(칸 없음)');
  const r = {};
  const P = (name, I) => { const p = plan(I); r[name] = { t: txt(p), stage: p && p.stage, food: p && p.food, btn: p && p.btn, item: p && p.item }; return r[name]; };
  P('win', base());
  P('offKnob', base({ winterOff: false }));
  P('hunger0', base({ bodyNeed: { thirst: 0, hunger: 0, cold: 0 } }));
  return r;
}
const LSRC = fs.readFileSync(LFILE, 'utf8');
console.log('\n=== 켠 겨울 — 풀 먼 찾기 · 가방에 먹을 것이 있으면 부탁 말보다 먹기 (T2317) ===');
const CR = clientRun(LSRC);
ok(CR.win.stage === 'eat' && CR.win.food === 'grilled_fish_crucian' && /구운 붕어/.test(CR.win.t) && CR.win.t.indexOf('부탁') < 0, '④ 켬 · 철 밖 · 배고픔 1 · 가방에 구운 것 → 부탁 칸 대신 가방 먹기 칸', `${CR.win.item} · ${CR.win.t}`);
const isQ = (x) => x && x.stage !== 'eat' && /금 광석/.test(x.item || '');
ok(CR.offKnob.t === CR.win.t && isQ(CR.hunger0), '⑤ 배고픔 0 → 부탁 칸 그대로 · 끔(철 안)도 배고픔 1 이면 같은 먹기 칸(T2383)', `${CR.offKnob.item} · ${CR.hunger0.item}`);
const CB = clientRun(LSRC.split(CBAIT[0]).join(CBAIT[1]));
ok(LB.count(LSRC, CBAIT[0]) === 1 && CB.win.stage !== 'eat', '미끼 ㉡ 클라 가방 먹기 줄을 뺌 → ④ 빨강 — 바꾼 자리 1곳', `${LB.count(LSRC, CBAIT[0])} · ${CB.win.t.slice(0, 60)}`);

// ── 가. 서버(존 아이) ──
function run(arm) {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
  const line = String(r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).pop();
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc=${r.status} ${String(r.stderr || '').slice(-300)}` }; }
}
const SRC = fs.readFileSync(ZFILE, 'utf8');
const ARMS = process.env.T2317_ARMS ? process.env.T2317_ARMS.split(',') : ['on', 'off', 'b1'];
const O = {}; for (const a of ARMS) O[a] = run(a);
if (process.env.T2317_DUMP) fs.writeFileSync(process.env.T2317_DUMP, JSON.stringify(O, null, 1));
const R = O.on || {}, F = O.off || {};
ok(ARMS.every((a) => O[a] && !O[a].err), '[전제] 아이가 다 돌았다', ARMS.filter((a) => O[a] && O[a].err).map((a) => a + ': ' + O[a].err).join(' | '));
ok(R.farMonth && (R.reed || []).length >= 40, '[전제] 새 세계는 철 밖 달 · 쉼터 마을 40 넘음', `${R.farMonth} · ${(R.reed || []).length}`);
const sum = (o) => { const x = (o && o.reed) || []; const f = x.filter((r) => r.far); return { n: x.length, near: x.filter((r) => r.ok && !r.far).length, far: f.length, none: x.filter((r) => !r.ok).length, minFar: Math.min(...f.map((r) => r.steps), 9999), held: f.filter((r) => r.held).length, near2: f.filter((r) => r.near2).length, got: f.filter((r) => r.got >= 1).length, bad: f.filter((r) => !(r.held && r.near2 && r.got >= 1)).slice(0, 3) }; };
const S = sum(R), SF = sum(F);
ok(S.far >= 3 && S.minFar > 155 && S.none === 0, '① 켬: 155걸음 안에 갈대 물가가 없는 마을 → 먼 찾기 답(155걸음 넘음) · 없음 0', JSON.stringify(S));
ok(S.far >= 3 && S.held === S.far, '① 켬: 같은 자리 다시 물음 → 붙든 길로 같은 답(길 찾기 없이)', JSON.stringify(S));
ok(S.far >= 3 && S.near2 === S.far && S.got === S.far, '② 켬: 걸음 끝 칸에서 다시 물으면 155걸음 안 답 · 맨손 E → 풀 +1(전부)', JSON.stringify(S));
ok(SF.n >= 40 && SF.far === 0 && SF.none >= 3, '③ 끔: reed 먼 답 0 — 종전("없음" 그대로)', JSON.stringify(SF));
console.log('\n미끼');
if (O.b1) ok(LB.count(SRC, BAITS.b1[0][0]) === 1 && !O.b1.err && !(sum(O.b1).far >= 3 && sum(O.b1).none === 0), '미끼 ㉠ 먼 찾기 갈래에서 풀을 뺌 → ① 빨강 — 바꾼 자리 1곳', `${LB.count(SRC, BAITS.b1[0][0])} · ${JSON.stringify(sum(O.b1)).slice(0, 120)}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
