#!/usr/bin/env node
// [T2506] 온 마을 첫 집터까지 — T2478 first78.js 를 그대로 쓰되 한 가지만 갈랐다: 팔 [0] = 곳간 손잡이 켬(`giveLot` 1) · 팔 [1] = 끔(LOBBY0 = 지금 70-lobby.js 를 그대로 줄 것).
//   node door06.js <세계 db | none> <날> <낼 json> [조각]     (run06.sh 가 넷으로 나눠 부른다 · 제품 0줄)
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), F = path.join(__dirname, '../T2478_2026-12-31/first78.js');
let s = fs.readFileSync(F, 'utf8'); const cut = (a, b) => { if (s.split(a).length !== 2) throw new Error('글자 자리 ' + s.split(a).length + ': ' + a.slice(0, 60)); s = s.replace(a, () => b); };
cut("cnt.own = cnt.nbr = 0; I.vvOpenFor = null;", "cnt.own = cnt.nbr = 0; I.vvOpenFor = null; st.giveLot = X === XS[0] ? 1 : 0;");
cut("pick = { item: p.item, txt: txt.slice(0, 260), kind: p.matStep", "pick = { item: p.item, txt: txt.slice(0, 260), barn: (p.barnStep || p.selfFood === 'barn') ? Object.keys(p.use || {})[0] : null, kind: (p.barnStep || p.selfFood === 'barn') ? 'barn' : p.matStep");
const m = new Module(F, module); m.filename = F; m.paths = module.paths; m._compile(s.replace(/^#!.*/, ''), F);
