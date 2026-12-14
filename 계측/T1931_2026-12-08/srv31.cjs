// T1931 서버 훅(제품 0 · env 로만): T1931_FLOOR=<지력> — 첫 장부 scanDay 에서 한 번, 이름이 '농촌' 인 마을 가운데 land.fertility < 바닥 인 곳을 바닥으로. T1931_LOG=<파일> 에 바꾼 마을을 적는다.
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.T1931_FLOOR) {
  const path = require('path'), fs = require('fs'); const FLOOR = +process.env.T1931_FLOOR;
  const Ev = require(path.join(process.env.OBS25_ROOT || process.cwd(), 'server', 'events')); const mk = Ev.createLedger; let did = false;
  Ev.createLedger = function () { const L = mk.apply(this, arguments); const sd = L.scanDay;
    L.scanDay = function (world, day) { try { if (!did && (world.villages || []).length > 1) { did = true; const ch = [];
      for (const v of world.villages) { const f = v.land && v.land.fertility; if (/^농촌/.test(v.name) && f < FLOOR) { v.land.fertility = FLOOR; ch.push([v.name, f, FLOOR]); } }
      if (process.env.T1931_LOG) fs.writeFileSync(process.env.T1931_LOG, JSON.stringify({ day, ch })); } } catch (e) {}
      return sd.apply(this, arguments); }; return L; };
}
