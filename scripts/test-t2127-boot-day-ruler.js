#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t2127-boot-day-ruler.js — 껐다 켤 때의 날 뜀(지금 규칙 · 잇기 끔)이 끈 · 다시 뜬 위상에 따라 하루 어긋나지 않는다(T2127 · 2026-12-12) ==========
//
// ★왜: 현지 자정 창(T731 켬 기본)에서 날 추적 `lastGameDay` 는 창이 열릴 때마다 창 날(동쪽 마을 자정 기준)이고 메타 앵커 g 도 그 칸인데,
//   부팅은 그 칸을 세계 경계 날(`gameDayOf`)로 세웠다 — 동쪽 자정 ~ 세계 자정 사이(하루의 17 ~ 28 %)에 끄거나 뜨면 자가 하루 갈려
//   날 뜀이 하루 덜(`test-t1827-snap-boundary` ⑧ k1 뜀 0 · k5 뜀 4) 또는 더 뛰었다. 고침 = 부팅도 창 날로(`state.lastGameDay = state.t731Day`).
// 지키는 것(존 하나 · 마을 6 · 몸 1 · 짐승 끔 · 하루 60초 · 실제 시계): 한 세계를 날 2 까지 돌린 뒤 하루 안 위상 넷
//   (A 세계 자정 직후 0.05 · B 동쪽 자정 앞 0.60 · C 동쪽 ~ 서쪽 자정 사이 = 창 열림 0.765 · D 서쪽 자정 뒤 ~ 세계 자정 앞 0.88)에서 우아하게 끄고
//   ㉠ k 0 — 바로 다시 띄움 · ㉡ k 1 — 그 DB 사본을 하루 뒤 다시 띄움 → 짝 "econ 날 − 창 날"이 끈 때 = 다시 뜬 때 = 창 하나 더 닫힌 뒤(날 뜀이 꺼 둔 창 날 수와 같다)
//   ㉢ 미끼(훅이 villages.js 글자 한 자리만 바꿔 싣는다): 부팅의 `state.lastGameDay = state.t731Day;` 를 뺌 ⇒ C · D 에서 끈 k 1 이 하루 어긋남(빨강)
// 실행: node scripts/test-t2127-boot-day-ruler.js   (존 열세 번 · 약 9 ~ 12분)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const VF = path.join(ROOT, 'server', 'villages.js');
const FIX = 'state.lastGameDay = state.t731Day; ';
const DAY = 60000;
const PH = [['A', 0.05], ['B', 0.60], ['C', 0.765], ['D', 0.88]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

console.log('\n=== T2127 껐다 켤 때의 날 뜀 — 끈 · 다시 뜬 위상과 무관하게 창 날 수만큼 ===');
console.log('\n① 글자');
const V = fs.readFileSync(VF, 'utf8');
{ const i = V.indexOf('if (T731_ON) { _t731Boot(Date.now()); ' + FIX + '}'), r = V.indexOf('if (T728_KEEP) { try { _t728Restore(); }');
  ok(V.split(FIX).length === 2 && i > 0 && r > i, '부팅 — 현지 자정 창 켬이면 `_t731Boot` 바로 뒤 날 추적도 창 날 · `_t728Restore` 앞(한 자리)'); }

const TMP = require('./lib-tmp').dir('t2127');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module'); const OUTF = process.env.T2127_OUT; if (!OUTF || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
if (process.env.T2127_BAIT === '1') { const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) { if (!/[\\\\/]server[\\\\/]villages\\.js$/.test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(${JSON.stringify(FIX)}).length - 1; if (n !== 1) { fs.writeFileSync(OUTF, JSON.stringify({ err: 'bait n=' + n }) + '\\n'); process.exit(3); } s = s.replace(${JSON.stringify(FIX)}, ''); console.log('T2127H bait on'); return m._compile(s, f); }; }
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let V = null, first = null;
const iv = setInterval(() => { if (!V) V = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!V || !V.__t1551) return; const st = V.__t1551.st(); if (!st.ready || !st.world) return;
  const now = Date.now(), f = (now - st.epoch) / st.dayMs; const R = (V.t728Stat && V.t728Stat().restored) || {};
  if (!first) first = { ph: +(f % 1).toFixed(4), jump: R.jump | 0 };
  fs.appendFileSync(OUTF, JSON.stringify({ at: now, ph: +(f % 1).toFixed(4), f: Math.floor(f), econ: st.world.day | 0, w: st.t731Day, lgd: st.lastGameDay, open: !!st._t731, jobs: !!st.tickJobs, first }) + '\\n');
}, 250); iv.unref && iv.unref();
`);
const env = (db, port, out, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't2127',
  T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY), T2097_RESUME_AT_STOP: '0', T2127_OUT: out,   /* ★[T2199] 부팅 날 뜀 자 판 — 켬 기본 뒤엔 끔('0')을 줌(켬은 날 뜀 0 이라 미끼가 안 문다) */ NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim() }, extra || {});
const lines = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) { return []; } };
const last = (f) => { const L = lines(f); return L[L.length - 1] || null; };
function up(db, port, tag, extra) { const out = path.join(TMP, tag + '.jsonl'); try { fs.unlinkSync(out); } catch (e) {}
  const lf = fs.openSync(path.join(TMP, tag + '.log'), 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env: env(db, port, out, extra), stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  const x = new Promise((r) => c.on('exit', r)); const k = setTimeout(() => c.kill('SIGKILL'), 900000); x.then(() => clearTimeout(k)); return { c, x, out }; }
//   ★[T899 · 하네스 린트 ⑬a] 띄운 뒤 첫 기다림 = 준비 증인(관찰 줄 — 마을 세계가 섰다) — 부팅 길이를 가정하지 않는다(상한 300초)
async function ready(z) { const t0 = Date.now(); while (Date.now() - t0 < 300000) { if (last(z.out)) return true; await sleep(200); } return false; }
async function stop(z) { const s = last(z.out); z.c.kill('SIGTERM'); await Promise.race([z.x, sleep(60000)]); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; return s; }
const phNow = () => (Date.now() / DAY) % 1;
async function waitPh(p) { for (;;) { if (Math.abs(phNow() - p) < 0.003) return; await sleep(20); } }
const copy = (src, dst) => { for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(src + s, dst + s); } catch (e) {} } };
//   창 날 = 닫힌 창(`t731Day`) — 창이 열려 머리가 지났으면(econ 날이 이미 올랐다) 그 창 날(`lastGameDay` = 창 D)
const wd = (s) => s ? (s.open ? s.lgd : s.w) : null;
const off = (s) => s ? s.econ - wd(s) : null;
async function afterOne(z, b) { const t0 = Date.now(); while (Date.now() - t0 < 1.8 * DAY) { const s = last(z.out); if (s && b && s.w >= b.w + 1 && !s.open && !s.jobs) return s; await sleep(250); } return null; }
async function cell(db, port, tag, S, lat, extra) {
  const want = S.at + DAY - lat; if (want > Date.now()) await sleep(want - Date.now());
  const z = up(db, port, tag, extra); await ready(z); const b = last(z.out); const a = await afterOne(z, b); z.c.kill('SIGKILL'); await z.x;
  return { S, b, a, bait: /T2127H bait on/.test(fs.readFileSync(path.join(TMP, tag + '.log'), 'utf8')) };
}
const show = (r) => JSON.stringify({ stop: r.S && { ph: +r.S.ph.toFixed(3), econ: r.S.econ, w: r.S.w, open: r.S.open, lgd: r.S.lgd }, boot: r.b && { ph: r.b.first.ph, jump: r.b.first.jump, econ: r.b.econ, w: r.b.w }, after: r.a && { econ: r.a.econ, w: r.a.w } });
(async () => {
  const base = path.join(TMP, 'base.db');
  const P0 = require('./lib-port').ports(20, 43300); let z = up(base, P0, 'base0');
  ok(await ready(z), '[상황] 마을 세계가 섰다');
  { const t0 = Date.now(); while (Date.now() - t0 < 5 * DAY) { const s = last(z.out); if (s && s.econ >= 2 && !s.open && !s.jobs) break; await sleep(250); } }
  const k0 = [], pend = []; let lat = 6000, port = P0 + 2;
  for (let i = 0; i < PH.length; i++) {
    const [n, p] = PH[i]; await waitPh(p);
    const S = await stop(z); S.ph = phNow(); S.name = n; const snap = path.join(TMP, 'stop' + i + '.db'); copy(base, snap);
    for (const [tag, extra] of [['k1', {}], ['bait', { T2127_BAIT: '1' }]]) { const db = path.join(TMP, n + tag + '.db'); copy(snap, db); pend.push(cell(db, port, n + tag, S, lat, extra).then((r) => Object.assign(r, { n, tag }))); port += 2; }
    const t0 = Date.now(); z = up(base, P0, 'base' + (i + 1)); await ready(z); lat = Date.now() - t0; const b = last(z.out); k0.push({ n, S, b, z });
  }
  { const b = last(z.out); await afterOne(z, b); }
  z.c.kill('SIGKILL'); await z.x;
  console.log('\n② ㉠ k 0 — 끄고 바로 다시 띄움(바탕 세계 · 다음 위상으로 이어 감)');
  for (let i = 0; i < k0.length; i++) { const r = k0[i], L = [].concat(...k0.slice(i).map((x) => lines(x.z.out))); r.a = L.find((s) => r.b && s.w >= r.b.w + 1 && !s.open && !s.jobs) || null;
    ok(!!(r.b && r.a) && off(r.b) === off(r.S) && off(r.a) === off(r.S), `${r.n} 위상 ${r.S.ph.toFixed(3)} 끔 → 바로 띄움: 짝(econ − 창 날) ${off(r.S)} → ${off(r.b)} → 창 하나 뒤 ${off(r.a)}`, show(r)); }
  const R = await Promise.all(pend);
  console.log('\n③ ㉡ k 1 — 하루 뒤 같은 위상에 다시 띄움');
  for (const r of R.filter((x) => x.tag === 'k1')) ok(!!(r.b && r.a) && off(r.b) === off(r.S) && off(r.a) === off(r.S) && r.b.first.jump === r.b.w - wd(r.S), `${r.n} 위상 ${r.S.ph.toFixed(3)} 끔 → 하루 뒤: 날 뜀 ${r.b && r.b.first.jump} = 꺼 둔 창 날 ${r.b && r.b.w - wd(r.S)} · 짝 ${off(r.S)} → ${off(r.b)} → ${off(r.a)}`, show(r));
  console.log('\n④ 미끼');
  { const B = R.filter((x) => x.tag === 'bait'), bad = B.filter((r) => r.b && r.a && (off(r.b) !== off(r.S) || off(r.a) !== off(r.S))).map((r) => r.n);
    ok(B.every((r) => r.bait) && bad.length >= 1, `미끼 부팅의 \`${FIX.trim()}\` 를 뺌 ⇒ 하루 뒤 다시 뜬 판 중 ${bad.join(' · ') || '없음'} 의 짝이 하루 어긋남(바꾼 자리 villages.js 부팅 한 곳)`, B.map(show).join(' | ')); }
  console.log(`\n=== T2127: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
