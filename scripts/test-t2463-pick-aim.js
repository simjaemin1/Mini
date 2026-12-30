#!/usr/bin/env node
// @regress
// @bait 6
// === scripts/test-t2463-pick-aim.js — 자갈 줍기도 칸이 가리킨 것부터 · 움집 재료 칸이 안 뒤집힘 (T2463) ===========================
//
// ★왜: 도끼를 든 채 「자갈은 바위 곁에서 [E]」를 따르면 곁의 나무가 베였다(온 마을 398자리 가운데 92 · 보고/T2460 3절). 줍기에는 지목할 길이 없었다.
//   또 여름 임업1 판 28.8 ~ 29.6분에 「내 집터로 가기」 ↔ 「이엉 재료 모으기」가 두 걸음마다 오갔다(덩이 금을 넘을 때마다 보이는 덤불이 바뀜).
// 존(실제 `tryGather`):
//   ① `gather{pick:'pebble'}` — 도끼 · 돌괭이를 들고 더 가까운 나무 · 바위가 있어도 자갈을 줍고 자연물은 그대로
//   ② 얻는 양 · 박자 · 바닥남 · 닿는 거리가 종전 맨손 줍기와 같음(한 자리를 같은 번 누른 짝 · 거리 훑기)
//   ③ 모르는 값 · 바위가 안 닿는 자리 = 종전 고르기 · 손잡이 끔 = 종전 고르기에 도구표 칸도 없음
// 화면(제품 글자 vm → 존):
//   ④ 자갈 칸을 따라 [E] 를 쥐고 있으면 자갈만 · 「[0] 손 비우기」 없음 · 손잡이 끔이면 그 말이 남고 쪽지도 종전 · 바위가 안 닿는 데서 누르면 종전 · 칸 없으면 종전
//   ⑤ 본 덤불 기억 — 덩이가 바뀌어 화면에서 사라져도 셈에 남음 · 화면 상자 안인데 없으면 · 10분이 지나면 잊음
//   ⑥ 칸대로만 걷는 손님 — 덩이 금 둘레 덤불 숲 여러 판에서 하나도 안 줍고 오간 번 0 · 모두 지음
// 미끼: ㉠ 서버가 지목을 안 읽음 → ① · ㉡ 지목한 줍기의 거리를 두 배로 → ② · ㉢ 화면이 안 실음 → ④ · ㉣ 다 주운 뒤 타를 종전으로 → ④ · ㉤ 덤불을 안 기억 → ⑤ · ㉥ 붙들지 않고 안 기억 → ⑥
// 실행: node scripts/test-t2463-pick-aim.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), LB = require('./lib-bait');
const { H, run, LOB, DRY } = require('./lib-aim-rig.js'), CH = require('../server/chunk'), CP = require('child_process'), F = H.Forage;
const ROOT = path.join(__dirname, '..'); require('./lib-port').noCentral();   // 존은 central 없이(판틀 lib-aim-rig 도 단다)
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const J = JSON.stringify;

