#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2334-reed-words.js — 산딸기 철 밖: 풀(섬유) 출처를 덤불이 아니라 갈대 물가로 말한다 (T2334 ①) ====
// ★왜 [지시 T2334] 켬(`T2261_BERRY_SEASON` · T2333 켬 기본) · 철 밖 덤불은 풀을 안 준다(판정 132 — 잔가지만). 그런데 「지금 할 일」 칸은 보이는 풀 출처가 없으면
//   `bare` 표의 첫 자연물(덤불)을 내어 "풀은 덤불 곁에서 [E] 키로 얻습니다"라고 했다 — 열 달 동안 틀린 말.
// 제품 글자 그대로(vm · `public/client/70-lobby.js` · `public/dir-word.js`) — 풀이 모자란 네 자리 × 철:
//   ① 도구 칸(`onbToolPlan` — 조잡한 돌도끼 재료) ② 물건 얻는 걸음(`onbGetStep` — 부탁 · 터 · 집) ③ 불 걸음(`onbFirePlan` — 도구 문 없는 재료) ④ 제 먹을 것 낚싯대 재료(`onbSelfFoodPlan`)
//   철 밖: 덤불 0 · "갈대" 있음 · 서버 칸 물음 답이 있으면 쪽 · 걸음 · 답의 끝 칸이면 "여기가 갈대 물가입니다" · 답이 없으면 "둘레에 보이는 갈대 물가가 없습니다" · 날 열쇠(reed · fiber · berry_bush) 0
//   철 안 · 끔(`winterOff` 거짓): 종전 글("풀은 덤불 곁에서 …") · reed 칸 물음도 안 묻는다 · 잔가지는 철 밖에도 덤불 그대로(판정 132)
//   보이는 갈대가 있으면 철과 무관하게 종전 글(목표 = 그 자리)
// 미끼: ㉠ 철 밖 첫 출처를 덤불로 되돌림 → ① ~ ④ 빨강 · ㉡ 서버 답을 안 읽음 → 쪽 · 걸음 빨강 · ㉢ 철을 안 봄(늘 갈대) → 철 안 줄 빨강
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const DW = require(path.join(ROOT, 'public/dir-word.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function fakeDom() {
  const byId = new Map();
  const mk = (tag) => ({ tagName: tag, id: '', className: '', style: {}, dataset: {}, children: [], textContent: '', classList: { add() {}, remove() {}, contains: () => false },
    appendChild(c) { this.children.push(c); if (c.id) byId.set(c.id, c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const doc = { getElementById: (id) => byId.get(id) || null, createElement: (t) => mk(t), body: null }; doc.body = mk('body'); return doc;
}
const CELL = 32, me = { x: 100.5 * CELL, y: 100.5 * CELL };
const KO = { berry: '열매', berry_bush: '덤불', twig: '잔가지', fiber: '풀', pebble: '자갈', rock: '바위', crude_axe: '조잡한 돌도끼', crude_rod: '막대 낚싯대', wood: '나무', tree: '나무' };
const BARE = { berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] };
function run(src) {
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 } };
  vm.createContext(Cx); vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, Cx);
  const K = "(k) => ({ k })";
  const txt = (p) => (p ? (p.guide || []).map((x) => (x && x.k ? `[${x.k}]` : x)).join('') : '(칸 없음)');
  const A = { none: undefined, near: { ok: true, dir: '북쪽', steps: 40, around: false }, here: { ok: true, here: true, dir: null, steps: 1 }, no: { ok: false } };
  const asked = [];
  const base = (o) => Object.assign({ me, off: { x: 0, y: 0 }, itemKo: (k) => KO[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, bag: {}, tools: [], held: null, need: { verb: 'fell' },
    toolCfg: { gate: true, bare: BARE, via: { wood: { verb: 'fell', res: 'tree' } }, verbs: { fell: { ok: ['crude_axe', 'axe'], make: 'crude_axe', act: '나무를 벨' } } },
    recipes: { crude_axe: { label: '조잡한 돌도끼', cost: { fiber: 1 } }, crude_rod: { label: '막대 낚싯대', cost: { fiber: 2 } } }, nearRes: () => null, nearReed: () => null }, o);
  const call = {
    tool: (I) => { Cx.__I = I; return vm.runInContext('onbToolPlan(__I)', Cx); },
    get: (I) => { Cx.__I = I; return vm.runInContext(`onbGetStep(__I, ${K}, __I.__k || 'fiber', 1, '집에 풀이 듭니다. ', [' 다 모으면 돌아오십시오.'], { stage: 'quest', item: '풀' })`, Cx); },
    fire: (I) => { Cx.__I = Object.assign({}, I, { bldRecipes: { campfire: { _buildType: 'campfire', label: '모닥불', fiber: 2 } } }); return vm.runInContext(`onbFirePlan(__I, ${K})`, Cx); },
    self: (I) => { Cx.__I = Object.assign({}, I, { homeOwn: true, foodFx: { food: { hunger: 50 } }, fishWater: () => ({ x: 0, y: 0 }), cookRecipes: {} }); return vm.runInContext(`onbSelfFoodPlan(__I, ${K})`, Cx); },
  };
  const out = {};
  for (const w of Object.keys(call)) for (const [an, a] of Object.entries(A)) for (const off of [true, false]) {
    asked.length = 0;
    let t; try { t = txt(call[w](base({ winterOff: off, reach: (k) => { asked.push(k); return k === 'reed' ? (a || null) : null; } }))); } catch (e) { t = 'ERR ' + e.message; }
    out[`${w}.${an}.${off ? 'off' : 'in'}`] = { t, reed: asked.includes('reed') };
  }
  const seen = { x: me.x + 5 * CELL, y: me.y, d: 160, type: 'reed', reed: true };
  for (const off of [true, false]) { const p = call.tool(base({ winterOff: off, nearReed: () => seen, reach: () => null })); out['seen.' + (off ? 'off' : 'in')] = { t: txt(p), at: p && p.target && p.target.x }; }
  out.twig = txt(call.get(base({ winterOff: true, __k: 'twig', reach: () => null })));
  return out;
}
const WS = ['tool', 'get', 'fire', 'self'];
const RAW = /reed|fiber|berry_bush|undefined|ERR/;
const winter = (R) => WS.filter((w) => ['none', 'near', 'here', 'no'].every((a) => { const t = R[`${w}.${a}.off`].t; return /갈대/.test(t) && !/덤불/.test(t) && !RAW.test(t) && /\[E\] 키로 갈대를 베십시오/.test(t); }));
const steps = (R) => WS.filter((w) => /걸어서 닿는 갈대 물가는 북쪽으로 40걸음입니다/.test(R[`${w}.near.off`].t) && /여기가 갈대 물가입니다/.test(R[`${w}.here.off`].t) && ['none', 'no'].every((a) => /둘레에 보이는 갈대 물가가 없습니다/.test(R[`${w}.${a}.off`].t)));
const summer = (R) => WS.filter((w) => ['none', 'near', 'here', 'no'].every((a) => { const r = R[`${w}.${a}.in`]; return /덤불/.test(r.t) && !/갈대/.test(r.t) && !r.reed && !RAW.test(r.t); }));
console.log('\n=== 철 밖 풀 출처 = 갈대 물가 (T2334 ①) ===');
const SRC = rd('public/client/70-lobby.js');
const R = run(SRC);
ok(winter(R).length === 4, '①②③④ 철 밖 — 네 자리 다 덤불 0 · 갈대 물가 · [E] · 날 열쇠 0', WS.map((w) => `${w}: ${R[w + '.near.off'].t}`).join(' | '));
ok(steps(R).length === 4, '철 밖 — 서버 답이 있으면 쪽 · 걸음 · 끝 칸이면 "여기가" · 없으면 "둘레에 보이는 … 없습니다"', `${R['tool.here.off'].t} | ${R['tool.no.off'].t}`);
ok(summer(R).length === 4, '철 안 · 끔 — 종전 글(덤불) · reed 칸 물음도 안 묻는다', WS.map((w) => `${w}: ${R[w + '.near.in'].t}`).join(' | '));
ok(R['seen.off'].t === R['seen.in'].t && R['seen.off'].at === me.x + 5 * CELL, '보이는 갈대 — 철과 무관하게 종전 글 · 목표 그 자리', R['seen.off'].t);
ok(/잔가지는 덤불 곁에서/.test(R.twig), '잔가지는 철 밖에도 덤불(판정 132)', R.twig);
console.log('\n미끼');
const bait = (a, b, red) => { const n = LB.count(SRC, a), X = n === 1 ? run(SRC.split(a).join(b)) : null; return n === 1 && red(X); };
ok(bait('const reedOnly = !!(I.winterOff && it === ONB_REED_ITEM);', 'const reedOnly = false;', (X) => winter(X).length === 0), '미끼 ㉠ 철 밖 첫 출처를 덤불로 되돌림 → ① ~ ④ 빨강 — 바꾼 자리 1곳');
ok(bait('const A = I.reach ? I.reach(ONB_REACH_REED) : null, head =', 'const A = null, head =', (X) => steps(X).length === 0), '미끼 ㉡ 서버 칸 답을 안 읽음 → 쪽 · 걸음 빨강 — 바꾼 자리 1곳');
ok(bait('const reedOnly = !!(I.winterOff && it === ONB_REED_ITEM);', 'const reedOnly = it === ONB_REED_ITEM;', (X) => summer(X).length === 0), '미끼 ㉢ 철을 안 봄 → 철 안 줄 빨강 — 바꾼 자리 1곳');
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
