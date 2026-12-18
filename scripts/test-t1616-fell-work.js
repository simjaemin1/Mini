#!/usr/bin/env node
// @regress
// @bait 2   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
// === scripts/test-t1616-fell-work.js — T1616: 나무 베는 품 = 굵기(단면) ÷ 한 타 몫(도끼 재질 · 숙련) (손잡이 `T1616_FELL_WORK` · 끔 기본) ==========
//   ★[T1616 · 재민 판정 111 · T1600 "가"] 그루 무게(kg)는 평균 그대로 두고 쓰러뜨리는 품만 식으로: m(r) = 3 × (2.5 + r/3) × F → 지름(Jenkins 2003) → 단면 S →
//   한 타 몫 a = a0(재질) × (1 + 2 × 숙련비) → 타마다 깎아 합 ≥ S 면 쓰러진다. 나무꾼 몸도 같은 함수(`server/fell-work.js`).
//   ① 순수 식(모듈 직접) — 지름 · 단면이 무게에 커짐 · 타 수가 r 에 이어짐(튀는 자리 0) · 돌 < 청동 · 숙련비로 a 가 이어서 · 평균 단 수 6.5 · 단 수 나누기 결정적 · 난수 · 벽시계 0.
//   ② 켬 통합 — 진짜 서버 함수(`gatherResource` · `doCraft` · `doEquip`)를 가짜 소켓 사람으로 부른다(새 프로세스 · 손잡이는 모듈 머리에서 읽힌다):
//      굵은 그루가 더 많은 타 · 조잡 대 정품(재질 칸 = 돌 · 같은 타 수 · 내구만 갈린다) · 타마다 닳음 −1 · 재질을 만든 재료에서 읽음(청동 · 쇠 띠) · 화면 hp.
//   ③ 코너 여섯 — ① 치다가 떠남 ② 둘이 같이 침 ③ 도끼가 치는 도중 부러짐 ④ 어린나무 · 한 타 미만 ⑤ 켬에서 저장 → 끔으로 다시 뜸 ⑥ `T1135_FUEL_EQ` 켬과 같이.
//   ④ 끔 통합 — 정품 1타 · 조잡 2타 · 전리품 3 + floor(r/3) 그대로(자명 통과 금지 대조).
//   ⑤ 미끼 둘(사본 · `T1616_MUTANT`) — 굵기를 안 읽는 사본(S 를 상수로) · 재질을 안 읽는 사본(a0 를 상수로) — 각각 빨강이어야 한다.
const path = require('path');
const fs = require('fs');
const Module = require('module');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const FW_REL = path.join('server', 'fell-work.js');

// ─────────────────────────────── 미끼 사본 표 — 한 곳만 바꾼다 ───────────────────────────────
const MUT = {
  thick: [`function sectionCm2(r, kind, sp, F, U) { return sectionOf(diameterCm(massKg(r, kind, F, U), isConifer(sp))); }`, `function sectionCm2(r, kind, sp, F, U) { return 60; }`],
  mat: [`const a0 = A0[band] > 0 ? A0[band] : A0.stone;`, `const a0 = 8;`],
};
function mutate(src, name) { const [a, b] = MUT[name]; const n = src.split(a).length - 1; return { src: src.replace(a, b), n }; }
function loadFW(src) { const m = new Module(path.join(ROOT, FW_REL), module); m.filename = path.join(ROOT, FW_REL); m.paths = Module._nodeModulePaths(path.dirname(m.filename)); m._compile(src, m.filename); return m.exports; }

