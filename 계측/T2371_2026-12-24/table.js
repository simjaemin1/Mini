#!/usr/bin/env node
// (T2371) casts.jsonl → 표 둘: 잰 낚음 %(앞 ↔ 뒤) · 같은 던짐을 규칙만 바꿔 다시 셈(보인 때 = 찌를 그린 때). 쓰는 법: node table.js <casts.jsonl …>
'use strict';
const fs = require('fs'), LAT = 150, R = process.argv.slice(2).flatMap((f) => fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse)).filter((r) => r.got);
const q = (a, p) => { a = a.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? Math.round(a[Math.floor((a.length - 1) * p)]) : '—'; };
const KO = { crucian: '붕어', mandarin: '쏘가리', barbel: '누치', catfish: '메기', carp: '잉어' }, hit = (r) => /낚음|빈바늘/.test(r.res || '');   // 빈바늘 = 제때 챘는데 그 칸 어장이 마름
const G = new Map(); for (const r of R) { const k = [r.vp === '1100x800' ? '늦춤 ' + r.cpu : '작은 창', r.sp].join('|'); if (!G.has(k)) G.set(k, []); G.get(k).push(r); }
const FR = new Map(fs.readFileSync(require('path').join(__dirname, 'cfg.jsonl'), 'utf8').trim().split('\n').map(JSON.parse).map((c) => [[c.vp === '1100x800' ? '늦춤 ' + c.cpu : '작은 창', c.sp].join('|'), c.fr50]));
const pc = (a, f) => `${Math.round(100 * a.filter(f).length / a.length)} (${a.filter(f).length}/${a.length})`;
const old = (r) => r.press - r.bite <= r.win + LAT, RULE = [['종전', old], ['판정 134 식(여유 얹음)', (r) => old(r) || r.press - r.drawn <= r.win + LAT], ['판정 136 식(만든 것)', (r) => old(r) || r.press - r.drawn <= r.win]];
console.log('| 화면 | 고기 | 창 + 150 ms | 앞 낚음 % | 뒤 낚음 % | 한 장 ms | 문→그림 ms | 그림→누름 ms 10 · 50 · 90 % |\n|' + '---|'.repeat(8));
for (const [k, v] of G) { const [s, sp] = k.split('|'); console.log(`| ${s} | ${KO[sp]} | ${v[0].win + LAT} | ${pc(v.filter((r) => r.arm === '앞'), hit)} | ${pc(v.filter((r) => r.arm === '뒤'), hit)} | ${FR.get(k)} | ${q(v.map((r) => r.drawn - r.bite), .5)} | ${[.1, .5, .9].map((p) => q(v.map((r) => r.press - r.drawn), p)).join(' · ')} |`); }
console.log('\n| 화면 | 고기 | ' + RULE.map((x) => x[0]).join(' | ') + ' |\n|' + '---|'.repeat(5));
for (const [k, v] of G) { const [s, sp] = k.split('|'); console.log(`| ${s} | ${KO[sp]} | ${RULE.map((x) => pc(v, x[1])).join(' | ')} |`); }
