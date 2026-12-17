#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2104 판 자 · 제품 무변) 작은 세계(마을 6 · 몸 1 · central 없음) 존 하나를 SIGSTOP N초 → SIGCONT · 손님 소켓 하나 붙인 채.
//   봇 판(여덟)을 다 쓴 뒤 30분 얼림을 재려고(상자 재시작에 봇 30분 판이 두 번 끊김). 관찰기 = obs.cjs(econ · 공식 날 · epoch · 막힘).
// 쓰는 법: node 계측/T2104_2026-12-12/stop-small.js <출력 폴더> <A|B> <초> <포트 바탕>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.resolve(process.argv[2]), ARM = process.argv[3] || 'A', SEC = +process.argv[4] || 1800;
const PORT = require(path.join(ROOT, 'scripts/lib-port')).ports(1, +process.argv[5] || 42110);
fs.mkdirSync(OUT, { recursive: true }); const DB = path.join(OUT, 'z.db'); for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(DB + s); } catch (e) {} }
const { performance } = require('perf_hooks'); const RT = () => performance.timeOrigin + performance.now();   // 관찰기 rt 와 같은 자(옮긴 벽시계 아님)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OBS = path.join(__dirname, 'obs.cjs'), PP = path.join(ROOT, 'scripts', 'phase-pin.js');
let n = 0;
function boot() {
  const env = Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(PORT), DB_PATH: DB, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://127.0.0.1:1', CENTRAL_SECRET: 't2104',
    T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', T1299_PHASE_HOUR: '6', NODE_OPTIONS: `--require ${PP} --require ${OBS}` }, ARM === 'B' ? { T2097_RESUME_AT_STOP: '1' } : {});
  const LOG = path.join(OUT, 'z' + (n++) + '.log'), lf = fs.openSync(LOG, 'w');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf); c.LOG = LOG; return c;
}
const st = (LOG) => fs.readFileSync(LOG, 'utf8').split('\n').map((l) => { const m = l.match(/T2104O (s|b) (\{.*\})/); return m ? Object.assign({ k: m[1] }, JSON.parse(m[2])) : null; }).filter(Boolean);
(async () => {
  if (!process.env.T1299_PHASE_OFF) require(path.join(ROOT, 'scripts/lib-phase')).pin(6);
  const rec = { arm: ARM, sec: SEC };
  let z = boot(); while (st(z.LOG).filter((x) => x.k === 's').length < 5) await sleep(1000);
  const WS = require(path.join(ROOT, 'node_modules', 'ws')); let closed = null, wake = 0;
  const ws = new WS(`ws://127.0.0.1:${PORT}/`); ws.on('close', (code) => { if (!closed) closed = { code, sAfterWake: wake ? +((RT() - wake) / 1000).toFixed(1) : null }; }); ws.on('error', () => {});
  const beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  await sleep(10000); const t0 = RT(); rec.wsBefore = ws.readyState;
  z.kill('SIGSTOP'); await sleep(SEC * 1000); z.kill('SIGCONT'); wake = RT(); rec.stopMs = wake - t0;
  await sleep(90000); clearInterval(beat); rec.closed = closed; rec.stayed = !closed && ws.readyState === 1; try { ws.close(); } catch (e) {}
  const S = st(z.LOG), pre = S.filter((x) => x.k === 's' && x.rt < t0), post = S.filter((x) => x.k === 's' && x.rt > wake + 300);
  rec.pre = pre[pre.length - 1]; rec.post0 = post[0]; rec.postLast = post[post.length - 1];
  rec.econSeq = []; for (const x of post) if (!rec.econSeq.length || rec.econSeq[rec.econSeq.length - 1].econ !== x.econ) rec.econSeq.push({ econ: x.econ, s: +((x.rt - wake) / 1000).toFixed(1) });
  rec.blocksPost = S.filter((x) => x.k === 'b' && x.rt > wake - 1000).map((x) => ({ s: +((x.rt - wake) / 1000).toFixed(1), ms: x.ms }));
  const L = fs.readFileSync(z.LOG, 'utf8'); rec.frz = (/얼었다 깸 — [^\n]*/.exec(L) || [''])[0]; rec.unc = (L.match(/uncaughtException/g) || []).length; rec.errs = L.split('\n').filter((l) => /TypeError|RangeError|ReferenceError/.test(l)).slice(0, 5);
  z.kill('SIGTERM'); await new Promise((r) => z.exitCode != null ? r() : z.on('exit', r)); rec.exit1 = z.exitCode;
  z = boot(); for (let i = 0; i < 120 && st(z.LOG).filter((x) => x.k === 's').length < 5; i++) await sleep(1000);
  const S2 = st(z.LOG).filter((x) => x.k === 's'); rec.reboot = S2[S2.length - 1] || null; const L2 = fs.readFileSync(z.LOG, 'utf8'); rec.reJump = (/날 뜀 (\d+)/.exec(L2) || [])[1]; rec.reUnc = (L2.match(/uncaughtException/g) || []).length; rec.reT2097 = (/\[T2097\][^\n]*/.exec(L2) || [''])[0];
  z.kill('SIGTERM'); await new Promise((r) => z.exitCode != null ? r() : z.on('exit', r)); rec.exit2 = z.exitCode;
  fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1)); console.log(JSON.stringify(rec)); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
