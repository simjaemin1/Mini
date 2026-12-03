#!/usr/bin/env node
'use strict';
// 계측/T1572_2026-12-03/raid/tick-cut.js — 약탈 싸움 한가운데 **틱 단위** 종료 저장(`bandits.t1544Save`) → 껐다 켬 → 안 끈 세계와 견줌.
//   T1552 raid-pair.js 를 틀로 빌림(날 훅 → 게임 틱 훅). 제품 무변. 꾸민 세계 = T1404 하네스 'lurk'(DAYS 24).
//   자식: node tick-cut.js --child <끊을 틱|-> [--battle] [--trace]   (틱 = 하네스 100ms 틱 1부터 · 끊김 = 그 틱이 돌기 직전 = 앞 틱이 다 끝난 상태)
//   부모: node tick-cut.js [--battle] [--ticks a,b,c]      (--ticks 없으면 안 끈 판 trace 로 표지 틱을 찾아 자동)
const path = require('path'), { spawnSync } = require('child_process'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..', '..'), SC = path.join(ROOT, 'scripts');
const DAYS_AFTER = 24, WIN = 900;   // 비교 창 = 끊은 틱부터 900틱(3날) 틱마다 해시
const H1 = (x) => crypto.createHash('md5').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 10);
if (process.argv[2] === '--child') {
  require(path.join(SC, 'lib-port')).noCentral();
  const cutArg = process.argv[3], cut = cutArg === '-' ? null : +cutArg, TRACE = process.argv.includes('--trace');
  const Module = require('module'), _c = Module.prototype._compile;
  const T1404 = path.join(SC, 'test-t1404-bandit-live.js');
  Module.prototype._compile = function (content, filename) {
    if (filename === T1404) { const a = "(SUB === 'lurk' || SUB === 'lurkB') ? 12 : 40;"; if (content.split(a).length !== 2) { process.stdout.write('@@{"err":"DAYS 자리"}\n'); process.exit(3); } content = content.replace(a, "(SUB === 'lurk' || SUB === 'lurkB') ? " + DAYS_AFTER + " : 40;"); }
    return _c.call(this, content, filename);
  };
  const V = require(path.join(ROOT, 'server', 'villages'));
  let DEPS = null, VH = null; const _b = V.__p3Bind;
  const B = require(path.join(ROOT, 'server', 'bandits'));
  const snap = () => { const out = [], bx = (VH.state && VH.state.bodyExits) || new Map(); for (const p of DEPS.players.values()) if (p.isNpc && p.simJob === 'bandit') { const r = bx.get(p.pid); out.push([p.pid, +p.x.toFixed(2), +p.y.toFixed(2), p.hp, JSON.stringify(p.inventory || {}), p._bdtGid, p._t1104W, p.isDown ? 1 : 0, r ? r.k + '/' + r.cat : '-']); } return out.sort((a, b) => (a[0] < b[0] ? -1 : 1)); };
  const gdesc = () => B._t1039Probe.gangs().map((g) => { const T = g.t1104 || {}; return [g.id, g.n, T.st, T.met, T.pile == null ? null : T.pile]; });
  const piles = () => { try { const s = B._t1459Probe.state(); const P = s && s.piles; return P ? [...(P instanceof Map ? P.values() : P)].map((p) => [p.id, p.st, +(+p.kg || 0).toFixed(2)]) : null; } catch (e) { return 'err'; } };
  const R = { days: {}, cut, atCut: null, trace: [], tickHash: [], tickN: 0 };
  let lastSig = '';
  function doCut() {
    const before = snap();
    const alive = before.filter((s) => !s[7]);
    const bw = VH.state.bodyExits || new Map();
    R.atCut = { tick: R.tickN, day: null, gangs: gdesc(), piles: piles(), bodies: before.length, walking: before.filter((s) => s[6] != null).length, hpSum: before.reduce((a, s) => a + (+s[3] || 0), 0), hpMin: before.length ? Math.min(...before.map((s) => s[3])) : null, down: before.filter((s) => s[7]).length, bodyList: before.map((s) => [s[0], s[1], s[2], s[3], s[7], s[6]]) };
    { const p0 = DEPS.players.get(before[0] && before[0][0]); if (p0) { const pk = VH.t1544Pack ? VH.t1544Pack(p0) : null; R.atCut.dbg = { liveX: p0.x, packX: pk && pk.x, packAllX: pk && pk.$all && pk.$all.x, bxProg: (VH.state.bodyExits.get(p0.pid) || {}).prog, bxL: (VH.state.bodyExits.get(p0.pid) || {}).L, bxPts: (VH.state.bodyExits.get(p0.pid) || {}).pts && VH.state.bodyExits.get(p0.pid).pts.length }; } }
    const _nr0 = B._t765Probe.setHost(null); B._t765Probe.setHost(_nr0.host, _nr0.db); R.atCut.rowsBefore = _nr0.db.rows.length; R.atCut.cond = { on: B.T1544_BANDIT_SAVE, host: !!_nr0.host, world: !!(_nr0.host && _nr0.host.world), wday: _nr0.host && _nr0.host.world && _nr0.host.world.day };
    B._t765Probe.save(_nr0.host.world.day);   // ★ = `t1544Save`(bandits.js:2379) 의 몸통 `save(S.host.world.day)` — 하네스는 S.ready 가 false(init 안 돔)라 가드가 막아 직접 부른다(라이브 존은 ready=true 라 가드 통과)
    const H = B._t765Probe.setHost(null); B._t765Probe.setHost(H.host, H.db);
    const row = H.db.rows[H.db.rows.length - 1], js = JSON.parse(row.json);
    R.atCut.rowsAfter = H.db.rows.length; R.atCut.hasCol = !!js.t1544; R.atCut.rowBodies = js.t1544 ? js.t1544.bodies.length : 0; R.atCut.day = row.day != null ? row.day : null;
    R.atCut.savedBody0 = js.t1544 && js.t1544.bodies[0] ? { x: js.t1544.bodies[0].x, y: js.t1544.bodies[0].y, bx: JSON.stringify(js.t1544.bodies[0].$bx).slice(0, 400), liveXY: [before[0] && before[0][1], before[0] && before[0][2]] } : null;
    R.atCut.savedGangT = (js.gangs || []).map((g) => [g.id, g.n, g.t1104 ? [g.t1104.st, g.t1104.met, g.t1104.pile] : null]);
    for (const s of before) { DEPS.players.delete(s[0]); DEPS.npcs.delete(s[0]); if (VH.state.bodyExits) VH.state.bodyExits.delete(s[0]); }
    B._t1544Probe.reboot({ data: JSON.stringify(js), day: R.atCut.day });
    const after = snap();
    R.atCut.after = { n: after.length, same: JSON.stringify(before) === JSON.stringify(after), gangs: gdesc(), piles: piles() };
    if (!R.atCut.after.same) { const bm = new Map(before.map((s) => [s[0], JSON.stringify(s)])); R.atCut.after.diff = after.filter((s) => bm.get(s[0]) !== JSON.stringify(s)).slice(0, 3).map((s) => [bm.get(s[0]), JSON.stringify(s)]); R.atCut.after.lostPids = before.filter((s) => !after.some((a) => a[0] === s[0])).length; }
  }
  V.__p3Bind = function (st) {
    DEPS = st.deps; const sp = st.deps.spawnNpc;
    st.deps.spawnNpc = (q) => { const p = sp(q); if (p && q && q.pid != null && q.pid !== p.pid && !st.deps.players.has(q.pid)) { st.deps.players.delete(p.pid); st.deps.npcs.delete(p.pid); p.pid = q.pid; st.deps.players.set(p.pid, p); st.deps.npcs.add(p.pid); } return p; };
    VH = _b.apply(this, arguments);
    const tb = VH.tickBodyExits;
    VH.tickBodyExits = function () {   // 게임 틱 훅 — 하네스 틱마다 첫 줄(= 앞 틱이 다 끝난 상태)
      R.tickN++;
      if (cut != null && R.tickN === cut && !R.atCut) doCut();
      if (TRACE || cut == null || (R.atCut && R.tickN >= cut && R.tickN < cut + WIN)) {
        const sn = snap(), gd = gdesc(), pl = piles(), sig = JSON.stringify([gd, pl, sn.length, sn.map((s) => [s[3], s[7], s[6] != null ? 1 : 0, s[8]])]);
        if (TRACE && sig !== lastSig) { lastSig = sig; R.trace.push({ tick: R.tickN, gangs: gd, piles: pl, n: sn.length, hp: sn.map((s) => s[3]), down: sn.filter((s) => s[7]).length, walking: sn.filter((s) => s[6] != null).length, onTrip: sn.filter((s) => s[8] !== '-').length }); }
        if (cut == null || (R.tickN >= cut && R.tickN < cut + WIN)) R.tickHash.push(H1([sn, gd, pl]));
      }
      return tb.apply(this, arguments);
    };
    return VH;
  };
  const _d = B._t1039Probe.daily;
  B._t1039Probe.daily = function (d) {
    const r = _d.apply(this, arguments);
    const st = B.stats(); const stj = JSON.stringify(Object.assign({}, st, { log: undefined, t1544: undefined }));   // 아래에서 t1079.relink · t1431.ms 도 뺀다
    { const o = JSON.parse(stj); if (o.t1079) delete o.t1079.relink; if (o.t1431) delete o.t1431.ms; var stj2 = JSON.stringify(o); }   // t1544 칸(되살림 횟수)은 껐다 켠 쪽에만 서는 계수 — 세계 값 아님
    R.days[d] = { b: snap(), g: B.t1039().bodies.length, st: (B.t1104().gangs || []).map((g) => [g.id, g.n, g.t ? g.t.st : null]), gd: gdesc(), stat: H1(stj2), statO: JSON.parse(stj2), led: B._t765Probe.ledger().length, pl: piles() };
    return r;
  };
  const _w = process.stdout.write.bind(process.stdout);
  process.stdout.write = function (s) { if (typeof s === 'string' && s.startsWith('@@{')) { const o = JSON.parse(s.slice(2)); R.raids = o.raids; R.A = { newBodies: o.A && o.A.newBodies, jumps: o.A && o.A.jumps, ev: o.A && o.A.ev }; R.t1431 = (o.st && o.st.t1431) || null; _w('@@R' + JSON.stringify(R) + '\n'); } return _w(s); };
  process.argv[2] = '--child'; process.argv[3] = '-';
  require(T1404);
} else {
  const battle = process.argv.includes('--battle');
  const run = (cut, extra) => {
    const env = Object.assign({}, process.env); for (const k of ['T1544_BANDIT_SAVE', 'T1517_WAR_SNAP', 'T1431_RAID_BATTLE', 'T1459_LOOT_GROUND', 'T1459_LIVE', 'T1404_DEN_ROUTE', 'T1404_GANG_FORAGE', 'T1404_GANG_SIZE']) delete env[k];
    Object.assign(env, { T1404H_SUB: 'lurk', T1404_RAID_LURK: '1', NODE_OPTIONS: '--max-old-space-size=2048' }, battle ? { T1431_RAID_BATTLE: '1', T1459_LOOT_GROUND: '1' } : {});
    const r = spawnSync(process.execPath, [__filename, '--child', cut == null ? '-' : String(cut)].concat(battle ? ['--battle'] : [], extra || []), { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 900000 });
    const l = (r.stdout || '').split('\n').find((x) => x.startsWith('@@R'));
    try { return JSON.parse(l.slice(3)); } catch (e) { return { err: (r.stderr || '').slice(-400) || ('rc ' + r.status) }; }
  };
  const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
  const outDir = arg('--out') || __dirname;
  const strip = (x) => { const o = Object.assign({}, x); delete o.statO; return JSON.stringify(o); };
  const sdiff = (a, b) => (strip(a) === strip(b) ? 0 : 1);
  const t0 = Date.now(), res = { battle, runs: 0, cuts: [] };
  const base = run(null, ['--trace']); res.runs++;
  if (base.err) { console.log('안 끈 판 실패', base.err); process.exit(2); }
  const fs = require('fs'), tag = battle ? 'battle' : 'plain';
  fs.writeFileSync(path.join(outDir, 'trace-' + tag + '.json'), JSON.stringify({ trace: base.trace, raids: base.raids, t1431: base.t1431, ticks: base.tickHash.length }, null, 1));
  res.raids = (base.raids || []).map((r) => [r.day, r.at, r.leg, r.n0, r.n1, r.done]);
  const ticks = arg('--ticks') ? arg('--ticks').split(',').map(Number) : [];
  for (const cut of ticks) {
    const c = run(cut, []); res.runs++;
    if (c.err) { res.cuts.push({ cut, err: c.err }); continue; }
    let firstTick = null; for (let i = 0; i < c.tickHash.length; i++) if (c.tickHash[i] !== base.tickHash[cut - 1 + i]) { firstTick = cut + i; break; }
    const dayCut = c.atCut && c.atCut.day; let first = null, nSame = 0, nDays = 0;
    for (let d = (dayCut | 0) + 1; d <= (dayCut | 0) + 20; d++) { const a = base.days[d], b = c.days[d]; if (!a || !b) continue; nDays++; if (sdiff(a, b) === 0) nSame++; else if (first == null) { const ks = Object.keys(a).filter((k) => k !== 'statO' && JSON.stringify(a[k]) !== JSON.stringify(b[k])); const sk = (function f(x, y, p, o) { if (x && y && typeof x === 'object' && typeof y === 'object') { for (const k of new Set(Object.keys(x).concat(Object.keys(y)))) f(x[k], y[k], p + '.' + k, o); } else if (JSON.stringify(x) !== JSON.stringify(y)) o.push(p + ': ' + JSON.stringify(x) + ' vs ' + JSON.stringify(y)); return o; })(a.statO, b.statO, '', []).slice(0, 8);
 first = { d, keys: ks, statKeys: sk, base: ks.map((k) => JSON.stringify(a[k]).slice(0, 260)), cut: ks.map((k) => JSON.stringify(b[k]).slice(0, 260)) }; } }
    const perDay = {}; for (let d = (dayCut | 0) + 1; d <= (dayCut | 0) + 20; d++) { const a = base.days[d], b = c.days[d]; if (!a || !b) continue; const ks = Object.keys(a).filter((k) => k !== 'statO' && JSON.stringify(a[k]) !== JSON.stringify(b[k])); if (ks.length) perDay[d] = ks; }
    const rs = (x) => JSON.stringify(x.raids || []);
    res.cuts.push({ cut, atCut: c.atCut, tickWinCompared: c.tickHash.length, firstTickDiff: firstTick, daysCompared: nDays, daysSame: nSame, firstDayDiff: first, diffKeysByDay: perDay, raidsSame: rs(base) === rs(c) });
  }
  res.ms = Date.now() - t0;
  const out = JSON.stringify(res, null, 1); fs.writeFileSync(path.join(outDir, 'result-' + tag + (ticks.length ? '-' + ticks.join('_') : '') + '.json'), out);
  console.log(out.slice(0, 3000));
}
