#!/usr/bin/env node
// (@regress 없음 — T1609 계측 · 러너 밖) 공정한 첫 그림 — 홀더 없는 새 세계(출발 · 목표 마을 홀더 0)에 새 손님 한 명. 한 판 = 세계 하나 · 브라우저 하나(빈 프로필).
//   쓰는 법: DISPLAY=:99 node t1609-first.js --engine webkit|chrome --arm off|on --out <json> [--seed db] [--kbps 42.5]
//   팔: 끔 = { T1529_WELCOME_BOX: '0' } · 켬 = env 없음(기본)
'use strict';
const path = require('path'), fs = require('fs');
const L = require('./t1609-lib'), P = require('./t1609-page');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ENG = arg('--engine', 'webkit'), ARM = arg('--arm', 'off'), SEED = arg('--seed', '/tmp/t1553-data/w1123.db'), OUT = arg('--out'), KBPS = +arg('--kbps', '42.5');
const ENV = ARM === 'off' ? { T1529_WELCOME_BOX: '0' } : {};
const { sleep } = L;
(async () => {
  const out = { engine: ENG, arm: ARM, env: ENV, kbps: KBPS, at: new Date().toISOString() };
  const t00 = Date.now(); let world = null, E = null; const samp = [];
  try {
    world = await L.bootWorld({ seed: SEED, env: ENV, kbps: KBPS, tmpPrefix: '/tmp/t1609w-' });
    out.boot = world.boot; out.bootMs = world.bootMs;
    await sleep(20000);
    E = await L.open(ENG); out.ua = E.ua;
    await E.goto('http://localhost:3010/?lag=30');
    let ready = false; for (let k = 0; k < 480 && !ready; k++) { try { ready = !!(await E.exA(P.READY)); } catch (e) {} if (!ready) await sleep(250); }
    out.lobbyHf = ready;
    await E.exA(P.HOOK);
    await E.exA('window.__ep = Date.now() - performance.now(); return window.__ep;');
    const iv = setInterval(() => samp.push([Date.now(), L.NET.sent, L.NET.down, L.NET.conns]), 20);
    await E.exA(P.CLICK);
    let entered = false; for (let k = 0; k < 720 && !entered; k++) { try { entered = !!(await E.exA(P.ENTERED)); } catch (e) {} if (!entered) await sleep(250); }
    out.entered = entered; if (!entered) throw new Error('입장 못 함');
    await sleep(6000); clearInterval(iv);
    out.load = await E.exA(P.LOADREPORT);
    const ep = await E.exA('return window.__ep;'); const at = out.load.at;
    const rx = await E.exA(P.RX);
    const sec = (k) => (at[k] != null && at.click != null ? +((at[k] - at.click) / 1000).toFixed(3) : null);
    out.sec = { welcome: sec('welcomeRx'), frame1: sec('frame1'), input: sec('input') };
    const bytesAt = (tp) => { const te = ep + tp; let b = samp[0]; for (const s of samp) { if (s[0] <= te) b = s; else break; } return b; };
    const b0 = bytesAt(at.click), b1 = bytesAt(at.frame1);
    out.wire = { sentAtClick: b0[1], sentAtFrame1: b1[1], KBtoFrame1: +((b1[1] - b0[1]) / 1024).toFixed(1), queuedKB: +((b1[2] - b0[2]) / 1024).toFixed(1), sentTotalKB: +((samp[samp.length - 1][1] - b0[1]) / 1024).toFixed(1) };
    out.msgsToFrame1 = rx.filter((m) => m[0] <= at.frame1).length; out.msgsAll = rx.length;
    out.welcomeChars = out.load.welcome && out.load.welcome.chars; out.welcomeKB = +(out.welcomeChars / 1024).toFixed(1);
    out.proof = await E.exA(`const c = conns.get('hanbando'); return { wel: window.__wel || null, buildings: c.buildings.size, mobs: c.mobs ? c.mobs.size : -1, hfHit: window.__wel && window.__wel.hfHit, terrainInWelcome: window.__wel && window.__wel.ht };`);
    out.byTypeToFrame1 = (() => { const o = {}; for (const m of rx) { if (m[0] > at.frame1) break; const e = o[m[1]] || (o[m[1]] = [0, 0]); e[0]++; e[1] += m[2]; } return o; })();
    out.welStat = await E.exA(P.WELSTAT); if (out.welStat) { out.welStat.bldN = out.welStat.bld; out.welStat.bldIdsN = out.welStat.bldIds.length; delete out.welStat.bldIds; }
    out.zoneLogErr = (world.z._o.match(/error|exception|TypeError/gi) || []).length;
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 800); }
  try { if (E) await E.close(); } catch (e) {}
  out.totalSec = Math.round((Date.now() - t00) / 1000);
  L.killAll(world);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ engine: ENG, arm: ARM, err: out.err, sec: out.sec, wire: out.wire, welKB: out.welcomeKB, msgs: out.msgsToFrame1, bld: out.welStat && out.welStat.bld, terr: out.welStat && out.welStat.terrain, proof: out.proof && [out.proof.hfHit, out.proof.terrainInWelcome, out.proof.buildings], totalSec: out.totalSec }));
  process.exit(0);
})();
