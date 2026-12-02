#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 4   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1544-bandit-restore.js — 껐다 켜도 도적이 그대로(T1544 · ① 복원 TDZ 고침 · ② `T1544_BANDIT_SAVE` 끔 기본) ==========================
//
// ★왜 [지시 T1544 · T1498 회부 1 · T1540 회부 1 · 2 · ★재민 10-14 "서버는 멈춰도 지난 채로 이어 간다" · 11-02 "도적과 은신처는 맵에 실제로 있는 것"]
//   ① `Bandits.init()` 복원이 청크 건물 올리기에서 `T1438_DECAY`(파일 아래 `const`)를 그 선언보다 먼저 읽어 던졌다 → 늘 "복원 실패 — 신규 스캔".
//   ② 도적 몸은 비영속이라 되살린 세계는 단 줄에서 은거지 곁에 몸을 새로 세웠다(자리 · 짐 · 하던 일 · 걷던 길이 바뀜 — 109날 갈림의 칸).
// 판(운영 함수 그대로 · 사본 0): 정적 자 `scripts/t1544-tdz-scan.js`(맨 위 줄 → 닿는 맨 위 함수 닫힘 → 그 줄보다 뒤 선언 렉시컬) ·
//   도적 층 저장 `save` · 복원 `restore` → `_bindRest`(`_t1544Probe.reboot` — 존 부팅이 부르는 두 함수 그대로) · 마을 층 몸 줄 문 `_t1544Pack` · `_t1544Spawn` ·
//   T1404 하네스의 꾸민 세계(`test-t1404-bandit-live.js --child` 'lurk' — 길목 단 5명이 은거지에서 길목으로 걷는다 · 그 판을 손잡이만 켜서 빌린다 · 사본 0).
//   꾸민 세계의 존 문 `spawnNpc` 는 저장 pid 를 받도록만 감싼다(운영 zone `spawnNpc` 의 `opts.pid` 그 꼴).
//   ① 정적 — `T1438_DECAY` 선언이 부팅 `Bandits.init()` 줄보다 앞 · 자가 그 이름을 후보로 안 든다(자는 살아 있다: 종전 꼴 글자를 주면 후보로 든다)
//   ② 켬 — 길목으로 걷는 중(날 402)에 저장 → 몸을 다 지우고(다시 뜸) → 운영 복원 · 부팅 줄: 몸 수 · pid · 자리 · HP · 짐 · 단 결속 · 걷던 길 · 결정 차례가 그대로 ·
//        은거지 건물(모닥불 · 짐 더미) 수가 그대로(두 번 0) · 그 뒤 날도 판이 돈다(만남까지)
//   ③ 끔(`'0'`) — 저장 줄에 `t1544` 칸 0(종전 바이트 꼴) · 다시 뜨면 종전 길(몸을 새로 세운다 — 자리가 바뀜 = 고친 줄이 무는 자리)
//   ④ 옛 저장(켬 · `t1544` 칸 없는 줄) — 종전 길로 서고 그 뒤 저장부터 몸 줄을 싣는다
//   미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언): 선언보다 먼저 읽는 사본(정적) · 도적 몸을 다시 세우는 사본 · 은거지 건물이 두 번 서는 사본 · 끔에서 칸이 다른 사본
// 실행: node scripts/test-t1544-bandit-restore.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존 모듈을 싣는다 — 존이 기본 localhost:3010(나란히 돌면 남의 central 에 붙는다)
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const BF = path.join(ROOT, 'server', 'bandits.js'), ZF = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  tdzBack: { f: ZF, at: ['const T1438_DECAY = Decay.ON;   // ★[T1544] 머리에 둔다', 'const _t1544Bait = 0;   // 미끼 — 머리 선언을 걷음(종전 자리로) ·'], tail: '\nconst T1438_DECAY = Decay.ON;   // 미끼 — 종전 자리(파일 끝)\n' },
  rebuild: { f: BF, at: ['  if (T1544_BANDIT_SAVE && d.t1544) _t1544Load(d.t1544);', '  /* 미끼 — 저장된 몸을 안 쓰고 다시 세운다 */'] },
  doubleCamp: { f: BF, at: ["  const P = S.host && S.host.t1079Find ? S.host.t1079Find(g.camp, g.id) : null;", "  const P = null;   /* 미끼 — 더미 행을 못 찾은 척(새로 세운다) */"] },
  offDiff: { f: BF, at: ['    const _t1544 = T1544_BANDIT_SAVE ? _t1544Dump() : null;', '    const _t1544 = T1544_BANDIT_SAVE ? _t1544Dump() : { bodies: [], map: [] };   /* 미끼 — 끔에서도 칸 */'] },
};
const short = (x) => JSON.stringify(x).slice(0, 420);

