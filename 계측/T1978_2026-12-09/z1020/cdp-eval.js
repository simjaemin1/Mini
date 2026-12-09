// 쓰기: node cdp-eval.js <port> <expr 파일>  — 멈춘 틀에서 식을 평가하고 다시 풀어 준다(값은 그대로 · 읽기만)
const WS = require('/home/user/bg/node_modules/ws'), http = require('http'), fs = require('fs');
const port = process.argv[2], expr = fs.readFileSync(process.argv[3], 'utf8');
http.get(`http://127.0.0.1:${port}/json/list`, (res) => { let b = ''; res.on('data', (c) => b += c); res.on('end', () => {
  const url = JSON.parse(b)[0].webSocketDebuggerUrl, ws = new WS(url); let id = 0; const P = new Map();
  const send = (m, p) => new Promise((r) => { const i = ++id; P.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p || {} })); });
  ws.on('message', async (d) => { const m = JSON.parse(d); if (m.id && P.has(m.id)) { P.get(m.id)(m); P.delete(m.id); }
    if (m.method === 'Debugger.paused') { const cf = m.params.callFrames[0].callFrameId;
      const r = await send('Debugger.evaluateOnCallFrame', { callFrameId: cf, expression: expr, returnByValue: true });
      console.log(JSON.stringify(r.result && r.result.result ? r.result.result.value : r));
      await send('Debugger.resume'); ws.close(); process.exit(0); } });
  ws.on('open', async () => { await send('Debugger.enable'); await send('Debugger.pause'); });
}); });
setTimeout(() => { console.log('timeout'); process.exit(1); }, 120000);
