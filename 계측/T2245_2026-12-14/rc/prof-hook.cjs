// T2103 막힘 훅(zone 만 · 값 무변 · env 안 읽음 — 시딩 캐시 열쇠를 안 바꾸려고 자리 고정 /home/user/t2226rc/cur)
//   listen 뒤 10 ms 박자로 50 ms 넘는 이벤트 고리 막힘을 적는다(blocks.jsonl · 절대 시각). 함수는 존의 --cpu-prof(1 ms) 를 판 뒤에 이 시각으로 잘라 읽는다.
//   clock.json = Date.now ↔ hrtime(µs) 닻(표본 시각을 벽시계로) · log.jsonl = 서버 글줄(시각) · days.jsonl = econ 날 바뀜 · anchors.json = 마을 한가운데(읽기만)
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'), http = require('http'), path = require('path');
  const OUT = '/home/user/t2226rc/cur'; fs.mkdirSync(OUT, { recursive: true });
  const ap = (f, o) => fs.appendFileSync(path.join(OUT, f), JSON.stringify(o) + '\n');
  const anchor = () => ({ d: Date.now(), hr: Number(process.hrtime.bigint() / 1000n) });
  fs.writeFileSync(path.join(OUT, 'clock.json'), JSON.stringify({ pid: process.pid, a: anchor() }));
  for (const k of ['stdout', 'stderr']) { const w = process[k].write.bind(process[k]); process[k].write = function (c, ...r) { try { ap('log.jsonl', [Date.now(), String(c).slice(0, 400)]); } catch (e) {} return w(c, ...r); }; }
  const L = http.Server.prototype.listen; let started = false;
  http.Server.prototype.listen = function (...a) { this.once('listening', () => { if (started) return; started = true; go(); }); return L.apply(this, a); };
  function go() {
    const T0 = Date.now(); ap('days.jsonl', { listen: T0, a: anchor() });
    let last = Date.now();
    setInterval(() => { const n = Date.now(), d = n - last - 10; last = n; if (d > 50) ap('blocks.jsonl', { t: n - T0, abs: n, ms: d }); }, 10);
    let lastD = null, an = 0;
    const V = () => require.cache[require.resolve(path.join(process.cwd(), 'server', 'villages'))];
    setInterval(() => { try { const M = V(); if (!M) return; const d = M.exports.econDay && M.exports.econDay(); if (d !== lastD) { ap('days.jsonl', { t: Date.now() - T0, abs: Date.now(), econDay: d, from: lastD }); lastD = d; }
      if (an++ % 30 === 0 && M.exports.__t740) { const st = M.exports.__t740(); const A = {}; for (const v of st.villages || []) if (v.dbId != null) A[v.dbId] = [v.ccx * 32 + 16, v.ccy * 32 + 16, v.name]; fs.writeFileSync(path.join(OUT, 'anchors.json'), JSON.stringify(A)); } } catch (e) {} }, 1000);
    setInterval(() => ap('days.jsonl', { t: Date.now() - T0, a: anchor() }), 300000);   // 닻 다시(시계 표류 확인)
  }
}
