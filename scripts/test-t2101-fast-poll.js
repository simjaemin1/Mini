#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
// === scripts/test-t2101-fast-poll.js — T2101 켬 기본 `T2101_FAST_POLL`(central 존 /health 1초 · 로비 /zones 1초 — 들어갈 존이 하나도 없을 때만) ===
//   central 을 새 DB · 빈 포트로 띄우고(존은 안 띄움) 훅이 central 의 http.request 를 가로챈다: 존 /health 물음을 시각과 함께 적고,
//   `T2101T_ALIVE_AT` ms 전에는 실패(존 없음) · 그 뒤에는 가짜 /health 답(사람 0 · cap 150)을 준다.
//   ① 켬(미설정): 존 없는 동안 /health 를 1초마다(처음 4.5초에 4번 이상) · `/zones` 칸 `fastPoll: true`
//   ② 켬: 존이 답한 뒤 1초 타이머가 멈춤 — 답한 때 +1.5초 ~ +5.5초 사이 물음은 5초 박자 하나 이하
//   ③ 끔(`=0`): 처음 4.5초 물음 0(종전 5초 박자 하나뿐) · `/zones` 에 `fastPoll` 칸 없음
//   ④ 끔 = 종전 바이트 꼴: 5초 setInterval 줄 그대로 남음(글자) · 클라 로비는 `data.fastPoll === true` 이고 산 존이 없을 때만 1초 폴링 · 15초 폴링 줄 그대로(글자)
//   ⑤ 물은 존 = `/zones` 에 싣는 존(ENABLED_ZONES)만 — 다른 존 /health 를 1초마다 묻지 않음
//   미끼 둘(server/central.js · 바꾼 자리 1곳씩):
//     stop   존이 답해도 1초 타이머가 안 멈춤           → ② 빨강
//     field  `/zones` 에 fastPoll 칸을 안 실음           → ① 빨강(로비가 1초 폴링을 모름)
if (require.main === module) require('./lib-port').hold(3020);   // [T1288] 한반도 존 포트 — central 이 그 /health 를 묻는다(훅이 가로채 밖으로 안 나가지만 린트 ⑯a 자 · 나란히 돌면 줄 선다)
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  stop: { from: '    if (_t2101AnyAlive()) { clearInterval(_t2101Timer); _t2101Timer = null; return; }\n', to: '' },
  field: { from: '        ...(T2101_FAST_POLL ? { fastPoll: true } : {}),', to: '' },
};
const BAIT = (process.argv.find((a) => a.startsWith('--bait=')) || '').slice(7) || null;
const TMP = require('./lib-tmp').dir('t2101');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJ = (port, p) => new Promise((res) => { const q = http.get({ host: '127.0.0.1', port, path: p, timeout: 3000 }, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { res(null); } }); }); q.on('error', () => res(null)); q.on('timeout', () => { q.destroy(); res(null); }); });

