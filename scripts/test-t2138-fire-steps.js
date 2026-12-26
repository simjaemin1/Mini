#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 4   ← [T2138] 미끼 셋(쉬어 가기 갈래의 불 걸음 · 방위 이름 · welcome 맨손 출처 칸) + [T2262] 서버 답 문장 줄 — 미끼 판정 줄 4개 · 바꾼 자리 각 1
// === scripts/test-t2138-fire-steps.js — T2138 「지금 할 일」 칸이 급한 일이 없을 때 불 하나를 피우는 걸음을 말한다 ===
//
// ★재는 것 — 제품 파일 원문(`public/client/70-lobby.js` 통째 · `public/dir-word.js`)을 vm 에 올려 진짜 `onbNextPlan` 을 부른다 · 서버 표는 자식 판(진짜 zone `__testBind`):
//   ① 서버 — welcome `nextTool.bare`(맨손 E 로 얻는 재료 → 그것을 주는 자연물) = 정본과 같음:
//      문 없는 자연물은 `lootOfResource` 키 그대로 · 문 걸린 바위는 곁 땅 줍기(`Forage.sourceAt` · ③′ rockNear)가 주는 것 · 덤불을 맨손으로 치면 실제로 잔가지 · 풀이 짐에 든다
//   ② 칸 — 가진 것에 따라 한 칸씩 바뀐다(빈손 → 돌도끼 재료 · 어디서 · 방위 · 걸음 / 재료 다 → 제작 [K] / 도끼 가짐 → 손에 들기 / 든 도끼 → 나무 곁 [E] /
//      통나무 3 → [J] / 내 모닥불 → 불 곁 · 땔감 넣기 · 다시 붙이기) · 안 보이면 지어낸 쪽 대신 "둘레에 보이는 ○○가 없습니다" · 의뢰가 있으면 의뢰가 먼저(종전)
//   ③ 시작 마을을 안 고르고 들어온 새 손님 — 스폰 · 서버 상태는 그대로 · 칸의 \"집\"만 인사한 마을 · 가장 가까운 마을(`onbGuessState`)
// 실행: node scripts/test-t2138-fire-steps.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Module = require('module');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// ── 자식 — 진짜 zone 표(welcome `nextTool` · 레시피 · 건축 레시피) + 정본 맞댐 재료 ──────────────────────────
if (process.env.T2138_CHILD === '1') {
  const TMP = `/tmp/test-t2138-${process.pid}.db`;
  for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(42300));
  process.env.DB_PATH = TMP;
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  process.env.LATENCY_MS = '0'; process.env.FISH_TICK_MS = '999000';
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  let Zone;
  const fn = path.join(ROOT, 'server', 'zone.js');
  if (process.env.T2138_MUT) {   // 미끼 — 바꾼 글자를 같은 파일 이름으로 올린다(상대 require 그대로)
    const src = fs.readFileSync(fn, 'utf8'), a = process.env.T2138_MUT.split('\u0001');
    const n = src.split(a[0]).length - 1;
    const mod = new Module(fn, null); mod.filename = fn; mod.paths = Module._nodeModulePaths(path.dirname(fn));
    mod._compile(src.split(a[0]).join(a[1] || ''), fn);
    Zone = mod.exports; Zone.__swapN = n;
  } else Zone = require(fn);
  const H = Zone.__testBind();
  const cfg = H._t1120Cfg();
  const IL = require(path.join(ROOT, 'server', 'itemlabel.js'));
  const F = require(path.join(ROOT, 'server', 'forage.js'));
  // 정본 맞댐 — 자연물 종류마다 맨손 E 가 주는 것(문 없음 = 전리품 키 · 문 걸린 바위 = 곁 땅 줍기)
  const canon = {};
  for (const t of Object.keys(IL.RESOURCE_VERBS)) {
    let loot = []; try { loot = Object.keys(H.lootOfResource({ type: t, x: 0, y: 0 }, { anySeason: true }) || {}); } catch (e) { loot = []; }
    //   문 걸림 = 문 걸린 자연물(`via` 의 res — 나무 · 바위 · 광맥 · 운석)과 같은 동사 이름(`RESOURCE_VERBS` — 묘목 = 벌목)
    const gated = !!(cfg.gate && Object.values(cfg.via || {}).some((v) => IL.RESOURCE_VERBS[v.res] === IL.RESOURCE_VERBS[t]));
    canon[t] = { gated, loot, near: (gated && t === 'rock') ? (F.sourceAt(0, 0, { forestMult: () => 0, isRock: () => false, isWater: () => false, rockNear: () => true }) || {}).kind || null : null };
  }
  // 실제 맨손 덤불 — 짐에 든 것
  let bush = null;
  {
    const CH = require(path.join(ROOT, 'server', 'chunk.js'));
    const ZB = require(path.join(ROOT, 'server', 'zone-config.js')).ZONES.hanbando.biome;
    let r = null;
    for (let k = 0; k < 80 && !r; k++) for (const x of (CH.generateChunkResources('hanbando', ZB, k, k, CH.CHUNK_SIZE, new Set(), 0) || [])) if (x.type === 'berry_bush' && x.hp > 0) { r = x; break; }
    if (r) {
      if (!H.resources.has(r.id)) H.resources.set(r.id, r);
      const ws = { readyState: 1, send: () => {} };
      const p = { pid: 't2138p', playerId: 't2138_1', name: '빈손', ws, x: r.x + 10, y: r.y, floor: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {},
        equipped: null, hotkey1: null, tribeId: null, hunger: 100, thirst: 100, oreCarry: {}, oreLedger: {}, craftSkill: {}, lastAttackAt: 0, lastRangedAt: 0, vp: 0, isDown: false, persistent: false };
      for (let i = 0; i < 12 && !(p.inventory.twig > 0); i++) { r.hp = Math.max(r.hp, 1); try { H.gatherResource(p, r); } catch (e) {} p.lastGatherAt = 0; p._lastGather = 0; }
      bush = Object.assign({}, p.inventory);
    }
  }
  const camp = Object.keys(H.BUILDING_RECIPES || {}).find((k) => H.BUILDING_RECIPES[k] && H.BUILDING_RECIPES[k]._buildType === 'campfire');
  _l(JSON.stringify({ cfg, canon, bush, swapN: Zone.__swapN == null ? null : Zone.__swapN,
    recipes: { crude_axe: H.RECIPES.crude_axe, crude_pick: H.RECIPES.crude_pick }, bld: camp ? { [camp]: H.BUILDING_RECIPES[camp] } : {} }));
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const sec = (t) => console.log('\n' + t);
const child = (mut) => JSON.parse(execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2138_CHILD: '1', T2138_MUT: mut || '' }), encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split('\n').pop());

