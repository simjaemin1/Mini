#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2051 봇 한 판 · 제품 무변 · T2043 bot43.js 를 옮겨 그림(브라우저 짐 창) · 거절 글을 더함)
// T2036 — 로컬 꼴 세계(ENABLED_ZONES=hanbando · 손잡이 미설정 · 새 세계)에서 가짜 소켓 봇이 사냥한다: 입력 · 공격 · 도살은 소켓 메시지로만.
//   쓰는 법: node 계측/T2036_2026-12-09/bot36.js <출력 폴더>   (central 3010 · zone 3020 을 띄운다 · 약 30분)
//   팔: ① 숲 곁 마을(임업) 조잡한 돌칼 10분 ② 들 마을(농촌) 돌칼 10분 ③ 숲 곁 맨손 1분 ④ 숲 곁 조잡한 돌도끼 3분 ⑤ 고기 · 가죽 · 뼈 갈 곳(마을 곁에서 한 번씩 해 봄)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const OBS = path.join(ROOT, '계측/T2036_2026-12-09/obs36.cjs');
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const { ANIMALS, dropsOf } = require(path.join(ROOT, 'server/animals.js'));
const OUT = path.resolve(process.argv[2] || '/home/user/t2051/bot'); fs.mkdirSync(OUT, { recursive: true });
const MIN = +(process.env.T2036_MIN || 10);
const SWEEP = process.env.T2036_SWEEP === '1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
const procs = [];
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const rec = { arms: [], dest: [], startinfo: null, err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));

function connect(vid) {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ name: '사냥봇', color: '#a05a20' }); if (vid != null) q.set('start_vid', String(vid));
    const ws = new WebSocket(`ws://localhost:3020/?${q}`);
    const C = { ws, pid: null, mobs: new Map(), me: null, inv: {}, notices: [], corpses: new Map(), seq: 0, hpLog: [] };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 60000);
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      const t = Date.now();
      if (m.type === 'welcome') { C.pid = m.pid; C.welcome = { x: m.x, y: m.y, hp: m.hp }; clearTimeout(to); resolve(C); }
      else if (m.type === 'notice') C.notices.push([t, String(m.text || '')]);
      else if (m.type === 'inventory') { const iv = m.inventory || {}; C.inv = Object.assign({}, iv); C.invAt = t; }
      else if (m.type === 'corpse_added' && m.corpse) C.corpses.set(m.corpse.cid, Object.assign({ at: t }, m.corpse));
      else if (m.type === 'corpses_init') for (const c of m.corpses || []) C.corpses.set(c.cid, Object.assign({ at: t }, c));
      else if (m.type === 'corpse_removed') C.corpses.delete(m.cid);
      else if (m.type === 'preserve_menu') C.preserveMenu = m.recipes;
      else if (m.type === 'building_added' && m.building && m.building.type === 'campfire') C.fire = m.building;
      else if (m.type === 'tick') {
        const seen = new Set();
        for (const e of m.mobs || []) { const o = C.mobs.get(e.mid) || {}; Object.assign(o, e); C.mobs.set(e.mid, o); seen.add(e.mid); }
        for (const k of [...C.mobs.keys()]) if (!seen.has(k)) C.mobs.delete(k);
        for (const e of m.players || []) if (e.pid === C.pid) { const prev = C.me; C.me = Object.assign({}, C.me || {}, e); if (prev && e.hp < prev.hp) C.hpLog.push([t, prev.hp - e.hp, nearMean(C)]); }
      } else if (m.type) { C.other = C.other || {}; C.other[m.type] = (C.other[m.type] | 0) + 1; if (/village|trade|board|preserve|cook|eat|deposit|donate|deliver/.test(m.type)) (C.replies = C.replies || []).push([t, m.type, JSON.stringify(m).slice(0, 12000)]); }
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
const close = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };
function nearMean(C) { if (!C.me) return null; let best = null, bd = 1e9; for (const m of C.mobs.values()) { const A = ANIMALS[m.type]; if (!A || !A.aggressive) continue; const d = Math.hypot(m.x - C.me.x, m.y - C.me.y); if (d < bd) { bd = d; best = m.type; } } return bd < 160 ? best : null; }
const meatOf = (t) => { const d = dropsOf(t, 'hanbando') || {}; return d.meat_game || 0; };
const meatAll = (t) => { const d = dropsOf(t, 'hanbando') || {}; let k = 0; for (const [i, n] of Object.entries(d)) if (/^meat/.test(i)) k += n; return k; };
const KO2ID = {}; for (const [id, a] of Object.entries(ANIMALS)) if (a && a.ko) KO2ID[a.ko] = id;

