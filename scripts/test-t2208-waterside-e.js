#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 2
// === scripts/test-t2208-waterside-e.js — 물가 맨손 E 의 차례 (T2208) · 실제 존 ===========================================
//
// ★왜: T2202 뒤 판 손님 셋이 물가 나무 · 덤불 "바로 앞 [E]"에서 E 를 눌렀는데 서버 `tryGather` 물 갈래가 먼저라 갈대만 벴다
//   (임업2 101번 · 1,270초 · 어촌1 232번). 갈대가 바닥나면 "다 훑었습니다 · 옆을 찾아보십시오"로 막혔다(곁의 덤불은 그대로).
// ★이 하네스가 지키는 계약(`server/zone.js` `tryGather` 물 갈래 · `_t2208Pick` · `tryForage(player, alt)` · 공용 정본 `public/water-e.js` · 손잡이 없음):
//   ② 목이 안 마른 몸 · 지목 없는 E — 닿는 자연물이 물 칸(서버 물 갈래가 보는 네 칸의 가운데)보다 가깝거나 같으면 자연물 · 아니면 갈대(종전)
//      서버는 몸이 바라보는 쪽을 모른다(조준은 공격 메시지에만) — 끊는 규칙대로 "가까운 것"만.
//   ① 갈대가 바닥났으면 막다른 글 대신 그 자연물로 넘어간다 · 바닥 글("곁의 것을 캡니다")은 그 자리에 한 번
//   ③ 그대로 — 목마른 몸 마시기 · 짠물 · 갯벌 · 지목 온 E · 물만 있는 물가(갈대) = 옛 코드(새 줄을 뺀 사본)와 바이트 같음
//   ④ 클라 「지금 할 일」 칸(`onbNearRes` — 제품 70-lobby.js 를 vm 에 올림)이 "물가라 뒤로" 미는 개체 ⇔ 그 개체 앞 E 자리에 선 서버 E 가 그것을 안 캠(한 틱도 안 어긋남)
//   미끼 둘 — 차례를 종전으로(물 갈래가 늘 먼저) · 바닥 뒤 안 넘어감 — 이 하네스가 문다
// 실행: node scripts/test-t2208-waterside-e.js
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const ZP = path.join(ROOT, 'server', 'zone.js');
const ARM = process.argv[2] === '--arm' ? process.argv[3] : null;
const SPOT_SHORE = { x: 38928, y: 98896 };   // T2181 호숫가(동쪽 이웃이 민물 큰 물 · 갈대 군락)
//   미끼 ① — 물 갈래 차례를 종전 한 줄로(새 덩이 머리 줄을 종전 줄로 · 뒤 줄은 닿지 않음)
const NEW_HEAD = '        if (pk.best && WaterE.resFirst(pk.bestDist, dW)) break;';
//   미끼 ② — 바닥 뒤 안 넘어감(넘김 두 자리)
const ALT_NONE = '  if (!src && alt) { gatherResource(player, alt); return; }';
const ALT_DRY = '    if (alt) {   // ★[T2208 ①]';

