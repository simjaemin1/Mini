#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2368-npc-ask-late.js — 늦게 온 답도 **물은 그 사람**의 말로 뜬다 (T2368) =====================================
// ★왜 [지시 T2368 · 보고 T2367 1절]: 마을이 하루 장부를 닫는 동안 말을 걸면 답은 마감 뒤에 온다. 클라는 누구에게 물었는지를
//   `vid` + 6초 창으로만 짝지어서, 6초를 넘긴 답은 그 사람이 아니라 촌장 말로 떴다.
//   고침: 물을 때 상대 `pid` 를 실어 보내고 서버가 답 · 거절에 그대로 돌려준다. 임자는 그 `pid` 가 말한다(시간은 "…" 표시 · 되묻기 막음에만).
// 잴 것 — 제품 원문(46-h-verbs.js 통째 · 30-n-net.js 의 두 갈래 · zone.js `tryVillageBrief`)을 이어 붙여 묻고 답한다(시계는 하네스가 민다):
//   ① 0.1초 · 20초 · 5분 뒤에 온 답이 모두 그 사람 말풍선 · 이름 알림 · 촌장 말 0
//   ② 기다리는 동안 머리 위 "…" · 같은 사람에게 또 걸면 안 묻는다 · 답이 오면 "…" 가 그 말로 바뀐다
//   ③ 둘에게 물으면 저마다 제 답 · 근접 브리핑(물은 사람 없음)은 종전대로 촌장 말
//   ④ 화면 밖 · 명부에서 사라짐 → 알림 줄 "<이름>: …"
//   ⑤ 거절 · 새 접속이면 기다림이 풀린다 · 끝내 답이 없으면 안전망 뒤 다시 물을 수 있다 · 옛 클라(pid 없음)는 종전 답 꼴 그대로
// 미끼(파일 안): ㉠ 임자를 옛 6초 창으로 가름 → ① 빨강 · ㉡ 서버가 `pid` 를 안 돌려줌 → ① 빨강
// 실행: node scripts/test-t2368-npc-ask-late.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const LB = require('./lib-bait');
const ROOT = path.resolve(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const sec = (t) => console.log('\n' + t);

const VERBS = rd('public/client/46-h-verbs.js'), NET = rd('public/client/30-n-net.js'), ZONE = rd('server/zone.js');
// 받는 갈래 하나의 몸 — `} else if (msg.type === 'X') {` 다음 줄부터 다음 갈래 앞까지
function branch(src, type) {
  const head = `    } else if (msg.type === '${type}') {\n`, i = src.indexOf(head);
  if (i < 0) throw new Error('갈래 없음: ' + type);
  const from = i + head.length;
  return src.slice(from, src.indexOf('\n    }', from));
}
function fnText(src, name) {
  const i = src.indexOf(`\nfunction ${name}(`);
  if (i < 0) throw new Error('함수 없음: ' + name);
  return src.slice(i + 1, src.indexOf('\n}\n', i) + 2);
}

const VID = 7, NEWS = '여우가 닭장을 털었네.';
function world(over) {
  const src = Object.assign({ verbs: VERBS, net: NET, zone: ZONE }, over);
  const w = {
    console, Math, Map, Set, Array, Object, JSON, Number, String, T: 1e12,
    conns: new Map(), speechBubbles: new Map(), villageBubbles: new Map(), notices: [], wire: [], down: [],
    needsRedraw: false, uiCfg: {}, _lastPeopleDrawn: [], _lastCamIso: null, downStates: new Map(), myPid: 'p1', myAbsPredicted: { x: 0, y: 0 },
    cvW: () => 1000, cvH: () => 800, worldAbsToScreen: (x, y) => ({ px: x, py: y }), npcVerbs: { talk: '말 걸기', trade: '거래' }, openSide: () => {},
  };
  w.Date = { now: () => w.T };
  w.performance = { now: () => w.T - 1e12 };
  w.window = { __evNearVid: VID };
  w.showNotice = (t) => w.notices.push(t);
  w.sendPrimary = (m) => w.wire.push(m);
  const others = new Map();
  w.conns.set('z', { others, simVillages: [{ id: VID, name: '어촌1' }] });
  vm.createContext(w);
  vm.runInContext(src.verbs, w, { filename: '46-h-verbs.js' });
  vm.runInContext(`function onBrief(msg) {\n${branch(src.net, 'village_brief')}\n}\nfunction onNotice(msg, c) {\n${branch(src.net, 'notice')}\n}`, w, { filename: '30-n-net.js' });
  // 서버 — 답 길 함수 그대로(장부 · 저장만 흉내)
  const s = { Number, Math, reply: { ok: true, day: 3, name: '어촌1', lines: [NEWS], board: 2 }, out: [] };
  s.SimVillages = { villageBrief: () => s.reply };
  s.Membership = { orderBrief: () => {} }; s.canPersist = () => false; s.savePlayer = () => {};
  s.send = (ws, m) => s.out.push(JSON.parse(JSON.stringify(m)));
  vm.createContext(s); vm.runInContext(fnText(src.zone, 'tryVillageBrief') + '\nconst PL = { x: 0, y: 0, ws: {} };', s, { filename: 'zone.js' });
  // zone.js 가 이 함수를 부르는 그 줄로 부른다(메시지 → 인자)
  const call = /msg\.type === 'village_brief'\) (tryVillageBrief\(player, [^\n;]*\));/.exec(src.zone);
  const W = {
    w, s,
    npc(pid, name, x, y) { others.set(pid, { pid, name, npc: true, x, y }); w._lastPeopleDrawn = w._lastPeopleDrawn.concat([{ pid, wx: x, wy: y }]); },
    leave(pid, gone) { w._lastPeopleDrawn = w._lastPeopleDrawn.filter((p) => p.pid !== pid); if (gone) others.delete(pid); },
    talk(pid) { w._t = { kind: 'player', id: pid, npc: true, obj: others.get(pid) }; vm.runInContext("verbsFor(_t, null).find((v) => v.label === '말 걸기').send()", w); },
    // 줄에 선 요청 하나를 서버가 처리하고 클라가 받는다(ms 뒤)
    answer(ms, reply) {
      w.T += ms || 0; if (reply) s.reply = reply;
      const m = w.wire.shift(); s.out.length = 0; s.msg = JSON.parse(JSON.stringify(m));
      vm.runInContext(`{ const player = PL; ${call[1]}; }`, s);
      for (const o of s.out) { w._m = o; vm.runInContext(o.type === 'notice' ? 'onNotice(_m, {})' : 'onBrief(_m)', w); }
      return s.out.slice();
    },
    bub(pid) { const b = w.speechBubbles.get(pid); return b && b.until > w.performance.now() ? b.text : null; },
    chief() { return w.villageBubbles.size; },
  };
  return W;
}
const late = (over, ms) => { const W = world(over); W.npc('p9', '돌쇠', 500, 400); W.talk('p9'); W.answer(ms); return W; };

