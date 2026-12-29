#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2453-preserve-lot.js — 상한 묶음이 앞에 있어도 성한 것을 말리고 · 절이고 · 훈제한다 (T2453) ===
// ★왜 [지시 T2453 · 보고/T2449] 굽기는 T2449 로 성한 묶음을 골라 굽지만 보존 가공은 늘 앞 묶음을 집어 "상한 재료로는…"으로 거절했다 — 상한 것을 버리기 전에는 성한 것을 갈무리할 길이 없었다.
// 진짜 존(이 프로세스 · 마을 0)에 묶음을 쥔 사람과 시설을 세우고, 존이 낸 시설 창 쪽지를 제품 창에 그려 그 단추가 보낸 쪽지를 그대로 존에 넣는다. 「지금 할 일」도 제품 글자로 묻는다.
//   ① [상함3 · 성함3] 세 가공 다: 단추 세 번에 성한 셋이 나오고 상한 셋은 가방에 · 곁재료(소금 · 땔감)는 셋만 줆 · 창의 재료 단계가 성한 것 · "성한 것을 씁니다" 줄 · 칸이 훈제 · 말리기를 권함 · 다 쓰면 단추가 꺼지고 칸도 안 권함
//   ② 앞이 안 상했으면([성함3 · 상함3] · [시듦3 · 성함3]) 쪽지가 종전 글자 그대로 · 앞에서부터 · 다 상했으면([상함3]) 단추가 꺼지고 칸도 안 권함(아무것도 안 줆)
//   ③ 가장 많은 종이 다 상했으면 성한 종의 줄이 서고 그 종이 말려진다
//   ④ 서버 문: 한 번에 여럿(`amount`)인데 고른 묶음이 모자라면 · 없는 묶음이면 아무것도 안 줄고 알림 · 딱 맞으면 다 · 상한 묶음을 고르면 종전 거절 · 꽉 찬 시설이면 안 줆 · 안 고른 쪽지는 종전대로 앞 묶음(있는 만큼)
//   ⑤ 되돌림 `T2453_PRESERVE_LOT=0`: 창 줄에 고름 없음 · 서버도 고름을 안 봄 · 칸도 종전 셈
// 미끼: ㉠ 서버가 고름을 안 봄 → ① · ㉡ 단추가 묶음을 안 실음 → ① · ㉢ 칸이 상한 것도 셈 → ② · ㉣ 다른 종으로 안 넘어감 → ③
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), ZF = path.join(ROOT, 'server', 'zone.js');
const LOB = rd('public/client/70-lobby.js'), PANEL = rd('public/client/50-i-panel.js'), ZSRC = rd('server/zone.js'), DW = require(path.join(ROOT, 'public/dir-word.js'));
const ARM = process.env.T2453_ARM || '';   // 아이 — off = 되돌림 · pick · kind = 바꾼 존
const DIR = require('./lib-tmp').dir('t2453'), TMP = path.join(DIR, `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(43453)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', PRESERVE_DAYS_DRY: '0.000001', PRESERVE_DAYS_SMOKE: '0.000001', PRESERVE_DAYS_PICKLE: '0.000001' });
if (ARM === 'off') process.env.T2453_PRESERVE_LOT = '0'; else delete process.env.T2453_PRESERVE_LOT;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 가공 셋 — 시설 · 줄 · 날것 · 곁재료
const W = { 말리기: { b: 'drying_rack', id: 'dry_fish', it: 'crucian' }, 절이기: { b: 'workbench', id: 'pickle_fish', it: 'crucian', aux: 'salt' }, 훈제: { b: 'campfire', id: 'smoke_meat', it: 'meat_raw', aux: 'wood' } };
const BAGS = { '상함3·성함3': [[3, 0], [3, 0.9]], '성함3·상함3': [[3, 0.9], [3, 0]], '시듦3·성함3': [[3, 0.3], [3, 0.9]], '상함3': [[3, 0]] };

// ── 제품 화면 — 존이 낸 시설 창 쪽지로 창을 그리고 · 「지금 할 일」을 묻는다 ─────────────────
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();
const pfn = (src, n) => { const i = src.indexOf(`  function ${n}(`); return i < 0 ? '' : src.slice(i, src.indexOf('\n  }\n', i) + 5); };
function screen(lob, panel, cfg) {
  const sent = [], mk = () => { const o = { style: {}, dataset: {}, classList: { add() {}, remove() {}, contains: () => false }, appendChild: (c) => c, addEventListener() {}, setAttribute() {}, innerHTML: '', btns: [], querySelector: () => null,
    querySelectorAll: (q) => { if (q !== '[data-fmake]') return []; o.btns = [...o.innerHTML.matchAll(/data-fmake="([^"]+)"( disabled)?/g)].map((m) => ({ dataset: { fmake: m[1] }, off: !!m[2] })); return o.btns; } }; return o; };
  const X = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, setTimeout() {}, setInterval() {}, document: { getElementById: () => null, createElement: mk, body: mk(), addEventListener() {} }, innerWidth: 1440, innerHeight: 900,
    uiCfg: Object.assign({ cookTox: 1, grillLot: 1 }, cfg), window: { addEventListener() {} }, conns: new Map(), primaryZoneId: 'hanbando', localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(m), myPlayerId: 'me', CL_BUILDING_SIZE: 32,
    isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false, updateHud() {}, showNotice() {}, myLots: {}, inventory: {}, dishes: [], cookRecipes: {}, myFacility: null, facilityPick: {}, itemIconHtml: () => '', itemKo: (k) => k, renderSide() {}, PRESERVE_STAGE_COLOR: {}, PRESERVE_STAGE_KO: {} };
  vm.createContext(X); vm.runInContext(['cookSpoiled', 'cookPick', 'cookSend', 'cookSpoiledHtml', 'renderFacilityPanel'].map((n) => pfn(panel, n)).join('\n'), X); vm.runInContext(lob, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
  const me = { x: 3216, y: 3216 };
  return {
    // 배부른 손님(곡식 닷새치) · 제 불 곁 · 제 건조대 곁 — 훈제 · 말리기 표는 존이 준 메뉴 그대로
    step: (z, menu) => { const ks = { smoke: new Map(), dry: new Map() }; for (const r of menu) { const v = { label: r.label, outKo: r.outKo, needs: r.needs }; if (r.kind === 'cook') ks.smoke.set(r.from, v); if (r.kind === 'dry') for (const f of (r.fromAny || [r.from])) ks.dry.set(f, v); }
      X.__I = { state: { vid: 1, firstDone: true, contrib: 3 }, greet: { vid: 1, lines: ['', ''], quest: null }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null, itemKo: (k) => k, words: DW.dirWord, wordsCell: 32, wordsNear: 1, day: true, homeOwn: true, toolCfg: { bare: {} }, bodyNeed: { thirst: 0, hunger: 0, cold: 0 },
        bag: Object.assign({}, z.inv, { food: 5 }), lots: z.lots, nearRes: () => null, boardFood: () => null, recipes: {}, bldRecipes: {}, cookRecipes: {}, foodFx: { food: { hunger: 40 }, meat_raw: { hunger: 20 } }, tools: [], held: null, myFire: { x: me.x + 20, y: me.y, lit: true }, myRack: { x: me.x + 20, y: me.y }, smokeKnown: ks.smoke, dryKnown: ks.dry, vvOpenFor: 1, hunger: 90, fed: true };
      const p = vm.runInContext("onbSelfFoodPlan(__I, (k) => ({ k }))", X) || {}; return p.selfFood || ''; },
    press: (F, id) => { X.myFacility = F; const el = mk(); X.__el = el; vm.runInContext('renderFacilityPanel(__el)', X); sent.length = 0; const b = el.btns.find((q) => q.dataset.fmake === id); if (b && !b.off) b.onclick(); return { off: !b || b.off, m: sent.find((m) => m.type === 'preserve') || null, txt: /성한 것을 씁니다/.test(el.innerHTML) }; } };
}

(async () => {
  const kid = (arm, src) => new Promise((done) => { let o = ''; const env = Object.assign({}, process.env, { T2453_ARM: arm }); if (src) { env.T2453_SRC = path.join(DIR, `z-${process.pid}-${arm}.js`); fs.writeFileSync(env.T2453_SRC, src); }
    const c = require('child_process').spawn(process.execPath, [__filename], { env }); c.stdout.on('data', (d) => { o += d; }); c.on('close', () => { const m = /KID (.*)/.exec(o); done(m ? JSON.parse(m[1]) : { err: o.slice(-300) }); }); });
  const G1 = '(T2453_PRESERVE_LOT && Number.isFinite(msg.lotDay))', G2 = 'if (lot || !Array.isArray(r0.from)) return { r, lot };';
  const bait = (arm, a, b) => (LB.count(ZSRC, a) === 1 ? kid(arm, ZSRC.replace(a, () => b)) : Promise.resolve({ err: '자리 없음' }));
  const kids = (ARM || process.env.T2453_TABLE) ? [] : [kid('off'), bait('pick', G1, 'false'), bait('kind', G2, 'return { r, lot };')];
  const _l = console.log, _w = console.warn, _e = console.error; console.log = console.warn = console.error = () => {};
  if (process.env.T2453_SRC) { const ext = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) { return f === ZF ? m._compile(fs.readFileSync(process.env.T2453_SRC, 'utf8'), f) : ext(m, f); }; }
  const H = require(ZF).__testBind(); H.__e2eFreezeZoneDay(true); const today = H.zoneGameDay(), Sp = H.Spoil, MENU = H.preserveMenuPayload();
  console.log = _l; console.warn = _w; console.error = _e;
  let seq = 0;
  const man = (w, rows) => { const got = [], id = `t2453_${process.pid}_${seq++}`, p = { pid: id, playerId: id, id, name: '손님', persistent: false, x: 5000 + seq * 900, y: 5000, floor: 0, hp: 100, maxHp: 100, hunger: 90, thirst: 100, lastDamagedAt: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {},
      isNpc: false, isDown: false, vx: 0, vy: 0, ws: { readyState: 1, send: (s) => { try { got.push(JSON.parse(s)); } catch (e) {} } } };
    let off = rows.length; for (const [n, f, it0] of rows) { const it = it0 || w.it; p.inventory[it] = (p.inventory[it] || 0) + n; H.Lots.moveIn(p, it, [{ d: today - off--, n, e: Sp.shelfOf(it) * (1 - f), t: today }], today, 0, 'carry'); }
    if (w.aux) p.inventory[w.aux] = 9;
    const b = { id: 'b_' + id, dbId: null, type: w.b, ownerId: id, ownerName: '손님', x: p.x + 10, y: p.y, data: {} }; H.buildings.set(b.id, b); if (H.bldGridAdd) H.bldGridAdd(b);
    const q = (f) => { console.log = () => {}; try { return f(); } finally { console.log = _l; } };
    const look = () => ({ inv: Object.assign({}, p.inventory), lots: JSON.parse(J(H.Lots.viewAll(p, p.inventory, today))) }), st = (k) => { const o = {}; for (const l of (look().lots[k] || [])) o[l.stage] = +((o[l.stage] || 0) + l.n).toFixed(3); return o; };
    const send = (m) => { got.length = 0; q(() => H.handlePlayerInput(p, J(m))); return got.filter((x) => x.type === 'notice').map((x) => x.text).join(' | '); };
    return { p, b, look, st, send, F: () => { send({ type: 'facility_ask' }); return got.find((x) => x.type === 'facility'); }, collect: async () => { await sleep(4); q(() => H.doCraftCollect(p, b.id)); const o = {}; for (const k of Object.keys(p.inventory)) if (Sp.PRESERVED_ITEMS[k] && p.inventory[k] > 0) { o[k] = st(k); const L = look().lots[k]; o.f = L && L[0].fresh; delete p.inventory[k]; delete p.lots[k]; } return o; } }; };
  // 창이 켜 준 단추를 많아야 여섯 번 누른다 → 칸 · 처음 창 줄 · 쪽지 · 나온 것 · 남은 날것
  const play = async (S, w, rows) => { const m = man(w, rows), F0 = m.F(), row = (F0.recipes || []).find((r) => r.id === w.id) || {}, r = { step: S.step(m.look(), MENU), can: row.can, stage: row.stage, out: row.outStage, from: row.from, txt: false, sent: [], got: {}, note: '', n: 0, f: null };
    for (let i = 0; i < 6; i++) { const P = S.press(m.F(), w.id); if (!i) r.txt = P.txt; if (P.off) break; r.sent.push(P.m); const nt = m.send(P.m), c = await m.collect(); if (r.f == null && c.f != null) r.f = +c.f.toFixed(2); delete c.f; if (!Object.keys(c).length) { r.note = nt; break; } r.n++; for (const k of Object.keys(c)) for (const s of Object.keys(c[k])) { r.got[k] = r.got[k] || {}; r.got[k][s] = (r.got[k][s] || 0) + c[k][s]; } }
    r.raw = {}; for (const it of new Set(rows.map((x) => x[2] || w.it))) r.raw[it] = m.st(it); if (w.aux) r.aux = 9 - m.p.inventory[w.aux]; r.end = S.step(m.look(), MENU); return r; };
  const all = async (lob, panel, cfg) => { const S = screen(lob, panel, cfg), o = {}; for (const w of Object.keys(W)) { o[w] = {}; for (const k of Object.keys(BAGS)) o[w][k] = await play(S, W[w], BAGS[k]); } return o; };
  const MIX = [[5, 0, 'crucian'], [3, 0.9, 'trout']], mix = async (S) => play(S, W.말리기, MIX);
  const ON = ARM === 'off' ? {} : { preserveLot: 1 }, quit = (c) => { for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} } process.exit(c); };
  const STEP = { 말리기: 'dry', 훈제: 'smoke' }, BAD = '상함3·성함3', stages = (g) => Object.values(g)[0] || {};
  const show = (R) => { for (const w of Object.keys(R)) for (const k of Object.keys(R[w])) { const r = R[w][k]; console.log(`    ${w} [${k}] 칸 ${STEP[w.slice(0, 3)] ? `「${r.step}」` : '없음'} · 창 ${r.can ? '켜짐' : '꺼짐'} 재료 ${r.stage} · 나옴 ${r.n}번 ${J(r.got)} f ${r.f} · 남은 날것 ${J(r.raw)}${r.note ? ` · ${r.note}` : ''}`); } };
  if (ARM) {
    const S = screen(LOB, PANEL, ON), R = {}; for (const w of Object.keys(W)) R[w] = await play(S, W[w], BAGS[BAD]);
    const X3 = await mix(S), m = man(W.말리기, BAGS[BAD]), L = m.look().lots.crucian[1], nt = m.send({ type: 'preserve', recipe: 'dry_fish', amount: 1, from: 'crucian', lotDay: L.day, lotK: L.k }), S3 = await play(S, W.훈제, BAGS['상함3']);
    console.log('KID ' + J({ R, mix: X3, nt, left: m.st('crucian'), spStep: S3.step })); quit(0);
  }
  console.log('\n=== 상한 묶음을 두고 말리기 · 절이기 · 훈제 (T2453) ===');
  const S0 = screen(LOB, PANEL, ON), R = await all(LOB, PANEL, ON), X3 = await mix(S0); show(R); show({ '말리기(두 종)': { '붕어 상함5 · 송어 성함3': X3 } });
  if (process.env.T2453_TABLE) quit(0);
  const t1 = (a, w) => a.can && a.txt && a.stage === 'fresh' && a.out !== 'spoiled' && a.n === 3 && Object.keys(a.got).length === 1 && J(stages(a.got)) === '{"fresh":3}' && J(a.raw[W[w].it]) === '{"spoiled":3}' && (!W[w].aux || a.aux === 3) && (!STEP[w] || (a.step === STEP[w] && a.end !== STEP[w]));
  for (const w of Object.keys(W)) ok(t1(R[w][BAD], w), `① ${w}: 상한 묶음이 앞이어도 성한 셋만 나온다`, J(R[w][BAD]));
  const plain = (w) => J({ type: 'preserve', recipe: W[w].id, amount: 1 }), t2 = (Q, w) => { const a = Q[w]['성함3·상함3'], b = Q[w]['시듦3·성함3'], c = Q[w]['상함3'];
    return a.n === 3 && a.sent.every((m) => J(m) === plain(w)) && J(stages(a.got)) === '{"fresh":3}' && J(a.raw[W[w].it]) === '{"spoiled":3}' && b.n === 6 && b.sent.every((m) => J(m) === plain(w)) && J(stages(b.got)) === '{"wilt":3,"fresh":3}' && !c.can && c.n === 0 && J(c.raw[W[w].it]) === '{"spoiled":3}' && (!STEP[w] || (a.step === STEP[w] && b.step === STEP[w] && c.step !== STEP[w])); };
  for (const w of Object.keys(W)) ok(t2(R, w), `② ${w}: 앞이 안 상했으면 쪽지 그대로 · 앞에서부터 · 다 상했으면 단추도 칸도 없음`, J(['성함3·상함3', '시듦3·성함3', '상함3'].map((k) => [R[w][k].n, R[w][k].got, R[w][k].step])));
  const t3 = (x) => x.step === 'dry' && x.can && x.from === 'trout' && J(x.got) === '{"dried_trout":{"fresh":3}}' && J(x.raw) === '{"crucian":{"spoiled":5},"trout":{}}' && x.end !== 'dry';
  ok(t3(X3), '③ 가장 많은 종이 다 상했으면 성한 종이 말려진다', J(X3));
  // ④
  const ask = (w, rows, i, o, pre) => { const m = man(W[w], rows), L = m.look().lots[W[w].it][i]; if (pre) pre(m); const nt = m.send(Object.assign({ type: 'preserve', recipe: W[w].id, amount: 1, from: W[w].it, lotDay: L.day, lotK: L.k }, o)); return { nt, raw: m.st(W[w].it), aux: W[w].aux ? 9 - m.p.inventory[W[w].aux] : 0, q: ((m.b.data || {}).queue || []).length }; };
  const B = BAGS[BAD], same = (r, re) => re.test(r.nt) && J(r.raw) === '{"spoiled":3,"fresh":3}' && r.aux === 0;
  const g = { many: ask('훈제', B, 1, { amount: 4 }), gone: ask('훈제', B, 1, { lotDay: 1, lotK: 1 }), exact: ask('훈제', B, 1, { amount: 3 }), bad: ask('훈제', B, 0, {}), none: ask('말리기', [[2, 0.9], [2, 0.9]], 0, { lotDay: undefined, lotK: undefined, from: undefined, amount: 9 }), odd: ask('말리기', B, 1, { from: 'wood' }),
    full: ask('훈제', B, 1, {}, (m) => { m.b.data.queue = Array.from({ length: 5 }, (_, i) => ({ id: 'x' + i, kind: 'cook', label: 'x', owner: m.p.playerId, startAt: Date.now(), doneAt: Date.now() + 1e6, items: {} })); }) };
  ok(same(g.many, /그 묶음에 .*4개 있어야/) && g.many.q === 0 && same(g.gone, /그 묶음에 .*1개 있어야/) && J(g.exact.raw) === '{"spoiled":3}' && g.exact.aux === 3 && g.exact.q === 1 && same(g.bad, /상한 재료로는/) && same(g.full, /대기열이 찼습니다/) && J(g.none.raw) === '{}' && g.none.q === 1 && J(g.odd.raw) === '{"spoiled":3,"fresh":2}', '④ 서버 문 — 모자란 묶음 · 없는 묶음 · 딱 맞음 · 상한 것 고름 · 꽉 참 · 안 고름', J(g));
  // ⑤ · 미끼
  const [off, bp, bk] = await Promise.all(kids), O = off.R || {};
  ok(!off.err && Object.keys(W).every((w) => O[w].n === 0 && J(O[w].sent) === `[${plain(w)}]` && /상한 재료로는/.test(O[w].note) && !O[w].txt) && /상한 재료로는/.test(off.nt) && J(off.left) === '{"spoiled":3,"fresh":3}' && off.mix.from === 'crucian' && !off.mix.can && off.spStep === 'smoke' && /T2453_PRESERVE_LOT \? \{ preserveLot: 1 \} : null/.test(ZSRC), '⑤ 되돌림 = 종전(앞 묶음을 집어 거절)', J(off));
  console.log('\n미끼');
  ok(!bp.err && bp.R.말리기.can && !t1(bp.R.말리기, '말리기') && bp.R.말리기.n === 0, '미끼 ㉠ 서버가 고름을 안 봄 → ① 빨강 — 바꾼 자리 1곳', J(bp.err || bp.R.말리기.note));
  const swap = (src, a, b) => ({ n: LB.count(src, a), s: src.replace(a, () => b) });
  const b2 = swap(PANEL, 'recipe: id, amount: 1 }, r.pick)', 'recipe: id, amount: 1 }, null)'), r2 = b2.n === 1 ? await play(screen(LOB, b2.s, ON), W.절이기, B) : null;
  ok(!!r2 && r2.can && r2.n === 0 && !t1(r2, '절이기'), '미끼 ㉡ 단추가 묶음을 안 실음 → ① 빨강 — 바꾼 자리 1곳', `${b2.n} ${r2 && r2.note}`);
  const b3 = swap(LOB, "a + (l && l.stage !== 'spoiled' ? +l.n || 0 : 0)", 'a + (+l.n || 0)'), r3 = b3.n === 1 ? await all(b3.s, PANEL, ON) : null;
  ok(!!r3 && !t2(r3, '말리기') && !t2(r3, '훈제') && r3.훈제['상함3'].step === 'smoke', '미끼 ㉢ 칸이 상한 것도 셈 → ② 빨강 — 바꾼 자리 1곳', `${b3.n}`);
  ok(!bk.err && t1(bk.R.말리기, '말리기') && !t3(bk.mix) && !bk.mix.can, '미끼 ㉣ 다른 종으로 안 넘어감 → ③ 빨강 — 바꾼 자리 1곳', J(bk.err || bk.mix));
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  quit(fail ? 1 : 0);
})().catch((e) => { console.error(e && e.stack); process.exit(1); });
