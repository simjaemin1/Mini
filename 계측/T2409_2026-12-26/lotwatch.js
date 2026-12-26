#!/usr/bin/env node
// T2409 — node lotwatch.js <존 db> <낼 jsonl> <끝 표시 파일> : 5초마다 온보딩 장부를 읽기만 해서 달라진 줄을 적는다(빈터 권리 · 채운 수 · 첫 부탁)
'use strict';
const fs = require('fs'), D = require('better-sqlite3'), [f, out, done] = process.argv.slice(2), seen = {};
let d = null, tb = null;
const tick = () => {
  if (fs.existsSync(done)) process.exit(0);
  try {
    d = new D(f, { readonly: true, fileMustExist: true });
    tb = tb || (d.prepare("select name n from sqlite_master where type='table' and sql like '%lot_ok%'").get() || {}).n;
    if (tb) for (const r of d.prepare(`select player_id p,start_vid v,first_item i,first_done fd,contrib c,lot_ok l from ${tb}`).all()) { const k = JSON.stringify(r); if (seen[r.p] !== k) { seen[r.p] = k; fs.appendFileSync(out, JSON.stringify(Object.assign({ t: Date.now() }, r)) + '\n'); } }
  } catch (e) { if (!/unable to open|busy|locked|no such/i.test(String(e))) fs.appendFileSync(out + '.err', String(e) + '\n'); }
  try { if (d) d.close(); } catch (e) {} d = null;
};
setInterval(tick, 5000);