// ── 존만 — 손님 하나가 제자리에서 여러 번. o: { tool, res: { 이름: [종류, dx, dy] }, pick, times, gap(ms · 0 이면 박자를 안 풂) }
let n = 0;
function zone(o, HH) {
  const Z = HH || H, notes = []; Z.resources.clear(); Z.Forage.reset();
  const p = { playerId: `t2463_${++n}`, pid: `q${n}`, name: '손', ws: { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'notice') notes.push(m.text); } }, x: DRY.x, y: DRY.y, floor: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, equipped: null, hunger: 100, thirst: 100, oreCarry: {}, oreLedger: {}, craftSkill: {}, lots: {}, persistent: false, vp: 0, isDown: false, body: { cold: 0, fatigue: 0, injury: 0, morale: 0, herbUntil: 0, stages: { thirst: 0, hunger: 0 } } };
  if (o.tool) { for (const [k, v] of Object.entries(Z.RECIPES[o.tool].cost)) p.inventory[k] = v; Z.doCraft(p, o.tool); Z.doEquip(p, p.toolItems[0].id); p.inventory = {}; }
  const R = {}; for (const [k, [type, dx, dy]] of Object.entries(o.res || {})) { const hp = CH.RESOURCE_HP_TABLE[type], r = { id: `t2463r${++n}`, type, x: DRY.x + dx, y: DRY.y + dy, hp, maxHp: hp, r: 8, isSeed: false }; Z.resources.set(r.id, r); R[k] = r; }
  const got = []; notes.length = 0;
  for (let i = 0; i < (o.times || 1); i++) { if (!o.beat) p._forageAt = 0; const b = p.inventory.pebble || 0; Z.tryGather(p, undefined, undefined, o.pick); got.push((p.inventory.pebble || 0) - b); }
  const whole = Object.values(R).every((r) => Z.resources.has(r.id) && r.hp === r.maxHp);
  return { got, inv: Object.assign({}, p.inventory), whole, last: notes[notes.length - 1] || '' };
}
//   손잡이 · 서버 미끼는 따로 뜬 판에서(존 모듈은 한 번만 뜬다). 답 = zone(o) 들의 JSON
const kid = (env, os, swap) => { const r = CP.spawnSync(process.execPath, [__filename, '--kid'], { env: Object.assign({}, process.env, env, { T2463_KID: J({ os, swap }) }), encoding: 'utf8', timeout: 120000 }), m = /@@(.*)@@/.exec(r.stdout || ''); return m ? JSON.parse(m[1]) : { bad: String(r.stderr || r.stdout).slice(-300) }; };
const NEAR = { rock: ['rock', 40, 0], tree: ['tree', -14, 0] }, TWO = { a: ['rock', 20, 0] };
if (process.argv[2] === '--kid') { const { os } = JSON.parse(process.env.T2463_KID); process.stdout.write(`@@${J({ out: os.map((o) => zone(o)), pick: H._t1120Cfg().pick || null })}@@\n`); process.exit(0); }

console.log('\n=== T2463 — 자갈 줍기 지목 · 움집 재료 칸 ===');
const a1 = zone({ tool: 'crude_axe', res: NEAR, pick: 'pebble' }), a0 = zone({ tool: 'crude_axe', res: NEAR });
ok(a1.inv.pebble === 1 && !a1.inv.wood && a1.whole && !a0.whole && !a0.inv.pebble, '① 도끼 · 더 가까운 나무 — 지목하면 자갈, 안 하면 종전대로 나무', `${J(a1.inv)} ↔ ${J(a0.inv)}`);
const b1 = zone({ tool: 'crude_pick', res: TWO, pick: 'pebble' }), b0 = zone({ tool: 'crude_pick', res: TWO });
ok(b1.inv.pebble === 1 && b1.whole && !b0.whole, '① 돌괭이 — 지목하면 자갈, 안 하면 종전대로 바위를 캠', `${J(b1.inv)} ↔ ${J(b0.inv)}`);

console.log('\n② 종전 줍기와 같음');
const W = (o) => zone(Object.assign({ res: TWO, times: 12 }, o)), w0 = W({}), w1 = W({ pick: 'pebble' }), w2 = W({ tool: 'crude_axe', pick: 'pebble' });
ok(w0.got.some((q) => q > 0) && w0.got.some((q) => !q) && J(w0.got) === J(w1.got) && J(w0.got) === J(w2.got) && w0.last === w1.last && w1.last === w2.last, '② 한 자리에서 열두 번 — 얻는 양 · 바닥나는 때 · 알림이 맨손과 같음(지목한 맨손 · 도끼)', `${w0.got.join('')} · ${w1.got.join('')} · ${w2.got.join('')} · ${w2.last.slice(0, 24)}`);
const t0 = zone({ res: TWO, times: 5, beat: 1 }), t1 = zone({ tool: 'crude_axe', res: TWO, times: 5, beat: 1, pick: 'pebble' });
ok(J(t0.got) === J(t1.got) && t1.got.join('') === '10000', '② 잇달아 다섯 번 쳐도 한 박자에 하나', `${t0.got.join('')} · ${t1.got.join('')}`);
const far = (o, L) => L.map((d) => (zone(Object.assign({ res: { r: ['rock', d, 0] } }, o)).inv.pebble ? 1 : 0)).join(''), DS = [32, 96, 150, 180, 191, 193, 200, 260, 380];
ok(far({}, DS) === far({ tool: 'crude_axe', pick: 'pebble' }, DS) && /^1+0+$/.test(far({}, DS)), '② 닿는 거리도 같음', `${DS.join(' ')} px → ${far({}, DS)} · ${far({ tool: 'crude_axe', pick: 'pebble' }, DS)}`);

