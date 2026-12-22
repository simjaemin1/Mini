#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T2146] 미끼 둘(땅 안 것이 더 가까움 · 땅 밖에 보이는 것 없음 — 미끼 판정 줄 2개 · 바꾼 자리 각 1)
// === scripts/test-t2146-land-pick.js — T2146 「지금 할 일」 칸이 줍기 · 베기 자리를 마을 땅 밖 것부터 고른다 ===
//
// ★재는 것 — 제품 파일 원문(`public/client/70-lobby.js` 통째 · `public/dir-word.js`)을 vm 에 올려 진짜 `onbNearRes` · `onbNextPlan` 을 부른다.
//   마을 땅 = 클라가 받는 마을 가운데 칸(`simVillages[].cx · cy`)과 땅 반경(`tr` px · 영토 링 그림과 같은 원)뿐 — 서버 땅 칸(`villageOfCell`)은 클라에 없다.
//   ① 땅 안 것이 더 가까워도 땅 밖에 보이는 것을 고른다 ② 다 땅 안이면 목표 없음 · "마을 땅 안에 있습니다. 마을 땅 밖으로 <방위>으로 조금 걸어 보십시오."
//      (방위 = 그 마을 가운데의 반대쪽 · T1204 방위 낱말) ③ 내가 든 마을(`onbJoin.member`)의 땅은 남의 땅이 아니다 ④ 나무 베기 칸도 같다
//   표(서버 · 레시피)는 T2138 하네스의 자식 판(진짜 zone `__testBind`)에서 받는다.
// 실행: node scripts/test-t2146-land-pick.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const S0 = JSON.parse(execFileSync(process.execPath, [path.join(__dirname, 'test-t2138-fire-steps.js')], { env: Object.assign({}, process.env, { T2138_CHILD: '1', T2138_MUT: '' }), encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split('\n').pop());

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
const KO = { pebble: '자갈', twig: '잔가지', fiber: '풀', wood: '통나무', crude_axe: '조잡한 돌도끼', berry_bush: '덤불', rock: '바위', tree: '나무' };
const CELL = 32;
const VIL = { id: 1, name: '광산1', cx: 100, cy: 100, tr: 640 };   // 가운데 (3216, 3216) px · 땅 반경 640 px
const VC = { x: (VIL.cx + 1 / 2) * CELL, y: (VIL.cy + 1 / 2) * CELL };
const ME = { x: VC.x + 200, y: VC.y };   // 땅 안 · 가운데에서 동쪽
const flat = (p) => (p ? p.guide.map((x) => (x && x.k != null) ? `[${x.k}]` : x).join('') : '');
const ST = { vid: 1, firstItem: null, firstDone: false, contrib: 0, need: 3, lotOk: false, lot: null, day: { day: 1, deliv: 0, fish: 0 } };
const GREET = { vid: 1, lines: ['낯선 얼굴이군. 어디서 왔나.', '지금은 급한 일이 없네. 모닥불 곁에서 쉬게.'], quest: null };

