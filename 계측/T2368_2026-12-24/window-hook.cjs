// T2368 4 — 말 걸기가 줄에 서는 시간(읽기만). 0.1초마다 제품 문 `villageBookWait` 에 빈 요청을 세워 보고, 줄에 섰으면 흘러나올 때까지 잰다.
//   플레이어가 겪는 창 그대로다: 현지 자정 창처럼 바로 처리되는 때는 줄에 안 서니 안 센다. 시계는 덮이지 않는 `performance.now()`.
'use strict';
if (require('worker_threads').isMainThread && process.env.T2368_WIN) {
  //   세계는 하루 250 ms 로 구웠고 여기선 하루 길이를 바꿔 잇는다 — 전쟁 저장의 "하루 길이가 같은가" 확인만 건너뛴다(계측 사본).
  const M = require('module'), js = M._extensions['.js'];
  M._extensions['.js'] = function (m, file) {
    if (!/war-snapshot-host\.js$/.test(file)) return js.apply(this, arguments);
    const a = "if (JSON.stringify(root.profile) !== JSON.stringify(bindings.profile()))", src = require('fs').readFileSync(file, 'utf8');
    if (src.split(a).length !== 2) throw new Error('t2368: 전쟁 저장 확인 줄이 바뀌었다');
    m._compile(src.replace(a, 'if (false)'), file);
  };
  const fs = require('fs'), F = process.env.T2368_WIN; let q = null, S = null; const T0 = performance.now();
  setInterval(() => {
    if (!S) { const k = Object.keys(require.cache).find((x) => /server\/villages\.js$/.test(x)); S = k && require.cache[k].exports; if (!S || !S.villageBookWait) { S = null; return; } }
    if (q != null) return;
    const t = performance.now();
    if (S.villageBookWait(() => { fs.appendFileSync(F, JSON.stringify({ at: Math.round(q - T0), ms: Math.round(performance.now() - q) }) + '\n'); q = null; })) q = t;
  }, 100);
}
