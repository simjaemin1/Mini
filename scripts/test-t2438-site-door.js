#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2438-site-door.js — 움집을 못 지을 자리는 터로 안 잡히고, 이미 잡은 터에서는 옮기는 길을 말한다 (T2438) ===
// ★왜 [지시 T2438 · 보고/T2433 6절] 여름 농촌22 손님이 잡은 터는 움집 문 앞 칸이 물이라 서버가 터파기를 535번 거절했고, 칸은 28분 내내 「간이 움집 터파기」만 시켰다.
// 존 아이(새 세계 · 진짜 땅 · 서버 문) + 클라 칸(제품 글자 · 서버가 보낸 쪽지를 그대로 먹인다):
//   ① 그 자리(956, 1831)에서 터 잡기 = 거절 + 까닭 · 값 안 듦 · 미리보기에도 실림 · 한 칸 옮기면 잡힘
//   ② 서버가 이끄는 터 자리에 움집 문이 거절할 자리 0 · 화면이 고르는 자리도 움집이 되는 자리
//   ③ 이미 잡은 터: 한 번 거절된 뒤 칸이 시키는 대로만 하면(재료 → 옆 칸 잡기 → 터파기) 움집터가 파인다 — 거절은 그 한 번뿐
//   ④ 붙일 칸이 없으면 사유지 창에서 해제하고 다시 잡으라고 · 다 해제하면 말을 거둠
//   ⑤ 막는 것이 제 건물이면 그 이름을 말하고, 치우면 말을 거둠
//   ⑥ 끔(`T2438_SITE_DOOR=0`) = 종전: 그 자리에 터가 잡히고 거절 쪽지에 새 칸이 없다 · 터 자리 수 종전
// 미끼: ㉠ 터 잡기 문이 문 앞을 안 봄 → 그 자리에 잡힘 · ㉡ 칸이 거절을 안 읽음 → 터파기만 되풀이 · ㉢ 여러 아홉 칸 가운데 되는 자리를 안 고름 → 넓혀도 또 거절
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify, F = Math.floor, C = (t) => t * 32 + 16;
const BAD = [956, 1831], DOOR_TXT = '문 앞(해 지는 남쪽 벽 가운데 바깥 한 칸)이 막혀 있어 드나들 수 없습니다.';
const BAIT_Z = [["if (!no || no.why !== 'door' ||", "if (!no || no.why !== 'xx' ||"], ['if (!T2438_SITE_DOOR) break; if (!_t2438HutNo(', 'break; if (!_t2438HutNo(']], BAIT_L = ['if (p && I.hutFix) p = onbHutFix(p, I, K);', ''];

