#!/usr/bin/env node
// T2227 — T2209 guest60.js 사본 그대로(같은 판틀 · 뒤 판 둘)
// T2240 — T2227 guest60.js 사본 그대로(같은 판틀)
// ★[T2209] T2207 guest60.js 사본 + 새 칸 글 셋 따르기(낚시 [Shift F] 던지고 찌가 흔들리면 다시 · 모닥불 창(Shift K) 그 줄 「만들기」 · 다 되면 「받기」 · 씨앗 "X 심기" = 가방 우클릭 메뉴와 같은 한 통 plant) · R.catches · R.cooks · R.plants
// T2207 — T2173 guest30.js 사본 · 마을 사람 + 제 움집이 선 손님이 「지금 할 일」 칸 맨 위 글만 따라 실제 시계 60분(--cap 60) · 날 100 뜬 세계(live-d100b · 로컬 꼴 env).
//   덧붙인 것: ① 틀(frame) = 마을 한복판으로 옮김 · /가입 · 집터 값 쥐여 줌 → 영토 밖 빈 들 찾아 claim · 곡괭이 + 간이 움집 재료 쥐여 줌 → hut_start(small) · hut_advance — 건너뛴 걸음은 R.frame 에 적음
//   ② 분마다 한 줄(R.min): 칸 글 · 그 분에 한 것 · 가방 전부 · 몸 · 하늘.   ③ 존 env = 로컬 꼴(T577 아이 env · 몸 상한 없음) · 도적 · 짐승은 기본(켬).
// (옛 머리) (@regress 없음 — T2167 브라우저 판틀 · 제품 글자 0) 아무것도 모르는 새 손님이 「지금 할 일」 칸 맨 위 글만 따라 첫 30분(실제 시계)을 산다 — 네 손님이 한 세계에서 함께.
//   세계 = T2138 쉼터 백필 세계(`/tmp/t2138-base320sh.db` · 날 320) · 하루 24분(VILLAGE_DAY_MS=1440000 · T1517_WAR_SNAP=0) · lib-epoch-pin 으로 시각을 민다(T2163 guest.js 그대로).
//   틀이 하는 것 = 시작 마을 고르기 · 입장뿐(몸 값 · 자리 안 건드림). 쓰러지면 갈래 창 첫 단추(사람이 누르는 그대로)만.
//   손님 규칙(칸 맨 위 글이 시키는 것만):
//     단추가 보이면 누른다 · "[E]를 누르면 마실"(목표 없음) → E · "가방의 X를 드십시오" → I 가방 먹을 것 줄의 X
//     "제작 창에서 X를 만드십시오 … [K]" → K 제작 창 X 의 「제작」 · "X를 손에 들어야 … [I]" → I 가방 도구 줄 X · "[J] 키를 누르면 모닥불" → J
//     "[Shift N] 키로 납품" → 목표(마을)에 닿았으면 Shift+N(20초에 한 번) · "[Shift G] 키로 봅니다" → 5분에 한 번 열어 판 글을 적는다
//     "[C] 키로 땅을 걸고" → C(30초에 한 번) · 목표가 있으면 그 쪽으로 64 px/초 · 닿고 "[E] 키로"면 E 를 누르고 있는다 · 목표 없이 "[E] 키로"면 E
//     "땅 밖으로 <방위>으로" → 그 쪽 · "조금 걸어 보십시오" · "물가를 찾으십시오" · "둘레에 … 없습니다" · 칸 빔 → 그 자리에서 60초 기다리고(적음) 그 뒤 글이 걸으라면 걷는다
//   적는 것: 이정표(첫 물 · 첫 먹기 · 내 모닥불 · 첫 불 곁 · 첫 줍기 · 가입 권유 봄 · 가입 · 첫 부탁 봄 · 첫 부탁 채움 · 집터) 초 · 칸 글 구간(멈춘 자리) · 끝 몸 값 · 쓰러짐.
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const C = require(path.join(ROOT, 'server', 'zone-config'));
const argv = process.argv; const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CPORT = +arg('--cport', '3010'), ZPORT = +arg('--zport', '3020'),   // ⚠[T2289] 포트를 바꿔도 손님은 존 3020 에 붙는다(존 주소가 설정에 박힘) — 판 둘 나란히는 안 됨(농촌1 입장 실패 두 번 · 임업1 은 어촌2 판 세계에 들어감)
  _unused = 0, DAY = C.WORLD.dayLengthMs, D = +arg('--day', '100');   // [T2173 덧] 뜬 세계의 날
const HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const BASE = arg('--base', '/home/user/t2207w/ck/w.db');   // [T2173 덧] 부탁 있는 뜬 세계는 --base 로
const procs = [];
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
function boot(file, env, outdir) { const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const log = fs.createWriteStream(path.join(outdir, path.basename(file) + '.log')); p.stdout.pipe(log); p.stderr.pipe(log); procs.push(p); return p; }
const SUNSET = C.WORLD.dayPhaseRatio;

