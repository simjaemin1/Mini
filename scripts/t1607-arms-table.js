#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1607 표 만들기 · 제품 무변 · 읽기만)
// === scripts/t1607-arms-table.js — 몫 가르기 팔 넷(밭 끔·사냥 끔 / 밭 켬 / 사냥 켬 / 둘 다) 한 표 ===
//   쓰는 법: node scripts/t1607-arms-table.js <팔 폴더 부모> [--out <md>]   (부모 아래 arm-base · arm-farm · arm-hunt · arm-both · 각 p89/days.jsonl · arm.json)
//   끝 인구 = 마지막 날 마을 pop 합 · 굶어 죽음 = 마을 `_fdDeadTot`(누계) 마지막 날 합 · 고기 = 철마다 (사냥 켬 arm: 몸이 곳간에 넣은 양 putG+ext · 끔 arm: 장부 몫 D) · D 는 늘 같이 적는다.
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2]; if (!ROOT) { console.error('쓰는 법: node scripts/t1607-arms-table.js <부모> [--out <md>]'); process.exit(2); }
const oi = process.argv.indexOf('--out');
const Cal = require(path.join(__dirname, '..', 'server', 'calendar'));
const KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
const ARMS = [['base', '밭 끔 · 사냥 끔(기준)', 0, 0], ['farm', '밭 켬 · 사냥 끔', 1, 0], ['hunt', '밭 끔 · 사냥 켬', 0, 1], ['both', '밭 켬 · 사냥 켬', 1, 1]];
const jl = (f) => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
// 사냥 끔 팔은 몸이 안 넣으니(장부 산출) `lib-t1607-meat.js` 가 적은 econ 고기 산출(`dailyProductionBuf.meat` · 하루 경계 줄 d = 그 앞날 산출)을 쓴다 — 사냥 켬 팔의 putG+ext 와 같은 값임을 12날 시험으로 맞췄다
function meatSeason(k) {
  const f = path.join(ROOT, 'meat-' + k, 'm', 'meat.jsonl'); if (!fs.existsSync(f)) return null;
  const o = {}; let prev = null, cnt = {}, cur = null, keyOf = {};
  const rows = jl(f), days = [...new Set(rows.map((r) => r.d))].sort((a, b) => a - b);
  for (const d of days) { const sn = Cal.seasonOf(Math.max(0, d - 1)); if (sn !== prev) { cnt[sn] = (cnt[sn] || 0) + 1; cur = KO[sn] + cnt[sn]; prev = sn; } keyOf[d] = cur; }
  for (const r of rows) o[keyOf[r.d]] = (o[keyOf[r.d]] || 0) + (r.pre || 0);
  return o;
}
const out = []; const P = (s = '') => out.push(s);
const R = [];
for (const [k, nm, farm, hunt] of ARMS) {
  const dir = path.join(ROOT, 'arm-' + k);
  const pf = path.join(dir, 'p89', 'days.jsonl');
  if (!fs.existsSync(pf)) { R.push({ k, nm, miss: 1 }); continue; }
  const V = jl(pf).filter((r) => r.t === 'v'), last = Math.max(...V.map((r) => r.d));
  let J = null; try { J = JSON.parse(fs.readFileSync(path.join(dir, 'arm.json'), 'utf8')); } catch (e) {}
  const L = V.filter((r) => r.d === last);
  const pop = L.reduce((x, r) => x + r.pop, 0), dead = L.reduce((x, r) => x + (r.dead || 0), 0);
  const popAt = (d) => V.filter((r) => r.d === d).reduce((x, r) => x + r.pop, 0);
  const seas = {}; let seasKey = {}; let prev = null, cnt = {}, cur = null;
  const days = [...new Set(V.map((r) => r.d))].sort((a, b) => a - b);
  for (const d of days) { const s = Cal.seasonOf(d); if (s !== prev) { cnt[s] = (cnt[s] || 0) + 1; cur = KO[s] + cnt[s]; prev = s; } seasKey[d] = cur; }
  for (const r of V) { const s = seasKey[r.d]; const o = seas[s] || (seas[s] = { D: 0, put: 0, kil: 0, d0: r.d, d1: r.d, hunB: 0, hunE: 0 }); o.D += r.D || 0; o.put += (r.putG || 0) + (r.ext || 0); o.kil += r.kil || 0; o.d1 = Math.max(o.d1, r.d); o.d0 = Math.min(o.d0, r.d); o.hunB += r.hunB || 0; o.hunE += r.hunE || 0; }
  const ms = meatSeason(k); if (ms) for (const sn of Object.keys(ms)) { const o = seas[sn] || (seas[sn] = { D: 0, put: 0, kil: 0, hunB: 0, hunE: 0 }); o.put = ms[sn]; o.ledger = 1; }
  R.push({ k, nm, farm, hunt, last, pop, dead, popAt, seas, deadTot: J && J.deadTot, wall: (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'arm.done'), 'utf8')).sec; } catch (e) { return null; } })(), hunB: V.reduce((x, r) => x + (r.hunB || 0), 0), hunE: V.reduce((x, r) => x + (r.hunE || 0), 0), kil: V.reduce((x, r) => x + (r.kil || 0), 0) });
}
const f0 = (x) => (x == null ? '-' : Math.round(x).toLocaleString('en-US'));
P('## 몫 가르기 — 빨리 감은 시계 · 시드 1020 · 200날 · 팔 넷');
P('| 팔 | 끝 날 | 끝 인구 | 날 50 | 날 100 | 굶어 죽음(누계) | 사냥꾼 몸-날 | 잡은 마리 | 벽시계(초) |'); P('|---|---|---|---|---|---|---|---|---|');
for (const r of R) { if (r.miss) { P(`| ${r.nm} | (판 없음) |||||||`); continue; } P(`| ${r.nm} | ${r.last} | ${f0(r.pop)} | ${f0(r.popAt(50))} | ${f0(r.popAt(100))} | ${f0(r.dead)} | ${f0(r.hunB)} | ${f0(r.kil)} | ${r.wall || '-'} |`); }
const base = R.find((r) => r.k === 'base' && !r.miss);
if (base) { P(); P('기준 대비 끝 인구: ' + R.filter((r) => !r.miss).map((r) => `${r.nm} ${f0(r.pop)} (${(r.pop - base.pop >= 0 ? '+' : '') + f0(r.pop - base.pop)})`).join(' · ')); }
P(); P('### 철마다 고기가 곳간에 든 양 (econ 고기 단위 · 마을 합 · 사냥 켬 = 몸이 넣은 양 putG+ext · 끔 = econ 장부 산출 `dailyProductionBuf.meat` · 괄호 = 사냥 켬 팔의 같은 철 장부 몫 D — 몸이 안 나가면 D 는 곳간에 안 든다)');
const keys = []; for (const r of R) if (!r.miss) for (const s of Object.keys(r.seas)) if (!keys.includes(s)) keys.push(s);
P('| 철 | ' + R.filter((r) => !r.miss).map((r) => r.nm).join(' | ') + ' |'); P('|---|' + R.filter((r) => !r.miss).map(() => '---').join('|') + '|');
for (const s of keys) P(`| ${s} | ` + R.filter((r) => !r.miss).map((r) => { const o = r.seas[s]; if (!o) return '-'; return f0(o.put) + (r.hunt ? ` (D ${f0(o.D)})` : ''); }).join(' | ') + ' |');
if (oi >= 0) fs.writeFileSync(process.argv[oi + 1], out.join('\n') + '\n'); else console.log(out.join('\n'));
