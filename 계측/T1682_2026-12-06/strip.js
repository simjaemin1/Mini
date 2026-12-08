// 탐침 줄에서 시계 칸(cpu · cpuUs · cpuMax · saveUs · mem · cpuMs)을 빼고 찍는다 — 고치기 전 ↔ 뒤 cmp 용
const fs = require('fs'), zlib = require('zlib');
const f = process.argv[2]; let s = fs.readFileSync(f); if (f.endsWith('.gz')) s = zlib.gunzipSync(s);
const DROP = new Set(['cpu', 'cpuUs', 'cpuMax', 'saveUs', 'mem', 'cpuMs', 't']);
const clean = (o) => { if (Array.isArray(o)) return o.map(clean); if (o && typeof o === 'object') { const r = {}; for (const k of Object.keys(o)) if (!DROP.has(k)) r[k] = clean(o[k]); return r; } return o; };
for (const l of String(s).split('\n')) if (l.trim()) process.stdout.write(JSON.stringify(clean(JSON.parse(l))) + '\n');
