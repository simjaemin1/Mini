#!/usr/bin/env node
'use strict';
// q3-table.js — 안 끈 판(C) ↔ 껐다 켠 판(B) 날마다 길목 표 쌍 수. 쓰법: node q3-table.js <C dir> <A dir> <B dir> <out.md>
const fs = require('fs');
const rd = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter((r) => r && r.day != null); } catch (e) { return []; } };
const [C, A, B, out] = process.argv.slice(2);
const L = (d) => { const m = new Map(); for (const r of rd(d + '/pairs.jsonl')) m.set(r.day, r); return m; };
const c = L(C), a = L(A), b = L(B);
const restored = (d) => { try { const t = fs.readFileSync(d + '/zlog-zone.txt', 'utf8'); const m = /교역로 캐시 복원: (\d+)쌍/.exec(t); return m ? +m[1] : 0; } catch (e) { try { const t = require('zlib').gunzipSync(fs.readFileSync(d + '/zlog-zone.txt.gz')).toString(); const m = /교역로 캐시 복원: (\d+)쌍/.exec(t); return m ? +m[1] : 0; } catch (e2) { return 0; } } };
const days = [...new Set([...c.keys(), ...a.keys(), ...b.keys()])].sort((x, y) => x - y);
const g = (m, d, f) => { const r = m.get(d); return r ? f(r) : '-'; };
const np = (r) => (r.pairs || []).length, pe = (r) => (r.pend || []).length, mem = (r) => (r.rd ? r.rd.mem : '-'), wl = (r) => (r.rd ? r.rd.warmLeft : '-');
const same = (d) => { const x = c.get(d), y = b.get(d); if (!x || !y) return '-'; const X = new Map(x.pairs), Y = new Map(y.pairs); let s = 0, o = 0, n = 0, df = 0; for (const [k, v] of X) { if (!Y.has(k)) o++; else if (JSON.stringify(v) === JSON.stringify(Y.get(k))) s++; else df++; } for (const k of Y.keys()) if (!X.has(k)) n++; return `${s}/${o}/${n}/${df}`; };
let md = `복원된 교역로(\`교역로 캐시 복원\` 로그): 안 끈(C) ${restored(C)}쌍 · 끄기 전(A) ${restored(A)}쌍 · 껐다 켠(B) ${restored(B)}쌍\n\n`;
md += '| 날 | 안 끈 C 표 | C 대기 | C 길캐시 | A(끄기 전) 표 | B(켠 뒤) 표 | B 대기 | B 길캐시 | B 데우기줄 | 같음/C만/B만/단다름 |\n|---|---|---|---|---|---|---|---|---|---|\n';
for (const d of days) md += `| ${d} | ${g(c, d, np)} | ${g(c, d, pe)} | ${g(c, d, mem)} | ${g(a, d, np)} | ${g(b, d, np)} | ${g(b, d, pe)} | ${g(b, d, mem)} | ${g(b, d, wl)} | ${same(d)} |\n`;
fs.writeFileSync(out, md); console.log(md);