if (ARM) {
  require('./lib-port').noCentral();
  const LB = require('./lib-bait');
  let swapN = 0;
  if (ARM !== 'new') {
    const M = require('module');
    const orig = M.prototype._compile;
    M.prototype._compile = function (content, filename) {
      if (filename === ZP) {
        const B = ARM === 'old' ? LB.chain(content, [[NEW_HEAD, '        // (T2208 뺌 — 종전 차례)'], ['        tryForage(player, pk.best);', '        tryForage(player);']])
          : LB.chain(content, [[ALT_NONE, '  // (T2208 뺌)'], [ALT_DRY, '    if (false) {   // (T2208 뺌)']]);
        swapN = B.one ? 1 : B.n * 10; content = B.src;
      }
      return orig.call(this, content, filename);
    };
  }
  const LT = require('./lib-tmp');
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(38440 + ({ new: 0, old: 1, bait2: 2 }[ARM] | 0)));
  process.env.DB_PATH = LT.file('t2208_' + ARM, '.db');
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  const _l = console.log, _w = console.warn, _e = console.error;
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZP);
  const H = Zone.__testBind();
  console.log = _l; console.warn = _w; console.error = _e;
  const WaterE = require(path.join(ROOT, 'public', 'water-e.js'));
  const Salt = require(path.join(ROOT, 'server', 'salt.js'));
  let seed = 2208; Math.random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
  const CELL = 32;
  const wetS = (x, y) => H.isWaterTileLocal(x, y) || H._wellCellAt(x, y) || H._streamDrinkAt(x, y);   // 서버 물 갈래 술어 그대로(갈래에 드는가)
  const reedW = (x, y) => H.isWaterTileLocal(x, y);   // 갈대가 나는 물(차례 가름 — `water-e.js`)
  let pid = 0;
  function mkPlayer(at, o) {
    o = o || {};
    if (!o.keep) H.Forage.reset();   // 판마다 갈대 자리를 새로(앞 판이 말린 갈대가 뒤 판 차례를 바꾸지 않게 · 새 ↔ 옛 같은 바탕)
    const notices = [];
    const ws = { readyState: 1, send: (s) => { try { const m = JSON.parse(s); if (m.type === 'notice') notices.push(m.text); } catch (e) {} } };
    return { playerId: `t2208_${++pid}`, pid: `p2208_${pid}`, name: `손${pid}`, ws, x: at.x, y: at.y, floor: 0, inventory: Object.assign({}, o.inv || {}), toolItems: [], equipment: [], equipSlots: {},
      equipped: null, hotkey1: null, tribeId: null, hunger: 100, thirst: o.thirst == null ? 100 : o.thirst, oreCarry: {}, oreLedger: {}, craftSkill: {}, lots: {}, notices, persistent: false,
      vp: 0, isDown: false, body: { cold: 0, fatigue: 0, injury: 0, morale: 0, herbUntil: 0, stages: { thirst: o.st | 0, hunger: 0 } } };
  }
  function axe(p) { const r = H.RECIPES.crude_axe; for (const [k, v] of Object.entries(r.cost)) p.inventory[k] = (p.inventory[k] || 0) + v; H.doCraft(p, 'crude_axe'); const t = p.toolItems.find((q) => q.type === 'crude_axe'); if (t) H.doEquip(p, t.id); for (const k of Object.keys(p.inventory)) if (!p.inventory[k]) delete p.inventory[k]; return !!t; }
  const CH = require(path.join(ROOT, 'server', 'chunk'));
  const HP = { berry_bush: CH.RESOURCE_HP_TABLE.berry_bush || 3, tree: CH.RESOURCE_HP_TABLE.tree || 5 };
  let rid = 0;
  function res(type, x, y) { const r = { id: `t2208r${++rid}`, x, y, type, hp: HP[type], maxHp: HP[type], r: 8, isSeed: false }; H.resources.set(r.id, r); return r; }
  const un = (r) => { if (r) H.resources.delete(r.id); };
  const hpOf = (r) => (H.resources.has(r.id) ? r.hp : 'gone');
  //   E 한 번 — 줍기 대기(`_forageAt`)는 걷어 낸다(클라 E 반복 1초 = 대기보다 김)
  function E(p, r, id) {
    p._forageAt = 0;
    const inv0 = JSON.stringify(p.inventory), hp0 = r ? hpOf(r) : null, th0 = p.thirst, n0 = p.notices.length;
    H.tryGather(p, id);
    const hit = r ? hpOf(r) !== hp0 : false;
    return { hit, inv: Object.keys(p.inventory).sort().map((k) => `${k}:${p.inventory[k]}`).join(','), dInv: JSON.stringify(p.inventory) !== inv0, thirst: Math.round(p.thirst * 10) / 10, drank: p.thirst > th0, notes: p.notices.slice(n0) };
  }
  const S = SPOT_SHORE;
  const out = { swapN, nRes0: H.resources.size };
  out.dW = WaterE.waterDist(S.x, S.y, reedW, CELL);
  out.four = WaterE.OFFS.map(([dx, dy]) => (wetS(S.x + dx, S.y + dy) ? 1 : 0)).join('');
  out.reed = (H.Forage.sourceAt(S.x, S.y, H._forageCtx(mkPlayer(S))) || {}).where || null;
  //   ③ 물만 — 갈대
  { const p = mkPlayer(S); out.w0 = E(p); }
  //   ② 물가 + 나무(돌도끼) — 가까움(20) · 먼 쪽(44 · 물 32 보다 멂) · 같은 거리(물과 같음)
  { const p = mkPlayer(S); out.axe = axe(p); const t = res('tree', S.x - 20, S.y); out.f1 = E(p, t); un(t); }
  { const p = mkPlayer(S); axe(p); const t = res('tree', S.x - 44, S.y); out.f2 = E(p, t); un(t); }
  { const p = mkPlayer(S); const b = res('berry_bush', S.x, S.y - Math.round(out.dW)); out.f3d = Math.hypot(b.x - S.x, b.y - S.y); out.f3 = E(p, b); un(b); }
  { const p = mkPlayer(S); const b = res('berry_bush', S.x - 20, S.y); out.f4 = E(p, b); un(b); }   // 덤불 가까움(맨손)
  //   ③ 목마른 몸(목 50) + 가까운 덤불 → 마심(덤불 안 깎임)
  { const p = mkPlayer(S, { thirst: 50 }); const b = res('berry_bush', S.x - 20, S.y); out.t1 = E(p, b); un(b); }
  //   ③ 지목 온 E — 먼 덤불을 지목
  { const p = mkPlayer(S); const b = res('berry_bush', S.x - 44, S.y); out.g1 = E(p, b, b.id); un(b); }
  //   ③ 짠물(병 듦) · 갯벌(병 없음) — 바다 갈래가 물 갈래보다 앞 · 가까운 덤불이 있어도 종전 그대로
  { let flat = null;
    outer: for (let ty = 0; ty < 4000; ty += 7) for (let tx = 0; tx < 2200; tx += 7) {
      const x = tx * CELL + 16, y = ty * CELL + 16;
      if (H.isSeaTileLocal(x, y) || !Salt.isTidalFlat(x, y, { isSea: (a, b) => H.isSeaTileLocal(a, b) })) continue;
      if (!WaterE.OFFS.some(([dx, dy]) => H.isSeaTileLocal(x + dx, y + dy))) continue;
      flat = { x, y }; break outer;
    }
    out.flat = flat;
    if (flat) {
      const free = [[-20, 0], [20, 0], [0, -20], [0, 20]].map(([a, b]) => ({ x: flat.x + a, y: flat.y + b })).find((q) => !H.isWaterTileLocal(q.x, q.y)) || { x: flat.x, y: flat.y };
      { const p = mkPlayer(flat, { inv: { [Salt.VESSEL]: 2 } }); const b = res('berry_bush', free.x, free.y); out.s1 = E(p, b); un(b); }
      { const p = mkPlayer(flat); const b = res('berry_bush', free.x, free.y); out.s2 = E(p, b); un(b); }
    }
  }
  //   ④ 클라 칸 ⇔ 서버 E — 호숫가 둘레 뭍 칸마다 덤불을 여러 거리 · 방위에, 손님은 160 px 밖 여덟 방위에서 본다.
  //     클라(제품 `onbNearRes`)가 그 덤불을 물가라 뒤로 미나(마른 미끼 덤불이 뽑히면 = 밂) ↔ 클라가 가정한 E 자리(덤불에서 손님 쪽 40 px)에 선 서버 E 가 덤불을 캐나
  if (ARM === 'new' || ARM === 'old') {
    const vm = require('vm');
    const src = fs.readFileSync(path.join(ROOT, 'public', 'client', '70-lobby.js'), 'utf8');
    const byId = new Map();
    const mk = (tag) => ({ tagName: tag, id: '', className: '', style: {}, dataset: {}, children: [], textContent: '', classList: { add() {}, remove() {}, contains: () => false },
      appendChild(c) { this.children.push(c); if (c.id) byId.set(c.id, c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
    const doc = { getElementById: (id) => byId.get(id) || null, createElement: (t) => mk(t), body: mk('body') };
    const X = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: doc, innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 } };
    vm.createContext(X); vm.runInContext(src, X); vm.runInContext(fs.readFileSync(path.join(ROOT, 'public', 'water-e.js'), 'utf8'), X);
    X.CL_BUILDING_SIZE = CELL; X.isTerrainBlockedAtAbs = () => false;
    X.isWaterAtAbs = (x, y) => H.isWaterTileLocal(x, y) || H._wellCellAt(x, y); X.isStreamAtAbs = (x, y) => H._streamDrinkAt(x, y);   // 클라 물 칸 = 서버 래스터(T2181 ④ 꼴)
    //   마른 미끼 덤불 — 둘레 3 칸에 물이 없는 뭍(멀리)
    let decoy = null;
    for (let k = 10; k < 200 && !decoy; k++) for (const [ux, uy] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) {
      const x = S.x + ux * k * CELL, y = S.y + uy * k * CELL; let dry = true;
      for (let a = -3; a <= 3 && dry; a++) for (let b = -3; b <= 3; b++) if (wetS(x + a * CELL, y + b * CELL)) { dry = false; break; }
      if (dry) { decoy = { x, y }; break; }
    }
    const C = { n: 0, wetC: 0, hitS: 0, miss: [], ties: 0, reedS: 0 };
    for (let cy = -5; cy <= 5; cy++) for (let cx = -5; cx <= 5; cx++) {
      const P = { x: S.x + cx * CELL, y: S.y + cy * CELL };
      if (wetS(P.x, P.y)) continue;
      if (!WaterE.OFFS.some(([dx, dy]) => wetS(P.x + dx, P.y + dy))) continue;   // 물가 뭍 칸만
      for (const r of [14, 26, 38]) for (let a = 0; a < 8; a++) {
        const T = { x: Math.round(P.x + r * Math.cos(a * Math.PI / 4)), y: Math.round(P.y + r * Math.sin(a * Math.PI / 4)) };
        if (wetS(T.x, T.y)) continue;
        for (let m = 0; m < 8; m++) {
          const M = { x: T.x + Math.round(160 * Math.cos(m * Math.PI / 4 + 0.3)), y: T.y + Math.round(160 * Math.sin(m * Math.PI / 4 + 0.3)) };
          const d = Math.hypot(T.x - M.x, T.y - M.y);
          const k = Math.min(d, 40) / d, st = { x: T.x + (M.x - T.x) * k, y: T.y + (M.y - T.y) * k };   // 클라가 가정한 E 자리(제품 식과 같은 셈)
          if (wetS(st.x, st.y) || !WaterE.OFFS.some(([dx, dy]) => wetS(st.x + dx, st.y + dy))) continue;   // 물 위엔 못 섬 · 물가 아닌 자리는 이 계약 밖
          const dm = Math.hypot(decoy.x - M.x, decoy.y - M.y);
          X.__c = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, simVillages: [], buildings: new Map(), resources: new Map([[1, { type: 'berry_bush', x: T.x, y: T.y, hp: 3, r: 8 }], [2, { type: 'berry_bush', x: decoy.x, y: decoy.y, hp: 3, r: 8 }]]) };
          X.myAbsPredicted = M;
          const pick = vm.runInContext("onbNearRes(__c, ['berry_bush'])", X);
          if (!(dm > d)) continue;
          const cWet = !!(pick && pick.x === decoy.x && pick.y === decoy.y);
          const b = res('berry_bush', T.x, T.y); const p = mkPlayer(st);   // (갈대 자리 새로 — ①의 넘김이 ④를 흐리지 않게)

          const e = E(p, b); un(b);
          const dW = WaterE.waterDist(st.x, st.y, reedW, CELL);
          C.n++; if (cWet) C.wetC++; if (e.hit) C.hitS++; if (/fiber/.test(e.inv)) C.reedS++;
          if (dW != null && Math.abs(dW - 40) < 1e-6) C.ties++;
          if (cWet === e.hit && C.miss.length < 6) { H.Forage.reset(); const sr = H.Forage.sourceAt(st.x, st.y, H._forageCtx(mkPlayer(st, { keep: true }))); C.miss.push(`${T.x - S.x},${T.y - S.y}←${M.x - T.x},${M.y - T.y} 클라 ${cWet ? '뒤로' : '앞'} · 서버 ${e.hit ? '캠' : '안 캠'} · 물 ${dW == null ? '-' : dW.toFixed(1)} · 네 칸 ${WaterE.OFFS.map(([dx, dy]) => (reedW(st.x + dx, st.y + dy) ? 'W' : wetS(st.x + dx, st.y + dy) ? 's' : '.')).join('')} · 줍기 ${sr ? sr.kind : '-'} · ${(e.notes[0] || '').slice(0, 14)}`); }
          if (cWet === e.hit) C.bad = (C.bad | 0) + 1;
        }
      }
    }
    out.c = C;
    //   ④′ [T2212] 클라 「지금 할 일」이 고르는 갈대 물가 선 자리(제품 `onbReedNear`) ⇔ 그 자리 서버 맨손 E 가 정말 갈대를 벤다(풀 1)
    if (vm.runInContext("typeof onbReedNear", X) === 'function') {
      const R = { n: 0, reed: 0, miss: [] };
      X.sfxSeaAt = (x, y) => H.isSeaTileLocal(x, y);
      X.__c = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, simVillages: [], buildings: new Map(), resources: new Map() };
      for (let cy = -6; cy <= 6; cy += 2) for (let cx = -6; cx <= 6; cx += 2) {
        const Mp = { x: S.x + cx * CELL, y: S.y + cy * CELL };
        if (wetS(Mp.x, Mp.y)) continue;
        X.myAbsPredicted = Mp; vm.runInContext('onbReedMemo = null', X);
        const t = vm.runInContext('onbReedNear(__c)', X);
        if (!t || t.cut || t.land) continue;
        const p = mkPlayer({ x: t.x, y: t.y }); const e = E(p);
        R.n++; if (/fiber/.test(e.inv) && e.dInv) R.reed++; else if (R.miss.length < 4) R.miss.push(`${t.x - S.x},${t.y - S.y} ${e.inv || '빈'} ${(e.notes[0] || '').slice(0, 16)}`);
      }
      out.reedC = R;
    }
  }
  //   ① 갈대 바닥 + 덤불(물보다 멂 44) — 바닥까지 E · 바닥 뒤 덤불로 넘어가나 · 바닥 글은 한 번(맨 끝 — 갈대 자리를 말린다)
  { const p = mkPlayer(S); const b = res('berry_bush', S.x - 44, S.y); const seq = [];
    let dryAt = -1;
    for (let i = 0; i < 120; i++) {
      const e = E(p, b); seq.push(e.hit ? 'B' : /fiber/.test(e.inv) && e.dInv ? 'R' : e.notes.length ? 'N' : '-');
      if (dryAt < 0 && e.notes.some((t) => /다 훑었습니다/.test(t))) dryAt = i;
      if (dryAt >= 0 && i - dryAt >= 6) break;
    }
    const dryNotes = p.notices.filter((t) => /다 훑었습니다/.test(t));
    out.d1 = { dryAt, seq: seq.join(''), moveOn: dryNotes.filter((t) => /곁의 것을 캡니다/.test(t)).length, oldDry: dryNotes.filter((t) => /잠시 뒤 다시 자라니/.test(t)).length, bushHp: hpOf(b), last: dryNotes[0] || null };
    un(b);
  }
  process.stdout.write('@@T2208@@' + JSON.stringify(out) + '\n');
  process.exit(0);
}

