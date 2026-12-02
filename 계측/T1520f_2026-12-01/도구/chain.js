'use strict';
// T1520 덧붙임 여섯 판 사슬 — T1520 사슬(`계측/T1520_2026-11-30/도구/chain.js`) 그대로(판 목록대로 · 동시 PAR 개 · 끝난 판은 건너뛴다 · stop_<목록> 파일이면 새 판을 안 띄운다).
//   node chain.js <목록 JSON> [PAR] — [{tag, seed, days, env, cfg?(있으면 계측기 `t1520-flow-probe.js`), bot?(T1440 봇 계측기 env)}] · 조건 = 서버 기준선(가상 시계 · 캐러밴 0 · 집 행위 끔) — env 가 덮는다
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const D = __dirname, LIST = path.resolve(process.argv[2]), PAR = parseInt(process.argv[3] || '1', 10) || 1;
const ROOT = process.env.T1520_ROOT || path.resolve(D, '..', '..', '..');
const OUTD = process.env.T1520_RUNS || path.join(D, '..', '판');
const RUNS = JSON.parse(fs.readFileSync(LIST, 'utf8'));
const SD = process.env.T1520_TMP || D, STF = path.join(SD, 'status_' + path.basename(LIST)), SF = path.join(SD, 'stop_' + path.basename(LIST));   // 판 상태 · 멈춤 표지 = 판 임시 자리(저장소 밖)
const st = fs.existsSync(STF) ? JSON.parse(fs.readFileSync(STF, 'utf8')) : { done: [] };
st.cur = {};
const save = () => fs.writeFileSync(STF, JSON.stringify(st, null, 1));
const COND = { VILLAGE_CARAVAN_MAX: '0', T400_BUILD_ACT: '0', T745_VCLOCK: '1', T699_ROUTE_CACHE: process.env.T1520_ROUTE_CACHE || '/tmp/durango-route-cache' };
function runOne(r) {
  return new Promise((resolve) => {
    const dir = path.join(OUTD, r.tag), tmp = path.join(process.env.T1520_TMP || '/tmp', 't1520-' + r.tag);
    fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(tmp, { recursive: true });
    const pre = [`--require ${path.join(ROOT, 'scripts', 't745-vclock.js')}`];
    if (r.cfg) pre.push(`--require ${path.join(ROOT, 'scripts', 't1520-flow-probe.js')}`);
    if (r.bot) pre.push(`--require ${path.join(ROOT, 'scripts', 't1440-bot-probe.js')}`);
    const env = Object.assign({}, process.env, COND, r.env || {}, { T577_DIR: tmp, T577_TAG: r.tag, T577_PAR: '1', NODE_OPTIONS: pre.join(' ') });
    if (r.cfg) { const cf = path.join(dir, 'cfg.json'); fs.writeFileSync(cf, JSON.stringify(r.cfg)); env.T1520_PROBE_CFG = cf; env.T1520_PROBE_OUT = path.join(dir, 'probe.json'); }
    if (r.bot) { env.T1440_BOT_OUT = path.join(dir, 'bot.json'); Object.assign(env, r.bot); }
    const o = fs.openSync(path.join(tmp, 'run.out'), 'w');
    const t0 = Date.now();
    const p = spawn(process.execPath, [path.join(ROOT, 'scripts', 't577-server-run.js'), String(r.days), String(r.seed)], { cwd: ROOT, env, stdio: ['ignore', o, o] });
    st.cur[r.tag] = { start: new Date().toISOString(), pid: p.pid }; save();
    p.on('exit', (c) => {
      try { for (const f of fs.readdirSync(tmp)) if (/\.json$/.test(f)) fs.copyFileSync(path.join(tmp, f), path.join(dir, 'run-' + f)); } catch (e) {}
      try { const lines = fs.readFileSync(path.join(tmp, 'run.out'), 'utf8').split('\n'); fs.writeFileSync(path.join(dir, 'run.tail.txt'), lines.slice(-40).join('\n')); } catch (e) {}
      try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
      delete st.cur[r.tag]; st.done.push({ tag: r.tag, rc: c == null ? -1 : c, wallS: Math.round((Date.now() - t0) / 1000), end: new Date().toISOString() }); save(); resolve();
    });
  });
}
(async () => {
  st.pid = process.pid; st.list = RUNS.map((r) => r.tag); st.started = st.started || new Date().toISOString(); save();
  const q = RUNS.filter((r) => !st.done.some((x) => x.tag === r.tag));
  await Promise.all(Array.from({ length: Math.min(PAR, q.length) }, async () => {
    while (q.length) { if (fs.existsSync(SF)) return; await runOne(q.shift()); }
  }));
  st.finished = new Date().toISOString(); save();
  fs.writeFileSync(path.join(SD, 'done_' + path.basename(LIST)), 'done\n');
})();
