#!/usr/bin/env node
// (@regress 없음 — T1643 계측 · 러너 밖) 판 하나 = 홀더 없는 새 세계 + 새 손님 한 명 + 진단 훅. 끝에 JSON 한 줄(runs.jsonl 에 덧붙임).
//   쓰는 법: node t1643-run.js --engine chrome --arm <이름> --run N [--kbps 42.5|0] [--env K=V ...] [--watch 62] --jsonl <runs.jsonl>
//   --httpslow : 페이지·정적 그림도 늦춘다 — 3110 → 3010 중계를 세우고 잰 창을 http://localhost:3110/?lag=30 로 연다. 존 중계(3020 → 3021)와 http 중계(3110)가
//     **한 몫의 대역(--kbps)을 같이 나눠 쓴다**(한 사람의 한 줄 망 · 10 ms 마다 몫을 연결들이 돌아가며). 선행 창(가을 날 세우기)은 늦춤 없이 3010 으로 간다. JSON 줄 opts.httpslow:true.
//     central 주소: 클라는 '/zones' 를 상대 주소로 부른다(30-n-net.js) → 3110 을 타고 central 로 간다. '/zones' 답의 `central` 칸(localhost:3010)은 클라가 안 읽는다. 클라 코드에 3010 · location.port 박힌 데 없음(존은 wsUrl 3020 → 공유 중계).
//   팔 이름 → env: wb0 = T1529_WELCOME_BOX=0(끔) · wb1 = 기본(켬) (옛 두 팔 · 철 그대로 = 봄 0일).
//   [단풍 팔] wb0l0 · wb1l0 · wb0l1 · wb1l1 = (첫 묶음 끔/켬) × (단풍 T1629_LEAF_SEASON=0 끔/켬). 단풍 팔은 **전부 가을 한가운데 날(D.A_MID)** 에서 잰다:
//     서버를 E2E_GIVE=1 로 띄우고, 새 크롬 한 창이 먼저 들어가 `__e2e_clock {day:A_MID, night:false}` 를 세우고 닫는다(t1629-first.js 와 같은 길 — 서버 달력은 서버 전역이라
//     그 뒤 새로 접속하는 잰 창의 welcome 이 처음부터 가을 달력을 받는다 · 단풍 그림 받을지는 첫 접속 때의 철이 정한다). 시작 날 env · 손잡이는 없다(날은 마을 시뮬 econ 날 = DB 달력, E2E 시계가 그것보다 앞선다).
'use strict';
const fs = require('fs');
const L = require('../T1609_2026-12-04/t1609-lib'), P = require('../T1609_2026-12-04/t1609-page'), CP = require('../T1609_2026-12-04/t1609-corner-page');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ENG = arg('--engine', 'chrome'), ARM = arg('--arm', 'wb1'), RUN = +arg('--run', '1'), KBPS = +arg('--kbps', '42.5'), WATCH = +arg('--watch', '62');
const HTTPSLOW = A.includes('--httpslow');
const JSONL = arg('--jsonl', null), SEED = arg('--seed', '/home/user/t1643/empty.db'), PRE = +arg('--pre', '20');
const ENV = {}; A.forEach((a, i) => { if (a === '--env') { const [k, v] = A[i + 1].split('='); ENV[k] = v; } });
const AM = /^wb([01])l([01])$/.exec(ARM), LEAFARM = !!AM;
if (ARM === 'wb0' || (AM && AM[1] === '0')) ENV.T1529_WELCOME_BOX = '0';
if (AM && AM[2] === '0') ENV.T1629_LEAF_SEASON = '0';
if (LEAFARM) ENV.E2E_GIVE = '1';
const L29 = LEAFARM ? require('../../scripts/t1629-lib') : null;
const SEASON_NAMES = L29 ? new Set(L29.SEASON_ARR) : null;
const { sleep } = L;
// 진단 훅(화면에 안 보임) — REC(나간 · 들어온 onboarding_*) 위에: 소켓 닫힘 · 인사 · 의뢰 · 상태 · 근접 판정이 처음 참이 된 시각(200 ms 표본)
const HOOK2 = `
  const R = window.__R; R.sockClose = []; R.first = {}; R.nearLog = [];
  { const seen = new WeakSet(); const S1 = WebSocket.prototype.send; WebSocket.prototype.send = function (x) { try { if (!seen.has(this)) { seen.add(this); const u = String(this.url || '').slice(-30); this.addEventListener('close', (e) => { if (R.sockClose.length < 20) R.sockClose.push({ t: Math.round(performance.now()), code: e.code, clean: e.wasClean, u }); }); } } catch (e) {} return S1.call(this, x); }; }
  setInterval(() => { try { const t = Math.round(performance.now()); const f = R.first;
    if (window.__onbState && f.state == null) f.state = t; if (window.__onbGreet && f.greet == null) f.greet = t; if (window.__onbQuest && f.quest == null) f.quest = t;
    if (window.__evNearVid != null && f.near == null) f.near = t;
    const e = window.__evDbg; if (e && R.nearLog.length < 6 && (!R.nearLog.length || JSON.stringify(R.nearLog[R.nearLog.length - 1].e) !== JSON.stringify(e))) R.nearLog.push({ t, e, vid: window.__evNearVid == null ? null : window.__evNearVid });
  } catch (e) {} }, 200);
  window.__tClick = null; return true;`;
