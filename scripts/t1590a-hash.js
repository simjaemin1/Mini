#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1590 계측) 쓰는 법: node scripts/t1590a-hash.js <w.db> … → 표마다 줄 수 · sha1 (road_chunks 는 zone/ck/n/data 전부)
const { DatabaseSync } = require('node:sqlite'), crypto = require('crypto');
for (const f of process.argv.slice(2)) {
  const db = new DatabaseSync(f, { readOnly: true });
  const tabs = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name);
  console.log('#', f);
  for (const t of tabs) { try { const h = crypto.createHash('sha1'); let n = 0; for (const r of db.prepare(`SELECT * FROM "${t}" ORDER BY 1,2`).iterate()) { h.update(JSON.stringify(r, (k, v) => (typeof v === 'bigint' ? String(v) : (v && v.constructor === Uint8Array ? Buffer.from(v).toString('base64') : v)))); n++; } console.log(t, n, h.digest('hex').slice(0, 12)); } catch (e) { console.log(t, 'ERR', String(e).slice(0, 60)); } }
}
