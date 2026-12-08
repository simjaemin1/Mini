// CDP 로 존 CPU 프로파일 N초 → 함수별 self 시간 상위
const [pid, secs] = [process.argv[2], +process.argv[3] || 30];
process.kill(+pid, 'SIGUSR1');
(async () => {
  await new Promise((r) => setTimeout(r, 1500));
  const list = await (await fetch('http://127.0.0.1:9229/json/list')).json();
  const ws = new WebSocket(list[0].webSocketDebuggerUrl); let id = 0; const pend = new Map();
  const call = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.onmessage = (m) => { const x = JSON.parse(m.data); if (x.id && pend.has(x.id)) { pend.get(x.id)(x.result); pend.delete(x.id); } };
  await new Promise((r) => (ws.onopen = r));
  await call('Profiler.enable'); await call('Profiler.setSamplingInterval', { interval: 1000 }); await call('Profiler.start');
  await new Promise((r) => setTimeout(r, secs * 1000));
  const { profile } = await call('Profiler.stop');
  const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const dt = profile.timeDeltas; const cnt = new Map(); profile.samples.forEach((s, i) => cnt.set(s, (cnt.get(s) || 0) + (dt[i] || 0)));
  for (const [nid, t] of cnt) { const n = byId.get(nid); const cf = n.callFrame; const k = `${cf.functionName || '(anon)'} ${String(cf.url).split('/').slice(-1)[0]}:${cf.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + t); }
  const tot = [...self.values()].reduce((a, b) => a + b, 0);
  console.log('총', (tot / 1e6).toFixed(1), '초');
  for (const [k, t] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log((100 * t / tot).toFixed(1).padStart(5), '%', k);
  ws.close(); process.exit(0);
})();