console.log('\n③ 종전 고르기로 넘어가는 때');
const bad = ['wood', 'twig', 'c:0_0', '', 7, null, {}, ['pebble'], '__proto__'].map((v) => zone({ tool: 'crude_axe', res: NEAR, pick: v }));
ok(bad.every((q) => !q.inv.pebble) && bad.every((q) => !q.whole), '③ 모르는 값 아홉 가지 — 모두 종전(나무)', J(bad.map((q) => Object.keys(q.inv).join('+'))));
const o1 = zone({ tool: 'crude_axe', res: { tree: NEAR.tree, rock: ['rock', 400, 0] }, pick: 'pebble' });
ok(!o1.whole && !o1.inv.pebble, '③ 바위가 안 닿는 자리 — 종전(나무)', J(o1.inv));
const K = kid({ T2463_PICK_AIM: '0' }, [{ tool: 'crude_axe', res: NEAR, pick: 'pebble' }]);
ok(K.out && K.pick === null && !K.out[0].inv.pebble && !K.out[0].whole && J(H._t1120Cfg().pick) === J({ pebble: Math.floor(F.RING_PX || 0) }), '③ 손잡이 끔 — 지목을 안 읽고 도구표에도 칸이 없음(켬은 닿는 px 를 실음)', J([K.pick, K.out && K.out[0].inv, H._t1120Cfg().pick, K.bad]));

console.log('\n④ 화면 — 칸 글 → [E] → 존');
const off = (t) => { const q = Object.assign({}, t); delete q.pick; return q; }, S = { tool: 'crude_axe', step: ['pebble', 1], res: { rock: ['rock', 60, 0], tree: ['tree', -14, 0] }, secs: 8 };
const show = (r) => `${J(r.hit)} · ${J(r.inv)} · ${r.sent.join(' ')} · ${r.guide}`;
const c1 = run(S);
ok(c1.inv.pebble >= 3 && !c1.inv.wood && c1.hit.tree === 'whole' && c1.hit.rock === 'whole' && c1.sent.length >= 6 && c1.sent.every((s) => s === 'gather:pick'), '④ 도끼를 들고 자갈 칸 — 여덟 타를 쥐고 있어도 자갈만(바닥난 뒤에도 나무로 안 넘어감)', show(c1));
const one = { res: { rock: ['rock', 30, 0], tree: ['tree', -14, 0] }, secs: 1 }, h1 = run(Object.assign({}, S, one)), h2 = run(Object.assign({ cfg: off }, S, one)), c2 = run(Object.assign({ cfg: off }, S, { secs: 2 }));
ok(!h1.held.rock && h2.held.rock && !/\[0\]/.test(c1.guide) && !c1.note, '④ 도끼 · 나무 곁 바위 — 「[0] 키로 손을 비우십시오」가 없음(지목을 모르는 서버면 남음)', J([h1.held, h2.held]));
ok(c2.sent.every((s) => s === 'gather') && c2.hit.tree !== 'whole', '④ 지목을 모르는 서버면 쪽지도 종전', show(c2));
const c3 = run(Object.assign({}, S, { tool: 'crude_pick', res: { rock: ['rock', 20, 0] } }));
ok(c3.inv.pebble >= 3 && c3.hit.rock === 'whole' && !/\[0\]/.test(c3.guide), '④ 돌괭이를 들었어도 바위를 캐지 않고 자갈을 주움', show(c3));
const c4 = run(Object.assign({}, S, { res: { rock: ['rock', 500, 0], tree: S.res.tree }, secs: 2 })), c5 = run(Object.assign({}, S, { step: null, secs: 2 }));
ok([c4, c5].every((q) => q.hit.tree !== 'whole' && q.sent.every((s) => s === 'gather')), '④ 바위가 안 닿는 데서 누르거나 칸이 없으면 종전(나무)', `${show(c4)} | ${show(c5)}`);
const c6 = run(Object.assign({ menu: 'tree' }, S, { secs: 3 }));
ok(c6.hit.tree !== 'whole', '④ 자갈 칸이 있어도 나무를 우클릭하면 나무', show(c6));