// [단풍 칸] 프레임마다 (고른 철 판 ↔ 그린 판) — t1629-first.js HOOK 과 같은 잣대. 단풍 켠 판에서만 계산(끔은 비용 0) · 세계 안 프레임 400 개까지.
const HOOK3 = (names) => {
  const S = new Set(names); const Q = window.__lf = { fr: 0, held: 0, firstHeldT: null, doneT: null, calFirst: null, miss: 0, firstMissT: null, ok: 0, firstOkT: null, lastMissT: null, maxPickedMissing: 0 };
  const o = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => o((ts) => { cb(ts); try {
    if (Q.fr > 400) return; const g = document.getElementById('game'); if (!(g && !g.classList.contains('hidden'))) return;
    const t = Math.round(performance.now()); const H = window.__leafHold ? window.__leafHold() : null;
    if (H && H.held > 0 && !H.done) { Q.held++; if (Q.firstHeldT == null) Q.firstHeldT = t; return; }
    if (!(window.__inWorld && window.__inWorld())) return;
    const C = (typeof myCalendar !== 'undefined' && myCalendar) ? myCalendar : null; if (C && Q.calFirst == null) Q.calFirst = { season: C.season, day: C.day };
    if (!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.leafSeason) || !C || !window.__treeSpeciesTable || !window.__treeSpeciesTable() || !window.__leafPlates) return;
    const P = window.__leafPlates([C]); if (!P || !P.trees.length) return; Q.fr++;
    let picked = 0, drawn = 0; P.trees.forEach((tr, i) => { const p = P.dict[P.rows[i].charCodeAt(0) - 48], d = window.__treeSpriteFor(tr[0], tr[1], tr[2], false) || ''; if (S.has(p)) picked++; if (S.has(d)) drawn++; });
    if (picked > 0 && drawn < picked) { Q.miss++; if (Q.firstMissT == null) Q.firstMissT = t; Q.lastMissT = t; Q.maxPickedMissing = Math.max(Q.maxPickedMissing, picked - drawn); } else if (picked > 0) { Q.ok++; if (Q.firstOkT == null) Q.firstOkT = t; }
  } catch (e) {} });
  setInterval(() => { try { const H = window.__leafHold ? window.__leafHold() : null; if (H && H.done && Q.doneT == null) Q.doneT = Math.round(performance.now()); } catch (e) {} }, 25);
  return true;
};
const SNAP = `const R = window.__R; const LFQ = window.__lf || null; const c = typeof myCalendar !== 'undefined' ? myCalendar : null; return { tClick: window.__tClick, first: R.first, onbIn: R.onbIn, onbOut: R.onbOut, sockClose: R.sockClose, nearLog: R.nearLog, near: window.__evNearVid == null ? null : window.__evNearVid, cal: c ? { season: c.season, day: c.day, dos: c.dayOfSeason } : null, errs: R.errs.slice(0, 5), leaf: (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.leafSeason) ? uiCfg.leafSeason : null, hold: window.__leafHold ? window.__leafHold() : null, lf: LFQ, now: Math.round(performance.now()) };`;
// [--httpslow] 공유 토큰 통 늦춤 중계 — 중계 여럿이 한 몫(kbps)을 나눠 쓴다: 10 ms 마다 kbps*1024/100 바이트를, 대기 있는 연결들에 돌아가며(시작 칸을 매번 한 칸씩 돌림) 나눠 준다. L.NET 에 같이 센다.
function sharedSlow(kbps) {
  const per = Math.max(1, Math.floor(kbps * 1024 / 100)), conns = new Set(), servers = []; let rr = 0;
  const iv = setInterval(() => {
    const act = [...conns].filter((k) => k.q.length); let budget = per;
    if (act.length) {
      rr = (rr + 1) % act.length; let idle = 0;
      for (let i = 0; budget > 0 && idle < act.length; i = (i + 1) % act.length) {   // 한 바퀴 돌며 연결마다 조금씩(64 B 단위가 아니라 남은 몫 / 대기 연결 수)
        const k = act[(i + rr) % act.length]; if (!k.q.length) { idle++; continue; }
        const give = Math.min(budget, Math.max(1, Math.ceil(per / act.length))); idle = 0;
        let n = give; while (n > 0 && k.q.length) { const b = k.q[0]; if (b.length <= n) { k.c.write(b); L.NET.sent += b.length; n -= b.length; k.qn -= b.length; k.q.shift(); } else { k.c.write(b.subarray(0, n)); L.NET.sent += n; k.q[0] = b.subarray(n); k.qn -= n; n = 0; } }
        budget -= give - n;
        if (k.qn < (2 << 20)) k.t.resume();
        if (k.tEnd && !k.q.length) { k.c.end(); conns.delete(k); }
      }
    }
    for (const k of [...conns]) if (k.tEnd && !k.q.length) { try { k.c.end(); } catch (e) {} conns.delete(k); }
  }, 10);
  function listen(lp, target) {
    const srv = require('net').createServer((c) => {
      L.NET.conns++;
      const t = require('net').connect(target, '127.0.0.1'); c.pipe(t);
      const k = { c, t, q: [], qn: 0, tEnd: false }; conns.add(k);
      t.on('data', (b) => { L.NET.down += b.length; k.q.push(b); k.qn += b.length; if (k.qn > (8 << 20)) t.pause(); });
      t.on('end', () => { k.tEnd = true; });
      const kill = () => { conns.delete(k); try { c.destroy(); } catch (e) {} try { t.destroy(); } catch (e) {} };
      c.on('error', kill); t.on('error', kill); c.on('close', kill);
    });
    srv.listen(lp, '127.0.0.1'); servers.push(srv); return srv;
  }
  return { listen, close() { clearInterval(iv); for (const s of servers) { try { s.close(); } catch (e) {} } for (const k of conns) { try { k.c.destroy(); } catch (e) {} try { k.t.destroy(); } catch (e) {} } conns.clear(); } };
}
(async () => {
  const out = { arm: ARM, engine: ENG, run: RUN, kbps: KBPS, env: ENV, opts: { httpslow: HTTPSLOW }, at: new Date().toISOString() };
  const t00 = Date.now(); let world = null, E = null;
  try {
    world = await L.bootWorld({ seed: SEED, env: ENV, kbps: KBPS, tmpPrefix: '/tmp/t1643w-' });
    if (HTTPSLOW && KBPS > 0) {   // 존 중계(lib 것, 따로 몫)를 내리고 공유 통 중계로 3020 → 3021 · 3110 → 3010 을 다시 세운다
      await new Promise((r) => world.proxy.close(r)); const SS = sharedSlow(KBPS);
      for (let k = 0; k < 20; k++) { try { SS.listen(3020, 3021); break; } catch (e) { await sleep(100); } }
      SS.listen(3110, 3010); world.proxy = SS;
    }
    await sleep(PRE * 1000);
    if (LEAFARM) {   // 선행 창 — 서버 시계를 가을 한가운데로 세우고 닫는다(잰 창이 처음부터 가을 달력을 받게)
      const E0 = await L.open(ENG);
      try {
        await E0.goto('http://localhost:3010/?lag=30');
        let r0 = false; for (let k = 0; k < 480 && !r0; k++) { try { r0 = !!(await E0.exA(P.READY)); } catch (e) {} if (!r0) await sleep(250); }
        await E0.exA(`document.getElementById('enter').click(); return true;`);
        let e0 = false; for (let k = 0; k < 720 && !e0; k++) { try { e0 = !!(await E0.exA(P.ENTERED)); } catch (e) {} if (!e0) await sleep(250); }
        if (!e0) throw new Error('선행 창 입장 못 함');
        for (let k = 0; k < 3; k++) { await E0.exA(`window.__sendPrimary({ type: '__e2e_clock', day: ${L29.D.A_MID}, night: false }); return true;`); await sleep(1200); }
        out.clockPre = { day: L29.D.A_MID, cal: await E0.exA(`return typeof myCalendar !== 'undefined' && myCalendar ? { season: myCalendar.season, day: myCalendar.day } : null;`) };
      } finally { await E0.close().catch(() => {}); }
      await sleep(1500);
    }
    E = await L.open(ENG); out.ua = E.ua;
    const LF = { cons: [], reqs: [] };   // 콘솔(첫 그림 기다림 줄) · 철 판 그림 받은 바이트
    if (E.page) {
      E.page.on('console', (m) => { const x = m.text(); if (/\[T1629\]/.test(x)) LF.cons.push({ t: Date.now(), x: x.slice(0, 160) }); });
      E.page.on('requestfinished', async (rq) => { try { const u = rq.url(); const stem = u.replace(/[?#].*$/, '').replace(/^.*\//, '').replace(/\.(png|webp)$/, ''); if (SEASON_NAMES && SEASON_NAMES.has(stem)) { const z = await rq.sizes(); LF.reqs.push(z.responseBodySize + z.responseHeadersSize); } } catch (e) {} });
    }
    await E.goto(HTTPSLOW ? 'http://localhost:3110/?lag=30' : 'http://localhost:3010/?lag=30');
    let ready = false; for (let k = 0; k < 480 && !ready; k++) { try { ready = !!(await E.exA(P.READY)); } catch (e) {} if (!ready) await sleep(250); }
    if (!ready) throw new Error('로비 안 섬');
    await E.exA(P.HOOK); await E.exA(CP.REC); await E.exA(HOOK2);
    if (LEAFARM) await E.exA('(' + HOOK3.toString() + ')(' + JSON.stringify(L29.SEASON_ARR) + '); return true;');
    const b0 = L.NET.sent; const iv = []; const sampT = setInterval(() => iv.push([Date.now(), L.NET.sent]), 50);
    await E.exA(`window.__tClick = performance.now(); window.__ep = Date.now() - performance.now(); document.getElementById('enter').click(); return true;`);
    let entered = false; for (let k = 0; k < 720 && !entered; k++) { try { entered = !!(await E.exA(P.ENTERED)); } catch (e) {} if (!entered) await sleep(250); }
    out.entered = entered; if (!entered) throw new Error('입장 못 함');
    // 클릭 뒤 WATCH 초까지 지켜본다(첫 의뢰가 먼저 오면 4초 더 보고 끝)
    const tEnd = Date.now() + WATCH * 1000; let snap = null;
    while (Date.now() < tEnd) { await sleep(1000); snap = await E.exA(SNAP); if (snap.first.greet != null) { await sleep(6000); break; } }
    snap = await E.exA(SNAP); clearInterval(sampT);
    out.load = await E.exA(P.LOADREPORT); const at = (out.load && out.load.at) || {};
    const ep = await E.exA('return window.__ep;'); const bytesAt = (tp) => { const te = ep + tp; let b = iv[0]; for (const s of iv) { if (s[0] <= te) b = s; else break; } return b; };
    const rel = (k) => (at[k] != null && at.click != null ? +((at[k] - at.click) / 1000).toFixed(2) : null);
    const sec = (t) => (t == null || snap.tClick == null ? null : +((t - snap.tClick) / 1000).toFixed(2));
    const fr = at.frame1 != null ? bytesAt(at.frame1) : null;
    out.res = { arm: ARM, engine: ENG, run: RUN, kbps: KBPS, httpslow: HTTPSLOW, frame1Sec: rel('frame1'), welcomeSec: rel('welcomeRx'), recvKB: fr ? +((fr[1] - b0) / 1024).toFixed(1) : null, recvKBTotal: +((L.NET.sent - b0) / 1024).toFixed(1),
      greetSec: sec(snap.first.greet), questSec: sec(snap.first.quest), stateSec: sec(snap.first.state), nearSec: sec(snap.first.near), cal: snap.cal,
      onbStateAsks: snap.onbOut.filter((m) => m.type === 'onboarding_state').length, sockCloses: snap.sockClose.length,
      greetLines: (snap.onbIn.find((m) => m.kind === 'greet') || {}).lines == null ? null : snap.onbIn.find((m) => m.kind === 'greet').lines, greetHasQuest: snap.onbIn.some((m) => m.kind === 'greet' && m.quest),
      calFirst: snap.lf ? snap.lf.calFirst : null, leafOn: !!snap.leaf };
    if (LEAFARM) {
      const hd = LF.cons.find((c) => /기다림 \d+ms/.test(c.x) && !/시한/.test(c.x)), cap = LF.cons.find((c) => /시한/.test(c.x)), q = snap.lf;
      const heldMs = hd ? +/기다림 (\d+)ms/.exec(hd.x)[1] : (q && q.firstHeldT != null && q.doneT != null ? q.doneT - q.firstHeldT : null);
      out.res.leafHoldMs = snap.leaf ? (cap ? 3000 : (heldMs != null ? heldMs : 0)) : null;      // 첫 그림을 실제로 미룬 ms(콘솔 "[T1629] 첫 그림 전 철 판 기다림 Nms" · 상한이면 3000)
      out.res.leafHoldFrames = q ? q.held : null;                                                  // 미룬 rAF 프레임 수
      out.res.leafCapHit = snap.leaf ? !!cap : null;                                                // 3 초 상한에 닿았나(콘솔 "시한 넘음" 줄)
      if (!snap.leaf) { out.res.summerFirst = null; out.res.summerFirstWhy = '단풍 끔 — 철 판을 고르지 않음'; }
      else if (!q || !q.fr) { out.res.summerFirst = null; out.res.summerFirstWhy = '그린 프레임 표본 0(나무 · 종 표 없음)'; }
      else { out.res.summerFirst = q.miss > 0; out.res.summerFirstWhy = `표본 ${q.fr} 프레임 · 고른 철 판보다 덜 그린 프레임 ${q.miss}(최대 ${q.maxPickedMissing} 그루 · 첫 ${q.firstMissT != null && snap.tClick != null ? ((q.firstMissT - snap.tClick) / 1000).toFixed(2) : null}초 · 마지막 ${q.lastMissT != null && snap.tClick != null ? ((q.lastMissT - snap.tClick) / 1000).toFixed(2) : null}초) · 다 맞은 프레임 ${q.ok}`; out.res.leafMissFrames = q.miss; out.res.leafFirstOkSec = q.firstOkT != null && snap.tClick != null ? +((q.firstOkT - snap.tClick) / 1000).toFixed(2) : null; }
      out.res.leafKB = +(LF.reqs.reduce((a, b) => a + b, 0) / 1024).toFixed(1); out.res.leafFiles = LF.reqs.length;   // 받은 철 판(가을 · 겨울) 그림 바이트(헤더 포함) · 파일 수
      out.res.autumn = !!(snap.cal && snap.cal.season === 'autumn') && !!(snap.lf && snap.lf.calFirst && snap.lf.calFirst.season === 'autumn');
    }
    const missed = snap.first.greet == null;
    if (missed) out.res.hookAll = { onbIn: snap.onbIn, onbOut: snap.onbOut, sockClose: snap.sockClose, nearLog: snap.nearLog, near: snap.near, first: snap.first, errs: snap.errs, tClick: snap.tClick, now: snap.now };
    out.res.missed62 = snap.first.greet == null; out.res.questMissed62 = snap.first.quest == null;
    out.zoneErr = (world.z._o.match(/[^\n]*(?:Error|Exception|Uncaught|FATAL)[^\n]*/g) || []).slice(0, 4);
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  try { if (E) await E.close(); } catch (e) {}
  out.totalSec = Math.round((Date.now() - t00) / 1000);
  L.killAll(world);
  const line = JSON.stringify(Object.assign({}, out.res || { arm: ARM, engine: ENG, run: RUN, kbps: KBPS, httpslow: HTTPSLOW }, { opts: { httpslow: HTTPSLOW }, err: out.err, zoneErr: out.zoneErr && out.zoneErr.length ? out.zoneErr : undefined, totalSec: out.totalSec }));
  if (JSONL) fs.appendFileSync(JSONL, line + '\n');
  console.log(line.slice(0, 600)); process.exit(0);
})();
