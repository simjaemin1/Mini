#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2081 봇 · 제품 무변) 날 100 세계에서 농촌1 · 임업1 거래소에 사냥 고기 6 kg 을 팔고 — 날 1 · 3 · 7 · 14 에 곳간 meat_game · 그날 먹은 양 · 다시 팔 때 견적 곡식을 적는다
//   쓰는 법: T2054_SEED_DB=<날 100 db> T2081_GAME_EAT=<1|빈> node 계측/T2081_2026-12-12/bot81.js <출력 폴더>
//   ★하루 = VILLAGE_DAY_MS(기본 60000 = 1분 · 실제 24분이면 14날이 5.6시간이라) — 날 길이가 다르니 db 의 전쟁 스냅은 끔(T1517_WAR_SNAP=0 · T2054 와 같음)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const OUT = path.resolve(process.argv[2] || '/home/user/t2081/b'); fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
if (process.env.T2054_SEED_DB) for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(process.env.T2054_SEED_DB + s, ZDB + s); } catch (e) {} }
const VILS = (process.env.T2081_VILS || '농촌1,임업1').split(',');
const DAY_MS = +(process.env.T2081_DAY_MS || 60000);
const MARKS = (process.env.T2081_MARKS || '1,3,7,14').split(',').map(Number);
const procs = [];
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const rec = { on: process.env.T2081_GAME_EAT === '1', dayMs: DAY_MS, per: {}, marks: [], err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
function lastObs() { try { const L = fs.readFileSync(path.join(OUT, 'obs.jsonl'), 'utf8').trim().split('\n'); for (let i = L.length - 1; i >= 0; i--) { try { const o = JSON.parse(L[i]); if (o.rows && o.rows.length) return o; } catch (e) {} } } catch (e) {} return null; }
function connect(vid) {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ name: '장사봇', color: '#a05a20' }); if (vid != null) q.set('start_vid', String(vid));
    const ws = new WebSocket(`ws://localhost:3020/?${q}`, { maxPayload: 1 << 30 });
    const C = { ws, pid: null, me: null, inv: {}, notices: [], replies: [], seq: 0 };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 120000);
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      const t = Date.now();
      if (m.type === 'welcome') { C.pid = m.pid; clearTimeout(to); resolve(C); }
      else if (m.type === 'notice') C.notices.push([t, String(m.text || '')]);
      else if (m.type === 'inventory') C.inv = Object.assign({}, m.inventory || {});
      else if (m.type === 'tick') { for (const e of m.players || []) if (e.pid === C.pid) C.me = Object.assign({}, C.me || {}, e); }
      else if (m.type && /village|trade|board/.test(m.type)) C.replies.push([t, m.type, m]);
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
const close = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };
async function ask(C, msg, waitMs) {
  const n0 = C.notices.length, r0 = C.replies.length; send(C, msg); await sleep(waitMs || 1200);
  return { notices: C.notices.slice(n0).map((x) => x[1]), replies: C.replies.slice(r0).map((x) => x[2]) };
}
function anchorOf_unused(vid) { try { const L = fs.readFileSync(path.join(OUT, 'obs.jsonl'), 'utf8').trim().split('\n'); for (let i = L.length - 1; i >= 0; i--) { try { const o = JSON.parse(L[i]); if (o.anchors && o.anchors[vid]) return o.anchors[vid]; } catch (e) {} } } catch (e) {} return null; }
async function walkTo(C, x, y) {
  for (let i = 0; i < 60; i++) { send(C, { type: 'input', seq: ++C.seq, vx: 1, vy: 0 }); await sleep(33); }   // 첫 걸음(접속 직후 몸이 서기 전 입력은 버려진다)
  const t0 = Date.now(); let side = 0, lastD = 1e9, lastAt = t0;
  while (Date.now() - t0 < 150000 && C.me) { const dx = x - C.me.x, dy = y - C.me.y, d = Math.hypot(dx, dy); if (d < 150) break;
    if (d < lastD - 16) { lastD = d; lastAt = Date.now(); } else if (Date.now() - lastAt > 3000) { side = side ? 0 : 1; lastAt = Date.now(); }
    const a = Math.atan2(dy, dx) + (side ? Math.PI / 2 : 0); send(C, { type: 'input', seq: ++C.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33); }
  send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(500);
  return C.me ? Math.round(Math.hypot(x - C.me.x, y - C.me.y)) : null;
}
async function sell(C, vid, item, qty, invKey) {
  const q = await ask(C, { type: 'village_trade_quote', vid, give: item, take: 'food', qty });
  const qr = q.replies.find((r) => /quote/.test(r.type)) || null;
  const _keys = String(invKey || item).split('+'), _have = () => _keys.reduce((a, k) => a + (+C.inv[k] || 0), 0);
  const stk = async () => { const b = await ask(C, { type: 'village_trade', vid }, 1000); for (const m of b.replies) { const rows = (m.trade && m.trade.rows) || []; const row = rows.find((x) => x.res === item); if (row) return { stock: row.stock, num: row.num }; } return null; };
  const st0 = await stk();
  const food0 = +C.inv.food || 0, have0 = _have();
  const x = await ask(C, { type: 'village_trade_exec', vid, give: item, take: 'food', qty }, 2500);
  const r = { item, qty, quote: qr ? { take: qr.take, cap: qr.cap, capped: qr.capped, why: qr.why, giveUsed: qr.giveUsed, fee: qr.fee, err: qr.err } : null, quoteNotice: q.notices.join(' / ').slice(0, 300),
    exec: x.notices.join(' / ').slice(0, 300), gotFood: (+C.inv.food || 0) - food0, gave: have0 - _have(), invKey, st0, st1: await stk() };
  if (qr && JSON.stringify(qr).length < 4000) r.quoteRaw = qr;
  return r;
}

(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const up = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: process.env.T2054_SEED_DB ? '0' : undefined, VILLAGE_DAY_MS: String(DAY_MS),
    ZONE_TEST_INV: 'meat_game:60', NODE_OPTIONS: `--require ${path.join(__dirname, '../T2060_2026-12-11/hook60.cjs')} --require ${path.join(__dirname, 'obs81.cjs')}`, T2060_HOOK_LOG: path.join(OUT, 'hook.log'), T2081_OBS: path.join(OUT, 'obs.jsonl'), T2081_VILS: VILS.join(',') });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 });
  await up; const zr = await zu; if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  let info = null;
  for (let i = 0; i < 120; i++) { try { const r = await fetch('http://localhost:3020/startinfo'); info = await r.json(); if (info && info.ok && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const vs = info.villages || []; const CS = {};
  for (const nm of VILS) {
    const V = vs.find((v) => v.name === nm); if (!V) { rec.per[nm] = { err: '없음' }; continue; }
    const C = await connect(V.vid); await sleep(4000);
    let o = null; for (let i = 0; i < 20 && !(o && o.rows.find((r) => r.vil === nm)); i++) { await sleep(1500); o = lastObs(); }
    const row = o && o.rows.find((r) => r.vil === nm);
    const P = { vid: V.vid, dist: row ? await walkTo(C, row.anc[0], row.anc[1]) : null, obs0: row || null };
    {   // 장부 닫는 동안 마을 요청은 줄을 선다(zone.js:9721) — 한 번만 보내고 줄 선 실행의 알림을 기다린다(두 번 팔기 0)
      const n0 = C.notices.length, mg0 = +C.inv.meat_game || 0, f0 = +C.inv.food || 0;
      P.sell = await sell(C, V.vid, 'meat_game', 6, 'meat_game');
      if (/닫는 중/.test(P.sell.exec)) { const tw = Date.now(); let hit = null; while (Date.now() - tw < 300000 && !(hit = C.notices.slice(n0).map((x) => x[1]).find((x) => /거래소에서|못 |없습니다|모자라/.test(x)))) await sleep(1000); await sleep(1500);
        P.sell.late = { notice: hit, gave: mg0 - (+C.inv.meat_game || 0), gotFood: (+C.inv.food || 0) - f0, waitMs: Date.now() - tw }; }
    }P.obs1 = (lastObs() || {}).rows || null; P.t = Date.now();
    rec.per[nm] = P; CS[nm] = { C, V }; save();
  }
  const t0 = Math.min(...Object.values(rec.per).filter((p) => p.t).map((p) => p.t));
  for (const d of MARKS) {
    while (Date.now() < t0 + d * DAY_MS) { await sleep(5000); for (const k in CS) send(CS[k].C, { type: 'input', seq: ++CS[k].C.seq, vx: 0, vy: 0 }); }
    const m = { day: d, t: Date.now(), obs: (lastObs() || {}).rows || null, quote: {} };
    for (const nm in CS) for (let k = 0; k < 40; k++) { const q = await ask(CS[nm].C, { type: 'village_trade_quote', vid: CS[nm].V.vid, give: 'meat_game', take: 'food', qty: 6 }); const qr0 = q.replies.find((r) => /quote/.test(r.type)) || null, qr = qr0 ? (qr0.quote || qr0) : null; m.quote[nm] = qr ? { take: qr.take, cap: qr.cap, capped: qr.capped, err: qr.err, tries: k + 1 } : { notice: q.notices.join(' / ').slice(0, 200), tries: k + 1 }; if (qr) break; const tw = Date.now(); while (Date.now() - tw < 240000 && !CS[nm].C.replies.slice(-3).some((x) => /quote/.test(x[1]) && x[0] > tw - 5000)) await sleep(1000); const late = CS[nm].C.replies.slice().reverse().find((x) => /quote/.test(x[1])); if (late && late[0] > tw - 5000) { const qq = late[2].quote || late[2]; m.quote[nm] = { take: qq.take, cap: qq.cap, capped: qq.capped, err: qq.err, late: Date.now() - tw }; break; } }
    rec.marks.push(m); save();
  }
  save(); console.log('DONE'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
