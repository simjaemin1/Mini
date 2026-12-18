#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2283 봇 · 제품 무변) 겨울 새 손님이 빈손에서 낚시로 첫 끼를 먹기까지 — 답을 아는 봇이 진짜 소켓 · 진짜 걸음(input vx/vy)으로 가장 빨리
//   쓰는 법: node 계측/T2283_2026-12-18/bot283.js --base <세계 db> --day <날> --guests 임업1,어촌1,광산4 --min 60 --outdir <폴더> [--port 3010]
//     손잡이는 env 로(T2152_FISH_SAME_RULE=1 등). 시각은 guest34 와 같이 lib-epoch-pin 으로 그 날 아침(0.22)에 맞춘다.
//   사다리: 잔가지(맨손 E) → 물가 자리에서 E(목마르면 마시고 · 차면 갈대 = 풀) → 막대 낚싯대 만들기 · 들기 → 낚기 → 불(쓸 수 있는 마을 화덕 · 없으면 모닥불: 자갈 · 돌도끼 · 통나무 3)
//     → 굽기(대기열) → 받기 → 먹기 → 다시 낚기 … 한 시간. 틀이 건너뛴 걸음 0(텔레포트 · 줌 · 배 채움 없음) — 봇이 아는 것은 "어디로 가나"(존 훅의 targets.json)뿐.
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'); process.chdir(ROOT);
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const C = require(path.join(ROOT, 'server', 'zone-config'));
const argv = process.argv; const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = path.resolve(arg('--outdir', '/home/user/t2283/run')); fs.mkdirSync(OUT, { recursive: true });
const BASE = arg('--base'), D = +arg('--day', '319'), MIN = +arg('--min', '60'), GUESTS = arg('--guests', '임업1').split(',');
const CPORT = +arg('--port', '3010'), ZPORT = CPORT + 10, PFPORT = CPORT + 50;
const DAY = C.WORLD.dayLengthMs, HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const procs = []; process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
const SPARE = +(process.env.T2283_SPARE || 6);   // 막대 낚싯대 여분 몫(부러지면 다시 만듦 — 답을 아는 봇은 재료를 더 들고 감)
const recs = {}; const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(recs, null, 1));

