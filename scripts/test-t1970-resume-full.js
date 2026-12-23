#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t1970-resume-full.js — 로컬 꼴 세계를 날 72 한가운데 SIGKILL → 원자 저장에서 다시 떠도 날 73 머리가 안 끊은 판과 같다(T1970 덧 · T1962 회부 4 · 2026-12-09) ===
//
// ★왜: T1962 — 끊고 뜬 판의 곳간 원석 종류 나눔이 갈렸다(원석 다시 차는 시계 · 광맥 장부가 원자 저장 밖). 글자 하네스(`test-t1962-resume-vein.js`)는 묶음 글자만 본다 —
//   이 하네스는 세계를 실제로 띄워 끊고 다시 띄운다(가상 시계 · `scripts/t1308-long-run.js --resume`).
// 하는 것: 세계 tgz(기본 `/mnt/project-files/worlds/T1879/live-d70b.tgz` · 손잡이 `T1970_WORLD`)의 ck 71 에서
//   U = 날 73 까지 안 끊은 판 · K = 같은 판을 날 72 의 21,600 번째 틱 끝에 SIGKILL(T1951 관찰기 `T1951_KILL`) ·
//   R = K 의 일터 DB 를 마지막으로 돌던 원자 저장 순간(V · 간격 위상)에서 다시 띄워 날 73 까지 · B(미끼) = R 과 같되 `zone.t1962Vein` 묶음을 안 건 판.
// 지키는 것: ① 세 판 다 날 73 머리 줄이 있다 ② R ↔ U — 마을 51 곳간 칸(원석 종류 칸 포함) 차 최대 < 1e-4 · 사람 수 · 사람 지문 · 캐러밴 지문 같음
//   ③ 미끼 B ↔ U — 곳간 원석 칸이 1e-3 넘게 갈린다(장부 묶음이 없으면 T1962 의 갈림이 돌아온다)
// ⚠곳간 차 문턱 1e-4: 다시 뜬 뒤 걸음 시각(광산7 한 몸 0.37초 일찍 · 손 kg 3e-6 · T1962 회부 1)은 알려진 것으로 둔다.
// ⚠세계 tgz 가 없는 상자(CI · 다른 계정 야간 상자)에서는 판을 안 돌리고 "건너뜀"을 적고 RC 0 — 표지(✓)가 없어 ci-class 는 초록으로 안 센다.
// ★[T2352 2026-12-23] 짧은 꼴 `T2352_SHORT=1` — 판 넷은 그대로 두고 서로 안 기대는 둘씩 나란히(U ‖ K → R ‖ 미끼 B). 재는 것 · 날 수 같음(기본 = 종전 차례로).
// 실행: node scripts/test-t1970-resume-full.js   (이 상자 약 25분 — 판 넷을 차례로 · 야간 러너 줄)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const WORLD = process.env.T1970_WORLD || '/mnt/project-files/worlds/T1879/live-d70b.tgz';
if (!fs.existsSync(WORLD)) { console.log(`  — 건너뜀: 세계 tgz 없음(${WORLD} · 손잡이 T1970_WORLD)`); process.exit(0); }
require('./lib-port').noCentral();   // central 없는 판(T1288) — 존이 남의 central 에 안 붙게
const LT = require('./lib-tmp');
const T = LT.dir('t1970');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
const t0 = Date.now(), el = () => ((Date.now() - t0) / 60000).toFixed(1) + '분';

