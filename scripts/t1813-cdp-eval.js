#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1813) 도는 존 프로세스(kill -USR1 → CDP)에서 t1813-probe 를 한 번 불러 JSON 을 쓴다. 쓰는 법: node scripts/t1813-cdp-eval.js <pid> <코드 트리> <나갈 파일>
'use strict';
const fs = require('fs'), path = require('path'); const [pid, root, out] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  process.kill(+pid, 'SIGUSR1');
  let list = null; for (let i = 0; i < 40 && !list; i++) { await sleep(250); try { list = await (await fetch('http://127.0.0.1:9229/json/list')).json(); } catch (e) {} }
  const ws = new WebSocket(list[0].webSocketDebuggerUrl); let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const o = JSON.parse(m.data); if (o.id && pend.has(o.id)) { pend.get(o.id)(o); pend.delete(o.id); } };
  await new Promise((r) => { ws.onopen = r; });
  const call = (method, params) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  const probe = path.join(__dirname, "t1813-probe.cjs"); const pc = "delete process.mainModule.constructor._cache[" + JSON.stringify(probe) + "];";
  const res = await call('Runtime.evaluate', { expression: pc + `process.mainModule.require(${JSON.stringify(probe)})(${JSON.stringify(root)})`, returnByValue: true });
  fs.writeFileSync(out, res.result && res.result.result && res.result.result.value !== undefined ? String(res.result.result.value) : JSON.stringify(res));
  try { await call('Runtime.evaluate', { expression: 'process._debugEnd && process._debugEnd()' }); } catch (e) {}
  ws.close(); setTimeout(() => process.exit(0), 200);
})().catch((e) => { console.error(e); process.exit(1); });
