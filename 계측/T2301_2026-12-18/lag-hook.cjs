// T2301 — T2247 lag-hook 사본 + SIGUSR2 를 받으면 지금 조각을 끊어 쓰고 끝(러너가 판 끝에 보냄 — 마지막 조각을 잃지 않게). T2247 — 존 주 스레드 막힘 재기(값 무변 · 읽기만): 10 ms 타이머가 늦은 만큼 = 막힘 · 50 ms 넘는 것만 적음
//   + V8 CPU 표본(inspector · 2 ms)을 10분 조각으로 떠서 막힘 구간 안 표본의 함수를 임자로 셈(후처리 lag-sum.js).
//   NODE_OPTIONS `--require` · 결과 폴더 `T2247_LAG_OUT`(blocks.jsonl · prof-<n>.cpuprofile).
'use strict';
if (!require('worker_threads').isMainThread) return;
const OUT = process.env.T2247_LAG_OUT; if (!OUT) return;
const fs = require('fs'), path = require('path');
fs.mkdirSync(OUT, { recursive: true });
const BF = path.join(OUT, 'blocks.jsonl');
const us = () => Number(process.hrtime.bigint() / 1000n);
let last = us(), n50 = 0, worst = 0;
setInterval(() => {
  const now = us(), late = (now - last) / 1000 - 10; last = now;
  if (late > 50) { n50++; if (late > worst) worst = late; try { fs.appendFileSync(BF, JSON.stringify({ wall: Date.now(), endUs: now, ms: Math.round(late) }) + '\n'); } catch (e) {} }
}, 10).unref();
// CPU 표본 — 10분마다 끊어 파일로
const SEG_MS = +(process.env.T2247_PROF_SEG_MS || 600000);
if (process.env.T2247_PROF !== '0') {
  const insp = require('inspector'); const s = new insp.Session(); s.connect();
  let k = 0;
  const start = () => s.post('Profiler.enable', () => s.post('Profiler.setSamplingInterval', { interval: 2000 }, () => s.post('Profiler.start')));
  const cut = () => s.post('Profiler.stop', (err, r) => {
    if (!err && r && r.profile) { try { fs.writeFileSync(path.join(OUT, `prof-${String(k++).padStart(3, '0')}.cpuprofile`), JSON.stringify(r.profile)); fs.appendFileSync(path.join(OUT, 'segs.jsonl'), JSON.stringify({ k: k - 1, wall: Date.now(), startUs: r.profile.startTime, endUs: r.profile.endTime }) + '\n'); } catch (e) {} }
    start();
  });
  start(); setInterval(cut, SEG_MS).unref();
  process.on('SIGUSR2', () => { s.post('Profiler.stop', (err, r) => { if (!err && r && r.profile) { try { fs.writeFileSync(path.join(OUT, `prof-${String(k++).padStart(3, '0')}.cpuprofile`), JSON.stringify(r.profile)); fs.appendFileSync(path.join(OUT, 'segs.jsonl'), JSON.stringify({ k: k - 1, wall: Date.now(), startUs: r.profile.startTime, endUs: r.profile.endTime, last: 1 }) + '\n'); } catch (e) {} } try { fs.writeFileSync(path.join(OUT, 'last.done'), '1'); } catch (e) {} }); });   // ★[T2301]
  process.on('exit', () => { try { s.post('Profiler.stop', (err, r) => { if (!err && r && r.profile) fs.writeFileSync(path.join(OUT, `prof-${String(k++).padStart(3, '0')}.cpuprofile`), JSON.stringify(r.profile)); }); } catch (e) {} });
}