if (process.env.T2438_CHILD) {
  const arm = process.env.T2438_CHILD, TMP = path.join(require('./lib-tmp').dir('t2438'), `w-${arm}-${process.pid}.db`), out = {}, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46438)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  if (arm === 'off') process.env.T2438_SITE_DOOR = '0'; else delete process.env.T2438_SITE_DOOR;
  if (arm === 'bait') { const M = require('module'), c0 = M.prototype._compile; M.prototype._compile = function (src, f) { if (f === ZFILE) { const r = LB.chain(src, BAIT_Z); out.baitZ = r.ns; src = r.src; } return c0.call(this, src, f); }; }
  console.log = console.warn = console.error = () => {};
  try {
    const H = require(ZFILE).__testBind(), v = H.SimVillages.clientVillages().find((q) => q.name === '농촌22'), z = H.Onboarding.vacantZoneOf(v.id), DW = require(path.join(ROOT, 'public', 'dir-word.js')).dirWord;
    const body = (id, c) => { const g = { playerId: id, id, name: id, x: C(c[0]), y: C(c[1]), isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, floor: 0, inventory: { wood: 40, stone: 30 }, toolItems: [{ id: 'p' + id, type: 'pickaxe', durability: 50, d: 50 }], ws: { readyState: 1, send: (s) => got.push(Object.assign(JSON.parse(s), { who: id })) } }; H.players.set(id, g); const s = H.Onboarding.stateOf(id); s.start_vid = v.id; s.lot_ok = 1; return g; };
    const mine = (id) => [...H.claims.values()].filter((c) => c.ownerPid === id), last = (id, t) => got.filter((m) => m.who === id && m.type === t).pop();
    const claim = (g) => { const n = got.length; H.handlePlayerInput(g, J({ type: 'claim', kind: 'personal' })); for (let i = 0; i < 400; i++) { H._t1440Tick(); const q = got.slice(n).find((m) => m.type === 't1440_choose' && !m.did); if (q) { q.did = 1; H.handlePlayerInput(g, J(Object.assign({}, q.msg || {}, { t1440road: 'avoid:' + q.sig }))); } if (!H._t1440Q.length && !q) break; } };
    const plant = (id, c) => { for (let i = 0; i < 9; i++) { const k = id + '_' + i; H.claims.set(k, { id: k, ownerPid: id, ownerName: id, x: (c[0] - 1 + i % 3) * 32, y: (c[1] - 1 + F(i / 3)) * 32, w: 32, h: 32, kind: 'personal' }); } };
    const dig = (g) => { const n = got.length; H.tryHutStart(g, g.x, g.y, 'small'); return got.slice(n).find((m) => m.type === 'notice'); }, site = (id) => [...H.buildings.values()].find((b) => b.type === 'hut_site' && b.ownerId === id);
    // 클라 칸 — 제품 글자. 받은 사유지 · 건물은 존의 것 그대로(원점 0)
    const S0 = rd('public/client/70-lobby.js'), SB = arm === 'bait' ? LB.swap(S0, ...BAIT_L) : { src: S0, n: 0 }; if (arm === 'bait') out.baitL = SB.n;
    const cfg = (H._t1392Cfg ? H._t1392Cfg() : null), X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, window: {}, uiCfg: { firstLot: cfg }, primaryZoneId: 'z', myPlayerId: 'x', CL_BUILDING_SIZE: 32, DW, lotPreview: null, myAbsPredicted: null, isTerrainBlockedAtAbs: (x, y) => H.isTerrainBlockedLocal(x, y), conns: new Map(), sendPrimary: (m) => X.__sent.push(m), sendPrimaryAt: (m) => X.__sent.push(m), __sent: [] });
    vm.runInContext(/function vvJosa\([\s\S]*?\n}\n/.exec(rd('public/client/52-v-village-view.js'))[0], X); vm.runInContext(SB.src, X);
    const conn = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, claims: H.claims, buildings: H.buildings, bridges: new Map() }; X.__c = conn; X.conns.set('z', conn);
    const plan = (g) => { X.myPlayerId = g.playerId; X.myAbsPredicted = { x: g.x, y: g.y }; X.__g = g; X.__lot = { x: z.x, y: z.y, r: z.rPx };
      return vm.runInContext(`(() => { const off = { x: 0, y: 0 }, me = { x: __g.x, y: __g.y }; onbState = { vid: ${v.id}, lotOk: true, lot: __lot, firstDone: true };
        const I = { state: onbState, me, off, words: DW, wordsCell: 32, wordsNear: 2, anchor: () => null, itemKo: (k) => ({ wood: '나무', stone: '돌' }[k] || k), join: { member: true }, firstJoin: { cost: uiCfg.firstLot.cost }, firstLot: uiCfg.firstLot, inv: __g.inventory, bag: __g.inventory, tools: [{ type: 'pickaxe', d: 50, id: 'p' }], toolCfg: {}, recipes: {}, held: null, slotted: () => false, resVerb: {}, bodyNeed: {}, nearRes: () => null, reach: () => null,
          myLot: onbMyLot(__c, off, me), myLot9: onbMyLot9(__c, off, me), mySite: onbMySite(__c, off, me), myHut: false, ...(typeof onbHutFixAt === 'function' ? { hutFix: onbHutFixAt(__c, off, me) } : {}), lotSpot: (l) => onbLotSpot(__c, l, DW) };
        const p = onbNextPlan(I) || {}; return { item: p.item, btn: p.btn || null, target: p.target || null, t: (p.guide || []).map((q) => (q && q.k ? '[' + q.k + ']' : q)).join('') }; })()`, X); };
    const take = (m) => { X.__m = m; vm.runInContext('if (__m && __m.hutNo && typeof onbHutDeny === "function") onbHutDeny(__m.hutNo)', X); };
    const follow = (g, max) => { const log = []; let no = 0; for (let i = 0; i < max && !site(g.playerId); i++) { const p = plan(g); log.push(p.item); if (p.btn === 'claim') { X.__sent.length = 0; vm.runInContext('onbNextPress("claim")', X); if (X.__sent.length) claim(g); } else if (p.btn === 'small_hut') { const m = dig(g); if (m && m.text === DOOR_TXT) no++; take(m); } else if (p.target) { g.x = p.target.x; g.y = p.target.y; } else {   // 말한 낱말 쪽으로 말한 걸음만 — 자리는 안 훔쳐본다
        const w = /— (.+?)으로 (\d+)걸음 옮기십시오/.exec(p.t); if (!w) break; let u = 0, q = 0; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32; if (DW(Math.cos(a), Math.sin(a)) === w[1]) { u += Math.cos(a); q += Math.sin(a); } } const h = Math.hypot(u, q); g.x += u / h * 32 * w[2]; g.y += q / h * 32 * w[2]; } } return { log, no, site: !!site(g.playerId), n: mine(g.playerId).length }; };

    if (arm === 'on' || arm === 'off' || arm === 'bait') {
      const g = body('a', BAD); H.handlePlayerInput(g, J({ type: 'lot_probe' })); const pv = last('a', 'lot_preview'); claim(g);
      out.claim = { n: mine('a').length, wood: g.inventory.wood, text: (last('a', 'notice') || {}).text, pv: pv && [pv.cells.length, pv.door || null, !!pv.gate], cfg: cfg.door || null };
      const F0 = H._t2424Field(v.id), it = [...F0.site]; if (F0.mk) { while (F0.mk) if (F0.mk.next().done) F0.mk = null; }
      const L = [...F0.site].map((k) => { const x = F(k / 131072); return [x, k - x * 131072]; }); out.sites = [L.length, L.filter(([x, y]) => (H._t2438HutNo && H._t2438HutNo(x, y))).length];
    }
    if (arm === 'on') {
      const g = H.players.get('a'); X.myPlayerId = 'a'; let bad = 0, n = 0;   // 빈터 안 마른 칸마다 화면이 고른 자리
      for (let y = -9; y <= 9; y += 2) for (let x = -9; x <= 9; x += 2) { const p = { x: C(F(z.x / 32) + x), y: C(F(z.y / 32) + y) }; if (H.isTerrainBlockedLocal(p.x, p.y)) continue; X.myAbsPredicted = p; X.__lot = { x: z.x, y: z.y, r: z.rPx }; const s = vm.runInContext('onbLotSpot(__c, __lot, DW)', X); if (s && s.x != null && !s.far) { n++; if (H._t2438HutNo(F(s.x / 32), F(s.y / 32))) bad++; } }
      out.pick = [n, bad];
      const t = [[0, -1], [-1, 0], [1, 0], [-1, -1], [1, -1]].map(([a, b]) => [BAD[0] + a, BAD[1] + b]).find((c) => !(H._t2438HutNo && H._t2438HutNo(c[0], c[1])) && H._t1392Cells('a', c[0], c[1]).every((q) => !q.why)); if (t) { g.x = C(t[0]); g.y = C(t[1]); claim(g); } out.moved = [t, mine('a').length]; for (const c of mine('a')) H.claims.delete(c.id);
    }
    if (arm !== 'off') { const p12 = [BAD[0], BAD[1] - 1]; plant('g', BAD); for (let i = 0; i < 3; i++) H.claims.set('g_n' + i, { id: 'g_n' + i, ownerPid: 'g', ownerName: 'g', x: (BAD[0] - 1 + i) * 32, y: (BAD[1] - 2) * 32, w: 32, h: 32, kind: 'personal' });   // 넓힌 뒤에도 옛 가운데에 선 손님
      const g = body('g', BAD); dig(g); const s = site('g'); out.twelve = [!!s, s && s.data.y0 === p12[1] - 1]; if (s) H.buildings.delete(s.id); for (const c of mine('g')) H.claims.delete(c.id); }
    if (arm !== 'off') { plant('b', BAD); const g = body('b', BAD); g.inventory = { wood: 9, stone: 6 }; out.fix = follow(g, 24); out.left = g.inventory; if (arm === 'on') { for (const c of mine('b')) H.claims.delete(c.id); const s = site('b'); H.buildings.delete(s.id); } }
    if (arm === 'on') {
      { plant('e', BAD); const g = body('e', BAD); g.inventory = { wood: 0, stone: 0 }; take(dig(g)); out.poor = plan(g); }   // 재료가 없으면 무엇이 몇 개
      for (const c of mine('e')) H.claims.delete(c.id);
      { plant('d', BAD); for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (Math.max(Math.abs(x), Math.abs(y)) > 1) { const k = `w${x}_${y}`; H.claims.set(k, { id: k, ownerPid: 'other', ownerName: 'o', x: (BAD[0] + x) * 32, y: (BAD[1] + y) * 32, w: 32, h: 32, kind: 'personal' }); }
        const g = body('d', BAD), m = dig(g); take(m); out.move = [m.hutNo && !m.hutNo.way, plan(g)]; H.claims.delete('d_4'); out.move.push(plan(g).t); for (const c of mine('d')) H.claims.delete(c.id); out.move.push(plan(g).item, vm.runInContext('onbHutNo', X)); for (const c of mine('other')) H.claims.delete(c.id); }
      { const c = [F(z.x / 32), F(z.y / 32)], ok = [...H._t2424Field(v.id).site].map((k) => { const x = F(k / 131072); return [x, k - x * 131072]; }).sort((a, b) => Math.hypot(a[0] - c[0], a[1] - c[1]) - Math.hypot(b[0] - c[0], b[1] - c[1]))[0]; plant('f', ok); const g = body('f', ok), b = { id: 'bf', type: 'campfire', ownerId: 'f', x: C(ok[0] - 1), y: C(ok[1]), floor: 0, data: {} }; H.buildings.set('bf', b); try { H.rebuildSpatial && H.rebuildSpatial(); } catch (e) {} if (H.qtInsert) H.qtInsert(b);
        const m = dig(g); out.own = [m.text, m.hutNo && m.hutNo.own]; take(m); out.own.push(plan(g).t); H.buildings.delete('bf'); out.own.push(plan(g).item); }
    }
    if (arm === 'off') { plant('b', BAD); const n = body('b', BAD), m = dig(n); delete m.who; out.dig = m; }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2438_CHILD: arm }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) }); });
});
(async () => {
  const [O, D, A] = await Promise.all(['on', 'off', 'bait'].map(run));
  if (process.argv.includes('-v')) console.log(J({ O, D, A }, null, 1));
  for (const [k, r] of Object.entries({ 켬: O, 끔: D, 미끼: A })) if (r.err) ok(false, `존 아이 ${k}`, r.err);
  if (O.err || D.err || A.err) { console.log(`통과 ${pass} · 실패 ${fail}`); process.exit(1); }
  ok(O.claim.n === 0 && O.claim.wood === 40 && /움집 문 앞\(해 지는 남쪽/.test(O.claim.text) && /한두 칸 옮겨/.test(O.claim.text), '★① 움집 문 앞이 물인 자리는 터로 안 잡힌다 — 까닭 + 옮기라는 말 · 값 안 듦', J([O.claim.n, O.claim.text]));
  ok(J(O.claim.pv) === '[0,true,true]' && O.claim.cfg === 2, '① 미리보기 · 표에도 실린다', J([O.claim.pv, O.claim.cfg]));
  ok(O.moved[0] && O.moved[1] === 9, '① 한 칸 옮기면 잡힌다', J(O.moved));
  ok(O.sites[0] > 0 && O.sites[1] === 0 && D.sites[1] > 0 && D.sites[0] === O.sites[0] + D.sites[1], '★② 서버가 이끄는 터 자리에 움집을 못 지을 자리 0 · 나머지 자리는 그대로', J([O.sites, D.sites]));
  ok(O.pick[0] > 10 && O.pick[1] === 0, '② 화면이 고르는 자리도 다 움집이 되는 자리', J(O.pick));
  ok(O.fix.site && O.fix.no === 1 && O.fix.n === 12 && O.left.wood === 0 && O.left.stone === 0, '★③ 이미 잡은 터 — 거절 한 번 뒤 칸 말대로 세 칸을 더 잡아 움집터를 판다', J([O.fix, O.left]));
  ok(O.twelve[0] && O.twelve[1], '③ 넓힌 뒤에는 옛 가운데에 서서 눌러도 되는 자리에 파인다', J(O.twelve));
  ok(/나무 9개, 돌 6개/.test(O.poor.t) && /이 집터 그대로는/.test(O.poor.t) && !O.poor.btn, '③ 재료가 없으면 넓힐 재료를 말한다', J(O.poor));
  ok(O.move[0] && /사유지 창 \[Y\]/.test(O.move[1].t) && /9칸을 모두 해제/.test(O.move[1].t) && !O.move[1].btn && /8칸을 모두 해제/.test(O.move[2]) && O.move[3] === '사유지 터 잡기' && O.move[4] === null, '④ 붙일 칸이 없으면 해제하고 다시 잡기 · 다 해제하면 터 잡기로', J(O.move));
  ok(O.own[0] === '자리에 다른 건축물이 있습니다' && O.own[1] && O.own[1].ko === '모닥불' && /내 모닥불이 움집 자리를 막고/.test(O.own[2]) && O.own[3] === '간이 움집 터파기', '⑤ 제 모닥불이 막으면 그 이름 · 치우면 터파기로', J(O.own));
  ok(D.claim.n === 9 && J(D.claim.pv) === '[0,null,false]' && D.claim.cfg === null && J(D.dig) === J({ type: 'notice', text: DOOR_TXT, kind: 'info' }), '★⑥ 끔 = 종전: 그 자리에 잡히고 거절 쪽지는 글자 그대로', J([D.claim, D.dig]));
  ok(A.baitZ[0] === 1 && A.claim.n === 9, '미끼 ㉠ 터 잡기 문이 문 앞을 안 보면 ① 이 빨강', `바꾼 자리 ${A.baitZ[0]} · 잡힌 칸 ${A.claim.n}`);
  ok(A.baitL === 1 && !A.fix.site && A.fix.no > 5, '미끼 ㉡ 칸이 거절을 안 읽으면 ③ 이 빨강(터파기만 되풀이)', `바꾼 자리 ${A.baitL} · 거절 ${A.fix.no}`);
  ok(A.baitZ[1] === 1 && !A.twelve[0], '미끼 ㉢ 되는 자리를 안 고르면 ③ 이 빨강(넓혀도 또 거절)', `바꾼 자리 ${A.baitZ[1]} · ${J(A.twelve)}`);
  console.log(`통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})();