sec('① 언제 오든 물은 그 사람의 말');
for (const [ms, ko] of [[100, '0.1초'], [20000, '20초'], [300000, '5분']]) {
  const W = late({}, ms);
  ok(W.bub('p9') === NEWS && W.chief() === 0, `★★${ko} 뒤에 온 답 — 돌쇠 머리 위 말풍선 · 촌장 말 0`, JSON.stringify([W.bub('p9'), W.chief()]));
  ok(W.w.notices.length === 1 && W.w.notices[0] === `돌쇠 — ${NEWS}`, `★${ko} 뒤 — 알림도 돌쇠 이름으로 한 줄`, JSON.stringify(W.w.notices));
}

sec('② 기다리는 동안 — "…" · 한 번만 묻는다');
{
  const W = world(); W.npc('p9', '돌쇠', 500, 400);
  W.talk('p9');
  ok(W.bub('p9') === '…', '★묻자마자 그 사람 머리 위 "…"', String(W.bub('p9')));
  W.w.T += 15000; W.talk('p9'); W.w.T += 10000; W.talk('p9');
  ok(W.w.wire.length === 1, '★★답이 오기 전에 세 번 걸어도 물음은 하나', String(W.w.wire.length));
  ok(W.bub('p9') === '…', '25초째에도 "…" 가 떠 있다');
  W.answer(100);
  ok(W.bub('p9') === NEWS, '답이 오면 "…" 가 그 말로 바뀐다', String(W.bub('p9')));
  W.talk('p9');
  ok(W.w.wire.length === 1 && W.bub('p9') === '…', '답을 들은 뒤 다시 걸면 다시 묻는다');
}

sec('③ 여럿 · 근접 브리핑');
{
  const W = world(); W.npc('p9', '돌쇠', 500, 400); W.npc('p8', '순이', 300, 300);
  W.talk('p9'); W.w.wire.push({ type: 'village_brief', vid: VID }); W.talk('p8');
  ok(W.w.wire.length === 3, '전제 — 돌쇠 · 근접 브리핑 · 순이 차례로 줄에 섰다');
  W.answer(20000, { ok: true, day: 3, name: '어촌1', lines: ['가'], board: 0 });
  ok(W.bub('p9') === '가' && W.bub('p8') === '…' && W.chief() === 0, '★첫 답은 돌쇠 · 순이는 아직 "…"', JSON.stringify([W.bub('p9'), W.bub('p8')]));
  W.answer(100, { ok: true, day: 3, name: '어촌1', lines: ['나'], board: 0 });
  ok(W.chief() === 1 && W.bub('p8') === '…' && /촌장 — 나/.test(W.w.notices[1]), '★물은 사람이 없는 근접 브리핑은 종전대로 촌장 말(순이 것으로 새지 않는다)', JSON.stringify(W.w.notices[1]));
  W.answer(100, { ok: true, day: 3, name: '어촌1', lines: ['다'], board: 0 });
  ok(W.bub('p8') === '다' && W.bub('p9') === '가', '★셋째 답은 순이', String(W.bub('p8')));
}