async function hunt(C, label, sec) {
  const A = { label, sec, kills: {}, butchered: {}, meatKg: 0, perKill: [], damage: 0, bites: [], refused: 0, notices: [], targets: 0, abandon: 0, steps: 0 };
  const inv0 = Object.assign({}, C.inv);
  const t0 = Date.now(); let tgt = null, tgtAt = 0, tgtD0 = 0, lastProg = 0, segStart = t0, hitAt = 0, wander = Math.random() * Math.PI * 2, wanderAt = t0, black = new Map();
  let lastPos = null, stuckAt = t0;
  const n0 = C.notices.length;
  while (Date.now() - t0 < sec * 1000) {
    await sleep(33);
    const now = Date.now(); if (!C.me) continue;
    if (C.me.isDown) { A.down = (A.down | 0) + 1; await sleep(1000); continue; }
    // 도살 — 가까운 주검
    for (const c of C.corpses.values()) { const d = Math.hypot(c.x - C.me.x, c.y - C.me.y); if (d < 70 && !c.tried) { c.tried = now; send(C, { type: 'butcher', cid: c.cid }); } }
    // 과녁 고르기 — 가장 가까운 순한 몹(길든 것 · 검은 목록 빼고)
    if (tgt && !C.mobs.has(tgt.mid)) {   // 사라짐 = 죽었거나 시야 밖
      if (tgt.lastHp != null && tgt.hit) { A.kills[tgt.type] = (A.kills[tgt.type] | 0) + 1; A.perKill.push({ type: tgt.type, find: (tgt.at - segStart) / 1000, chase: (tgt.firstHit ? tgt.firstHit - tgt.at : now - tgt.at) / 1000, hit: tgt.firstHit ? (now - tgt.firstHit) / 1000 : 0, total: (now - segStart) / 1000, swings: tgt.swings }); segStart = now; }
      tgt = null;
    }
    if (tgt) { const m = C.mobs.get(tgt.mid); tgt.x = m.x; tgt.y = m.y; if (m.hp < (tgt.lastHp ?? m.hp)) { tgt.hit = 1; if (!tgt.firstHit) tgt.firstHit = now; } tgt.lastHp = m.hp; }
    if (!tgt) {
      let best = null, bd = 1e9;
      // 고르기 = 고기 kg ÷ 거리 가장 큰 몹(사람이 화면에서 사슴을 먼저 고르는 꼴) · 새(꿩 · 메추라기 — 고기 1)는 150 px 안일 때만
      let bs = -1;
      for (const m of C.mobs.values()) { const An = ANIMALS[m.type]; if (!An || An.aggressive || m.tameOwner || (black.get(m.mid) || 0) > now || m.hp <= 0) continue; const d = Math.hypot(m.x - C.me.x, m.y - C.me.y); const kg = meatAll(m.type); if (kg <= 0) continue; if (kg <= 1 && d > 150) continue; const sc = kg / Math.max(40, d); if (sc > bs) { bs = sc; bd = d; best = m; } }
      if (best) { tgt = { mid: best.mid, type: best.type, x: best.x, y: best.y, at: now, lastHp: best.hp, swings: 0 }; tgtD0 = bd; lastProg = now; A.targets++; }
    }
    let vx = 0, vy = 0;
    if (tgt) {
      const dx = tgt.x - C.me.x, dy = tgt.y - C.me.y, d = Math.hypot(dx, dy);
      if (d < tgtD0 - 32 || tgt.hit) { lastProg = now; tgtD0 = Math.min(tgtD0, d); }
      if (now - lastProg > 15000) { black.set(tgt.mid, now + 60000); tgt = null; A.abandon++; }
      else {
        if (d > 40) { vx = dx / d; vy = dy / d; }
        if (d < 55 && now - hitAt > 520) { hitAt = now; tgt.swings++; send(C, { type: 'attack', aimX: dx / (d || 1), aimY: dy / (d || 1) }); }
      }
    } else {
      if ((!SWEEP && now - wanderAt > 25000) || (lastPos && now - stuckAt > 3000)) { /* SWEEP = 곧게 훑기(막힐 때만 돈다) */ wander += (Math.random() - 0.5) * 2.5 + (lastPos && now - stuckAt > 3000 ? Math.PI / 2 : 0); wanderAt = now; stuckAt = now; }
      vx = Math.cos(wander); vy = Math.sin(wander);
    }
    if (lastPos && Math.hypot(C.me.x - lastPos[0], C.me.y - lastPos[1]) > 4) stuckAt = now;
    lastPos = [C.me.x, C.me.y];
    send(C, { type: 'input', seq: ++C.seq, vx, vy }); A.steps++;
  }
  send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 });
  // 남은 주검 도살 몇 초
  for (let i = 0; i < 30; i++) { for (const c of C.corpses.values()) { const d = Math.hypot(c.x - C.me.x, c.y - C.me.y); if (d < 80 && !c.tried) { c.tried = Date.now(); send(C, { type: 'butcher', cid: c.cid }); } } await sleep(100); }
  await sleep(1500);
  for (const [k, v] of Object.entries(C.inv)) { const d = (+v || 0) - (+inv0[k] || 0); if (d) A.butchered[k] = +d.toFixed(3); }
  A.meatKg = Object.entries(A.butchered).filter(([k]) => /^meat/.test(k)).reduce((s2, [, v]) => s2 + v, 0);
  A.killN = {}; A.killT = [];
  for (const [t, txt] of C.notices.slice(n0)) { const mm = /^(.+?)[을를]\(를\) 사냥했습니다/.exec(txt) || /^(.+?)을\(를\) 사냥했습니다/.exec(txt); if (mm) { const id = KO2ID[mm[1]] || mm[1]; A.killN[id] = (A.killN[id] | 0) + 1; A.killT.push([+((t - t0) / 1000).toFixed(1), id]); } }
  A.notices = C.notices.slice(n0).map((x) => x[1]).filter((s, i, a) => a.indexOf(s) === i).slice(0, 40);
  A.refused = C.notices.slice(n0).filter((x) => /있어야|손에 들어야/.test(x[1])).length;
  A.bites = C.hpLog.filter((h) => h[0] >= t0); A.damage = A.bites.reduce((s, h) => s + h[1], 0);
  A.hpEnd = C.me && C.me.hp; A.pos = C.me && [Math.round(C.me.x), Math.round(C.me.y)];
  return A;
}

