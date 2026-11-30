// T1544 — 되살린 존(T577_RESUMED=1)의 부팅 동안만 "선언 앞 읽기"(TDZ ReferenceError — 삼킨 것까지)를 잡는다 · 읽기만
const A1 = process.argv[1] || '';
if (process.env.T577_RESUMED === '1' && /server[\/\\]zone\.js$/.test(A1)) {
  const inspector = require('inspector'), fs = require('fs'); const s = new inspector.Session(); s.connect();
  const seen = [], OUT = process.env.TDZ_OUT; let n = 0;
  s.on('Debugger.paused', (m) => { n++; const d = m.params.data || {}, desc = d.description || ''; if (/before initialization/.test(desc)) { const f = m.params.callFrames[0]; seen.push({ msg: desc.split('\n')[0], url: f.url, line: f.location.lineNumber + 1, fn: f.functionName }); } s.post('Debugger.resume'); });
  s.post('Debugger.enable'); s.post('Debugger.setPauseOnExceptions', { state: 'all' });
  const off = () => { try { s.post('Debugger.setPauseOnExceptions', { state: 'none' }); } catch (e) {} if (OUT) fs.writeFileSync(OUT, JSON.stringify({ pid: process.pid, exceptions: n, tdz: seen }) + '\n'); };
  setTimeout(off, +(process.env.TDZ_MS || 600000)).unref();
  process.on('exit', () => { if (OUT) fs.writeFileSync(OUT, JSON.stringify({ pid: process.pid, exceptions: n, tdz: seen, exit: 1 }) + '\n'); });
}
