// 계측(러너 밖 · 판정 0 · 읽기만): 랩에서 열흘마다 T1532 값 몫(마을마다 U · 판 누계 · 쥔 날 · λ · W · f · 그날 캐시에 든 순수출가)
'use strict';
const OUT = process.env.SWP_OUT; if (!OUT) return;
const path = require('path'), fs = require('fs');
const E = require(path.join(process.cwd(), 'sim', 'economy-sim'));
const rec = []; let last = -1;
const tv = E.tickVillage;
E.tickVillage = function (v, d) {
  const w = v && v._world;
  if (w && d !== last && d % 10 === 0) {
    last = d; const row = { d, v: [] };
    for (const u of w.villages || []) {
      if (!u.npcs || !u.npcs.length) continue;
      const s = E.t1532SellWait ? E.t1532SellWait(u) : null; let nev = null; { const C = w._nevCache && w._nevCache.val, k = u.name + ' weapon'; if (C && C.has(k)) nev = C.get(k); }   // 값을 새로 재지 않는다(캐시에 든 것만 — t1398 관찰기와 같은 규약)
      if (s && (s.held > 0 || s.sold > 0 || (u._bronzeWeaponMade || 0) > 0)) row.v.push([u.name, +s.U.toFixed(2), +s.sold.toFixed(3), +s.held.toFixed(2), s.lam == null ? null : +s.lam.toFixed(4), isFinite(s.W) ? +s.W.toFixed(1) : 'inf', +s.f.toFixed(3), nev == null ? null : +(+nev).toFixed(2), +((u._bronzeWeaponMade || 0)).toFixed(1), +(u.storage.weapon || 0).toFixed(1), +(u._t1344Q || 0).toFixed(3), (u.counts && u.counts.warrior) || 0]);
    }
    rec.push(row);
  }
  return tv.apply(this, arguments);
};
process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} });
