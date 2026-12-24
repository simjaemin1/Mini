// 시험에서만 — 존의 "장부 닫는 중" 문을 파일 하나(`T2368_HOLD`)가 있는 동안 닫아 둔다. 제품 글자는 안 바꾼다.
//   존은 `SimVillages.villagesBusy()` · `villageBookWait(fn)` 을 부른다 → 그 둘만 감싼다. 파일이 사라지면 줄 선 요청을 온 차례로 흘린다(제품 `_drainVillageWaitQ` 와 같은 뜻).
'use strict';
if (require('worker_threads').isMainThread && process.env.T2368_HOLD) {
  const fs = require('fs'), Module = require('module'), F = process.env.T2368_HOLD, load = Module._load;
  Module._load = function (id) {
    const X = load.apply(this, arguments);
    if (X && typeof X === 'object' && /villages(\.js)?$/.test(id) && X.villageBookWait && !X.__t2368) {
      Object.defineProperty(X, '__t2368', { value: 1 });
      const busy = X.villagesBusy, wait = X.villageBookWait, Q = [], held = () => fs.existsSync(F);
      X.villagesBusy = () => held() || busy();
      X.villageBookWait = (fn) => (held() ? (Q.push(fn), true) : wait(fn));
      setInterval(() => { if (Q.length && !held()) for (const f of Q.splice(0)) f(); }, 50).unref();
      console.log('[t2368] 문 감쌈');
    }
    return X;
  };
}
