#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t2196-out-cold-fast.js — 시설 곁 찾기(`_bldNear`)를 칸 색인으로 · 값 무변(T2196 · 손잡이 없음 · 2026-12-13) ======
//
// ★왜: 밖 추위 걸음(T2128 켬 기본 · 밖 마을 몸마다 1초 박자)이 몸마다 `isNearCampfire` · `_hutHearthOf`(둘) · `_t2117Phi` 로 시설 목록(마을 집 화덕까지 수천)을
//   부를 때마다 끝까지 훑어 로컬 꼴 판에서 매초 51 ~ 345 ms 막힘을 냈다(T2186 덤). 색인은 목록과 수명이 같고(목록이 다시 지어지면 새로) 후보를 목록 차례로 걸러 종전과 같은 배열을 낸다.
// 지키는 것(존 하나 · 마을 6 · 몸 상한 3 · 훅이 시설(모닥불)을 흩어 심음 · 판은 스스로 끝):
//   ① 글자 — 색인 길이 종전 술어(`withOld` · `hypot <= r`) 그대로 · 큰 반경 · NaN = 종전 훑기 · 색인은 목록이 같을 때만 다시 씀
//   ② ★★표본 점(몸 전부 + 시설마다 곁 셋 + 흩은 점) × 반경(0 · 50 · 100 · 200 · 256 · 512 · 600 · 1200) × withOld 둘: 색인 길 = 종전 훑기(같은 원소 · 같은 차례)
//   ③ ★★몸 전부의 `_t2128Env`(밖 추위 칸 전부): 색인 길 ↔ 종전 훑기 JSON 바이트 같음
//   ④ 시설을 하나 더 심어 목록이 다시 지어진 뒤에도 ② 같음(새 시설이 보임)
//   ⑤ 미끼: M1 색인을 목록과 상관없이 들고 감(틱 · 목록을 넘는 메모) ⇒ ④ 빨강
// 실행: node scripts/test-t2196-out-cold-fast.js   (존 둘 · 약 1분)
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const MEMO_LINE = '  const G = (_t2196G.list === L) ? _t2196G : _t2196Build(L), C = _T2196_CELL;';
const BAITS = { m1: ['M1 색인을 목록과 상관없이 들고 감', 'zone', MEMO_LINE, '  const G = (_t2196G.list) ? _t2196G : _t2196Build(L), C = _T2196_CELL;'] };