async function main() {
  const PH = arg('--phase', 'day'), OUTDIR = arg('--outdir', `/home/user/t2207-${PH}`), CAP = +arg('--cap', '60') * 60000;
  const GUESTS = arg('--guests', '농촌22').split(',');
  fs.mkdirSync(OUTDIR, { recursive: true });
  const VIL = JSON.parse(fs.readFileSync(path.join(__dirname, 'villages.json'), 'utf8'));
  const refV = VIL.find((v) => v.name === GUESTS[0]);
  const refX = HZ.worldOffsetX + refV.cx * 32 + 16;
  const now0 = Date.now(), want = PH === 'night' ? SUNSET + 0.06 : 0.22;
  const cur = C.localPhase(refX, now0); const shift = Math.round((((want - cur) % 1) + 1) % 1 * DAY);
  const nowS = now0 + shift, L0 = C.localPhase(XC, nowS), epoch = Math.round(nowS - (D + L0) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ` -r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}`).trim() };
  const TAG = arg('--tag', PH), ZDB = `/home/user/t2207w/zone-${TAG}.db`, CDB = `/home/user/t2207w/central-${TAG}.db`;   // [T2289] 판 둘 나란히(포트 · db 이름)
  for (const f of [ZDB, CDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  fs.copyFileSync(BASE, ZDB);
  const out = { phase: PH, shift, epoch, guests: [] };
  const c = boot(path.join(ROOT, 'server', 'central.js'), Object.assign({ PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN), OUTDIR);
  const z = boot(path.join(ROOT, 'server', 'zone.js'), Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', VILLAGE_NPC_CAP: 'Infinity', VILLAGE_CARAVAN_MAX: '0',
    T315_MAPBEDS: '1', T627_TRIP_DAY: '1', T696_WAL: '0', T941_BATTLE_DAY: '1', T1013_BAND_DAY: '1', T990_ECON_DAY: '1', T640_BOOT_SLICE: '0' }, PIN), OUTDIR);
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const lp = () => C.localPhase(refX, Date.now() + shift);
  out.bootPhase = +lp().toFixed(4);
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  await Promise.all(GUESTS.map((vn, gi) => guest(browser, vn, gi, VIL, OUTDIR, CAP, PH).then((r) => { out.guests[gi] = r; fs.writeFileSync(path.join(OUTDIR, 'run.json'), JSON.stringify(out, null, 1)); })
    .catch((e) => { out.guests[gi] = { vname: vn, err: String(e && e.stack).slice(0, 400) }; })));
  fs.writeFileSync(path.join(OUTDIR, 'run.json'), JSON.stringify(out, null, 1));
  console.log('@@done', JSON.stringify(out.guests.map((g) => ({ v: g.vname, ms: g.ms, downs: g.downs, err: g.err || null }))));
  await browser.close(); process.exit(0);
}

