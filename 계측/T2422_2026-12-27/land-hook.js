// [T2422 할 일 4] 「마을 땅 밖으로 <쪽>으로 조금 걸어 보십시오」 — 마을 땅 가장자리 · 안쪽에서 그 쪽(마을 가운데의 반대쪽 · 여덟 낱말의 가운데)으로 걸으면 땅 밖으로 나가나. LAND_OUT=<파일> · 읽기만
'use strict';
const Module = require('module'), path = require('path');
const c0 = Module.prototype._compile, RT = path.join(__dirname, '..', '..'), ZF = path.join(RT, 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), DW = require(${JSON.stringify(path.join(RT, 'public', 'dir-word.js'))}).dirWord, V = JSON.parse(fs.readFileSync(${JSON.stringify(path.join(RT, '계측/T2403_2026-12-26/villages.json'))}, 'utf8'));
  const A = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, o = A[DW(Math.cos(a), Math.sin(a))] = A[DW(Math.cos(a), Math.sin(a))] || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); }
  const src = fs.readFileSync(${JSON.stringify(path.join(RT, 'public/client/70-lobby.js'))}, 'utf8'), i0 = src.indexOf('function onbAwayWord('), AW = i0 < 0 ? null : (new Function('return (' + src.slice(i0, src.indexOf('\\n}\\n', i0) + 2) + ')'))();
  const at = (x, y) => { const v = SimVillages.villageOfCell(Math.floor(x), Math.floor(y)); return v == null ? null : (typeof v === 'object' ? (v.dbId || v.id) : v); };
  const T = setInterval(() => { if (!V.some((v) => at(v.cx, v.cy) != null)) return; clearInterval(T); const out = [];
    for (const v of V) { const home = at(v.cx, v.cy); if (home == null) continue;
      for (let k = 0; k < 32; k++) { const b = k * Math.PI / 16; let R = 0; for (let r = 1; r < 120; r++) if (at(v.cx + .5 + Math.cos(b) * r, v.cy + .5 + Math.sin(b) * r) === home) R = r;
        for (const [nm, r] of [['가장자리 안 2칸', R - 2], ['절반', R / 2]]) { if (!(r > 1)) continue; let x = v.cx + .5 + Math.cos(b) * r, y = v.cy + .5 + Math.sin(b) * r; if (isTerrainBlockedLocal(x * 32, y * 32) || at(x, y) !== home) continue;
          const x0 = x, y0 = y; for (const arm of AW ? ['옛', '새'] : ['옛']) { x = x0; y = y0;
          const G = { cell: 32, max: 160, wall: (px, py) => isTerrainBlockedLocal(px, py), land: (px, py) => at(px / 32, py / 32) === home };
          const pick = () => arm === '옛' ? DW(x - v.cx - .5, y - v.cy - .5) : AW({ words: DW, wordsNear: 10, me: { x: x * 32, y: y * 32 }, landWalk: () => G }, { x: (v.cx + .5) * 32, y: (v.cy + .5) * 32 });
          const w = pick(); let res = '안 나감', n = 0;
          for (; n < 120; n++) { const h = at(x, y); if (h == null) { res = '나감'; break; } if (h !== home) { res = '딴 마을 땅'; break; }
            const a0 = A[pick()], a = Math.atan2(a0.y, a0.x); if (isTerrainBlockedLocal((x + Math.cos(a)) * 32, (y + Math.sin(a)) * 32)) { res = '물 · 바위에 막힘'; break; } x += Math.cos(a); y += Math.sin(a); }
          out.push([v.name, arm + ' ' + nm, k, w, res, n]); } } } }
    fs.writeFileSync(process.env.LAND_OUT, JSON.stringify(out)); console.log('@@lotmap ' + out.length); process.exit(0); }, 3000); })();
`;
  return c0.call(this, src, f);
};
