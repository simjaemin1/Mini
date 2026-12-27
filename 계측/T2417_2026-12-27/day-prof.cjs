// T2417 — 날 바뀜 자: zone.js 에만 걸려(NODE_OPTIONS='-r <이 파일>') 길 하루(`Roads.dayTick`) 한 번마다 ms 와 200 ms 넘은 이벤트 고리 틈을 <T2417_OUT>.jsonl 에 적고,
//   첫 길 하루가 있는 구간(뜬 뒤 P0 ~ P1 초)의 CPU 표본을 <T2417_OUT>.cpuprofile 에 남긴다. 제품 값은 안 만진다(부르는 자리를 감싸 재기만).
if (/zone\.js$/.test(process.argv[1] || '') && process.env.T2417_OUT) {
  const fs = require('fs'), M = require('module'), { performance } = require('perf_hooks'), OUT = process.env.T2417_OUT;
  const put = (o) => fs.appendFileSync(OUT + '.jsonl', JSON.stringify(Object.assign({ up: +process.uptime().toFixed(1) }, o)) + '\n');
  const L = M._load; let V = null;
  M._load = function (r, p, m) {
    const x = L.apply(this, arguments);
    if (/(^|\/)villages(\.js)?$/.test(r) && x && x.t2103Stat) V = x;
    if (/(^|\/)roads(\.js)?$/.test(r) && x && typeof x.dayTick === 'function' && !x.dayTick._t2417) {
      const f = x.dayTick; x.dayTick = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { put({ k: 'road', ms: Math.round(performance.now() - t), memo: V && V.t2103Stat() }); } }; x.dayTick._t2417 = 1;
    }
    return x;
  };
  let a = performance.now(); setInterval(() => { const b = performance.now(), g = b - a - 20; a = b; if (g > 200) put({ k: 'gap', ms: Math.round(g) }); }, 20).unref();
  const ins = require('inspector'), s = new ins.Session(); s.connect(); const P0 = +(process.env.P0 || 600), P1 = +(process.env.P1 || 760);
  setTimeout(() => { s.post('Profiler.enable'); s.post('Profiler.setSamplingInterval', { interval: 2000 }); s.post('Profiler.start'); }, P0 * 1e3).unref();
  setTimeout(() => s.post('Profiler.stop', (e, r) => fs.writeFileSync(OUT + '.cpuprofile', JSON.stringify(r.profile))), P1 * 1e3).unref();
}
