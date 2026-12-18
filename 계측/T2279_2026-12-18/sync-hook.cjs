// T2279 — 뜬 세계(마을당 몸 1 판틀 체크포인트)를 몸 무제한으로: 부팅이 끝난 뒤 한 번, 마을마다 운영 몸 동기 문(`t1432Sync` = `syncVillagePop(vil, n)`)을 n = Infinity 로 부른다.
//   부팅은 저장 몸을 다 되살린 마을에 몸 수를 안 맞춘다(T1587 · maxDelta 0) → 그 뒤 하루 ±2(`POP_SYNC_PER_DAY`)씩만 따라가 한 밤 안에 몸이 econ 사람 수에 못 닿는다.
//   하네스 문 하나(제품 글자 0) · 부른 뒤 몸 수를 `T2279_SYNC_OUT` 에 적는다.
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let done = false, tries = 0;
const iv = setInterval(() => {
  try {
    tries++;
    const k = path.join(ROOT, 'server', 'villages.js'); if (!require.cache[k]) return; const V = require.cache[k].exports;
    if (!V || !V.__t1551 || typeof V.t1432Sync !== 'function') return;
    const st = V.__t1551.st(); if (!st || !st.byDbId || !st.byDbId.size) return;
    let zoneUp = false; for (const kk of Object.keys(require.cache)) if (/server[\\/]zone\.js$/.test(kk) && require.cache[kk].exports && typeof require.cache[kk].exports.__t1861Bind === 'function') zoneUp = true;
    if (!zoneUp || tries < 30) return;   // 부팅 동기 · 직업 배정이 끝나도록 30초 기다림
    let before = 0, after = 0, econ = 0;
    for (const vil of st.byDbId.values()) { if (!vil.econ || !vil.npcPids) continue; before += vil.npcPids.length; econ += vil.econ.npcs.length; V.t1432Sync(vil, Infinity); after += vil.npcPids.length; }
    done = true; clearInterval(iv);
    if (process.env.T2279_SYNC_OUT) fs.writeFileSync(process.env.T2279_SYNC_OUT, JSON.stringify({ before, after, econ, at: new Date().toISOString() }));
  } catch (e) { if (process.env.T2279_SYNC_OUT) fs.writeFileSync(process.env.T2279_SYNC_OUT, JSON.stringify({ err: String(e && e.stack || e).slice(0, 500) })); clearInterval(iv); }
}, 1000); iv.unref();
