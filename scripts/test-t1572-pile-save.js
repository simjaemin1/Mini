#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1572-pile-save.js — 약탈 싸움 직후 껐다 켜도 버린 짐 더미가 그 자리에 남는다(T1572 · 도적 저장 칸 `t1544.piles`) ==========
//
// ★왜 [지시 T1572 · T1552 회부 1 · ★재민 10-14 "서버는 멈춰도 지난 채로 이어 간다" · 캐논 "몸은 사라지지 않는다"]
//   몸 전투(`T1431_RAID_BATTLE` · 땅 짐 `T1459_LOOT_GROUND`)에서 도적이 캐러밴을 털면 캐러밴이 버린 짐은 만난 자리에 **더미**로 놓이고
//   단이 그 자리로 걸어가 몸마다 지고 은거지로 돌아간다. 그 걷는 사이(싸움 바로 뒤)에 서버를 껐다 켜면 더미(`S.t1459.piles` — 메모리뿐)가 사라져
//   단은 빈 몸으로 돌아갔다(이 판 40kg 이 증발 · 뒤 20날 내내 몸 짐 · `pickKg` 가 안 끈 세계와 달랐다).
//   고침: 더미가 있으면 도적 저장 줄 몸 칸(`t1544`)에 `piles` · `pileSeq` 로 싣고 되살릴 때 그대로 놓는다. 더미가 없으면 칸이 안 선다(T1552 바이트 그대로).
// 지키는 것(꾸민 세계 = T1404 하네스 'lurk' · 단 5 · 캐러밴 하나 · 틱 단위로 끊음 = 그 틱이 돌기 직전 저장 → 몸 지움 → 운영 복원 `_t1544Probe.reboot`):
//   ① 몸 전투 · 더미로 걷는 중에 끊음 → 저장 줄에 더미가 실리고 · 되살린 더미가 같고(번호 · 상태 · kg) · 뒤 20날 + 끊은 틱부터 900틱이 안 끈 판과 같다
//   ② 몸 전투 · 만나기 전에 끊음 → 저장 줄에 `piles` 칸이 없다(T1552 바이트) · 뒤 20날 같다
//   ③ 그냥 약탈(몸 전투 끔 = 기본) · ① 과 같은 틱에 끊음 → `piles` 칸 없음 · 뒤 20날 같다
//   끊는 틱은 안 끈 판에서 찾는다(더미가 처음 선 틱 + 1 · 그보다 100틱 앞) — 날짜 · 벽시계에 안 기댄다.
//   미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언): 되살릴 때 더미를 안 놓는 사본 → ① · 더미가 없어도 칸을 싣는 사본 → ② ③
// 실행: node scripts/test-t1572-pile-save.js
'use strict';
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), SC = __dirname;
const BF = path.join(ROOT, 'server', 'bandits.js');
const DAYS_AFTER = 24, WIN = 900;
const H1 = (x) => crypto.createHash('md5').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 10);
const short = (x) => JSON.stringify(x).slice(0, 420);
const BAITS = {
  noLoad: [{ f: BF, at: ['  if (Array.isArray(T.piles)) { const Z = _t1459();', '  if (false) { const Z = _t1459();   /* 미끼 — 더미를 안 놓는다 */'] }],
  alwaysKey: [{ f: BF, at: ['  return piles ? { bodies, map, piles, pileSeq: Z.seq } : { bodies, map };', '  return { bodies, map, piles: piles || [], pileSeq: Z ? Z.seq : 0 };   /* 미끼 — 더미가 없어도 칸 */'] }],
};

