// 구간 자(-r) — 존 프로세스만: stdout/err 줄에 프로세스 시작부터 ms 를 붙여 TS_OUT 에 · 선택 CPU 프로파일(PROF_SEC 초 뒤 멈춤)
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'), T0 = Date.now() - Math.round(process.uptime() * 1000);
  const out = fs.openSync(process.env.TS_OUT || '/tmp/ts.txt', 'w');
  fs.writeSync(out, `#T0 ${T0} hook ${Date.now()}\n`);
  const tag = (s) => { const ms = Date.now() - T0; for (const l of String(s).split('\n')) if (l) fs.writeSync(out, `${ms}\t${l}\n`); };
  for (const st of [process.stdout, process.stderr]) { const w = st.write.bind(st); st.write = (c, ...a) => { try { tag(c); } catch (e) {} return w(c, ...a); }; }
  // 첫 welcome 보냄 시각: ws send 감싸기
  const M = require('module'), ld = M._load;
  let wsDone = false;
  M._load = function (req, ...r) { const x = ld.call(this, req, ...r);
    if (!wsDone && req === 'ws' && x && x.WebSocket) { wsDone = true; const P = x.WebSocket.prototype, s0 = P.send; let first = true;
      P.send = function (d, ...a) { if (first && typeof d === 'string' && d.includes('"welcome"')) { first = false; tag('[TS] 첫 welcome 보냄'); if (global.__tsStop) setTimeout(global.__tsStop, 50); } return s0.call(this, d, ...a); }; }
    return x; };
  if (+process.env.PROF_SEC > 0) {
    const insp = require('inspector'), S = new insp.Session(); S.connect();
    S.post('Profiler.enable', () => S.post('Profiler.setSamplingInterval', { interval: 500 }, () => S.post('Profiler.start')));
    global.__tsStop = () => S.post('Profiler.stop', (e, r) => { if (!e) fs.writeFileSync(process.env.PROF_OUT || '/tmp/z.cpuprofile', JSON.stringify(r.profile)); tag('[TS] 프로파일 적음'); });
    if (0) setTimeout(() => S.post('Profiler.stop', (e, r) => { if (!e) fs.writeFileSync(process.env.PROF_OUT || '/tmp/z.cpuprofile', JSON.stringify(r.profile)); tag('[TS] 프로파일 적음'); }), +process.env.PROF_SEC * 1000).unref();
  }
}
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const http = require('http'), r0 = http.request, fs = require('fs');
  const T0 = Date.now() - Math.round(process.uptime() * 1000);
  http.request = function (o, ...a) { try { const port = (o && (o.port || (o.host || '').split(':')[1])) || ''; fs.appendFileSync((process.env.TS_OUT || '/tmp/ts.txt') + '.http', `${Date.now() - T0}\t${o && o.method}\t${port}\t${o && o.path}\n`); } catch (e) {} return r0.call(this, o, ...a); };
}
