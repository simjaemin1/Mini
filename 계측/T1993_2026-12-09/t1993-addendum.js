#!/usr/bin/env node
// (@regress 없음 — T1993 덧붙임 · 러너 밖) 불 꺼진 집에서 플레이어가 보는 글 — 화면 + 글 값만(글 고침 0).
//   쓰는 법: DISPLAY=:99 node t1993-addendum.js --where in|out --outdir <dir>
//   빈 세계 사본 · 들 한가운데(5184,5216)에 5×5칸 집(바닥 · 벽 · 열린 문) + 집 안 꺼진 모닥불 1 · 1월 15일 밤(__e2e_clock) · 빠른 망.
'use strict';
const path = require('path'), fs = require('fs');
const L = require('../T1609_2026-12-04/t1609-lib'), P = require('../T1609_2026-12-04/t1609-page');
const Cal = require('../../server/calendar');
const { DatabaseSync } = require('node:sqlite');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const WHERE = arg('--where', 'in'), OUT = arg('--outdir', '/tmp/t1993a'), SEED = '/home/user/t1643/empty.db', SZ = 32;
fs.mkdirSync(OUT, { recursive: true });
const { sleep } = L; const TOK = '1993' + 'a'.repeat(60), PID = 'anon_T1993me';
const SPOT = WHERE === 'in' ? [5184, 5216] : [5184, 5520], FIRE = [5152, 5232];
const CELLS = []; for (let x = 160; x <= 164; x++) for (let y = 161; y <= 165; y++) CELLS.push([x, y]);
function prep(dbp) {
  require('child_process').execFileSync(process.execPath, ['-e', "require(process.argv[1])", path.join(__dirname, '../../server/zone-local-db.js')], { env: Object.assign({}, process.env, { DB_PATH: dbp }), stdio: 'ignore' });   // 빈 사본에 표 틀을 먼저 만든다
  const db = new DatabaseSync(dbp), now = Date.now(), ins = db.prepare('INSERT INTO buildings (type, owner_id, owner_name, x, y, data, created_at, village_id) VALUES (?,?,?,?,?,?,?,NULL)');
  const S = new Set(CELLS.map(([x, y]) => x + ',' + y)); const door = [162, 166, 'N'];
  for (const [x, y] of CELLS) ins.run('floor', 'e2e', 'E2E', x * SZ, y * SZ, JSON.stringify({ floor: 0 }), now);
  const edges = []; for (const [x, y] of CELLS) { if (!S.has(x + ',' + (y - 1))) edges.push([x, y, 'N']); if (!S.has(x + ',' + (y + 1))) edges.push([x, y + 1, 'N']); if (!S.has((x + 1) + ',' + y)) edges.push([x, y, 'E']); if (!S.has((x - 1) + ',' + y)) edges.push([x - 1, y, 'E']); }
  for (const [x, y, s] of edges) { const d = x === door[0] && y === door[1] && s === door[2]; ins.run(d ? 'door' : 'wall', 'e2e', 'E2E', x * SZ, y * SZ, JSON.stringify(d ? { side: s, floor: 0, open: true } : { side: s, floor: 0 }), now); }
  ins.run('campfire', 'e2e', 'E2E', FIRE[0], FIRE[1], JSON.stringify({ floor: 0, fire: { lit: false, lumps: [], hrs: 0, s: 0 } }), now);
  db.close();
}
function seedC(dbp) { const db = new DatabaseSync(dbp), now = Date.now(); db.prepare('INSERT INTO players (player_id, name, color, guest_token, created_at, last_seen, last_zone, last_x, last_y, tools_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(PID, 't1993me', '#5a9ae0', TOK, now, now, 'hanbando', SPOT[0], SPOT[1], JSON.stringify({ lastSeenDay: 99999 })); db.close(); }
(async () => {
  const out = { where: WHERE, spot: SPOT, fire: FIRE }; let world = null, E = null;
  try {
    world = await L.bootWorld2({ seed: SEED, env: { E2E_GIVE: '1' }, kbps: 0, tmpPrefix: '/tmp/t1993a-', centralSeed: seedC, zoneDbPrep: prep });
    await sleep(15000);
    E = await L.open('chrome'); const URL0 = 'http://localhost:3010/?lag=30';
    await E.goto(URL0); await E.exA("try { localStorage.setItem('durango_guest_token', arguments[0]); } catch (e) {} return 1;", [TOK]); await E.goto(URL0);
    for (let k = 0; k < 480; k++) { let r = false; try { r = !!(await E.exA(P.READY)); } catch (e) {} if (r) break; await sleep(250); }
    await E.exA(P.CLICK); for (let k = 0; k < 480; k++) { let r = false; try { r = !!(await E.exA(P.ENTERED)); } catch (e) {} if (r) break; await sleep(250); }
    const day = Cal.dayOf(2, 1, 15); out.day = day;
    for (let k = 0; k < 3; k++) { await E.exA(`window.__sendPrimary({ type: '__e2e_clock', day: ${day}, night: true }); return true;`); await sleep(1500); }
    await sleep(8000);
    const clock = () => E.exA(`window.__sendPrimary({ type: '__e2e_clock', day: ${day}, night: true }); return true;`);
    await clock(); await sleep(2500);
    const HUD = `const wb = document.getElementById('wxBadge'); const w = (typeof myWeather !== 'undefined') ? myWeather : null;
      return { wbHidden: wb ? (wb.hidden || wb.offsetParent === null) : null, wbText: wb ? wb.textContent.trim() : null, wbTitle: wb ? wb.title : null, wbId: wb ? (wb.id || wb.className) : null, weather: w ? { ko: w.ko, tempC: w.tempC, cold: w.cold, shelter: w.shelter, cut: w.cut, night: w.night, insC: w.insC, snow: w.snow } : null, cal: (typeof myCalendar !== 'undefined' && myCalendar) ? { month: myCalendar.month, dom: myCalendar.dom, season: myCalendar.season } : null };`;
    out.hud = await E.exA(HUD);
    out.pos = await E.exA("return (typeof window.__getSrvAbs === 'function') ? window.__getSrvAbs() : null;").catch(() => null);
    await E.shot(path.join(OUT, `a_${WHERE}_full.png`));
    if (WHERE === 'in') {
      // 꺼진 모닥불 우클릭 — 대상 위 화면 좌표
      const s = await E.exA(`return window.__w2s ? window.__w2s(${FIRE[0] + (out.pos ? out.pos.x - SPOT[0] : 0)}, ${FIRE[1] + (out.pos ? out.pos.y - SPOT[1] : 0)}) : null;`); out.fireScreen = s;
      if (s) {
        const pg = E.page; await pg.mouse.move(s.px, s.py - 27); await sleep(400); await pg.mouse.click(s.px, s.py - 27, { button: 'right' }); await sleep(900);
        out.menu = await E.exA("const m = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /꺼진 모닥불|땔감/.test(e.textContent || '') && e.offsetParent !== null).map((e) => e.textContent.trim()).slice(0, 8); return m;");
        await E.shot(path.join(OUT, 'a_in_menu.png'));
        await pg.keyboard.press('Escape'); await sleep(500);
      }
      out.fireWin = await E.exA("const e = [...document.querySelectorAll('.hint')].map((x) => x.textContent.trim()).filter((t) => /불이 꺼져|꺼질 때까지|땔감/.test(t)); return e.slice(0, 5);");
      await E.shot(path.join(OUT, 'a_in_after.png'));
    }
    out.notice = await E.exA("const n = document.getElementById('notice') || document.querySelector('.notice'); return n ? n.textContent.trim() : null;");
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  fs.writeFileSync(path.join(OUT, `a_${WHERE}.json`), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out).slice(0, 1500));
  try { if (E) await E.close(); } catch (e) {} try { L.killAll(world); } catch (e) {}
  process.exit(0);
})();
