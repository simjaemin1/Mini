#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // 존은 central 없이 띄운다(그것이 이 하네스의 물음)
// === scripts/test-t2089-launch-now.js — T2089 `T2089_LAUNCH_NOW`(`scripts/launch-all.js` · 존을 central 과 같이 바로 띄움 · T2101 켬 기본 · 되돌림 `=0`) ===
//   ① 띄우개 차례 — launch-all 을 가짜 spawn · 가짜 setTimeout 위에서 돌려 존마다 띄우는 ms 를 읽는다(프로세스 0)
//        끔(`=0`)       = 종전 바이트: 첫 존 1,200 · 둘째 1,350 · central 0 · dispatcher 800
//        켬(미설정 · T2101 켬 기본): 첫 존 0 · 둘째 150 · central 0 · dispatcher 800(그대로)
//        `=1` · 다른 글자 = 켬
//   ② 존 부팅이 central 을 안 부른다(켬이 기대는 것) — central 이 없는 자리(`CENTRAL_URL=http://localhost:1`)로 한반도 존을 새 DB 로 띄우고,
//        훅이 http 요청을 다 적는다: listen 앞 central 요청 0 · /health 200 · 존 살아 있음
//   ③ 글자 — 존 코드(server/)는 이 손잡이 글자를 안 읽는다(띄우개만) · package.json start = launch-all
//   미끼 둘(바꾼 자리 1곳씩):
//     launch  launch-all 이 손잡이를 무시(첫 존 늘 1,200)          → ① 켬(미설정) 빨강
//     boot    zone.js 가 부팅 머리에서 central 을 한 번 부름          → ② 빨강(central 이 늦게 뜨면 켬이 그 부름을 놓친다)
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const http = require('http');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  launch: { file: 'scripts/launch-all.js', from: 'const ZONE_DELAY0 = T2089_LAUNCH_NOW ? 0 : 1200;', to: 'const ZONE_DELAY0 = 1200;' },
  boot: { file: 'server/zone.js', from: "const central = require('./central-client'); // central HTTP 클라이언트", to: "const central = require('./central-client'); central.getPlayer('t2089').catch(() => {}); // central HTTP 클라이언트" },
};
const BAIT = (process.argv.find((a) => a.startsWith('--bait=')) || '').slice(7) || null;
const TMP = require('./lib-tmp').dir('t2089');

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
const baitSrc = (rel) => {
  let src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (BAIT && BAITS[BAIT].file === rel) { const B = BAITS[BAIT]; assert.strictEqual(src.split(B.from).length - 1, 1, '미끼 바꾼 자리 1곳'); src = src.replace(B.from, B.to); }
  return src;
};

// ① launch-all 차례(가짜 spawn · 가짜 타이머)
function plan(env) {
  const file = path.join(ROOT, 'scripts', 'launch-all.js');
  const src = baitSrc('scripts/launch-all.js').replace(/^#!.*\n/, '');
  const got = [];
  let now = 0;
  const realReq = require('module').createRequire(file);
  const fakeCP = { spawn: (cmd, args, o) => { got.push({ at: now, script: path.relative(ROOT, args[args.length - 1]), zone: o.env.ZONE_ID || null }); return { on() {} }; } };
  const timers = [];
  const sb = {
    require: (m) => (m === 'child_process' ? fakeCP : realReq(m)),
    process: { env: Object.assign({}, env), exit() {}, on() {} },
    console: { log() {} },
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return 0; },
    __dirname: path.dirname(file), __filename: file, module: {}, exports: {},
  };
  vm.runInNewContext(src, sb, { filename: file });
  timers.sort((a, b) => a.ms - b.ms);
  for (const t of timers) { now = t.ms; t.fn(); }
  return got;
}
console.log('① 띄우개 차례');
{
  const Z = { ENABLED_ZONES: 'hanbando,nippon' };
  const at = (g, k) => (g.find((x) => (k.startsWith('zone:') ? x.zone === k.slice(5) : x.script.endsWith(k))) || {}).at;
  const on = plan(Z), off = plan(Object.assign({ T2089_LAUNCH_NOW: '0' }, Z)), one = plan(Object.assign({ T2089_LAUNCH_NOW: '1' }, Z)), junk = plan(Object.assign({ T2089_LAUNCH_NOW: 'yes' }, Z));
  const row = (g) => ['central.js', 'dispatcher.js', 'zone:hanbando', 'zone:nippon'].map((k) => at(g, k)).join(' · ');
  ok(row(off) === '0 · 800 · 1200 · 1350', `끔('0') = 종전 바이트 central · dispatcher · 존 둘 = ${row(off)}`);
  ok(row(on) === '0 · 800 · 0 · 150', `켬(미설정 · 켬 기본) = 첫 존 0 · 둘째 150 · dispatcher 그대로 = ${row(on)}`);
  ok(row(one) === row(on) && row(junk) === row(on), `'1' · 다른 글자 = 켬 (${row(one)} / ${row(junk)})`);
}

