'use strict';
// T2439 계측 — 저장 세계(DB)만 읽어 마을마다 부탁 문의 칸을 `doorlog.js` 와 같은 꼴 한 줄로 낸다(서버를 안 띄움). node saved.js <세계.db> > <out.jsonl>
const D = require('better-sqlite3'), d = new D(process.argv[2], { readonly: true }), DEL = JSON.parse(require('fs').readFileSync(process.argv[3], 'utf8').split('\n')[0]).del;
const R = (z) => +(+z || 0).toPrecision(5), by = {}; for (const r of d.prepare('select * from village_requests where filled<qty').all()) (by[r.vid] = by[r.vid] || []).push([r.item, r.qty, r.rew_item, r.rew_qty, r.day]);
const v = d.prepare('select * from villages').all().map((w) => { const j = JSON.parse(w.econ_state), e = j._consEMA || {}, s = j.storage || {}, i = {};
  for (const r of DEL) { const em = +e[r] || 0, st = +s[r] || 0; if (em > 0 || st > 0) i[r] = [R(em), R(st), em > 0 ? (st < em * 5 ? 's' : st > em * 45 ? 'g' : '-') : '-']; }
  return { id: w.id, n: w.name, p: (j.npcs || []).length, day: w.day, i, q: by[w.id] || [] }; });
console.log(JSON.stringify({ d: v[0].day, k: 'saved', v }));