// 본 틱 setInterval 줄(T1951 관찰기가 감싸는 줄) — 글자로 찾는다(줄 번호를 박지 않는다)
const ZL = fs.readFileSync(path.join(ROOT, 'server/zone.js'), 'utf8').split('\n');
let LINE = 0; for (let i = 0; i < ZL.length - 2; i++) if (ZL[i] === 'setInterval(() => {' && ZL[i + 1].trim() === 'const now = Date.now();' && ZL[i + 2].includes('_tickHr0')) { LINE = i + 1; break; }
ok(LINE > 0, `본 틱 줄 찾음(${LINE})`);
const OBS51 = path.join(ROOT, '계측/T1951_2026-12-09/t1951-obs.cjs'), OBSD = path.join(__dirname, 't1970-day-obs.cjs');
ok(fs.existsSync(OBS51), 'T1951 관찰기 있음');
// 미끼 훅 — `zone.t1962Vein` 을 거는 부름 하나를 아무것도 안 하는 부름으로 바꾼 글자(바꾼 자리 하나 · 맞은 수를 적는다)
const BAIT = path.join(T, 'bait-hook.cjs');
fs.writeFileSync(BAIT, `'use strict';
const fs = require('fs'), Module = require('module'); const o = Module.prototype._compile;
Module.prototype._compile = function (src, fn) { if (/server[\\\\/]zone\\.js$/.test(fn)) { const a = "SimVillages.t742Bind('zone.t1962Vein',"; const n = src.split(a).length - 1; src = src.replace(a, "(() => false)('zone.t1962Vein',"); try { fs.appendFileSync(process.env.T1970_BAIT_OUT, String(n) + '\\n'); } catch (e) {} } return o.call(this, src, fn); };
`);

const SRC = path.join(T, 'src');
fs.mkdirSync(SRC, { recursive: true });
cp.execFileSync('tar', ['xzf', WORLD, '-C', SRC]);
const P0 = JSON.parse(fs.readFileSync(path.join(SRC, 'progress.json'), 'utf8'));
const CK = P0.ck;
function envOf(name, extra) {
  const e = { T577_BODY: (P0.env && P0.env.T577_BODY) || '1', T1951_OUT: path.join(T, name + '.obs.jsonl'), T1951_LINE: String(LINE), T1970_DAY_OUT: path.join(T, name + '.day.jsonl'),
    NODE_OPTIONS: ['--require', OBS51, '--require', OBSD].concat(extra.pre || []).join(' ') };
  return Object.assign(e, extra.env || {});
}
function run(dir) {   // ★[T2352] 기다림을 약속으로(나란히 꼴이 둘을 함께 띄운다) — 부름 · 시한 · 로그 자리는 종전 그대로
  return new Promise((res) => {
    const fd = fs.openSync(dir + '.runner.log', 'w');
    const c = cp.spawn(process.execPath, [path.join(__dirname, 't1308-long-run.js'), '--resume', dir], { cwd: ROOT, stdio: ['ignore', fd, fd], timeout: 40 * 60000 });
    fs.closeSync(fd); c.on('error', () => res(null)); c.on('exit', (code) => res(code));
  });
}
function arm(name, extra) {
  const D = path.join(T, name); fs.mkdirSync(D, { recursive: true });
  fs.cpSync(path.join(SRC, 'ck'), path.join(D, 'ck'), { recursive: true });
  const p = Object.assign({}, P0, { dir: D, days: CK + 2, every: 10, done: false, tries: 0, segs: [], cuts: [], env: envOf(name, extra) });
  fs.writeFileSync(path.join(D, 'progress.json'), JSON.stringify(p));
  return run(D);
}
function restart(kname, name, extra) {
  const S = path.join(T, kname), D = path.join(T, name), C = path.join(D, 'ck'); fs.mkdirSync(C, { recursive: true });
  for (const f of ['w.db', 'w.db-wal', 'w.db-shm', 'state.json']) if (fs.existsSync(path.join(S, f))) fs.copyFileSync(path.join(S, f), path.join(C, f));
  const L = JSON.parse(fs.readFileSync(path.join(T, kname + '.obs.jsonl.last.json'), 'utf8')), day = CK + 1;
  fs.writeFileSync(path.join(C, `stop-${day}.json`), JSON.stringify({ tag: 'stop', at: L.V, day: L.day, t1951: 'last running atomic save' }));
  fs.writeFileSync(path.join(C, `phase-${day}.json`), JSON.stringify({ why: 't1951-save', V: L.V, phase: L.phase }));
  fs.writeFileSync(path.join(C, 'day'), String(day));
  const p = Object.assign({}, P0, { dir: D, days: CK + 2, ck: day, every: 10, done: false, tries: 0, segs: [], cuts: [], env: envOf(name, extra) });
  fs.writeFileSync(path.join(D, 'progress.json'), JSON.stringify(p));
  return run(D);
}
const lastDay = (name) => { let o = null; try { for (const l of fs.readFileSync(path.join(T, name + '.day.jsonl'), 'utf8').split('\n')) { if (!l) continue; const x = JSON.parse(l); if (x.d === CK + 2) o = x; } } catch (e) {} return o; };
function diff(a, b, re) {
  let mx = 0, at = null;
  for (const v of Object.keys(a.vil)) { const A = a.vil[v].st, B = (b.vil[v] || {}).st || {};
    for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { if (re && !re.test(k)) continue; const d = Math.abs((A[k] || 0) - (B[k] || 0)); if (d > mx) { mx = d; at = v + '.' + k; } } }
  return { mx, at };
}

