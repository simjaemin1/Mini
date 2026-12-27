#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2419-site-last.js — 마을 집터의 끝수: 돌 10.63 이 드는 단계를 사람 손으로 다 채울 수 있다 (T2419) ===
// ★왜 [지시 T2419 · 보고/T2414 4절] 받는 양이 "남은 몫을 넘지 않는 낱개까지"라 돌 10개를 내면 0.63 이 남고 한 개 더는 거절됐다. 칸은 "다 채우면 빈터"라 말하는데 채울 길이 없어 받아들임 +1 이 안 붙었다.
// 서버 문(`playerSiteGive` · 제품 글자 그대로 · 존 0) · 마을 화면 `fill` · 클라 칸(vm):
//   ㉠ 돌 10 → 1 : 받음 · 단계가 참 · 한 번에 11 도 같음 · 되풀이해 더 내면 거절
//   ㉡ 장부 합 — 짐에서 빠진 것 = 집터에 는 것 + 곳간에 는 것(낱개 무게가 표준이 아닌 돌 · 크루가 끝수째 놓은 나무 3.97 까지)
//   ㉢ 이 단계가 이미 찼으면 끝수를 안 받음 · 뒤 단계 몫이 한 개 넘게 남은 나무는 종전과 같음(곳간 0)
//   ㉣ 칸이 말하는 수 = 서버가 센 수(11) · 그 수를 마을 창 단추가 그대로 냄 · 그대로 내면 단계가 참
//   ㉤ 끔(`'0'`) = 종전(10 뒤 거절 · 단계 안 참 · 곳간 0 · `fill` 칸 없음 · 칸은 10)
// 미끼: ㉠ 끝수를 안 받음 → ㉠ · ㉡ 넘친 몫을 곳간에 안 넣음 → ㉡ · ㉢ 칸이 서버 수를 안 봄 → ㉣ (자리마다 1곳)
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const VF = path.join(ROOT, 'server', 'villages.js'), VSRC = rd('server/villages.js'), LSRC = rd('public/client/70-lobby.js'), WSRC = rd('public/client/52-v-village-view.js');
const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
const quiet = (f) => { const l = console.log, w = console.warn; console.log = console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
function load(src, knob) {   // 제품 파일 그대로 — 손잡이만 다르게
  const old = process.env.T2419_SITE_LAST; if (knob === undefined) delete process.env.T2419_SITE_LAST; else process.env.T2419_SITE_LAST = knob;
  try { const m = new Module(VF, null); m.filename = VF; m.paths = Module._nodeModulePaths(path.dirname(VF)); quiet(() => m._compile(src, VF)); return m.exports; }
  finally { if (old === undefined) delete process.env.T2419_SITE_LAST; else process.env.T2419_SITE_LAST = old; }
}
const near = (a, b) => Math.abs(a - b) < 1e-5;
const ST = [...Array(E.hutStageCount()).keys()].find((i) => (E.hutEconStage(i) || {}).stone > 0), NEED = E.hutEconStage(ST), S = NEED.stone, W = NEED.wood, N = Math.ceil(S);
const LAST = [...Array(E.hutStageCount()).keys()].filter((i) => (E.hutEconStage(i) || {}).wood > 0).pop(), WL = E.hutEconStage(LAST).wood;
function site(stage, mat) { return { _site: { stage, mat: Object.assign({}, mat) }, econ: { storage: { stone: 5, wood: 5 } } }; }
// 한 번 내기 → { ok, done, gone(짐에서 빠진 낱개), sum(단위 합이 맞나), gran(곳간에 는 것) }
function give(V, vil, item, n, u) {
  const inv = { [item]: n }, m0 = vil._site.mat[item] || 0, g0 = vil.econ.storage[item], unit = u || ((it, q) => q);
  const r = V.playerSiteGive(vil, inv, { [item]: n }, unit), gone = n - inv[item];
  return { ok: r.ok, done: !!r.done, gone, gran: +(vil.econ.storage[item] - g0).toFixed(6), sum: near(gone ? unit(item, gone) : 0, (vil._site.mat[item] || 0) - m0 + vil.econ.storage[item] - g0) };
}
function server(V) {
  const r = {}, a = site(ST, { wood: W });
  r.two = [give(V, a, 'stone', N - 1), give(V, a, 'stone', 1), give(V, a, 'stone', 1)];
  r.one = give(V, site(ST, { wood: W }), 'stone', N + 4);
  r.kg = give(V, site(ST, { wood: W }), 'stone', 30, (it, q) => +(q * 0.83).toFixed(4));
  r.crew = give(V, site(LAST, { wood: WL - 0.03 }), 'wood', 2);
  r.full = give(V, site(ST, { wood: W, stone: S }), 'stone', 1);
  r.later = give(V, site(ST, { stone: S, wood: W - 0.5 }), 'wood', 1);
  r.past = give(V, site(ST, { stone: S, wood: W + WL - 0.4 }), 'wood', 1);   // 이 단계 나무는 찼고 뒤 단계 몫이 0.4 남음
  return r;
}
// 마을 화면(서버 칸) → 마을 창 꼴 → 「지금 할 일」 칸이 세는 수 · 단추가 보내는 수
const PS = (() => { const s = rd('server/village-view.js'), i = s.indexOf('function _projects('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();
function screen(V, lsrc, mat) {
  const X = vm.createContext({ console, Math, Number, H: { SimVillages: { T2419_SITE_LAST: V.T2419_SITE_LAST, playerVillageDepositMap: V.playerVillageDepositMap } }, HutStages: require(path.join(ROOT, 'server', 'hut-stages.js')), Events: {}, isLumped: () => false, ko: (k) => ({ wood: '나무', stone: '돌' })[k] || k, _r: (x, n) => +(+x).toFixed(n) });
  vm.runInContext(PS, X); X.__s = { E, day: 1 }; X.__v = { _site: { stage: ST, mat }, npcPids: [], econ: {} };
  const now = JSON.parse(JSON.stringify(vm.runInContext('_projects(__s, __v, null).now', X))), sent = [];
  const C = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, CSS: { escape: (x) => x }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), localStorage: { getItem: () => null, setItem() {} }, inventory: { stone: 40, wood: 40 }, sendPrimary: (m) => sent.push(m) });
  vm.runInContext(WSRC, C); vm.runInContext(lsrc, C); C.__raw = Object.assign(JSON.parse(rd('test/fixtures/village-view.json')).view, { projects: { now } });
  vm.runInContext('vvData = vvAdapt(__raw); vvVid = 1; onbState = { vid: 1 }; vvSend = (m) => sendPrimary(m);', C);
  const I = vm.runInContext('onbSelfFoodInputs({})', C), L = I.vvLack.find((q) => q.item === '돌');
  vm.runInContext("vvOnClick({ target: { closest: () => ({ dataset: { vv: 'bring', i: '0' } }) } })", C);
  const m = sent.find((q) => q.type === 'village_site_give');
  return { fill: (now[0].need.find((q) => q.res === 'stone') || {}).fill, say: L ? L.left : 0, need: !!I.vvNeed, btn: m ? m.want.stone | 0 : 0 };
}
const T = {
  a: (r) => r.two[0].ok && !r.two[0].done && r.two[1].ok && r.two[1].done && !r.two[2].ok && r.one.done && r.one.gone === N,
  b: (r) => [...r.two, r.one, r.kg, r.crew].every((q) => q.sum) && r.kg.done && r.crew.done && r.crew.gone === 1 && near(r.one.gran, N - S) && near(r.crew.gran, 0.97),
  c: (r) => !r.full.ok && !r.past.ok && r.later.ok && r.later.done && r.later.gran === 0 && r.later.sum,
  d: (s) => s[0].fill === N && s[0].say === N && s[0].btn === N && s[1].say === 1 && s[1].need && s[1].btn === 1,
};
console.log('\n=== 마을 집터의 끝수 (T2419) ===');
const on = load(VSRC), R = server(on), SC = [screen(on, LSRC, { wood: W }), screen(on, LSRC, { wood: W, stone: N - 1 })];
ok(S > Math.floor(S), '[자명 통과 금지] 공정 표에 끝수가 있는 단계가 있다', `단계 ${ST} 돌 ${S} · 나무 ${W}`);
ok(T.a(R), `㉠ 돌 ${N - 1} 뒤 한 개 더 받아 단계가 참 · 그 뒤는 거절 · 한 번에 ${N + 4}개면 ${N}개만`, JSON.stringify(R.two.map((q) => [q.ok, q.done])));
ok(T.b(R), '㉡ 낸 것 = 집터 + 곳간(표준 아닌 무게 · 크루가 끝수째 놓은 나무 포함)', `곳간 ${R.one.gran} · ${R.kg.gran} · ${R.crew.gran}`);
ok(T.c(R), '㉢ 이 단계가 찼으면 끝수를 안 받음 · 뒤 단계 몫이 남은 나무는 곳간 0', JSON.stringify([R.full, R.past, R.later]));
ok(T.d(SC), '㉣ 칸이 말하는 수 = 서버가 센 수 = 단추가 내는 수', JSON.stringify(SC));
const off = load(VSRC, '0'), O = server(off), OS = screen(off, LSRC, { wood: W });
ok(O.two[0].ok && !O.two[1].ok && !O.one.done && O.one.gone === N - 1 && [O.one, O.kg, O.later].every((q) => q.gran === 0 && q.sum) && !O.crew.ok, "㉤ 끔('0') = 종전 — 끝수 거절 · 단계 안 참 · 곳간 0", JSON.stringify(O.two.map((q) => [q.ok, q.done])));
ok(OS.fill === undefined && OS.say === N - 1, '㉤ 끔 — `fill` 칸 없음 · 칸은 종전 수', JSON.stringify(OS));
console.log('\n미끼');
const b1 = LB.swap(VSRC, 'if (T2419_SITE_LAST && put < most', 'if (false && put < most'), b2 = LB.swap(VSRC, 'for (const [res, q] of Object.entries(over)) v.storage[res]', 'for (const [res, q] of []) v.storage[res]'), b3 = LB.swap(LSRC, 'lackOf = (n) => (n.fill >= 0 ? n.fill : Math.floor(n.need - n.have + 1e-9))', 'lackOf = (n) => Math.floor(n.need - n.have + 1e-9)');
ok(b1.n === 1 && !T.a(server(load(b1.src))), '미끼 ㉠ 끝수를 안 받음 → ㉠ 빨강', `바꾼 자리 ${b1.n}`);
const B2 = b2.n === 1 ? server(load(b2.src)) : null;
ok(b2.n === 1 && T.a(B2) && !T.b(B2), '미끼 ㉡ 넘친 몫이 사라짐 → ㉡ 만 빨강', `바꾼 자리 ${b2.n}`);
ok(b3.n === 1 && !T.d([screen(on, b3.src, { wood: W }), screen(on, b3.src, { wood: W, stone: N - 1 })]), '미끼 ㉢ 칸이 서버 수를 안 봄 → ㉣ 빨강', `바꾼 자리 ${b3.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
