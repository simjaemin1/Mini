// T1921 관찰기 — 존이 wildlife.init(H) 를 부를 때 H(존 mobs Map · 마을)를 잡아 60초마다 종 × 체계(블록 그림자 isWild ↔ 레거시) 몸 수를 적는다. 제품 무변(읽기만).
'use strict';
const Module = require('module'), fs = require('fs'), path = require('path');
const OUT = process.env.T1921_OUT || '/tmp/t1921-obs.jsonl';
const ld = Module._load;
let H = null, W = null;
Module._load = function (req, parent, isMain) {
  const ex = ld.apply(this, arguments);
  if (!W && /wildlife(\.js)?$/.test(req) && ex && typeof ex.init === 'function') {
    W = ex; const init = ex.init;
    ex.init = function (h) { H = h; return init.apply(this, arguments); };
  }
  return ex;
};
const t0 = Date.now();
function snap() {
  if (!H || !H.mobs) return;
  let vs = []; try { vs = (H.simVillages && H.simVillages()) || []; } catch (e) {}
  const lv = (H.legacyVillages || []).map((v) => ({ cx: v.x / 32, cy: v.y / 32 }));
  const cen = vs.map((v) => ({ cx: v.cx, cy: v.cy })).concat(lv);
  const rows = {};
  for (const m of H.mobs.values()) {
    const k = m.type + (m.isWild ? '|블록' : '|레거시');
    const r = rows[k] || (rows[k] = { n: 0, near: 0, ps: 0 });
    r.n++;
    const cx = m.x / 32, cy = m.y / 32;
    let bd = Infinity; for (const c of cen) { const d = Math.hypot(c.cx - cx, c.cy - cy); if (d < bd) bd = d; }
    if (bd <= 300) r.near++;
    if (m._ps) r.ps++;
  }
  const st = {};
  try { for (const lm of W._debug.S.mobs) { const k = lm.type + ':' + lm.st + (lm.st === 'graze' && lm.pause > 0 ? '+p' : ''); st[k] = (st[k] || 0) + 1; } } catch (e) {}
  let pl = []; try { pl = [...H.players.values()].map((p) => [Math.round(p.x / 32), Math.round(p.y / 32)]); } catch (e) {}
  fs.appendFileSync(OUT, JSON.stringify({ s: Math.round((Date.now() - t0) / 1000), villages: cen.length, rows, st, pl }) + '\n');
}
setInterval(snap, 60000).unref();