function run(src) {
  const C = load(src);
  C.CL_BUILDING_SIZE = CELL; C.isTerrainBlockedAtAbs = () => false; C.myAbsPredicted = { x: ME.x, y: ME.y };
  const conn = (res, vils) => ({ meta: { worldOffsetX: 0, worldOffsetY: 0 }, simVillages: vils || [VIL], resources: new Map(res.map((r, i) => [i + 1, Object.assign({ hp: 5, r: 10 }, r)])) });
  const near = (c, types) => { C.__c = c; C.__t = types; return vm.runInContext('onbNearRes(__c, __t)', C); };
  const plan = (c, o) => {
    C.__c = c;
    const I = Object.assign({ state: ST, arrive: null, greet: GREET, nearVid: 1, me: ME, off: { x: 0, y: 0 }, anchor: (v) => (v === 1 ? { x: VC.x, y: VC.y, name: VIL.name } : null), itemKo: (k) => KO[k] || k,
      words: DW.dirWord, wordsCell: CELL, wordsNear: 10, toolCfg: S0.cfg, recipes: S0.recipes, bldRecipes: S0.bld, bag: {}, tools: [], held: null, slotted: () => false,
      fireCfg: null, myFire: null, nearRes: (types) => near(c, types) }, o || {});
    C.__I = I;
    return vm.runInContext('onbNextPlan(__I)', C);
  };
  const r = {}, txt = {};
  const IN_BUSH = { type: 'berry_bush', x: ME.x + 100, y: ME.y }, OUT_BUSH = { type: 'berry_bush', x: VC.x, y: VC.y + 900 };
  // ① 땅 안 덤불이 100 px · 땅 밖 덤불이 약 920 px — 땅 밖을 고른다
  const c1 = conn([IN_BUSH, OUT_BUSH]);
  const a = near(c1, ['berry_bush']);
  r.out = !!a && a.x === OUT_BUSH.x && a.y === OUT_BUSH.y && !a.land && !a.cut;
  const p1 = plan(c1); txt.out = flat(p1);
  r.outPlan = !!p1 && !!p1.target && p1.target.x === OUT_BUSH.x && p1.target.y === OUT_BUSH.y && /^덤불은 /.test(txt.out);
  txt.a = JSON.stringify(a && { x: a.x, y: a.y, land: !!a.land });
  // ② 다 땅 안 — 목표 없음 · 땅 밖으로(가운데 반대쪽 = 동쪽 낱말)
  const c2 = conn([IN_BUSH, { type: 'rock', x: ME.x - 50, y: ME.y + 30 }]);
  const b = near(c2, ['berry_bush']);
  r.inOnly = !!b && !!b.land && b.land.vid === 1;
  const p2 = plan(c2); txt.inOnly = flat(p2);
  const away = DW.dirWord(ME.x - VC.x, ME.y - VC.y);
  r.inPlan = !!p2 && p2.target == null && new RegExp(`보이는 (덤불|바위)는 마을 땅 안에 있습니다\\. 마을 땅 밖으로 ${away}으로 조금 걸어 보십시오\\.`).test(txt.inOnly) && !/쪽으로 \d+걸음/.test(txt.inOnly);
  // ③ 내가 든 마을의 땅 — 남의 땅 아님(가까운 것)
  vm.runInContext("onbJoin = { member: { vid: 1, name: '광산1' }, offer: null }", C);
  const m = near(c1, ['berry_bush']);
  r.member = !!m && m.x === IN_BUSH.x && !m.land;
  vm.runInContext('onbJoin = null', C);
  // ④ 나무 베기 — 도끼를 들었고 나무가 다 땅 안
  const c4 = conn([{ type: 'tree', x: ME.x + 60, y: ME.y - 60 }]);
  const p4 = plan(c4, { tools: [{ id: 'a1', type: 'crude_axe', d: 10 }], held: 'a1' }); txt.tree = flat(p4);
  r.tree = !!p4 && p4.target == null && /보이는 나무는 마을 땅 안에 있습니다\. 마을 땅 밖으로 .+으로 조금 걸어 보십시오\./.test(txt.tree);
  // ⑤ 다른 마을 땅도 남의 땅 · 땅이 없는 마을(tr 0)은 땅 없음
  const c5 = conn([{ type: 'rock', x: 9000, y: 9000 }], [VIL, { id: 2, name: '어촌1', cx: 280, cy: 280, tr: 300 }]);
  const e = near(c5, ['rock']);
  const c6 = conn([{ type: 'rock', x: 9000, y: 9000 }], [VIL, { id: 2, name: '어촌1', cx: 280, cy: 280, tr: 0 }]);
  const f = near(c6, ['rock']);
  r.other = !!e && !!e.land && e.land.vid === 2 && !!f && !f.land;
  return { r, txt };
}
console.log('\n① ~ ⑤ 칸이 고르는 줍기 · 베기 자리(제품 `onbNearRes` · `onbNextPlan`)');
const LOB = rd('public/client/70-lobby.js');
const R0 = run(LOB);
ok(R0.r.out, '★땅 안 덤불(100 px)보다 땅 밖 덤불(약 920 px)을 고른다', R0.txt.a);
ok(R0.r.outPlan, '★칸 목표 · 글이 땅 밖 덤불', R0.txt.out.slice(0, 40));
ok(R0.r.inOnly, '보이는 것이 다 땅 안이면 `land` 표(그 마을)를 단 채 돌려준다');
ok(R0.r.inPlan, '★다 땅 안 — 목표 없음 · "마을 땅 밖으로 <가운데 반대쪽>으로 조금 걸어 보십시오."(지어낸 자리 0)', R0.txt.inOnly.slice(-70));
ok(R0.r.member, '내가 든 마을의 땅은 남의 땅이 아니다(가장 가까운 것)');
ok(R0.r.tree, '★나무 베기 칸도 같다(다 땅 안 → 땅 밖으로)', R0.txt.tree.slice(-60));
ok(R0.r.other, '다른 마을 땅도 남의 땅 · 땅 반경이 없는 마을은 땅 없음');
{
  const a = 'if (L) { t.land = L; continue; }', b = 'if (L) t.land = L;';   // [T2331] 고르는 고리가 가까운 것부터 하나씩으로 바뀜 — 땅 밖 거르기 = 이 `continue`
  const n = LOB.split(a).length - 1;
  const R1 = run(LOB.split(a).join(b));
  ok(n === 1 && !R1.r.out && !R1.r.outPlan, '★미끼 ① 땅 안 것이 더 가까움 — 땅 밖 거르기를 걷으면(바꾼 자리 1) 땅 안 덤불을 가리켜 빨강', `바꾼 자리 ${n} · ${R1.txt.a}`);
}
{
  const a = '  return land ? `보이는 ${noun}', b = '  return false ? `보이는 ${noun}';   // ★[T2173] 말 정본이 `onbLookTxt` 로 옮김(불 걸음 · 도구 칸 한 몸)
  const n = LOB.split(a).length - 1;
  const R2 = run(LOB.split(a).join(b));
  ok(n === 1 && !R2.r.inPlan && !R2.r.tree, '★미끼 ② 땅 밖에 보이는 것 없음 — 땅 밖으로 가라는 말을 걷으면(바꾼 자리 1) 빨강', `바꾼 자리 ${n} · ${R2.txt.inOnly.slice(-40)}`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
