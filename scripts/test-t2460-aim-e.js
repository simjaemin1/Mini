#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 2
// === scripts/test-t2460-aim-e.js — 「지금 할 일」이 가리키는 자연물 = [E] 가 집는 자연물 (T2460) ===========================
//
// ★왜: 여름 임업1 손님이 "풀은 덤불 곁에서 [E] 키로 얻습니다"를 따라 눌렀는데 도끼를 들고 있어 더 가까운 나무를 벴다(나무 22개 · 66 kg · 보고/T2454 5절).
// ★길: 제품 글자 그대로 — 서버는 실제 존의 `tryGather`(`__testBind`), 화면은 70-lobby.js 통째 + 99-main 의 [E] 덩이 + 46-h-verbs 의 반복 · 우클릭 반복 + 20-r2 의 문 찾기를 vm 에 올린다.
//     화면이 보낸 메시지를 그 자리에서 존에 넣고, 없어진 자연물 · 가방을 화면에 되돌린다. 칸 하나는 제품 `onbGetStep` · `onbWordsApply` 가 짓는다(어느 재료를 구하는 칸인가만 하네스가 정한다).
// 실행: node scripts/test-t2460-aim-e.js
'use strict';
const LB = require('./lib-bait'), { run, LOB, SHORE } = require('./lib-aim-rig.js');

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x ? `  ${x}` : '')); };
const show = (r) => `${JSON.stringify(r.hit)} · 가방 ${JSON.stringify(r.inv)} · 보냄 ${r.sent.join(' ')}`;
const BUSH = { bush: ['berry_bush', 30, 0], tree: ['tree', -14, 0] };   // 판에서 난 꼴 — 덤불 30 px · 나무가 더 가까움
console.log('\n=== T2460 — 칸이 가리키는 것 = [E] 가 집는 것 ===');
const S = { axe: { tool: 'crude_axe', step: ['fiber', 1], res: BUSH } };
const a = run(S.axe);
ok(/덤불 곁에서 \[E\]/.test(a.guide) && a.hit.bush === 'gone' && a.inv.fiber >= 1, '① 도끼를 들고 덤불 곁 [E] — 덤불을 거둠(칸 글 그대로)', show(a));
ok(a.hit.tree === 'whole' && !a.inv.wood, '① [E] 를 여섯 번 칠 동안 쥐고 있어도 더 가까운 나무는 그대로(덤불을 다 거둔 뒤 타가 나무로 안 넘어감)', show(a));
const b = run({ tool: 'crude_pick', step: ['fiber', 1], res: { bush: BUSH.bush, rock: ['rock', -14, 0] } });
ok(b.hit.bush === 'gone' && b.hit.rock === 'whole', '② 돌괭이 · 덤불 ↔ 더 가까운 바위 — 덤불', show(b));
const c = run({ tool: 'crude_axe', step: ['wood', 2], res: { tree: ['tree', 30, 0], bush: ['berry_bush', -14, 0] }, secs: 3 });
ok(c.hit.tree !== 'whole' && c.hit.bush === 'whole', '② 나무를 베라는 칸 · 더 가까운 덤불 — 나무', show(c));
const w = run({ at: SHORE, step: ['twig', 1], res: { bush: ['berry_bush', -44, 0] }, secs: 2 });
ok(/덤불 곁/.test(w.guide) && w.hit.bush === 'gone', '② 물가 — 칸이 덤불을 가리키면 갈대보다 덤불(갈대가 더 가까운 자리)', show(w));
console.log('\n③ 종전 그대로인 것');
const d = run({ tool: 'crude_axe', step: null, res: BUSH, secs: 2 });
ok(d.hit.tree !== 'whole' && d.hit.bush === 'whole' && d.sent.every((s) => s === 'gather'), '③ 칸이 아무것도 안 가리키면 지목 없이 가장 가까운 것(나무)', show(d));
const e = run({ tool: 'crude_axe', step: ['twig', 1], res: { bush: ['berry_bush', 200, 0], tree: BUSH.tree }, secs: 3 });
ok(e.hit.tree !== 'whole' && e.sent.every((s) => s === 'gather'), '③ 덤불에 손이 안 닿는 자리에서 누르면 곁의 나무를 벰(일부러 베는 손)', show(e));
ok(/덤불은 아직 손이 닿지 않습니다\. 지금 누르면 곁의 나무에 손이 갑니다\./.test(e.note) && !a.note, '③ 그 자리에서는 화면이 그렇게 말함 · 손이 닿으면 그 줄 없음', JSON.stringify([e.note, a.note, e.guide.slice(0, 40)]));
const m = run(Object.assign({ menu: 'tree' }, S.axe, { secs: 3 }));
ok(m.hit.tree !== 'whole' && m.hit.bush === 'whole', '③ 덤불을 가리키는 칸이 있어도 나무를 우클릭하면 나무', show(m));
const g = run({ step: ['pebble', 1], res: { rock: ['rock', 30, 0] } });
ok(g.inv.pebble >= 1 && g.hit.rock === 'whole' && g.sent.every((s) => s === 'gather' || s === 'gather:pick'), '③ 바위 곁 맨손 자갈 줍기 — 바위를 지목하지 않음(거절 0)', show(g));
const b0 = run({ tool: 'crude_pick', step: ['fiber', 1], res: { bush: BUSH.bush, rock: ['rock', -14, 0] }, cfg: (t) => { const q = Object.assign({}, t); delete q.pick; return q; } });
ok(!a.held.bush && b0.held.rock && !b0.held.bush, '③ 손 비우라는 말 — 덤불에서는 사라지고, 줍기를 지목할 길이 없는 서버(T2463 끔)의 바위 곁 자갈에는 그대로', JSON.stringify([a.held, b0.held]));
console.log('\n④ 문 · 사체 — 가리킨 것보다 가까울 때만 먼저');
const D = (k, dx) => run(Object.assign({ [k]: [0, dx] }, S.axe, { secs: 1 })).sent[0];
ok(D('door', 60) === 'gather:bush' && D('door', 10) === 'door_toggle' && D('corpse', 60) === 'gather:bush' && D('corpse', 10) === 'butcher', '④ 60 px 문 · 사체보다 덤불 · 10 px 면 문 · 사체', [D('door', 60), D('door', 10), D('corpse', 60), D('corpse', 10)].join(' · '));
console.log('\n⑤ 미끼 — 바꾼 자리 하나씩');
const B1 = LB.swap(LOB, "  return best && onbResOpen(I, best.type) ? best : null;", '  return null;'), r1 = B1.n === 1 ? run(S.axe, B1.src) : null;
ok(r1 && r1.hit.tree !== 'whole', '⑤ ★미끼 — 지목을 안 하면 나무를 벰', `바꾼 자리 ${B1.n} · ${r1 && show(r1)}`);
const B2 = LB.swap(LOB, '  return n ? n.id : null;', '  return n ? n.id : undefined;'), r2 = B2.n === 1 ? run(S.axe, B2.src) : null;
ok(r2 && r2.hit.bush === 'gone' && r2.hit.tree !== 'whole', '⑤ ★미끼 — 덤불이 없어진 뒤 타를 종전으로 두면 쥐고 있던 손이 나무로', `바꾼 자리 ${B2.n} · ${r2 && show(r2)}`);
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
