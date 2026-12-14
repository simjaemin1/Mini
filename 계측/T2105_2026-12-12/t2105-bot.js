'use strict';
// (T2100 사본 = T2082 봇 + T2100_UNSET · T2082 사본 — T2078 봇 그대로 + `T2082_DARKD=<econ 날 목록>`: 불 꺼짐을 그 날의 시각 [d, d+1) 로(땔감 몫은 econ 날마다 · 저녁 날로 묶지 않음) · ROOT 는 이 폴더 기준 그대로)
// (@regress 없음 — T2078 · T2074 봇 + 옷 입은 마을 사람(who = vilout · T2070_WARM = 그 재질 방한 · 존 T2078 줄과 같은 꼴) ·
// 옛 머리: T2074 · T2070 봇의 바람을 존 길로: 집 자리(x, y)의 villageShelter + wind.exposureAt(그 날) · 계측 · 제품 0 · 세계 판 0)
//   집: env T2074_HOUSE = 'x,y,sh'(px · 가림 — houses.js 가 저장본에서 잰 값) · 없으면 옛 꼴(가림 1). 손 바람 T2070_WIND 는 대조 팔로만(주면 노출을 그 값으로 박음).
//   지형 술어 = houses.js 와 같은 꼴(zone isRockTileLocal · getForestMultiplier).
// 옛 머리: 불 꺼진 집 후보를 이 게임의 실제 겨울밤 기온 곡선에서 다시 고른다.
//   틀 = T2047 봇(body.js 정본 coldStep · hpDebtStep(T2045_COLD_OVER=1 = 고친 식) · takeHpDamage · 회복 = zone `_hpRegenStep` 식 · 집 안 · 불 0 · 마을 한복판 · 바람 0.48 · 고도 0)
//   바꾼 것: 기온 = 게임 식 그대로 그 날 · 그 시각(dayT = 분수 게임일 · dayPh = 그 몫 — 해 몫 0 = 06:00 해 뜸 · 0.5 = 18:00 · 0.75 = 자정 · 0.85 = 가장 추움(02:24)).
//     한 걸음 = 몸 1초 = 게임 1분(운영 배율 · 하루 1,440 걸음).
//   모드: night <몫> <날>  — 18:00(몸 추위 0 · HP 100)부터 다음 06:00 까지 집 안 → 밤 최저 HP / 아침 HP
//         winter <몫> <겨울 해> <몸>  — 그해 11월 1일 18:00 ~ 다음 해 4월 1일, 밤(18:00 ~ 06:00)은 그 집 · 낮(06:00 ~ 18:00)은 몸에 따라(아래)
//           몸 nude = 맨몸 플레이어(낮에도 집 안 — 밖은 맨몸이면 겨울밤에 죽음 · 낮 바깥 셈은 안 함) · cloth = 옷(방한 30) 플레이어(낮에도 집 안) · vil = 옷(방한 30) 마을 사람(회복 = 자정 하루치만 · 플레이어 회복 0)
//         ★낮에도 집 안 = "한 겨울 내내 불 꺼진 집" — 낮은 따뜻해(−4.7 ℃ 날 정오 +3 ℃ 언저리) 깎이지 않고 아무는 때다.
const path = require('path');
// ★[T2100] T2100_UNSET=1 = 손잡이 env 를 다 지우고 제품 미설정 기본(곱 1.0 · 몫 0 · T2045 켬)으로 · 아니면 T2082 그대로
if (process.env.T2100_UNSET === 'Z') { for (const k of ['T1518_FUEL_ECON', 'T1958_COLD_HOUSE', 'T1958_COLD_SHELTER', 'T2045_COLD_OVER']) delete process.env[k]; process.env.T1518_FUEL_COLD = '0'; }   // ★[T2100] Z = 다 끔('0')
else if (process.env.T2100_UNSET === '1') { for (const k of ['T1518_FUEL_COLD', 'T1518_FUEL_ECON', 'T1958_COLD_HOUSE', 'T1958_COLD_SHELTER', 'T2045_COLD_OVER']) delete process.env[k]; }
else { process.env.T1518_FUEL_COLD = '1'; process.env.T1958_COLD_HOUSE = '1.0'; process.env.T2045_COLD_OVER = '1'; }
const MODE = process.argv[2];
if (process.argv[3] && !process.env.T2100_UNSET) process.env.T1958_COLD_SHELTER = process.argv[3];
const ROOT = path.join(__dirname, '../..');
const B = require(path.join(ROOT, 'server/body'));
const W = require(path.join(ROOT, 'server/weather'));
const C = require(path.join(ROOT, 'server/calendar'));
const WIND = process.env.T2070_WIND != null ? +process.env.T2070_WIND : null;   // 대조 팔만
const HOUSE = process.env.T2074_HOUSE ? process.env.T2074_HOUSE.split(',').map(Number) : null;
const SH = HOUSE ? HOUSE[2] : 1;
const Wind = require(path.join(ROOT, 'server/wind')), Terr = require(path.join(ROOT, 'server/terrain'));
Wind.bindTerrain({
  isRock: (x, y) => { if (x < 0 || y < 0 || x >= 70016 || y >= 130016) return false; const tx = Math.floor(x / 32), ty = Math.floor(y / 32); return Terr.isRockCellLocal('hanbando', tx * 32 + 16, ty * 32 + 16); },
  forestMult: (x, y) => { try { return Terr.getForestMultiplier('hanbando', x, y); } catch (e) { return 1; } },
});
const _wxMemo = new Map(), DSH = +(process.env.T2074_DSHIFT || 0);   // 바람은 존처럼 정수 게임일(gameDayNow · 기온 날 밀기 전)
function wxAt(day) { if (WIND != null) return WIND; if (!HOUSE) return 0; let v = _wxMemo.get(day); if (v === undefined) { v = Wind.exposureAt(HOUSE[0], HOUSE[1], day, SH) || 0; _wxMemo.set(day, v); } return v; }   // 존 windExposureOf(p, now, gameDayNow(), sh) = 정수 게임일
function mk() { const p = { hp: 100, body: null }; if (B.ensure) B.ensure(p); if (process.env.T2074_C0) B.ensure(p).cold = +process.env.T2074_C0; return p; }   // T2074_C0 = 밤 들 때 몸 추위(존 몸은 밖에서 추위 걸음이 없어 지난밤 값을 지니고 들어옴)
const WARM = process.env.T2070_WARM != null ? +process.env.T2070_WARM : null, RMUL = +(process.env.T2070_RMUL || 1);
let LIT = () => false;
const FMAP = process.env.T2082_FMAP ? JSON.parse(require('fs').readFileSync(process.env.T2082_FMAP, 'utf8')) : null;   // T2082 덧: {econ 날: 화덕 세기 f} — 없는 날 = 1
const PLAYER = process.env.T2100_PLAYER === '1';   // ★[T2100] 덧: 플레이어 몸 ctx
function FF(t) { if (FMAP) { const f = FMAP[Math.floor(t)]; return f == null ? 1 : Math.min(1, f); } return LIT(t) ? 1 : 0; }
function step(p, t, who) {
  const ph = t - Math.floor(t), night = ph >= 0.5;   // 18:00 ~ 06:00
  const ctx = { day: Math.floor(t), dayT: t, dayPh: ph, night, elevKm: 0, warmth: WARM != null ? WARM : (who === 'nude' ? 0 : 30), windExposure: wxAt(Math.floor(t)), cover: 0,
    villageShelter: SH, nearFire: false, indoor: true, ...(PLAYER ? (FF(t) > 0 ? { fireF: FF(t) } : null) : { fireF: FF(t), villageFuelF: FF(t) }) };   // ★[T2100] 플레이어 = 존 _bodyTick 꼴(마을 땔감 칸 없음 · 불 몫은 타는 불이 있을 때만)
  B.coldStep(p, 1, ctx); B.hpDebtStep(p, 1);
  const n = B.takeHpDamage(p); p.hp -= n;
  if (who !== 'vil' && who !== 'vilout' && p.hp > 0 && p.hp < 100) { const rm = B.recoverMult(p), ex = B.extremeHpRate(p).rate; if (rm > 0 && ex <= 0) p.hp = Math.min(100, p.hp + 2 * 1 * 5 * rm); }
  return n;
}
function nightMinC(d) { let m = Infinity; for (let k = 0; k <= 100; k++) { const ph = 0.5 + k * 0.005; const c = W.tempAtT(d + ph, 0, ph % 1); if (c < m) m = c; } return m; }
if (MODE === 'night') {
  const D = +process.argv[4], who = process.argv[5] || 'nude', p = mk(); let hpMin = 100, dead = null;
  const tr = []; for (let s = 0; s < 720; s++) { const t = D + 0.5 + s / 1440; step(p, t, who); if (process.env.T2105_TRACE && s % 120 === 119) tr.push([+t.toFixed(3), +p.body.cold.toFixed(3), Math.round(p.hp)]); if (p.hp < hpMin) hpMin = Math.max(0, p.hp); if (p.hp <= 0 && dead == null) dead = s; }
  if (tr.length) console.log(JSON.stringify(tr));
  console.log(JSON.stringify({ S: process.env.T1958_COLD_SHELTER, D, sh: SH, wx: +wxAt(D).toFixed(4), minC: +nightMinC(D).toFixed(2), hpMin: Math.round(hpMin), morning: Math.max(0, Math.round(p.hp)), dead }));
} else if (MODE === 'night2') {   // night2 <S> <dayT 시작> <dayPh 시작> <걸음> [who] — 존처럼 기온 날(econ dayT)과 낮밤 위상(현지 dayPh)을 따로 굴림(1 걸음 = 1/1440 날)
  const T0 = +process.argv[4], P0 = +process.argv[5], NS = +process.argv[6], who = process.argv[7] || 'vil', p = mk(); let hpMin = 100, dead = null, minC = 99;
  if (process.env.T2074_PRE) {   // 앞 걸음 't,ph,n' — 그 몸이 이 밤 앞에 집 안에서 밟은 걸음(밖에 있는 동안은 추위가 얼어 그대로 — 존 _t1518NpcCold 밖 = 걸음 0)
    const [pt, pp, pn] = process.env.T2074_PRE.split(',').map(Number);
    for (let s = 0; s < pn; s++) { const t = pt + s / 1440, ph = (pp + s / 1440) % 1; B.coldStep(p, 1, { day: Math.floor(t), dayT: t, dayPh: ph, night: ph >= 0.5, elevKm: 0, warmth: 0, windExposure: 0, cover: 0, villageShelter: SH, nearFire: false, fireF: 0, indoor: true, villageFuelF: 0 }); B.hpDebtStep(p, 1); p.hp -= B.takeHpDamage(p); }
  }
  const c0 = +B.ensure(p).cold.toFixed(3), hpPre = p.hp;
  for (let s = 0; s < NS; s++) { const t = T0 + s / 1440, ph = (P0 + s / 1440) % 1;
    const ctx = PLAYER   // ★[T2105] 플레이어 = 존 `_bodyTick` 꼴: 밤 깃발은 세계 해 몫(`isNight` · dayT 의 몫 > dayPhaseRatio) · 기온 위상은 현지 `dayPh` · 마을 땔감 칸 없음 · 불 몫 없음
      ? { day: Math.floor(t), dayT: t, dayPh: ph, night: (t - Math.floor(t)) > require(path.join(ROOT, 'server/zone-config')).WORLD.dayPhaseRatio, elevKm: 0, warmth: WARM != null ? WARM : (who === 'nude' ? 0 : 30), windExposure: wxAt(Math.floor(t - DSH)), cover: 0, villageShelter: SH, nearFire: false, indoor: true }
      : { day: Math.floor(t), dayT: t, dayPh: ph, night: ph >= 0.5, elevKm: 0, warmth: WARM != null ? WARM : (who === 'nude' ? 0 : 30), windExposure: wxAt(Math.floor(t - DSH)), cover: 0, villageShelter: SH, nearFire: false, fireF: 0, indoor: true, villageFuelF: 0 };
    B.coldStep(p, 1, ctx); B.hpDebtStep(p, 1); p.hp -= B.takeHpDamage(p);
    if (PLAYER && p.hp > 0 && p.hp < 100) { const rm = B.recoverMult(p), ex = B.extremeHpRate(p).rate; if (rm > 0 && ex <= 0) p.hp = Math.min(100, p.hp + 2 * 1 * 5 * rm); }   // 플레이어 회복 = night 모드와 같은 줄
    { const c = W.tempAtT(t, 0, ph); if (c < minC) minC = c; }
    if (p.hp < hpMin) hpMin = Math.max(0, p.hp); if (p.hp <= 0 && dead == null) dead = s; }
  console.log(JSON.stringify({ S: process.env.T1958_COLD_SHELTER, T0, P0, NS, c0, hpPre: Math.round(hpPre), sh: SH, wx: +wxAt(Math.floor(T0 - DSH)).toFixed(4), minC: +minC.toFixed(2), hpMin: Math.round(hpMin), morning: Math.max(0, Math.round(p.hp)), dead }));
} else if (MODE === 'winter') {
  const Y = +process.argv[4], who = process.argv[5];
  let d0 = 0; while (!(C.dateOf(d0).year === Y && C.dateOf(d0).month === 11 && C.dateOf(d0).dom === 1)) d0++;
  let d1 = d0; while (!(C.dateOf(d1).year === Y + 1 && C.dateOf(d1).month === 4 && C.dateOf(d1).dom === 1)) d1++;
  const SP = +(process.env.T2070_SPELL || 0);
  if (SP > 0) { let cd = d0, cm = Infinity; for (let d = d0; d < d1; d++) { const m = nightMinC(d); if (m < cm) { cm = m; cd = d; } }
    const a = cd - Math.floor((SP - 1) / 2), b = a + SP;   // 밤 d = d+0.5 ~ d+1.0 · 불 꺼짐 = 그 밤들의 18:00 ~ 다음 18:00
    LIT = (t) => { const k = (t - Math.floor(t)) >= 0.5 ? Math.floor(t) : Math.floor(t) - 1; return !(k >= a && k < b); }; }
  if (process.env.T2070_DARK) { const K = new Set(process.env.T2070_DARK.split(',').map(Number)); LIT = (t) => { const k = (t - Math.floor(t)) >= 0.5 ? Math.floor(t) : Math.floor(t) - 1; return !K.has(k); }; }   // 불 꺼진 밤 날 목록(그 저녁 날)
  if (process.env.T2082_DARKD) { const K = new Set(process.env.T2082_DARKD.split(',').map(Number)); LIT = (t) => !K.has(Math.floor(t)); }
  const p = mk(); let hpMin = 100, hpMinAt = null, dead = null; const hurt = new Set();
  for (let s = 0; s < (d1 - d0) * 1440; s++) {
    const t = d0 + 0.5 + s / 1440, ph = t - Math.floor(t);
    if (who === 'vilout' && ph < 0.5) continue;   // 마을 사람은 낮에 밖(존: 밖 = 추위 걸음 0 · 추위가 얼어 그대로) · 18:00 ~ 06:00 만 집 안
    const n = step(p, t, who);
    if (n > 0) hurt.add(ph >= 0.5 ? Math.floor(t) : Math.floor(t) - 1);   // 깎인 걸음이 든 밤(18:00 ~ 다음 18:00 을 그 저녁 날로)
    if ((who === 'vil' || who === 'vilout') && Math.abs(ph - 0.75) < 0.5 / 1440 && p.hp > 0 && p.hp < 100) p.hp = Math.min(100, p.hp + (p.hp < 60 ? 18 : 6) * RMUL);   // 자정 하루치(econ NPC_HP_DAY 요양 18 · 근무 6)
    if (p.hp < hpMin) { hpMin = p.hp; hpMinAt = Math.floor(t); }
    if (p.hp <= 0) { dead = Math.floor(t); break; }
  }
  const hurtN = hurt.size;
  const dd = dead != null ? C.dateOf(dead) : null, dm = hpMinAt != null ? C.dateOf(hpMinAt) : null;
  console.log(JSON.stringify({ S: process.env.T1958_COLD_SHELTER, Y, who, hurtNights: hurtN, hpMin: Math.max(0, Math.round(hpMin)), hpMinAt: dm ? `${dm.month}-${dm.dom}` : null, dead: dd ? `${dd.year}-${dd.month}-${dd.dom}` : null }));
}
