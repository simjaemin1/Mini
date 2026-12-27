#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · 만질 때 도는 긴 판 · T2360)
// @bait 2
// =============================================================================
// scripts/e2e-first30.js — **새 손님이 첫 30분 안에 첫 밥을 먹는다** — 네 철 통과 · 실패 자 (T2360 · 실클라 · 실제 시계)
//
// ★왜: 옛 `e2e-first30`(T511)은 표만 내고 늘 rc 0 이었고 그 손은 낚시를 몰라, 철 밖 첫 밥이 낚시가 된 뒤(land1203)로는 늘 "못 먹음"이었다.
//   새 손님 첫 밥은 손으로 띄우는 60분 손님 판(T2346 guest46)만 쟀다 — 첫 밥 길이 막혀도 자동으로 빨강이 되는 자가 없었다.
// ★재는 것(철마다 세계 하나 · 어촌1 · 손님 하나):
//   ① 30분 안에 첫 밥(서버가 "먹었습니다(허기 +n)"라 말함 · n ≥ 1)  ② 허기 0 에 안 닿음  ③ 쓰러지지 않음
//   끝에 미끼 ㉠: 낚시 길을 "보이는가"로 가르던 옛 줄(T2346 앞)을 실은 클라의 가을 → 8.2분(가을 지금 값의 두 배) 안에 첫 밥도 낚싯줄 던짐도 없음.
//     ★[T2380] 옛 판정 "30분까지 한 끼도 없음"은 T2358 뒤로 운이 됐다: 칸이 광맥의 쪽 · 걸음을 말하자(`onbVeinStep`) 심은 손님이 마을 서쪽이 아니라 동쪽 광맥에서 배고파지고,
//       거기서 "조금 걸어" 동쪽으로 가다 물 건너던 버섯밭에 곧게 닿기도 한다(금 광맥 1/4 · 구리를 먼저 권한 T2366 뒤 4/4 · 17.7 ~ 18.7분). 결함은 그대로고 선 자리만 달라졌다.
//       옛 결함이 하는 일은 "낚시로 안 이끎"이므로 그것을 바로 잰다(`noFishing`).
//       심은 손님은 배고픔 2단계(허기 약 26 · 11분)까지 먹을 것 말이 아예 안 서므로 8.2분 안에는 어디에 서 있든 못 먹는다. 안 심은 손님은 3분 안팎에 던진다.
//       가을 본판도 함께 돌았으면 그 판은 거꾸로여야 초록이다 — 옛 결함이 딴 꼴로 다시 들어와 본판이 안 던지면 이 줄이 빨강(①은 17.7분이라 초록으로 샌다).
//     ★[T2383] 미끼 ㉡: 가방에 먹을 것이 있으면 배고픔 1단계부터 먹기를 말하는 줄(`onbBagEat`)을 뺀 클라의 여름 → 여름 지금 값의 두 배 안에 첫 밥 없음(가방에는 먹을 것이 있다).
// ★손 = 「지금 할 일」 칸 맨 위 글이 시키는 것만 하는 새 손님(T2346 guest46 의 손에서 이 자가 안 쓰는 적기 · 갈래를 뺀 것):
//   단추 · [E] · [I] · [K] · [J] · [C] · [Shift N/B/K/F] 는 진짜 키 · 마우스. 낚시는 찌가 화면에 잠긴 것을 보고 250 ~ 400 ms 뒤에 챈다(사람 손).
//   ⚠걸음은 진짜 WASD 가 아니라 `teleport_debug` 를 초당 64 px 몫으로 나눠 부른 것이다 — 막힌 데서는 옆으로 비키고, 아홉 쪽이 다 막히면 288 px 까지 건넌다
//     (사람이 다리 · 여울을 찾아 도는 몫 대신 · 건넌 수를 찍는다). 걷기 자체(충돌 · 갇힘)는 이 자가 안 잰다.
//   음식 · 재료를 주지 않는다(`__e2e_give` 0). 도적 · 짐승은 끈다(손님 판과 같다).
// ★세계 — 봄 = 빈 DB(3월 1일 · 처음 여는 세계) · 여름 · 가을 · 겨울 = 그 철까지 산 세계(손님 판이 쓰던 날 100 · 240 · 319 · 부탁과 마을 화덕이 있다).
//   산 세계는 저장소에 없다(하나 약 100 MB) — `T2360_WORLDS`(기본 `/mnt/project-files/worlds/first30` · `<철>.db.gz` 또는 `.db`)에서 읽는다.
//   없으면 그 철의 날에 빈 DB 로 돌고 "빈 세계"라 적는다: 통과 · 실패는 그대로 나지만, 빈 세계 새 손님은 부탁이 없어 모닥불 곁에서 13분을 보낸 뒤에야 낚으러 가서
//   첫 밥이 늦고(약 14분) **미끼 ㉠ 을 못 문다**(T2360 에서 잼 — 물 건너 버섯밭이 보이는 마을 한복판에 안 선다) ⇒ 그때는 미끼를 유보(RC 75)로 끝낸다.
//   날은 `lib-epoch-pin` 으로 못 박고(오전 11시 반쯤 도착) 철은 정본 `events.seasonOf` 로 확인한다.
// ★가을의 이웃 손님(임업1 · 서 있기만 함): 존은 청크가 깨어날 때 자연물을 **온 존의 손님에게** 보내고(`zone.js` resources_spawn) 칸은 받은 것을 거리 없이 "보이는" 것으로 친다.
//   그래서 딴 마을에 손님이 하나만 있어도 어촌1 손님의 칸이 천 걸음 밖 버섯밭을 "보인다"고 읽는다 — T2343 의 어촌1 34분이 그것이다(둘레 96걸음 안에는 버섯밭이 없다).
//   혼자 들어온 판은 T2346 앞 코드로도 4.4분에 먹어 미끼가 안 선다. 존이 먼 자연물을 안 보내게 고치면 미끼 ㉠ 도 다시 세워야 한다(미끼 줄이 빨강으로 알린다).
// ★기계: 낚시 찌 창이 1초 안팎이라 상자가 붐비면 놓친다 — **홀로** 돌린다. 고정 포트(3010 · 3020)라 둘을 나란히 못 돌린다.
//
// 실행: node scripts/e2e-first30.js                        네 철 30분씩 + 가을 · 여름 미끼 9분씩(약 2시간 35분)
//        T2360_SHORT=1 node scripts/e2e-first30.js          철마다 첫 밥에서 그침(② ③ 은 그때까지만 봄) + 미끼
//        … --season spring|summer|autumn|winter[,…]         그 철만 · `--no-bait` 미끼 뺌 · `--bait-only` 미끼만
//        … --cap <분> · --out <dir>(판 기록 JSON · 끝 그림 · 서버 로그)
// 언제: 첫 밥 길을 만졌을 때 — 칸(`onbBodyPlan` · `onbFishLadder` · `onbSelfFoodPlan` · `onbFoodCutNote` · `onbCookWorth` · `onbFishWater` · `onbReachTake`) · 낚시(`fish_cast`) · 먹기.
// =============================================================================
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const FX = require('./fixture-clock');
const LB = require('./lib-bait');
const LT = require('./lib-tmp');
const ROOT = path.join(__dirname, '..');
const C = require(path.join(ROOT, 'server', 'zone-config'));
const Ev = require(path.join(ROOT, 'server', 'events'));

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const CPORT = 3010, ZPORT = 3020;
const SHORT = process.env.T2360_SHORT === '1';
const CAP_MIN = +val('--cap', '30');
const WORLDS = process.env.T2360_WORLDS || '/mnt/project-files/worlds/first30';
const OUT = val('--out', null);
const DAYMS = C.WORLD.dayLengthMs, HZ = C.ZONES.hanbando;
const VIL = { id: 5, name: '어촌1', cx: 1296, cy: 2361 };   // 존이 뜬 뒤 `/startinfo` 와 맞댄다
const MATE = { id: 10, name: '임업1', cx: 891, cy: 3516 };       // 가을에 함께 들어와 서 있기만 하는 이웃 손님(머리 주석)
const ARRIVE = 0.22;                                          // 마을 현지 하루 몫 — 손님 판과 같은 오전
//   철마다 도착하는 날(econ 날) · 지금 값(분 · T2360 첫 세 판의 가장 늦은 첫 밥 · ★[T2383] 여름은 가방 먹기 줄 뒤 · 앞 13.3 · ★[T2392] 봄은 네 판이 2.9 ~ 3.1 이라 새 수 · 앞 14.8) — 두 배를 넘으면 빨강은 아니고 ⚠ 한 줄
const SEASONS = {
  spring: { ko: '봄', day: 0, lived: false, now: 3.1 },
  summer: { ko: '여름', day: 100, lived: true, now: 2.0 },
  autumn: { ko: '가을', day: 240, lived: true, mate: MATE, now: 4.1 },
  winter: { ko: '겨울', day: 319, lived: true, now: 3.7 },
};
const PICK = val('--season', Object.keys(SEASONS).join(',')).split(',');
if (PICK.some((s) => !SEASONS[s]) || !(CAP_MIN > 0)) { console.error('인자 오류 — --season spring|summer|autumn|winter[,…]'); process.exit(2); }