if (process.argv[2] === '--child') {   // ── 아이 판 — T1404 꾸민 세계 · 날 402 에 저장 → 다시 뜸 ────────────────────────────────
  const bait = process.argv[3] && process.argv[3] !== '-' ? BAITS[process.argv[3]] : null;
  const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (bait && filename === bait.f && bait.f === BF) {
      const n = content.split(bait.at[0]).length - 1;
      if (n !== 1) { process.stdout.write('@@{"baitErr":"미끼 자리 ' + n + '번"}\n'); process.exit(3); }
      content = content.replace(bait.at[0], bait.at[1]);
    }
    return _c.call(this, content, filename);
  };
  const V = require(path.join(ROOT, 'server', 'villages'));
  let DEPS = null, VH = null;
  const _b = V.__p3Bind;
  V.__p3Bind = function (st) {
    DEPS = st.deps; const sp = st.deps.spawnNpc;
    st.deps.spawnNpc = (q) => { const p = sp(q); if (p && q && q.pid != null && q.pid !== p.pid && !st.deps.players.has(q.pid)) { st.deps.players.delete(p.pid); st.deps.npcs.delete(p.pid); p.pid = q.pid; st.deps.players.set(p.pid, p); st.deps.npcs.add(p.pid); } return p; };   // 운영 zone `spawnNpc` 의 `opts.pid` 꼴
    VH = _b.apply(this, arguments); return VH;
  };
  const B = require(BF);
  const OLD = process.env.T1544H_OLD === '1';
  const snap = () => {
    const out = [], P = DEPS.players, bx = (VH.state && VH.state.bodyExits) || new Map();
    for (const p of P.values()) if (p.isNpc && p.simJob === 'bandit') {
      const r = bx.get(p.pid);
      out.push({ pid: p.pid, x: +p.x.toFixed(3), y: +p.y.toFixed(3), hp: p.hp, inv: JSON.stringify(p.inventory || {}), gid: p._bdtGid, w: p._t1104W, npc: DEPS.npcs.has(p.pid), bx: r ? { k: r.k, cat: r.cat, n: (r.pts || []).length } : null });
    }
    return out;
  };
  const camps = () => { let n = 0; for (const b of DEPS.buildings.values()) if (b.ownerId === 'bandit_den') n++; return n; };
  const R = { before: null, after: null, keys: null, campB: null, campA: null, loads: null, row2keys: null, later: null };
  const _d = B._t1039Probe.daily;
  B._t1039Probe.daily = function (d) {
    const r = _d.apply(this, arguments);
    if (d === 402 && !R.before && process.env.T1544H_NOREBOOT !== '1') {
      B._t765Probe.save(d);
      const H = B._t765Probe.setHost(null); B._t765Probe.setHost(H.host, H.db);   // 지금 호스트 · DB(꾸민 줄)
      const rows = H.db.rows, row = rows[rows.length - 1], js = JSON.parse(row.json);
      R.keys = Object.keys(js); R.before = snap(); R.campB = camps();
      if (OLD) delete js.t1544;
      //   다시 뜸 — 몸이 다 사라진다(존 프로세스가 내려감 · 몸은 비영속) · 도적 층 운영 복원 → 부팅 줄
      for (const s of R.before) { DEPS.players.delete(s.pid); DEPS.npcs.delete(s.pid); if (VH.state.bodyExits) VH.state.bodyExits.delete(s.pid); }
      B._t1544Probe.reboot({ data: JSON.stringify(js), day: d });
      R.after = snap(); R.campA = camps();
      const st = B.stats(); R.loads = st.t1544 || null;
      B._t765Probe.save(d); const r2 = JSON.parse(H.db.rows[H.db.rows.length - 1].json); R.row2keys = Object.keys(r2); R.row2n = r2.t1544 ? r2.t1544.bodies.length : null;
    }
    if (d === 406 && R.after) R.later = snap();
    return r;
  };
  const _w = process.stdout.write.bind(process.stdout);
  process.stdout.write = function (s) { if (typeof s === 'string' && s.startsWith('@@{')) _w('@@R' + JSON.stringify(R) + '\n'); return _w(s); };
  process.argv[2] = '--child'; process.argv[3] = '-';
  require(path.join(ROOT, 'scripts', 'test-t1404-bandit-live.js'));
} else {
// ── 부모 판 ─────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const KN = ['T1544_BANDIT_SAVE', 'T1544H_OLD', 'T1544H_NOREBOOT', 'T1404_DEN_ROUTE', 'T1404_GANG_FORAGE', 'T1404_GANG_SIZE', 'T1431_RAID_BATTLE', 'T1459_LOOT_GROUND', 'T1459_LIVE', 'BANDIT_BODIES'];
function child(knobs, bait) {
  const env = Object.assign({}, process.env); for (const k of KN) delete env[k];
  Object.assign(env, { T1404H_SUB: 'lurk', T1404_RAID_LURK: '1' }, knobs || {});
  const r = spawnSync(process.execPath, [__filename, '--child', bait || '-'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 300000 });
  const L = (r.stdout || '').split('\n'), a = L.find((l) => l.startsWith('@@R')), m = L.find((l) => l.startsWith('@@{'));
  try { return Object.assign(JSON.parse(m.slice(2)), { R: a ? JSON.parse(a.slice(3)) : null }); } catch (e) { return { err: `rc ${r.status} · ${(r.stderr || '').slice(-300)}` }; }
}
function staticCheck(bait) {
  const { scanSource } = require('./t1544-tdz-scan');
  let src = fs.readFileSync(ZF, 'utf8');
  if (bait && bait.f === ZF) { const n = src.split(bait.at[0]).length - 1; if (n !== 1) return { err: '미끼 자리 ' + n + '번' }; src = src.replace(bait.at[0], bait.at[1]) + (bait.tail || ''); }
  const rows = scanSource(src);
  const lines = src.split('\n'), init = lines.findIndex((l) => /^Bandits\.init\(\);/.test(l)) + 1, decl = lines.findIndex((l) => /^const T1438_DECAY = Decay\.ON;/.test(l)) + 1;
  const hit = rows.find((r) => r.name === 'T1438_DECAY');
  //   자가 살아 있나 — 종전 꼴(파일 끝 선언)을 주면 후보로 든다
  const old = scanSource(src.replace(/^const T1438_DECAY = Decay\.ON;.*$/m, '') + '\nconst T1438_DECAY = Decay.ON;\n').find((r) => r.name === 'T1438_DECAY');
  return { init, decl, hit: hit || null, old: old || null, n: rows.length };
}
function checks(bait) {
  const L = [];
  const S = staticCheck(bait && bait.f === ZF ? bait : null);
  L.push(['①', !S.err && S.decl > 0 && S.decl < S.init && !S.hit && !!S.old,
    '① 정적 — `T1438_DECAY` 선언이 부팅 `Bandits.init()` 줄보다 앞 · 자 `t1544-tdz-scan` 이 후보로 안 든다(종전 꼴 글자를 주면 든다 — 자가 산다)', short({ decl: S.decl, init: S.init, hit: S.hit, old: S.old && S.old.chain.slice(0, 3), err: S.err })]);
  const bk = bait && bait.f === BF ? Object.keys(BAITS).find((k) => BAITS[k] === bait) : null;
  const on = child({ T1544_BANDIT_SAVE: '1' }, bk), off = child({ T1544_BANDIT_SAVE: '0' }, bk)   // ★[T1552] 켬 기본 — 끔은 `'0'` 을 박아야 한다(env 없음 = 켬), old = child({ T1544_BANDIT_SAVE: '1', T1544H_OLD: '1' }, bk), base = child({ T1544_BANDIT_SAVE: '1', T1544H_NOREBOOT: '1' }, bk);
  const bad = [on, off, old].find((x) => x.err || !x.R || !x.R.before) || (base.err ? base : null);
  if (bad) { L.push(['0', false, '[전제] 아이 판이 돌았다', short(bad.err || bad)]); return L; }
  const R = on.R, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const walking = R.before.filter((s) => s.bx && s.w != null).length;
  L.push(['②a', R.before.length >= 3 && walking >= 1 && same(R.before, R.after) && R.loads && R.loads.bodies === R.before.length,
    '②a 켬 — 길목으로 걷는 중(날 402) 저장 → 다시 뜸: 몸 수 · pid · 자리 · HP · 짐 · 단 결속 · 걷던 길 · 결정 차례가 그대로', short({ n: R.before.length, walking, same: same(R.before, R.after), loads: R.loads, b0: R.before[0], a0: R.after[0] })]);
  L.push(['②b', R.campB > 0 && R.campA === R.campB, '②b 은거지 건물(모닥불 · 짐 더미)은 그대로 — 두 번 서지 않는다', short({ before: R.campB, after: R.campA })]);
  const rs = (x) => (x.raids || []).map((r) => [r.day, r.leg, r.n1, JSON.stringify(r.loss)]);
  L.push(['②c', !!R.later && R.later.length === R.before.length && rs(base).length >= 1 && same(rs(on), rs(base)),
    '②c 다시 뜬 판 = 안 끈 판 — 그 뒤 만남(날 · 구간 · 남은 단원 · 짐)이 같다(끔 판은 갈린다 — 표)', short({ base: rs(base), on: rs(on), off: rs(off) })]);
  L.push(['③', !off.R.keys.includes('t1544') && !off.R.row2keys.includes('t1544') && !same(off.R.before, off.R.after),
    '③ 끔 — 저장 줄에 `t1544` 칸 0(종전 꼴) · 다시 뜨면 종전 길(몸을 새로 세워 자리가 바뀜 — 고친 줄이 무는 자리)', short({ keys: off.R.keys, b0: off.R.before[0] && [off.R.before[0].x, off.R.before[0].y], a0: off.R.after[0] && [off.R.after[0].x, off.R.after[0].y] })]);
  L.push(['④', !old.R.loads && old.R.after.length > 0 && !same(old.R.before, old.R.after) && old.R.row2n === old.R.after.length,
    '④ 옛 저장(켬 · `t1544` 칸 없는 줄) — 종전 길로 서고(몸을 새로) 그 뒤 저장부터 몸 줄을 싣는다', short({ loads: old.R.loads, after: old.R.after.length, row2n: old.R.row2n })]);
  return L;
}
console.log('\n=== T1544 — 껐다 켜도 도적이 그대로(① 복원 TDZ 고침 · ② `T1544_BANDIT_SAVE` 끔 기본) ===');
for (const [, c, m, d] of checks(null)) ok(c, m, d);
console.log('\n  ── 미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언)');
const RED = (L) => L.filter((x) => !x[1]).map((x) => x[0]);
const WANT = { tdzBack: ['①'], rebuild: ['②a', '②c'], doubleCamp: ['②b'], offDiff: ['③'] };
const BR = {}; for (const k of Object.keys(BAITS)) BR[k] = RED(checks(BAITS[k]));
const same = (k) => JSON.stringify(BR[k]) === JSON.stringify(WANT[k]);
ok(same('tdzBack'), `미끼 — 선언보다 먼저 읽는 사본(머리 선언을 종전 자리로) → 빨강 줄이 꼭 {${WANT.tdzBack.join(', ')}}`, `바꾼 자리 1 · 빨강 {${BR.tdzBack.join(', ')}}`);
ok(same('rebuild'), `미끼 — 도적 몸을 다시 세우는 사본(저장된 몸을 안 씀) → 빨강 줄이 꼭 {${WANT.rebuild.join(', ')}}`, `바꾼 자리 1 · 빨강 {${BR.rebuild.join(', ')}}`);
ok(same('doubleCamp'), `미끼 — 은거지 건물이 두 번 서는 사본(더미 행을 못 찾은 척) → 빨강 줄이 꼭 {${WANT.doubleCamp.join(', ')}}`, `바꾼 자리 1 · 빨강 {${BR.doubleCamp.join(', ')}}`);
ok(same('offDiff'), `미끼 — 끔에서 칸이 다른 사본(끔에도 \`t1544\` 칸) → 빨강 줄이 꼭 {${WANT.offDiff.join(', ')}}`, `바꾼 자리 1 · 빨강 {${BR.offDiff.join(', ')}}`);
console.log(`\n=== ${pass}/${pass + fail} 통과 ===`);
process.exit(fail ? 1 : 0);
}
