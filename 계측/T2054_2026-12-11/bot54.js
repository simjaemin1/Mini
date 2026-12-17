#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2054 봇 한 판 · 제품 무변 · bot51 을 옮겨 가죽 줄 켬 · 뜬 세계(w.db 사본)에서 게시판 납품 · 거래)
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
const OUT = path.resolve(process.argv[2] || '/home/user/t2054/bot'); fs.mkdirSync(OUT, { recursive: true });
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
        for (const e of m.players || []) if (e.pid !== C.pid) { C.others = C.others || {}; C.others[e.pid] = Object.assign({}, C.others[e.pid] || {}, e); }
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

// ★[T2054] 뜬 세계 — `T2054_SEED_DB`(server-baseline-check `--side off` 판이 남긴 sbc-1020.db)를 존 DB 로 복사해 띄운다(게시판 의뢰 · 마을 값이 그 날 그대로)
if (process.env.T2054_SEED_DB) for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(process.env.T2054_SEED_DB + s, ZDB + s); } catch (e) {} }
const VNAME = process.env.T2054_VIL || '농촌11';
(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const up = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T2043_HIDE_LINES: '1', T1517_WAR_SNAP: process.env.T2054_SEED_DB ? '0' : undefined,   // 뜬 세계는 기준선 판(하루 250 ms)의 전쟁 판 꼴과 달라 전쟁 스냅샷만 끈다(봇이 재는 게시판 · 거래와 무관)
    ZONE_TEST_INV: 'leather:4,fur:2,bone:2,feather:2,meat_game:27,horn:1',
    NODE_OPTIONS: `--require ${OBS}`, T2036_OBS: path.join(OUT, 'obs.jsonl') });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 });
  await up; const zr = await zu; if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  let info = null;
  for (let i = 0; i < 120; i++) { try { const r = await fetch('http://localhost:3020/startinfo'); info = await r.json(); if (info && info.ok && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const vs = info.villages || [];
  const V = vs.find((v) => v.name === VNAME) || vs.find((v) => v.arrive) || vs[0];
  rec.vil = [V.vid, V.name, !!V.arrive]; rec.villageNames = vs.map((v) => v.name).slice(0, 60); save();
  const D = await connect(V.vid); await sleep(4000);
  rec.inv0 = D.inv; rec.me0 = D.me;
  const anc = (() => { try { const L = fs.readFileSync(path.join(OUT, 'obs.jsonl'), 'utf8').trim().split('\n'); for (let i = L.length - 1; i >= 0; i--) { try { const o = JSON.parse(L[i]); if (o.anchors && o.anchors[V.vid]) return o.anchors[V.vid]; } catch (e) {} } } catch (e) {} return null; })();
  rec.anchor = anc;
  if (anc) { const t0 = Date.now(); let side = 0, lastD = 1e9, lastAt = t0;
    while (Date.now() - t0 < 150000 && D.me) { const dx = anc[0] - D.me.x, dy = anc[1] - D.me.y, d = Math.hypot(dx, dy); if (d < 150) break;
      if (d < lastD - 16) { lastD = d; lastAt = Date.now(); } else if (Date.now() - lastAt > 3000) { side = side ? 0 : 1; lastAt = Date.now(); }
      const a = Math.atan2(dy, dx) + (side ? Math.PI / 2 : 0); send(D, { type: 'input', seq: ++D.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33); }
    send(D, { type: 'input', seq: ++D.seq, vx: 0, vy: 0 }); await sleep(500);
    rec.walk = { dist: D.me ? Math.round(Math.hypot(anc[0] - D.me.x, anc[1] - D.me.y)) : null }; save(); }
  // 게시판 화면 — 브라우저 손님을 같은 마을에 앉히고 게시판을 연다(Shift+G 와 같은 메시지)
  try {
    const { chromium } = require('playwright');
    const br = await chromium.launch({ headless: true });
    const pg = await (await br.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })).newPage();
    await pg.goto('http://localhost:3010/'); await sleep(2500);
    await pg.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 45000 }).catch(() => {});
    await pg.evaluate((vid) => { try { onbStartVid = vid; } catch (e) {} }, V.vid);
    try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
    await sleep(20000);
    //   도착 자리는 마을 어귀(한가운데에서 수십 걸음) — 봇이 간 한가운데 쪽으로 걷기(키 A · D · W · S 를 봇 자리와 견줘 고름)를 하며 게시판을 연다
    for (let i = 0; i < 40; i++) {
      await pg.evaluate((vid) => window.__sendPrimary({ type: 'village_board', vid }), V.vid); await sleep(1500);
      const t = await pg.evaluate(() => document.body.innerText || '');
      if (/가져오면/.test(t)) break;
      //   길잡이 글("농촌11 마을은 남쪽으로 46걸음입니다")의 방위를 키로(해 지는 쪽 = 서 · 해 뜨는 쪽 = 동)
      const m = /마을은 (.+?)으로 (\d+)걸음/.exec(t); rec.walkHint = (rec.walkHint || []).concat([m ? m[1] + ' ' + m[2] : null]);
      if (!m) { const k2 = /바로 앞/.test(t) ? ['KeyA', 'KeyW'] : ['KeyA']; for (const k of k2) await pg.keyboard.down(k); await sleep(900); for (const k of k2) await pg.keyboard.up(k); continue; }   // 길잡이 글이 사라지면(마을 안 · 한가운데 전) 같은 쪽으로 조금씩
      const w = m[1].replace('해 지는 쪽', '서').replace('해 뜨는 쪽', '동'), keys = [];
      if (/북/.test(w)) keys.push('KeyW'); if (/남/.test(w)) keys.push('KeyS'); if (/서/.test(w)) keys.push('KeyA'); if (/동/.test(w)) keys.push('KeyD');
      for (const k of keys) await pg.keyboard.down(k); await sleep(Math.min(4000, 150 * +m[2])); for (const k of keys) await pg.keyboard.up(k);
    }
    rec.boardDom = await pg.evaluate(() => { const t = document.body.innerText || ''; const i = t.indexOf('게시판'); return i >= 0 ? t.slice(i, i + 1500) : t.slice(0, 600); });
    await pg.screenshot({ path: path.join(OUT, 'board.png') });
    await br.close();
  } catch (e) { rec.shotErr = String(e && e.message || e).slice(0, 300); }
  await tryDo(D, '게시판(앞)', { type: 'village_board', vid: V.vid });
  for (const it of ['leather', 'fur', 'bone', 'feather']) await tryDo(D, `★의뢰 납품(${it} 1)`, { type: 'village_deliver', vid: V.vid, item: it, want: 1 });
  await tryDo(D, '게시판(뒤)', { type: 'village_board', vid: V.vid });
  await tryDo(D, '곳간에 내기(뼈 1)', { type: 'village_donate', vid: V.vid, want: { bone: 1 } });
  await tryDo(D, '거래소 시세', { type: 'village_trade', vid: V.vid });
  await tryDo(D, '★팔기(무두질 가죽 1 → 먹을 것)', { type: 'village_trade_exec', vid: V.vid, give: 'leather', take: 'food', qty: 1 });
  await tryDo(D, '★팔기(무두질 가죽 2 → 먹을 것 · 사슴 한 마리 몫)', { type: 'village_trade_exec', vid: V.vid, give: 'leather', take: 'food', qty: 2 });
  await tryDo(D, '★팔기(사냥 고기 27 → 먹을 것 · 사슴 한 마리 몫)', { type: 'village_trade_exec', vid: V.vid, give: 'meat_game', take: 'food', qty: 27 });
  await tryDo(D, '팔기(모피 1 → 먹을 것)', { type: 'village_trade_exec', vid: V.vid, give: 'fur', take: 'food', qty: 1 });
  await tryDo(D, '팔기(뿔 1)', { type: 'village_trade_exec', vid: V.vid, give: 'horn', take: 'food', qty: 1 });
  rec.invEnd = D.inv; save();
  close(D); save();
  console.log('DONE'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
