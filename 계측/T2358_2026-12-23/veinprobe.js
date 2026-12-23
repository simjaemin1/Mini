'use strict';
// T2358 계측(제품 무변) — 손님이 광석 부탁 칸에 섰던 자리에서 걸어서 닿는 광맥까지 걸음 · 찾기 값
//   쓰는 법: node veinprobe.js <세계 db> <날> '<[["이름",존x,존y,"광물"],…]>'
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..', '..');
const [WORLD, DAYN, SITES] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config'));
const TMP = path.join(os.tmpdir(), `t2358vein-${process.pid}.db`); if (WORLD !== 'none') fs.copyFileSync(WORLD, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0' });
(async () => {
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); console.log = _l;
  await new Promise((r) => setTimeout(r, 2500));
  const T = require(path.join(ROOT, 'server/terrain.js')), t = T.ZONE_TERRAIN.hanbando;
  _l('광맥', t.ores.length, '큰 것', t.ores.filter((o) => !o.minor).length, '반경(칸) 큰', [...new Set(t.ores.filter((o) => !o.minor).map((o) => Math.round(o.radius / 32)))].slice(0, 12).join(','), '작은', [...new Set(t.ores.filter((o) => o.minor).map((o) => Math.round(o.radius / 32)))].slice(0, 12).join(','));
  const V = H.SimVillages.clientVillages(), S = JSON.parse(SITES || '[]'); if (!S.length) for (const v of V) S.push([v.name, v.cx * 32 + 16, v.cy * 32 + 16, null]);
  const cc = (q) => q * 32 + 16;
  for (const [nm, x, y, mn] of S) {
    H._t2182Wake(x, y); const out = [nm, mn || '아무'];
    for (const [lab, f] of [['다 · 아무', (o) => !!o], ['큰 · 아무', (o) => !!o && !o.minor], ['다 · 그 광물', null], ['큰 · 그 광물', null]]) {
      const big = lab[0] === '큰';
      const goal = (tx, ty) => { const o = T.isOreClusterAt('hanbando', cc(tx), cc(ty)); if (!o || (big && !T.isMajorOreAt('hanbando', cc(tx), cc(ty)))) return null;
        if (/그 광물/.test(lab)) { const m = T.oreMixAt('hanbando', cc(tx), cc(ty)) || {}; if (!mn || !(m[mn] > 0)) return null; } return [tx, ty]; };
      const h = process.hrtime(); const s = H._t2262Open(x, y, true, 155, goal); H._t2262Run(s, Infinity); const e = process.hrtime(h);
      let extra = ''; if (s.res) { const [gx, gy] = s.res.w; extra = ` p=${T.oreProbAt('hanbando', cc(gx), cc(gy)).toFixed(3)} ${T.isOreClusterAt('hanbando', cc(gx), cc(gy)).mineral}`; }
      out.push(`${lab}: ${s.res ? Math.round(s.res.d) + extra : '없음'} (${Math.round(e[0] * 1e3 + e[1] / 1e6)}ms)`);
    }
    if (mn) { let b = null; for (const o of t.ores) { const m = o.minerals || { [o.mineral]: 1 }; if (!(m[mn] > 0)) continue; const d = Math.hypot(o.center[0] - x, o.center[1] - y) / 32; if (!b || d < b.d) b = { d, o }; } out.push('곧은 거리로 가장 가까운 그 광물 ' + (b ? Math.round(b.d) + (b.o.minor ? ' 작은' : ' 큰') : '없음')); }
    _l(out.join(' | '));
  }
  fs.rmSync(TMP, { force: true }); process.exit(0);
})();