// ── 화면 셈만 — 움집 재료. T2435 하네스의 손님(칸 하나를 제품 글자로 짓는 client)을 그대로 빌린다
const T35 = fs.readFileSync(path.join(__dirname, 'test-t2435-hut-trip.js'), 'utf8'), MD = { exports: {} };
new Function('require', '__dirname', 'module', T35.slice(0, T35.indexOf('const A = say(LSRC);')).replace(/^#!.*/, '') + '\nmodule.exports = { client, G0, mulOf, bagKg, OK, HR, RCP, SM, KO, SITE, S32, DIG, OX, OY };')((q) => (q.startsWith('./') ? require(path.join(__dirname, q)) : require(q)), __dirname, MD);
const X = MD.exports, { SITE, S32, OX, OY } = X, PX = 1024, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S32;
const wire = (C) => {
  C.run('this.__c = conns.get("z"); var __nr = (t, o) => onbNearRes(__c, t, o), __bs = typeof onbBushAll === "function" ? (t, n) => onbBushAll(__c, t, n) : null');
  const bs = C.run('__bs'); return Object.assign({ nearRes: C.run('__nr'), nearReed: () => null }, bs ? { bushAll: bs } : {}, C.run('typeof onbHutKeep !== "undefined"') ? { hutKeep: () => C.run('onbHutKeep || (onbHutKeep = {})') } : {});
};
console.log('\n⑤ 본 덤불 기억');
function mem(src) {
  const C = X.client(src), O = wire(C), c = C.run('__c'), at = (x) => ({ x: OX + x, y: OY }), put = (id, x) => c.resources.set(id, { id, type: 'berry_bush', x, y: 0, hp: 10 }); if (!O.bushAll) return null;
  C.run('var __me = (x, y) => { myAbsPredicted = { x, y }; }'); const me = (x) => C.run('__me')(at(x).x, at(x).y), ask = () => (O.bushAll(['berry_bush'], 9) || []).map((q) => q.id + (q.mem ? '*' : '')).join(' ');
  me(0); put('a', 300); put('b', 1500); const r = [ask()];
  me(-300); c.resources.delete('b'); r.push(ask());                // 덩이가 물러남 — 화면 상자(640) 밖
  me(1200); r.push(ask());                                         // 다가가 화면 상자 안인데 없음 → 잊음
  put('b', 1500); ask(); c.resources.delete('b'); me(-300); r.push(ask());
  C.run('Date.now = ((f) => () => f() + 601000)(Date.now)'); r.push(ask());   // 10분 뒤
  c.resources.get('a').hp = 0; r.push(ask()); return r;
}
const m1 = mem(LOB);
ok(J(m1) === J(['a b', 'a b*', 'a', 'a b*', 'a', '']), '⑤ 사라진 덤불은 기억에서 · 다가가 없으면 잊음 · 10분 뒤 잊음 · 베인 것은 뺌', J(m1));

console.log('\n⑥ 덩이 금 둘레 덤불 숲을 칸대로만 걷기');
function walk(src, seed) {   // 덤불 = 씨앗마다 다른 숲 · 터는 덩이 금 서쪽 · 화면에 오는 것은 둘레 두 덩이
  let s = seed * 7919 + 17; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, L = [], P = (type, dx, dy) => L.push({ id: 'k' + L.length, type, x: SITE.x + dx * S32 - OX, y: SITE.y + dy * S32 - OY, hp: 10 });
  for (let i = 0; i < 46; i++) P('berry_bush', (rnd() - 0.35) * 260, (rnd() - 0.5) * 200);
  for (let i = 0; i < 40; i++) P('tree', (rnd() - 0.35) * 200, (rnd() - 0.5) * 160);
  for (let i = 0; i < 8; i++) P('rock', (rnd() - 0.35) * 200, (rnd() - 0.5) * 160);
  const C = X.client(src), O = wire(C), c = C.run('__c'), G = X.G0({ me: { x: SITE.x + 80 * S32, y: SITE.y + (rnd() - 0.5) * 40 * S32 }, bag: { wood: 2 }, tools: ['crude_axe', 'crude_pick', 'pickaxe'], held: 'crude_axe', rest: 25 }), dead = new Set();
  const near = (t) => L.filter((r) => r.type === t && !dead.has(r.id)).map((r) => ({ x: r.x + OX, y: r.y + OY, id: r.id })).filter((q) => D(q, SITE) <= 20).sort((a, b) => D(a, SITE) - D(b, SITE))[0] || null;
  let back = 0, kind = null, prev = null, bk = '';
  for (let i = 0; i < 1500; i++) {
    const cx = Math.floor((G.me.x - OX) / PX), cy = Math.floor((G.me.y - OY) / PX); c.resources.clear();
    for (const r of L) if (!dead.has(r.id) && Math.abs(Math.floor(r.x / PX) - cx) <= 2 && Math.abs(Math.floor(r.y / PX) - cy) <= 2) c.resources.set(r.id, r);
    G.seen = { at: { tree: near('tree'), rock: near('rock') } };
    const q = C.plan(G, O); if (!q) return { why: '칸 없음', back }; const mk = q.t.match(/제작 창에서 (\S+?)[을를] 만드십시오/);
    if (mk) { const z = X.OK[mk[1]], r = X.HR[z], co = r ? r.from : X.RCP[z].cost; for (const e of Object.keys(co)) { if ((G.bag[e] || 0) < co[e]) return { why: '재료 헛말', back }; G.bag[e] -= co[e]; } if (r) G.bag[z] = (G.bag[z] || 0) + Object.values(r.to)[0]; else G.tools.push(z); continue; }
    if (/손에 들어야/.test(q.t)) { const z = G.tools.find((e) => q.t.includes(X.KO[e] + '를 손에') || q.t.includes(X.KO[e] + '을 손에')); if (!z || G.held === z) return { why: '들기 헛말', back }; G.held = z; continue; }
    if (q.btn === 'small_hut') { G.stage = 1; continue; }
    if (q.btn === 'hut') { const need = X.SM[G.stage].need; for (const e of Object.keys(need)) { if ((G.bag[e] || 0) < need[e]) return { why: '단계 헛말', back }; G.bag[e] -= need[e]; } if (++G.stage >= 4) return { why: '지음', back }; continue; }
    const now = /내 집터|움집터/.test(q.noun || '') ? '집' : (q.noun || '-'), b = J(G.bag) + G.stage; if (b !== bk) { bk = b; prev = null; kind = null; }
    if (kind && now !== kind) { if (prev === now && ++back > 40) return { why: '맴돎', back }; prev = kind; } kind = now;
    if (!q.at) return { why: '쪽 없음', back };
    const d = D(G.me, q.at);
    if (now !== '집' && d < 1.6) { const r = L.find((e) => !dead.has(e.id) && D({ x: e.x + OX, y: e.y + OY }, q.at) < 0.1); if (!r) return { why: '헛것', back }; const z = { tree: 'wood', rock: 'stone', berry_bush: 'fiber' }[r.type]; G.bag[z] = (G.bag[z] || 0) + (z === 'fiber' ? 1 : X.DIG); if (z !== 'stone') dead.add(r.id); continue; }
    const st = Math.min(2, d) * S32, a = Math.atan2(q.at.y - G.me.y, q.at.x - G.me.x); G.me = { x: G.me.x + Math.cos(a) * st, y: G.me.y + Math.sin(a) * st };
  }
  return { why: '못 끝냄', back };
}
const SEEDS = +process.env.T2463_SEEDS || 16, all = (src) => { const r = []; for (let k = 0; k < SEEDS; k++) r.push(walk(src, k)); return { back: r.reduce((a, q) => a + q.back, 0), built: r.filter((q) => q.why === '지음').length, r: r.map((q) => (q.why === '지음' ? '' : q.why) + q.back).join(' ') }; };
const v1 = all(LOB);
ok(v1.back === 0 && v1.built === SEEDS, `⑥ 덤불 숲 ${SEEDS}판 — 하나도 안 줍고 오간 번 0 · 모두 지음`, `오감 ${v1.back} · 지음 ${v1.built} · ${v1.r}`);

console.log('\n⑦ 미끼 — 바꾼 자리 하나씩');
const srv = (file, from, to, os) => {   // 존 사본 미끼 — 부를 때 그 파일 글자 한 자리만 바꿔 싣는 판
  const f = path.join(ROOT, file), sw = LB.swap(fs.readFileSync(f, 'utf8'), from, to); if (sw.n !== 1) return { n: sw.n };
  const pre = require('./lib-tmp').file('t2463bait', '.js'), txt = require('./lib-tmp').file('t2463src', '.txt'); fs.writeFileSync(txt, sw.src);
  fs.writeFileSync(pre, `const M=require('module'),fs=require('fs'),o=M._extensions['.js'];M._extensions['.js']=function(m,f){if(f===${J(f)})return m._compile(fs.readFileSync(${J(txt)},'utf8'),f);return o(m,f);};`);
  const r = CP.spawnSync(process.execPath, ['-r', pre, __filename, '--kid'], { env: Object.assign({}, process.env, { T2463_KID: J({ os }) }), encoding: 'utf8', timeout: 120000 }), m = /@@(.*)@@/.exec(r.stdout || ''); return Object.assign({ n: 1 }, m ? JSON.parse(m[1]) : { bad: String(r.stderr).slice(-200) });
};
const B1 = srv('server/zone.js', 'if (pick !== undefined && _t2463Pick(player, pick)) return;', '', [{ tool: 'crude_axe', res: NEAR, pick: 'pebble' }]);
ok(B1.n === 1 && B1.out && !B1.out[0].inv.pebble && !B1.out[0].whole, '⑦ ★미끼 — 서버가 지목을 안 읽으면 나무를 벰', `바꾼 자리 ${B1.n} · ${J(B1.out && B1.out[0].inv)} ${B1.bad || ''}`);
const B2 = srv('server/forage.js', 'ctx.pick === PICK && ctx.rockNear && ctx.rockNear(x, y, RING_PX)', 'ctx.pick === PICK && ctx.rockNear && ctx.rockNear(x, y, RING_PX * 2)', DS.map((d) => ({ tool: 'crude_axe', res: { r: ['rock', d, 0] }, pick: 'pebble' })));
ok(B2.n === 1 && B2.out && B2.out.map((q) => (q.inv.pebble ? 1 : 0)).join('') !== far({}, DS), '⑦ ★미끼 — 지목한 줍기가 더 멀리 닿으면 ②의 거리 짝이 어긋남', `바꾼 자리 ${B2.n} · ${B2.out && B2.out.map((q) => (q.inv.pebble ? 1 : 0)).join('')} ${B2.bad || ''}`);
const B3 = LB.swap(LOB, "id.pick ? { type: 'gather', pick: id.pick }", "id.pick ? { type: 'gather' }"), r3 = B3.n === 1 ? run(Object.assign({}, S, { secs: 2 }), B3.src) : null;
ok(r3 && r3.hit.tree !== 'whole', '⑦ ★미끼 — 화면이 지목을 안 실으면 나무를 벰', `바꾼 자리 ${B3.n} · ${r3 && show(r3)}`);
//   다 주워 칸이 넘어간 뒤 — 첫 타 뒤에 칸을 비운다
const DONE = Object.assign({}, S, { secs: 5, once: true }), d1 = run(DONE), B4 = LB.swap(LOB, "onbEHold.r) ? { pick: onbEHold.pick } : null;", "onbEHold.r) ? undefined : null;"), r4 = B4.n === 1 ? run(DONE, B4.src) : null;
ok(d1.hit.tree === 'whole' && d1.sent.every((s) => s === 'gather:pick'), '④ 다 주워 칸이 넘어가도 쥐고 있는 손은 자갈만', show(d1));
ok(r4 && r4.hit.tree !== 'whole', '⑦ ★미끼 — 칸이 넘어간 뒤 타를 종전으로 두면 쥐고 있던 손이 나무로', `바꾼 자리 ${B4.n} · ${r4 && show(r4)}`);
const B5 = LB.swap(LOB, "for (const q of out) if (q.id != null) onbBushSeen.set(", "for (const q of out) if (false) onbBushSeen.set("), r5 = B5.n === 1 ? mem(B5.src) : null;
ok(r5 && r5[1] === 'a', '⑦ ★미끼 — 덤불을 안 기억하면 덩이가 물러날 때 셈에서 빠짐', `바꾼 자리 ${B5.n} · ${J(r5)}`);
const B6 = LB.swap(B5.src, "if (gap != null && gap <= H.d + ONB_HUT_DRIFT) {", "if (false) {"), B6b = LB.swap(B6.src, "if (best && H.n >= ONB_LOT_FREE) best = null;", ""), r6 = B6.n === 1 && B6b.n === 1 ? all(B6b.src) : null;
ok(r6 && r6.back > 0, '⑦ ★미끼 — 기억도 붙들기도 없으면 같은 숲에서 오감', `바꾼 자리 ${B6.n} · ${B6b.n} · 오감 ${r6 && r6.back} · 지음 ${r6 && r6.built} · ${r6 && r6.r}`);
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