sec('④ 그 사람이 안 보이면 알림 줄이 말한다');
for (const [ko, act] of [['그려지지 않음', (W) => W.leave('p9')], ['명부에서 사라짐', (W) => W.leave('p9', true)],
  ['화면 테두리 밖', (W) => { W.w._lastPeopleDrawn = [{ pid: 'p9', wx: 1400, wy: 400 }]; }]]) {
  const W = world(); W.npc('p9', '돌쇠', 500, 400); W.talk('p9'); act(W); W.answer(20000);
  ok(W.w.notices[0] === `돌쇠: ${NEWS}` && W.chief() === 0, `★${ko} → "돌쇠: …"`, JSON.stringify(W.w.notices));
}

sec('⑤ 기다림이 풀리는 자리 · 옛 클라');
{
  const W = world(); W.npc('p9', '돌쇠', 500, 400);
  W.talk('p9'); W.answer(100, { err: '마을 중심에서 너무 멉니다.' });
  ok(W.w.notices.length === 1 && /너무 멉니다/.test(W.w.notices[0]) && W.bub('p9') === null, '★거절이면 거절 글만 뜨고 "…" 가 걷힌다', JSON.stringify([W.w.notices, W.bub('p9')]));
  W.talk('p9'); ok(W.w.wire.length === 1, '거절 뒤 바로 다시 물을 수 있다');
  vm.runInContext('npcAskReset()', W.w); W.w.wire.length = 0;
  ok(W.bub('p9') === null, '새 접속 — "…" 가 걷힌다'); W.talk('p9'); ok(W.w.wire.length === 1, '새 접속 뒤 다시 물을 수 있다');
  ok(/if \(!msg\.observer\) npcAskReset\(\);/.test(NET), '새 접속(welcome)이 그 정리를 부른다');
  W.w.wire.length = 0; W.w.T += 3600000;
  ok(W.bub('p9') === null, '끝내 답이 없으면 "…" 는 안전망 뒤 사라진다'); W.talk('p9'); ok(W.w.wire.length === 1, '안전망 뒤 다시 물을 수 있다');
  const O = world(); O.w.wire.push({ type: 'village_brief', vid: VID });
  const m = O.answer(0)[0];
  ok(m.type === 'village_brief' && !('pid' in m) && m.brief.lines[0] === NEWS, '옛 클라(pid 를 안 보냄) — 답 꼴이 종전 그대로(새 칸 없음)', Object.keys(m).join());
  const B = world(); B.w.wire.push({ type: 'village_brief', vid: VID, pid: { a: 1 } }); ok(!('pid' in B.answer(0)[0]), '글자가 아닌 pid 는 돌려주지 않는다');
}

sec('미끼');
{
  const A = LB.swap(NET, "const _who = msg.pid != null ? npcAnswerName(msg.pid, _ask) : null;", 'const _who = _ask && Date.now() - _ask.at <= 6000 ? _ask.name : null;');
  const f = late({ net: A.src }, 100), l = late({ net: A.src }, 20000);
  ok(A.n === 1 && f.bub('p9') === NEWS && l.bub('p9') !== NEWS && l.chief() === 1, '미끼 ㉠ 옛 6초 임자 가름 → ① 20초 줄 빨강(촌장 말) · 0.1초는 초록', `바꾼 자리 ${A.n} · 20초 ${JSON.stringify([l.bub('p9'), l.chief()])}`);
  const Z = LB.swap(ZONE, "send(player.ws, { type: 'village_brief', brief: r, ...to });", "send(player.ws, { type: 'village_brief', brief: r });");
  const z = late({ zone: Z.src }, 20000);
  ok(Z.n === 1 && z.bub('p9') !== NEWS && z.chief() === 1, '미끼 ㉡ 서버가 pid 를 안 돌려줌 → ① 빨강(촌장 말)', `바꾼 자리 ${Z.n} · ${JSON.stringify([z.bub('p9'), z.chief()])}`);
}
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
process.exit(fail ? 1 : 0);
