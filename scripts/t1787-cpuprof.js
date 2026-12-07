#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1787 판 자 · 제품 무변) — 도는 존 프로세스의 CPU 프로파일 N초(S9 T1626 길: kill -USR1 <pid> 뒤 CDP)
// 쓰는 법: node scripts/t1787-cpuprof.js <pid> <초> <나갈 .cpuprofile> [포트 9229]
//   → 제 시간(self) 위 열 함수(파일:줄 · 몫 %)를 찍고, 묶음(관찰기 · 전쟁 · econ · 그 밖)별 몫을 찍는다.
'use strict';
const fs = require('fs');
const [pid, secs, out, port0] = process.argv.slice(2); const port = port0 || '9229';
//   요약만: node scripts/t1787-cpuprof.js --sum <.cpuprofile>(stdout 이 관이면 process.exit 이 줄을 삼켜 따로 둠)
if (pid === '--sum') { summarize(JSON.parse(fs.readFileSync(secs, 'utf8')), null); return; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  process.kill(+pid, 'SIGUSR1');
  let list = null; for (let i = 0; i < 40 && !list; i++) { await sleep(250); try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch (e) {} }
  if (!list || !list.length) { console.error('검사기 못 찾음'); process.exit(2); }
  const ws = new WebSocket(list[0].webSocketDebuggerUrl); let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const o = JSON.parse(m.data); if (o.id && pend.has(o.id)) { pend.get(o.id)(o); pend.delete(o.id); } };
  await new Promise((r) => { ws.onopen = r; });
  const call = (method, params) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  await call('Profiler.enable'); await call('Profiler.setSamplingInterval', { interval: 1000 }); await call('Profiler.start');
  await sleep(+secs * 1000);
  const res = await call('Profiler.stop'); const prof = res.result.profile; fs.writeFileSync(out, JSON.stringify(prof));
  try { await call('Runtime.evaluate', { expression: 'process._debugEnd && process._debugEnd()' }); } catch (e) {}   // 검사기 닫기(포트 9229 를 다음 판에)
  ws.close();
  summarize(prof, secs); setTimeout(() => process.exit(0), 200);
})().catch((e) => { console.error(e); process.exit(1); });
function summarize(prof, secs) {
  const self = new Map(), byId = new Map(prof.nodes.map((n) => [n.id, n]));
  const dt = prof.timeDeltas || []; const cnt = new Map();
  (prof.samples || []).forEach((s, i) => cnt.set(s, (cnt.get(s) || 0) + (dt[i] || 0)));
  let tot = 0; for (const [nid, us] of cnt) { const n = byId.get(nid); const cf = n.callFrame; const k = `${cf.functionName || '(익명)'} ${cf.url.replace(/^.*\/(server|sim|scripts)\//, '$1/')}:${cf.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + us); tot += us; }
  const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 10);
  console.log(`프로파일 ${secs || ''}초 · 표본 시간 ${(tot / 1e6).toFixed(1)}초`);
  top.forEach(([k, us], i) => console.log(`${i + 1}. ${(us / tot * 100).toFixed(1)} % · ${k}`));
  const grp = {}; for (const [k, us] of self) { const g = /scripts\/(t1738|t1696|t740|server-baseline|t1308|t722|t577)/.test(k) ? '관찰기 · 판 자 훅' : /war/i.test(k) ? '전쟁(파일 · 함수 이름에 war)' : /sim\//.test(k) ? 'econ(sim/)' : /server\//.test(k) ? '서버(server/)' : '그 밖(node · GC · idle)'; grp[g] = (grp[g] || 0) + us; }
  console.log('묶음: ' + Object.entries(grp).sort((a, b) => b[1] - a[1]).map(([g, us]) => `${g} ${(us / tot * 100).toFixed(1)} %`).join(' · '));
}