const lateMin = (s) => 2 * SEASONS[s].now;   // "늦었다" — 본판에서는 ⚠ 한 줄 · 미끼에서는 판정 창
//   [T2380] 미끼의 자 — 그 창 안에 먹지도, 낚싯줄을 던지지도 않았다(던졌는데 못 낚은 운은 안 걸린다)
const noFishing = (R, m) => !(R.meal && R.meal.sec <= m * 60) && !R.acts.some(([sec, a]) => sec <= m * 60 && a.startsWith('낚시'));

const worldOf = (s) => SEASONS[s].lived ? ['.db.gz', '.db'].map((x) => path.join(WORLDS, s + x)).find((f) => fs.existsSync(f)) || null : null;
const worldTxt = (s) => worldOf(s) ? '산 세계' : SEASONS[s].lived ? `★빈 세계(산 세계 파일 없음 — ${WORLDS})` : '빈 세계';

// 미끼 ㉠ — T2346 앞 줄: 물 건너 것이라도 먹을 것이 "보이면" 낚시 길을 안 세운다
const LOBBY = fs.readFileSync(path.join(ROOT, 'public', 'client', '70-lobby.js'), 'utf8');
//   ★[T2365] 먹을 것 칸이 화면에 그려지는 것만 보게 되어(`ONB_VIEW`) 먼 버섯밭이 더는 "보이지" 않는다 — 옛 결함을 되살리려면 그 거르기도 함께 뺀다(두 자리)
const BAIT0 = LB.swap(LOBBY, 'if (RF && !RF.ok) { const fl = onbFishLadder(I, K, at);', 'if (RF && !RF.ok && !r) { const fl = onbFishLadder(I, K, at);');
const BAIT1 = LB.swap(BAIT0.src, 'const ONB_VIEW = { view: true };', 'const ONB_VIEW = {};');
const BAIT = { n: BAIT0.n === 1 && BAIT1.n === 1 ? 1 : 0, src: BAIT1.src };

