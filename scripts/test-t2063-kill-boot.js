#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t2063-kill-boot.js — 강제로 죽은(SIGKILL) 존이 다시 뜬다: 앞 종료 저장의 첫 거름 표가 하루 중 쓴 마을 행의 몸에 안 걸림(T2063 · 2026-12-12) =========
//
// ★왜: 첫 거름 표(T1322 · T1348)는 종료 저장(SIGTERM)에서만 T742 메타 줄 `zone.t1372SS` 에 실리고(T1372 ⓑ), 몸 칸 전부(`$all` · T1340 ②)도 종료 · 원자 저장에서만 마을 행에 실린다.
//   종료 저장 뒤 다시 뜬 판이 하루 중 마을 행을 다시 쓰고(곳간 문 T983 · 순간 저장 T1005 · 마감) SIGKILL 로 죽으면, 메타에는 앞 종료의 표가 남고 마을 행 몸은 `$all` 없이 선다
//   (`_stuckPos` 없음) — 다음 부팅이 그 몸 칸에 표를 걸고 깨울 때(`_t1322Wake` · `S.x = …`) uncaughtException 으로 존이 죽었다(T2050 회부 1 · 재민 로컬은 창 닫기 = SIGKILL).
// 지키는 것(존 하나 · 마을 6 · 몸 1 · 하루 6시간 · 짐승 끔):
//   ① 글자 — 표 되살림(`_t1372SSApply`)이 마을 몸에 걸기 전에 그 몸이 저장 순간 몸 칸 전부로 되살았는지(`t2063Exact`) 본다 · villages 가 `$all` 되살림에서 몸을 적는다
//   ② 판 — a 부팅 90초 → SIGTERM(종료 저장 · 표 행 있음) / b 다시 부팅 → 마을 행 여섯을 하루 중 길(`t983Save`)로 다시 씀 → SIGKILL /
//      c 다시 부팅 150초(표가 걸린 몸은 첫 틱에 깨움 — T2294) → uncaughtException 0 · "앞 종료 표(T2063)" 1 줄 이상 · 몸 수(T747 줄) b 와 같음
//   ③ 미끼(훅이 글자 한 자리만 바꿔 싣는다): 고친 줄을 빼면 ② c 가 uncaughtException 으로 죽음 ⇒ 빨강(바꾼 자리 zone.js `_t1372SSApply` 한 곳)
// 실행: node scripts/test-t2063-kill-boot.js   (존 여섯 판 · 둘 나란히 · 약 6 ~ 8분)
'use strict';
if (process.env.T2094_MASON_REAL_OUT == null) process.env.T2094_MASON_REAL_OUT = '0'; if (process.env.T2114_DOOR_CAN_MAKE == null) process.env.T2114_DOOR_CAN_MAKE = '0'; if (process.env.T2093_SUBSIST_NO_FOOD == null) process.env.T2093_SUBSIST_NO_FOOD = '0'; if (process.env.T2112_SUBSIST_NO_DUP == null) process.env.T2112_SUBSIST_NO_DUP = '0';   // ★[T2151] 넷 켬 기본 — 미끼(고친 줄을 뺀 zone 사본 ⇒ c 가 uncaught 로 죽음)가 기대는 하루 중 마을 행 사건은 종전 세계에서 선다(켬 세계는 c 가 안 죽어 미끼 빨강 · 넷 '0' 8/0) · 판 세계를 넷 '0' 으로 묶음(제품 무관)
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const FIX = "    if (r.w && SimVillages.t2063Exact && !SimVillages.t2063Exact(p)) { _t1372SSStat.stale++; continue; }";

