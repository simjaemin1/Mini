#!/usr/bin/env node
'use strict';
// 계측/T1552_2026-12-02/raid-pair.js — 약탈 싸움 한가운데 저장 → 껐다 켬 → 안 끈 세계와 20날 견줌(기본 = 켬 · 제품 무변 · 이 폴더 안 픽스처)
//   꾸민 세계 = T1404 하네스 'lurk'(길목 단 5명이 은거지에서 길목으로 걷고 · 하루 길 캐러밴 하나가 402 에 떠나 만남이 난다) — 사본 0 · 그 아이 판을 그대로 빌린다.
//   쓰는 법: node raid-pair.js --child <저장 날|-> [--battle]  (아이: 한 판 · 줄마다 날 요약)  /  node raid-pair.js [--battle]  (부모: 저장 날 402 · 403 마다 안 끈 판 ↔ 껐다 켠 판)
//   손잡이 env 는 안 준다(= 새 기본 켬). `--battle` 은 약탈 몸 전투 `T1431_RAID_BATTLE=1` + 땅 짐 `T1459_LOOT_GROUND=1` 을 얹는다(끔 기본 손잡이 · 싸움이 battle-core 로 선다).
const path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), SC = path.join(ROOT, 'scripts');
const DAYS_AFTER = 24;   // 12 → 24 날(저장 날 + 20 날까지 보려고 — 꾸민 세계의 판 길이만 늘린다)
if (process.argv[2] === '--child') {
  require(path.join(SC, 'lib-port')).noCentral();
  const cutArg = process.argv[3], cut = cutArg === '-' ? null : +cutArg;
  const Module = require('module'), _c = Module.prototype._compile;
  const T1404 = path.join(SC, 'test-t1404-bandit-live.js');
  Module.prototype._compile = function (content, filename) {
    if (filename === T1404) { const a = "(SUB === 'lurk' || SUB === 'lurkB') ? 12 : 40;"; if (content.split(a).length !== 2) { process.stdout.write('@@{"err":"DAYS 자리"}\n'); process.exit(3); } content = content.replace(a, "(SUB === 'lurk' || SUB === 'lurkB') ? " + DAYS_AFTER + " : 40;"); }
    return _c.call(this, content, filename);
  };
  const V = require(path.join(ROOT, 'server', 'villages'));
  let DEPS = null, VH = null; const _b = V.__p3Bind;
  V.__p3Bind = function (st) {
    DEPS = st.deps; const sp = st.deps.spawnNpc;
    st.deps.spawnNpc = (q) => { const p = sp(q); if (p && q && q.pid != null && q.pid !== p.pid && !st.deps.players.has(q.pid)) { st.deps.players.delete(p.pid); st.deps.npcs.delete(p.pid); p.pid = q.pid; st.deps.players.set(p.pid, p); st.deps.npcs.add(p.pid); } return p; };
    VH = _b.apply(this, arguments); return VH;
  };
  const B = require(path.join(ROOT, 'server', 'bandits'));
  const snap = () => { const out = [], bx = (VH.state && VH.state.bodyExits) || new Map(); for (const p of DEPS.players.values()) if (p.isNpc && p.simJob === 'bandit') { const r = bx.get(p.pid); out.push([p.pid, +p.x.toFixed(2), +p.y.toFixed(2), p.hp, JSON.stringify(p.inventory || {}), p._bdtGid, p._t1104W, p.isDown ? 1 : 0, r ? r.k + '/' + r.cat : '-']); } return out.sort((a, b) => (a[0] < b[0] ? -1 : 1)); };
  const R = { days: {}, cut, atCut: null, rebootBodies: null };
  const _d = B._t1039Probe.daily;
  B._t1039Probe.daily = function (d) {
    const r = _d.apply(this, arguments);
    if (cut != null && d === cut && !R.atCut) {
      B._t765Probe.save(d);
      const H = B._t765Probe.setHost(null); B._t765Probe.setHost(H.host, H.db);
      const row = H.db.rows[H.db.rows.length - 1], js = JSON.parse(row.json);
      const before = snap(); R.atCut = { bodies: before.length, walking: before.filter((s) => s[6] != null).length, onTrip: before.filter((s) => s[8] !== '-').length, hasCol: !!js.t1544, rowBodies: js.t1544 ? js.t1544.bodies.length : 0, trips: (B.t1104().gangs || []).filter((g) => g.t).length };
      for (const s of before) { DEPS.players.delete(s[0]); DEPS.npcs.delete(s[0]); if (VH.state.bodyExits) VH.state.bodyExits.delete(s[0]); }
      B._t1544Probe.reboot({ data: JSON.stringify(js), day: d });
      const after = snap(); R.rebootBodies = { n: after.length, same: JSON.stringify(before) === JSON.stringify(after) };
    }
    R.days[d] = { b: snap(), g: B.t1039().bodies.length, st: (B.t1104().gangs || []).map((g) => [g.id, g.n, g.t ? g.t.st : null]) };
    return r;
  };
  const _w = process.stdout.write.bind(process.stdout);
  process.stdout.write = function (s) { if (typeof s === 'string' && s.startsWith('@@{')) { R.raids = JSON.parse(s.slice(2)).raids; R.A = (() => { const o = JSON.parse(s.slice(2)); return { newBodies: o.A && o.A.newBodies, jumps: o.A && o.A.jumps, ev: o.A && o.A.ev }; })(); _w('@@R' + JSON.stringify(R) + '\n'); } return _w(s); };
  process.argv[2] = '--child'; process.argv[3] = '-';
  require(T1404);
} else {
  const battle = process.argv.includes('--battle');
  const run = (cut) => {
    const env = Object.assign({}, process.env); for (const k of ['T1544_BANDIT_SAVE', 'T1517_WAR_SNAP', 'T1431_RAID_BATTLE', 'T1459_LOOT_GROUND', 'T1459_LIVE', 'T1404_DEN_ROUTE', 'T1404_GANG_FORAGE', 'T1404_GANG_SIZE']) delete env[k];
    Object.assign(env, { T1404H_SUB: 'lurk', T1404_RAID_LURK: '1' }, battle ? { T1431_RAID_BATTLE: '1', T1459_LOOT_GROUND: '1' } : {}, process.argv.includes('--off') ? { T1544_BANDIT_SAVE: '0' } : {});   // --off = 대조(`'0'` · 끔은 갈려야 맞다)
    const r = spawnSync(process.execPath, [__filename, '--child', cut == null ? '-' : String(cut)], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 27, timeout: 600000 });
    const l = (r.stdout || '').split('\n').find((x) => x.startsWith('@@R'));
    try { return JSON.parse(l.slice(3)); } catch (e) { return { err: (r.stderr || '').slice(-300) || ('rc ' + r.status) }; }
  };
  const out = [];
  const base = run(null);
  if (base.err) { console.log('안 끈 판 실패', base.err); process.exit(2); }
  for (const cut of [402, 403]) {
    const c = run(cut); if (c.err) { console.log('껐다 켠 판 실패', cut, c.err); continue; }
    const last = cut + 20; let first = null, nSame = 0, nDays = 0;
    for (let d = cut + 1; d <= last; d++) { const a = base.days[d], b = c.days[d]; if (!a || !b) continue; nDays++; if (JSON.stringify(a) === JSON.stringify(b)) nSame++; else if (first == null) first = { d, base: JSON.stringify(a).slice(0, 300), cut: JSON.stringify(b).slice(0, 300) }; }
    const rs = (x) => JSON.stringify(x.raids || []);
    out.push({ cut, battle, off: process.argv.includes('--off'), atCut: c.atCut, reboot: c.rebootBodies, daysCompared: nDays, daysSame: nSame, firstDiff: first, raidsSame: rs(base) === rs(c), raids: (base.raids || []).map((r) => [r.day, r.at, r.leg, r.n0, r.n1]) });
  }
  console.log(JSON.stringify(out, null, 1));
}
