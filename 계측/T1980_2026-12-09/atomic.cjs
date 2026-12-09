// (러너 밖 · T1965 · 제품 무변) 원자 모드 세우기 — 존 프로세스에서 도적 점검 문(`t1544NeedsCheckpoint`)을 늘 참으로(T1806 · T1961 꼴 · villages 는 부를 때마다 exports 에서 읽는다)
'use strict';
const Module = require('module'), orig = Module.prototype.require;
let done = false;
Module.prototype.require = function (id) { const r = orig.apply(this, arguments);
  if (!done && /(^|[\\/])bandits(\.js)?$/.test(id) && r && typeof r.t1544NeedsCheckpoint === 'function') { r.t1544NeedsCheckpoint = () => true; done = true; }
  return r; };
