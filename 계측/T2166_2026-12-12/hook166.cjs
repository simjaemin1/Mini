// (러너 밖 · T2166 · 메모리 안 글자 덧 — 정본 파일 무접촉 · 가정 판) 거래소의 "게시판 삯으로 잠긴 품목"을 비운다 — 곡식이 잠기지 않았다면 마을이 얼마를 쳐 주나를 재려고
'use strict';
const Module = require('module'), path = require('path'), fs = require('fs');
const NEEDLE = 'try { for (const r of (ledger.board(vid) || [])) if (r.rewItem) out.add(r.rewItem); } catch (e) {}';
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (fn.endsWith(path.sep + 'server' + path.sep + 'trade.js')) {
    const n = src.split(NEEDLE).length - 1;
    src = src.split(NEEDLE).join('void 0;');
    try { fs.appendFileSync(process.env.T2060_HOOK_LOG || '/tmp/hook166.log', `trade.js 잠금 비움 ${n}\n`); } catch (e) {}
  }
  return orig.call(this, src, fn);
};
