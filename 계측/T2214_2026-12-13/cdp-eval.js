// T2214 — 도는 존(검사기 9229 이미 열림)에서 읽기만 하는 식 하나를 돌려 JSON 을 받는다. node cdp-eval.js <식 파일> <나갈 json>
'use strict';
const fs = require('fs');
const [exprFile, out] = process.argv.slice(2);
const expr = fs.readFileSync(exprFile, 'utf8');
(async () => {
  const list = await (await fetch('http://127.0.0.1:9229/json/list')).json();
  const ws = new WebSocket(list[0].webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (m) => { const o = JSON.parse(m.data); if (o.id === 1) { const v = o.result && o.result.result; fs.writeFileSync(out, (v && v.value) || JSON.stringify(o).slice(0, 4000)); ws.close(); process.exit(0); } });
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true, timeout: 60000 } }));
  setTimeout(() => { console.error('시간 넘음'); process.exit(3); }, 300000);
})();