// ② central 없는 자리에서 존 부팅 — listen 앞 central 요청 0
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, every) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(every || 500); } return null; };
const health = (port) => new Promise((res) => { const q = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 5000 }, (r) => { r.resume(); res(r.statusCode === 200); }); q.on('error', () => res(false)); q.on('timeout', () => { q.destroy(); res(false); }); });
async function bootNoCentral() {
  const port = require('./lib-port').port(28900);
  const out = path.join(TMP, 'http.jsonl'), hook = path.join(TMP, 'hook.cjs');
  try { fs.unlinkSync(out); } catch (e) {}
  fs.writeFileSync(hook, `
const fs = require('fs'), http = require('http'), OUT = ${JSON.stringify(out)};
const w = (o) => fs.appendFileSync(OUT, JSON.stringify(o) + '\\n');
const r0 = http.request; let up = false;
http.request = function (o, ...a) { const u = typeof o === 'string' ? new URL(o) : o; w({ req: 1, up, port: String((u && u.port) || ''), path: u && (u.path || u.pathname) }); return r0.call(this, o, ...a); };
const L = http.Server.prototype.listen; http.Server.prototype.listen = function (...a) { this.once('listening', () => { up = true; w({ listening: 1 }); }); return L.apply(this, a); };
${BAIT === 'boot' ? `const M = require('module'), E = M._extensions['.js'], B = ${JSON.stringify(BAITS.boot)};
M._extensions['.js'] = function (m, f) { if (!f.endsWith('/server/zone.js')) return E(m, f); const s = fs.readFileSync(f, 'utf8'); if (s.split(B.from).length !== 2) throw new Error('미끼 바꾼 자리 1곳 아님'); m._compile(s.replace(B.from, B.to), f); };` : ''}
`);
  const env = Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: path.join(TMP, 'w.db'), CENTRAL_URL: 'http://localhost:1',
    ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', VILLAGE_NPC_CAP: '1', ENABLE_WILDLIFE: '0', T640_BOOT_SLICE: '0', T2019_DIST_CACHE: path.join(TMP, 'dc') });
  delete env.CENTRAL_PORT; delete env.CENTRAL_HOST;
  env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + hook).trim();
  const log = path.join(TMP, 'z.log'), lf = fs.openSync(log, 'w');
  const c = spawn(process.execPath, ['--experimental-sqlite', path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  let dead = false; c.on('exit', () => { dead = true; });
  //   ★[하네스 린트 ⑬a] 띄운 뒤 첫 기다림 = 준비 증인(`/health`) — 부팅 길이를 가정하지 않는다(상한 300초)
  const h = await until(async () => dead || (await health(port)), 300000, 500);
  await sleep(1500);
  const alive = !dead;
  try { c.kill('SIGKILL'); } catch (e) {}
  const L = fs.existsSync(out) ? fs.readFileSync(out, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  return { h: h === true, alive, L, log };
}
(async () => {
  console.log('② central 없는 자리에서 존 부팅');
  const R = await bootNoCentral();
  const pre = R.L.filter((x) => x.req && !x.up && x.port === '1');
  ok(R.h && R.alive, `central 없이 /health 200 · 존 살아 있음(${R.alive ? '삶' : '죽음 — ' + R.log})`);
  ok(R.L.some((x) => x.listening), 'listen 이 적힘(훅이 걸림)');
  ok(pre.length === 0, `listen 앞 central 요청 0 (${pre.length}${pre.length ? ' · ' + pre.map((x) => x.path).join(',') : ''})`);

  console.log('③ 글자');
  const srvHits = fs.readdirSync(path.join(ROOT, 'server')).filter((f) => f.endsWith('.js') && fs.readFileSync(path.join(ROOT, 'server', f), 'utf8').includes('T2089_LAUNCH_NOW'));
  ok(srvHits.length === 0, `server/ 가 손잡이 글자를 안 읽음(${srvHits.join(',') || '0'}) — 존 프로세스 env 를 타도 세계 값 · 시딩 표 열쇠 무관`);
  const pj = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  ok(/launch-all\.js/.test(pj.scripts.start), 'npm start = launch-all');

  console.log(`\n${pass} / ${fail}`);
  if (!BAIT && !process.argv.includes('--no-bait')) {
    const red = (b) => require('child_process').spawnSync(process.execPath, [__filename, '--bait=' + b, '--no-bait'], { encoding: 'utf8', timeout: 600000, env: process.env }).status !== 0;
    const r1 = red('launch');
    ok(r1, `미끼 launch — 바꾼 자리 1곳(scripts/launch-all.js · 손잡이 무시): ${r1 ? '① 빨강' : '초록(✗ 미끼를 못 잡음)'}`);
    const r2 = red('boot');
    ok(r2, `미끼 boot — 바꾼 자리 1곳(server/zone.js · 부팅 머리 central 부름): ${r2 ? '② 빨강' : '초록(✗ 미끼를 못 잡음)'}`);
    console.log(`\n${pass} / ${fail}`);
  }
  process.exit(fail ? 1 : 0);
})();
// [T2266 탐침] 긴 판 전부 만짐 — 조각 분 재기(되돌림)