console.log('\n=== T2196 시설 곁 찾기 칸 색인(값 무변) ===');
console.log('\n① 글자');
const Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
{
  const f = Z.slice(Z.indexOf('function _bldNear(x, y, r, withOld)'), Z.indexOf('function _t2196Build(L)'));
  ok(/if \(\(withOld \|\| !b\._t2113Old\) && Math\.hypot\(b\.x - x, b\.y - y\) <= r\) out\.push\(b\);/.test(f) && f.split('Math.hypot(b.x - x, b.y - y) <= r').length === 3, '색인 길 · 종전 훑기가 같은 술어(withOld · hypot <= r) 한 줄씩');
  ok(/r <= _T2196_RMAX\)\) return _bldNearScan/.test(f) && /idx\.sort\(\(a, b\) => a - b\)/.test(f) && Z.split(MEMO_LINE).length === 2, '큰 반경 = 종전 훑기 · 후보는 목록 차례 · 색인은 목록이 같을 때만(미끼 자리 한 곳)');
}
const TMP = require('./lib-tmp').dir('t2196');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T2196_OUT, BAIT = process.env.T2196_BAIT || '';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => { fs.writeFileSync(OUT, JSON.stringify(o)); process.exit(0); };
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!new RegExp('[\\\\\\\\/]server[\\\\\\\\/]' + B[0] + '\\\\.js$').test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[1]).length - 1; if (n !== 1) w({ err: 'bait n=' + n }); s = s.replace(B[1], B[2]); return m._compile(s, f); }; }
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let done = false, n = 0;
const t = setInterval(() => {
  if (done) return;
  const Vv = find(/[\\\\/]server[\\\\/]villages\\.js$/), Zm = find(/[\\\\/]server[\\\\/]zone\\.js$/);
  if (!Vv || !Vv.__t1551 || !Zm || !Zm.__t2196Bind) return; const st = Vv.__t1551.st();
  if (!st.ready || !st.world || st.tickJobs || st._t731) return;
  if (++n < 40) return;   // 첫 틱들 뒤(마을 집 · 화덕이 선 뒤)
  done = true; clearInterval(t);
  try { go(Zm.__t2196Bind(), st); } catch (e) { w({ err: String(e && e.stack || e).slice(0, 900) }); }
}, 50);
function go(H, st) {
  let seed = 2196; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const vils = st.villages.filter((v) => v.econ); const out = { vils: vils.length };
  // 시설을 흩어 심는다(마을 곁 · 모닥불 · 주인 없음) — 종전 훑기와 견줄 원소를 넉넉히
  const anchors = []; for (const p of H.players.values()) if (Number.isFinite(p.x)) anchors.push([p.x, p.y]);
  if (!anchors.length) anchors.push([20000, 20000]);
  let nb = 0; const plant = (x, y) => { const id = 't2196_' + (++nb); H.buildings.set(id, { id, type: 'campfire', x, y, ownerId: null, data: {} }); return id; };
  for (let i = 0; i < 300; i++) { const a = anchors[i % anchors.length]; plant(a[0] + (rnd() - 0.5) * 1600, a[1] + (rnd() - 0.5) * 1600); }
  const L = H._facilities(); out.fac = L.length; out.hearths = L.filter((b) => b.hearth).length; out.old = L.filter((b) => b._t2113Old).length;
  const pts = []; for (const p of H.players.values()) pts.push([p.x, p.y]);
  for (const b of L) for (let k = 0; k < 3; k++) pts.push([b.x + (rnd() - 0.5) * 300, b.y + (rnd() - 0.5) * 300]);
  for (let i = 0; i < 200; i++) { const a = anchors[i % anchors.length]; pts.push([a[0] + (rnd() - 0.5) * 3000, a[1] + (rnd() - 0.5) * 3000]); }
  pts.push([NaN, 0], [0, NaN]);
  const R = [0, 50, 100, 200, 256, 512, 600, 1200];
  const cmp = () => { let q = 0, bad = 0, ex = null, hit = 0;
    for (const [x, y] of pts) for (const r of R) for (const wo of [false, true]) { q++;
      const a = H._bldNear(x, y, r, wo), b = H._bldNearScan(H._facilities(), x, y, r, wo); hit += b.length;
      if (a.length !== b.length || a.some((e, i) => e !== b[i])) { bad++; if (!ex) ex = { x, y, r, wo, a: a.length, b: b.length }; } }
    return { q, bad, ex, hit }; };
  out.c1 = cmp(); out.stat1 = Object.assign({}, H._t2196Stat);
  // ③ 몸 전부의 밖 추위 칸
  const now = Date.now(); let nE = 0, badE = 0, exE = null;
  for (const p of H.players.values()) { if (!p.isNpc) continue; nE++;
    H.setScan(false); const a = JSON.stringify(H._t2128Env(p, now)); H.setScan(true); const b = JSON.stringify(H._t2128Env(p, now)); H.setScan(false);
    if (a !== b) { badE++; if (!exE) exE = [a.slice(0, 300), b.slice(0, 300)]; } }
  out.env = { n: nE, bad: badE, ex: exE };
  // ④ 시설 하나 더 → 목록 다시 지음 → 새 시설이 색인에 보이나
  const g0 = H.grid().list; const nid = plant(pts[0][0] + 30, pts[0][1] + 20); pts.unshift([pts[0][0] + 30, pts[0][1] + 20]);
  const L2 = H._facilities(); out.rebuilt = L2 !== g0; out.c2 = cmp(); out.newSeen = H._bldNear(pts[0][0], pts[0][1], 50).some((b) => b.id === nid);
  out.stat = Object.assign({}, H._t2196Stat);
  w(out);
}
`);
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't2196', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '3', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0' }, extra || {});
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code, sig) => { clearTimeout(k); res(code == null ? sig : code); }); });
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const PORT = require('./lib-port').ports(4, 40600); let nRun = 0;
const run = async (tag, extra) => {
  const out = path.join(TMP, tag + '.json'), port = PORT + (nRun++), db = path.join(TMP, tag + '.db');
  const env = zoneEnv(db, port, Object.assign({ T2196_OUT: out }, extra)); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const log = path.join(TMP, tag + '.log'), lf = fs.openSync(log, 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  //   ★[하네스 린트 ⑬a] 준비 증인 = 훅이 쓴 결과 파일 · 또는 존 종료 코드 · 상한 600초
  const code = await exitOf(c, 600000); const r = readJ(out) || { err: 'no out · ' + code + ' · ' + (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').slice(-600) : '') }; r.code = code; return r;
};
(async () => {
  const [A, M] = await Promise.all([run('a'), run('m1', { T2196_BAIT: J(BAITS.m1.slice(1)) })]);
  console.log('\n② 색인 길 = 종전 훑기(표본 점 × 반경 × withOld)');
  ok(!A.err && A.fac >= 300 && A.c1 && A.c1.q > 5000 && A.c1.hit > 1000 && A.stat1.idx > 0 && A.stat1.scan > 0, '[상황 · 자명 통과 금지] 시설 300 넘음 · 물음 5천 넘음 · 맞는 원소 1천 넘음 · 색인 길 · 훑기 길 둘 다 탐', J({ err: A.err, fac: A.fac, hearths: A.hearths, old: A.old, q: A.c1 && A.c1.q, hit: A.c1 && A.c1.hit, stat: A.stat1 }));
  ok(A.c1 && A.c1.bad === 0, '★★같은 원소 · 같은 차례(전부)', J(A.c1 && { bad: A.c1.bad, ex: A.c1.ex }));
  console.log('\n③ 몸 전부의 밖 추위 칸(`_t2128Env`)');
  ok(A.env && A.env.n >= 6 && A.env.bad === 0, '★★색인 길 ↔ 종전 훑기 JSON 바이트 같음(몸 전부)', J(A.env));
  console.log('\n④ 시설이 늘어 목록이 다시 지어진 뒤');
  ok(A.rebuilt && A.newSeen && A.c2 && A.c2.bad === 0 && A.stat.build >= 2, '새 목록 = 새 색인 · 새 시설이 보임 · 전부 같음', J({ rebuilt: A.rebuilt, newSeen: A.newSeen, bad: A.c2 && A.c2.bad, build: A.stat && A.stat.build }));
  console.log('\n⑤ 미끼');
  ok(!M.err && !!M.c1 && !(M.c1.bad === 0 && M.newSeen && M.c2 && M.c2.bad === 0), `미끼 ${BAITS.m1[0]} ⇒ ② · ④ 빨강(목록이 다시 지어지면 옛 색인 — 언제 처음 지었나에 따라 ② 또는 ④ · 바꾼 자리 zone.js _bldNear 한 곳)`, J({ err: M.err, bad1: M.c1 && M.c1.bad, newSeen: M.newSeen, bad2: M.c2 && M.c2.bad }));
  console.log(`\n=== T2196: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