// ── ① 서버 표 = 정본 ─────────────────────────────────────────────────────────────
function serverChecks(S) {
  const r = {};
  const bare = (S.cfg && S.cfg.bare) || null;
  r.has = !!bare;
  const want = {};
  for (const [t, c] of Object.entries(S.canon)) {
    const ks = c.gated ? (c.near ? [c.near] : []) : c.loot;
    for (const k of ks) (want[k] || (want[k] = [])).push(t);
  }
  const norm = (o) => JSON.stringify(Object.keys(o || {}).sort().map((k) => [k, (o[k] || []).slice().sort()]));
  r.same = !!bare && norm(bare) === norm(want);
  r.pebbleRock = !!bare && (bare.pebble || []).indexOf('rock') >= 0;
  r.twigBush = !!bare && (bare.twig || []).indexOf('berry_bush') >= 0 && (bare.fiber || []).indexOf('berry_bush') >= 0;
  r.bushReal = !!(S.bush && S.bush.twig > 0 && S.bush.fiber > 0);
  r.detail = { bare, want: JSON.parse(norm(want)) };
  return r;
}
sec('① 서버 — welcome `nextTool.bare` = 정본(전리품 · 곁 땅 줍기) · 실제 맨손 덤불');
const S0 = child('');
const R0 = serverChecks(S0);
ok(R0.has, 'welcome `nextTool` 에 `bare` 칸이 선다', JSON.stringify(S0.cfg.bare));
ok(R0.same, '★`bare` = 정본에서 다시 뽑은 것(문 없는 자연물 = `lootOfResource` 키 · 문 걸린 바위 = `Forage.sourceAt` 곁 땅) — 손으로 적은 표 0', JSON.stringify(R0.detail.want));
ok(R0.pebbleRock && R0.twigBush, '[전제] 돌도끼 재료 셋의 출처가 다 있다 — 자갈 ← 바위 · 잔가지 · 풀 ← 덤불');
ok(R0.bushReal, '실제 — 덤불 곁 맨손 E(`gatherResource`)가 잔가지 · 풀을 짐에 넣는다', JSON.stringify(S0.bush));
{
  const S1 = child(['if (s && s.kind) addBare(s.kind, t);', ''].join('\u0001'));
  const R1 = serverChecks(S1);
  ok(S1.swapN === 1 && !R1.same && !R1.pebbleRock, '★미끼 ③ — 곁 땅 줍기 한 줄을 걷으면(바꾼 자리 1) 정본 맞댐이 빨강 · 자갈 출처 0', `바꾼 자리 ${S1.swapN} · same ${R1.same}`);
}

