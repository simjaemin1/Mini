#!/usr/bin/env node
// [T1967] t1947-run.js 사본 — + --today 0|1 → 서버 env T1967_LEAF_TODAY · 결과에 today · leafTodayCfg · __t1967(앞/미룬 수). 나머지는 T1947 와 같다.
// (@regress 없음 — T1657 계측 · 러너 밖) T1643 t1643-run-leaf.js 를 바탕으로 한 첫 화면 판 도구 — 판 하나 = 홀더 없는 새 세계 + 새 손님 한 명. 끝에 JSON 한 줄.
//   쓰는 법: node t1657-run.js --date 10/31 [--wb 0|1] [--leaf 0|1] [--dates 0|1] [--run N] [--kbps 42.5|0] [--sockonly] [--shot <디렉터리>] [--jsonl <파일>]
//   정본 자 = 그림도 느린 길(httpslow 기본 켬 · 존 소켓 3020→3021 과 http 3110→3010 이 한 몫 대역을 나눠 쓴다 · JSON ruler:'http'). --sockonly = 옛 카드 자(존 소켓만 늦춤 · ruler:'sock').
//   손잡이(서버 env · 안 주면 서버 기본 = 켬): --wb → T1529_WELCOME_BOX · --leaf → T1629_LEAF_SEASON · --dates → T1653_LEAF_DATES(1 = 미리 받는 때가 고증 날짜 길 · 0 = 종전 T1629 길).
//   --date M/D : 서버 E2E 시계(__e2e_clock)로 그 달 · 일의 게임 날(1년)을 세운다 — day = Cal.dayOf(1, M, D) (server/calendar.js · 게임일 0 = 1년 3월 1일). 클라가 받은 달력의 month/dom 을 JSON calClient 에 남기고 calOk 로 맞는지 보인다.
//   끝 조건: 첫 그림(at.frame1 = 세계를 실제로 그린 첫 판) + 조작 가능(at.input) + 단풍 미룸 끝(또는 끔) + summerFirst 표본(프레임 400 또는 10초)이 차면 끝(촌장 인사는 안 기다림).
//   --shot 판은 (나)를 위해 잎이 바뀔 때까지 최대 --swapwait 초(기본 90) 더 기다린다(summerFirst 판만 · 그 밖엔 안 기다림).
//   --shot DIR : (가) 첫 그림 직후 프레임 first · (나) summerFirst 판이면 잎이 바뀐 뒤 프레임 swapped. png · 창 1580x790 · dsf 1(lib 크롬 열기와 같음). 첫 그림 프레임은 frame1 뒤 ≤0.3초 안(폴링)에 찍는다.
'use strict';
const fs = require('fs'), path = require('path');
const L = require('../T1609_2026-12-04/t1609-lib'), P = require('../T1609_2026-12-04/t1609-page');
const Cal = require('../../server/calendar');
const L29 = require('../../scripts/t1629-lib');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ENG = arg('--engine', 'chrome'), RUN = +arg('--run', '1'), KBPS = +arg('--kbps', '42.5'), PRE = +arg('--pre', '12');
const HTTPSLOW = !A.includes('--sockonly'), JSONL = arg('--jsonl', null), SEED = arg('--seed', '/home/user/t1643/empty.db'), SHOT = arg('--shot', null), DATE = arg('--date', null);
const CROSS = arg('--cross', null), CROSSAT = +arg('--crossat', '0'), TODAY = arg('--today', null), FIRST = arg('--first', null), FULL = arg('--full', '0') === '1', MAXSEC = +arg('--maxsec', '900'), WB = arg('--wb', null), LEAF = arg('--leaf', null), DATES = arg('--dates', null);
const ENV = { E2E_GIVE: '1' };
if (TODAY != null) ENV.T1967_LEAF_TODAY = TODAY; if (FIRST != null) ENV.T1947_LEAF_FIRST = FIRST; if (WB != null) ENV.T1529_WELCOME_BOX = WB; if (LEAF != null) ENV.T1629_LEAF_SEASON = LEAF; if (DATES != null) ENV.T1653_LEAF_DATES = DATES;
const ARM = `t${TODAY == null ? 0 : TODAY}f${FIRST == null ? 0 : FIRST}wb${WB == null ? 1 : WB}l${LEAF == null ? 1 : LEAF}${(LEAF === '0') ? '' : 'd' + (DATES == null ? 1 : DATES)}`;
let CLOCKDAY = null; if (DATE) { const [m, d] = DATE.split('/').map(Number); CLOCKDAY = Cal.dayOf(m < 3 ? 2 : 1, m, d); const t = Cal.dateOf(CLOCKDAY); if (t.month !== m || t.dom !== d) throw new Error('날짜 셈 어긋남 ' + DATE); }
const SEASON_NAMES = new Set(L29.SEASON_ARR);
const { sleep } = L;
// [단풍 칸] t1643 HOOK3 와 같은 잣대 + 표본 시작 시각(t0) · 잎이 바뀐 뒤 맞는 프레임 수(okAfterMiss)
const HOOK3 = (names) => {
  const S = new Set(names); const Q = window.__lf = { fr: 0, held: 0, firstHeldT: null, doneT: null, calFirst: null, miss: 0, firstMissT: null, ok: 0, firstOkT: null, lastMissT: null, maxPickedMissing: 0, t0: null, okAfterMiss: 0 };
  const o = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => o((ts) => { cb(ts); try {
    if (Q.fr > 400 && !(Q.miss > 0 && (Q.okAfterMiss | 0) < 3)) return; const g = document.getElementById('game'); if (!(g && !g.classList.contains('hidden'))) return;
    const t = Math.round(performance.now()); const H = window.__leafHold ? window.__leafHold() : null;
    if (H && H.held > 0 && !H.done) { Q.held++; if (Q.firstHeldT == null) Q.firstHeldT = t; return; }
    if (!(window.__inWorld && window.__inWorld())) return;
    const C = (typeof myCalendar !== 'undefined' && myCalendar) ? myCalendar : null; if (C && Q.calFirst == null) Q.calFirst = { season: C.season, day: C.day };
    if (!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.leafSeason) || !C || !window.__treeSpeciesTable || !window.__treeSpeciesTable() || !window.__leafPlates) return;
    const P = window.__leafPlates([C]); if (!P || !P.trees.length) return; Q.fr++; if (Q.t0 == null) Q.t0 = t;
    let picked = 0, drawn = 0; P.trees.forEach((tr, i) => { const p = P.dict[P.rows[i].charCodeAt(0) - 48], d = window.__treeSpriteFor(tr[0], tr[1], tr[2], false) || ''; if (S.has(p)) picked++; if (S.has(d)) drawn++; });
    if (picked > 0 && drawn < picked) { Q.miss++; if (Q.firstMissT == null) Q.firstMissT = t; Q.lastMissT = t; Q.okAfterMiss = 0; Q.maxPickedMissing = Math.max(Q.maxPickedMissing, picked - drawn); } else if (picked > 0) { Q.ok++; if (Q.miss > 0) Q.okAfterMiss++; if (Q.firstOkT == null) Q.firstOkT = t; }
  } catch (e) {} });
  setInterval(() => { try { const H = window.__leafHold ? window.__leafHold() : null; if (H && H.done && Q.doneT == null) Q.doneT = Math.round(performance.now()); } catch (e) {} }, 25);
  return true;
};
// 클릭 뒤 부름: 첫 접속 표(__loadReport · frame1 · input 은 가라앉기 직전에 찍힌다)를 받아 둔다
const LRHOOK = `window.__LR = null; try { window.__loadReport().then((x) => { window.__LR = x ? { at: x.at } : { at: {} }; }); } catch (e) { window.__LR = { at: {}, err: String(e) }; } return true;`;
const SNAP = `const Q = window.__lf || null; const c = typeof myCalendar !== 'undefined' ? myCalendar : null; return { tClick: window.__tClick, lr: window.__LR, cal: c ? { season: c.season, day: c.day, month: c.month, dom: c.dom } : null, leaf: (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.leafSeason) ? uiCfg.leafSeason : null, hold: window.__leafHold ? window.__leafHold() : null, lf: Q, now: Math.round(performance.now()) };`;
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
  const out = { arm: ARM, engine: ENG, run: RUN, kbps: KBPS, env: ENV, at: new Date().toISOString() };
  const t00 = Date.now(); let world = null, E = null;
  try {
    world = await L.bootWorld({ seed: SEED, env: ENV, kbps: KBPS, tmpPrefix: '/tmp/t1657w-' });
    if (HTTPSLOW && KBPS > 0) {   // 존 중계(lib 것)를 내리고 공유 통 중계로 3020 → 3021 · 3110 → 3010 을 다시 세운다
      await new Promise((r) => world.proxy.close(r)); const SS = sharedSlow(KBPS);
      for (let k = 0; k < 20; k++) { try { SS.listen(3020, 3021); break; } catch (e) { await sleep(100); } }
      SS.listen(3110, 3010); world.proxy = SS;
    }
    await sleep(PRE * 1000);
    if (CLOCKDAY != null) {   // 선행 창 — 서버 시계를 그 날로 세우고 닫는다(잰 창이 처음부터 그 날 달력을 받게)
      const E0 = await L.open(ENG);
      try {
        await E0.goto('http://localhost:3010/?lag=30');
        let r0 = false; for (let k = 0; k < 480 && !r0; k++) { try { r0 = !!(await E0.exA(P.READY)); } catch (e) {} if (!r0) await sleep(250); }
        await E0.exA(`document.getElementById('enter').click(); return true;`);
        let e0 = false; for (let k = 0; k < 720 && !e0; k++) { try { e0 = !!(await E0.exA(P.ENTERED)); } catch (e) {} if (!e0) await sleep(250); }
        if (!e0) throw new Error('선행 창 입장 못 함');
        for (let k = 0; k < 3; k++) { await E0.exA(`window.__sendPrimary({ type: '__e2e_clock', day: ${CLOCKDAY}, night: false }); return true;`); await sleep(1200); }
        out.clockPre = { day: CLOCKDAY, cal: await E0.exA(`return typeof myCalendar !== 'undefined' && myCalendar ? { season: myCalendar.season, day: myCalendar.day, month: myCalendar.month, dom: myCalendar.dom } : null;`) };
      } finally { await E0.close().catch(() => {}); }
      await sleep(1500);
    }
    E = await L.open(ENG); out.ua = E.ua;
    const LF = { cons: [], started: 0, fin: 0, bytes: 0 };
    if (E.page) {
      E.page.on('console', (m) => { const x = m.text(); if (/\[T1629\]/.test(x)) LF.cons.push({ t: Date.now(), x: x.slice(0, 160) }); });
      // 철 판 그림 받은 바이트 — CDP Network 로 3110 경유(httpslow)도 · 아직 다 못 받은(진행 중) 몫도 센다(앞 도구는 끝난 요청만 세어 httpslow 에서 0 이었다)
      const stemOf = (u) => u.replace(/[?#].*$/, '').replace(/^.*\//, '').replace(/\.(png|webp)$/, '');
      await E.cdp.send('Network.enable'); const idUrl = new Map();
      E.cdp.on('Network.requestWillBeSent', (e) => { try { if (SEASON_NAMES.has(stemOf(e.request.url))) { idUrl.set(e.requestId, 1); LF.started++; } } catch (x) {} });
      E.cdp.on('Network.dataReceived', (e) => { if (idUrl.has(e.requestId)) LF.bytes += e.encodedDataLength || 0; });
      E.cdp.on('Network.loadingFinished', (e) => { if (idUrl.has(e.requestId)) LF.fin++; });
      const TR = new Map(); LF.tr = TR;   // 나무 그림 요청 전부(/assets/trees/) — 차례(requestWillBeSent 순) · 우선순위 · 끝 시각
      E.cdp.on('Network.requestWillBeSent', (e) => { try { if (/\/assets\/trees\//.test(e.request.url)) TR.set(e.requestId, { ord: TR.size + 1, url: e.request.url, t: Date.now(), prio: e.request.initialPriority, fin: null, fail: false }); } catch (x) {} });
      E.cdp.on('Network.loadingFinished', (e) => { const r = TR.get(e.requestId); if (r) r.fin = Date.now(); });
      E.cdp.on('Network.responseReceived', (e) => { const r = TR.get(e.requestId); if (r) r.rsp = Date.now(); });
      E.cdp.on('Network.dataReceived', (e) => { const r = TR.get(e.requestId); if (r) r.bytes = (r.bytes || 0) + (e.encodedDataLength || 0); });
      const OT = new Map(); LF.ot = OT;   // 나무 밖 요청 — 갈래(/assets/<dir>/ · 그 밖)별 개수 · 바이트 · 첫 청함 · 끝(벽시계 ms)
      const dirOf = (u) => { const m = /\/assets\/([^/]+)\//.exec(u); return m ? m[1] : (/gimg-map|\.json/.test(u) ? 'json' : 'etc'); };
      const OI = new Map();
      E.cdp.on('Network.requestWillBeSent', (e) => { try { const u = e.request.url; if (/\/assets\/trees\//.test(u)) return; const d = dirOf(u); OI.set(e.requestId, d); const o = OT.get(d) || { n: 0, bytes: 0, t0: Date.now(), fin: 0, done: 0 }; o.n++; OT.set(d, o); } catch (x) {} });
      E.cdp.on('Network.dataReceived', (e) => { const d = OI.get(e.requestId); if (d) OT.get(d).bytes += e.encodedDataLength || 0; });
      E.cdp.on('Network.loadingFinished', (e) => { const d = OI.get(e.requestId); if (d) { const o = OT.get(d); o.fin = Date.now(); o.done++; } });
      E.cdp.on('Network.loadingFailed', (e) => { const r = TR.get(e.requestId); if (r) { r.fin = Date.now(); r.fail = true; } });
    }
    await E.goto((HTTPSLOW && KBPS > 0) ? 'http://localhost:3110/?lag=30' : 'http://localhost:3010/?lag=30');
    let ready = false; for (let k = 0; k < 480 && !ready; k++) { try { ready = !!(await E.exA(P.READY)); } catch (e) {} if (!ready) await sleep(250); }
    if (!ready) throw new Error('로비 안 섬');
    const LEAFON = LEAF !== '0';
    if (LEAFON) await E.exA('(' + HOOK3.toString() + ')(' + JSON.stringify(L29.SEASON_ARR) + '); return true;');
    const b0 = L.NET.sent; const iv = []; const sampT = setInterval(() => iv.push([Date.now(), L.NET.sent]), 50);
    await E.exA(`window.__tClick = performance.now(); window.__ep = Date.now() - performance.now(); document.getElementById('enter').click(); return true;`);
    await E.exA(LRHOOK);
    // 끝 조건 판정 · 그림
    const SWAPWAIT = +arg('--swapwait', 90) * 1000; const tEnd = Date.now() + 75000 + (FULL ? MAXSEC * 1000 : (SHOT ? SWAPWAIT : 0)); let snap = null, shot1 = null, shot2 = null, tIn = null;
    if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
    const base = `${ARM}_${(DATE || 'now').replace('/', '-')}_${out.env.T1529_WELCOME_BOX === '0' ? '' : ''}r${RUN}`;
    while (Date.now() < tEnd) {
      await sleep(150);
      try { snap = await E.exA(SNAP); } catch (e) { continue; }
      const at = snap.lr && snap.lr.at || {}; const q = snap.lf, H = snap.hold;
      if (at.frame1 != null && at.input != null) {
        if (tIn == null) tIn = Date.now();
        if (SHOT && !shot1) { shot1 = path.join(SHOT, base + '_first.png'); await E.shot(shot1); }
        const holdEnd = !LEAFON || !H || !(H.held > 0) || H.done;
        const sampled = !LEAFON || (q && (q.fr >= 400 || (q.t0 != null && snap.now - q.t0 > 10000))) || Date.now() - tIn > 14000;
        const swapNeed = SHOT && LEAFON && q && q.miss > 0 && !shot2;
        if (swapNeed && q.okAfterMiss >= 3) { shot2 = path.join(SHOT, base + '_swapped.png'); await E.shot(shot2); }
        if (FULL) { const pend = LF.tr ? [...LF.tr.values()].filter((r) => r.fin == null).length : 0; if (holdEnd && sampled && pend === 0 && LF.tr && LF.tr.size > 0 && Date.now() - tIn > 20000) break; }
        else if (holdEnd && sampled && (!swapNeed || shot2 || Date.now() - tIn > SWAPWAIT)) break;
        if (!LEAFON && Date.now() - tIn > 1500) break;
      }
    }
    snap = await E.exA(SNAP); clearInterval(sampT);
    const at = (snap.lr && snap.lr.at) || {};
    const ep = await E.exA('return window.__ep;'); const bytesAt = (tp) => { const te = ep + tp; let b = iv[0]; for (const s of iv) { if (s[0] <= te) b = s; else break; } return b; };
    const rel = (k) => (at[k] != null && at.click != null ? +((at[k] - at.click) / 1000).toFixed(2) : null);
    const fr = at.frame1 != null ? bytesAt(at.frame1) : null;
    const q = snap.lf;
    out.res = { arm: ARM, wb: WB == null ? 1 : +WB, leaf: LEAFON ? 1 : 0, dates: LEAFON ? (DATES == null ? 1 : +DATES) : null, date: DATE, clockDay: CLOCKDAY, ruler: HTTPSLOW ? 'http' : 'sock', engine: ENG, run: RUN, kbps: KBPS,
      frame1Sec: rel('frame1'), inputSec: rel('input'), welcomeSec: rel('welcomeRx'), recvKB: fr ? +((fr[1] - b0) / 1024).toFixed(1) : null, recvKBTotal: +((L.NET.sent - b0) / 1024).toFixed(1),
      calClient: snap.cal, calWant: DATE ? { month: +DATE.split('/')[0], dom: +DATE.split('/')[1] } : null,
      calOk: !!(DATE && snap.cal && snap.cal.month === +DATE.split('/')[0] && snap.cal.dom === +DATE.split('/')[1] && snap.cal.day === CLOCKDAY), leafOn: !!snap.leaf, leafDatesCfg: snap.leaf ? (snap.leaf.dates || 0) : null, leafFirstCfg: snap.leaf ? (snap.leaf.first || 0) : null };
    const hd = LF.cons.find((c) => /기다림 \d+ms/.test(c.x) && !/시한/.test(c.x)), cap = LF.cons.find((c) => /시한/.test(c.x));
    const heldMs = hd ? +/기다림 (\d+)ms/.exec(hd.x)[1] : (q && q.firstHeldT != null && q.doneT != null ? q.doneT - q.firstHeldT : null);
    out.res.leafHoldMs = snap.leaf ? (cap ? 3000 : (heldMs != null ? heldMs : 0)) : null;
    out.res.leafCapHit = snap.leaf ? !!cap : null;
    out.res.leafGaveUp = snap.leaf ? !!LF.cons.find((c) => /철 판 어림/.test(c.x)) : null; out.res.leafCons = LF.cons.map((c) => c.x).slice(0, 6);
    out.res.leafHoldFrames = q ? q.held : null;
    if (!snap.leaf) { out.res.summerFirst = null; out.res.summerFirstWhy = '단풍 끔 — 철 판을 고르지 않음'; }
    else if (!q || !q.fr) { out.res.summerFirst = null; out.res.summerFirstWhy = '그린 프레임 표본 0(나무 · 종 표 없음)'; }
    else { out.res.summerFirst = q.miss > 0; out.res.summerFirstWhy = `표본 ${q.fr} 프레임 · 덜 그린 ${q.miss}(최대 ${q.maxPickedMissing}그루) · 다 맞은 ${q.ok}`; out.res.leafMissFrames = q.miss; out.res.leafFirstOkSec = q.firstOkT != null && snap.tClick != null ? +((q.firstOkT - snap.tClick) / 1000).toFixed(2) : null; }
    out.res.leafKB = +(LF.bytes / 1024).toFixed(1); out.res.leafFiles = LF.fin; out.res.leafStarted = LF.started;   // 받은 바이트(본문 · 진행 중 포함) · 다 받은 파일 수 · 청한 파일 수
    out.res.tClick = snap.tClick; out.res.first = FIRST == null ? 0 : +FIRST; out.res.today = TODAY == null ? 0 : +TODAY; out.res.leafTodayCfg = snap.leaf ? (snap.leaf.today || 0) : null; try { out.res.t1967 = await E.exA('return window.__t1967 || null;'); } catch (e) {} out.res.full = FULL;
    if (q) { out.res.swapSec = (q.miss > 0 && q.okAfterMiss >= 3 && q.lastMissT != null && snap.tClick != null) ? +((q.lastMissT - snap.tClick) / 1000).toFixed(2) : null; out.res.firstMissSec = q.firstMissT != null ? +((q.firstMissT - snap.tClick) / 1000).toFixed(2) : null; out.res.missFrames = q.miss; out.res.maxPickedMissing = q.maxPickedMissing; }
    if (LF.tr) { const fins = [...LF.tr.values()].map((r) => r.fin).filter((x) => x != null); out.res.treeReqs = LF.tr.size; out.res.treePending = [...LF.tr.values()].filter((r) => r.fin == null).length; out.res.allDoneSec = fins.length && !out.res.treePending ? +((Math.max(...fins) - (ep + snap.tClick)) / 1000).toFixed(2) : null; }
    try { out.res.hw = await E.exA('return window.__hw || null;'); out.res.rt = await E.exA(`return performance.getEntriesByType('resource').filter((r) => /tree_species|gimg-map|tree\\d|_r\\.|_a\\.|autumn|winter/i.test(r.name)).slice(0, 60).map((r) => [r.name.replace(/^.*\\//, '').slice(0, 40), Math.round(r.startTime), Math.round(r.responseEnd), r.transferSize | 0]);`); } catch (e) {}
    if (LF.ot) out.res.otherq = [...LF.ot.entries()].map(([d, o]) => [d, o.n, o.done, o.bytes, o.t0, o.fin]);   // 갈래 · 청한 수 · 끝난 수 · 바이트 · 첫 청함 · 마지막 끝(벽시계 ms)
    if (LF.tr) out.res.trq = [...LF.tr.values()].map((r) => [r.ord, r.url.replace(/[?#].*$/, '').replace(/^.*\//, '').replace(/\.(png|webp)$/, ''), r.t, r.rsp || null, r.fin, r.bytes || 0, r.prio || '', r.fail ? 1 : 0]);   // CDP — 차례 · 이름 · 청함 · 첫 응답 · 끝(벽시계 ms) · 바이트 · 우선순위
    try {   // [T1947] 받는 차례 표 — 나무 그림 요청마다(브라우저 자원 표) + 그날(달력) 이 클라가 아는 나무가 고르는 판 이름(전부 · 화면 안)
      out.res.tbl = await E.exA(`
        const cal = (typeof myCalendar !== 'undefined') ? myCalendar : null, W = innerWidth, H = innerHeight;
        const nm = (u) => u.replace(/[?#].*$/, '').replace(/^.*\\//, '').replace(/\\.(png|webp)$/, '');
        const rs = performance.getEntriesByType('resource').filter((r) => /\\/assets\\/trees\\//.test(r.name)).map((r) => [nm(r.name), +(r.startTime).toFixed(0), +(r.requestStart).toFixed(0), +(r.responseEnd).toFixed(0), r.encodedBodySize | 0, r.transferSize | 0]);
        const all = {}, scr = {}; let nAll = 0, nScr = 0;
        try { for (const c of conns.values()) { if (!c.meta || !c.resources) continue; const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
          for (const r of c.resources.values()) { if (r.type !== 'tree' || !r.sp) continue; const ax = ox + r.x, ay = oy + r.y;
            const P = window.__leafPlates([cal], [[r.sp, ax, ay]], !!r.fruitNow); if (!P || !P.trees.length) continue; const names = P.dict[P.rows[0].charCodeAt(0) - 48].split('+');
            const s2 = window.__w2s(ax, ay), on = s2.px > 0 && s2.px < W && s2.py > 0 && s2.py < H + 60; nAll++; if (on) nScr++;
            for (const n of names) { if (!n) continue; all[n] = (all[n] || 0) + 1; if (on) scr[n] = (scr[n] || 0) + 1; } } } } catch (e) { return { rs, err: String(e) }; }
        let tab = null; try { tab = {}; for (const [id, e] of Object.entries(window.__treeSpeciesTbl ? window.__treeSpeciesTbl() : {})) tab[id] = e; } catch (e) {}
        return { rs, all, scr, nAll, nScr, W, H, cal: cal ? { season: cal.season, day: cal.day, month: cal.month, dom: cal.dom } : null };`);
      const _ep = await E.exA('return window.__ep;'); out.res.tblEp = _ep;
    } catch (e) { out.res.tblErr = String(e).slice(0, 200); }
    if (CROSS) {   // [T1967] 날 넘김 — 접속한 채 달력을 CROSS(M/D) 날로 바꾸고(서버 방송 한 줄 그대로 `myCalendar = …`) 그림이 비는 프레임 · 성목판으로 물러난 프레임을 센다
      const [cm, cd] = CROSS.split('/').map(Number), calNew = require('../../server/events').calendarOf(Cal.dayOf(1, cm, cd));
      const READY = `const g = (typeof _spriteCache !== 'undefined') ? _spriteCache : null; const C = (typeof myCalendar !== 'undefined') ? myCalendar : null; if (!g || !C || !window.__leafPlates) return { ok: false, why: 'noapi', hasCache: !!g };
        const P = window.__leafPlates([C]); if (!P || !P.trees.length) return { ok: false, why: 'notrees' }; let n = 0, okc = 0, blank = 0, fb = 0; const bl = [];
        P.trees.forEach((tr, i) => { const pick = P.dict[P.rows[i].charCodeAt(0) - 48], d = window.__treeSpriteFor(tr[0], tr[1], tr[2], false) || ''; n++; const im = g.get(d); const loaded = !!(im && im.complete && im.naturalHeight); if (d === pick && loaded) okc++; else if (!loaded) { blank++; if (bl.length < 12) bl.push([tr[0], pick, d, im ? (im.complete ? 'c' : 'i') : 'noimg', typeof _hiNames !== 'undefined' ? _hiNames.has(pick) : null]); } else fb++; });
        return { ok: n > 0 && okc === n, n, okc, blank, fb, bl, cal: { s: C.season, m: C.month, d: C.dom } };`;
      const t0 = Date.now(); let rd = null, waited = 0;
      while (Date.now() - t0 < 560000) { await sleep(500); if (Math.round((Date.now() - t0) / 1000) % 60 === 0) { try { (out.res.xdiag = out.res.xdiag || []).push([Math.round((Date.now() - t0) / 1000), await E.exA(READY)]); } catch (e) {} } try { rd = await E.exA(READY); } catch (e) { rd = { ok: false, why: String(e).slice(0, 80) }; } if (rd && rd.ok && Date.now() - t0 > CROSSAT * 1000) break; }
      waited = Math.round((Date.now() - t0) / 1000);
      const pre = rd; await E.exA(`window.__cx = { fr: 0, blank: 0, fb: 0, ok: 0, blankTrees: 0, maxBlank: 0, maxFb: 0, t0: performance.now(), lastBad: null, log: [] };
        const g = _spriteCache, o = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (cb) => o((ts) => { cb(ts); try { const Q = window.__cx; const C = myCalendar, P = window.__leafPlates([C]); if (!P || !P.trees.length) return; Q.fr++; let b = 0, f = 0;
          P.trees.forEach((tr, i) => { const pick = P.dict[P.rows[i].charCodeAt(0) - 48], d = window.__treeSpriteFor(tr[0], tr[1], tr[2], false) || ''; const im = g.get(d); const loaded = !!(im && im.complete && im.naturalHeight); if (!loaded) b++; else if (d !== pick) f++; });
          if (b > 0) { Q.blank++; Q.blankTrees += b; Q.maxBlank = Math.max(Q.maxBlank, b); Q.lastBad = Math.round(performance.now() - Q.t0); } else if (f > 0) { Q.fb++; Q.maxFb = Math.max(Q.maxFb, f); Q.lastFb = Math.round(performance.now() - Q.t0); } else Q.ok++;
          if (Q.fr % 60 === 1 && Q.log.length < 120) Q.log.push([Math.round(performance.now() - Q.t0), b, f]); } catch (e) {} });
        myCalendar = Object.assign({}, myCalendar, ${JSON.stringify(calNew)}); try { updateHud(); } catch (e) {} return true;`);
      const tc = Date.now(); let last = null;
      while (Date.now() - tc < 90000) { await sleep(1000); try { last = await E.exA(READY); } catch (e) {} if (last && last.ok && Date.now() - tc > 8000) break; }
      out.res.cross = { to: CROSS, crossReadySec: waited, pre, post: last, settleSec: Math.round((Date.now() - tc) / 1000), cx: await E.exA('return window.__cx;'), calNow: await E.exA('return myCalendar ? { season: myCalendar.season, month: myCalendar.month, dom: myCalendar.dom } : null;') };
    }
    out.res.shots = SHOT ? { first: shot1, swapped: shot2 } : undefined;
    out.zoneErr = (world.z._o.match(/[^\n]*(?:Error|Exception|Uncaught|FATAL)[^\n]*/g) || []).slice(0, 4);
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  try { if (E) await E.close(); } catch (e) {}
  out.totalSec = Math.round((Date.now() - t00) / 1000);
  try { L.killAll(world); } catch (e) {}
  const line = JSON.stringify(Object.assign({}, out.res || { arm: ARM, engine: ENG, run: RUN, kbps: KBPS, ruler: HTTPSLOW ? 'http' : 'sock', date: DATE }, { err: out.err, zoneErr: out.zoneErr && out.zoneErr.length ? out.zoneErr : undefined, clockPre: out.clockPre, totalSec: out.totalSec }));
  if (JSONL) fs.appendFileSync(JSONL, line + '\n');
  console.log(line.slice(0, 900)); process.exit(0);
})();
