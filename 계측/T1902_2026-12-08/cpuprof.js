// CDP 로 존 CPU 프로파일 N초 → 원본 .cpuprofile 저장 + 함수별 self · 포함 상위(파일:줄)
// 쓰기: node cpuprof.js <pid> <초> <out.cpuprofile>   |   node cpuprof.js --sum <out.cpuprofile> [top]
const fs = require('fs');
function sum(profile, top) {
  const byId = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map();
  for (const n of profile.nodes) for (const c of (n.children || [])) parent.set(c, n.id);
  const dt = profile.timeDeltas, w = new Map(); profile.samples.forEach((s, i) => w.set(s, (w.get(s) || 0) + (dt[i] || 0)));
  let T = 0; for (const v of w.values()) T += v;
  const name = (n) => `${n.callFrame.functionName || '(anon)'} ${String(n.callFrame.url).replace(/.*\//, '')}:${n.callFrame.lineNumber + 1}`;
  const self = new Map(), incl = new Map();
  for (const [id, v] of w) {
    const n = byId.get(id); self.set(name(n), (self.get(name(n)) || 0) + v);
    const seen = new Set(); let cur = id; while (cur != null) { const nm = name(byId.get(cur)); if (!seen.has(nm)) { seen.add(nm); incl.set(nm, (incl.get(nm) || 0) + v); } cur = parent.get(cur); }
  }
  const pr = (m, t) => { console.log(t); [...m].sort((a, b) => b[1] - a[1]).slice(0, top).forEach(([k, v]) => console.log(`  ${(100 * v / T).toFixed(1)} %  ${k}`)); };
  console.log(`표본 ${(T / 1e6).toFixed(1)}초`); pr(self, '— self'); pr(incl, '— 포함');
}
if (process.argv[2] === '--sum') { sum(JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), +process.argv[4] || 40); return; }
const [pid, secs, out] = [process.argv[2], +process.argv[3] || 30, process.argv[4]];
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
  fs.writeFileSync(out, JSON.stringify(profile)); ws.close(); sum(profile, 40); process.exit(0);
})();