// ─────────────────────────────── 아이 — 한 판 재고 JSON 한 줄 ───────────────────────────────
if (process.env.T1616_CHILD === '1') {
  require('./lib-port').noCentral();
  const STEP = process.env.T1616_STEP || 'main';
  const TMP = process.env.T1616_DB || `/tmp/test-t1616-${process.pid}.db`;
  if (!process.env.T1616_DB) for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(41000));
  process.env.DB_PATH = TMP;
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  process.env.LATENCY_MS = '0';
  process.env.FISH_TICK_MS = '999000';
  const _l = console.log, _w = console.warn, _e = console.error;
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const mutName = process.env.T1616_MUTANT || '';
  let mutN = 0;
  if (mutName) {   // 미끼 — 정본 파일을 읽어 한 곳만 바꾼 사본으로 싣는다(파일 무변)
    const old = Module._extensions['.js'], target = path.join(ROOT, FW_REL);
    Module._extensions['.js'] = function (m, f) { if (f !== target) return old(m, f); const r = mutate(fs.readFileSync(f, 'utf8'), mutName); mutN = r.n; m._compile(r.src, f); };
  }
  const Zone = require(path.join(ROOT, 'server', 'zone.js'));
  const H = Zone.__testBind();
  const LDB = require(path.join(ROOT, 'server', 'zone-local-db.js'));
  const FW = H.FellWork;
  const out = { step: STEP, knob: H.T1616_FELL_WORK, mutN };
  let _pid = 0, _rid = 0;
  const mkPlayer = (x, y) => {
    const notices = [], msgs = [];
    const ws = { readyState: 1, send: (s) => { try { const o = JSON.parse(s); msgs.push(o); if (o.type === 'notice') notices.push(o); } catch (e) {} } };
    return { pid: `t1616p${++_pid}`, playerId: `t1616_${_pid}`, name: '나무꾼', ws, x, y, floor: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {},
      equipped: null, hotkey1: null, tribeId: null, hunger: 100, thirst: 100, oreCarry: {}, oreLedger: {}, craftSkill: {}, lastAttackAt: 0, lastRangedAt: 0,
      vp: 0, isDown: false, persistent: false, notices, msgs };
  };
  const give = (p, inv) => { for (const [k, v] of Object.entries(inv)) p.inventory[k] = (p.inventory[k] || 0) + v; };
  const craftEquip = (p, name) => { const r = H.RECIPES[name]; give(p, r.cost); H.doCraft(p, name); const inst = p.toolItems.find((t) => t.type === name); if (inst) H.doEquip(p, inst.id); return inst || null; };
  const tag = STEP + '_' + process.pid;
  const mkTree = (r, o = {}) => { const n = ++_rid; return { id: `t1616_${tag}_${n}`, seedKey: o.seedKey || `t1616k_${tag}_${n}`, isSeed: true, x: 3000 + n * 80, y: 3000 + (n % 7) * 40, type: o.type || 'tree', hp: o.type === 'sapling' ? 1 : 3, maxHp: o.type === 'sapling' ? 1 : 3, r, h: 80, sp: o.sp || 'oak' }; };
  const put = (r) => { H.resources.set(r.id, r); return r; };
  const near = (r) => mkPlayer(r.x + 10, r.y);
  // 한 그루를 쓰러뜨릴 때까지 — 타 수 · 타마다 hp · 내구 · 목재
  function fell(tool, r, opt = {}) {
    const t = put(opt.tree || mkTree(r, opt)); const p = opt.player || near(t);
    const inst = opt.inst || craftEquip(p, tool);
    const S = H._t1616S(t), wood0 = p.inventory.wood || 0;
    const exp = (H.lootOfResource(t) || {}).wood;
    const o = { r, S: +S.toFixed(4), expWood: exp, hits: 0, hp: [], cut: [], d: [], wood: [], gone: false };
    for (let i = 0; i < 80 && H.resources.has(t.id); i++) {
      const w1 = p.inventory.wood || 0;
      H.gatherResource(p, t); o.hits++;
      o.hp.push(t.hp); o.cut.push(+H._t1616CutOf(t).toFixed(4)); o.d.push(inst ? inst.d : null); o.wood.push((p.inventory.wood || 0) - w1);
    }
    o.gone = !H.resources.has(t.id); o.gotWood = (p.inventory.wood || 0) - wood0; o.p = p; o.t = t; o.inst = inst;
    return o;
  }
  const strip = (o) => { const c = Object.assign({}, o); delete c.p; delete c.t; delete c.inst; return c; };
  const RS = [4, 8, 12, 16, 20];
  if (STEP === 'main') {
    // ── 굵기 다섯 점 × 도끼 둘(조잡 · 정품) ──
    out.tab = { crude: RS.map((r) => strip(fell('crude_axe', r))), axe: RS.map((r) => strip(fell('axe', r))) };
    out.pine = strip(fell('axe', 12, { sp: 'pine' })); out.oak12 = strip(fell('axe', 12, { sp: 'oak' }));
    // ── 재질을 만든 재료에서 읽는다 — 같은 정품 도끼를 청동 · 쇠 재료로 만든 것으로 바꿔 읽힌다(레시피 칸을 잠깐 바꾼다) ──
    const cost0 = H.RECIPES.axe.cost; out.mat = {};
    for (const [k, c] of [['stone', cost0], ['bronze', { wood: 5, copper: 2, tin: 1 }], ['iron', { wood: 5, iron: 2 }]]) {
      const t = put(mkTree(16)); const p = near(t); const inst = craftEquip(p, 'axe'); H.RECIPES.axe.cost = c;
      let n = 0; for (let i = 0; i < 80 && H.resources.has(t.id); i++) { H.gatherResource(p, t); n++; } H.RECIPES.axe.cost = cost0;
      out.mat[k] = { hits: n, S: +H._t1616S(t).toFixed(4) };
    }
    // ── 화면 — 한 타 뒤 hp 가 (1 − cut/S) × maxHp 를 가리킨다 · 저장 hp 칸(seedHp)은 안 건드린다 ──
    { const t = put(mkTree(16)); const p = near(t); craftEquip(p, 'crude_axe'); H.gatherResource(p, t);
      const S = H._t1616S(t), c = H._t1616CutOf(t);
      out.view = { hp: t.hp, want: +(t.maxHp * (1 - c / S)).toFixed(6), maxHp: t.maxHp, seedHp: H.seedHp.has(t.seedKey), cut: c }; }
    // ── 평균 단 수 — 반경 균등 4~20 · 자리마다 다른 씨 ──
    { let s = 0, n = 4000, mn = 99, mx = 0; for (let i = 0; i < n; i++) { const r = 4 + 16 * (i + 0.5) / n; const w = H.lootOfResource({ type: 'tree', x: i * 7.31, y: i * 3.17, r }).wood; s += w; mn = Math.min(mn, w); mx = Math.max(mx, w); } out.mean = { mean: s / n, mn, mx }; }
    // ── 코너 ① 치다가 떠남 — 두 타 치고 떠난다 → 깎은 몫이 남는다 → 청크가 꺼졌다 켜지면(같은 씨 새 개체) 깎인 채 선다 ──
    { const t = put(mkTree(16, { seedKey: `t1616_c1_${tag}` })); const p = near(t); craftEquip(p, 'crude_axe'); H.gatherResource(p, t); H.gatherResource(p, t);
      const S = H._t1616S(t), c = H._t1616CutOf(t); p.x += 5000;
      const fresh = mkTree(16, { seedKey: t.seedKey }); H._t1616Apply(fresh);
      out.c1 = { cut: c, S, left: t.hp, fresh: fresh.hp, want: +(3 * (1 - c / S)).toFixed(6), stillThere: H.resources.has(t.id), seedHp: H.seedHp.has(t.seedKey) }; }
    // ── 코너 ② 둘이 같이 침 — 깎은 몫이 합쳐지고 마지막 타를 친 쪽이 전리품 ──
    { const t = put(mkTree(16)); const A = near(t), B = near(t); craftEquip(A, 'crude_axe'); craftEquip(B, 'axe');
      const solo = fell('crude_axe', 16).hits; let n = 0, last = null;
      for (let i = 0; i < 80 && H.resources.has(t.id); i++) { const who = (i % 2 === 0) ? A : B; H.gatherResource(who, t); n++; last = who === A ? 'A' : 'B'; }
      out.c2 = { n, solo, last, wA: A.inventory.wood || 0, wB: B.inventory.wood || 0, exp: (H.lootOfResource(t) || {}).wood }; }
    // ── 코너 ③ 치는 도중 도끼가 부러짐 — 깎은 몫은 남고 다음 타는 도구 문이 막는다 ──
    { const t = put(mkTree(20)); const p = near(t); const inst = craftEquip(p, 'crude_axe'); inst.d = 2;
      H.gatherResource(p, t); const c1 = H._t1616CutOf(t); H.gatherResource(p, t); const c2 = H._t1616CutOf(t);   // 두 번째 타에 d=0 → 깨짐
      const broke = !p.toolItems.some((x) => x.id === inst.id), hp1 = t.hp; p.notices.length = 0; H.gatherResource(p, t);
      const gate = p.notices.length ? p.notices[p.notices.length - 1].text : null;
      const c3 = H._t1616CutOf(t); const q = near(t); craftEquip(q, 'axe'); let more = 0; while (H.resources.has(t.id) && more < 50) { H.gatherResource(q, t); more++; }
      out.c3 = { c1, c2, c3, broke, hpSame: t.hp === hp1 || !H.resources.has(t.id), gate, more, total: 2 + more, S: H._t1616S(t), solo: fell('crude_axe', 20).hits, stillHad: H.resources.has(t.id) }; }
    // ── 코너 ④ 어린나무 · 그루터기 단계(r 작음) — 한 타 미만이면 첫 타에 쓰러진다 · 남은 몫만 ──
    { const small = fell('axe', 0.5, { type: 'sapling' }), min = fell('axe', 1.8, { type: 'sapling' });
      out.c4 = { small: strip(small), min: strip(min), a: FW.perHit('stone', 0) }; }
    // ── 표 한 줄 — 평균 그루(r 12) 타 수 · 굵기 다섯 점의 단면 ──
    out.S = RS.map((r) => +H._t1616S(mkTree(r)).toFixed(3));
  }
  if (STEP === 'persistA') {   // 켬에서 저장 — 깎은 몫이 fell_cut 에 적힌다 · 저장 hp 칸은 그대로
    const t = put(mkTree(16, { seedKey: 'T1616_persist_tree' })); const p = near(t); craftEquip(p, 'crude_axe'); H.gatherResource(p, t); H.gatherResource(p, t);
    let rows = []; try { rows = LDB.db.prepare('SELECT res_key, cut FROM fell_cut').all(); } catch (e) { rows = null; }
    out.A = { cut: H.fellCut.get('T1616_persist_tree') || 0, rows, seedHp: H.seedHp.has('T1616_persist_tree'), hp: t.hp, S: H._t1616S(t) };
  }
  if (STEP === 'persistC') {   // 켬으로 다시 뜸 — 깎은 몫을 읽어 깎인 채 선다
    const fresh = mkTree(16, { seedKey: 'T1616_persist_tree' }); const hp0 = fresh.hp; H._t1616Apply(fresh);
    out.C = { size: H.fellCut.size, cut: H.fellCut.get('T1616_persist_tree') || 0, hp0, hp: fresh.hp, S: H._t1616S(fresh) };
  }
  if (STEP === 'persistB') {   // 끔으로 다시 뜸 — 온전한 나무로 본다(깨지지 않는다)
    const fresh = mkTree(16, { seedKey: 'T1616_persist_tree' }); put(fresh); const p = near(fresh); craftEquip(p, 'axe'); const hp0 = fresh.hp;
    let tblRows = null; try { tblRows = LDB.db.prepare('SELECT COUNT(*) n FROM fell_cut').get().n; } catch (e) {}
    H.gatherResource(p, fresh);
    out.B = { size: H.fellCut.size, hp0, gone: !H.resources.has(fresh.id), wood: p.inventory.wood || 0, expWood: 3 + Math.floor(16 / 3), tblRows };
  }
  if (STEP === 'persistD') {   // 켬 — 이미 벤 그루의 옛 줄은 안 싣는다(벤 장부가 이긴다)
    out.D = { size: H.fellCut.size, has: H.fellCut.has('T1616_persist_tree') };
  }
  if (STEP === 'off') {   // 끔 통합 — 종전
    out.tab = { crude: RS.map((r) => strip(fell('crude_axe', r))), axe: RS.map((r) => strip(fell('axe', r))) };
    let s = 0, n = 4000; for (let i = 0; i < n; i++) { const r = 4 + 16 * (i + 0.5) / n; s += H.lootOfResource({ type: 'tree', x: i * 7.31, y: i * 3.17, r }).wood; } out.mean = { mean: s / n };
    out.sweep = []; for (let r = 4; r <= 20; r += 0.25) out.sweep.push([r, H.lootOfResource({ type: 'tree', x: 1, y: 2, r }).wood, 3 + Math.floor(r / 3)]);
    out.keys = Object.keys(H.lootOfResource({ type: 'tree', x: 1, y: 2, r: 12 })); out.sap = H.lootOfResource({ type: 'sapling', x: 1, y: 2, r: 4 });
    const t = put(mkTree(12)); const p = near(t); craftEquip(p, 'axe'); H.gatherResource(p, t);
    out.one = { gone: !H.resources.has(t.id), fellKeys: H.fellCut.size };
  }
  console.log = _l; console.warn = _w; console.error = _e;
  process.stdout.write('@@T1616 ' + JSON.stringify(out) + '\n');
  if (!process.env.T1616_DB) for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  process.exit(0);
}

