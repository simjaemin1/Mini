#!/usr/bin/env node
// (@regress 없음 — T1643 계측 · 러너 밖) 판 하나 = 홀더 없는 새 세계 + 새 손님 한 명 + 진단 훅. 끝에 JSON 한 줄(runs.jsonl 에 덧붙임).
//   쓰는 법: node t1643-run.js --engine chrome --arm <이름> --run N [--kbps 42.5|0] [--env K=V ...] [--watch 62] --jsonl <runs.jsonl>
//   차례 강제 옵션(제품 코드 무변 · 크롬만 · 판마다 JSON 줄 `opts` 에 남는다):
//     --cpu N          크롬 CPU N배 늦춤(CDP Emulation.setCPUThrottlingRate · 「들어가기」 누르기 직전에 건다)
//     --jitter MS      존 소켓(:3020) 메시지마다 0..MS ms 무작위 지연(소켓 안 차례는 지킨다 · 씨앗 --jseed N 로 재현)
//     --force 가|나|다|라 [--force-ms MS]   가 = 건물 꼬리(buildings_spawn · road_cells)만 MS(15000) 늦춰 onboarding_* 가 먼저 닿게
//                         나 = onboarding_state 답을 MS(2500 ≈ 800 ms 다시 묻기 3번) 모았다가 거꾸로 한꺼번에
//                         다 = welcome 의 simVillages 를 비워 주고 MS(12000) 뒤 sim_village_add 로 채움(근접 판정이 마을 없이 먼저 돎)
//                         라 = 첫 onboarding_greet 을 보낸 MS(400) 뒤 소켓을 닫음(onbGreeted 한 번뿐 가드 시험 · 보조)
//     중계(42.5 KB/s)는 t1609-lib slowProxy 가 TCP 바이트 단위(10 ms 마다 425 B)라 메시지를 모른다 → 메시지 지연은 페이지 안(WebSocket onmessage 감싸기)에서 한다.
//   팔 이름 → env: wb0 = T1529_WELCOME_BOX=0(끔) · wb1 = 기본(켬) · 단풍 팔은 --env T1629_LEAF_SEASON=0|(없음) 로 따로 넘긴다.
'use strict';
const fs = require('fs');
const L = require('../T1609_2026-12-04/t1609-lib'), P = require('../T1609_2026-12-04/t1609-page'), CP = require('../T1609_2026-12-04/t1609-corner-page');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ENG = arg('--engine', 'chrome'), ARM = arg('--arm', 'wb1'), RUN = +arg('--run', '1'), KBPS = +arg('--kbps', '42.5'), WATCH = +arg('--watch', '62');
const JSONL = arg('--jsonl', null), SEED = arg('--seed', '/home/user/t1643/empty.db'), PRE = +arg('--pre', '20');
const ENV = {}; A.forEach((a, i) => { if (a === '--env') { const [k, v] = A[i + 1].split('='); ENV[k] = v; } });
if (ARM === 'wb0') ENV.T1529_WELCOME_BOX = '0';
const CPU = +arg('--cpu', 0), JIT = +arg('--jitter', 0), JSEED = +arg('--jseed', RUN * 7919 + 1);
const FORCE = ({ ga: '가', na: '나', da: '다', ra: '라' })[arg('--force', '')] || arg('--force', ''), FMS = arg('--force-ms', null);
if (FORCE && !['가', '나', '다', '라'].includes(FORCE)) { console.error('--force 는 가|나|다|라'); process.exit(2); }
if ((CPU || JIT || FORCE) && ENG !== 'chrome') { console.error('차례 강제 옵션은 크롬만'); process.exit(2); }
const OPTS = { cpu: CPU || undefined, jitter: JIT || undefined, jseed: JIT ? JSEED : undefined, force: FORCE || undefined, forceMs: FORCE ? +(FMS || ({ 가: 15000, 나: 2500, 다: 12000, 라: 400 })[FORCE]) : undefined };
// 페이지 안 메시지 지연기(addInitScript) — 존 소켓(:3020)의 onmessage 를 감싸 유형(`"type":"…"`)별로 늦춘다. welcome 앞(welcome_head 포함)은 건드리지 않는다.
const INIT = `(() => { const C = window.__T1643 = ${JSON.stringify(OPTS)}; C.log = []; let seed = ${JSEED} >>> 0 || 1;
  const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const typeOf = (d) => { if (typeof d !== 'string') return ''; const m = /"type"\s*:\s*"([A-Za-z_0-9]+)"/.exec(d.slice(0, 200)); return m ? m[1] : ''; };
  const game = (ws) => String(ws.url || '').indexOf(':3020') >= 0;
  const note = (ty, ms, why) => { if (C.log.length < 80) C.log.push({ t: Math.round(performance.now()), ty, ms: Math.round(ms), why }); };
  const od = Object.getOwnPropertyDescriptor(WebSocket.prototype, 'onmessage');
  const wrap = (ws, fn) => function (ev) {
    const self = this, now = performance.now(), ty = typeOf(ev.data); let r = 0, ev2 = ev;
    if (ty === 'welcome') ws.__w = now;
    if (ws.__w == null || ty === 'welcome' || ty === 'welcome_head') return fn.call(self, ev);
    if (C.jitter) { r = Math.max(rnd() * C.jitter, (ws.__lj || 0) - now); ws.__lj = now + r; note(ty, r, 'jitter'); }
    if (C.force === '가' && (ty === 'buildings_spawn' || ty === 'road_cells')) { r += C.forceMs; note(ty, r, '가'); }
    if (C.force === '나' && ty === 'onboarding_state') {
      (ws.__hold || (ws.__hold = [])).push(ev);
      if (!ws.__ht) ws.__ht = setTimeout(() => { const q = ws.__hold.reverse(); ws.__hold = []; ws.__ht = null; note('onboarding_state', C.forceMs, '나 거꾸로 ' + q.length); for (const e of q) fn.call(self, e); }, C.forceMs);
      return;
    }
    if (C.force === '다' && ty === 'welcome') return fn.call(self, ev);
    if (r > 0) setTimeout(() => fn.call(self, ev2), r); else fn.call(self, ev2);
  };
  const wrap2 = (ws, fn) => { const f = wrap(ws, fn); return function (ev) {
    if (C.force === '다' && typeOf(ev.data) === 'welcome' && !ws.__vil) { try { const m = JSON.parse(ev.data); ws.__vil = m.simVillages || []; m.simVillages = []; note('welcome', C.forceMs, '다 마을 ' + ws.__vil.length + ' 비움');
      const self = this; setTimeout(() => { for (const v of ws.__vil) fn.call(self, new MessageEvent('message', { data: JSON.stringify({ type: 'sim_village_add', village: v }) })); note('sim_village_add', C.forceMs, '다 채움'); }, C.forceMs);
      return f.call(this, new MessageEvent('message', { data: JSON.stringify(m) })); } catch (e) { note('welcome', 0, '다 실패 ' + e.message); } }
    return f.call(this, ev); }; };
  Object.defineProperty(WebSocket.prototype, 'onmessage', { configurable: true, enumerable: true, get() { return od.get.call(this); }, set(fn) { od.set.call(this, (typeof fn === 'function' && game(this)) ? wrap2(this, fn) : fn); } });
  const S0 = WebSocket.prototype.send;
  WebSocket.prototype.send = function (x) { if (C.force === '라' && !C.closed && game(this) && typeof x === 'string' && x.indexOf('"onboarding_greet"') >= 0) { C.closed = true; const w = this; note('onboarding_greet', C.forceMs, '라 소켓 닫기 예약'); setTimeout(() => { try { w.close(4000, 't1643'); } catch (e) {} }, C.forceMs); } return S0.call(this, x); };
})();`;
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
    if (CPU || JIT || FORCE) await E.page.addInitScript(INIT);
    await E.goto('http://localhost:3010/?lag=30');
    let ready = false; for (let k = 0; k < 480 && !ready; k++) { try { ready = !!(await E.exA(P.READY)); } catch (e) {} if (!ready) await sleep(250); }
    if (!ready) throw new Error('로비 안 섬');
    await E.exA(P.HOOK); await E.exA(CP.REC); await E.exA(HOOK2);
    const b0 = L.NET.sent; const iv = []; const sampT = setInterval(() => iv.push([Date.now(), L.NET.sent]), 50);
    if (CPU) await E.cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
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
    out.res.opts = Object.keys(OPTS).some((k) => OPTS[k] !== undefined) ? OPTS : null;
    if (out.res.opts) { try { out.res.forcedLog = (await E.exA('return (window.__T1643 && window.__T1643.log || []).slice(0, 14);')); } catch (e) {} }
    const missed = snap.first.greet == null;
    if (missed) out.res.hookAll = { onbIn: snap.onbIn, onbOut: snap.onbOut, sockClose: snap.sockClose, nearLog: snap.nearLog, near: snap.near, first: snap.first, errs: snap.errs, tClick: snap.tClick, now: snap.now };
    out.res.missed62 = snap.first.greet == null; out.res.questMissed62 = snap.first.quest == null;
    out.zoneErr = (world.z._o.match(/[^\n]*(?:Error|Exception|Uncaught|FATAL)[^\n]*/g) || []).slice(0, 4);
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  try { if (E) await E.close(); } catch (e) {}
  out.totalSec = Math.round((Date.now() - t00) / 1000);
  L.killAll(world);
  const line = JSON.stringify(Object.assign({}, out.res || { arm: ARM, engine: ENG, run: RUN, kbps: KBPS }, { opts: (out.res && out.res.opts) || (Object.keys(OPTS).some((k) => OPTS[k] !== undefined) ? OPTS : undefined), err: out.err, zoneErr: out.zoneErr && out.zoneErr.length ? out.zoneErr : undefined, totalSec: out.totalSec }));
  if (JSONL) fs.appendFileSync(JSONL, line + '\n');
  console.log(line.slice(0, 600)); process.exit(0);
})();