async function runCentral(tag, extra, aliveAt, holdMs) {
  const port = require('./lib-port').port(29400 + (tag.length * 7));
  const out = path.join(TMP, tag + '.jsonl'), hook = path.join(TMP, tag + '.hook.cjs');
  try { fs.unlinkSync(out); } catch (e) {}
  fs.writeFileSync(hook, `
const fs = require('fs'), http = require('http'), { EventEmitter } = require('events');
const OUT = ${JSON.stringify(out)}, ALIVE = ${aliveAt}, T0 = Date.now();
const r0 = http.request;
http.request = function (o, cb) {
  if (o && o.path === '/health' && typeof cb === 'function') {
    const t = Date.now() - T0; fs.appendFileSync(OUT, JSON.stringify({ t, port: o.port }) + '\\n');
    const req = new EventEmitter(); req.end = () => { setImmediate(() => {
      if (t < ALIVE || ALIVE < 0) return req.emit('error', new Error('no zone'));
      const res = new EventEmitter(); cb(res); res.emit('data', JSON.stringify({ humans: 0, cap: 150 })); res.emit('end'); }); };
    req.destroy = () => {}; return req;
  }
  return r0.apply(this, arguments);
};
${BAIT ? `const M = require('module'), E = M._extensions['.js'], B = ${JSON.stringify(BAITS[BAIT])};
M._extensions['.js'] = function (m, f) { if (!f.endsWith('/server/central.js')) return E(m, f); const s = fs.readFileSync(f, 'utf8'); if (s.split(B.from).length !== 2) throw new Error('미끼 바꾼 자리 1곳 아님'); m._compile(s.replace(B.from, B.to), f); };` : ''}
`);
  const env = Object.assign({}, process.env, { PORT: String(port), DB_PATH: path.join(TMP, tag + '.db'), ENABLED_ZONES: 'hanbando', ENABLE_CANADIA_ECON: '0' }, extra);
  delete env.T2101_FAST_POLL; Object.assign(env, extra);
  env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + hook).trim();
  const lf = fs.openSync(path.join(TMP, tag + '.log'), 'w');
  const c = spawn(process.execPath, ['--experimental-sqlite', path.join(ROOT, 'server', 'central.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  let zones = null;
  //   ★[하네스 린트 ⑬a] 띄운 뒤 첫 기다림 = 준비 증인(`/zones` 답) — 부팅 길이를 가정하지 않는다(상한 60초)
  for (let i = 0; i < 240 && !zones; i++) { zones = await getJ(port, '/zones'); if (!zones) await sleep(250); }
  await sleep(holdMs);
  try { c.kill('SIGKILL'); } catch (e) {}
  const L = fs.existsSync(out) ? fs.readFileSync(out, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  return { zones, L, hanPort: require(path.join(ROOT, 'server', 'zone-config')).ZONES.hanbando.port };
}

(async () => {
  console.log('① ② 켬(미설정) — 존 없음 4.5초 뒤 답함');
  const A = await runCentral('on', {}, 4500, 11000);
  const han = A.L.filter((x) => +x.port === A.hanPort);
  const early = han.filter((x) => x.t < 4500).length;
  ok(A.zones && A.zones.fastPoll === true, `/zones 칸 fastPoll = ${A.zones && A.zones.fastPoll}`);
  ok(early >= 4, `존 없는 처음 4.5초 /health 물음 ${early}번(1초 박자 · 4 이상)`);
  const after = han.filter((x) => x.t >= 4500 + 1500 && x.t < 4500 + 5500).length;
  ok(after <= 1, `존이 답한 뒤 +1.5 ~ +5.5초 물음 ${after}번(5초 박자 하나 이하 — 1초 타이머 멈춤)`);
  const others = A.L.filter((x) => +x.port !== A.hanPort && x.t < 4500).length;
  ok(others === 0, `ENABLED_ZONES 밖 존은 1초로 안 물음(처음 4.5초 다른 존 물음 ${others} — 5초 박자 전)`);

  console.log('③ 끔(=0)');
  const B = await runCentral('off', { T2101_FAST_POLL: '0' }, -1, 4500);
  const bHan = B.L.filter((x) => +x.port === B.hanPort && x.t < 4500).length;
  ok(B.zones && !('fastPoll' in B.zones), `/zones 에 fastPoll 칸 없음(종전 바이트 꼴)`);
  ok(bHan === 0, `처음 4.5초 /health 물음 ${bHan}번(종전 5초 박자뿐)`);

  console.log('④ 글자');
  const C = fs.readFileSync(path.join(ROOT, 'server', 'central.js'), 'utf8');
  ok(C.includes('setInterval(() => {\n  for (const zid of Object.keys(ZONES)) fetchZoneHealth(zid);\n}, 5000);'), 'central 5초 박자 줄 그대로');
  const N = fs.readFileSync(path.join(ROOT, 'public', 'client', '30-n-net.js'), 'utf8');
  ok(N.includes('setInterval(_zonesPoll, 15000);'), '로비 15초 폴링 줄 그대로');
  ok(/if \(data\.fastPoll === true && !Object\.values\(zonesMeta\)\.some\(zoneAlive\)\)/.test(N) && /const n = await _zonesPoll\(\); if \(n\) clearInterval\(_t2101\)/.test(N), '로비 1초 폴링 = fastPoll 칸 · 산 존 없음일 때만 · 하나 살면 멈춤');

  console.log(`\n${pass} / ${fail}`);
  if (!BAIT && !process.argv.includes('--no-bait')) {
    const red = (b) => require('child_process').spawnSync(process.execPath, [__filename, '--bait=' + b, '--no-bait'], { encoding: 'utf8', timeout: 300000, env: process.env }).status !== 0;
    const r1 = red('stop');
    ok(r1, `미끼 stop — 바꾼 자리 1곳(server/central.js · 1초 타이머가 안 멈춤): ${r1 ? '② 빨강' : '초록(✗ 미끼를 못 잡음)'}`);
    const r2 = red('field');
    ok(r2, `미끼 field — 바꾼 자리 1곳(server/central.js · /zones 에 fastPoll 칸 없음): ${r2 ? '① 빨강' : '초록(✗ 미끼를 못 잡음)'}`);
    console.log(`\n${pass} / ${fail}`);
  }
  process.exit(fail ? 1 : 0);
})();