// 미끼 ㉡ — ★[T2383] 가방에 먹을 것이 있으면 배고픔 1단계부터 먹기를 말하는 줄을 뺀 클라: 여름 손님은 베리를 든 채 2단계(허기 26 · 13분)까지 안 먹는다
const BAIT_EAT = LB.swap(LOBBY, 'const ep = onbBagEat(I, K);', 'const ep = null;');
const BAITS = { autumn: BAIT, summer: BAIT_EAT };

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); return !!c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const min = (sec) => (sec / 60).toFixed(1);
const procs = new Set();
function boot(file, env, log) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  if (log) { const w = fs.createWriteStream(log); p.stdout.pipe(w); p.stderr.pipe(w); } else { p.stdout.on('data', () => {}); p.stderr.on('data', () => {}); }
  procs.add(p); p.on('exit', () => procs.delete(p));
  return p;
}
async function down() {
  const ps = [...procs];
  await Promise.all(ps.map((p) => new Promise((r) => { p.once('exit', r); try { p.kill('SIGKILL'); } catch (e) { r(); } })));
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });

// ── 판 하나 — 세계를 띄우고 손님 하나를 들인다 ─────────────────────────────────
async function run(season, bait) {
  const day = SEASONS[season].day, base = worldOf(season), name = season + (bait ? '-bait' : '');
  const dir = OUT ? path.join(OUT, name) : null; if (dir) fs.mkdirSync(dir, { recursive: true });
  const R = { season, day, lived: !!base, bait: !!bait, sec: 0, meal: null, eats: [], zero: null, downs: [], low: null, bag: null, segs: [], acts: [], casts: [], errs: [], hops: 0, stuck: 0, err: null };
  const refX = HZ.worldOffsetX + VIL.cx * 32 + 16, midX = HZ.worldOffsetX + HZ.zoneWidth / 2, now = Date.now();
  const shift = Math.round((((ARRIVE - C.localPhase(refX, now)) % 1) + 1) % 1 * DAYMS);
  const epoch = Math.round(now + shift - (day + C.localPhase(midX, now + shift)) * DAYMS);
  const pin = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} -r ${path.join(__dirname, 'lib-epoch-pin.js')}`.trim() };
  const cdb = LT.file('t2360', '.db'), zdb = LT.file('t2360', '.db');
  if (base) fs.writeFileSync(zdb, base.endsWith('.gz') ? require('zlib').gunzipSync(fs.readFileSync(base)) : fs.readFileSync(base));
  let browser = null;
  try {
    const cen = boot('central.js', Object.assign({ PORT: String(CPORT), DB_PATH: cdb, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, pin), dir && path.join(dir, 'central.log'));
    const zon = boot('zone.js', Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: zdb, CENTRAL_URL: `http://localhost:${CPORT}`,
      ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: String(DAYMS), T1517_WAR_SNAP: '0' }, pin), dir && path.join(dir, 'zone.log'));
    const a = await FB.waitUp(cen, /central server up on/, { name: 'central' }), b = await FB.waitUp(zon, /zone server up on/, { name: 'zone', capMs: 400000 });
    if (!a.ok || !b.ok) throw new Error(`기동 실패 — ${a.ok ? b.why : a.why}`);
    browser = await require('playwright').chromium.launch({ headless: true, args: ['--mute-audio'] });
    await guest(browser, R, { shift, dir, bait });
  } catch (e) { R.err = String((e && e.message) || e).slice(0, 300); }
  if (browser) await browser.close().catch(() => {});
  await down();
  if (dir) fs.writeFileSync(path.join(dir, 'run.json'), JSON.stringify(R, null, 1));
  return R;
}

// 시작 화면에서 마을을 고르고 들어간다
async function enter(pg, V, name) {
  await pg.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
  await sleep(2500); await pg.fill('#name', name);
  let picked = null;
  for (let k = 0; k < 120 && !picked; k++) {   // 도착 자리는 존이 배경으로 한 마을씩 굽는다
    const j = await fetch(`http://localhost:${ZPORT}/startinfo`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()).catch(() => null);
    const v = j && (j.villages || []).find((x) => x.vid === V.id);
    if (v && (v.name !== V.name || v.cx !== V.cx || v.cy !== V.cy)) throw new Error(`마을 ${V.id} 이 ${V.name} 이 아니다 — ${v.name} ${v.cx},${v.cy}`);
    if (v && await pg.evaluate((id) => { if (typeof onbSelect !== 'function') return false; onbSelect(id); return onbStartVid === id; }, V.id).catch(() => false)) picked = v;
    else await sleep(500);
  }
  if (!picked) throw new Error(`${V.name} 을 고르지 못했다`);
  await pg.click('#enter');
  const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error(`입장 실패 — ${V.name}`);
}

