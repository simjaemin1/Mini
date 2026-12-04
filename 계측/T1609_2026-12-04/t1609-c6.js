#!/usr/bin/env node
// (@regress 없음 — T1609 계측 · 러너 밖) 코너 ⑥ — 사람 20명이 같은 틱에 접속(브라우저 없음 · ws 클라 20 · 실클라와 같은 hf · 존 직결 3020).
//   쓰는 법: node t1609-c6.js --arm off|on --reps 3 --out <json>   (판마다 새 세계 한 번)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const L = require('./t1609-lib');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ARM = arg('--arm', 'off'), REPS = +arg('--reps', '3'), OUT = arg('--out'), SEED = arg('--seed', '/tmp/t1553-data/w1123.db'), N = +arg('--n', '20');
const ENV = ARM === 'off' ? { T1529_WELCOME_BOX: '0' } : {};
const { sleep } = L; const WS = require(path.join(L.ROOT, 'node_modules', 'ws'));
const sigOf = () => { const all = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'server', 'hanbando-terrain.json'), 'utf8')); try { require(path.join(L.ROOT, 'server', 'region-profiles')).restoreBakeOff(all); } catch (e) {}
  return require(path.join(L.ROOT, 'public', 'terrain-sig.js')).terrainSig(all.hanbando); };
const get = (p) => new Promise((res) => { http.get({ host: '127.0.0.1', port: 3020, path: p }, (r) => { let b = ''; r.on('data', (c) => { b += c; }); r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { res({ raw: b.slice(0, 200) }); } }); }).on('error', () => res(null)); });
const perf = async () => { const j = await get('/perf?reset=1'); if (!j || !j.tick) return { err: 1 }; return { tickMsMax: j.tick.ms && j.tick.ms.max, tickMsP50: j.tick.ms && j.tick.ms.p50, tickMsN: j.tick.ms && j.tick.ms.n, loopMaxMs: j.loop && (j.loop.max != null ? j.loop.max : j.loop.maxMs), loop: j.loop, dtMax: j.tick.dtMax }; };
const hr = () => Number(process.hrtime.bigint()) / 1e6;
(async () => {
  const out = { corner: 6, arm: ARM, env: ENV, n: N, at: new Date().toISOString(), reps: [] };
  const enc = encodeURIComponent(sigOf());
  for (let rep = 0; rep < REPS; rep++) {
    const R = { rep }; let world = null; const socks = [];
    try {
      world = await L.bootWorld({ seed: SEED, env: ENV, kbps: 0, tmpPrefix: '/tmp/t1609w-' }); R.bootMs = world.bootMs; await sleep(20000);
      // 관측 손님 하나 — 틱이 오는 간격을 잰다
      const gaps = []; let lastTick = 0; const probe = new WS(`ws://127.0.0.1:3020/?name=t1609probe&color=%23aa5533&hf=${enc}`, { perMessageDeflate: false }); let pw = false;
      probe.on('message', (d) => { const s = String(d); if (s.charCodeAt(9) === 116 && s.slice(0, 20).indexOf('"tick"') > 0) { const t = hr(); if (lastTick) gaps.push([t, t - lastTick]); lastTick = t; } else if (!pw && s.slice(0, 24).indexOf('"welcome"') > 0) pw = true; });
      probe.on('error', () => {}); const piv = setInterval(() => { try { probe.send(JSON.stringify({ type: 'ping', t: Date.now() })); } catch (e) {} }, 5000);
      for (let k = 0; k < 400 && !(pw && gaps.length > 20); k++) await sleep(50);
      await sleep(3000);
      await perf(); await sleep(400); R.before = await perf();   // 앞 창 — 틱 몇 개(30Hz 면 12)
      const t0 = hr(); R.tStart = t0; const per = [];
      await new Promise((resolve) => {
        let done = 0;
        for (let i = 0; i < N; i++) {
          const w = new WS(`ws://127.0.0.1:3020/?name=t1609c${i}&color=%23aa5533&hf=${enc}`, { perMessageDeflate: false }); const P = { i, bytes: 0, msgs: 0, welcomeAt: null, welcomeChars: 0, headChars: 0, hfHit: null, bld: null, mobs: null };
          w.on('message', (d) => { const s = String(d); P.bytes += s.length; P.msgs++; const h = s.slice(0, 40);
            if (P.welcomeAt == null && h.indexOf('"type":"welcome"') === 1) { P.welcomeAt = hr() - t0; P.welcomeChars = s.length; P.hfHit = /"hfHit":1/.test(s); try { const m = JSON.parse(s); P.bld = (m.buildings || []).length; P.mobs = (m.mobs || []).length; } catch (e) {} done++; if (done === N) resolve(); }
            else if (h.indexOf('"type":"welcome_head"') === 1) P.headChars += s.length; });
          w.on('error', () => {}); socks.push(w); per.push(P);
        }
        setTimeout(resolve, 120000);
      });
      R.allWelcomeMs = +Math.max(...per.map((p) => p.welcomeAt == null ? 1e9 : p.welcomeAt)).toFixed(1); R.firstWelcomeMs = +Math.min(...per.map((p) => p.welcomeAt == null ? 1e9 : p.welcomeAt)).toFixed(1);
      R.welcomed = per.filter((p) => p.welcomeAt != null).length; R.welcomeBytes = per.reduce((a, p) => a + p.welcomeChars + p.headChars, 0); R.welcomeChars1 = per[0].welcomeChars; R.hfHitAll = per.every((p) => p.hfHit); R.bld1 = per[0].bld; R.mobs1 = per[0].mobs;
      const tEnd = hr(); R.during = await perf();
      R.tickGapMaxDuring = +Math.max(0, ...gaps.filter((g) => g[0] >= t0 - 5 && g[0] <= tEnd + 5).map((g) => g[1])).toFixed(1);
      R.tickGapMaxBefore10 = +Math.max(0, ...gaps.filter((g) => g[0] < t0 - 5).slice(-10).map((g) => g[1])).toFixed(1);
      await sleep(500); R.after = await perf(); const tAft = hr();
      R.tickGapMaxAfter10 = +Math.max(0, ...gaps.filter((g) => g[0] > tEnd).slice(0, 10).map((g) => g[1])).toFixed(1);
      R.tickGapMedian = +(gaps.slice(-40).map((g) => g[1]).sort((a, b) => a - b)[20] || 0).toFixed(1);
      R.per = per.map((p) => [p.i, p.welcomeAt && +p.welcomeAt.toFixed(1), p.welcomeChars]);
      R.zoneErr = (world.z._o.match(/[^\n]*(?:Error|Exception|Uncaught|FATAL)[^\n]*/g) || []).slice(0, 5);
      clearInterval(piv); try { probe.close(); } catch (e) {}
    } catch (e) { R.err = String(e && e.stack || e).slice(0, 500); }
    for (const w of socks) { try { w.close(); } catch (e) {} }
    L.killAll(world); await sleep(3000);
    out.reps.push(R);
    console.log(JSON.stringify({ rep, arm: ARM, err: R.err, allMs: R.allWelcomeMs, bytes: R.welcomeBytes, before: R.before && R.before.tickMsMax, during: R.during && R.during.tickMsMax, loop: R.during && R.during.loopMaxMs, gap: R.tickGapMaxDuring }));
    if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  }
  process.exit(0);
})();
