#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1736 판 자 · 제품 무변)
// t1308 이어 돈 판(마디 조각 seg-*.json.sbc.json · seg-*.json.t740.json)을 서버 기준선 한 시드와 날마다 맞댄다.
// ★t1308 merge() 는 sbc 꼴(days = [[d, wd, h, vh]])을 못 묶는다(r.d 를 읽음) — 여기서 조각을 직접 잇는다.
// 쓰는 법: node scripts/t1736-compare.js <t1308 폴더> <기준선.json> <시드>
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const H = (s, n) => crypto.createHash('sha1').update(s).digest('hex').slice(0, n);
const [DIR, BASE, SEED] = process.argv.slice(2);
const b = JSON.parse(fs.readFileSync(BASE, 'utf8')).byseed[SEED];
const P = JSON.parse(fs.readFileSync(path.join(DIR, 'progress.json'), 'utf8'));
const segs = P.segs.map((s) => s.from).sort((x, y) => x - y);
const eco = [], side = { names: null, days: [] }; let last = -1, lastS = -1;
for (const s of segs) {
  const f = path.join(DIR, `seg-${s}.json.sbc.json`);
  const o = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const r of o.days) if (r[0] > last) { eco.push(Object.assign(r.slice(), { seg: s })); last = r[0]; }
  try { const t = JSON.parse(fs.readFileSync(path.join(DIR, `seg-${s}.json.t740.json`), 'utf8')); side.names = side.names || t.names;
    for (const r of t.days) if (r.d > lastS) { side.days.push(r); lastS = r.d; } } catch (e) {}
}
// 경제 날 지문
const bm = new Map(b.days.map((r) => [r[0], r]));
let n = 0, first = null, diffDays = 0;
for (const r of eco) { const q = bm.get(r[0]); if (!q) continue; n++; if (r[2] !== q[2] || r[1] !== q[1]) { diffDays++; if (!first) {
  const vi = r[3].map((x, i) => (x !== q[3][i] ? i : -1)).filter((i) => i >= 0);
  first = { day: r[0], seg: r.seg, villages: vi.map((i) => ({ v: b.names[i], cells: ['st', 'pp', 'hs', 'tr'].filter((_, k) => r[3][i].slice(k * 4, k * 4 + 4) !== q[3][i].slice(k * 4, k * 4 + 4)) })) }; } } }
// 생활층(마을 칸) 지문 — server-baseline-check sideCondense · sideCompare 와 같은 글자
let sres = null;
if (b.side && side.days.length) {
  const keys = [...new Set(side.days.flatMap((r) => Object.keys(r.f)))].sort();
  const od = side.days.map((r) => { const hs = keys.map((k) => H(r.f[k] || '∅', 8)); return [r.d, H(hs.join(''), 12), hs]; });
  const sb = new Map(b.side.days.map((r) => [r[0], r])), ok = new Map(keys.map((k, i) => [k, i])), bk = new Map(b.side.keys.map((k, i) => [k, i]));
  const E8 = H('∅', 8); let cm = 0, sfirst = null, sdiff = 0;
  for (const r of od) { const q = sb.get(r[0]); if (!q) continue; cm++;
    if (r[1] === q[1] && keys.length === b.side.keys.length) continue;
    const ks = [...new Set([...keys, ...b.side.keys])].filter((k) => (ok.has(k) ? r[2][ok.get(k)] : E8) !== (bk.has(k) ? q[2][bk.get(k)] : E8));
    if (ks.length) { sdiff++; if (!sfirst) sfirst = { day: r[0], fields: ks }; } }
  sres = { compared: cm, of: b.side.days.length, diffDays: sdiff, first: sfirst };
}
// 끝 여덟 수 · 사람
let run = null; try { run = JSON.parse(fs.readFileSync(path.join(DIR, `seg-${segs[segs.length - 1]}.json`), 'utf8')); } catch (e) {}
const out = { dir: DIR, segs: P.segs, econ: { compared: n, of: b.days.length, diffDays, first }, side: sres,
  eight: run && run.eight, baseEight: b.eight, empty: run && run.empty, baseEmpty: b.empty };
console.log(JSON.stringify(out, null, 1));
