// node prof.js <pid> <outDir> <chunks> <chunkSec> — 존에 검사기를 한 번 열고 chunkSec 초 CPU 프로파일을 잇달아(사이 틈 ~0) · 마디마다 해 몫 · econ 날 · 마감 일 표본
'use strict';
const fs = require('fs');
const [pid, out, nS, sS] = process.argv.slice(2); const N = +nS, S = +sS;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const META = `(()=>{const R=process.mainModule.require;const zc=R('/home/user/wt/server/zone-config.js');const st=R('/home/user/wt/server/villages.js').__t1440.state();
return {now:Date.now(),ph:zc.worldPhase(Date.now()),day:st.world&&st.world.day,last:st.lastGameDay,jobs:!!st.tickJobs,up:process.uptime(),cpu:process.cpuUsage()}})()`;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  process.kill(+pid, 'SIGUSR1');
  let list = null; for (let i = 0; i < 40 && !list; i++) { await sleep(250); try { list = await (await fetch('http://127.0.0.1:9229/json/list')).json(); } catch (e) {} }
  const ws = new WebSocket(list[0].webSocketDebuggerUrl); let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const o = JSON.parse(m.data); if (o.id && pend.has(o.id)) { pend.get(o.id)(o); pend.delete(o.id); } };
  await new Promise((r) => { ws.onopen = r; });
  const call = (method, params) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  const meta = async () => { const r = await call('Runtime.evaluate', { expression: META, returnByValue: true }); return r.result && r.result.result && r.result.result.value; };
  await call('Profiler.enable'); await call('Profiler.setSamplingInterval', { interval: 1000 });
  for (let c = 0; c < N; c++) {
    const m0 = await meta(); if (!m0) break; const poll = [];
    await call('Profiler.start'); const t0 = Date.now();
    while (Date.now() - t0 < S * 1000) { await sleep(2000); try { poll.push(await meta()); } catch (e) {} }
    const res = await call('Profiler.stop'); const m1 = await meta();
    const f = `${out}/c${String(c).padStart(3, '0')}`;
    fs.writeFileSync(f + '.cpuprofile', JSON.stringify(res.result.profile));
    fs.writeFileSync(f + '.meta.json', JSON.stringify({ m0, m1, poll }));
    console.log(c, JSON.stringify({ ph0: m0 && +m0.ph.toFixed(3), ph1: m1 && +m1.ph.toFixed(3), day0: m0 && m0.day, day1: m1 && m1.day, jobs: poll.filter((p) => p && p.jobs).length + '/' + poll.length, cpu: m1 && m0 && ((m1.cpu.user + m1.cpu.system - m0.cpu.user - m0.cpu.system) / 1e6).toFixed(1) }));
  }
  try { await call('Runtime.evaluate', { expression: 'require("inspector").close()' }); } catch (e) {}
  ws.close(); setTimeout(() => process.exit(0), 200);
})().catch((e) => { console.error(e); process.exit(1); });