// ── 손님 ──────────────────────────────────────────────────────────────────────
async function guest(browser, R, { shift, dir, bait }) {
  const pg = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  pg.on('pageerror', (e) => R.errs.push(String(e.message).slice(0, 160)));
  pg.on('dialog', (d) => d.accept().catch(() => {}));
  if (bait) await pg.route('**/client/70-lobby.js*', (r) => { R.baitServed = (R.baitServed || 0) + 1; return r.fulfill({ contentType: 'application/javascript; charset=utf-8', body: BAITS[R.season].src }); });
  await enter(pg, VIL, 'first30');
  await pg.evaluate(({ shift }) => {
    window.__N = [];
    const o = showNotice; showNotice = function (t) { try { window.__N.push(String(t)); } catch (e) {} return o.apply(this, arguments); };
    window.__off = () => { const c = conns.get(primaryZoneId); return { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }; };
    window.__me = () => ({ x: myAbsPredicted.x, y: myAbsPredicted.y, off: window.__off() });
    //   칸 글의 쪽 낱말 → 각(클라가 그 낱말을 만드는 그 함수에게 32 쪽을 묻는다)
    window.__ang = (dw) => { try { const W = onbNextInputs().words; for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (W(Math.cos(a), Math.sin(a)) === dw) return a; } } catch (e) {} return null; };
    window.__clientAt = (x, y) => { const s = window.__w2s(x, y), rc = document.getElementById('canvas').getBoundingClientRect(); return { x: rc.left + s.px * rc.width / cvW(), y: rc.top + s.py * rc.height / cvH() }; };
    //   찌 — 서버가 "물었다"고 하고 **잠긴 찌(반지름 4.5)가 화면에 그려진 뒤** 250 ~ 400 ms 에 챈다
    const F = window.__F = { cur: null, bites: [] }, h0 = handleMessage;
    handleMessage = function (z, m, c) {
      const q = F.cur;
      if (m && m.type === 'fish_state') {
        if (m.state === 'wait') { if (q && !q.res) q.res = '놓침'; F.cur = null; }
        else if (m.state === 'bite') F.bites.push(F.cur = { at: m.biteAt - shift, win: m.windowMs });
      } else if (m && m.type === 'fish_catch' && q) q.res = '낚음';
      else if (m && m.type === 'notice' && q && !q.res && /놓쳤습니다|빈 바늘/.test(String(m.text || ''))) q.res = '놓침';
      return h0.apply(this, arguments);
    };
    const key = () => { const k = { key: 'F', code: 'KeyF', shiftKey: true, bubbles: true, cancelable: true }; window.dispatchEvent(new KeyboardEvent('keydown', k)); window.dispatchEvent(new KeyboardEvent('keyup', k)); };
    const mc = new MessageChannel();
    mc.port1.onmessage = () => { const q = F.cur; if (!q || q.seen != null) return; q.seen = Date.now() - q.at; setTimeout(() => { if (F.cur === q && !q.res) key(); }, 250 + Math.random() * 150); };
    const a0 = CanvasRenderingContext2D.prototype.arc;
    CanvasRenderingContext2D.prototype.arc = function (x, y, r) { const q = F.cur; if (r === 4.5 && q && !q.drawn) { q.drawn = 1; mc.port2.postMessage(0); } return a0.apply(this, arguments); };
  }, { shift });

  if (SEASONS[R.season].mate) {   // 이웃은 이 손님 뒤에 들어온다 — 이웃 둘레가 깨어나며 온 존에 보내는 자연물을 이 손님도 받게
    const p2 = await (await browser.newContext({ viewport: { width: 640, height: 480 } })).newPage();
    p2.on('dialog', (d) => d.accept().catch(() => {}));
    await enter(p2, SEASONS[R.season].mate, 'first30b');
    await sleep(3000);
    R.farPatch = await pg.evaluate(() => { const c = conns.get(primaryZoneId), me = window.__me(); let n = 0, d = Infinity; for (const r of c.resources.values()) if (r && r.type === 'mushroom_patch' && r.hp > 0 && !r.wsOff) { n++; d = Math.min(d, Math.hypot(me.off.x + r.x - me.x, me.off.y + r.y - me.y)); } return n ? { n, cells: Math.round(d / 32) } : null; }).catch(() => null);
  }
  const look = () => pg.evaluate(() => {
    let p = null; try { p = onbNextPlan(onbNextInputs()); } catch (e) {}
    const g = window.__getGauges ? window.__getGauges() : {}, bt = document.getElementById('onbNextBtn'), dp = document.getElementById('downPanel');
    return { me: window.__me(), sky: gameTimeString(), hunger: g.hunger, thirst: g.thirst, hp: typeof myHp !== 'undefined' ? Math.round(myHp) : null, notices: window.__N.splice(0),
      plan: p ? { item: p.item, target: p.target || null, guide: (p.guide || []).map((x) => (x && x.k != null) ? `[${x.k}]` : String(x)).join('') } : null,
      food: (() => { try { const I = onbNextInputs(), b = I.bag || {}, F = I.foodFx || {}; return Object.keys(b).filter((k) => b[k] >= 1 && F[k] && Math.round(+F[k].hunger || 0) >= 1 && !(F[k].hpDelta < 0) && onbFresh(I, k)).map((k) => `${I.itemKo(k)} ${b[k]}`).join(' · '); } catch (e) { return ''; } })(),
      btn: bt && !bt.classList.contains('hidden') ? bt.textContent.trim() : null, down: !!(dp && !dp.classList.contains('hidden')) };
  });
  const press = async (k) => { const sh = k.startsWith('Shift '); if (sh) await pg.keyboard.down('Shift'); await pg.keyboard.press(sh ? k.slice(6) : k); if (sh) await pg.keyboard.up('Shift'); };
  const holdE = async () => { await pg.keyboard.down('e'); await sleep(3000); await pg.keyboard.up('e'); };
  const ang = (dw) => pg.evaluate((x) => window.__ang(x), dw).catch(() => null);
  //   한 걸음 몫 — 64 px/초 × dt · 안 되면 32 px · 288 px(물 건넘) 차례로 아홉 쪽
  const walkTo = async (x, y, dt) => {
    const me = await pg.evaluate(() => window.__me()), d = Math.hypot(x - me.x, y - me.y); if (d < 8) return 0;
    const a0 = Math.atan2(y - me.y, x - me.x);
    for (const go of [Math.min(d, 64 * dt), Math.min(d, 32), Math.min(d, 288)]) for (const da of [0, 30, -30, 60, -60, 90, -90, 120, -120]) {
      const a = a0 + da * Math.PI / 180;
      await pg.evaluate((m) => window.__sendPrimary(m), { type: 'teleport_debug', x: me.x + Math.cos(a) * go - me.off.x, y: me.y + Math.sin(a) * go - me.off.y }); await sleep(350);
      const m2 = await pg.evaluate(() => window.__me());
      if (Math.hypot(m2.x - me.x, m2.y - me.y) > 4) { if (go > 64 * dt + 1 && go > 32) R.hops++; return Math.hypot(x - m2.x, y - m2.y); }
    }
    R.stuck++; return d;
  };
  const step = (L, a, px) => walkTo(L.me.x + Math.cos(a) * px, L.me.y + Math.sin(a) * px, 2.5);

  const capMin = bait ? lateMin(R.season) + 0.5 : CAP_MIN;   // 미끼는 판정 창까지만 본다
  const t0 = Date.now(), T = { n: 0, c: 0, b: 0, g: -1e9, mv: 0 };   // 되풀이 누름 사이(키마다)
  let L = null, seg = null, lastAct = 0, wander = 0, waitKey = null, waitFrom = 0, downAt = 0, downSt = 0, lastSay = 0;
  //   칸 글 하나 → 한 수(손님 판 guest46 의 차례 그대로 · 위에서 먼저 맞는 것 하나)
  async function act(now, key) {
    const P = L.plan, G = P ? P.guide : ''; let m;
    if (!P) return null;
    const there = !P.target || Math.hypot(P.target.x - L.me.x, P.target.y - L.me.y) < 48;
    if (/조금 걸어 보십시오|물가를 찾으십시오|둘레에 .*없습니다/.test(G)) {   // 갈 데를 말 안 하는 글 — 사람은 잠깐 둘러본다(60초)
      if (waitKey !== key) { waitKey = key; waitFrom = now; }
      if (now - waitFrom < 60000) return '둘러봄';
    }
    if ((m = G.match(/— (.+?)으로 (\d+)걸음 옮기십시오/)) && now - T.mv > 5000) { T.mv = now; const a = await ang(m[1]); await step(L, a == null ? Math.random() * 2 * Math.PI : a, m[2] * 32); return `옮김 ${m[1]} ${m[2]}`; }   // [T2422]
    if ((m = G.match(/— (.+?)으로 한두 걸음 옮기십시오/)) && now - T.mv > 5000) { T.mv = now; const a = await ang(m[1]); await step(L, a == null ? Math.random() * 2 * Math.PI : a, 64); return `옮김 ${m[1]}`; }
    if (/\[0\] 키로 손을 비우/.test(G) && there) { await press('0'); await sleep(600); if (/비우고 누르십시오/.test(G)) await holdE(); return '0 손 비우기'; }
    if (L.btn) { await pg.click('#onbNextBtn', { timeout: 3000 }).catch(() => {}); return `단추 ${L.btn}`; }
    if (/\[E\]를 누르면 마실/.test(G) && !P.target && !/걸어서 닿는 /.test(G)) { await press('e'); return 'E 마시기'; }
    if ((m = G.match(/가방의 (.+?)[을를] 드십시오/))) {
      const nm = m[1].replace(/ \d+개$/, ''); await press('i'); await sleep(900);
      const r = await pg.evaluate((nm) => { const row = document.getElementById('invFoodRow'), sp = row && [...row.querySelectorAll('span')].find((s) => (s.innerText || '').indexOf(nm) >= 0); if (!sp) return false; sp.click(); return true; }, nm).catch(() => false);
      await sleep(500); await press('i'); return `가방 ${nm} ${r}`;
    }
    if ((m = G.match(/제작 창에서 (.+?)[을를] 만드십시오/)) && /\[K\]/.test(G)) {
      const open = await pg.evaluate(() => window.__getActiveSide()).catch(() => null) === 'craft'; if (!open) { await press('k'); await sleep(1100); }
      const r = await pg.evaluate(async (nm) => {   // 이름이 그 말로 시작하는 줄 먼저("도끼" ↔ "조잡한 돌도끼") · 없으면 갈래를 하나씩 연다
        const vis = (e) => !!(e && e.offsetParent) && document.getElementById('sidePanel').classList.contains('open');
        const find = () => { const rows = [...document.querySelectorAll('button[data-craft]')].filter(vis).map((b) => ({ b, n: (((b.closest('.craft-recipe') || b).querySelector('.cr-name') || {}).innerText || '').trim() }));
          const q = rows.find((x) => x.n.startsWith(nm) && !x.b.disabled) || rows.find((x) => x.n.startsWith(nm)) || rows.find((x) => x.n.indexOf(nm) >= 0); return q ? q.b : null; };
        let b = find(); if (!b) for (const c of [...document.querySelectorAll('[data-cat]')].filter(vis)) { c.click(); await new Promise((f) => setTimeout(f, 400)); b = find(); if (b) break; }
        if (!b) return false; b.click(); return true;
      }, m[1]).catch(() => false);
      await sleep(600); if (!open) await press('k'); return `제작 ${m[1]} ${r}`;
    }
    if (/[을를] 손에 들어야/.test(G) && /\[I\]/.test(G)) {
      const nm = P.item.replace(/ 손에 들기$/, ''); await press('i'); await sleep(1000);
      const r = await pg.evaluate((nm) => { const tr = [...document.querySelectorAll('tr[data-tool]')].find((t) => t.offsetParent && t.innerText.indexOf(nm) >= 0); if (!tr) return false; tr.click(); return true; }, nm).catch(() => false);
      await sleep(500); await press('i'); return `손에 들기 ${nm} ${r}`;
    }
    if (/\[J\] 키를 누르면 모닥불/.test(G)) { await press('j'); return 'J 모닥불'; }
    if (/\[C\] 키로 땅을 걸고/.test(G) && now - T.c > 30000) { T.c = now; await press('c'); return 'C 땅 걸기'; }
    if (/\[Shift N\]/.test(G) && there && now - T.n > 20000) { T.n = now; await press('Shift n'); return 'Shift N 납품'; }
    if (/\[Shift G\]/.test(G) && there && now - T.g > 300000) { T.g = now; await press('Shift g'); await sleep(1500); await press('Escape'); return 'Shift G 게시판'; }
    if ((m = G.match(/건축 판 \[Shift B\] 에서 (.+?)[을를] 고르십시오/)) && there && now - T.b > 8000) {
      T.b = now; await press('Shift b'); await sleep(1000);
      const at = await pg.evaluate(({ nm, t }) => { const b = [...document.querySelectorAll('#siteBuildList button')].find((x) => (x.textContent || '').trim() === nm); if (!b) return null; b.click(); const me = window.__me(), w = t || me; return window.__clientAt(w.x, w.y); }, { nm: m[1], t: P.target }).catch(() => null);
      await sleep(600); if (at) await pg.mouse.click(at.x, at.y); return `건축 판 ${m[1]} ${!!at}`;
    }
    if (/움집터를 누르십시오/.test(G) && there && now - T.b > 8000) {
      T.b = now; const at = await pg.evaluate(() => { const c = conns.get(primaryZoneId), who = (typeof myPlayerId !== 'undefined' && myPlayerId) || myUsername, off = window.__off();
        for (const b of c.buildings.values()) if (b && b.type === 'hut_site' && ((b.data && b.data.owner) || b.ownerId) === who) return window.__clientAt(off.x + b.x, off.y + b.y); return null; }).catch(() => null);
      if (at) await pg.mouse.click(at.x, at.y); return `움집터 누름 ${!!at}`;
    }
    if (/\[Shift F\] 키로 낚싯줄을 던지/.test(G) && !P.target) {   // 던지고 결과가 날 때까지 본다(챔은 페이지 안)
      const f0 = await pg.evaluate(() => ({ st: window.__fishState ? window.__fishState.state : null, n: __F.bites.length })).catch(() => ({ st: null, n: 0 }));
      if (!f0.st) await press('Shift f');
      const t = Date.now(); let r = null;
      while (Date.now() - t < 45000) { await sleep(400); r = await pg.evaluate((n) => ({ res: (__F.bites[n] && __F.bites[n].res) || null, st: window.__fishState ? window.__fishState.state : null }), f0.n).catch(() => null); if (r && (r.res || (!r.st && Date.now() - t > 3000))) break; }
      const res = (r && r.res) || '안 물음'; R.casts.push(res); return `낚시 ${res}`;
    }
    if ((m = G.match(/모닥불 창에서 (?:(.+?)의 만들기를|받기를) 누르/))) {
      const nm = m[1] || null, open = () => pg.evaluate(() => window.__getActiveSide() === 'facility' && document.getElementById('sidePanel').classList.contains('open')).catch(() => false);
      if (!(await open())) { await press('Shift k'); await sleep(1100); }
      const r = await pg.evaluate((nm) => { const b = [...document.querySelectorAll(nm ? '[data-fmake]' : '[data-fcollect]')].find((x) => x.offsetParent && !x.disabled && (!nm || (x.closest('.craft-recipe') || x.parentElement).innerText.indexOf(nm) >= 0)); if (!b) return false; b.click(); return true; }, nm).catch(() => false);
      return `${nm ? '굽기 ' + nm : '받기'} ${r}`;
    }
    if (!P.target && (m = G.match(/걸어서 닿는 [^.]*?[은는] ([^.]+?)으로 (?:돌아 )?(\d+)걸음입니다/))) {   // 서버 길 답 — 그 쪽으로 160 px 씩(답은 걸을 때마다 새로 온다)
      const a = await ang(m[1]), n = +m[2];
      if (n <= 1 && /\[E\] 키로/.test(G)) { if (a != null) await step(L, a, 32); await holdE(); return '한 칸 옮겨 E'; }
      if (a != null) await step(L, a, Math.min(160, n * 32)); return `길 답 ${m[1]} ${n}`;
    }
    if (P.target) { const rem = await walkTo(P.target.x, P.target.y, 2.5); if (rem < 44 && /\[E\] 키로/.test(G)) { await holdE(); return `E ${P.item}`; } return `걸음 ${P.item} ${Math.round(rem)}`; }
    if ((m = G.match(/땅 밖으로 (.+?)으로 조금 걸어/))) { await step(L, (await ang(m[1])) || 0, 300); return `땅 밖 ${m[1]}`; }
    if (/조금 걸어 보십시오|물가를 찾으십시오/.test(G)) { const rem = await step(L, wander * Math.PI / 4, 300); if (rem > 280) wander = (wander + 1) % 8; return `걷기 ${wander * 45}°`; }
    if (/\[E\] 키로/.test(G)) { await holdE(); return 'E(목표 없음)'; }
    return null;
  }

  while (Date.now() - t0 < capMin * 60000) {
    L = await look();
    const sec = R.sec = Math.round((Date.now() - t0) / 1000), now = Date.now();
    for (const n of L.notices) { const e = n.match(/^(.+?)을\(를\) 먹었습니다\(허기 \+(\d+(?:\.\d+)?)/); if (e) { R.eats.push([sec, e[1], +e[2]]); if (!R.meal && +e[2] >= 1) R.meal = { sec, what: e[1], n: +e[2] }; } }
    if (L.food && !R.bag) R.bag = { sec, what: L.food, hunger: L.hunger };   // [T2383] 가방에 성한 먹을 것이 처음 든 때
    if (typeof L.hunger === 'number') { if (!R.low || L.hunger < R.low.v) R.low = { v: L.hunger, sec }; if (L.hunger <= 0 && R.zero == null) R.zero = sec; }
    const key = L.plan ? `${L.plan.item}|${L.plan.guide.replace(/[0-9.]+/g, '#')}` : '(칸 없음)';
    if (!seg || seg.key !== key) R.segs.push(seg = { key, sec, sky: L.sky, item: L.plan ? L.plan.item : null, guide: L.plan ? L.plan.guide : null, hunger: L.hunger, thirst: L.thirst, hp: L.hp });
    if (sec - lastSay >= 300) { lastSay = sec; console.log(`    · ${min(sec)}분 ${L.sky} 허기 ${L.hunger} 갈증 ${L.thirst} 체력 ${L.hp} — ${L.plan ? L.plan.item : '칸 없음'}`); }
    if (SHORT && R.meal) break;
    if (L.down) {   // 쓰러짐 — 갈래 창 첫 단추(사람이 누르는 그대로)
      if (downSt === 0) { downSt = 1; downAt = now; R.downs.push(sec); } else if (downSt === 1 && now - downAt > 4000) { downSt = 2; await pg.click('#downOptions button', { timeout: 3000 }).catch(() => {}); }
      await sleep(1000); continue;
    }
    downSt = 0;
    if (now - lastAct > 2500) { lastAct = now; const a = await act(now, key); if (a) R.acts.push([sec, a]); }
    await sleep(700);
  }
  R.bites = await pg.evaluate(() => __F.bites.map((b) => ({ win: b.win, seen: b.seen, res: b.res || null }))).catch(() => []);
  R.last = L && { sky: L.sky, hunger: L.hunger, thirst: L.thirst, hp: L.hp, item: L.plan && L.plan.item, guide: L.plan && L.plan.guide };
  if (dir) await pg.screenshot({ path: path.join(dir, 'end.png'), timeout: 15000 }).catch(() => {});
}

