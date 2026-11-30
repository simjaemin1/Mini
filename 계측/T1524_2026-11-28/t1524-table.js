#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1524 표 · 판 폴더만 읽는다)
// === t1524-table.js — 판 줄(day-<시드>.jsonl) · 전쟁 줄(로그 · wars/*.war.gz) → 표(table.md) · 요약(summary.json) ===
//   node t1524-table.js [OUT=/home/user/t1524-out] > table.md   — 판마다 100날 곡선 · 하루 초 열 배 되는 날 · 가장 오래 선 교전 · 안 끊은 판 ↔ 마디 판 지문 견줌
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const OUT = process.argv[2] || '/home/user/t1524-out', RUNS = path.join(OUT, 'runs');
const med = (a) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const f1 = (x) => (x == null || !isFinite(x) ? '—' : (Math.round(x * 10) / 10).toString());
function days(dir, seed) {   // 날 → 줄(마지막 줄이 이긴다)
  const m = new Map(); let f; try { f = fs.readFileSync(path.join(dir, 'obs', `day-${seed}.jsonl`), 'utf8'); } catch (e) { return m; }
  for (const l of f.split('\n')) { if (!l) continue; try { const r = JSON.parse(l); if (r.day != null) m.set(r.day, r); } catch (e) {} } return m;
}
function warLines(dir) {   // [{d, act, eng, fights, dead}] — janitor 가 뽑은 gz + 남은 로그
  const out = new Map(); const add = (t) => { const re = /전쟁 day (\d+):.*?전투 (\d+)\(.*?사상 (\d+).*?활성 (\d+).*?교전 (\d+)/g; let m; while ((m = re.exec(t))) out.set(+m[1], { d: +m[1], fights: +m[2], dead: +m[3], act: +m[4], eng: +m[5] }); };
  try { for (const f of fs.readdirSync(path.join(dir, 'wars'))) if (/war\.gz$/.test(f)) add(zlib.gunzipSync(fs.readFileSync(path.join(dir, 'wars', f))).toString('utf8')); } catch (e) {}
  try { for (const f of fs.readdirSync(dir)) if (/^seg-\d+\.log$/.test(f)) { const t = require('child_process').execFileSync('grep', ['-a', '전쟁 day', path.join(dir, f)], { maxBuffer: 1 << 30 }).toString('utf8'); add(t); } } catch (e) {}
  return [...out.values()].sort((a, b) => a.d - b.d);
}
function streak(w) {   // 가장 오래 선 교전 — 교전 ≥ 1 이 이어진 날 수(전투 수가 안 늘어난 채 이어진 것 따로)
  let best = 0, bestAt = 0, cur = 0, bestS = 0, bestSAt = 0, curS = 0, prev = null; const cs = new Map();
  for (const r of w) {
    if (r.eng >= 1 && (prev == null || r.d === prev.d + 1)) cur++; else cur = r.eng >= 1 ? 1 : 0;
    if (r.eng >= 1 && prev && r.d === prev.d + 1 && prev.eng >= 1 && r.fights === prev.fights && r.dead === prev.dead) curS++; else curS = r.eng >= 1 ? 1 : 0;
    if (cur > best) { best = cur; bestAt = r.d; } if (curS > bestS) { bestS = curS; bestSAt = r.d; }
    cs.set(r.d, curS); prev = r;
  }
  return { best, bestAt, bestS, bestSAt, cs };
}
const ids = fs.existsSync(RUNS) ? fs.readdirSync(RUNS).filter((n) => /^(seg|one)-(off|on)-\d+(\.attempt\d+)?$/.test(n)).sort() : [];
const sum = {}; let md = '';
for (const id of ids) {
  const dir = path.join(RUNS, id), seed = id.match(/-(\d+)(\.attempt\d+)?$/)[1], kind = id.split('-')[0];
  let D; if (/attempt/.test(id)) { D = new Map(); try { for (const l of fs.readFileSync(path.join(dir, `day-${seed}.jsonl`), 'utf8').split('\n')) if (l) { const r = JSON.parse(l); if (r.day != null) D.set(r.day, r); } } catch (e) {} } else D = days(dir, seed);
  if (!D.size) continue;
  const W = /attempt/.test(id) ? [] : warLines(dir), S = streak(W), wm = new Map(W.map((r) => [r.d, r]));
  const dl = [...D.keys()].sort((a, b) => a - b), last = dl[dl.length - 1];
  const warm = (r) => !(kind === 'seg' && r.day % 100 === 1) && r.day > 1;   // 마디 첫날은 부팅(가상 시계 첫 날 ≈ 100초)이라 뺀다
  const base = med(dl.filter((d) => d >= 100 && d <= 300 && warm(D.get(d))).map((d) => D.get(d).sec));
  let tenx = null; for (let i = 5; i < dl.length; i++) { const win = dl.slice(i - 4, i + 1).filter((d) => warm(D.get(d))).map((d) => D.get(d).sec); if (win.length >= 3 && med(win) >= 10 * base) { tenx = dl[i - 4]; break; } }
  let doneFlag = false; try { doneFlag = JSON.parse(fs.readFileSync(path.join(dir, 'progress.json'), 'utf8')).done; } catch (e) {}
  sum[id] = { last, done: !!doneFlag, baseSec: base, tenxDay: tenx, longestEng: S.best, longestEngAt: S.bestAt, longestStuck: S.bestS, longestStuckAt: S.bestSAt };
  md += `\n### ${id} — 마지막 날 ${last}${doneFlag ? ' (끝)' : ''} · 기준 하루 초(100~300날 중앙) ${f1(base)} · 열 배 되는 날 ${tenx ?? '—'} · 가장 오래 선 교전 ${S.best}날(${S.bestAt}날에 끝) · 전투 · 사상 안 늘고 선 ${S.bestS}날(${S.bestSAt}날)\n\n`;
  md += '| 날 | 인구 | 힙 산 MB(온 GC) | 힙 쓴 MB | RSS MB | 하루 초(그 앞 100날 중앙) | 하루 초 최대 | 전쟁 활성 | 교전 | 교전 며칠째(전투 무변) |\n|---|---|---|---|---|---|---|---|---|---|\n';
  for (let d = 100; d <= last + 99; d += 100) {
    const dd = d > last ? last : d; const r = D.get(dd); if (!r) continue;
    const win = dl.filter((x) => x > dd - 100 && x <= dd && warm(D.get(x))).map((x) => D.get(x).sec);
    const lv = dl.filter((x) => x <= dd && x > dd - 10 && D.get(x).liveMB != null).map((x) => D.get(x).liveMB); const w = wm.get(dd) || {};
    md += `| ${dd} | ${r.pop ?? '—'} | ${lv.length ? lv[lv.length - 1] : '—'} | ${r.heapMB} | ${r.rssMB} | ${f1(med(win))} | ${f1(Math.max(...win))} | ${w.act ?? '—'} | ${w.eng ?? '—'} | ${S.cs.get(dd) ?? '—'} |\n`;
    if (d > last) break;
  }
}
// 안 끊은 판 ↔ 마디 판 — 날마다 지문(마을별 인구 해시) · 인구
md += '\n## 이어 돈 판(마디 100날) = 안 끊은 판?\n\n| 짝 | 견준 날 수 | 같은 날 | 첫 갈림 날 | 첫 갈리는 마디(100날 구간) | 그날 인구 안 끊은 ↔ 마디 |\n|---|---|---|---|---|---|\n';
for (const arm of ['off', 'on']) for (const seed of ['1020', '42']) {
  const a = `one-${arm}-${seed}`, b = `seg-${arm}-${seed}`; if (!ids.includes(a) || !ids.includes(b)) continue;
  const A = days(path.join(RUNS, a), seed), B = days(path.join(RUNS, b), seed); let both = 0, same = 0, first = null;
  for (const d of [...A.keys()].sort((x, y) => x - y)) { const q = B.get(d); if (!q) continue; both++; if (A.get(d).fp === q.fp && A.get(d).pop === q.pop) same++; else if (first == null) first = d; }
  md += `| ${a} : ${b} | ${both} | ${same} | ${first ?? '—'} | ${first == null ? '—' : `${Math.floor((first - 1) / 100) * 100} ~ ${Math.floor((first - 1) / 100) * 100 + 100}`} | ${first == null ? '—' : `${A.get(first).pop} ↔ ${B.get(first).pop}`} |\n`;
  sum[`cmp-${arm}-${seed}`] = { both, same, first };
}
fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(sum, null, 1));
process.stdout.write(md);
