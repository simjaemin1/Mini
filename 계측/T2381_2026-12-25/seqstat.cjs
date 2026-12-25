// seqstat.cjs — T2381 자(값 무변): `_t731Tick` 이 머리 창을 미룰 때마다 한 줄 + 끝에 누계. 존 아이 프로세스만.
//   T2381_OUT=<파일 앞글자> · NODE_OPTIONS="--require …/seqstat.cjs"
//   한 줄 = {D 창 날, hold 미룬 마을 수, n 마을 수, real 실제 ms, lagE · lagW 가장 동 · 서 마을이 제 자정을 넘긴 ms(존 시계), day 하루 ms}
const O = process.env.T2381_OUT;
if (O && process.argv.some((a) => /server[\/\\]zone\.js$/.test(a)) && require('worker_threads').isMainThread) {
  const fs = require('fs'), Module = require('module');
  const F = `${O}.${process.env.T577_TAG || process.env.T2381_TAG || 'z'}-${process.pid}.jsonl`;
  const put = (o) => fs.appendFileSync(F, JSON.stringify(o) + '\n');
  const c0 = Module.prototype._compile;
  Module.prototype._compile = function (src, f) {
    if (/[\\/]server[\\/]villages\.js$/.test(f)) {
      const a = '{ _t2302Stat.held += n - 1; n = 1; }', k = src.split(a).length - 1;
      const w = 'if (T2302_WINDOW_SEQ && (head || n)) _t2302Stat.windows++;', k2 = src.split(w).length - 1;
      put({ hooked: [k, k2], seq: process.env.T2302_WINDOW_SEQ || null });
      src = src.replace(a, () => '{ global.__t2381.hold(W, n, now, _t731Due0, state.dayMs); _t2302Stat.held += n - 1; n = 1; }')
        .replace(w, () => w + ' if (head || n) global.__t2381.win(W, head, n, now, _t731Due0);');
    }
    return c0.call(this, src, f);
  };
  const S = { holds: 0, held: 0, windows: 0, heads: 0, firstD: null, lastD: null, lateMax: 0 };
  global.__t2381 = {
    hold(W, n, now, due, day) { S.holds++; S.held += n - 1; put({ D: W.D, hold: n - 1, n, real: Math.round(performance.now()), lagE: Math.round(now - due(W.list[0], W.D)), lagW: Math.round(now - due(W.list[n - 1], W.D)), day }); },
    win(W, head, n, now, due) { S.windows++; if (head) { S.heads++; if (S.firstD == null) S.firstD = W.D; S.lastD = W.D; } if (n) { const l = now - due(W.list[0], W.D); if (l > S.lateMax) S.lateMax = l; } if (process.env.T2381_WIN === '1') put({ w: W.D, head, n, left: W.list.length - n, late: n ? Math.round(now - due(W.list[0], W.D)) : null }); fs.writeFileSync(F.replace(/jsonl$/, 'sum.json'), JSON.stringify(S)); },
  };
}