// ─────────────────────────────── 부모 — 글자 · 판들 · 단언 ───────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const child = (env) => {
  const r = spawnSync(process.execPath, [__filename], { cwd: ROOT, env: Object.assign({}, process.env, { T1616_CHILD: '1' }, env), encoding: 'utf8', timeout: 600000, maxBuffer: 64 << 20 });
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('@@T1616 '));
  if (!line) { console.log(`  (아이 ${JSON.stringify(env)} 끝 코드 ${r.status} · ${(r.stderr || '').slice(-400)})`); return null; }
  return JSON.parse(line.slice(8));
};
if (process.env.T1616_CHILD !== '1' && !fs.existsSync(path.join(ROOT, FW_REL))) { console.log('  ✗ 식 모듈(`server/fell-work.js`)이 없다 — 옛 제품에는 이 카드의 식이 없다'); console.log('=== T1616: 통과 0 · 실패 1 ==='); process.exit(1); }
const FWSRC = fs.readFileSync(path.join(ROOT, FW_REL), 'utf8');
const FW0 = loadFW(FWSRC);
const near1 = (a, b, tol) => Math.abs(a - b) <= tol;

// ① 순수 식 — 모듈(정본이거나 미끼 사본)을 받아 [이름, 통과, 설명] 목록을 돌려준다(미끼는 같은 목록에서 어느 줄이 빨강인지 본다)
const N_THICK = '지름 · 단면이 그루 무게(굵기)에 대해 커진다(r 이 커지면 S 도 커진다)';
const N_MAT = '한 타 몫이 재질에 따라 갈린다(돌 < 청동)';
function pureChecks(M) {
  const R = [];
  const add = (name, c, d) => R.push([name, !!c, d]);
  const S = (r, sp) => M.sectionCm2(r, 'tree', sp || 'oak', 1, 3);
  let mono = true, prev = 0; for (let r = 4; r <= 20; r += 0.25) { const s = S(r); if (!(s > prev)) mono = false; prev = s; }
  let monoM = true, pD = 0, pS = 0; for (let m = 5; m <= 400; m *= 1.07) { const D = M.diameterCm(m, false), s = M.sectionOf(D); if (!(D > pD && s > pS)) monoM = false; pD = D; pS = s; }
  add(N_THICK, mono && monoM && S(20) > 1.5 * S(4), `S(4)=${S(4).toFixed(1)} · S(12)=${S(12).toFixed(1)} · S(20)=${S(20).toFixed(1)} cm²`);
  add('침엽(소나무 무리)은 같은 무게에서 참나무 무리보다 굵다 · 계수는 Jenkins 2003 표 4', M.diameterCm(20, true) > M.diameterCm(20, false) && M.JENKINS.hard.b0 === -2.0127 && M.JENKINS.hard.b1 === 2.4342 && M.JENKINS.soft.b0 === -2.5356 && M.JENKINS.soft.b1 === 2.4349, `20 kg → 활엽 ${M.diameterCm(20, false).toFixed(2)} · 침엽 ${M.diameterCm(20, true).toFixed(2)} cm`);
  add('종 → 무리: 소나무 · 잣나무 = 침엽 · 참나무 · 모르는 종 = 활엽', M.isConifer('pine') && M.isConifer('jat') && !M.isConifer('oak') && !M.isConifer(undefined) && !M.isConifer('모름'));
  let jump = 0, stepMax = 0, nm = true, nprev = 0; for (let r = 4; r <= 20.0001; r += 0.01) { const n = M.hitsToFell(S(r), 8, 0); if (n < nprev) nm = false; if (nprev) { stepMax = Math.max(stepMax, n - nprev); if (n - nprev > 1) jump++; } nprev = n; }
  add('타 수가 r 에 이어서 커진다(r 을 0.01 바꾸면 타 수는 많아야 1 · 줄지 않는다 · 튀는 자리 0)', nm && jump === 0 && stepMax <= 1, `r 4→20: ${M.hitsToFell(S(4), 8, 0)} → ${M.hitsToFell(S(20), 8, 0)}타 · 튄 자리 ${jump}`);
  let cont = true, ps = S(4); for (let r = 4.01; r <= 20; r += 0.01) { const s = S(r); if (Math.abs(s - ps) / ps > 0.01) cont = false; ps = s; }
  add('단면은 r 에 이어진다(0.01 에 1 % 안 · 옛 floor 계단 없음)', cont);
  add(N_MAT, M.perHit('stone', 0) < M.perHit('bronze', 0) && M.perHit('bronze', 0) === 4 * M.perHit('stone', 0) && M.perHit('iron', 0) === M.perHit('bronze', 0) && M.perHit('stone', 0) === 8, `돌 ${M.perHit('stone', 0)} · 청동 ${M.perHit('bronze', 0)} · 쇠 ${M.perHit('iron', 0)} cm²/타`);
  let sm = true, pa = 0, big = 0; for (let k = 0; k <= 1000; k++) { const a = M.perHit('stone', k / 1000); if (!(a > pa)) sm = false; if (pa) big = Math.max(big, a - pa); pa = a; }
  add('숙련비가 늘면 a 가 이어서 늘어난다(돌 8 → 24 · 0~1 로 잘림)', sm && big < 0.05 && M.perHit('stone', 1) === 24 && M.perHit('stone', 5) === 24 && M.perHit('stone', -1) === 8 && M.perHit('bronze', 0.5) === 64);
  const U = 3; let mean = 0, nn = 0, kgErr = 0; for (let i = 0; i < 4000; i++) { const r = 4 + 16 * (i + 0.5) / 4000; const m = M.massKg(r, 'tree', 1, U); mean += m / U; nn++; }
  add('r ~ 균등 4~20 평균 그루 무게 = 6.5 단(옛 계단의 평균을 그대로 지킨다)', near1(mean / nn, 6.5, 0.01), (mean / nn).toFixed(4));
  let un = 0, uc = 0; for (let i = 0; i < 400; i++) for (let j = 0; j < 100; j++) { const r = 4 + 16 * (i + 0.5) / 400, d = (j + 0.5) / 100; un += M.units(M.massKg(r, 'tree', 1, U), d, U); uc++; }
  add('평균 단 수 6.5 — 단 수를 나눠도(floor + 씨 문턱) 기댓값이 무게 그대로', near1(un / uc, 6.5, 0.02), (un / uc).toFixed(4));
  let ok1 = true, same = true; for (let q = 0; q < 200; q++) { const m = 3 + q * 0.37, d = (q * 0.0137) % 1; const a = M.units(m, d, U), b = M.units(m, d, U); if (a !== b) same = false; if (a !== Math.floor(m / U) && a !== Math.floor(m / U) + 1) ok1 = false; }
  add('단 수 나누기는 결정적이다(같은 m · d 는 같은 답 · 늘 floor 또는 floor+1)', same && ok1);
  add('남는 kg 을 버리지 않는다 — 무게 m 이 같은 d 구간에서 floor/ceil 로만 갈린다(d 가 작으면 올림 · 크면 내림)', M.units(10, 0.1, 3) === 4 && M.units(10, 0.5, 3) === 3 && M.units(9, 0.99, 3) === 3);
  const s0 = M.strike(0, 20, 8), s1 = M.strike(s0.cut, 20, 8), s2 = M.strike(s1.cut, 20, 8);
  add('마지막 타는 남은 몫만 깎는다 · 넘친 몫은 버린다(20 = 8 + 8 + 4)', !s0.done && !s1.done && s2.done && s2.took === 4 && s2.cut === 20 && M.hitsToFell(20, 8, 0) === 3 && M.hitsToFell(7, 8, 0) === 1);
  add('재질 읽기 — 만든 재료에 쇠 → 쇠 · 구리 · 주석 · 청동 → 청동 · 그 밖 → 돌', M.bandOfCost({ wood: 5, stone: 2 }) === 'stone' && M.bandOfCost({ pebble: 2, twig: 1, fiber: 2 }) === 'stone' && M.bandOfCost({ wood: 5, copper: 2 }) === 'bronze' && M.bandOfCost({ bronze: 1 }) === 'bronze' && M.bandOfCost({ iron: 1, copper: 1 }) === 'iron' && M.bandOfCost(null) === 'stone');
  add('숙련비 = 수치 / 그 체계의 최대(0~1 로 자름)', M.skillRatio(5, 10) === 0.5 && M.skillRatio(30, 10) === 1 && M.skillRatio(-1, 10) === 0 && M.skillRatio(3, 0) === 0);
  const m25 = Math.exp(-2.0127 + 2.4342 * Math.log(25));   // 고증 점검 — T1600 표 2: 참나무 지름 25 cm 를 돌 초보(8 cm²/타)로 ≈ 61타(실험 EXARC · Chalain)
  add('고증 — 참나무 25 cm 돌 초보 ≈ 61~62타(ceil) · 숙련(24)이면 21타 · 청동 16타(미확인 띠)', Math.abs(M.diameterCm(m25, false) - 25) < 1e-6 && M.hitsToFell(M.sectionOf(25), M.perHit('stone', 0), 0) >= 61 && M.hitsToFell(M.sectionOf(25), M.perHit('stone', 0), 0) <= 62 && M.hitsToFell(M.sectionOf(25), M.perHit('stone', 1), 0) === 21 && M.hitsToFell(M.sectionOf(25), M.perHit('bronze', 0), 0) === 16, `S ${M.sectionOf(25).toFixed(1)} cm² · 돌 초보 ${M.hitsToFell(M.sectionOf(25), 8, 0)} · 숙련 ${M.hitsToFell(M.sectionOf(25), 24, 0)} · 청동 ${M.hitsToFell(M.sectionOf(25), 32, 0)}`);
  add('F(`T1135_FUEL_EQ` 배수)가 크면 같은 그루가 더 굵다(지름 · 타 수)', M.sectionCm2(12, 'tree', 'oak', 2.2034, 3) > M.sectionCm2(12, 'tree', 'oak', 1, 3) && M.hitsToFell(M.sectionCm2(12, 'tree', 'oak', 2.2034, 3), 8, 0) > M.hitsToFell(M.sectionCm2(12, 'tree', 'oak', 1, 3), 8, 0));
  return R;
}
const noRand = !/Math\.random|Date\.now|new Date|performance\.now/.test(FWSRC.replace(/\/\/.*$/gm, ''));

