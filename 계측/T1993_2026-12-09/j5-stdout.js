#!/usr/bin/env node
// [T1993 J5 사본] 켬 기본에서 "새로 찍히는 표준 출력 줄" 0 — 존 · central 을 env 미설정(켬 기본) ↔ T1947_LEAF_FIRST=0 으로 띄워 부팅 + 접속 직후의 표준 출력을 모아 견준다(숫자 · 시각은 지워서). 쓰는 법: node j5-stdout.js
'use strict';
const fs = require('fs'); const L = require('../T1609_2026-12-04/t1609-lib');
const norm = (t) => t.split('\n').map((l) => l.replace(/\d+(\.\d+)?/g, '#').replace(/\/tmp\/[^\s"']+/g, '/tmp/X').trim()).filter(Boolean);
(async () => {
  const res = {};
  for (const [name, extra] of [['미설정(켬 기본)', {}], ['T1529_WELCOME_BOX=0', { T1529_WELCOME_BOX: '0' }]]) {
    const world = await L.bootWorld({ seed: '/home/user/t1643/empty.db', env: Object.assign({ E2E_GIVE: '1' }, extra), kbps: 0, tmpPrefix: '/tmp/j5w-' });
    await new Promise((r) => setTimeout(r, 15000));
    // 접속 한 번(welcome 을 한 번 보낸다 · 켬이면 first 칸이 실린다)
    let wel = null; try { const E = await L.open('chrome'); await E.goto('http://localhost:3010/?lag=30'); await new Promise((r) => setTimeout(r, 6000)); try { await E.exA(`document.getElementById('enter').click(); return true;`); } catch (e) {} await new Promise((r) => setTimeout(r, 8000)); wel = await E.exA(`const r = await window.__loadReport(); return r && r.welcome ? { chars: r.welcome.chars } : null;`).catch(() => null); await E.close(); } catch (e) { wel = 'err ' + String(e).slice(0, 80); }
    res[name] = { z: norm(world.z._o), c: norm(world.c._o), first: wel };
    L.killAll(world); await new Promise((r) => setTimeout(r, 3000));
  }
  const [a, b] = Object.values(res), set = (x) => new Set(x);
  const newZ = a.z.filter((l) => !set(b.z).has(l)), newC = a.c.filter((l) => !set(b.c).has(l)), goneZ = b.z.filter((l) => !set(a.z).has(l)), goneC = b.c.filter((l) => !set(a.c).has(l));
  const out = { 켬기본_welcome_hfHit: a.first, 끔_welcome_hfHit: b.first, 줄수: { 켬기본_존: a.z.length, 끔_존: b.z.length, 켬기본_central: a.c.length, 끔_central: b.c.length }, 켬에만_있는_줄_존: newZ, 켬에만_있는_줄_central: newC, 끔에만_있는_줄_존: goneZ, 끔에만_있는_줄_central: goneC };
  fs.writeFileSync(__dirname + '/gates/J5_stdout.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out).slice(0, 800)); process.exit(0);
})();
