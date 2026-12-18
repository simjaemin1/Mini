#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 4   ← 불 자리를 걷음(at null) · 먼 받기 걸음을 걷음(종전 한 줄) · 거절 기억을 걷음 · 새 시설 쪽지가 거절 기억을 안 거둠 — 미끼 판정 줄 4개 · 바꾼 자리 다 1
// === scripts/test-t2289-collect-walk.js — T2289 「X 받기」 칸이 불에서 멀 때 같은 말을 되풀이하지 않고 그 불로 걷게 한다 ===
//
// ★왜(보고/T2289): 어촌2 60분 손님 판에서 「구운 ○ 받기」가 같은 말 30분 넘게 섰다. 받기 시도 400 가운데 380 이 모닥불 창이 닫힌 채(불에서 105 ~ 1,000 px)였다 —
//   걸어 둔 굽기(`onbCookJob`)의 `at` 이 늘 null 이라, 물 마시기 · 덤불 걸음으로 불을 떠난 뒤의 받기 칸은 목표 없이 "모닥불 창에서 받기를 누르십시오"만 말했다.
//   서버 받기 문(`doCraftCollect` — 시설 반경 + 8 · "모닥불 앞으로 가야 받을 수 있습니다")은 그대로 · 받기 규칙 무변 · 새 수 0.
// ★재는 것 — 제품 파일 원문(`public/client/70-lobby.js` 통째)을 vm 에 올리고 제품 함수(`onbCookJob` · `onbCollectNote` · `onbCollectFacility` · `onbSelfFoodPlan`)를 그대로 부른다.
//   ① 불 자리 = 받은 건물 칸의 그 bid(절대 = 존 원점 + 칸) · 화덕처럼 칸에 없는 시설은 null
//   ② 창의 시설이 그 불이면 near · 아니면 먼 것 · 서버 "앞으로 가야" 거절 뒤엔 먼 것 · 새 시설 쪽지가 오면 다시 창을 믿음
//   ③ 칸: 가깝다 = 종전 「X 받기」(모닥불 창 받기 · [Shift K]) · 멀다 = 「X 받으러 가기」 + 목표 = 그 불 + 까닭 한 줄("불에서 멀어 받을 수 없습니다") · 받기 단추 말 없음
//   ④ 배선: 30-n-net 의 알림 줄이 `onbCollectNote` 를 · 시설 쪽지 줄이 `onbCollectFacility` 를 부른다(글자)
// 실행: node scripts/test-t2289-collect-walk.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LOB = rd('public/client/70-lobby.js');
const NET = rd('public/client/30-n-net.js');
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
const CELL = 32, OX = 40000, OY = 0;
const FIRE = { id: 'b77', type: 'campfire', x: 1000, y: 2000, data: { owner: 'p1' } };
const COOK = { grilled_mackerel: { cost: { fish_mackerel: 1 }, produces: { grilled_mackerel: 1 }, label: '구운 고등어', item: true, forItem: 'fish_mackerel' } };
function fakeDom() {
  const mk = (tag) => ({ tagName: tag, style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, contains: () => false }, appendChild(c) { this.children.push(c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  return { getElementById: () => null, createElement: (t) => mk(t), body: mk('body') };
}
function load(src) {
  const C = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: OX + 1500, y: OY + 2000 } };
  vm.createContext(C);
  vm.runInContext(src, C, { filename: 'public/client/70-lobby.js' });
  vm.runInContext(VVJ, C);
  C.CL_BUILDING_SIZE = CELL; C.cookRecipes = COOK;
  return C;
}
const conn = (withFire) => ({ meta: { worldOffsetX: OX, worldOffsetY: OY }, buildings: new Map(withFire ? [[FIRE.id, FIRE]] : []) });
const queue = (bid) => [{ bid, type: 'campfire', ko: '모닥불', jobs: [{ recipe: 'grilled_mackerel', label: '구운 고등어', done: true, leftMs: 0 }] }];
function job(C, fac, c) { C.myFacility = fac; C.__c = c; const r = vm.runInContext('onbCookJob(__c)', C); return r ? JSON.parse(JSON.stringify(r)) : null; }
const baseI = (cj) => ({ homeOwn: true, cookJob: cj, foodFx: { grilled_mackerel: { hunger: 9 } }, bag: {}, itemKo: (k) => k, cookRecipes: COOK, me: { x: OX + 1500, y: OY + 2000 } });
function plan(C, I) { C.__I = I; const p = vm.runInContext('onbSelfFoodPlan(__I, (k) => ({ k }))', C); return p ? JSON.parse(JSON.stringify(p)) : null; }
const txt = (p) => (p && p.guide ? p.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('') : '');

function rows(src, net) {
  const C = load(src), r = {};
  // ① 불 자리
  const far = job(C, { near: null, queue: queue(FIRE.id) }, conn(true));
  r.at = !!far && !!far.at && far.at.x === OX + FIRE.x && far.at.y === OY + FIRE.y && far.near === false && far.done === true;
  const hearth = job(C, { near: null, queue: queue('hearth:b9:in') }, conn(true));
  r.atNull = !!hearth && hearth.at === null;
  // ② near · 거절 기억 · 새 쪽지
  const nearJ = job(C, { near: { bid: FIRE.id, mine: true }, queue: queue(FIRE.id) }, conn(true));
  r.near = !!nearJ && nearJ.near === true;
  const otherJ = job(C, { near: { bid: 'b99', mine: true }, queue: queue(FIRE.id) }, conn(true));
  r.other = !!otherJ && otherJ.near === false;
  const call = (code) => { try { vm.runInContext(code, C); return true; } catch (e) { return false; } };   // 옛 코드(함수 없음)는 크래시 대신 그 줄 빨강
  const hasNote = call('onbCollectNote("모닥불 앞으로 가야 받을 수 있습니다.")');
  const rej = job(C, { near: { bid: FIRE.id, mine: true }, queue: queue(FIRE.id) }, conn(true));
  call('onbCollectNote("물을 마셨습니다(갈증 +30).")');
  const rej2 = job(C, { near: { bid: FIRE.id, mine: true }, queue: queue(FIRE.id) }, conn(true));
  r.rej = hasNote && !!rej && rej.near === false && !!rej2 && rej2.near === false;   // 딴 알림은 기억을 안 건드림
  const hasFac = call('onbCollectFacility()');
  const fresh = job(C, { near: { bid: FIRE.id, mine: true }, queue: queue(FIRE.id) }, conn(true));
  r.fresh = hasFac && !!fresh && fresh.near === true;
  // ③ 칸
  const pn = plan(C, baseI({ label: '구운 고등어', done: true, near: true, at: { x: OX + FIRE.x, y: OY + FIRE.y } }));
  r.planNear = !!pn && pn.item === '구운 고등어 받기' && pn.target === null && txt(pn).indexOf('모닥불 창에서 받기를 누르') >= 0 && txt(pn).indexOf('[Shift K]') >= 0;
  r.planNearTxt = txt(pn);
  const pf = plan(C, baseI({ label: '구운 고등어', done: true, near: false, at: { x: OX + FIRE.x, y: OY + FIRE.y } }));
  r.planFar = !!pf && pf.item === '구운 고등어 받으러 가기' && pf.selfFood === 'collect' && !!pf.target && pf.target.x === OX + FIRE.x && pf.target.y === OY + FIRE.y
    && txt(pf).indexOf('불에서 멀어 받을 수 없습니다') >= 0 && txt(pf).indexOf('받기를 누르') < 0;
  r.planFarTxt = txt(pf);
  const pc = plan(C, baseI({ label: '구운 고등어', done: false, near: false, at: { x: OX + FIRE.x, y: OY + FIRE.y } }));
  r.cooking = !!pc && pc.selfFood === 'cooking';   // 굽는 중은 종전 그대로
  // ④ 배선
  r.wire = /onbCollectNote\(msg\.text\)/.test(net) && /myFacility = msg;\n\s*if \(typeof onbCollectFacility === 'function'\) onbCollectFacility\(\);/.test(net);
  return r;
}

console.log('=== T2289 「X 받기」 칸 — 불에서 멀면 그 불로 걷기 ===');
const R = rows(LOB, NET);
ok(R.at, '① 걸어 둔 굽기의 불 자리 = 받은 건물 칸 그 bid 의 절대 자리(존 원점 + 칸) · 창 없음 = 먼 것');
ok(R.atNull, '① 건물 칸에 없는 시설(화덕)은 자리 null(종전)');
ok(R.near && R.other, '② 창의 시설이 그 불이면 곁 · 다른 시설이면 먼 것');
ok(R.rej, '② 서버 "모닥불 앞으로 가야 받을 수 있습니다" 뒤엔 창이 곁이라 해도 먼 것(딴 알림은 안 건드림)');
ok(R.fresh, '② 새 시설 쪽지가 오면 다시 창을 믿음');
ok(R.planNear, '③ 곁 = 종전 「X 받기」(모닥불 창 받기 · [Shift K])', R.planNearTxt);
ok(R.planFar, '③ 멂 = 「X 받으러 가기」 + 목표 그 불 + 까닭 한 줄 · 받기 단추 말 없음', R.planFarTxt);
ok(R.cooking, '③ 굽는 중은 종전 그대로');
ok(R.wire, '④ 30-n-net: 알림 → onbCollectNote · 시설 쪽지 → onbCollectFacility');

console.log('── 미끼(제품 글자를 한 자리 바꿔 빨강이 나야 함) ──');
{
  const bb = (a, b, keys, net) => { const src = net ? NET : LOB, n = src.split(a).length - 1, B = net ? rows(LOB, src.split(a).join(b)) : rows(src.split(a).join(b), NET); return { n, red: keys.some((k) => !B[k]) }; };
  const b1 = bb('? { x: ox + +b.x, y: oy + +b.y } : null;', '? null : null;', ['at']);
  ok(b1.n === 1 && b1.red, '★미끼 ① 불 자리를 걷으면(at null · 종전) 빨강', `바꾼 자리 ${b1.n}`);
  const b2 = bb('    if (cj.done && cj.near) return', '    if (cj.done) return', ['planFar']);
  ok(b2.n === 1 && b2.red, '★미끼 ② 먼 받기 걸음을 걷으면(가깝든 멀든 받기 단추 말 · 종전) 빨강', `바꾼 자리 ${b2.n}`);
  const b3 = bb('.test(String(text || \'\'))) onbCollectFar = true;', '.test(String(text || \'\'))) onbCollectFar = false;', ['rej']);
  ok(b3.n === 1 && b3.red, '★미끼 ③ 거리 거절을 잊으면 빨강', `바꾼 자리 ${b3.n}`);
  const b4 = bb('function onbCollectFacility() { onbCollectFar = false; }', 'function onbCollectFacility() { }', ['fresh']);
  ok(b4.n === 1 && b4.red, '★미끼 ④ 새 시설 쪽지가 거절 기억을 안 거두면 빨강', `바꾼 자리 ${b4.n}`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