function connect(vid, name) {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ name, color: '#3a5a90' }); if (vid != null) q.set('start_vid', String(vid));
    const ws = new WebSocket(`ws://localhost:${ZPORT}/?${q}`, { maxPayload: 1 << 30 });
    const S = { ws, pid: null, me: null, inv: {}, notices: [], seq: 0, fish: null, bites: [], catches: [], queue: [] };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 180000);
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      const t = Date.now();
      if (m.type === 'welcome') { S.pid = m.pid; clearTimeout(to); resolve(S); }
      else if (m.type === 'notice') S.notices.push([t, String(m.text || '')]);
      else if (m.type === 'inventory') S.inv = Object.assign({}, m.inventory || {});
      else if (m.type === 'fish_state') { S.fish = Object.assign({ at: t }, m); if (m.state === 'bite') S.bites.push(t); }
      else if (m.type === 'fish_catch') S.catches.push([t, m.item, m.kg]);
      else if (m.type === 'craft_queue') { S.queue = m.queue || []; S.qAt = t; }
      else if (m.type === 'gauges' && m.hunger != null) { S.hunger = +m.hunger; S.hAt = t; }
      else if (m.type === 'tick') { for (const e of m.players || []) if (e.pid === S.pid) S.me = Object.assign({}, S.me || {}, e); }
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    S.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (S, o) => { try { S.ws.send(JSON.stringify(o)); } catch (e) {} };
// 진짜 걸음 — 목표 쪽으로 input · 2.5초 동안 8 px 넘게 안 줄면 옆으로(좌 · 우 · 비스듬) 비켜 감(봇152 그대로 + 비스듬 둘)
async function walkTo(S, x, y, near, capMs, R, noStop) {
  const t0 = Date.now(); let side = 0, lastD = 1e9, lastAt = t0, sides = 0, bestD = 1e9, bestAt = t0;
  const ANG = [0, Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, Math.PI * 3 / 4, -Math.PI * 3 / 4];
  while (Date.now() - t0 < capMs && S.me) {
    const dx = x - S.me.x, dy = y - S.me.y, d = Math.hypot(dx, dy); if (d < near) break;
    if (d < bestD - 4) { bestD = d; bestAt = Date.now(); } else if (Date.now() - bestAt > (R && R.stallMs || 12000)) { if (R) R.stalls = (R.stalls | 0) + 1; break; }
    if (d < lastD - 8) { lastD = d; lastAt = Date.now(); } else if (Date.now() - lastAt > 2500) { side = (side + 1) % ANG.length; sides++; lastAt = Date.now(); }
    const a = Math.atan2(dy, dx) + ANG[side]; send(S, { type: 'input', seq: ++S.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33);
    if (side && Date.now() - lastAt > 1500) side = 0;
  }
  if (!noStop) { send(S, { type: 'input', seq: ++S.seq, vx: 0, vy: 0 }); await sleep(150); }
  if (R) R.sides = (R.sides | 0) + sides;
  return S.me ? Math.hypot(x - S.me.x, y - S.me.y) : 1e9;
}
// 길 따라 걷기 — 존 훅의 길찾기 창구(몸 길찾기 정본)에서 길목을 받아 차례로 walkTo · 길이 없으면 곧게
async function goTo(S, x, y, near, capMs, R) {
  const t0 = Date.now(); let rem = 1e9;
  for (let k = 0; k < 5 && Date.now() - t0 < capMs; k++) { rem = await goTo1(S, x, y, near, capMs - (Date.now() - t0), R); if (rem < near * 2 + 8) break; if (R) R.retries = (R.retries | 0) + 1; }
  return rem;
}
async function goTo1(S, x, y, near, capMs, R) {
  const t0 = Date.now(); let wp = null;
  try { const r = await fetch(`http://localhost:${PFPORT}/path?ax=${S.me.x}&ay=${S.me.y}&bx=${x}&by=${y}`); wp = await r.json(); } catch (e) { wp = null; }
  if (R) { R.paths = (R.paths | 0) + 1; if (!wp) R.noPath = (R.noPath | 0) + 1; }
  if (wp && wp.length > 1) {
    // 곧게 보이는 길목은 건너뛰지 않는다(봇이 벽 판정을 모름) — 길목마다 18 px 안
    // 길목은 네 칸에 하나만(곧은 몫은 그 사이가 이미 열린 칸) · 길목 사이에서 멈추지 않는다
    for (let i = 3; i < wp.length - 1 && Date.now() - t0 < capMs; i += 4) await walkTo(S, wp[i].x, wp[i].y, 20, Math.min(20000, capMs - (Date.now() - t0)), R, true);
  }
  return walkTo(S, x, y, near, Math.max(3000, capMs - (Date.now() - t0)), R);
}
const n = (S, k) => Math.floor(+S.inv[k] || 0);
const said = (S, from) => S.notices.filter((x) => x[0] >= from).map((x) => x[1]);
const liveOf = (S) => { try { const L = JSON.parse(fs.readFileSync(path.join(OUT, 'live.json'), 'utf8')); return L[S.pid] || null; } catch (e) { return null; } };
const near = (S, list, used) => { let b = null, bd = 1e18; for (const c of list || []) { const k = (c.x ?? c.sx) + ',' + (c.y ?? c.sy); if (used && used.has(k)) continue; const d = Math.hypot((c.x ?? c.sx) - S.me.x, (c.y ?? c.sy) - S.me.y); if (d < bd) { bd = d; b = c; } } return b; };

async function guest(gname, V, T, gi) {
  const R = recs[gname] = { vname: gname, steps: [], blocked: [], skipped: [], eats: [], catches: [], err: null };
  const t0g = Date.now(); const S_ = () => Math.round((Date.now() - t0g) / 1000);
  const step = (k, extra) => { R.steps.push(Object.assign({ k, sec: S_(), at: S && S.me ? [Math.round(S.me.x), Math.round(S.me.y)] : null }, extra || {})); save(); };
  let S;
  try {
    S = await connect(V.vid, `t2283g${gi}`); await sleep(3000);
    step('들어옴', { inv: Object.assign({}, S.inv) });
    const END = t0g + MIN * 60000, left = () => END - Date.now();
    // 낚시 자리 = 마을 가운데에서 가장 가까운 물가 땅 칸(강 · 호수 · 바다 다) — 어느 물인지 적는다
    const spots = [];
    for (const k of ['river', 'lake', 'sea']) for (const s of (T[k] || []).slice(0, 6)) spots.push(Object.assign({ kind: k }, s));
    spots.sort((a, b) => Math.hypot(a.sx - S.me.x, a.sy - S.me.y) - Math.hypot(b.sx - S.me.x, b.sy - S.me.y));
    let SP = spots[0]; R.spot = SP;
    let LV = null; for (let k = 0; k < 8 && !(LV = liveOf(S)); k++) await sleep(1500);
    const fires = (LV && LV.fires) || []; R.firesSeen = fires.slice(0, 6);
    const hearth = fires.filter((h) => h.ok && h.f > 0 && !/_in$/.test(String(h.id)))   // 집 안 화덕은 뺌(문 · 벽에 갇힌 판이 있었음 — 마당 화덕만)
      .sort((a, b) => Math.hypot(a.x - SP.sx, a.y - SP.sy) - Math.hypot(b.x - SP.sx, b.y - SP.sy))[0] || null;
    R.hearth = hearth; R.hearthsAll = fires.length; R.hearthsLit = fires.filter((h) => h.ok && h.f > 0).length;
    const fireMode = hearth && Math.hypot(hearth.x - SP.sx, hearth.y - SP.sy) < 3200 ? 'hearth' : 'campfire'; R.fireMode = fireMode;
    // ① 잔가지 — 낚싯대 1 (+ 돌도끼 1)
    const needTwig = (fireMode === 'campfire' ? 2 : 1) + SPARE, usedT = new Set();
    for (let k = 0; k < 4 && n(S, 'twig') < needTwig; k++) { send(S, { type: 'gather' }); await sleep(1300); }
    // 마을 집 · 울타리 사이 칸(가운데 700 px 안)은 마지막에 — 그 칸에 갇혀 맴돈 판이 있었음(T2283 첫 판)
    const twigList = (T.twigOut && T.twigOut.length) ? T.twigOut : T.twig;
    for (let tries = 0; n(S, 'twig') < needTwig && tries < 12 && left() > 0; tries++) {
      const c = near(S, twigList, usedT); if (!c) { R.blocked.push('잔가지 칸 없음'); break; } usedT.add(c.x + ',' + c.y);
      await goTo(S, c.x, c.y, 12, 120000, R);
      for (let k = 0; k < 6 && n(S, 'twig') < needTwig; k++) { send(S, { type: 'gather' }); await sleep(1300); }
    }
    step('잔가지', { twig: n(S, 'twig') }); if (n(S, 'twig') < needTwig) R.blocked.push('잔가지 모자람');
    // ③ 물가 자리 — E: 목마르면 마심 · 차면 갈대(풀) — 낚싯대 2 (+ 돌도끼 2)
    const needFiber = (fireMode === 'campfire' ? 4 : 2) + 2 * SPARE;
    let rem = await goTo(S, SP.sx, SP.sy, 14, 240000, R); step('물가 닿음', { left: Math.round(rem), kind: SP.kind });
    const usedF = new Set([SP.sx + ',' + SP.sy]);
    for (let tries = 0; n(S, 'fiber') < needFiber && tries < 8 && left() > 0; tries++) {
      if (tries) { const c = near(S, (T.fiber || []).concat(['river', 'lake', 'sea'].flatMap((k) => (T[k] || []).map((q) => ({ x: q.sx, y: q.sy })))), usedF); if (!c) break; usedF.add(c.x + ',' + c.y); await goTo(S, c.x, c.y, 12, 60000, R); }
      for (let k = 0; k < 12 && n(S, 'fiber') < needFiber; k++) { send(S, { type: 'gather' }); await sleep(1300); }
    }
    step('풀', { fiber: n(S, 'fiber'), said: said(S, t0g).slice(-4) });
    // ② 자갈(모닥불 길만) — 물가 자리에서 뭍 쪽 둘째 · 셋째 칸("자갈 지형" = 둘레에 물) · 안 되면 가까운 바위 땅
    if (fireMode === 'campfire') {
      const ux = Math.sign(SP.sx - SP.wx), uy = Math.sign(SP.sy - SP.wy), cand = [];
      for (const k of [2, 3]) for (const side of [0, 1, -1]) cand.push({ x: SP.sx + ux * 32 * (k - 1) + (uy ? side * 32 : 0), y: SP.sy + uy * 32 * (k - 1) + (ux ? side * 32 : 0) });
      const usedP = new Set();
      for (let tries = 0; n(S, 'pebble') < 2 && tries < 12 && left() > 0; tries++) {
        const c = tries < cand.length ? cand[tries] : near(S, T.pebble, usedP); if (!c) { R.blocked.push('자갈 칸 없음'); break; } usedP.add(c.x + ',' + c.y);
        await goTo(S, c.x, c.y, 10, 60000, R);
        for (let k = 0; k < 4 && n(S, 'pebble') < 2; k++) { send(S, { type: 'gather' }); await sleep(1300); }
      }
      step('자갈', { pebble: n(S, 'pebble') });
      await goTo(S, SP.sx, SP.sy, 14, 60000, R);
    }
    if (n(S, 'fiber') < 2 || n(S, 'twig') < 1) { R.blocked.push('낚싯대 재료 모자람'); }
    // ④ 낚싯대
    const tc = Date.now(); send(S, { type: 'craft', recipe: 'crude_rod' }); await sleep(1500); send(S, { type: 'equip', tool: 'crude_rod' }); await sleep(1000);
    step('낚싯대', { rod: n(S, 'crude_rod'), said: said(S, tc) });
    // ⑤ 모닥불 길 — 돌도끼 · 나무 베기 · 통나무 3 · 모닥불(물가 자리 곁)
    let fire = hearth ? { id: hearth.id, x: hearth.x, y: hearth.y } : null;
    if (fireMode === 'campfire') {
      const ta = Date.now(); send(S, { type: 'craft', recipe: 'crude_axe' }); await sleep(1500); send(S, { type: 'equip', tool: 'crude_axe' }); await sleep(1000);
      step('돌도끼', { said: said(S, ta) });
      const usedW = new Set();
      for (let tries = 0; n(S, 'wood') < 3 && tries < 12 && left() > 0; tries++) {
        let c = near(S, ((liveOf(S) || {}).trees) || [], usedW);
        if (!c) { const tw = near(S, T.twig, null); if (!tw || tries > 6) { R.blocked.push('나무 없음'); break; } await goTo(S, tw.x, tw.y, 12, 180000, R); await sleep(4500); continue; }
        usedW.add(c.x + ',' + c.y);
        await goTo(S, c.x, c.y, 30, 120000, R);
        const w0 = n(S, 'wood'), tc0 = Date.now();
        for (let k = 0; k < 40 && n(S, 'wood') < 3; k++) { send(S, { type: 'gather', resId: c.id }); await sleep(1300); if (k === 8 && n(S, 'wood') === w0) break; }
        R.chops = (R.chops || []).concat([[Math.round((Date.now() - tc0) / 1000), n(S, 'wood') - w0]]);
      }
      step('통나무', { wood: n(S, 'wood'), said: said(S, Date.now() - 20000).slice(-3) });
      await goTo(S, SP.sx, SP.sy, 14, 240000, R);
      // 불 놓기 — 물가 땅 칸에서 한 칸 뭍 쪽
      const bx = SP.sx + Math.sign(SP.sx - SP.wx) * 32, by = SP.sy + Math.sign(SP.sy - SP.wy) * 32;
      await goTo(S, bx, by, 10, 30000, R);
      const tf = Date.now(); send(S, { type: 'build', buildType: 'campfire', floor: 0 }); await sleep(2000);
      send(S, { type: 'equip', tool: 'crude_rod' }); await sleep(800);
      fire = { x: S.me.x, y: S.me.y, id: null }; step('모닥불', { said: said(S, tf) });
      await goTo(S, SP.sx, SP.sy, 14, 60000, R);
    }
    // ⑥ 낚기 → 굽기 → 먹기 되풀이
    const ON = process.env.T2152_FISH_SAME_RULE === '1';
    let caught = 0, lastCook = Date.now(), noWater = 0;
    const hungerNow = () => { const L = liveOf(S); return L && L.hunger != null ? +L.hunger : (S.hunger != null ? S.hunger : 0); };
    // 배가 95 밑일 때만 하나씩 먹는다(배가 찬 채로 먹어 버리는 몫 0) — 남은 구운 것은 가방에 두고 배가 내려가면 먹는다
    const eatSome = async () => {
      for (const k of Object.keys(S.inv).filter((k) => /^grilled_/.test(k))) while (n(S, k) > 0 && left() > 0) {
        const L = liveOf(S); const h = Math.max(S.hAt && (!L || S.hAt > Date.now() - 3000) ? S.hunger : -1, L && L.hunger != null ? +L.hunger : -1);
        if (R.eatN && h >= 95) return; const c0 = n(S, k); send(S, { type: 'eat', item: k, amount: 1 }); await sleep(700); if (n(S, k) >= c0) break; R.eatN = (R.eatN | 0) + 1; }
    };
    const qJobs = () => { const q = (S.queue || []).find((x) => x.type === 'campfire'); if (!q) return { bid: null, jobs: [] }; const el = Date.now() - (S.qAt || 0); return { bid: q.bid, jobs: q.jobs.map((j) => ({ left: (+j.leftMs || 0) - el })) }; };
    const cookAndEat = async () => {
      const fishItems = Object.keys(S.inv).filter((k) => /^(?!grilled_)/.test(k) && n(S, k) > 0 && R.catches.some((c) => c[1] === k));
      if (!fishItems.length) return;
      const tw = Date.now(); const remF = await goTo(S, fire.x, fire.y, 40, 300000, R); step('불 앞', { left: Math.round(remF) });
      let queued = 0;
      for (const it of fishItems) for (let k = 0; k < n(S, it) && queued < 5; k++) { send(S, { type: 'cook', recipe: 'grilled_' + it }); queued++; await sleep(400); }
      await sleep(1200); step('굽기 얹음', { queued, said: said(S, tw).slice(-3) });
      if (!queued) return;
      // 다 익을 때까지 기다렸다가 받는다(대기열 leftMs)
      for (let w = 0; w < 120 && left() > 0; w++) {
        const q = (S.queue || []).find((x) => x.type === 'campfire'); const lm = q ? Math.max(...q.jobs.map((j) => +j.leftMs || 0)) : 0;
        if (q) fire.id = q.bid;
        if (q && lm <= 0) break; await sleep(Math.min(5000, Math.max(800, lm + 200))); send(S, { type: 'craft_collect', buildingId: fire.id }); await sleep(600);
        if (Object.keys(S.inv).some((k) => /^grilled_/.test(k) && n(S, k) > 0) && !((S.queue || []).find((x) => x.type === 'campfire'))) break;
      }
      send(S, { type: 'craft_collect', buildingId: fire.id }); await sleep(1000);
      step('받음', { grilled: Object.fromEntries(Object.entries(S.inv).filter(([k]) => /^grilled_/.test(k))) });
      await eatSome();
      step('먹음'); lastCook = Date.now();
      await goTo(S, SP.sx, SP.sy, 14, 300000, R);
    };
    while (left() > 5000) {
      { const L = liveOf(S); if (L && L.thirst != null && L.thirst < 60) {   // 목 — 물가에 서 있으니 E 로 마신다(답을 아는 사람은 갈증을 안 넘김)
        for (let k = 0; k < 8; k++) { const L2 = liveOf(S); if (L2 && L2.thirst >= 90) break; send(S, { type: 'gather' }); await sleep(1300); } R.drinks = (R.drinks | 0) + 1; } }
      const n0 = S.notices.length; S.fish = null; const tcst = Date.now(); send(S, { type: 'fish_cast' }); await sleep(700);
      if (!S.fish || S.fish.state !== 'wait') {
        const sd = S.notices.slice(n0).map((x) => x[1]).join(' ');
        if (/낚싯대/.test(sd)) {
          R.rods = (R.rods | 0) + 1; step('낚싯대 부러짐', { n: R.rods, twig: n(S, 'twig'), fiber: n(S, 'fiber') });
          // 재료가 모자라면 물가에서 풀 · 가까운 숲 바닥에서 잔가지를 다시 줍는다
          for (let k = 0; k < 10 && n(S, 'fiber') < 2; k++) { send(S, { type: 'gather' }); await sleep(1300); }
          if (n(S, 'fiber') < 2) { const usedF2 = new Set(); for (let t = 0; t < 6 && n(S, 'fiber') < 2; t++) { const c = near(S, (T.fiber || []).concat(['river', 'lake', 'sea'].flatMap((k) => (T[k] || []).map((q) => ({ x: q.sx, y: q.sy })))), usedF2); if (!c) break; usedF2.add(c.x + ',' + c.y); await goTo(S, c.x, c.y, 12, 60000, R); for (let k = 0; k < 6 && n(S, 'fiber') < 2; k++) { send(S, { type: 'gather' }); await sleep(1300); } } }
          if (n(S, 'twig') < 1) { const usedT2 = new Set(); for (let t = 0; t < 6 && n(S, 'twig') < 1; t++) { const c = near(S, T.twig, usedT2); if (!c) break; usedT2.add(c.x + ',' + c.y); await goTo(S, c.x, c.y, 12, 600000, R); for (let k = 0; k < 6 && n(S, 'twig') < 1; k++) { send(S, { type: 'gather' }); await sleep(1300); } } }
          send(S, { type: 'craft', recipe: 'crude_rod' }); await sleep(1200); send(S, { type: 'equip', tool: 'crude_rod' }); await sleep(800);
          if (!n(S, 'crude_rod') && R.rods > 12) { R.blocked.push('낚싯대: ' + sd.slice(0, 80)); break; }
          await goTo(S, SP.sx, SP.sy, 14, 600000, R); continue;
        }
        noWater++; R.lastNo = sd; if (noWater > 40) { R.blocked.push('던지기: ' + sd.slice(0, 80)); break; }
        if (noWater % 4 === 0) {   // 이 자리 물에 못 닿음 — 가까운 다른 물가 자리로(답을 아는 사람은 옆 물가로 옮김)
          const alt = ['river', 'lake', 'sea'].flatMap((k) => (T[k] || []).map((q) => Object.assign({ kind: k }, q))).sort((a, b) => Math.hypot(a.sx - S.me.x, a.sy - S.me.y) - Math.hypot(b.sx - S.me.x, b.sy - S.me.y));
          const nx = alt[(noWater / 4) % Math.max(1, alt.length)]; if (nx) { SP = nx; R.spotMoves = (R.spotMoves | 0) + 1; }
        }
        await goTo(S, SP.sx, SP.sy, 10, 30000, R); continue;
      }
      noWater = 0; if (!R.steps.find((s) => s.k === '첫 던짐')) step('첫 던짐');
      const nb = S.bites.length; while (S.bites.length === nb && left() > 3000) await sleep(50);
      if (S.bites.length > nb) { await sleep(250); send(S, { type: 'fish_strike' }); }
      const tf = Date.now(); while (Date.now() - tf < 15000 && S.fish && S.fish.state !== 'idle') await sleep(100);
      await sleep(300);
      const got = S.catches.filter((c) => c[0] >= tcst);
      for (const c of got) { R.catches.push([Math.round((c[0] - t0g) / 1000), c[1], c[2]]); caught++; if (caught === 1) step('첫 물고기', { item: c[1], kg: c[2] }); }
      // 첫 마리는 바로 굽고 · 그 뒤는 5 마리 또는 8분마다
      const fishN = Object.keys(S.inv).filter((k) => R.catches.some((c) => c[1] === k)).reduce((a, k) => a + n(S, k), 0);
      const firstMeal = !R.steps.find((s) => s.k === '먹음');
      if (fire && Math.hypot(fire.x - S.me.x, fire.y - S.me.y) < 90) {
        // 불이 곁(모닥불을 물가에 놓음) — 낚는 틈에 얹고 · 다 익은 것은 받고 · 배가 95 밑이면 먹는다(낚기를 안 멈춤)
        const Q = qJobs(); if (Q.bid) fire.id = Q.bid;
        let room = 5 - Q.jobs.length;
        for (const k of Object.keys(S.inv).filter((k) => R.catches.some((c) => c[1] === k))) for (let j = 0; j < n(S, k) && room > 0; j++) { send(S, { type: 'cook', recipe: 'grilled_' + k }); room--; R.cookN = (R.cookN | 0) + 1; await sleep(300); }
        if (!R.steps.find((s) => s.k === '먹음')) { await sleep(1000); for (let w = 0; w < 90; w++) { const J = qJobs(); if (J.bid) fire.id = J.bid; if (J.jobs.length && J.jobs.some((j) => j.left <= 0)) break; await sleep(1000); } }
        { const J = qJobs(); if (J.bid) fire.id = J.bid; }
        if (qJobs().jobs.some((j) => j.left <= 0) && fire.id) { send(S, { type: 'craft_collect', buildingId: fire.id }); await sleep(600); }
        if (!R.steps.find((s) => s.k === '먹음') && Object.keys(S.inv).some((k) => /^grilled_/.test(k) && n(S, k) > 0)) step('받음');
        const e0 = R.eatN | 0; await eatSome(); if ((R.eatN | 0) > e0 && !R.steps.find((s) => s.k === '먹음')) step('먹음');
      } else {
        if (fishN > 0 && (firstMeal || fishN >= 5 || Date.now() - lastCook > 8 * 60000)) await cookAndEat();
        else if (hungerNow() < 90) await eatSome();
      }
    }
    R.end = { inv: S.inv, sec: S_() };
    R.notices = [...new Set(S.notices.map((x) => x[1]))].slice(0, 80);
  } catch (e) { R.err = String(e && e.stack || e); }
  save();
}

(async () => {
  const VIL = JSON.parse(fs.readFileSync(path.join(ROOT, '계측/T2234_2026-12-13/villages.json'), 'utf8'));
  const refV = VIL.find((v) => v.name === GUESTS[0]); const refX = HZ.worldOffsetX + refV.cx * 32 + 16;
  const now0 = Date.now(), want = 0.22, cur = C.localPhase(refX, now0); const shift = Math.round((((want - cur) % 1) + 1) % 1 * DAY);
  const nowS = now0 + shift, L0 = C.localPhase(XC, nowS), epoch = Math.round(nowS - (D + L0) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ` -r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}`).trim() };
  const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
  for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  fs.copyFileSync(BASE, ZDB);
  recs._env = { base: BASE, day: D, fishSame: process.env.T2152_FISH_SAME_RULE || '', shift, epoch };
  const c = boot('central.js', Object.assign({ PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN));
  const z = boot('zone.js', Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', T2283_OUT: OUT, T2283_VILS: GUESTS.join(','), T2283_PFPORT: String(PFPORT) }, PIN,
    { NODE_OPTIONS: PIN.NODE_OPTIONS + ' --require ' + path.join(__dirname, 'hook283.cjs') }));
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok) throw new Error('central 기동 실패');
  const zr = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 }); if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  let info = null;
  for (let i = 0; i < 120; i++) { try { const r = await fetch(`http://localhost:${ZPORT}/startinfo`); info = await r.json(); if (info && info.ok && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const TP = path.join(OUT, 'targets.json'); for (let i = 0; i < 120 && !fs.existsSync(TP); i++) await sleep(2000);
  const T = JSON.parse(fs.readFileSync(TP, 'utf8')); recs._targets = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, { nFo: v.nFo, twig: v.twig[0], pebble: v.pebble[0], fiber: v.fiber[0], river: v.river[0], lake: v.lake[0], sea: v.sea[0], tree: v.trees[0], hearths: v.hearths.length, hearthLit: v.hearths.filter((h) => h.anyone && h.f > 0).length }]));
  save();
  const jobs = [];
  for (const [gi, g] of GUESTS.entries()) { const V = (info.villages || []).find((v) => v.name === g); if (!V || !T[g]) { recs[g] = { err: '마을 없음' }; continue; } jobs.push(guest(g, V, T[g], gi)); await sleep(3000); }
  await Promise.all(jobs); await sleep(12000);
  save(); console.log('DONE'); process.exit(0);
})().catch((e) => { recs._err = String(e && e.stack || e); save(); console.log('ERR', recs._err); process.exit(1); });