async function tryDo(C, what, msg, waitMs) {
  const n0 = C.notices.length, r0 = (C.replies || []).length, inv0 = JSON.stringify(C.inv);
  send(C, msg); await sleep(waitMs || 1500);
  const r = { what, msg, notices: C.notices.slice(n0).map((x) => x[1]), replies: (C.replies || []).slice(r0).map((x) => x[1] + ' ' + x[2]), invChanged: JSON.stringify(C.inv) !== inv0, inv: Object.fromEntries(Object.entries(C.inv).filter(([k]) => /smoked|wood|feather|fur|meat|leather|bone|horn|fur|hide|food|cook|dried|jerky|smoked|salt/.test(k))) };
  rec.dest.push(r); save(); return r;
}

(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const up = FB.waitUp(c, /central server up on/, { name: 'central' });
  // 훈제 하루를 짧게(`PRESERVE_DAYS_SMOKE` — 정본 손잡이 · 0.01일 ≈ 14초) · 모닥불은 만든 물건(`item_campfire`)을 놓는다(손님 통나무는 계정 복원이 0 으로 덮는다 — T2036)
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', PRESERVE_DAYS_SMOKE: '0.01',
    ZONE_TEST_INV: 'pebble:6,twig:3,fiber:4,meat_game:3,leather:2,bone:2,horn:1,fur:2,feather:2,item_campfire:1,smoked_meat_game:1,smoked_meat_bear:1',
    NODE_OPTIONS: `--require ${OBS}`, T2036_OBS: path.join(OUT, 'obs.jsonl') });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 });
  await up; const zr = await zu; if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  let info = null;
  for (let i = 0; i < 120; i++) { try { const r = await fetch('http://localhost:3020/startinfo'); info = await r.json(); if (info && info.ok && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const vs = (info.villages || []).filter((v) => v.arrive);
  const forest = vs.find((v) => /^임업/.test(v.name)) || vs[0];
  rec.arm = (process.env.T2043_GAME_PRESERVE === '0' ? 'off' : 'on') + (process.env.T2043_HIDE_LINES === '1' ? '+hide' : ''); rec.villages = { forest: [forest.vid, forest.name] }; save();
  const D = await connect(forest.vid); await sleep(3000);
  rec.destStart = { inv: D.inv, me: D.me };
  // ① 통나무 — 돌도끼를 만들어 들고 가까운 나무를 벤다(훈제 땔감 1)
  send(D, { type: 'craft', recipe: 'crude_axe' }); await sleep(1500); send(D, { type: 'equip', tool: 'crude_axe' }); await sleep(1500);
  { const t0 = Date.now(); let a = 0, n = 0;
    while (Date.now() - t0 < 180000 && !((+D.inv.wood || 0) >= 2)) {
      send(D, { type: 'gather' }); n++; await sleep(1200);
      if (n % 4 === 0) { a += 1.3; for (let i = 0; i < 25; i++) { send(D, { type: 'input', seq: ++D.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33); } send(D, { type: 'input', seq: ++D.seq, vx: 0, vy: 0 }); }
    }
    rec.wood = { got: +D.inv.wood || 0, tries: n, sec: Math.round((Date.now() - t0) / 1000), notices: [...new Set(D.notices.map((x) => x[1]))].slice(-8) }; save(); }
  // ③ (나무 곁 · 마을 밖) 모닥불 놓기 → 훈제 한 번(손에 사슴·들짐승고기만 — 정본 `resolveFrom` 이 고른다) → 받기
  for (const [dx, dy] of [[48, 0], [-48, 0], [0, 48], [0, -48], [96, 0], [-96, 0], [0, 96], [0, -96], [96, 96], [-96, -96]]) { await tryDo(D, '모닥불 놓기(item_campfire)', { type: 'place_building', itemType: 'item_campfire', atX: D.me.x + dx, atY: D.me.y + dy }); if (D.fire) break; }
  rec.smokedBefore = { game: +D.inv.smoked_meat_game || 0, meat_game: +D.inv.meat_game || 0 }; save();
  await tryDo(D, '갈무리 메뉴', { type: 'preserve_menu_ask' });
  rec.preserveMenu = D.preserveMenu || null;
  await tryDo(D, '★고기 훈제(smoke_meat · 사슴·들짐승고기 1)', { type: 'preserve', recipe: 'smoke_meat', amount: 1 });
  await sleep(20000);
  if (D.fire) await tryDo(D, '훈제 받기', { type: 'craft_collect', buildingId: D.fire.id }, 2500);
  const smoked = Object.keys(D.inv).find((k) => /^smoked_meat_game$/.test(k) && D.inv[k] > 0) || 'smoked_meat_game';
  rec.smokedAfterCollect = { game: +D.inv.smoked_meat_game || 0, bear: +D.inv.smoked_meat_bear || 0, meat_game: +D.inv.meat_game || 0 }; save();
  // ★[T2051] 그림 — 같은 세계에 브라우저 손님 하나(ZONE_TEST_INV 로 훈제 사냥 고기 · 곰고기 1씩 — 봇 손님도 같은 1 을 받고 훈제로 +1) → 짐 창('i') → 짐 칸 그림 src 를 읽고 찍는다
  try {
    const { chromium } = require('playwright');
    const br = await chromium.launch({ headless: true });
    const pg = await (await br.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })).newPage();
    await pg.goto('http://localhost:3010/'); await sleep(2500);
    await pg.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 45000 }).catch(() => {});
    try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
    await sleep(20000);
    await pg.keyboard.press('KeyI'); await sleep(2500);
    rec.icon = await pg.evaluate(() => [...document.querySelectorAll('img.item-pic, span.item-pic-none')].filter((e) => /smoked/.test(e.title || '')).map((e) => [e.title, e.tagName, (e.getAttribute('src') || '').replace(/^.*\/assets\//, '')]));
    await pg.evaluate(() => { const e = [...document.querySelectorAll('img.item-pic')].find((x) => /smoked_meat_game/.test(x.title || '')); if (e) e.scrollIntoView({ block: 'center' }); });
    await sleep(800);
    await pg.screenshot({ path: path.join(OUT, 'inv.png') });
    await br.close();
  } catch (e) { rec.iconErr = String(e && e.message || e).slice(0, 300); }
  save();
  // ② 마을 한가운데(곳간 · 거래소)로 — 자리는 관찰기 줄(anchors · 읽기만)
  const anc = (() => { const L = fs.readFileSync(path.join(OUT, 'obs.jsonl'), 'utf8').trim().split('\n'); for (let i = L.length - 1; i >= 0; i--) { try { const o = JSON.parse(L[i]); if (o.anchors && o.anchors[forest.vid]) return o.anchors[forest.vid]; } catch (e) {} } return null; })();
  rec.anchor = anc;
  if (anc) { const t0 = Date.now(); let side = 0, lastD = 1e9, lastAt = t0;
    while (Date.now() - t0 < 120000 && D.me) { const dx = anc[0] - D.me.x, dy = anc[1] - D.me.y, d = Math.hypot(dx, dy); if (d < 150) break;
      if (d < lastD - 16) { lastD = d; lastAt = Date.now(); } else if (Date.now() - lastAt > 3000) { side = side ? 0 : 1; lastAt = Date.now(); }
      const a = Math.atan2(dy, dx) + (side ? Math.PI / 2 : 0); send(D, { type: 'input', seq: ++D.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33); }
    send(D, { type: 'input', seq: ++D.seq, vx: 0, vy: 0 }); await sleep(500);
    rec.walkToCenter = { dist: D.me ? Math.round(Math.hypot(anc[0] - D.me.x, anc[1] - D.me.y)) : null }; save(); }
  // ④ 곳간 · 거래소 — 훈제 사냥 고기 · 가죽 붙이 · 뿔(econ 없음 → 거절이어야)
  await tryDo(D, '★곳간에 내기(훈제)', { type: 'village_donate', vid: forest.vid, want: { [smoked]: 1 } });
  await tryDo(D, '★곳간에 내기(가죽)', { type: 'village_donate', vid: forest.vid, want: { leather: 1 } });
  await tryDo(D, '곳간에 내기(뼈)', { type: 'village_donate', vid: forest.vid, want: { bone: 1 } });
  await tryDo(D, '곳간에 내기(깃털)', { type: 'village_donate', vid: forest.vid, want: { feather: 1 } });
  await tryDo(D, '곳간에 내기(뿔 — econ 없음)', { type: 'village_donate', vid: forest.vid, want: { horn: 1 } });
  await tryDo(D, '거래소 시세', { type: 'village_trade', vid: forest.vid });
  await tryDo(D, '★마을에 팔기(모피 → 먹을 것)', { type: 'village_trade_exec', vid: forest.vid, give: 'fur', take: 'food', qty: 1 });
  await tryDo(D, '마을에 팔기(뼈 → 먹을 것)', { type: 'village_trade_exec', vid: forest.vid, give: 'bone', take: 'food', qty: 1 });
  await tryDo(D, '마을에 팔기(가죽 → 먹을 것)', { type: 'village_trade_exec', vid: forest.vid, give: 'leather', take: 'food', qty: 1 });
  await tryDo(D, '마을에 팔기(뿔 — econ 없음)', { type: 'village_trade_exec', vid: forest.vid, give: 'horn', take: 'food', qty: 1 });
  await tryDo(D, '게시판 보기', { type: 'village_board', vid: forest.vid });
  rec.destEnd = { inv: D.inv, other: D.other };
  close(D); save();
  console.log('DONE'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