//   가장 오래 머문 칸 셋 — 빨강이면 어디서 섰는지 첫눈에
function longest(R) {
  const by = new Map(); R.segs.forEach((s, i) => { const d = ((R.segs[i + 1] || { sec: R.sec }).sec - s.sec); by.set(s.item || '칸 없음', (by.get(s.item || '칸 없음') || 0) + d); });
  return [...by].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, d]) => `${k} ${min(d)}분`).join(' · ');
}
const mealTxt = (R) => R.meal ? `${min(R.meal.sec)}분 ${R.meal.what}(허기 +${R.meal.n})` : `${min(R.sec)}분까지 못 먹음 · 오래 선 칸: ${longest(R)}`;

(async () => {
  console.log(`\n=== T2360 새 손님 첫 30분 — ${VIL.name} · ${PICK.map((s) => SEASONS[s].ko).join(' · ')} · ${CAP_MIN}분${SHORT ? ' · 짧은 꼴(첫 밥에서 그침)' : ''} ===`);
  const sum = [];
  let fall = null, summer = null;   // 가을 · 여름 본판 — 미끼와 같은 자로 견준다
  if (!argv.includes('--bait-only')) for (const s of PICK) {
    const S = SEASONS[s], d = S.day;
    console.log(`\n[${S.ko}] 날 ${d} · ${worldTxt(s)}`);
    ok(Ev.seasonOf(d) === s, `${S.ko} — 날 ${d} 이 그 철이다(전제)`, Ev.seasonOf(d));
    const R = await run(s, false); if (s === 'autumn' && !R.err) fall = R; if (s === 'summer' && !R.err) summer = R;
    if (!ok(!R.err, `${S.ko} — 판이 끝까지 돌았다(전제)`, R.err || `${min(R.sec)}분`)) { sum.push(`${S.ko} 판 안 섬`); continue; }
    ok(!!R.meal && R.meal.sec <= CAP_MIN * 60, `★★${S.ko} — ${CAP_MIN}분 안에 첫 밥`, mealTxt(R));
    ok(R.zero == null, `★${S.ko} — 허기 0 에 안 닿음`, R.zero == null ? `가장 낮은 허기 ${R.low ? `${R.low.v}(${min(R.low.sec)}분)` : '?'}` : `${min(R.zero)}분에 0`);
    ok(R.downs.length === 0, `★${S.ko} — 쓰러지지 않음`, R.downs.length ? R.downs.map((x) => `${min(x)}분`).join(' · ') : `끝 체력 ${R.last && R.last.hp}`);
    ok(R.errs.length === 0, `${S.ko} — 클라 JS 예외 0`, R.errs.slice(0, 2).join(' | '));
    console.log(`    가방에 먹을 것이 처음 든 때 ${R.bag ? `${min(R.bag.sec)}분(${R.bag.what} · 허기 ${R.bag.hunger})` : '없음'}`);
    console.log(`    먹은 번 ${R.eats.length} · 낚음 ${R.casts.filter((x) => x === '낚음').length}/${R.casts.length} · 물 건넘 ${R.hops} · 막힘 ${R.stuck}${S.mate ? ` · 이 손님에게 실린 버섯밭 ${R.farPatch ? `${R.farPatch.n}곳(가까운 것 ${R.farPatch.cells}걸음)` : '없음'}` : ''}`);
    if (R.meal && S.now && R.lived === S.lived && R.meal.sec / 60 > lateMin(s)) console.log(`    ⚠ 첫 밥이 지금 값(${S.now}분)의 두 배를 넘었다 — 빨강은 아니지만 첫 밥 길이 느려졌는지 본다`);
    sum.push(`${S.ko} ${R.meal ? min(R.meal.sec) : '못 먹음'}`);
  }
  let held = false;
  if (PICK.includes('autumn') && !argv.includes('--no-bait')) {
    console.log('\n[미끼] 가을 — T2346 앞 줄');
    if (!worldOf('autumn')) { held = true; console.log(`  ⚠ 유보 — 가을 산 세계가 없어 미끼를 못 잰다(${WORLDS})`); }
    else {
      const R = await run('autumn', true);
      const m = lateMin('autumn'), cast = (r) => { const a = r.acts.find((x) => x[1].startsWith('낚시')); return a ? `첫 던짐 ${min(a[0])}분` : '던짐 없음'; };
      ok(BAIT.n === 1 && !R.err && R.baitServed >= 1 && R.sec >= m * 60 && noFishing(R, m) && !(fall && noFishing(fall, m)),
        `미끼 ㉠ 낚시 길을 "보이는가"로 가르던 옛 줄 → 가을 ${m.toFixed(1)}분 안에 첫 밥도 던짐도 없음`,
        `바꾼 자리 ${BAIT.n} · ${R.err || mealTxt(R)} · ${cast(R)}${fall ? ` ↔ 본판 ${fall.meal ? min(fall.meal.sec) + '분 첫 밥' : '못 먹음'} · ${cast(fall)}` : ''} · 실린 버섯밭 ${R.farPatch ? `${R.farPatch.n}곳(가까운 것 ${R.farPatch.cells}걸음)` : '없음'}`);
    }
  }
  if (PICK.includes('summer') && !argv.includes('--no-bait')) {
    console.log('\n[미끼] 여름 — 가방 먹기 줄(T2383)을 뺌');
    if (!worldOf('summer')) { held = true; console.log(`  ⚠ 유보 — 여름 산 세계가 없어 미끼를 못 잰다(${WORLDS})`); }
    else {
      const R = await run('summer', true), m = lateMin('summer'), late = (r) => !(r.meal && r.meal.sec <= m * 60);
      ok(BAIT_EAT.n === 1 && !R.err && R.baitServed >= 1 && R.sec >= m * 60 && late(R) && !!R.bag && R.bag.sec < m * 60 && !(summer && late(summer)),
        `미끼 ㉡ 가방 먹기 줄을 뺌 → 여름 ${m.toFixed(1)}분 안에 첫 밥 없음(가방에는 먹을 것이 있는데)`,
        `바꾼 자리 ${BAIT_EAT.n} · ${R.err || mealTxt(R)} · 가방에 처음 든 때 ${R.bag ? min(R.bag.sec) + '분' : '없음'}${summer ? ` ↔ 본판 ${summer.meal ? min(summer.meal.sec) + '분 첫 밥' : '못 먹음'}` : ''}`);
    }
  }
  console.log(`\n첫 밥(분): ${sum.join(' · ')}`);
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  process.exit(fail ? 1 : held ? require('./lib-wait-day').YUBO_RC : 0);
})().catch((e) => { console.error('E2E 예외:', e); process.exit(1); });