// ── 부모: 세 판(새 · 옛 · 미끼 2)을 자식으로 돌려 견준다 ─────────────────────────────────────────────
const { execFileSync } = require('child_process');
const LB = require('./lib-bait');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function run(arm) {
  const o = execFileSync(process.execPath, [__filename, '--arm', arm], { stdio: 'pipe', maxBuffer: 64 << 20, timeout: 600000 }).toString();
  const i = o.lastIndexOf('@@T2208@@'); return JSON.parse(o.slice(i + 9).split('\n')[0]);
}
const N = run('new'), O = run('old'), B2 = run('bait2');
const SRC = fs.readFileSync(ZP, 'utf8');
const J = (r) => JSON.stringify(r);
const sh = (e) => (e ? `${e.hit ? '캠' : '안 캠'} · ${e.inv || '빈'} · 목 ${e.thirst}${e.notes.length ? ' · ' + e.notes[0].slice(0, 22) : ''}` : '없음');
console.log('\n=== T2208 물가 맨손 E 의 차례 ===');
console.log('\n⓪ 자리 — T2181 호숫가(갈대 군락)');
ok(/1/.test(N.four) && Math.abs(N.dW - 32) < 1e-6 && N.reed === '갈대 군락' && N.nRes0 === 0, '⓪ 네 칸에 민물(동 · 북) · 물 칸 가운데까지 32 px · 발밑 갈대 군락 · 존에 다른 자연물 0', `네 칸 ${N.four} · 물 ${N.dW} · ${N.reed} · 자연물 ${N.nRes0}`);
ok(N.axe, '⓪ 돌도끼를 만들어 들었다(정본 `doCraft` · `doEquip`)');
console.log('\n② 목 안 마른 몸 — 더 가까운 것(같으면 자연물)');
ok(N.f1.hit && !/fiber/.test(N.f1.inv), '★② 나무 20 px(물 32 보다 가까움) + 돌도끼 → 나무를 벤다', sh(N.f1));
ok(!O.f1.hit && /fiber/.test(O.f1.inv), '② [종전 재현] 옛 코드는 같은 자리에서 갈대만 벴다(T2202 임업2 101번)', sh(O.f1));
ok(!N.f2.hit && /fiber/.test(N.f2.inv) && J(N.f2) === J(O.f2), '② 나무 44 px(물이 더 가까움) → 갈대 · 옛 코드와 바이트 같음', sh(N.f2));
ok(Math.abs(N.f3d - N.dW) < 1e-6 && N.f3.hit, '★② 같은 거리(덤불 32 = 물 32) → 자연물', `${N.f3d} px · ${sh(N.f3)}`);
ok(N.f4.hit && !O.f4.hit, '② 덤불 20 px(맨손) → 덤불 · 옛 코드는 갈대', `${sh(N.f4)} / 옛 ${sh(O.f4)}`);
console.log('\n③ 그대로(옛 코드와 바이트 같음)');
ok(J(N.w0) === J(O.w0) && /fiber/.test(N.w0.inv), '③ 물만 있는 물가 → 갈대 = 섬유(재민 08-28 "갈대 군락 E = 섬유")', sh(N.w0));
ok(J(N.t1) === J(O.t1) && N.t1.drank && !N.t1.hit, '③ 목마른 몸(50) + 가까운 덤불 → 마심 · 덤불 안 깎임', sh(N.t1));
ok(J(N.g1) === J(O.g1) && N.g1.hit, '③ 지목 온 E(먼 덤불 지목) → 그 덤불', sh(N.g1));
ok(!!N.flat && J(N.s1) === J(O.s1) && !N.s1.hit, '③ 바닷가 갯벌 칸 + 병 → 짠물 갈래(덤불이 20 px 에 있어도)', N.flat ? `(${N.flat.x},${N.flat.y}) · ${sh(N.s1)}` : '갯벌 못 찾음');
ok(!!N.flat && J(N.s2) === J(O.s2) && !N.s2.hit, '③ 바닷가 갯벌 칸 · 병 없음 → 갯벌 · 짠물 갈래 그대로(덤불이 20 px 에 있어도)', sh(N.s2));
console.log('\n① 갈대가 바닥나면 곁의 자연물로(바닥 글 한 번)');
ok(N.d1.dryAt >= 1 && N.d1.moveOn === 1 && /^R+B+N*$/.test(N.d1.seq) && N.d1.oldDry === (N.d1.seq.match(/N/g) || []).length && N.d1.bushHp === 'gone', '★① 갈대를 다 벤 뒤 E → 덤불(44 px · 물보다 멂)을 다 캘 때까지 · "곁의 것을 캡니다" 한 번 · 막다른 글은 덤불이 없어진 뒤에만', `바닥 ${N.d1.dryAt + 1}번째 · ${N.d1.seq} · 넘김 글 ${N.d1.moveOn} · 덤불 hp ${N.d1.bushHp}`);
ok(O.d1.dryAt >= 0 && O.d1.moveOn === 0 && O.d1.oldDry >= 1 && !/B/.test(O.d1.seq), '① [종전 재현] 옛 코드는 바닥 뒤 "잠시 뒤 다시 자라니 옆을 찾아보십시오"만 · 덤불 0', `${O.d1.seq} · 막다른 글 ${O.d1.oldDry}`);
console.log('\n④ 클라 칸(「지금 할 일」 바로 앞 [E]) ⇔ 서버 E');
ok(N.c && N.c.n >= 300 && !N.c.bad && N.c.wetC > 20 && N.c.n - N.c.wetC > 20, '★④ 클라가 물가라 뒤로 미는 덤불 ⇔ 그 E 자리 서버 E 가 덤불을 안 캠 — 한 번도 안 어긋남', N.c ? `자리 ${N.c.n} · 클라 뒤로 ${N.c.wetC} · 서버 캠 ${N.c.hitS} · 어긋남 ${N.c.bad | 0} · 물 40 동점 ${N.c.ties}${N.c.miss.length ? ' · ' + N.c.miss.join(' / ') : ''}` : '없음');
ok(O.c && O.c.bad > 0, '④ [종전 재현] 옛 서버 차례면 클라가 "앞"이라 한 물가 덤불에서 서버가 갈대를 벤다', O.c ? `어긋남 ${O.c.bad} / ${O.c.n}` : '없음');
ok(!!N.reedC && (N.reedC.n >= 10 && N.reedC.reed === N.reedC.n), '★④′ [T2212] 클라 칸이 고른 갈대 물가 선 자리마다 서버 맨손 E 가 갈대를 벤다(풀 1)', N.reedC ? `자리 ${N.reedC.n} · 갈대 ${N.reedC.reed}${N.reedC.miss.length ? ' · ' + N.reedC.miss.join(' / ') : ''}` : '클라에 onbReedNear 없음');
console.log('\n미끼');
ok(O.swapN === 1 && !O.f1.hit && !O.f4.hit, '★미끼 ① — 물 갈래 차례를 종전으로 되돌리면(바꾼 자리 1) 가까운 나무 · 덤불 앞 E 가 갈대라 빨강', `바꾼 자리 ${LB.count(SRC, NEW_HEAD)} · 나무 ${O.f1.hit ? '벰' : '안 벰'}`);
ok(B2.swapN === 1 && B2.d1.moveOn === 0 && !/B/.test(B2.d1.seq) && B2.f1.hit, '★미끼 ② — 바닥 뒤 넘김을 걷으면(바꾼 자리 1 · 1) 덤불로 안 넘어가 빨강(차례 ②는 그대로)', `바꾼 자리 ${LB.count(SRC, ALT_NONE)} · ${LB.count(SRC, ALT_DRY)} · ${B2.d1.seq}`);
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
