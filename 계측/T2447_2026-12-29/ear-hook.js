// [T2447] 존에 덧붙이는 읽기 전용 훅 — 손님 없이 첫 마감을 지나며 마을마다: 쉼터가 언제 어디 섰나 · 첫 마감 뒤 걸린 부탁 · 쉴 자리(쉼터 문 앞)에서 한복판까지 곧은 거리와 걷는 길. 제품 글자 0줄.
//   EAR_OUT=<파일> node -r <이 파일> server/zone.js … (ear-run.js 가 부른다)
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), first = {}, tl = []; let d0 = null, at = 0, t0 = 0;
  const day = () => gameDayNow(), vils = () => SimVillages.clientVillages() || [];
  const T = setInterval(() => { try { const V = vils(); if (V.length < 40) return; if (!t0) t0 = Date.now();
    const rows = {}; let n = 0;
    for (const v of V) { const b = SimVillages.villageBoard(v.id, v.cx * 32 + 16, v.cy * 32 + 16); const r = (b && b.rows) || []; if (r.length) { n++; rows[v.name] = r.map((q) => q.item + ' ' + q.qty); } const s = SimVillages.shelterOf(v.id); if (s && !first[v.name]) first[v.name] = { t: Math.round((Date.now() - t0) / 1000), x: s.x, y: s.y }; }
    tl.push([Math.round((Date.now() - t0) / 1000), n, Object.keys(first).length]);
    if (d0 == null) d0 = n; if (n > d0 && !at) at = Date.now(); if (Date.now() - t0 > +(process.env.EAR_MS || 1500000)) at = at || 1;
    if (!at || Date.now() - at < 60000) return; clearInterval(T);
    const out = []; for (const v of V) { const s = SimVillages.shelterOf(v.id), a = Onboarding.arrivalOf(v.id), F = _t2426Home(v.id), S = F.S, hx = v.cx * 32 + 16, hy = v.cy * 32 + 16; while (F.mk) if (F.mk.next().done) F.mk = null; if (!S.done) { S.goal = () => null; _t2262Run(S, Infinity); } F.reach = Infinity;
      const walk = (p) => { if (!p) return null; const q = { me: Math.floor(p.x / 32) + '_' + Math.floor(p.y / 32) }; const d = _t2424At(F, Math.floor(p.x / 32), Math.floor(p.y / 32)); q.steps = d < Infinity ? Math.round(d) : null; q.line = Math.round(Math.hypot(p.x - hx, p.y - hy) / 32); return q; };
      out.push({ name: v.name, ask: rows[v.name] || null, shelterAt: first[v.name] ? first[v.name].t : null, shelter: walk(s), arr: walk(a) }); }
    fs.writeFileSync(process.env.EAR_OUT, JSON.stringify({ tl, out }, null, 1)); console.log('@@ear ' + n); process.exit(0); } catch (e) { console.log('@@err ' + e.stack); } }, 10000); })();
`;
  return c0.call(this, src, f);
};
