// (제품 무변 · 프리로드) 존 아이에서 날 T1914_PROF_DAYS(쉼표)마다 CPU 60초 프로파일 → T1914_PROF_OUT/prof-<날>.cpuprofile
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1914_PROF_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const OUT = process.env.T1914_PROF_OUT, DAYS = String(process.env.T1914_PROF_DAYS || '100,300').split(',').map(Number), SEC = +(process.env.T1914_PROF_SEC || 60);
fs.mkdirSync(OUT, { recursive: true });
const VF = path.join(path.dirname(path.dirname(path.resolve(process.argv[1]))), 'server', 'villages.js');
const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1e6; };
let S = null, ins = null; const done = new Set();
function tick(V) {
  const st = V.__t1440 ? V.__t1440.state() : null; const d = (st && st.world && st.world.day) | 0;
  if (!S) { const want = DAYS.find((x) => d >= x && !done.has(x)); if (want === undefined) return; done.add(want);
    ins = ins || new (require('inspector').Session)(); try { ins.connect(); } catch (e) {}
    ins.post('Profiler.enable'); ins.post('Profiler.setSamplingInterval', { interval: 1000 }); ins.post('Profiler.start'); S = { day: want, d0: d, c0: cpu() }; return; }
  if (cpu() - S.c0 < SEC) return;
  const s = S; S = null;
  ins.post('Profiler.stop', (e, r) => { try { fs.writeFileSync(path.join(OUT, `prof-${s.day}.cpuprofile`), JSON.stringify(r.profile)); fs.writeFileSync(path.join(OUT, `prof-${s.day}.meta.json`), JSON.stringify({ day: s.day, d0: s.d0, d1: d, cpu: +(cpu() - s.c0).toFixed(1) })); } catch (x) {} });
}
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  const r = _p(m, filename);
  if (filename === VF) { const g = m.exports.onGameTick; m.exports.onGameTick = function () { const out = g.apply(this, arguments); try { tick(m.exports); } catch (e) {} return out; }; }
  return r;
};