async function guest(browser, vname, gi, VIL, OUTDIR, CAP, PH) {
  const R = { vname, ms: {}, segs: [], acts: [], shots: [], gauges: [], errs: [], downs: 0, notices: [], min: [] };
  const V = VIL.find((v) => v.name === vname);
  const pg = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  pg.on('pageerror', (e) => R.errs.push(String(e.message).slice(0, 160)));
  await sleep(gi * 5000);
  await pg.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
  await sleep(2500); await pg.fill('#name', `t2173${PH[0]}${gi}`);
  for (let k = 0; k < 20; k++) { const ok = await pg.evaluate((v) => { if (typeof onbSelect !== 'function') return false; onbSelect(v); return onbStartVid === v; }, V.id).catch(() => false); if (ok) break; await sleep(500); }
  try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) { R.err = '입장 실패'; return R; }
  await pg.evaluate(() => {
    window.__N = [];
    const o = showNotice; showNotice = function (t) { try { window.__N.push(String(t)); } catch (e) {} return o.apply(this, arguments); };
    window.__me = () => { const c = conns.get(primaryZoneId); const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }; return { x: myAbsPredicted.x, y: myAbsPredicted.y, off }; };
  });
  const say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m);
  const tag = `${PH}-${vname}`;
  await frame(pg, say, R);
  const look = () => pg.evaluate(() => {
    let plan = null; try { plan = onbNextPlan(onbNextInputs()); } catch (e) {}
    const g = window.__getGauges ? window.__getGauges() : {};
    const N = window.__N.splice(0);
    const c = conns.get(primaryZoneId);
    const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 };
    const me = window.__me();
    const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
    let myFire = false, nearFire = false, claim = false;
    if (c && c.buildings) for (const b of c.buildings.values()) { if (!b) continue; const isF = /campfire|hearth|bonfire|fire/.test(b.type); if (!isF) continue;
      if (b.type === 'campfire' && (((b.data && b.data.owner) || b.ownerId) === who)) myFire = true;
      const lit = !(b.data && b.data.fire && b.data.fire.lit === false); if (lit && Math.hypot(off.x + b.x - me.x, off.y + b.y - me.y) < 110) nearFire = true; }
    if (c && c.claims) for (const cl of c.claims.values()) if (cl && cl.ownerPid === who && cl.kind === 'personal') claim = true;
    const dp = document.getElementById('downPanel');
    const bt = document.getElementById('onbNextBtn');
    const inv = {}; for (const [k, v] of Object.entries(inventory || {})) if (v) inv[k] = Math.floor(v);
    const st = (typeof onbState !== 'undefined' && onbState) || {};
    return { sky: gameTimeString(), dark: +darknessLevel().toFixed(2), thirst: g.thirst, hunger: g.hunger, hp: (typeof myHp !== 'undefined') ? Math.round(myHp) : null,
      cold: (typeof myBody !== 'undefined' && myBody) ? myBody.cold : null, sick: (typeof myBody !== 'undefined' && myBody && myBody.sick) ? +myBody.sick.hpPerH || 0 : 0,   // ★[T2254] 배탈(서버 몸 칸 · 체력 깎는 빠르기)
      vvSeen: !!(typeof vvData !== 'undefined' && vvData), me, notices: N, inv, myFire, nearFire, claim,
      join: (typeof onbJoin !== 'undefined' && onbJoin) ? { member: !!onbJoin.member, offer: onbJoin.offer != null } : null,
      quest: !!(onbGreetGot && onbGreetGot.quest), firstDone: !!st.firstDone, contrib: st.contrib | 0,
      plan: plan ? { stage: plan.stage, item: plan.item, target: plan.target || null, btn: plan.btn || null, guide: (plan.guide || []).map((x) => (x && x.k != null) ? `[${x.k}]` : String(x)).join('') } : null,
      btn: bt && !bt.classList.contains('hidden') ? bt.textContent.trim() : null,
      down: !!(dp && !dp.classList.contains('hidden')),
      moods: (() => { const mo = document.getElementById('moodles'); return mo ? (mo.innerText || '').replace(/\s+/g, ' ').trim() : ''; })() };
  });
  const snap = async (why) => { if (R.shots.length >= 14) return; const fn = `${tag}-${why}.png`; await pg.screenshot({ path: path.join(OUTDIR, fn) }); R.shots.push(fn); };
  const walkTo = async (x, y, dtSec) => {
    const me = await pg.evaluate(() => window.__me()); const d = Math.hypot(x - me.x, y - me.y); if (d < 8) return 0;
    const a0 = Math.atan2(y - me.y, x - me.x);
    //   한 몫 = 64 px/초 × dt · 아홉 쪽이 다 물이면 한 번만 몫을 288 px(T2135 · T2158 판틀의 4.5초 몫)까지 늘려 좁은 물을 건넌다(`hops` 로 셈 — 사람이 다리 · 여울을 찾아 도는 몫 대신)
    for (const go of [Math.min(d, 64 * dtSec), Math.min(d, 288)]) {
      for (const da of [0, 30, -30, 60, -60, 90, -90, 120, -120]) {
        const a = a0 + da * Math.PI / 180, nx = me.x + Math.cos(a) * go, ny = me.y + Math.sin(a) * go;
        await say({ type: 'teleport_debug', x: nx - me.off.x, y: ny - me.off.y }); await sleep(350);
        const m2 = await pg.evaluate(() => window.__me());
        if (Math.hypot(m2.x - me.x, m2.y - me.y) > 4) { if (da) R.detours = (R.detours || 0) + 1; if (go > 64 * dtSec + 1) R.hops = (R.hops || 0) + 1; return Math.hypot(x - m2.x, y - m2.y); }
      }
    }
    R.stuck = (R.stuck || 0) + 1; return d;
  };
  const t0 = Date.now(); const S = () => Math.round((Date.now() - t0) / 1000);
  const mark = (k) => { if (R.ms[k] == null) R.ms[k] = S(); };
  let L = await look();
  R.start = { sky: L.sky, thirst: L.thirst, hunger: L.hunger, hp: L.hp, cold: L.cold, plan: L.plan };
  await snap('0-들어옴');
  if (process.env.T2227_SHOT_R) { await pg.keyboard.press('r'); await sleep(1500); await snap('R요리창'); await pg.keyboard.press('r'); await sleep(500); }   // ★[T2227 덧 그림만] [R] 요리 창에 어종 줄이 뜨는지
  let seg = null, lastAct = 0, wander = 0, waitFrom = 0, waitKey = null, lastN = 0, lastB = -1e9, lastG = -1e9, lastC = 0, downT = 0, downSt = 0;
  let prevT = L.thirst, prevH = L.hunger, prevInvN = Object.values(L.inv).reduce((a, b) => a + b, 0);
  const closeSeg = (L) => { if (seg) { seg.end = S(); seg.dur = seg.end - seg.start; seg.endBody = { hp: L.hp, hunger: L.hunger, thirst: L.thirst, cold: L.cold, sky: L.sky }; R.segs.push(seg); } };
  while (Date.now() - t0 < CAP) {
    L = await look();
    const sec = S();
    if (L.hp != null && (R.hpMin == null || L.hp < R.hpMin)) R.hpMin = L.hp;   // ★[T2254] 체력 최저
    if (L.sick > 0) { R.sickSec = (R.sickSec || 0) + 1; if (R.sickFirst == null) R.sickFirst = sec; }   // ★[T2254] 배탈로 깎이는 초(한 바퀴 ≈ 1초)
    if (L.vvSeen && R.vvOpenSec == null) R.vvOpenSec = sec;   // ★[T2254] 마을 창 자료를 처음 받은 초
    if (sec % 60 < 2) R.gauges.push({ sec, sky: L.sky, hp: L.hp, thirst: L.thirst, hunger: L.hunger, cold: L.cold });
    { const mi = Math.floor(sec / 60); if (!R.min[mi]) { R.min[mi] = { min: mi, sky: L.sky, item: L.plan ? L.plan.item : '(칸 없음)', guide: L.plan ? L.plan.guide : '', items: [], acts: [], inv: L.inv, hp: L.hp, thirst: L.thirst, hunger: L.hunger, cold: L.cold, moods: L.moods, member: !!(L.join && L.join.member), contrib: L.contrib };
        if (mi > 0 && R.min[mi - 1]) R.min[mi - 1].invEnd = L.inv; }
      const m = R.min[mi]; const it = L.plan ? L.plan.item : '(칸 없음)'; if (m.items.indexOf(it) < 0) m.items.push(it); }
    for (const n of L.notices) { if (/먹었습니다\(허기|묶음은 비었|배탈|말리/.test(n)) (R.eatN = R.eatN || []).push([sec, n]); if (R.notices.length < 600 && !/^텔레포트 →|^캐는 중|텔레포트할 수 없습니다/.test(n)) R.notices.push([sec, n]); }   // ★[T2264] 먹음 · 배탈 · 말리기 알림은 칸 없이 따로(뒤 판 어촌2 — 텔레포트 거절 알림이 600칸을 날 23분에 채움)   // ★[T2209] 되풀이 알림 둘은 빼고 적음(앞 판 어촌2 — 300칸이 날 41분 전에 찼음)
    if (typeof L.thirst === 'number' && typeof prevT === 'number' && L.thirst > prevT + 2) mark('물');
    if (typeof L.hunger === 'number' && typeof prevH === 'number' && L.hunger > prevH + 2) mark('먹기');
    prevT = L.thirst; prevH = L.hunger;
    const invN = Object.values(L.inv).reduce((a, b) => a + b, 0);
    if (invN > prevInvN && L.notices.some((n) => /주웠|얻었|땄습|캤습|베었|모았/.test(n))) mark('줍기');
    prevInvN = invN;
    if (L.myFire) mark('내 모닥불'); if (L.nearFire) mark('불 곁');
    if (L.join && L.join.offer) mark('가입 권유'); if (L.btn === '마을 가입') mark('가입 권유');
    if (L.join && L.join.member) mark('가입');
    if (L.quest || (L.plan && L.plan.stage === 'quest')) mark('부탁 봄');
    if (L.firstDone || L.contrib > 0) mark('부탁 채움');
    if (L.claim) mark('집터');
    // 칸 글 구간
    const key = L.plan ? `${L.plan.item}|${L.plan.guide.replace(/[0-9]+(\.[0-9]+)?/g, '#')}` : '(칸 없음)';
    if (!seg || seg.key !== key) { closeSeg(L); seg = { key, start: sec, sky: L.sky, item: L.plan ? L.plan.item : '(칸 없음)', guide: L.plan ? L.plan.guide : '', body: { hp: L.hp, hunger: L.hunger, thirst: L.thirst, cold: L.cold }, moods: L.moods, inv: L.inv, shot: null }; }
    if (sec - seg.start >= 180 && !seg.shot) { seg.shot = `${tag}-멈춤${R.segs.length + 1}.png`; await snap(`멈춤${R.segs.length + 1}`); seg.atShot = { sky: L.sky, inv: L.inv, moods: L.moods }; }
    // 쓰러짐
    if (L.down) {
      if (downSt === 0) { downSt = 1; downT = Date.now(); R.downs++; R.acts.push({ sec, acts: [`쓰러짐 ${L.sky}`] }); await snap(`쓰러짐${R.downs}`); }
      else if (downSt === 1 && Date.now() - downT > 4000) { try { await pg.click('#downOptions button'); } catch (e) {} downSt = 2; }
      await sleep(1000); continue;
    } else downSt = 0;
    const now = Date.now();
    if (now - lastAct > 2500) {
      lastAct = now; const P = L.plan, acts = [];
      const there = !P || !P.target || Math.hypot(P.target.x - L.me.x, P.target.y - L.me.y) < 48;   // 목표에 닿음
      const idle = !P || /조금 걸어 보십시오|물가를 찾으십시오|둘레에 .*없습니다/.test(P.guide);
      if (idle && waitKey !== key) { waitKey = key; waitFrom = now; acts.push('60초 기다림 시작'); }
      if (!P) { /* 칸 없음 — 기다린다 */ }
      else if (idle && now - waitFrom < 60000) { /* 기다림 */ }
      else if (L.btn) { try { await pg.click('#onbNextBtn'); acts.push(`단추 ${L.btn}`); } catch (e) {} }
      else if (/\[E\]를 누르면 마실/.test(P.guide) && !P.target) { await pg.keyboard.press('e'); acts.push('E 마시기'); }
      else if (/가방의 (.+?)[을를] 드십시오/.test(P.guide)) {
        const nm = P.guide.match(/가방의 (.+?)[을를] 드십시오/)[1];
        await pg.keyboard.press('i'); await sleep(900);
        const r = await pg.evaluate((nm) => { const row = document.getElementById('invFoodRow'); const sp = row && [...row.querySelectorAll('span')].find((s) => (s.innerText || '').indexOf(nm) >= 0); if (!sp) return false; sp.click(); return true; }, nm).catch(() => false);
        await sleep(500); await pg.keyboard.press('i'); acts.push(`가방 ${nm} ${r}`);
      }
      else if (/제작 창에서 (.+?)[을를] 만드십시오/.test(P.guide) && /\[K\]/.test(P.guide)) {
        const nm = P.guide.match(/제작 창에서 (.+?)[을를] 만드십시오/)[1];
        await pg.keyboard.press('k'); await sleep(1100);
        const r = await pg.evaluate(async (nm) => { const vis = (e) => !!(e && e.offsetParent); const find = () => [...document.querySelectorAll('button[data-craft]')].find((b) => vis(b) && (b.closest('tr,div,li') || b).innerText.indexOf(nm) >= 0);
          let b = find(); if (!b) for (const c of [...document.querySelectorAll('[data-cat]')].filter(vis)) { c.click(); await new Promise((r) => setTimeout(r, 400)); b = find(); if (b) break; }
          if (!b) return false; b.click(); return true; }, nm).catch(() => false);
        await sleep(600); await pg.keyboard.press('k'); acts.push(`제작 ${nm} ${r}`);
      }
      else if (/(.+?)[을를] 손에 들어야/.test(P.guide) && /\[I\]/.test(P.guide)) {
        const nm = (P.item || '').replace(/ 손에 들기$/, '');
        await pg.keyboard.press('i'); await sleep(1000);
        const r = await pg.evaluate((nm) => { const vis = (e) => !!(e && e.offsetParent); const tr = [...document.querySelectorAll('tr[data-tool]')].find((t) => vis(t) && t.innerText.indexOf(nm) >= 0); if (!tr) return false; tr.click(); return true; }, nm).catch(() => false);
        await sleep(500); await pg.keyboard.press('i'); acts.push(`손에 들기 ${nm} ${r}`);
      }
      else if (/\[J\] 키를 누르면 모닥불/.test(P.guide)) { await pg.keyboard.press('j'); acts.push('J 모닥불'); }
      else if (/\[C\] 키로 땅을 걸고/.test(P.guide) && now - lastC > 30000) { lastC = now; await pg.keyboard.press('c'); acts.push('C 땅 걸기'); }
      else if (/\[Shift N\]/.test(P.guide) && there && now - lastN > 20000) { lastN = now; await pg.keyboard.down('Shift'); await pg.keyboard.press('n'); await pg.keyboard.up('Shift'); acts.push('Shift N 납품'); }
      else if (/재료 가져오기를 누르/.test(P.guide) && !P.target && now - lastB > 60000) {   // ★[T2227] 보태기 — 마을 창(Shift G) → 「지금 하고 있는 일」 쪽 → 「재료 가져오기」
        lastB = now; await pg.keyboard.down('Shift'); await pg.keyboard.press('g'); await pg.keyboard.up('Shift'); await sleep(1800);
        await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-vv="tab"][data-k="proj"]')].find((x) => x.offsetParent); if (b) b.click(); }).catch(() => {}); await sleep(900);
        const r = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-vv="bring"]')].find((x) => x.offsetParent); if (!b) return false; b.click(); return true; }).catch(() => false);
        await sleep(900); await pg.keyboard.press('Escape'); acts.push(`보태기 ${r}`); (R.gives = R.gives || []).push([sec, r]);
      }
      else if (/\[Shift G\]/.test(P.guide) && there && now - lastG > 300000) {
        lastG = now; await pg.keyboard.down('Shift'); await pg.keyboard.press('g'); await pg.keyboard.up('Shift'); await sleep(1500);
        const bd = await pg.evaluate(() => { const e = document.getElementById('boardPane'); return e && !e.classList.contains('hidden') ? (e.innerText || '').trim().slice(0, 500) : null; }).catch(() => null);
        if (bd) { mark('게시판 엶'); (R.boards = R.boards || []).push([sec, bd]); } await pg.keyboard.press('Escape'); acts.push('Shift G 게시판');
      }
      // ★[T2209] 새 칸 글 셋 — 낚시 [Shift F](던지고 찌가 흔들리면 다시) · 요리 창 [R] 의 그 줄 「요리」 · 씨앗 우클릭 "X 심기"(가방 우클릭 메뉴와 같은 한 통)
      else if (/\[Shift F\] 키로 낚싯줄을 던지/.test(P.guide) && !P.target) {
        const sf = async () => { await pg.keyboard.down('Shift'); await pg.keyboard.press('f'); await pg.keyboard.up('Shift'); };
        await sf(); let st = 'cast', t1 = Date.now(), got = null;
        while (Date.now() - t1 < 45000) { await sleep(400); const fs0 = await pg.evaluate(() => window.__fishState ? window.__fishState.state : null).catch(() => null);
          if (fs0 === 'bite') { await sf(); st = 'strike'; await sleep(1200); got = await pg.evaluate(() => window.__fishLast || null).catch(() => null); break; }
          if (!fs0) { st = 'idle'; break; } }
        if (got) { (R.catches = R.catches || []).push([sec, got.item, got.kg]); await pg.evaluate(() => { window.__fishLast = null; }).catch(() => {}); }
        acts.push(`Shift F 낚시 ${st}${got ? ' ' + got.item : ''}`);
      }
      else if (/모닥불 창에서 (.+?)의 만들기를 누르|모닥불 창에서 받기를 누르/.test(P.guide)) {   // ★[T2209] 굽기 = 모닥불 창(시설 제작창) — 안 보이면 Shift K
        const mk = P.guide.match(/모닥불 창에서 (.+?)의 만들기를 누르/); const nm = mk ? mk[1] : null;
        const sel = nm ? '[data-fmake]' : '[data-fcollect]';
        const vis = async () => pg.evaluate((sel) => [...document.querySelectorAll(sel)].some((b) => !!b.offsetParent), sel).catch(() => false);
        if (!(await vis())) { await pg.keyboard.down('Shift'); await pg.keyboard.press('k'); await pg.keyboard.up('Shift'); await sleep(1100); }
        const r = await pg.evaluate(({ sel, nm }) => { const b = [...document.querySelectorAll(sel)].find((b) => b.offsetParent && !b.disabled && (!nm || (b.closest('.craft-recipe') || b.parentElement || b).innerText.indexOf(nm) >= 0)); if (!b) return false; b.click(); return true; }, { sel, nm }).catch(() => false);
        if (!r && !(R.cookDiag || []).length) { R.cookDiag = [await pg.evaluate(() => { const e = document.getElementById('spBody'); return e ? (e.innerText || '').slice(0, 400) : null; }).catch((e) => String(e))]; await snap('모닥불창'); }
        if (!nm && (R.collectDiag = R.collectDiag || []).length < 400) {   // ★[T2289] 받기 때 사실(창의 시설 · 대기열 · 내 자리 · 내 불 · 그 뒤 알림)
          await sleep(700);
          R.collectDiag.push(Object.assign({ sec, clicked: r }, await pg.evaluate(() => { const F = myFacility || {}, c = conns.get(primaryZoneId), ox = (c && c.meta && c.meta.worldOffsetX) || 0, oy = (c && c.meta && c.meta.worldOffsetY) || 0;
            const bpos = (id) => { const b = c && c.buildings && c.buildings.get(id); return b ? { x: Math.round(b.x), y: Math.round(b.y), type: b.type, owner: (b.data && b.data.owner) || b.ownerId || null } : null; };
            const I = (typeof onbInputs === 'function') ? null : null;
            return { me: { x: Math.round(myAbsPredicted.x - ox), y: Math.round(myAbsPredicted.y - oy) }, near: F.near ? { bid: F.near.bid, btype: F.near.btype, mine: F.near.mine, hearth: F.near.hearth || null, at: bpos(F.near.bid) } : null,
              queue: (F.queue || []).map((q) => ({ bid: q.bid, type: q.type, at: bpos(q.bid), jobs: q.jobs.map((j) => ({ label: j.label, done: !!j.done, left: j.leftMs })) })),
              cj: typeof onbCookJob === 'function' ? onbCookJob() : null, panel: typeof activeSide !== 'undefined' ? activeSide : null, N: window.__N.slice(-3) }; }).catch((e) => ({ err: String(e).slice(0, 120) }))));
        }
        acts.push(`${nm ? '굽기 ' + nm : '받기'} ${r}`); if (r) (nm ? (R.cooks = R.cooks || []) : (R.collects = R.collects || [])).push([sec, nm || '받기']);
      }
      else if (/오른쪽 단추로 눌러 (.+?) 심기/.test(P.guide)) {
        const r = await pg.evaluate(() => { const s = onbSelfFoodInputs(conns.get(primaryZoneId)).sowSeed; if (!s) return null; sendPrimary({ type: 'plant', crop: s.crop }); return s.crop; }).catch(() => null);
        acts.push(`심기 ${r}`); if (r) (R.plants = R.plants || []).push([sec, r]);
      }
      else if (P.target) {
        const rem = await walkTo(P.target.x, P.target.y, 2.5); acts.push(`걸음 ${P.item} 남은 ${Math.round(rem)}`);
        if (rem < 44 && /\[E\] 키로/.test(P.guide)) { await pg.keyboard.down('e'); await sleep(3000); await pg.keyboard.up('e'); acts.push('E 누름'); }
      }
      else if (/땅 밖으로 (.+?)으로 조금 걸어/.test(P.guide)) {
        const dw = P.guide.match(/땅 밖으로 (.+?)으로 조금 걸어/)[1];
        const ang = await pg.evaluate((dw) => { try { const W = onbNextInputs().words; for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (W(Math.cos(a), Math.sin(a)) === dw) return a; } } catch (e) {} return null; }, dw).catch(() => null);
        const a = ang == null ? 0 : ang; await walkTo(L.me.x + Math.cos(a) * 300, L.me.y + Math.sin(a) * 300, 2.5); acts.push(`땅 밖 ${dw}`);
      }
      else if (/조금 걸어 보십시오|물가를 찾으십시오/.test(P.guide)) {
        const a = wander * Math.PI / 4; const rem = await walkTo(L.me.x + Math.cos(a) * 300, L.me.y + Math.sin(a) * 300, 2.5); if (rem > 280) wander = (wander + 1) % 8; acts.push(`걷기 ${wander * 45}°`);
      }
      else if (/\[E\] 키로/.test(P.guide)) { await pg.keyboard.down('e'); await sleep(3000); await pg.keyboard.up('e'); acts.push('E 누름(목표 없음)'); }
      if (acts.length && R.acts.length < 400) R.acts.push({ sec, acts });
      if (acts.length) { const m = R.min[Math.floor(sec / 60)]; if (m && m.acts.length < 30) m.acts.push(...acts); }
    }
    await sleep(700);
  }
  closeSeg(L);
  R.end = { sky: L.sky, hp: L.hp, hunger: L.hunger, thirst: L.thirst, cold: L.cold, inv: L.inv, moods: L.moods, plan: L.plan };
  await snap('9-끝');
  return R;
}
// ── 틀: 마을 사람 + 제 움집(간이 · 첫 집터 아홉 칸) — 건너뛴 걸음을 R.frame 에 적는다 ──
async function frame(pg, say, R) {
  const F = R.frame = []; const t0 = Date.now(); const note = (s) => { F.push(`${Math.round((Date.now() - t0) / 1000)}초 ${s}`); };
  const st = () => pg.evaluate(() => { const c = conns.get(primaryZoneId); const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 };
    const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || null; let I = null; try { I = onbNextInputs(); } catch (e) {}
    const s = I && I.state; const home = (s && s.vid != null && I.anchor) ? I.anchor(s.vid) : null;
    let claim = null; if (c && c.claims) for (const cl of c.claims.values()) if (cl && cl.ownerPid === who && cl.kind === 'personal') claim = { x: cl.x, y: cl.y, w: cl.w, h: cl.h, gx: cl.gx, gy: cl.gy };
    let site = null, hut = null; if (c && c.buildings) for (const b of c.buildings.values()) { if (!b) continue; const own = ((b.data && b.data.owner) || b.ownerId) === who; if (!own) continue; if (b.type === 'hut_site') site = { id: b.id, stage: b.data && b.data.stage, x: b.x, y: b.y }; if (b.type === 'hut') hut = { id: b.id, x: b.x, y: b.y }; }
    return { who, off, me: window.__me(), vid: s && s.vid, home, join: (typeof onbJoin !== 'undefined' && onbJoin) ? { member: !!onbJoin.member, offer: onbJoin.offer } : null,
      own: (onbState && onbState.own) ? JSON.parse(JSON.stringify(onbState.own)) : null, fl: (uiCfg && uiCfg.firstLot) ? { cost: uiCfg.firstLot.cost, small: uiCfg.firstLot.stages && uiCfg.firstLot.stages.small } : null,
      lot9: I && I.myLot9 ? { x: I.myLot9.x, y: I.myLot9.y } : null, myHut: !!(I && I.myHut), claim, site, hut, inv: Object.assign({}, inventory || {}), N: window.__N.slice(-6) }; });
  let S0 = await st(); R.frameStart = { vid: S0.vid, home: S0.home, join: S0.join, own: S0.own, fl: S0.fl, inv: S0.inv };
  if (!S0.home) { await sleep(5000); S0 = await st(); }
  const tpAbs = async (x, y) => { await say({ type: 'teleport_debug', x: Math.round(x - S0.off.x), y: Math.round(y - S0.off.y) }); await sleep(900); };
  // ① 마을 한복판 → /가입
  if (S0.home) { await tpAbs(S0.home.x + 40, S0.home.y + 40); note(`마을 한복판으로 옮김(순간 이동 · ${S0.home.name})`); }
  for (const cmd of ['/가입', '/소속']) { const s = await st(); if (s.join && s.join.member) break; await say({ type: 'chat', text: cmd }); await sleep(2500); note(`채팅 ${cmd}`); }
  let S1 = await st(); note(`마을 사람 ${S1.join && S1.join.member ? '됨' : '못 됨'} · 알림 ${JSON.stringify(S1.N.slice(-2))}`);
  // ② 집터 — 값을 쥐여 주고 영토 밖 빈 들을 찾아 C(claim)
  const cost = (S1.fl && S1.fl.cost) || (S1.own && S1.own.cost) || { wood: 12, stone: 8 };
  await say({ type: '__e2e_give', items: cost }); await sleep(800); note(`집터 값 쥐여 줌 ${JSON.stringify(cost)}`);
  let tries = 0;
  const why = {};
  outer: for (const r of [14, 18, 22, 26, 30, 36, 44, 54, 64, 76, 90]) for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, x = S1.home.x + Math.cos(a) * r * 32, y = S1.home.y + Math.sin(a) * r * 32;
    await tpAbs(x, y); await say({ type: 'claim', kind: 'personal' }); await sleep(1300); tries++;
    const s = await st(); if (s.claim) { note(`집터 잡힘(${tries}번째 자리 · 한복판에서 ${r}칸 · ${k * 22.5}°) ${JSON.stringify(s.claim)}`); break outer; }
    const last = (s.N || []).filter((t) => !/텔레포트/.test(t)).pop(); if (last) { const kk = last.replace(/[0-9]+/g, '#').slice(0, 80); why[kk] = (why[kk] || 0) + 1; }
  }
  R.claimWhy = why;
  let S2 = await st(); if (!S2.claim) { note(`집터 못 잡음 ${JSON.stringify(why)}`); R.err = '집터 못 잡음'; throw new Error('집터 못 잡음 ' + JSON.stringify(why)); }
  // ③ 간이 움집 — 곡괭이 + 단계 재료를 쥐여 주고 터 가운데에서 hut_start(small) → hut_advance
  const need = {}; for (const row of ((S2.fl && S2.fl.small) || [])) for (const [k, q] of Object.entries(row.need || {})) need[k] = (need[k] || 0) + q;
  await say({ type: '__e2e_give', items: need, tools: ['pickaxe'] }); await sleep(800); note(`곡괭이 + 간이 움집 재료 쥐여 줌 ${JSON.stringify(need)}`);
  const cx = S2.lot9 || S2.me; await tpAbs(cx.x, cx.y);
  await say({ type: 'hut_start', atX: Math.round(cx.x - S2.off.x), atY: Math.round(cx.y - S2.off.y), kind: 'small' }); await sleep(1500);
  for (let i = 0; i < 10; i++) { const s = await st(); if (s.hut || s.myHut) break; if (!s.site) { if (i === 0) note(`터파기 안 됨 알림 ${JSON.stringify(s.N.slice(-2))}`); await sleep(800); continue; } await say({ type: 'hut_advance', buildingId: s.site.id }); await sleep(1200); }
  if (process.env.T2209_DIAG_FISH) { await say({ type: '__e2e_give', items: JSON.parse(process.env.T2209_DIAG_FISH) }); await sleep(800); note(`[진단] 쥐여 줌 ${process.env.T2209_DIAG_FISH}`); }   // ★[T2209 진단 판만] 굽기 걸음 바로 보기
  const S3 = await st(); note(`움집 ${S3.hut || S3.myHut ? '섬' : '안 섬'} ${JSON.stringify(S3.hut)} · 알림 ${JSON.stringify(S3.N.slice(-2))}`);
  R.frameEnd = { member: !!(S3.join && S3.join.member), hut: S3.hut, myHut: S3.myHut, claim: S3.claim, inv: S3.inv, me: S3.me };
  // 관찰만(손님 걸음 아님): 마을 한복판에서 마을 창 탭마다 글을 적고 닫은 뒤 움집 곁으로 돌아온다
  if (process.env.T2254_HEAD_VV) try { await tpAbs(S1.home.x + 40, S1.home.y + 40); await sleep(1500);   // ★[T2254] 머리 관찰이 마을 창을 열면 손님이 연 것으로 쳐진다(T2251) — 기본은 안 엶
    R.vv = await pg.evaluate(async (vid) => { const out = {}; try { openVillageView(evNearVid != null ? evNearVid : vid); } catch (e) { return { err: String(e) }; }
      await new Promise((r) => setTimeout(r, 4000)); const tabs = [...document.querySelectorAll('[data-vv="tab"]')].map((b) => b.dataset.k);
      for (const k of (tabs.length ? tabs : ['dash'])) { vvTab = k; vvRender(); await new Promise((r) => setTimeout(r, 600)); const el = vvPaneEl(); out[k] = el ? ((el.innerText || el.textContent || "")).replace(/[ \t]+/g, " ").slice(0, 3000) : null; out[k + ":far"] = (typeof vvFar === "function") ? vvFar() : null; }
      try { closeVillageView(); } catch (e) {} return out; }, S0.vid); } catch (e) { R.vv = { err: String(e).slice(0, 200) }; }
  await tpAbs(S3.me.x, S3.me.y + 64); note('관찰(마을 창 글) 뒤 움집 곁으로 옮김');
}
main().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
