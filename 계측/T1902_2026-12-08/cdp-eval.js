// node cdp-eval.js <pid> '<expr>' — 존에 읽기만 하는 식을 묻는다(SIGUSR1 → 9229)
const [pid, expr] = [process.argv[2], process.argv[3]];
try { process.kill(+pid, 'SIGUSR1'); } catch (e) {}
(async () => {
  await new Promise((r) => setTimeout(r, 1000));
  const list = await (await fetch('http://127.0.0.1:9229/json/list')).json();
  const ws = new WebSocket(list[0].webSocketDebuggerUrl); let id = 0; const pend = new Map();
  const call = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.onmessage = (m) => { const x = JSON.parse(m.data); if (x.id && pend.has(x.id)) { pend.get(x.id)(x); pend.delete(x.id); } };
  await new Promise((r) => (ws.onopen = r));
  const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true });
  console.log(JSON.stringify(r.result || r, null, 0).slice(0, 3000)); ws.close(); process.exit(0);
})();
