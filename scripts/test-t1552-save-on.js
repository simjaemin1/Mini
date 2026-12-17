#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1552-save-on.js — 저장 손잡이 둘 켬 기본(T1552 · `T1544_BANDIT_SAVE` · `T1517_WAR_SNAP` · `'0'` 만 끔) ==========================
//
// ★왜 [지시 T1552 · T1544 회부 1 · 2 · 4 · T1548 회부 1 · ★재민 10-14 "서버는 멈춰도 지난 채로 이어 간다"]
//   서버를 껐다 켜면 싸우던 도적 · 교전하던 군대가 새 자리 · 새 번호로 다시 섰다(손잡이가 끔 기본). 이제 손잡이 없음 = 켬 — 껐다 켜도 그 자리에서 계속 싸운다.
//   `'0'` 만 종전(끔 = 종전 바이트). 여섯 술어가 한 답을 내야 한다: `server/bandits.js` · `server/villages.js`(둘) · `server/war-live.js` · `sim/path-core.js`.
// 지키는 것:
//   ① 여섯 술어 — 손잡이 없음 = 켬 · `''` = 켬 · `'0'` = 끔(정적: 술어가 `!== '0'` 꼴 · `=== '1'` 꼴 0 · 실제 require: 네 env 갈래 각각 아이 프로세스로 여섯을 읽는다)
//   ② `'0'` = 옛 코드 — 저장 줄 바이트가 같다(옛 코드 = 이 파일 안에서 여섯 술어만 종전 꼴 `=== '1'` 로 되돌려 env 없이 돌린 사본 · 날짜 · ref 에 안 기댄다):
//        전쟁 저장(교전 한가운데 저장 줄 meta) · 도적 층 저장(T1404 꾸민 세계 날마다 저장 줄 전부) · 켬은 그 바이트와 다르다(자가 산다)
//   ③ 기본(켬)에서 껐다 켠 도적 몸이 같은 pid · 같은 칸(자리 · HP · 짐 · 단 결속 · 걷던 길 · 결정 차례) — T1544 하네스 ②a 꼴 · `_t1544Probe` 운영 복원 그대로
//   미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언): 켬인데 도적 몸을 다시 세우는 사본 → ③ · `'0'` 에서 전쟁 저장을 싣는(옛 바이트와 다른) 사본 → ②
// 실행: node scripts/test-t1552-save-on.js
'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const BF = path.join(ROOT, 'server', 'bandits.js'), VF = path.join(ROOT, 'server', 'villages.js'), WF = path.join(ROOT, 'server', 'war-live.js'), PF = path.join(ROOT, 'sim', 'path-core.js');
const short = (x) => JSON.stringify(x).slice(0, 420);
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
// 옛 코드 = 여섯 술어만 종전 꼴(`=== '1'`)로 되돌린 사본(자리 꼭 한 번씩)
const OLD = [
  { f: BF, at: ["process.env.T1517_WAR_SNAP !== '0' && S.ready", "process.env.T1517_WAR_SNAP === '1' && S.ready"] },
  { f: BF, at: ["process.env.T1544_BANDIT_SAVE !== '0';", "process.env.T1544_BANDIT_SAVE === '1';"] },
  { f: VF, at: ["const T1544_BANDIT_SAVE = process.env.T1544_BANDIT_SAVE !== '0';", "const T1544_BANDIT_SAVE = process.env.T1544_BANDIT_SAVE === '1';"] },
  { f: VF, at: ["const T1517_WAR_SNAP = process.env.T1517_WAR_SNAP !== '0';", "const T1517_WAR_SNAP = process.env.T1517_WAR_SNAP === '1';"] },
  { f: WF, at: ["process.env.T1517_WAR_SNAP !== '0';", "process.env.T1517_WAR_SNAP === '1';"] },
  { f: PF, at: ["process.env.T1517_WAR_SNAP !== '0';", "process.env.T1517_WAR_SNAP === '1';"] },
];
const BAITS = {
  rebuild: [{ f: BF, at: ['  if (T1544_BANDIT_SAVE && d.t1544) _t1544Load(d.t1544);', '  /* 미끼 — 저장된 몸을 안 쓰고 다시 세운다 */'] }],
  warOn: [{ f: VF, at: ["const T1517_WAR_SNAP = process.env.T1517_WAR_SNAP !== '0';", "const T1517_WAR_SNAP = true;   /* 미끼 — '0' 에서도 전쟁 저장을 켬 */"] }],
};

