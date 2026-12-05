#!/usr/bin/env node
// (@regress 없음 — T1643 계측 · 러너 밖) 판 하나 = 홀더 없는 새 세계 + 새 손님 한 명 + 진단 훅. 끝에 JSON 한 줄(runs.jsonl 에 덧붙임).
//   쓰는 법: node t1643-run.js --engine chrome --arm <이름> --run N [--kbps 42.5|0] [--env K=V ...] [--watch 62] --jsonl <runs.jsonl>
//   팔 이름 → env: wb0 = T1529_WELCOME_BOX=0(끔) · wb1 = 기본(켬) · 단풍 팔은 --env T1629_LEAF_SEASON=0|(없음) 로 따로 넘긴다.
'use strict';
const fs = require('fs');
const L = require('../T1609_2026-12-04/t1609-lib'), P = require('../T1609_2026-12-04/t1609-page'), CP = require('../T1609_2026-12-04/t1609-corner-page');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ENG = arg('--engine', 'chrome'), ARM = arg('--arm', 'wb1'), RUN = +arg('--run', '1'), KBPS = +arg('--kbps', '42.5'), WATCH = +arg('--watch', '62');
const JSONL = arg('--jsonl', null), SEED = arg('--seed', '/home/user/t1643/empty.db'), PRE = +arg('--pre', '20');
const ENV = {}; A.forEach((a, i) => { if (a === '--env') { const [k, v] = A[i + 1].split('='); ENV[k] = v; } });
if (ARM === 'wb0') ENV.T1529_WELCOME_BOX = '0';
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
const SNAP = `const R = window.__R; const c = typeof myCalendar !== 'undefined' ? myCalendar : null; return { tClick: window.__tClick, first: R.first, onbIn: R.onbIn, onbOut: R.onbOut, sockClose: R.sockClose, nearLog: R.nearLog, near: window.__evNearVid == null ? null : window.__evNearVid, cal: c ? { season: c.season, day: c.day, dos: c.dayOfSeason } : null, errs: R.errs.slice(0, 5), leaf: (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.leafSeason) ? uiCfg.leafSeason : null, hold: window.__leafHold ? window.__leafHold() : null, now: Math.round(performance.now()) };`;
(async () => {
  const out = { arm: ARM, engine: ENG, run: RUN, kbps: KBPS, env: ENV, at: new Date().toISOString() };
  const t00 = Date.now(); let world = null, E = null;
  try {
    world = await L.bootWorld({ seed: SEED, env: ENV, kbps: KBPS, tmpPrefix: '/tmp/t1643w-' });
    await sleep(PRE * 1000);
    E = await L.open(ENG); out.ua = E.ua;
    await E.goto('http://localhost:3010/?lag=30');
    let ready = false; for (let k = 0; k < 480 && !ready; k++) { try { ready = !!(await E.exA(P.READY)); } catch (e) {} if (!ready) await sleep(250); }
    if (!ready) throw new Error('로비 안 섬');
    await E.exA(P.HOOK); await E.exA(CP.REC); await E.exA(HOOK2);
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
    out.res = { arm: ARM, engine: ENG, run: RUN, kbps: KBPS, frame1Sec: rel('frame1'), welcomeSec: rel('welcomeRx'), recvKB: fr ? +((fr[1] - b0) / 1024).toFixed(1) : null, recvKBTotal: +((L.NET.sent - b0) / 1024).toFixed(1),
      greetSec: sec(snap.first.greet), questSec: sec(snap.first.quest), stateSec: sec(snap.first.state), nearSec: sec(snap.first.near), cal: snap.cal,
      onbStateAsks: snap.onbOut.filter((m) => m.type === 'onboarding_state').length, sockCloses: snap.sockClose.length,
      leafHoldHitCap: snap.hold ? snap.hold : null, summerFirst: null, summerFirstWhy: ENV.T1629_LEAF_SEASON === undefined && snap.leaf ? '켬 — 재지 않음(이 판 도구에 훅 없음)' : '단풍 코드 없음/끔' };
    const missed = snap.first.greet == null;
    if (missed) out.res.hookAll = { onbIn: snap.onbIn, onbOut: snap.onbOut, sockClose: snap.sockClose, nearLog: snap.nearLog, near: snap.near, first: snap.first, errs: snap.errs, tClick: snap.tClick, now: snap.now };
    out.res.missed62 = snap.first.greet == null; out.res.questMissed62 = snap.first.quest == null;
    out.zoneErr = (world.z._o.match(/[^\n]*(?:Error|Exception|Uncaught|FATAL)[^\n]*/g) || []).slice(0, 4);
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  try { if (E) await E.close(); } catch (e) {}
  out.totalSec = Math.round((Date.now() - t00) / 1000);
  L.killAll(world);
  const line = JSON.stringify(Object.assign({}, out.res || { arm: ARM, engine: ENG, run: RUN, kbps: KBPS }, { err: out.err, zoneErr: out.zoneErr && out.zoneErr.length ? out.zoneErr : undefined, totalSec: out.totalSec }));
  if (JSONL) fs.appendFileSync(JSONL, line + '\n');
  console.log(line.slice(0, 600)); process.exit(0);
})();
