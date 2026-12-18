#!/usr/bin/env node
// (@regress 없음 · 계측) night3.js 판 폴더 → 손님마다 한 줄 표(불 · 움집 · 몸 줄 가장 깊은 추위 · 가장 낮은 체력 · 쓰러짐 · 깬 끼니 · 아침 체력 · 같은 말 60초 넘은 분 · 밤 채비에 쓸모 있는 화면 말 수)
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2]; const o = JSON.parse(fs.readFileSync(path.join(D, 'run.json'), 'utf8'));
const body = fs.existsSync(path.join(D, 'body.jsonl')) ? fs.readFileSync(path.join(D, 'body.jsonl'), 'utf8').trim().split('\n').map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean) : [];
const NIGHT = /불|모닥|땔감|추위|추운|춥|밤|움집|지붕|화덕|따뜻|얼|바람|옷/;
const out = [];
o.guests.forEach((g, gi) => {
  if (!g) return;
  const B = body.filter((b) => b.name === `t2243g${gi}`);
  const minHp = B.length ? Math.min(...B.map((b) => b.hp)) : null, maxCold = B.length ? Math.max(...B.map((b) => b.cold)) : null;
  const last = B[B.length - 1] || {};
  const segs = (g.segs || []).filter((s) => s.dur > 60);
  const same = segs.reduce((a, s) => a + s.dur, 0) / 60;
  // 화면이 한 말(숫자 빼고 같은 말은 하나 · 판틀 텔레포트 글 뺌) — 칸 글(구간) + 알림
  const lines = new Set();
  for (const s of g.segs || []) if (s.guide) lines.add('칸 ' + s.item + ': ' + s.guide.replace(/[0-9]+(\.[0-9]+)?/g, '#'));
  for (const [, n] of g.notices || []) if (!/텔레포트/.test(n)) lines.add('알림 ' + String(n).replace(/[0-9]+(\.[0-9]+)?/g, '#'));
  const L = [...lines], useful = L.filter((l) => NIGHT.test(l));
  out.push({ g: g.vname + (g.place ? '@' + g.place : ''), fire: g.fire ? `${(g.fire.sec / 60).toFixed(1)}분 ${g.fire.sky} ${g.fire.where}` : '없음',
    feeds: (g.feeds || []).length, out: (g.fireOut || []).map((x) => x.sky).join(',') || '-', hut: g.hutAt ? `${(g.hutAt.sec / 60).toFixed(1)}분 ${g.hutAt.sky}` : '없음',
    maxCold, minHp, downs: g.downs, wakes: g.wakes || [], downTxts: g.downTxts || [], morningHp: last.hp, morningCold: last.cold, endSky: g.end && g.end.sky, endWhy: g.endWhy, cut: g.cut || null,
    sameMin: +same.toFixed(1), sameSegs: segs.map((s) => `${s.item} ${(s.dur / 60).toFixed(1)}분`), lines: L.length, useful: useful.length, usefulL: useful, allL: L, noFuel: g.noFuelAt || null,
    nearFireAt: g.ms && g.ms['불 곁'], wind: B.length ? Math.max(...B.map((b) => b.wind)) : null, minC: B.length ? Math.min(...B.map((b) => b.C)) : null, indoor: B.filter((b) => b.indoor).length + '/' + B.length, nf: B.filter((b) => b.nearFire).length + '/' + B.length });
});
if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
else for (const r of out) { console.log(`== ${r.g} | 불 ${r.fire} · 넣음 ${r.feeds} · 꺼짐 ${r.out} | 움집 ${r.hut} | 추위 최대 ${r.maxCold} · 체력 최저 ${r.minHp} · 쓰러짐 ${r.downs} | 아침 ${r.endSky} 체력 ${r.morningHp} 추위 ${r.morningCold} (${r.endWhy}) | 같은 말 60초+ ${r.sameMin}분 [${r.sameSegs.join(' / ')}] | 화면 말 ${r.lines} · 밤 채비 ${r.useful} | 바람 최대 ${r.wind} · 기온 최저 ${r.minC} · 지붕 ${r.indoor} · 불 곁 ${r.nf}`);
  if (r.cut) console.log('   끊음', JSON.stringify(r.cut)); if (r.wakes.length) console.log('   깸', JSON.stringify(r.wakes)); if (r.downTxts.length) console.log('   쓰러짐 글', JSON.stringify(r.downTxts)); if (r.noFuel) console.log('   땔감 없음', JSON.stringify(r.noFuel)); }