if (process.argv[2] === '--child') {   // ── 아이 판 — 사본(미끼 · 옛 코드)을 깔고 한 가지를 돈다 ────────────────────────────────
  require('./lib-port').noCentral();
  const kind = process.argv[3], out = process.argv[4];
  const patches = (process.env.T1552H_PATCH || '').split(',').filter(Boolean).flatMap((k) => (k === 'old' ? OLD : BAITS[k]));
  const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    for (const p of patches) if (p.f === filename) {
      const n = content.split(p.at[0]).length - 1;
      if (n !== 1) { process.stdout.write('@@{"baitErr":"자리 ' + n + '번 ' + path.basename(filename) + '"}\n'); process.exit(3); }
      content = content.replace(p.at[0], p.at[1]);
    }
    return _c.call(this, content, filename);
  };
  if (kind === 'probe') {
    const V = require(VF), B = require(BF);
    const WL = require(WF).createWarLive({ cellPx: 32, pxPerM: 32, tickHz: 30 }), PC = require(PF);
    const F = require('./lib-war-snap-fixture'), f = F.create(42);
    f.mobilize(); f.tick();
    const warPack = f.at(() => f.H._warSnapPack());
    let hostPack = null; try { const h = f.H.banditHost(); hostPack = h ? typeof h.t1544Pack : 'nohost'; } catch (e) { hostPack = 'ERR'; }
    let pcOn; { const S = PC.localPathBegin(0, 0, 5, 5, { blocked: () => false }); try { PC.snapshotState(S); pcOn = true; } catch (e) { pcOn = false; } }
    process.stdout.write('@@' + JSON.stringify({ bandits: B.T1544_BANDIT_SAVE === true, villagesBandit: hostPack === 'function', villagesWar: warPack !== null, warLive: WL.stepFight.name === 'snapshotStep', pathCore: pcOn, V: !!V }) + '\n');
  } else if (kind === 'war') {   // 교전 한가운데 저장 줄(meta · econs) — 전쟁 저장 칸 실린 바이트
    process.argv[2] = out; require('./war-snapshot-off-child.js');
    process.stdout.write('@@' + JSON.stringify({ sha: sha(fs.readFileSync(out)), n: fs.statSync(out).size, war: /t1517WarSnap/.test(fs.readFileSync(out, 'utf8')) }) + '\n');
  } else if (kind === 'bandit') {   // T1404 꾸민 세계 · 날 402 저장 → 다시 뜸(T1544 하네스 아이 판 그대로) · 도적 층 저장 줄 전부의 바이트
    process.on('exit', () => {
      try {
        const H = require(BF)._t765Probe.setHost(undefined), rows = (H.db && H.db.rows) || [];
        const all = rows.map((r) => r.json).join('\n');
        process.stdout.write('@@ROWS' + JSON.stringify({ n: rows.length, sha: sha(all), t1544: rows.filter((r) => /"t1544"/.test(r.json)).length }) + '\n');
      } catch (e) { process.stdout.write('@@ROWS' + JSON.stringify({ err: String(e.message || e) }) + '\n'); }
    });
    process.argv[2] = '--child'; process.argv[3] = '-';
    require('./test-t1544-bandit-restore.js');
  }
} else {
// ── 부모 판 ─────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const KN = ['T1544_BANDIT_SAVE', 'T1517_WAR_SNAP', 'T1552H_PATCH', 'T1544H_OLD', 'T1544H_NOREBOOT', 'T1404_DEN_ROUTE', 'T1404_GANG_FORAGE', 'T1404_GANG_SIZE', 'T1431_RAID_BATTLE', 'T1459_LOOT_GROUND', 'T1459_LIVE', 'BANDIT_BODIES', 'WAR_SNAP_NO_WAR'];
function child(kind, knobs, patch, out) {   // knobs: 손잡이 env(없으면 안 준다) · patch: 'old' | 미끼 이름
  const env = Object.assign({}, process.env); for (const k of KN) delete env[k];
  for (const k of ['T1404_DEN_ROUTE', 'T1404_GANG_FORAGE', 'T1404_GANG_SIZE', 'T1404_RAID_LURK', 'T1460_DEN_LAND', 'T1469_DEN_MOVE', 'T1431_RAID_BATTLE', 'T1462_MORALE', 'T1549_FIGHT_LEN', 'T1978_PAIR_RISK']) env[k] = '0';   // [T2027] 도적 묶음 켬 기본 — 이 하네스는 묶음 앞(끈) 세계를 잰다 · 아래 knobs 가 먼저
  Object.assign(env, kind === 'bandit' ? { T1404H_SUB: 'lurk', T1404_RAID_LURK: '1' } : {}, knobs || {}, patch ? { T1552H_PATCH: patch } : {});
  const r = spawnSync(process.execPath, [__filename, '--child', kind, out || '-'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 300000 });
  const L = (r.stdout || '').split('\n'), pick = (p) => { const l = L.find((x) => x.startsWith(p)); return l ? JSON.parse(l.slice(p.length)) : null; };
  const be = L.find((l) => l.startsWith('@@{"baitErr"'));
  if (be) return { err: be.slice(2) };
  try {
    if (kind === 'bandit') { const R = pick('@@R'), rows = pick('@@ROWS'); if (!R || !rows || rows.err) throw new Error('no R'); return { R, rows }; }
    const o = pick('@@'); if (!o) throw new Error('no out'); return o;
  } catch (e) { return { err: `rc ${r.status} · ${(r.stderr || '').slice(-300)}` }; }
}
const tmp = require('./lib-tmp').dir('t1552');
process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* 임시 폴더 */ } });
function staticCheck() {
  const rows = [[BF, 'T1517_WAR_SNAP'], [BF, 'T1544_BANDIT_SAVE'], [VF, 'T1544_BANDIT_SAVE'], [VF, 'T1517_WAR_SNAP'], [WF, 'T1517_WAR_SNAP'], [PF, 'T1517_WAR_SNAP']];
  return rows.map(([f, name]) => {
    const src = fs.readFileSync(f, 'utf8').split('\n').map((l) => l.replace(/\s\/\/.*$/, '')).join('\n');   // 주석 뺀 글자
    const off = new RegExp(`process\\.env\\.${name} !== '0'`).test(src), old = new RegExp(`process\\.env\\.${name} === '1'`).test(src);
    return { f: path.basename(f), name, off, old };
  });
}
let wOld = null;
function checks(bait) {
  const L = [];
  if (!bait) {
    const S = staticCheck();
    L.push(['①a', S.length === 6 && S.every((s) => s.off && !s.old), '① 정적 — 여섯 술어가 `process.env.X !== \'0\'`(켬 기본) 꼴이고 종전 `=== \'1\'` 꼴이 0', short(S.map((s) => [s.f, s.name, s.off, s.old]))]);
    const P = { unset: child('probe', {}), empty: child('probe', { T1544_BANDIT_SAVE: '', T1517_WAR_SNAP: '' }), zero: child('probe', { T1544_BANDIT_SAVE: '0', T1517_WAR_SNAP: '0' }), one: child('probe', { T1544_BANDIT_SAVE: '1', T1517_WAR_SNAP: '1' }) };
    const bad = Object.entries(P).find(([, v]) => v.err);
    if (bad) { L.push(['0', false, '[전제] 읽기 아이 판이 돌았다', short(bad)]); return L; }
    const all = (o, v) => ['bandits', 'villagesBandit', 'villagesWar', 'warLive', 'pathCore'].every((k) => o[k] === v);
    L.push(['①b', all(P.unset, true) && all(P.empty, true) && all(P.one, true) && all(P.zero, false),
      '① 실제 require — 손잡이 없음 · `\'\'` · `\'1\'` = 여섯 술어 다 켬 · `\'0\'` = 여섯 술어 다 끔(도적 층 · 마을 도적 문 · 마을 전쟁 저장 · 전쟁 판 걸음 · 길 찾기 저장 자리)', short(P)]);
  }
  // ② `'0'` = 옛 코드 바이트
  if (!bait) {
    wOld = child('war', {}, 'old', path.join(tmp, 'war-old.json'));
    const wZero = child('war', { T1517_WAR_SNAP: '0', T1544_BANDIT_SAVE: '0' }, null, path.join(tmp, 'war-zero.json'));
    const wOn = child('war', {}, null, path.join(tmp, 'war-on.json'));
    const bOld = child('bandit', {}, 'old'), bZero = child('bandit', { T1517_WAR_SNAP: '0', T1544_BANDIT_SAVE: '0' });
    const bad = [wOld, wZero, wOn, bOld, bZero].find((x) => x.err);
    if (bad) { L.push(['0', false, '[전제] 바이트 아이 판이 돌았다', short(bad)]); return L; }
    L.push(['②a', wOld.sha === wZero.sha && wOld.n === wZero.n && wOld.war === false, '② `\'0\'` 이면 교전 한가운데 저장 줄이 옛 코드와 바이트 같다(전쟁 저장 칸 0)', short({ old: wOld, zero: wZero })]);
    L.push(['②b', bOld.rows.sha === bZero.rows.sha && bOld.rows.n === bZero.rows.n && bOld.rows.n >= 3 && bZero.rows.t1544 === 0 && JSON.stringify(bOld.R) === JSON.stringify(bZero.R),
      '② `\'0\'` 이면 도적 층 저장 줄(날마다 전부)이 옛 코드와 바이트 같다 · 되살림 결과도 같다(도적 몸 칸 0)', short({ old: bOld.rows, zero: bZero.rows })]);
    L.push(['②c', wOn.sha !== wZero.sha && wOn.war === true, '② 자가 산다 — 켬(손잡이 없음)은 같은 교전에서 `\'0\'` 과 바이트가 다르다(전쟁 저장 칸이 실린다)', short({ on: wOn, zero: wZero })]);
  } else if (bait === 'warOn') {   // 미끼 — `'0'` 인데 마을 전쟁 저장이 켜진 사본: 옛 바이트와 다르다
    const w = child('war', { T1517_WAR_SNAP: '0', T1544_BANDIT_SAVE: '0' }, 'warOn', path.join(tmp, 'war-bait.json'));
    if (w.err) { L.push(['0', false, '[전제] 미끼 아이 판이 돌았다', short(w)]); return L; }
    L.push(['②a', wOld && wOld.sha === w.sha && w.war === false, '② `\'0\'` 이면 교전 한가운데 저장 줄이 옛 코드와 바이트 같다(전쟁 저장 칸 0)', short({ old: wOld, zero: w })]);
  }
  // ③ 기본(켬) — 껐다 켠 도적 몸이 같은 pid · 같은 칸
  if (!bait || bait === 'rebuild') {
    const on = bait ? child('bandit', {}, bait) : child('bandit', {});
    if (on.err || !on.R || !on.R.before) { L.push(['0', false, '[전제] 도적 아이 판이 돌았다', short(on.err || on)]); return L; }
    const R = on.R, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const walking = R.before.filter((s) => s.bx && s.w != null).length;
    const pids = (x) => x.map((s) => s.pid).join(',');
    L.push(['③', R.before.length >= 3 && walking >= 1 && pids(R.before) === pids(R.after) && same(R.before, R.after) && R.loads && R.loads.bodies === R.before.length,
      '③ 기본(손잡이 없음) — 걸어가는 도적이 서버를 껐다 켜도 같은 사람 · 같은 자리: pid · 자리 · HP · 짐 · 단 결속 · 걷던 길 · 결정 차례가 그대로', short({ n: R.before.length, walking, pidsSame: pids(R.before) === pids(R.after), same: same(R.before, R.after), loads: R.loads, b0: R.before[0], a0: R.after[0] })]);
  }
  return L;
}
console.log('\n=== T1552 — 저장 손잡이 둘 켬 기본(`T1544_BANDIT_SAVE` · `T1517_WAR_SNAP` · `\'0\'` 만 끔) ===');
for (const [, c, m, d] of checks(null)) ok(c, m, d);
console.log('\n  ── 미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언)');
const RED = (L) => L.filter((x) => !x[1]).map((x) => x[0]);
const WANT = { rebuild: ['③'], warOn: ['②a'] };
const BR = {}; for (const k of Object.keys(BAITS)) BR[k] = RED(checks(k));
const same = (k) => JSON.stringify(BR[k]) === JSON.stringify(WANT[k]);
ok(same('rebuild'), `미끼 — 켬인데 도적 몸을 다시 세우는 사본(저장된 몸을 안 씀) → 빨강 줄이 꼭 {${WANT.rebuild.join(', ')}}`, `바꾼 자리 1 · 빨강 {${BR.rebuild.join(', ')}}`);
ok(same('warOn'), `미끼 — \`'0'\` 인데 전쟁 저장 칸이 실려 옛 바이트와 다른 사본 → 빨강 줄이 꼭 {${WANT.warOn.join(', ')}}`, `바꾼 자리 1 · 빨강 {${BR.warOn.join(', ')}}`);
console.log(`\n=== ${pass}/${pass + fail} 통과 ===`);
process.exit(fail ? 1 : 0);
}
