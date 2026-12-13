// (러너 밖 · T2178 · 메모리 안 글자 덧 — 정본 파일 무접촉 · 값 무변) 게시판 부탁이 서고 거둬질 때마다 한 줄(T2178_REQLOG) — 새 세계 날 0 ~ 10 게시판
'use strict';
const Module = require('module'), path = require('path'), fs = require('fs');
const OUT = process.env.T2178_REQLOG || '/tmp/t2178-req.jsonl';
global.__t2178Log = (k, r, day) => { try { fs.appendFileSync(OUT, JSON.stringify({ k, day, vid: r && r.vid, item: r && r.item, q: r && r.qty, f: r && r.filled, ri: r && r.rewItem, rq: r && r.rewQty, fit: r && r.fit }) + '\n'); } catch (e) {} };
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (fn.endsWith(path.sep + 'server' + path.sep + 'events.js')) {
    const a = src.split('stats.reqOpened++;').length - 1, b = src.split('stats.reqClosed++;').length - 1;
    src = src.split('stats.reqOpened++;').join("stats.reqOpened++; global.__t2178Log('open', req, typeof day !== 'undefined' ? day : null);");
    src = src.split('stats.reqClosed++;').join("stats.reqClosed++; global.__t2178Log('close', req, typeof day !== 'undefined' ? day : null);");
    fs.appendFileSync(OUT, JSON.stringify({ hook: 'events.js', open: a, close: b }) + '\n');
  }
  return orig.call(this, src, fn);
};