console.log('\n=== T1616 나무 베는 품 — 굵기(단면) ÷ 한 타 몫(도끼 재질 · 숙련) (`T1616_FELL_WORK`) ===');
console.log('\n① 순수 식(`server/fell-work.js`)');
const P0 = pureChecks(FW0);
for (const [n, c, d] of P0) ok(c, n, d);
ok(noRand, '난수 · 벽시계 0 — 모듈 코드에 Math.random · Date 가 없다');

const Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
ok(/const T1616_FELL_WORK = process\.env\.T1616_FELL_WORK === '1';/.test(Z), '손잡이 — 끔 기본 · `=1` 만 켬');

console.log('\n판 돌리기(새 프로세스 · 켬 · 끔 · T1135 켬 · 저장 → 재기동 → 끔 → 켬)');
const DBP = `/tmp/test-t1616-${process.pid}-persist.db`;
const cleanDb = () => { for (const f of [DBP, DBP + '-wal', DBP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } };
cleanDb();
const ON = child({ T1616_FELL_WORK: '1', T1135_FUEL_EQ: '0', T1146_STONE_RULE: '0' });
const ONF = child({ T1616_FELL_WORK: '1', T1135_FUEL_EQ: '1', T1146_STONE_RULE: '0' });
const OFF = child({ T1616_FELL_WORK: '0', T1616_STEP: 'off', T1135_FUEL_EQ: '0', T1146_STONE_RULE: '0' });
const PA = child({ T1616_FELL_WORK: '1', T1616_STEP: 'persistA', T1616_DB: DBP, T1135_FUEL_EQ: '0' });
const PC = child({ T1616_FELL_WORK: '1', T1616_STEP: 'persistC', T1616_DB: DBP, T1135_FUEL_EQ: '0' });
const PB = child({ T1616_FELL_WORK: '0', T1616_STEP: 'persistB', T1616_DB: DBP, T1135_FUEL_EQ: '0' });
const PD = child({ T1616_FELL_WORK: '1', T1616_STEP: 'persistD', T1616_DB: DBP, T1135_FUEL_EQ: '0' });
cleanDb();
ok(!!(ON && ONF && OFF && PA && PC && PB && PD), '[상황] 일곱 판이 끝까지 돌았다');

// ② ③ 켬 통합 · 코너 — [이름, 통과, 설명] 목록
const N_HITS = '굵은 그루가 더 많은 타(r 4 < r 20 · 타 수 = ceil(S / a) 그대로)';
function childChecks(C) {
  const R = []; const add = (name, c, d) => R.push([name, !!c, d]);
  const cr = C.tab.crude, ax = C.tab.axe;
  const a8 = 8;
  add(N_HITS, cr[4].hits > cr[0].hits && cr.every((o, i) => o.hits === Math.ceil(o.S / a8 - 1e-9)) && cr.every((o, i, A) => i === 0 || o.hits >= A[i - 1].hits), `조잡 r4→20: ${cr.map((o) => o.hits).join(' ')} · 단면 ${cr.map((o) => o.S).join(' ')}`);
  add('조잡 대 정품 — 재질 칸이 같은 돌이라 타 수가 같다(내구만 갈린다)', ax.every((o, i) => o.hits === cr[i].hits) && ax.every((o) => o.gone), `정품 ${ax.map((o) => o.hits).join(' ')}`);
  add('타마다 닳음 −1(굵은 나무가 내구를 더 먹는다)', cr.every((o) => o.d.every((v, i) => v === 25 - (i + 1))) && ax.every((o) => o.d.every((v, i) => v === 100 - (i + 1))), `조잡 내구 25 → ${cr[4].d[cr[4].d.length - 1]} (r 20 · ${cr[4].hits}타)`);
  add('전리품은 쓰러지는 마지막 타에만(앞선 타는 0) · 양 = 이어진 무게에서 낸 단 수', cr.every((o) => o.wood.slice(0, -1).every((w) => w === 0) && o.wood[o.wood.length - 1] === o.expWood && o.gotWood === o.expWood), `r 4~20 단 ${cr.map((o) => o.expWood).join(' ')}`);
  add('굵은 그루가 단도 더 많다(이어진 무게)', cr[4].expWood > cr[0].expWood && cr.every((o, i, A) => i === 0 || o.expWood >= A[i - 1].expWood));
  add('화면 — 한 타 뒤 hp 가 (1 − cut/S) × maxHp 로 그려진다(저장 hp 장부 `seedHp` 는 안 건드린다)', C.view.hp > 0 && C.view.hp < C.view.maxHp && near1(C.view.hp, C.view.want, 1e-5) && C.view.seedHp === false, `hp ${C.view.hp.toFixed(3)} / ${C.view.maxHp}`);
  add('침엽(소나무)은 같은 r 에서 참나무보다 단면이 크다(종을 읽는다)', C.pine.S > C.oak12.S && C.pine.hits >= C.oak12.hits, `소나무 ${C.pine.S} · 참나무 ${C.oak12.S}`);
  add('재질을 만든 재료에서 읽는다 — 청동 · 쇠 재료의 정품 도끼는 돌보다 적은 타', C.mat.bronze.hits < C.mat.stone.hits && C.mat.iron.hits === C.mat.bronze.hits && C.mat.bronze.hits === Math.ceil(C.mat.bronze.S / 32 - 1e-9) && C.mat.stone.hits === Math.ceil(C.mat.stone.S / 8 - 1e-9), `돌 ${C.mat.stone.hits} · 청동 ${C.mat.bronze.hits} · 쇠 ${C.mat.iron.hits} 타 (r 16)`);
  add('r ~ 균등 4~20 평균 단 수 6.5(켬 · T1135 끔)', near1(C.mean.mean, 6.5, 0.1), `${C.mean.mean.toFixed(3)} (최소 ${C.mean.mn} · 최대 ${C.mean.mx})`);
  const c1 = C.c1;
  add('코너 ① 치다가 떠남 — 깎은 몫이 남고 · 청크가 꺼졌다 켜져도 깎인 채 선다(T978 hp 와 같은 규칙) · 나무는 서 있다', c1.cut > 0 && c1.stillThere && near1(c1.left, c1.want, 1e-5) && near1(c1.fresh, c1.want, 1e-5) && c1.fresh < 3 && !c1.seedHp, `깎은 ${c1.cut} / ${c1.S.toFixed(1)} · 다시 선 hp ${c1.fresh}`);
  const c2 = C.c2;
  add('코너 ② 둘이 같이 침 — 깎은 몫이 합쳐진다(타 수 = 혼자 칠 때와 같다) · 마지막 타를 친 쪽만 전리품', c2.n === c2.solo && ((c2.last === 'A' && c2.wA === c2.exp && c2.wB === 0) || (c2.last === 'B' && c2.wB === c2.exp && c2.wA === 0)), `${c2.n}타(혼자 ${c2.solo}) · 마지막 ${c2.last} · 단 ${c2.wA}/${c2.wB}`);
  const c3 = C.c3;
  add('코너 ③ 치는 도중 도끼가 부러짐 — 깎은 몫은 남고 · 다음 타는 도구 문이 막는다 · 새 도끼가 남은 몫을 이어 친다', c3.broke && c3.c2 > c3.c1 && c3.c3 === c3.c2 && /조잡한 돌도끼/.test(c3.gate || '') && c3.stillHad === false && c3.total === c3.solo, `깎은 ${c3.c1.toFixed(1)} → ${c3.c2.toFixed(1)} (막힌 뒤 ${c3.c3.toFixed(1)}) · 총 ${c3.total}타(혼자 ${c3.solo}) · ${c3.gate}`);
  const c4 = C.c4;
  add('코너 ④ 어린나무 · r 작음 — 한 타 미만이면 첫 타에 쓰러지고 · 남은 몫만 깎는다 · 단 ≥ 1', c4.small.hits === 1 && c4.small.S < c4.a && c4.min.S - c4.a < c4.a && c4.min.hits === Math.ceil(c4.min.S / c4.a - 1e-9) && c4.min.cut[0] === c4.a && c4.min.cut.length === 2 && c4.small.gotWood >= 1 && c4.min.gotWood >= 1, `r 0.5: S ${c4.small.S} < ${c4.a} → ${c4.small.hits}타 · 묘목 r 1.8: S ${c4.min.S} → ${c4.min.hits}타 · 단 ${c4.min.gotWood}`);
  return R;
}
const CC = ON ? childChecks(ON) : [];
console.log('\n② 켬 통합 · 코너 ① ② ③ ④(진짜 `gatherResource` · 가짜 소켓 사람)');
for (const [n, c, d] of CC) ok(c, n, d);

console.log('\n③ 코너 ⑤ 켬에서 저장 → 끔으로 다시 뜸 → 켬으로 다시 뜸');
if (PA && PC && PB && PD) {
  ok(PA.A.cut > 0 && PA.A.rows && PA.A.rows.length === 1 && near1(PA.A.rows[0].cut, PA.A.cut, 1e-6) && PA.A.seedHp === false && PA.A.hp < 3, '켬 — 깎은 몫은 `fell_cut` 표에 적히고 · 저장 hp 칸(seedHp)은 안 건드린다(끔이 안 보는 칸)', `cut ${PA.A.cut.toFixed(2)} / ${PA.A.S.toFixed(1)} · 표 ${PA.A.rows ? PA.A.rows.length : '?'}줄`);
  ok(PC.C.size >= 1 && near1(PC.C.cut, PA.A.cut, 1e-6) && PC.C.hp0 === 3 && PC.C.hp < 3 && near1(PC.C.hp, 3 * (1 - PC.C.cut / PC.C.S), 1e-5), '켬으로 다시 뜸(재기동) — 깎은 몫을 읽어 깎인 채 선다', `hp ${PC.C.hp0} → ${PC.C.hp.toFixed(3)}`);
  ok(PB.B.size === 0 && PB.B.hp0 === 3 && PB.B.gone && PB.B.wood === PB.B.expWood && PB.B.tblRows === 1, '끔으로 다시 뜸 — 온전한 나무(hp 3)로 보고 · 정품 한 타에 쓰러지고 · 전리품 종전 · 표는 읽지도 지우지도 않는다(깨지지 않음)', `hp ${PB.B.hp0} · 단 ${PB.B.wood} · 표 ${PB.B.tblRows}줄 그대로`);
  ok(PD.D.has === false, '켬으로 또 뜸 — 끔이 벤 그루의 옛 줄은 싣지 않는다(벤 장부가 이긴다)', `fellCut ${PD.D.size}`);
}

console.log('\n④ 코너 ⑥ `T1135_FUEL_EQ` 켬과 같이(무게 2.2배 → 지름 · 타 수 · 단 수)');
if (ON && ONF) {
  const a = ON.tab.crude, b = ONF.tab.crude;
  ok(b.every((o, i) => o.S > a[i].S && o.hits >= a[i].hits) && b[4].hits > a[4].hits, '지름 · 단면 · 타 수가 커진다(같은 r)', `조잡 타 수 ${a.map((o) => o.hits).join(' ')} → ${b.map((o) => o.hits).join(' ')} · 단면 r20 ${a[4].S} → ${b[4].S}`);
  ok(b.every((o, i) => near1(o.expWood / a[i].expWood, 2.2034, 0.35)) && near1(ONF.mean.mean / ON.mean.mean, 2.2034, 0.03), '단 수는 F 배(2.2034 — 코드의 그 배수를 읽는다)', `평균 ${ON.mean.mean.toFixed(2)} → ${ONF.mean.mean.toFixed(2)}`);
  ok(b.every((o) => o.wood.slice(0, -1).every((w) => w === 0) && o.gotWood === o.expWood) && b.every((o) => o.gone), 'F 켬에서도 마지막 타에만 전리품 · 단 수 = 이어진 무게(F 포함)');
}

console.log('\n⑤ 끔 통합 — 종전 한 글자도 안 바뀜(자명 통과 금지 대조)');
if (OFF) {
  ok(OFF.knob === false, '끔 판 — 손잡이 끔');
  ok(OFF.tab.axe.every((o) => o.hits === 1) && OFF.tab.crude.every((o) => o.hits === 2), '★★정품 1타 · 조잡 2타(굵기와 무관 · 종전)', `정품 ${OFF.tab.axe.map((o) => o.hits).join(' ')} · 조잡 ${OFF.tab.crude.map((o) => o.hits).join(' ')}`);
  ok(OFF.sweep.every(([r, w, e]) => w === e) && JSON.stringify(OFF.keys) === JSON.stringify(['wood', 'twig']) && JSON.stringify(OFF.sap) === JSON.stringify({ wood: 2, twig: 1 }), '★★전리품 = 3 + floor(r/3) 그대로(r 4~20 전수 · 키 차례 · 묘목 1 + floor(r/3))', `r 12 키 ${OFF.keys.join(',')}`);
  ok(OFF.tab.crude.every((o) => o.expWood === o.gotWood) && OFF.tab.crude.every((o) => o.expWood === 3 + Math.floor(o.r / 3)), '끔 — 받은 단 수 = 3 + floor(r/3)', `조잡 ${OFF.tab.crude.map((o) => o.gotWood).join(' ')}`);
  ok(OFF.tab.axe.every((o) => o.d.length === 1 && o.d[0] === 99) && OFF.tab.crude.every((o) => o.d.every((v, i) => v === 25 - (i + 1))), '끔 — 닳음 타마다 −1 그대로');
  ok(OFF.tab.crude.every((o) => o.hp[0] === 1 && o.cut.every((c) => c === 0)) && OFF.one.fellKeys === 0, '끔 — hp 는 점 수(3 → 1 → 쓰러짐) · 깎은 몫 장부(`fellCut`)는 비어 있다');
}

console.log('\n⑤b 나무꾼 몸(`T325_WOOD_ACT` 의 스윙) — 같은 함수 · 곳간 도구 차례 · 숙련 · 끔 = 옛 줄');
{
  const V = require(path.join(ROOT, 'server', 'villages.js')), PB = V.__labProbe._t1616Probe;
  const VS = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  const bandOf = (st) => PB.band({ econ: { storage: st } });
  ok(bandOf({ iron_tool: 1, bronze_tool: 1, tool: 1 }) === 'iron' && bandOf({ bronze_tool: 1, tool: 3 }) === 'bronze' && bandOf({ tool: 1 }) === 'stone' && bandOf({}) === 'bare' && PB.band(null) === 'bare', '곳간 도구 차례 철 › 청동 › 석기 › 없음(장부 toolBoostShared 와 같은 차례)');
  ok(PB.skill({ skills: { woodworking: 5 } }) === 0.5 && PB.skill({ skills: { woodworking: 99 } }) === 1 && PB.skill(null) === 0, '숙련비 = 나무꾼 woodworking ÷ 10 (0~1 로 자름)');
  const S20 = FW0.sectionCm2(20, 'tree', 'oak', 1, 3), n = (b, k) => FW0.hitsToFell(S20, FW0.perHit(b, k), 0);
  ok(n('iron', 0) < n('stone', 0) && n('stone', 1) < n('stone', 0) && n('bare', 0) > n('stone', 0) && Math.abs(FW0.A0.bare - 8 * 0.25 / 1.4) < 1e-12, '같은 그루: 철 < 돌 · 숙련 ↑ → 타 ↓ · 맨손 > 돌(8 × 0.25/1.4)', `r20 타 수 철 ${n('iron', 0)} · 돌 ${n('stone', 0)} · 돌 숙련 ${n('stone', 1)} · 맨손 ${n('bare', 0)}`);
  ok(/t1616HitsOf: T1616_FELL_WORK \? \(/.test(Z) && /\) : null,/.test(Z.slice(Z.indexOf('t1616HitsOf:'), Z.indexOf('t1616HitsOf:') + 400)), '끔 = 존이 문을 null 로 건다(몸은 이 문을 안 부른다)');
  ok(VS.includes("npc._jobT = now + (6000 + (h % 5) * 1000) / t1295S(npc);   // ★[T1316] 같은 축(끔 = ÷ 1)") && (VS.match(/state\.deps\.t1616HitsOf/g) || []).length === 5 && VS.includes("if (job === 'lumberjack' && state.deps.t1616HitsOf) {"), '끔 — 몸의 옛 스윙 줄(6000 + (h % 5) × 1000) 그대로 · 새 줄은 문이 있을 때만(주석 · 검사 · 부름 셋 + [T2269] T2183 곁일 나무꾼 갈래의 검사 · 부름 둘 — f39b3d84b · 그 갈래도 문이 있을 때만)');
  ok(/npc\._jobT = now \+ _n \* 1000 \/ t1295S\(npc\)/.test(VS), '켬 — 스윙 길이 = 타 수 × 1000 ms(플레이어와 같은 박자) ÷ 같은 t1295S 축');
}

console.log('\n⑥ 미끼 둘 — 사본이 빨강이어야 한다(바뀐 곳이 정확히 한 곳 · 어느 줄이 빨강인가를 단언)');
{
  const m1 = mutate(FWSRC, 'thick'), P1 = pureChecks(loadFW(m1.src)), K1 = child({ T1616_FELL_WORK: '1', T1135_FUEL_EQ: '0', T1146_STONE_RULE: '0', T1616_MUTANT: 'thick' });
  const red1 = P1.filter((x) => !x[1]).map((x) => x[0]).concat(K1 ? childChecks(K1).filter((x) => !x[1]).map((x) => x[0]) : []);
  ok(m1.n === 1 && K1 && K1.mutN === 1 && red1.includes(N_THICK) && red1.includes(N_HITS), '미끼 굵기를 안 읽음(S 를 상수로) — 바꾼 자리 ' + m1.n + '+' + (K1 ? K1.mutN : '?') + ' · 빨강: 「단면이 굵기에 커진다」 · 「굵은 그루가 더 많은 타」', `빨강 ${red1.length}줄`);
  const m2 = mutate(FWSRC, 'mat'), P2 = pureChecks(loadFW(m2.src)), K2 = child({ T1616_FELL_WORK: '1', T1135_FUEL_EQ: '0', T1146_STONE_RULE: '0', T1616_MUTANT: 'mat' });
  const red2 = P2.filter((x) => !x[1]).map((x) => x[0]).concat(K2 ? childChecks(K2).filter((x) => !x[1]).map((x) => x[0]) : []);
  ok(m2.n === 1 && K2 && K2.mutN === 1 && red2.includes(N_MAT) && red2.some((n) => /재질을 만든 재료에서 읽는다/.test(n)), '미끼 재질을 안 읽음(a0 를 상수로) — 바꾼 자리 ' + m2.n + '+' + (K2 ? K2.mutN : '?') + ' · 빨강: 「돌 < 청동」 · 「재질을 만든 재료에서 읽는다」', `빨강 ${red2.length}줄`);
}
console.log(`\n=== T1616: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