console.log('\n=== T2063 강제 종료 뒤 다시 부팅(첫 거름 표 · 하루 중 마을 행) ===');
console.log('\n① 글자');
const Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8'), V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
{
  const a = Z.indexOf('function _t1372SSApply('), b = Z.indexOf('\nfunction ', a + 10), seg = Z.slice(a, b);
  ok(a > 0 && seg.includes(FIX) && seg.indexOf(FIX) < seg.indexOf('for (const k of Object.keys(r))'), '표 되살림이 칸에 걸기 앞에서 마을 몸의 `t2063Exact` 를 본다');
  ok(Z.split(FIX).length === 2, '미끼 자리 한 곳');
  ok(/_t1340UnpackObj\(b, S0\.\$all, C\); _t1340Stat\.bodies\+\+; _t2063Ex\.add\(b\);/.test(V) && /t2063Exact: \(p\) => _t2063Ex\.has\(p\)/.test(V), 'villages 가 `$all` 로 되살린 몸을 적고 내보낸다');
}

const TMP = require('./lib-tmp').dir('t2063');
const PB = require('./lib-port').ports(2, 40940);   // 존 둘(고침 · 미끼) 나란히
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const M = require('module'), oc = M.prototype._compile, ZF = ${JSON.stringify(path.join(ROOT, 'server', 'zone.js'))};
if (process.env.T2063_BAIT === '1') M.prototype._compile = function (s, f) { if (f === ZF) { const n = s.split(${JSON.stringify(FIX)}).length - 1; if (n !== 1) { console.log('T2063H bait n=' + n); process.exit(3); } s = s.replace(${JSON.stringify(FIX)}, ''); console.log('T2063H bait on'); } return oc.call(this, s, f); };
//   ★[T2294] c 판 — 표를 되살린 바로 그 순간(되살림 줄을 찍을 때) 표가 걸린 몸 칸마다 틱 번호(VT)를 비워 다음 틱에 깨움(\`gap\` → \`_t1322Wake\`)이 반드시 오게 한다.
//     종전엔 깨움이 저장 틱의 틱 차(VTd)에 기댔다 — 차 0 인 몸만 걸리면 표가 다 걸리고도(6/6) 150초 안에 깨울 까닭(결정 시각 · 해 질 녘)이 안 와 미끼가 안 물었다(CI 13판에 1 · 런 50251843290).
//     깨움은 제품 길 그대로(그 몸이 언젠가 겪는 일을 앞당김) · 고친 판은 앞 종료 표가 안 걸려(TK 0) 비울 칸이 없다.
if (process.env.T2063_MODE === 'cboot') {
  const SSF = ${JSON.stringify(path.join(ROOT, 'server', 'stand-skip.js'))}, cl = console.log;
  let hit = false;
  console.log = function (...a) {
    const r = cl.apply(this, a);
    if (!hit && typeof a[0] === 'string' && a[0].includes('[T1372] 첫 거름 표 되살림')) { hit = true; let n = 0;
      try { const A = require(SSF).A; for (let s = 0; s < A.TK.length; s++) if (A.TK[s]) { A.VT[s] = -7; n++; } } catch (e) { cl('T2063H gap err ' + e.message); }
      cl('T2063H gap ' + n); }
    return r;
  };
}
if (process.env.T2063_MODE === 'rowkill') {
  const t0 = Date.now(); let done = 0;
  const iv = setInterval(() => {
    let V = null; try { V = require(${JSON.stringify(path.join(ROOT, 'server', 'villages.js'))}); } catch (e) {}
    if (!V || Date.now() - t0 < 30000) return;
    done = 0; for (let id = 1; id <= 6; id++) { try { if (V.t983Save(id)) done++; } catch (e) {} }
    if (done < 6 && Date.now() - t0 < 150000) return;   // 부팅이 덜 섰으면(state.ready) 2초 뒤 다시
    console.log('T2063H rows ' + done); clearInterval(iv); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 500);
  }, 2000);
}
`);
//   ★[T2291] 하루 6시간 + `worldEpoch` 0 ⇒ 현지 자정 창이 벽시계 고정 띠(UTC 04:20 · 10:30 · 16:48 · 22:30 께)에 열려 그 띠에 뜬 판은 훅의 `_t731` 빔을 상한까지 기다렸다(T2286 과 같은 뿌리).
//     ⇒ `lib-day-phase` — 지금이 세계 하루의 0.35 자리에 오는 6시간 곁 하루(env `T2063_PHASE` 로 창 안 재현 · 0.8 꼴).
const DAY = require('./lib-day-phase').dayAt('T2063', 0.35);
const env = (DB, port, extra) => { const e = Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: DB, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://127.0.0.1:1', CENTRAL_SECRET: 't2063',
  T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim() }, extra || {}); return e; };
const zone = (DB, port, tag, extra, ms) => new Promise((res) => {
  const LOG = path.join(TMP, tag + '.log'), lf = fs.openSync(LOG, 'w');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env: env(DB, port, extra), stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  const k = ms ? setTimeout(() => c.kill('SIGTERM'), ms) : null, hard = setTimeout(() => c.kill('SIGKILL'), (ms || 240000) + 60000);
  c.on('exit', (code, sig) => { clearTimeout(k); clearTimeout(hard); res({ rc: code == null ? sig : code, log: fs.readFileSync(LOG, 'utf8') }); });
});
const bodies = (log) => { const m = /\[T747\] 몸 칸 되돌림 — 마을 (\d+) · 몸 (\d+)/.exec(log); return m ? +m[2] : null; };
const arm = async (name, port, bait) => {
  const DB = path.join(TMP, name + '.db');
  const a = await zone(DB, port, name + '-a', {}, 90000);
  const b = await zone(DB, port, name + '-b', { T2063_MODE: 'rowkill' });
  const c = await zone(DB, port, name + '-c', Object.assign({ T2063_MODE: 'cboot' }, bait ? { T2063_BAIT: '1' } : {}), 150000);
  const st = /첫 거름 표 되살림 — (\d+)\/(\d+)[^\n]*?(?:앞 종료 표\(T2063\) (\d+))?\n/.exec(c.log);
  return { a, b, c, unc: (c.log.match(/uncaughtException/g) || []).length, rows: (/T2063H rows (\d+)/.exec(b.log) || [])[1], applied: st ? +st[1] : null, of: st ? +st[2] : null, stale: st && st[3] ? +st[3] : 0, bodA: bodies(b.log), bodC: bodies(c.log), bait: /T2063H bait on/.test(c.log), gap: +((/T2063H gap (\d+)/.exec(c.log) || [])[1] ?? NaN) };
};
(async () => {
  console.log('\n② 판(a SIGTERM → b 마을 행 다시 씀 · SIGKILL → c 다시 부팅 150초) · ③ 미끼 나란히');
  const [F, B] = await Promise.all([arm('fix', PB, false), arm('bait', PB + 1, true)]);
  const brief = (X) => `(a rc ${X.a.rc} · b 행 ${X.rows} rc ${X.b.rc} · c rc ${X.c.rc} · uncaught ${X.unc} · 표 ${X.applied}/${X.of} · 앞 종료 표 ${X.stale} · 깨울 칸 ${X.gap} · 몸 b ${X.bodA} → c ${X.bodC})`;
  ok(F.a.rc === 0 && /첫 거름 표|T1372/.test(F.a.log + F.b.log) && +F.rows === 6 && F.b.rc === 'SIGKILL', 'a 종료 저장 · b 마을 행 여섯을 하루 중 길로 쓰고 SIGKILL', brief(F));
  ok(F.unc === 0 && F.c.rc === 0, 'c 다시 부팅 150초 — uncaughtException 0 · 깨끗이 끝남', brief(F));
  ok(F.stale >= 1 && F.of >= 1, 'c 앞 종료 표 행이 하루 중 마을 행 몸에 안 걸림(1 줄 이상)', brief(F));
  ok(F.bodA != null && F.bodA === F.bodC, 'c 몸 수 = b 몸 수(a 종료 저장에서 선 몸)', brief(F));
  console.log('\n③ 미끼');
  ok(B.bait && +B.rows === 6 && B.gap >= 1 && B.unc >= 1, '미끼 고친 줄을 뺌 ⇒ ② c 가 uncaughtException 으로 죽음(바꾼 자리 zone.js _t1372SSApply 한 곳)', brief(B));
  console.log(`\n=== T2063: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
