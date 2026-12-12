// T2118 덧: 겨울 한 주(기온 날 336 ~ 343 · 밤낮 다) 불 없는 실내에서 사는 플레이어 몸에 알림 ①이 몇 번 뜨나 — 봇(계측 · 제품 0)
//   몸 = server/body.js 걸음(T2100 봇 꼴 · 플레이어 ctx: 실내 · 불 곁 거짓 · 가림 0 · 맨몸) · 회복 = 존 꼴(깎는 축 없을 때만) · 배고픔 · 목마름 100(먹고 마심)
//   (쓰러짐 · 다 참 = 클라 `t2118Reset` 자리와 같게)
//   알림 = 50-i-panel 의 T2118 덩이를 그대로 떼어 돌림(1 게임분 = 실제 1초 시계) · 쓰러지면 다음 08:00 에 체력 100 으로 깨어남
//   node week-bot.js <바람 노출 고정값 | spot> [x] [y]
const path = require('path'), fs = require('fs'), vm = require('vm'), ROOT = path.join(__dirname, '../..');
const B = require(path.join(ROOT, 'server/body')), W = require(path.join(ROOT, 'server/weather'));
const Wind = require(path.join(ROOT, 'server/wind')), Terr = require(path.join(ROOT, 'server/terrain'));
Wind.bindTerrain({ isRock: (x, y) => { if (x < 0 || y < 0 || x >= 70016 || y >= 130016) return false; return Terr.isRockCellLocal('hanbando', Math.floor(x / 32) * 32 + 16, Math.floor(y / 32) * 32 + 16); }, forestMult: (x, y) => { try { return Terr.getForestMultiplier('hanbando', x, y); } catch (e) { return 1; } } });
const arg = process.argv[2] || 'spot', X = +(process.argv[3] || 1277 * 32 + 16), Y = +(process.argv[4] || 3329 * 32 + 16);
const wx = (d) => arg === 'spot' ? (Wind.exposureAt(X, Y, d, 0) || 0) : +arg;
const PANEL = fs.readFileSync(path.join(ROOT, 'public/client/50-i-panel.js'), 'utf8');
const blk = PANEL.slice(PANEL.indexOf('  const T2118_KO = '), PANEL.indexOf('\n', PANEL.indexOf('window.__t2118 = ')));
let clock = 0; const N = [];
const S = { myBody: null, myMaxHp: 100, performance: { now: () => clock }, showNotice: (t) => N.push([clock, t]), renderMoodles: () => {}, window: {} };
vm.runInNewContext(blk, S); const T = S.window.__t2118;
const p = { hp: 100, maxHp: 100, hunger: 100, thirst: 100, body: null }; B.ensure(p);
const D0 = 336, NDAY = 7; let downs = [], downAt = null, drops = 0;
const per = {};
for (let s = 0; s < NDAY * 1440; s++) {
  const t = D0 + 0.5 + s / 1440, ph = t % 1; clock = s * 1000;   // 18:00 에서 시작
  const zd = Math.floor(s / 1440);
  if (downAt != null) { if (ph >= 1 / 3 && ph < 0.5 && s - downAt > 60) { p.hp = 100; downAt = null; } else continue; }
  const ctx = { day: Math.floor(t), dayT: t, dayPh: ph, night: ph >= 0.5 || ph < 0.25, elevKm: 0, warmth: 0, windExposure: wx(zd), cover: 0, villageShelter: 0, nearFire: false, indoor: true };
  B.coldStep(p, 1, ctx); B.hpDebtStep(p, 1);
  const n = B.takeHpDamage(p);
  if (n > 0) { p.hp -= n; drops++; S.myBody = { moodles: B.moodles(p) }; T.onHp(Math.max(0, p.hp), 'extreme'); if (p.hp <= 0) { downs.push(+(t).toFixed(3)); downAt = s; p.hp = 0; T.reset(); } }
  else if (p.hp < 100) { const rm = B.recoverMult(p), ex = B.extremeHpRate(p).rate; if (rm > 0 && ex <= 0) { p.hp = Math.min(100, p.hp + 10 * rm); if (p.hp >= 100) T.reset(); } }
}
for (const [c, txt] of N) { const night = D0 + Math.floor((c / 1000 + 0) / 1440); per[night] = (per[night] || 0) + 1; }
console.log(JSON.stringify({ arg, wind: [0, 1, 2, 3, 4, 5, 6].map((d) => +wx(d).toFixed(3)), notices: N.length, perNight: per, drops, downs, texts: N.map(([c, t]) => [+(D0 + 0.5 + c / 1000 / 1440).toFixed(3), t.slice(0, 14)]) }));