if (process.argv[2] === '--child') {   // ── 아이 판 — 한 판(끊을 틱 | '-') ──────────────────────────────
  require('./lib-port').noCentral();
  const cut = process.argv[3] === '-' ? null : +process.argv[3], TRACE = process.argv.includes('--trace');
  const patches = (process.env.T1572H_PATCH || '').split(',').filter(Boolean).flatMap((k) => BAITS[k]);
  const T1404 = path.join(SC, 'test-t1404-bandit-live.js');
  const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === T1404) { const a = "(SUB === 'lurk' || SUB === 'lurkB') ? 12 : 40;"; if (content.split(a).length !== 2) { process.stdout.write('@@{"err":"DAYS 자리"}\n'); process.exit(3); } content = content.replace(a, "(SUB === 'lurk' || SUB === 'lurkB') ? " + DAYS_AFTER + ' : 40;'); }
    for (const p of patches) if (p.f === filename) {
      const n = content.split(p.at[0]).length - 1;
      if (n !== 1) { process.stdout.write('@@{"baitErr":"자리 ' + n + '번 ' + path.basename(filename) + '"}\n'); process.exit(3); }
      content = content.replace(p.at[0], p.at[1]);
    }
    return _c.call(this, content, filename);
  };
  const V = require(path.join(ROOT, 'server', 'villages')), B = require(BF);
  let DEPS = null, VH = null; const _b = V.__p3Bind;
  const snap = () => { const out = [], bx = (VH.state && VH.state.bodyExits) || new Map(); for (const p of DEPS.players.values()) if (p.isNpc && p.simJob === 'bandit') { const r = bx.get(p.pid); out.push([p.pid, +p.x.toFixed(2), +p.y.toFixed(2), p.hp, JSON.stringify(p.inventory || {}), p._bdtGid, p._t1104W, p.isDown ? 1 : 0, r ? r.k + '/' + r.cat : '-']); } return out.sort((a, b) => (a[0] < b[0] ? -1 : 1)); };
  const gdesc = () => B._t1039Probe.gangs().map((g) => { const T = g.t1104 || {}; return [g.id, g.n, T.st, T.met, T.pile == null ? null : T.pile]; });
  const piles = () => { const s = B._t1459Probe.state(); return [...s.piles.values()].map((p) => [p.id, p.st, +(+p.kg || 0).toFixed(2), p.x, p.y]); };
  const R = { days: {}, cut, atCut: null, trace: [], tickHash: [], tickN: 0 };
  function doCut() {
    const before = snap(), pl0 = piles();
    const H0 = B._t765Probe.setHost(null); B._t765Probe.setHost(H0.host, H0.db);
    B._t765Probe.save(H0.host.world.day);   // = `t1544Save` 몸통(하네스는 init 이 안 돌아 S.ready 가 false — 가드를 건너 직접)
    const row = H0.db.rows[H0.db.rows.length - 1], js = JSON.parse(row.json);
    R.atCut = { tick: R.tickN, day: row.day, piles: pl0, hasCol: !!js.t1544, hasPilesKey: !!(js.t1544 && 'piles' in js.t1544), rowPiles: js.t1544 && Array.isArray(js.t1544.piles) ? js.t1544.piles.length : null };
    for (const s of before) { DEPS.players.delete(s[0]); DEPS.npcs.delete(s[0]); if (VH.state.bodyExits) VH.state.bodyExits.delete(s[0]); }
    B._t1544Probe.reboot({ data: JSON.stringify(js), day: row.day });
    R.atCut.pilesAfter = piles(); R.atCut.bodiesSame = JSON.stringify(before) === JSON.stringify(snap());
  }
  V.__p3Bind = function (st) {
    DEPS = st.deps; const sp = st.deps.spawnNpc;
    st.deps.spawnNpc = (q) => { const p = sp(q); if (p && q && q.pid != null && q.pid !== p.pid && !st.deps.players.has(q.pid)) { st.deps.players.delete(p.pid); st.deps.npcs.delete(p.pid); p.pid = q.pid; st.deps.players.set(p.pid, p); st.deps.npcs.add(p.pid); } return p; };   // 꾸민 세계 spawnNpc 가 요청 pid 를 안 지킨다(T1552 회부 2 — 운영 존은 지킨다)
    VH = _b.apply(this, arguments);
    const tb = VH.tickBodyExits;
    VH.tickBodyExits = function () {
      R.tickN++;
      if (cut != null && R.tickN === cut && !R.atCut) doCut();
      if (TRACE) { const n = piles().length; if (n && R.pileTick == null) R.pileTick = R.tickN; }
      if (cut == null || (R.tickN >= cut && R.tickN < cut + WIN)) R.tickHash.push(H1([snap(), gdesc(), piles()]));
      return tb.apply(this, arguments);
    };
    return VH;
  };
  const _d = B._t1039Probe.daily;
  B._t1039Probe.daily = function (d) {
    const r = _d.apply(this, arguments);
    const o = JSON.parse(JSON.stringify(Object.assign({}, B.stats(), { log: undefined, t1544: undefined })));
    if (o.t1079) delete o.t1079.relink; if (o.t1431) delete o.t1431.ms;   // 되살림 계수 · 벽시계 칸(세계 값 아님)
    R.days[d] = H1([snap(), gdesc(), piles(), o]);
    return r;
  };
  const _w = process.stdout.write.bind(process.stdout);
  process.stdout.write = function (s) { if (typeof s === 'string' && s.startsWith('@@{')) _w('@@R' + JSON.stringify(R) + '\n'); return _w(s); };
  process.argv[2] = '--child'; process.argv[3] = '-';
  require(T1404);
} else {
  let pass = 0, fail = 0;
  const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d ? ' — ' + d : ''}`); };
  const run = (cut, battle, patch, extra) => {
    const env = Object.assign({}, process.env);
    for (const k of ['T1544_BANDIT_SAVE', 'T1517_WAR_SNAP', 'T1431_RAID_BATTLE', 'T1459_LOOT_GROUND', 'T1459_LIVE', 'T1404_DEN_ROUTE', 'T1404_GANG_FORAGE', 'T1404_GANG_SIZE', 'T1572H_PATCH']) delete env[k];
    for (const k of ['T1404_DEN_ROUTE', 'T1404_GANG_FORAGE', 'T1404_GANG_SIZE', 'T1460_DEN_LAND', 'T1469_DEN_MOVE']) env[k] = '0';   // ★[T1932] 지운 칸 = 끔이 아니게 될 날(도적 살림 켬 기본)을 위해 — 끔은 `=0` 으로 적는다
    Object.assign(env, { T1404H_SUB: 'lurk', T1404_RAID_LURK: '1', NODE_OPTIONS: '--max-old-space-size=2048' }, battle ? { T1431_RAID_BATTLE: '1', T1459_LOOT_GROUND: '1' } : {}, patch ? { T1572H_PATCH: patch } : {});
    const r = spawnSync(process.execPath, [__filename, '--child', cut == null ? '-' : String(cut)].concat(extra || []), { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 600000 });
    const L = (r.stdout || '').split('\n'), be = L.find((l) => l.startsWith('@@{"baitErr"'));
    if (be) return { err: be };
    const l = L.find((x) => x.startsWith('@@R'));
    try { return JSON.parse(l.slice(3)); } catch (e) { return { err: (r.stderr || '').slice(-400) || ('rc ' + r.status) }; }
  };
  const cmp = (base, c) => {   // 뒤 20날 날 지문 · 끊은 틱부터 창 틱 지문
    const d0 = c.atCut.day | 0; let n = 0, same = 0, first = null;
    for (let d = d0 + 1; d <= d0 + 20; d++) { if (!(d in base.days) || !(d in c.days)) continue; n++; if (base.days[d] === c.days[d]) same++; else if (first == null) first = d; }
    let ft = null; for (let i = 0; i < c.tickHash.length; i++) if (c.tickHash[i] !== base.tickHash[c.cut - 1 + i]) { ft = c.cut + i; break; }
    return { n, same, first, ticks: c.tickHash.length, firstTick: ft };
  };
  const baseB = run(null, true, null, ['--trace']), baseP = run(null, false);
  if (baseB.err || baseP.err || baseB.pileTick == null) { ok(false, '[전제] 안 끈 판 둘이 돌았고 몸 전투 판에 더미가 섰다', short({ b: baseB.err || baseB.pileTick, p: baseP.err })); process.exit(1); }
  const cutPile = baseB.pileTick + 1, cutPre = baseB.pileTick - 100;
  function checks(patch) {
    const L = [];
    const a = run(cutPile, true, patch), b = run(cutPre, true, patch), c = run(cutPile, false, patch);
    const bad = [a, b, c].find((x) => x.err || !x.atCut);
    if (bad) { L.push(['0', false, '[전제] 끊은 판 셋이 돌았다', short(bad.err || bad)]); return L; }
    const A = cmp(baseB, a), Bc = cmp(baseB, b), C = cmp(baseP, c);
    L.push(['①', a.atCut.piles.length >= 1 && a.atCut.rowPiles === a.atCut.piles.length && JSON.stringify(a.atCut.pilesAfter) === JSON.stringify(a.atCut.piles) && a.atCut.bodiesSame && A.n === 20 && A.same === 20 && A.ticks === WIN && A.firstTick === null,
      `① 몸 전투 · 더미로 걷는 중(틱 ${cutPile})에 껐다 켜도 더미가 그 자리 · 그 kg 으로 남고 뒤 20날 · ${WIN}틱이 안 끈 세계와 같다`, short({ at: a.atCut, cmp: A })]);
    L.push(['②', b.atCut.piles.length === 0 && b.atCut.hasCol && !b.atCut.hasPilesKey && Bc.n === 20 && Bc.same === 20,
      `② 몸 전투 · 만나기 전(틱 ${cutPre})에 끊으면 저장 줄에 더미 칸이 없다(T1552 바이트) · 뒤 20날 같다`, short({ at: b.atCut, cmp: Bc })]);
    L.push(['③', c.atCut.piles.length === 0 && c.atCut.hasCol && !c.atCut.hasPilesKey && C.n === 20 && C.same === 20,
      `③ 그냥 약탈(몸 전투 끔 = 기본) · 같은 틱(${cutPile})에 끊으면 더미 칸이 없고 뒤 20날 같다`, short({ at: c.atCut, cmp: C })]);
    return L;
  }
  console.log('\n=== T1572 — 약탈 싸움 직후 껐다 켜도 버린 짐 더미가 남는다(도적 저장 칸 `t1544.piles`) ===');
  for (const [, c, m, d] of checks(null)) ok(c, m, d);
  console.log('\n  ── 미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언)');
  const RED = (L) => L.filter((x) => !x[1]).map((x) => x[0]);
  const WANT = { noLoad: ['①'], alwaysKey: ['②', '③'] };
  const BR = {}; for (const k of Object.keys(BAITS)) BR[k] = RED(checks(k));
  const same = (k) => JSON.stringify(BR[k]) === JSON.stringify(WANT[k]);
  ok(same('noLoad'), `미끼 — 되살릴 때 더미를 안 놓는 사본 → 빨강 줄이 꼭 {${WANT.noLoad.join(', ')}}`, `바꾼 자리 1 · 빨강 {${BR.noLoad.join(', ')}}`);
  ok(same('alwaysKey'), `미끼 — 더미가 없어도 칸을 싣는 사본 → 빨강 줄이 꼭 {${WANT.alwaysKey.join(', ')}}`, `바꾼 자리 1 · 빨강 {${BR.alwaysKey.join(', ')}}`);
  console.log(`\n=== ${pass}/${pass + fail} 통과 ===`);
  process.exit(fail ? 1 : 0);
}