const SHORT = process.env.T2352_SHORT === '1', BO = path.join(T, 'b.bait.txt');
const two = async (f, g) => { if (SHORT) return Promise.all([f(), g()]); const a = await f(); return [a, await g()]; };   // 짧은 꼴 = 나란히 · 기본 = 차례로
(async () => {
const [uc, kc] = await two(() => arm('u', {}), () => arm('k', { env: { T1951_KILL: `${CK + 1}:21600` } }));
ok(uc === 0, `U 안 끊은 판 날 ${CK} → ${CK + 2} (${el()})`);
ok(fs.existsSync(path.join(T, 'k.obs.jsonl.last.json')), `K 날 ${CK + 1} 한가운데 SIGKILL · 마지막 원자 저장 자리 있음(코드 ${kc} · ${el()})`);
const [rc, bc] = await two(() => restart('k', 'r', {}), () => restart('k', 'b', { pre: ['--require', BAIT], env: { T1970_BAIT_OUT: BO } }));
ok(rc === 0, `R 원자 저장에서 다시 뜸 → 날 ${CK + 2} (${el()})`);
ok(bc === 0, `미끼 B 장부 묶음 뺌 → 날 ${CK + 2} (${el()})`);
let bn = ''; try { bn = fs.readFileSync(BO, 'utf8').trim(); } catch (e) {}
ok(/^1(\n1)*$/.test(bn), `미끼 바꾼 자리 하나(존마다 맞은 수 ${JSON.stringify(bn)})`);

const U = lastDay('u'), R = lastDay('r'), B = lastDay('b');
ok(U && R && B, `① 세 판 다 날 ${CK + 2} 머리 줄`);
if (U && R) {
  const d = diff(U, R);
  ok(d.mx < 1e-4, `② R ↔ U 곳간 칸 차 최대 ${d.mx.toExponential(2)}${d.at ? ' (' + d.at + ')' : ''} < 1e-4`);
  ok(R.pop === U.pop && R.ph === U.ph, `② 사람 ${R.pop} ↔ ${U.pop} · 지문 ${R.ph} ↔ ${U.ph}`);
  ok(R.car === U.car, `② 캐러밴 지문 ${R.car} ↔ ${U.car} (${R.nc} · ${U.nc})`);
}
if (U && B) { const d = diff(U, B, /^ore/); ok(d.mx > 1e-3, `③ 미끼 B ↔ U 곳간 원석 칸 차 최대 ${d.mx.toExponential(2)}${d.at ? ' (' + d.at + ')' : ''} > 1e-3 (장부 묶음을 빼면 갈림이 돌아온다)`); }
console.log(`\n=== T1970 끊고 뜬 온 판: 통과 ${pass} · 실패 ${fail} (${el()}) ===`);
process.exit(fail ? 1 : 0);
})();
