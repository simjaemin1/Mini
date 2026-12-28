// [T2436] 존에 덧붙이는 읽기 전용 훅 — 굽기 칸이 선 자리마다 걸어서 닿는 가장 가까운 나무까지 걸음(칸 물음 `tree` 의 그 함수). 제품 글자 0줄 · T2432 near-hook 꼴
//   SPOTS=<table.js --spots 의 json> KEY=<판 이름> LOTMAP_OUT=<나갈 json> HOOK=../T2436_2026-12-29/tree-hook.js bash 계측/T2422_2026-12-27/lotmap.sh <판 끝 세계 db> <나갈 json>
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'); setTimeout(() => { const q = JSON.parse(fs.readFileSync(process.env.SPOTS))[process.env.KEY] || {}, out = {};
  for (const [k, [x, y]] of Object.entries(q)) { try { _t2182Wake(x, y); const g = _t2365TreeGoal({ x, y, playerId: 't2436probe', inventory: {}, equipped: {} }), get = typeof g === 'function' ? g : (a, b) => g.get(a * 131072 + b) || null;
    const S = _t2262Open(x, y, true, T2190_FAR_STEPS, get); _t2262Run(S, Infinity); const pr = { id: 'q', playerId: 't2436probe', name: 'q', x, y }, cx = Math.floor(x / 32), cy = Math.floor(y / 32); let no = ''; try { if (_t1423NoBuild(cx, cy)) no += '길'; } catch (e) { no += '?'; } try { const v = SimVillages.villageOfCell(cx, cy); if (v) no += '마을 땅'; } catch (e) { no += '?'; }
    out[k] = { d: S.res ? Math.round(S.res.d) : null, no }; } catch (e) { out[k] = String(e).slice(0, 80); } }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); process.exit(0); }, 9000); })();
`;
  return c0.call(this, src, f);
};
