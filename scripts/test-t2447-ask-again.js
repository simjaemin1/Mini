#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2447-ask-again.js — 빈 판을 들은 뒤 날이 바뀌면 쉬기 앞에 「촌장에게 다시 가 보기」 한 번 (T2447) ===
// ★왜 [지시 T2447 · 보고/T2445 7절] 부탁은 하루 마감에만 선다. 첫 마감 앞에 촌장을 만난 손님은 "급한 일이 없네"를 듣고 목소리 밖 쉼터에 서서, 걸린 부탁을 30분까지 못 들었다.
// 제품 글자를 vm 에 그대로 올리고, 인사 · 게시판 쪽지와 날(`__evGameDay`)만 흘린다(서버 0 · 벽시계 0).
//   ① 날이 그대로면 쉼터 · 바뀌면 다시 가 보기(걷는 길 답이 있으면 그 길) · 목소리 안이면 바로 묻고(1분을 안 기다림) 안 걷는다
//   ② 판이 비었으면 그날은 다시 쉼터 — 하루 두 번은 안 선다 · 다음 날 또 한 번 · 답이 안 오면 세 번 묻고 그만 · 걸어서 못 가면 안 보냄 · 마감 언저리에 받은 빈 판 · 빈 인사는 그날 판으로 안 침
//   ③ 부탁이 걸렸으면 부탁 칸으로
//   ④ 급한 일(목마름 · 배고픔 · 추위 · 굽는 중 · 빈터 · 집 짓기 · 이웃 마을 걸음)을 안 밀어낸다
//   ⑤ 집 선 사람의 쉬어 가기 앞에서도 같다
// 미끼: ㉠ 게시판을 받아도 들은 날을 안 적음 → ② · ㉡ 날이 바뀌어도 1분을 기다림 → ① · ㉢ 먹을 것 · 문 여는 걸음보다 앞에 세움 → ④ · ㉣ 집 선 사람 자리를 뺌 → ⑤
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LSRC = rd('public/client/70-lobby.js'), DW = require(path.join(ROOT, 'public/dir-word.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const AGAIN = '촌장에게 다시 가 보기';

function client(src) {
  const C = 32, VIL = { x: 32016, y: 32016, name: '어촌1' }, SH = { x: VIL.x - 49 * C, y: VIL.y }, CLK = { t: 1e6 }, sent = [];
  const mk = () => {
    CLK.t = 1e6; sent.length = 0;
    const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'h',
      localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(m), myPlayerId: 'me', CL_BUILDING_SIZE: C, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false, updateHud() {}, showNotice() {} };
    vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
    const run = (e) => vm.runInContext(e, X), has = (k) => run(`typeof ${k} !== 'undefined'`), KO = { wood: '나무', tree: '나무', food: '곡식', stone: '돌', rock: '바위', minnow: '피라미' };
    const S = { day: (d) => { X.window.__evGameDay = d; }, clk: (ms) => { CLK.t += ms; }, sent: () => sent.splice(0).filter((m) => m.type === 'village_board').length,
      greet: () => { X.__m = { type: 'onboarding_quest', kind: 'greet', vid: 1, quest: null, lines: ['어서 오게.', '지금은 급한 일이 없네. 마을 쉼터에서 쉬게.'] }; run('onbOnMessage(__m)'); },
      board: (rows) => { X.__b = { vid: 1, rows: rows || [], nbr: [] }; run('onbBoardTake(__b)'); } };
    const input = (near, o) => { o = o || {}; const me = near ? { x: VIL.x + 3 * C, y: VIL.y } : { x: SH.x, y: SH.y };
      return Object.assign({ state: Object.assign({ vid: 1, contrib: 0, need: 3, shelter: { vid: 1, x: SH.x, y: SH.y } }, o.state), greet: run('onbGreetGot'), nearVid: near ? 1 : null, me, off: { x: 0, y: 0 }, anchor: () => VIL, words: DW.dirWord || DW, wordsCell: C, wordsNear: 10, itemKo: (k) => KO[k] || k,
        toolCfg: { bare: {}, via: { wood: { verb: 'chop', res: 'tree' } }, verbs: { chop: { ok: ['axe'], make: 'axe', act: '나무를 벨' } } }, tools: [{ id: 'a', type: 'axe', d: 9 }], held: 'a', recipes: {}, bldRecipes: {}, foodFx: { food: { hunger: 40 } }, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 60, fed: true, bag: { food: 3 },
        nearRes: () => ({ x: me.x + 320, y: me.y, d: 320, type: 'tree' }), boardFood: () => null, fishWater: () => null, winterOff: true, day: true, homeOwn: false, idleAll: false,
        boards: (v) => run('onbBoards')[v] || null, reach: (k, it) => (k === 'home' && o.way ? Object.assign({ item: it, x: me.x, y: me.y }, o.way) : null) }, has('onbHeard') ? { heard: run('({ day: onbHeardDay(), of: onbHeard })') } : {}, o.I); };
    S.plan = (near, o) => { X.__I = input(near, o); const p = run('onbNextPlan(__I)') || {}; return { i: p.item, stage: p.stage, q: p.qItem || null, t: (p.guide || []).map((g) => (g && g.k ? `[${g.k}]` : g)).join(''), at: !!p.target }; };
    S.peek = (near, o) => { X.__I = input(near, o); run('onbBoardPeek(__I)'); return S.sent(); };
    return S;
  };
  const r = {}, met = (d) => { const S = mk(); if (d) S.day(d); S.greet(); S.board([]); S.clk(1000); return S; };
  // ①
  { const S = met(0); r.same = S.plan(false); r.samePeek = S.peek(true); S.day(1); r.go = S.plan(false); r.way = S.plan(false, { way: { ok: true, dir: '북쪽', n: 12, steps: 60 } }); r.farPeek = S.peek(false); r.in = S.plan(true); r.inPeek = S.peek(true); }
  // ②
  { const S = met(0); S.day(1); r.seq = [S.plan(false).i]; S.peek(true); S.board([]); r.seq.push(S.plan(false).i); S.clk(7e5); r.seq.push(S.plan(false).i); S.day(2); r.seq.push(S.plan(false).i); }
  { const S = met(0); S.day(1); r.mute = 0; for (let k = 0; k < 8 && S.plan(true).i === AGAIN; k++) { r.mute += S.peek(true); S.clk(11000); } r.muteEnd = S.plan(true).i; }
  { const S = met(0); S.day(1); r.shut = S.plan(false, { way: { ok: false } }).i; }
  { const S = met(240); r.late = S.plan(false).i; S.day(241); r.late2 = S.plan(false).i; }
  { const S = mk(); S.greet(); S.day(1); r.edge = [S.plan(false).i]; const Q = mk(); Q.day(1); Q.greet(); r.edge.push(Q.peek(true)); Q.board([]); r.edge.push(Q.plan(false).i); const P = mk(); P.greet(); P.board([]); P.day(1); r.edge.push(P.plan(false).i, P.peek(true)); }   // 마감 언저리: 인사만 받음 · 날 쪽지 뒤의 빈 인사 · 마감 바로 앞의 빈 판
  // ③
  { const S = met(0); S.day(1); S.peek(true); S.board([{ item: 'wood', remain: 1, qty: 1, rewItem: 'food', rewQty: 3, rewN: 3, give: ['wood'] }]); r.ask = [S.plan(true), S.plan(false)]; }
  // ④ 날이 바뀐 뒤에도 급한 일은 그대로
  { const S = met(0), busy = { thirst: { I: { bodyNeed: { thirst: 2, hunger: 0, cold: 0 } } }, hunger: { I: { bodyNeed: { thirst: 0, hunger: 1, cold: 0 } } }, cold: { I: { bodyNeed: { thirst: 0, hunger: 0, cold: 2 } } },
      bake: { I: { bag: { minnow: 2 }, cookHere: true, myFire: { x: SH.x, y: SH.y, lit: true, hrs: 9 }, cookRecipes: { gm: { label: '구운 피라미', forItem: 'minnow', cost: { minnow: 1 } } }, cookJob: { near: true, done: false, sec: 12, left: 1, label: '구운 피라미', outKo: '구운 피라미' } } },
      lot: { state: { lotOk: true, lot: { x: 90000, y: 32016, r: 320 } } }, vv: { I: { vvOpenFor: null } }, mat: { I: { vvOpenFor: 1, vvLack: [{ name: '집', item: '나무', left: 6, ids: ['wood'] }] } } };
    r.busy = {}; for (const k of Object.keys(busy)) { S.day(0); const a = S.plan(false, busy[k]).i; S.day(1); r.busy[k] = [a, S.plan(false, busy[k]).i]; } }
  // ⑤
  { const S = met(0), H = { homeOwn: true, vvOpenFor: 1 }, st = { firstDone: true, contrib: 3, lotOk: true }; r.home = [S.plan(false, { I: H, state: st }).i]; S.day(1); r.home.push(S.plan(false, { I: H, state: st }).i); S.peek(true, { I: H, state: st }); S.board([]); r.home.push(S.plan(false, { I: H, state: st }).i); }
  return r;
}
const REST = '쉬어 가기';
const T = {
  a: (r) => r.same.i === REST && r.samePeek === 0 && r.go.i === AGAIN && /어촌1 마을은 .*걸음입니다/.test(r.go.t) && /걸어서 모두 60걸음쯤입니다 — 북쪽으로 12걸음/.test(r.way.t) && r.farPeek === 0 && r.in.i === AGAIN && !r.in.at && !/걸음/.test(r.in.t) && r.inPeek === 1,
  b: (r) => r.seq.join() === [AGAIN, REST, REST, AGAIN].join() && r.mute > 0 && r.mute <= 5 && r.muteEnd === REST && r.shut === REST && r.late === REST && r.late2 === AGAIN && r.edge.join() === [AGAIN, 1, REST, AGAIN, 1].join(),
  c: (r) => r.ask.every((q) => q.q === 'wood' && q.i !== AGAIN),
  d: (r) => Object.values(r.busy).every(([a, b]) => a && a !== REST && a !== AGAIN && a === b),
  e: (r) => r.home.join() === [REST, AGAIN, REST].join(),
};
console.log('\n=== 새 부탁 다시 듣기 (T2447) ===');
let R = {}, dead = ''; try { R = client(LSRC); } catch (e) { dead = String(e && e.stack).slice(0, 300); }
const t = (k, m, x) => { let v = false; try { v = T[k](R); } catch (e) { dead = dead || String(e.message); } ok(v, m, x); };
t('a', '① 날이 바뀌면 다시 가 보기 — 걷는 길로 · 목소리 안이면 바로 묻는다', JSON.stringify([R.same && R.same.i, R.go, R.way && R.way.t, R.in, R.samePeek, R.inPeek]));
t('b', '② 하루에 한 번 · 답이 안 오면 그만 · 못 가는 자리면 안 보냄', JSON.stringify([R.seq, R.mute, R.muteEnd, R.shut, R.late, R.late2, R.edge]));
t('c', '③ 부탁이 걸렸으면 부탁 칸으로', JSON.stringify((R.ask || []).map((q) => q.i)));
t('d', '④ 급한 일을 안 밀어낸다', JSON.stringify(R.busy));
t('e', '⑤ 집 선 사람도', JSON.stringify(R.home));
if (dead) console.log('    ' + dead);

console.log('\n미끼');
const B = {
  a: ['  onbHeardNote(bd.vid);   // ★[T2447]\n', '', 'b'],
  b: ['ONB_BOARD_STALE_MS && !due) return;', 'ONB_BOARD_STALE_MS) return;', 'a'],
  c: ['  let p = (I.needSoft ? null : tp0)', '  let p = onbAskAgain(I, s) || (I.needSoft ? null : tp0)', 'd'],
  d: ['    const aa = onbAskAgain(I, s); if (aa) return aa;   // ★[T2447]\n', '', 'e'],
};
const bait = (k) => { const n = LB.count(LSRC, B[k][0]); let red = false; if (n === 1) { try { red = !T[B[k][2]](client(LSRC.replace(B[k][0], () => B[k][1]))); } catch (e) { red = false; } } return { n, red }; };   // 사본이 죽은 빨강은 안 셈
const ba = bait('a'), bb = bait('b'), bc = bait('c'), bd = bait('d');
ok(ba.n === 1 && ba.red, '미끼 ㉠ 받은 게시판의 날을 안 적음 → ② 빨강 — 바꾼 자리 1곳', `${ba.n}`);
ok(bb.n === 1 && bb.red, '미끼 ㉡ 날이 바뀌어도 1분 기다림 → ① 빨강 — 바꾼 자리 1곳', `${bb.n}`);
ok(bc.n === 1 && bc.red, '미끼 ㉢ 급한 일 앞에 세움 → ④ 빨강 — 바꾼 자리 1곳', `${bc.n}`);
ok(bd.n === 1 && bd.red, '미끼 ㉣ 집 선 사람 자리를 뺌 → ⑤ 빨강 — 바꾼 자리 1곳', `${bd.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