// ── ② 칸 — 가진 것마다 한 칸 ───────────────────────────────────────────────────────
function fakeDom() {
  const byId = new Map();
  const mk = (tag) => {
    const el = { tagName: tag, id: '', className: '', style: {}, dataset: {}, children: [], textContent: '', _html: '',
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      appendChild(c) { this.children.push(c); if (c.id) byId.set(c.id, c); return c; }, addEventListener() {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [] };
    Object.defineProperty(el, 'innerHTML', { get() { return el._html; }, set(v) { el._html = String(v); } });
    return el;
  };
  const doc = { getElementById: (id) => byId.get(id) || null, createElement: (t) => mk(t), body: null };
  doc.body = mk('body');
  const game = mk('div'); game.id = 'game'; byId.set('game', game);
  return doc;
}
function load(lobbySrc) {
  const ctx = { console, Math, JSON, Map, Set, Array, Object, String, Number, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900,
    uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', evNearVid: null, myAbsPredicted: { x: 0, y: 0 } };
  vm.createContext(ctx);
  vm.runInContext(rd('public/dir-word.js'), ctx, { filename: 'public/dir-word.js' });
  { const vv = rd('public/client/52-v-village-view.js'), i0 = vv.indexOf('function vvJosa('), i1 = vv.indexOf('\n}\n', i0); vm.runInContext(vv.slice(i0, i1 + 3), ctx); }
  vm.runInContext(lobbySrc, ctx, { filename: 'public/client/70-lobby.js' });
  return ctx;
}
const DW = require(path.join(ROOT, 'public', 'dir-word.js'));
const KO = { pebble: '자갈', twig: '잔가지', fiber: '풀', wood: '통나무', crude_axe: '조잡한 돌도끼', crude_pick: '조잡한 돌괭이', berry_bush: '덤불', rock: '바위', tree: '나무', berry: '열매', charcoal: '숯' };
const OFF = { x: 409984, y: 0 };
const HOME = { x: OFF.x + 2120 * 32 + 16, y: 2117 * 32 + 16, name: '광산1' };
const ME = { x: HOME.x + 40, y: HOME.y + 40 };
const BUSH = { x: ME.x + 300, y: ME.y - 300, type: 'berry_bush' }, TREE = { x: ME.x - 500, y: ME.y + 20, type: 'tree' }, ROCK = { x: ME.x + 900, y: ME.y + 900, type: 'rock' };
const at = (o) => Object.assign({ d: Math.hypot(o.x - ME.x, o.y - ME.y) }, o);
const ST = { vid: 1, firstItem: null, firstDone: false, contrib: 0, need: 3, lotOk: false, lot: { x: 66000, y: 67000, r: 320 }, day: { day: 1, deliv: 0, fish: 0 } };
const GREET = { vid: 1, lines: ['낯선 얼굴이군. 어디서 왔나.', '지금은 급한 일이 없네. 모닥불 곁에서 쉬게.'], quest: null };
const flat = (p) => (p ? p.guide.map((x) => (x && x.k != null) ? `[${x.k}]` : x).join('') : '');
const words = (t) => { const dx = t.x - ME.x, dy = t.y - ME.y; return `${DW.dirWord(dx, dy)}으로 ${Math.round(Math.hypot(dx, dy) / 32)}걸음`; };
function clientChecks(src) {
  const C = load(src);
  const plan = (o) => {
    const I = Object.assign({ state: ST, arrive: null, greet: GREET, nearVid: 1, me: ME, off: OFF, anchor: (v) => (v === 1 ? HOME : null), itemKo: (k) => KO[k] || k,
      words: DW.dirWord, wordsCell: 32, wordsNear: 10, toolCfg: S0.cfg, recipes: S0.recipes, bldRecipes: S0.bld, bag: {}, tools: [], held: null, slotted: () => false,
      fireCfg: null, myFire: null, nearRes: (types) => [BUSH, TREE, ROCK].filter((r) => types.indexOf(r.type) >= 0).map(at).sort((a, b) => a.d - b.d)[0] || null }, o || {});
    C.__I = I;
    return vm.runInContext('onbNextPlan(__I)', C);
  };
  const r = {}, txt = {};
  let p;
  p = plan(); txt.empty = flat(p);
  r.empty = !!p && p.item === '조잡한 돌도끼 만들기' && /^덤불은 /.test(txt.empty) && txt.empty.indexOf(words(BUSH)) >= 0 && /잔가지는 덤불 곁에서 \[E\] 키로 얻습니다/.test(txt.empty)
    && /모닥불에 통나무 3개가 듭니다/.test(txt.empty) && /자갈 2개, 잔가지 1개, 풀 2개/.test(txt.empty) && !!p.target && p.target.x === BUSH.x;
  p = plan({ nearRes: () => null }); txt.blind = flat(p);
  r.blind = !!p && p.target == null && /자갈은 바위 곁에서 \[E\] 키로 얻습니다\. 둘레에 보이는 바위가 없습니다\. 조금 걸어 보십시오\./.test(txt.blind) && !/쪽으로 \d+걸음/.test(txt.blind);
  p = plan({ bag: { twig: 1, fiber: 2 } }); txt.peb = flat(p);
  r.peb = !!p && /^바위는 /.test(txt.peb) && /자갈은 바위 곁에서/.test(txt.peb) && p.target && p.target.x === ROCK.x;
  {   // 물 건너 — 가장 가까운 바위가 곧게 못 닿으면(cut) 멀어도 닿는 덤불이 먼저 · 다 건너면 그 말
    const nr = (cutT) => (types) => [BUSH, TREE, ROCK].filter((r) => types.indexOf(r.type) >= 0).map((r) => Object.assign(at(r), cutT.indexOf(r.type) >= 0 ? { cut: true } : {}))
      .sort((a, b) => (!!a.cut - !!b.cut) || (a.d - b.d))[0] || null;
    const NEAR_ROCK = Object.assign({}, ROCK, { x: ME.x + 100, y: ME.y });
    const nr2 = (types) => { const o = nr(['rock'])(types); return o && o.type === 'rock' ? Object.assign(at(NEAR_ROCK), { cut: true }) : o; };
    p = plan({ nearRes: nr2 }); txt.cut1 = flat(p);
    r.cut1 = !!p && /^덤불은 /.test(txt.cut1) && p.target && p.target.x === BUSH.x;
    p = plan({ nearRes: nr(['rock', 'berry_bush']) }); txt.cut2 = flat(p);
    r.cut2 = !!p && p.target == null && /물이나 바위 건너에 있어 곧게 걸어 닿지 않습니다\. 조금 걸어 보십시오\./.test(txt.cut2);
    p = plan({ nearRes: nr(['tree']), tools: [{ id: 'a1', type: 'crude_axe', d: 10 }], held: 'a1' }); txt.cut3 = flat(p);
    r.cut3 = !!p && p.target == null && /보이는 나무는 물이나 바위 건너에/.test(txt.cut3);
    //   ★[T2262] 바위 cut · 없음 자리 — 서버 칸 물음 답(걸어서 닿는 바위 쪽 · 걸음 · 돌아감)이 있으면 그 말 · 없다고 왔으면 종전 글 · 나무 답이 아직 없으면 나무도 종전 글(T2365)
    const asked = [];
    const RH = (ans) => (k, it) => { asked.push(k); return k === 'rock' ? ans : k === 'ores' ? { ok: false, item: it, list: {} } : null; };
    p = plan({ bag: { twig: 1, fiber: 2 }, nearRes: nr(['rock', 'berry_bush']), reach: RH({ ok: true, dir: '남쪽', steps: 38, around: true }) }); txt.reach1 = flat(p);
    p = plan({ nearRes: () => null, reach: RH({ ok: true, dir: '해 뜨는 쪽', steps: 12, around: false }) }); txt.reach2 = flat(p);
    p = plan({ bag: { twig: 1, fiber: 2 }, nearRes: nr(['rock', 'berry_bush']), reach: RH({ ok: false }) }); txt.reach3 = flat(p);
    const n0 = asked.length;
    p = plan({ nearRes: nr(['tree']), tools: [{ id: 'a1', type: 'crude_axe', d: 10 }], held: 'a1', reach: RH({ ok: true, dir: '남쪽', steps: 38, around: true }) }); txt.reach4 = flat(p);
    r.reach = /자갈은 바위 곁에서 \[E\] 키로 얻습니다\. 걸어서 닿는 바위는 남쪽으로 돌아 38걸음입니다\./.test(txt.reach1) && !/조금 걸어 보십시오/.test(txt.reach1)
      && /걸어서 닿는 바위는 해 뜨는 쪽으로 12걸음입니다\./.test(txt.reach2) && !/돌아/.test(txt.reach2)
      && /물이나 바위 건너에 있어 곧게 걸어 닿지 않습니다\. 조금 걸어 보십시오\./.test(txt.reach3)
      && /보이는 나무는 물이나 바위 건너에/.test(txt.reach4) && asked.length > n0 && asked.slice(n0).every((k) => k === 'tree') && asked.slice(0, n0).every((k) => k === 'rock' || k === 'tree');   // ★[T2365 ㉮] 나무 걸음은 나무(`tree`)만 묻는다
  }
  p = plan({ bag: { pebble: 2, twig: 1, fiber: 2 } }); txt.craft = flat(p);
  r.craft = !!p && /제작 창에서 조잡한 돌도끼를 만드십시오\. 제작 창은 \[K\] 키로 엽니다/.test(txt.craft);
  p = plan({ tools: [{ id: 'a1', type: 'crude_axe', d: 10 }] }); txt.equip = flat(p);
  r.equip = !!p && /조잡한 돌도끼를 손에 들어야 나무를 벨 수 있습니다/.test(txt.equip);
  p = plan({ tools: [{ id: 'a1', type: 'crude_axe', d: 10 }], held: 'a1', bag: { wood: 1 } }); txt.chop = flat(p);
  r.chop = !!p && p.item === '통나무 모으기' && /^나무는 /.test(txt.chop) && txt.chop.indexOf(words(TREE)) >= 0 && /지금 통나무 1개가 있습니다\. 나무 곁에서 \[E\] 키로 나무를 벨 수 있습니다/.test(txt.chop);
  p = plan({ bag: { wood: 3 } }); txt.j = flat(p);
  r.j = !!p && p.item === '모닥불 피우기' && /\[J\] 키를 누르면 모닥불을 놓습니다/.test(txt.j);
  const MF = { x: ME.x + 20, y: ME.y, lit: true, hrs: 2.46 };
  p = plan({ myFire: MF }); txt.stay = flat(p);
  r.stay = !!p && p.item === '불 곁에서 밤 나기' && /바로 앞입니다/.test(txt.stay);
  p = plan({ myFire: MF, fireCfg: { items: ['wood', 'twig'] } }); txt.feed = flat(p);
  r.feed = !!p && p.item === '밤에 땔감 넣기' && /약 2\.5시간 남았습니다/.test(txt.feed) && /통나무 · 잔가지 같은 타는 것/.test(txt.feed);
  p = plan({ myFire: Object.assign({}, MF, { lit: false }), fireCfg: { items: ['wood'] } }); txt.relit = flat(p);
  r.relit = !!p && p.item === '모닥불 다시 붙이기';
  p = plan({ greet: Object.assign({}, GREET, { quest: { item: 'berry', remain: 3 } }) }); txt.quest = flat(p);
  r.quest = !!p && p.stage === 'quest';
  {   // 제품 `onbNearRes` — 곧게 걸어 닿는가(걸음 예측 술어 `isTerrainBlockedAtAbs`) · 막혔으면 다음 가까운 것 · 다 막혔으면 cut
    const conn = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, resources: new Map([[1, { type: 'rock', x: 1000, y: 700, hp: 5, r: 10 }], [2, { type: 'rock', x: 1500, y: 1000, hp: 5, r: 10 }], [3, { type: 'rock', x: 1010, y: 1010, hp: 0 }]]) };
    C.myAbsPredicted = { x: 1000, y: 1000 };
    C.CL_BUILDING_SIZE = 32; C.isTerrainBlockedAtAbs = (x, y) => y < 900 && y > 800;   // 북쪽 물줄기
    C.__c = conn;
    const a = vm.runInContext("onbNearRes(__c, ['rock'])", C);
    C.isTerrainBlockedAtAbs = (x, y) => (y < 900 && y > 800) || (x > 1200 && x < 1300);
    const b = vm.runInContext("onbNearRes(__c, ['rock'])", C);
    r.near = !!a && a.x === 1500 && !a.cut && !!b && b.x === 1000 && b.cut === true;
    txt.near = JSON.stringify([a, b]);
  }
  {   // 줍기 갈래 알림(바위 곁 맨손 E — "조잡한 돌괭이가 있어야 돌을 캘 수 있습니다", kind 'gather' · 거절 아님)의 막힘은 불 걸음 뒤로 · 거절 막힘은 종전처럼 맨 먼저
    const Q = { verb: 'quarry' }, B = { pebble: 3 };
    const a = plan({ need: Q, needSoft: true, bag: B }), b = plan({ need: Q, needSoft: false, bag: B });
    const c = plan({ need: Q, needSoft: true, bag: B, greet: Object.assign({}, GREET, { quest: { item: 'berry', remain: 3 } }) });
    txt.soft = [a, b, c].map((x) => x && x.item).join(' / ');
    r.soft = !!a && a.item === '조잡한 돌도끼 만들기' && a.fireStep === true && !!b && b.item === '조잡한 돌괭이 만들기' && !!c && c.questStep === true && c.item === '열매 3개 구해 오기';   // ★[T2188] 의뢰 갈래는 부탁 걸음(얻는 길)이 줍기 갈래 막힘보다 앞
  }
  {   // 쉼터가 있는 시작 마을(서버 쉼터 자리 · T1204)은 종전 "쉼터는 n걸음" — 불 걸음은 쉼터 없는 마을에서만
    const SH = { vid: 1, x: HOME.x - OFF.x + 64, y: HOME.y - OFF.y + 64 };
    const a = plan({ state: Object.assign({}, ST, { shelter: SH }) }), b = plan({ state: Object.assign({}, ST, { shelter: Object.assign({}, SH, { vid: 2 }) }) });
    txt.shelter = flat(a);
    r.shelter = !!a && a.item === '쉬어 가기' && /^쉼터/.test(txt.shelter) && !a.fireStep && !!b && b.fireStep === true;
  }
  p = plan({ toolCfg: null }); txt.old = flat(p);
  r.old = !!p && p.item === '쉬어 가기';
  return { r, txt };
}
sec('② 칸 — 가진 것마다 한 칸(제품 `onbNextPlan` · 쉬어 가기 갈래)');
const LOB = rd('public/client/70-lobby.js');
const C0 = clientChecks(LOB);
ok(C0.r.empty, '★빈손 — 돌도끼 재료 · 모닥불 값 · 가장 가까운 출처(덤불)의 방위 · 걸음 · 덤불을 목표로', C0.txt.empty);
ok(C0.r.blind, '★안 보이면 — 지어낸 쪽 0 · "둘레에 보이는 바위가 없습니다. 조금 걸어 보십시오." · 목표 없음', C0.txt.blind);
ok(C0.r.peb, '자갈만 모자람 — 바위 곁 · 바위 방위 · 걸음', C0.txt.peb);
ok(C0.r.cut1, '★물 건너 — 가장 가까운 바위가 곧게 못 닿으면 닿는 덤불을 가리킨다', C0.txt.cut1);
ok(C0.r.cut2 && C0.r.cut3, '★다 물 건너 — 목표 없음 · "물이나 바위 건너에 있어 곧게 걸어 닿지 않습니다. 조금 걸어 보십시오."(재료 · 나무 둘 다)', C0.txt.cut2.slice(-60) + ' / ' + C0.txt.cut3.slice(-60));
ok(C0.r.reach, '★[T2262] 바위 물 건너 · 없음 — 서버 답이 있으면 "걸어서 닿는 바위는 ○으로 (돌아 )n걸음입니다." · 없다고 오면 종전 글 · 나무 칸은 나무를 물음(T2365)', [C0.txt.reach1, C0.txt.reach2, C0.txt.reach3].map((t) => t.slice(-70)).join(' / '));
ok(C0.r.near, '★`onbNearRes` — 물 건너 가까운 바위(300 px)를 건너뛰고 곧게 닿는 바위(500 px) · 다 막히면 가장 가까운 것에 cut · 다 캔 것(hp 0) 0', C0.txt.near);
ok(C0.r.craft, '재료 다 — 제작 창 [K]', C0.txt.craft);
ok(C0.r.equip, '도끼를 가졌는데 안 들었음 — 손에 들기', C0.txt.equip);
ok(C0.r.chop, '★도끼를 들었음 — 나무 곁 [E] · 나무 방위 · 걸음 · 가진 통나무 수', C0.txt.chop);
ok(C0.r.j, '★통나무 3 — [J] 모닥불 놓기', C0.txt.j);
ok(C0.r.stay, '내 모닥불(불 창 없음) — 불 곁에 머물기 · "바로 앞"', C0.txt.stay);
ok(C0.r.feed, '★내 모닥불(불 창 켬) — 꺼질 때까지 시간 · 땔감 넣기 · 넣는 품목(서버 표)', C0.txt.feed);
ok(C0.r.relit, '꺼진 내 모닥불 — 다시 붙이기', C0.txt.relit);
ok(C0.r.quest, '촌장 의뢰가 있으면 의뢰가 먼저(종전 차례)', C0.txt.quest);
ok(C0.r.shelter, '★쉼터가 있는 시작 마을은 종전 "쉼터는 n걸음"(T1204) 그대로 · 다른 마을 쉼터면 불 걸음', C0.txt.shelter);
ok(C0.r.soft, '★줍기 갈래 알림의 막힘(돌괭이)은 불 걸음 뒤로 · 거절 막힘은 종전처럼 맨 먼저 · 의뢰 갈래는 부탁 걸음이 앞(T2188)', C0.txt.soft);
ok(C0.r.old, '도구 문 표가 없는 판(`T1120_NEXT_TOOL=0`) — 종전 "쉬어 가기" 그대로', C0.txt.old);
{
  const a = '      p = shOk ? null : onbFirePlan(I, K);\n      if (p) p.fireStep = true;\n', b = '      p = null;\n';
  const n = LOB.split(a).length - 1;
  const C1 = clientChecks(LOB.split(a).join(b));
  ok(n === 1 && !C1.r.empty && !C1.r.j && C1.r.old, '★미끼 ① — 쉬어 가기 갈래의 불 걸음을 걷으면(바꾼 자리 1) 빈손 · [J] 칸이 빨강(종전 칸만 남음)', `바꾼 자리 ${n} · ${C1.txt.empty.slice(0, 40)}`);
}
{
  const a = "  else if ((p.stage === 'fire' || p.stage === 'tool') && p.noun) noun = p.noun;";
  const n = LOB.split(a).length - 1;
  const C2 = clientChecks(LOB.split(a).join(''));
  ok(n === 1 && !C2.r.empty && !C2.r.chop, '★미끼 ② — 불 걸음 이름 줄을 걷으면(바꾼 자리 1) 방위 글이 마을 이름으로 빠져 빨강', `바꾼 자리 ${n} · ${C2.txt.chop.slice(0, 40)}`);
}
{
  const a = "  if (rt) return rt;\n";
  const n = LOB.split(a).length - 1;
  const C3 = clientChecks(LOB.split(a).join(''));
  ok(n === 1 && !C3.r.reach && C3.r.cut2, '★미끼 ④ [T2262] — 서버 답 문장 줄을 걷으면(바꾼 자리 1) 바위 칸이 종전 "조금 걸어 보십시오"로 빨강', `바꾼 자리 ${n} · ${C3.txt.reach1.slice(-50)}`);
}

// ── ③ 시작 마을을 안 고른 손님 ─────────────────────────────────────────────────────
sec('③ 시작 마을을 안 고른 손님 — 스폰은 종전 그대로 · 칸의 "집" = 인사한 마을 · 아니면 가장 가까운 마을(클라만)');
{
  const C = load(LOB);
  C.CL_BUILDING_SIZE = 32; C.myAbsPredicted = { x: 100 * 32, y: 100 * 32 };
  C.__c = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, simVillages: [{ id: 7, cx: 300, cy: 100 }, { id: 9, cx: 110, cy: 104 }, { id: 4, cx: 90, cy: 160 }] };
  const a = vm.runInContext("onbGuessState(__c, { vid: null, lotOk: false }, null)", C);
  const b = vm.runInContext("onbGuessState(__c, { vid: null }, { vid: 4, lines: [] })", C);
  const c = vm.runInContext("onbGuessState(__c, { vid: 7 }, { vid: 4 })", C);
  const d = vm.runInContext("onbGuessState(__c, null, null)", C);
  ok(a && a.vid === 9 && a.guessed === true && b && b.vid === 4 && c && c.vid === 7 && !c.guessed && d === null,
    '★안 골랐으면 가장 가까운 마을(9) · 인사한 마을이 있으면 그 마을(4) · 골랐으면 그대로(7) · 상태 없으면 없음', JSON.stringify([a, b, c, d]));
  // 그 상태로 칸이 선다 — 마을로 들어가기(가장 가까운 마을 방위 · 걸음)
  C.__I = { state: a, arrive: null, greet: null, nearVid: null, me: C.myAbsPredicted, off: { x: 0, y: 0 }, anchor: (v) => (v === 9 ? { x: 110 * 32 + 16, y: 104 * 32 + 16, name: '임업9' } : null),
    itemKo: (k) => k, words: DW.dirWord, wordsCell: 32, wordsNear: 10 };
  const p = vm.runInContext('onbNextPlan(__I)', C);
  ok(!!p && p.item === '마을로 들어가기' && /^임업9 마을은 .+으로 \d+걸음입니다/.test(flat(p)), '안 고른 손님에게도 칸이 선다 — "○○ 마을은 <방위>으로 n걸음입니다"', flat(p));
  const net = rd('public/client/30-n-net.js');
  ok(!/onbStartVid = onbInfo\.recommend/.test(net) && /onbStartVid: onbGuessState|state: onbGuessState\(c, onbState, onbGreetGot\)/.test(LOB),
    '들어가기(#enter)는 안 건드린다(추천 마을로 보내면 스폰 · 시작 배고픔이 바뀐다) · 칸 입력만 `onbGuessState`');
}

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
