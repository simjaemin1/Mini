#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · 표 도구 · T1543 · 제품 코드 · 있던 스크립트 손 0)
// =============================================================================
// scripts/t1543-table.js — T1543 원자료를 묶고(`--pack`) 묶음에서 표를 낸다(`--md` · `--json`) [계측 카드]
//   묶기:  node scripts/t1543-table.js --pack <RAW 폴더 = /var/tmp/t1543w> <내보낼 폴더>      → <내보낼 폴더>/packed.jsonl.gz (판마다 한 줄 + 세계 만들기 한 줄 + 머리)
//   표:    node scripts/t1543-table.js --md <table.md> --json <table.json> [--in <packed.jsonl.gz 가 든 폴더 · 기본 이 파일 곁 계측/T1543_*]  — 묶음만 읽는다(같은 묶음 → 같은 바이트)
//   읽는 것(판마다): done(종료 코드 · 초) · meta.json · ear.bandit.jsonl(도적 하루 안 길 찾기 — `t1543-ear.js`) · ear.banditslow.jsonl · p-hanbando.{close,long,day,inv}.jsonl(`t1526-probe.js`) · zlog.
//   세계 만들기: mk/chain-ear.bandit.jsonl · mk/gen-*/ear.bandit.jsonl — 날마다 [날, 벽시계 ms, 길 찾기 건, 걸린 ms, 단 수] 만 남긴다(안 끊은 판 = 날마다 도적 하루가 몇 ms 였나).
// =============================================================================
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const A = process.argv.slice(2);
const opt = (k) => { const i = A.indexOf('--' + k); return i >= 0 ? A[i + 1] : null; };
const r1 = (x) => Math.round(x * 10) / 10;
const rd = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } };
const jl = (f) => rd(f).split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
const jr = (f) => { try { return JSON.parse(rd(f)); } catch (e) { return null; } };

// ── 묶기 ────────────────────────────────────────────────────────────────────────
function pack(RAW, OUT) {
  fs.mkdirSync(OUT, { recursive: true });
  const lines = [];
  lines.push({ k: 'head', card: 'T1543', note: '원자료 정본 묶음 — 표는 이 파일만 읽는다' });
  const tags = fs.existsSync(path.join(RAW, 'done')) ? fs.readdirSync(path.join(RAW, 'done')).filter((n) => /\.done$/.test(n)).map((n) => n.replace(/\.done$/, '')).sort() : [];
  for (const tag of tags) {
    const D = path.join(RAW, 'raw', tag);
    const done = rd(path.join(RAW, 'done', tag + '.done')).trim();
    const meta = jr(path.join(D, 'meta.json')) || {};
    const bd = jl(path.join(D, 'ear.bandit.jsonl')).map((r) => ({ day: r.day, wallMs: r.wallMs, err: r.err, nCalls: r.nCalls, searchMs: r.searchMs, uniqPairs: r.uniqPairs, repeats: r.repeats, failPairs: r.failPairs, failPairMs: r.failPairMs, gangs: r.gangs, gangsAfter: r.gangsAfter || null, by: (r.by || []).slice(0, 8), topPairs: (r.topPairs || []).slice(0, 6) }));
    const slow = jl(path.join(D, 'ear.banditslow.jsonl')).map((r) => ({ day: r.day, slow: (r.slow || []).slice(0, 8) }));
    const close = jl(path.join(D, 'p-hanbando.close.jsonl')).slice(0, 60).map((r) => ({ w: r.w, wall: r.wall, kind: r.kind, d: r.d, n: r.n, jms: r.jms, ticks: r.ticks }));
    const long = jl(path.join(D, 'p-hanbando.long.jsonl')).filter((r) => r.k === 'L').sort((a, b) => b.ms - a.ms || a.w - b.w).slice(0, 25).map((r) => ({ w: r.w, ms: r.ms, o: r.o, d: r.d, jobs: r.jobs, sec: r.sec }));
    const day = jl(path.join(D, 'p-hanbando.day.jsonl')).slice(0, 80);
    const inv = jl(path.join(D, 'p-hanbando.inv.jsonl')).slice(0, 60);
    let zl = [];
    try { zl = zlib.gunzipSync(fs.readFileSync(path.join(D, 'zlog-zone.txt.gz'))).toString('utf8').split('\n').filter(Boolean).map((l) => l.slice(l.indexOf('\t') + 1).slice(0, 320)).filter((l) => /T728\]|도적 day|econ day|T731\] 창/.test(l)).slice(0, 40); } catch (e) { /* */ }
    lines.push({ k: 'run', tag, done, meta, bd, slow, close, long, day, inv, zl });
  }
  // 켬 ↔ 끔 덧판(t1526 rig · 하루 24분 · 새 세계) — 판마다 큰 틱 몇 개
  const XR = path.join(RAW, 'x');
  if (fs.existsSync(path.join(XR, 'done'))) {
    for (const n of fs.readdirSync(path.join(XR, 'done')).filter((f) => /\.done$/.test(f)).sort()) {
      const tag = n.replace(/\.done$/, ''), D = path.join(XR, 'raw', tag);
      const meta = jr(path.join(D, 'meta.json')) || {};
      const lp = jl(path.join(D, 'longp.jsonl')).filter((r) => r.k === 'L').sort((a, b) => b.ms - a.ms || a.w - b.w).slice(0, 6).map((r) => ({ ms: r.ms, o: r.o, d: r.d, go: r.go, jobs: r.jobs }));
      const ag = jl(path.join(D, 'p-hanbando.agg.jsonl')); let gn = 0, g33 = 0, gsum = 0, gmax = 0; for (const a of ag) { gn += a.gn; g33 += a.g33; gsum += a.gsum; if (a.gmax > gmax) gmax = a.gmax; }
      lines.push({ k: 'xrun', tag, done: rd(path.join(XR, 'done', n)).trim(), arm: meta.arm, spanS: meta.stopAt && meta.botsAt ? r1((meta.stopAt - meta.botsAt) / 1000) : null, top: lp, agg: { gn, g33, gsum: r1(gsum), gmax } });
    }
  }
  // 세계 만들기 — 날마다 한 줄
  const rowsOf = (f) => { const m = new Map(); for (const r of jl(f)) m.set(r.day, [r.day, r.wallMs, r.nCalls, r.searchMs, (r.gangs || []).length]); return [...m.values()].sort((a, b) => a[0] - b[0]); };   // 같은 날이 두 번 나오면(상자가 죽어 마디를 다시 돈 것) 나중 줄
  const mk = path.join(RAW, 'mk');
  if (fs.existsSync(mk)) {
    const parts = [];
    if (fs.existsSync(path.join(mk, 'chain-ear.bandit.jsonl'))) parts.push({ name: 'chain', rows: rowsOf(path.join(mk, 'chain-ear.bandit.jsonl')) });
    for (const n of fs.readdirSync(mk).filter((x) => /^gen-\w+$/.test(x)).sort()) { const f = path.join(mk, n, 'ear.bandit.jsonl'); if (fs.existsSync(f)) parts.push({ name: n, rows: rowsOf(f) }); }
    for (const n of fs.readdirSync(mk).filter((x) => /^evt-\d+$/.test(x)).sort()) {
      const E = path.join(mk, n);
      parts.push({ name: n, rows: rowsOf(path.join(E, 'ear.bandit.jsonl')),
        day: jl(path.join(E, 'p-hanbando.day.jsonl')).map((r) => ({ d: r.d, vil: r.vil, empty: r.empty, pop: r.pop, war: r.war })), inv: jl(path.join(E, 'p-hanbando.inv.jsonl')).slice(0, 200),
        long: jl(path.join(E, 'p-hanbando.long.jsonl')).filter((r) => r.k === 'L').sort((a, b) => b.ms - a.ms || a.w - b.w).slice(0, 60).map((r) => ({ ms: r.ms, o: r.o, d: r.d, jobs: r.jobs, sec: r.sec })),
        agg: jl(path.join(E, 'p-hanbando.agg.jsonl')).map((r) => ({ gn: r.gn, gsum: r.gsum, gmax: r.gmax, g33: r.g33 })),
        zl: (() => { try { return rd(path.join(E, 'zlog.txt')).split('\n').filter((l) => /다리 완공|소멸|폐촌|econ day/.test(l)).slice(0, 400).map((l) => l.slice(0, 260)); } catch (e) { return []; } })() });
    }
    const cnt = (dir, re) => { let n = 0; try { for (const f of fs.readdirSync(dir).filter((x) => /^seg-.*\.log$/.test(x))) n += (rd(path.join(dir, f)).match(re) || []).length; } catch (e) { /* */ } return n; };
    const logs = { chain: { dir: 'chain' } };
    for (const n of fs.readdirSync(mk).filter((x) => /^(gen|evt)-\w+$/.test(x))) logs[n] = { dir: n };
    const evCount = {};
    for (const [n, o] of Object.entries(logs)) evCount[n] = { bridge: cnt(path.join(mk, o.dir), /다리 완공/g), econDays: cnt(path.join(mk, o.dir), /마을 econ day \d+:/g) };
    lines.push({ k: 'mk', parts, evCount });
  }
  const txt = lines.map((o) => JSON.stringify(o)).join('\n') + '\n';
  fs.writeFileSync(path.join(OUT, 'packed.jsonl.gz'), zlib.gzipSync(Buffer.from(txt), { level: 9, mtime: 0 }));
  console.log(`묶음 ${tags.length}판 → ${path.join(OUT, 'packed.jsonl.gz')}`);
}

// ── 표 ──────────────────────────────────────────────────────────────────────────
function load(inDir) {
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(inDir, 'packed.jsonl.gz'))).toString('utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const runs = new Map(); let mk = null; const xr = [];
  for (const o of raw) { if (o.k === 'run') runs.set(o.tag, o); else if (o.k === 'mk') mk = o; else if (o.k === 'xrun') xr.push(o); }
  return { runs, mk, evCount: mk && mk.evCount, xr };
}
const f1 = (x) => (x == null || !isFinite(x) ? '—' : String(r1(x)));
const pct = (a, b) => (b > 0 ? r1((100 * a) / b) : 0);
// 판의 첫 도적 하루 한 줄(귀 있으면 귀 · 없으면 존 로그 `도적 day N: … · N ms`)
function firstBandit(r) {
  const b = r.bd && r.bd[0];
  let after = null; for (const l of r.zl || []) { const m = /도적 day (\d+): 단 (\d+)/.exec(l); if (m && (!b || +m[1] === b.day)) { after = +m[2]; break; } }
  if (b) return { day: b.day, wall: b.wallMs, calls: b.nCalls, search: b.searchMs, uniq: b.uniqPairs, rep: b.repeats, fail: b.failPairs, failMs: b.failPairMs, gangs: after, before: (b.gangs || []).length, by: b.by || [], src: 'ear' };
  for (const l of r.zl || []) { const m = /도적 day (\d+): 단 (\d+).*? · (\d+)ms$/.exec(l); if (m) return { day: +m[1], wall: +m[3], calls: null, search: null, uniq: null, rep: null, fail: null, failMs: null, gangs: +m[2], before: null, by: [], src: 'zlog' }; }
  return null;
}
const siteShort = (s) => String(s || '').replace(/_computeRoutePts1 villages\.js:\d+ < computeRoutePts villages\.js:\d+ /, 'computeRoutePts ').replace(/ villages\.js:/g, ' v:').replace(/ bandits\.js:/g, ' b:');
function mdTable(head, rows) { return ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|'].concat(rows.map((r) => '| ' + r.join(' | ') + ' |')).join('\n'); }

function build(D) {
  const J = { runs: [], owner: [], dose: [], cont: null, onoff: [], events: null };
  const L = [];
  L.push('# T1543 표 — 되살린 첫 마감 `close:bandit` (스크립트가 묶음에서 낸다)');
  L.push('');
  L.push('판 이름 읽는 법: `r<저장날>[f]-<변형>-<팔>` — `f` = T1526 둘째 마디 저장처럼 울타리가 선 세계 · `j<N>` = 서버를 N 날 내려 두었다 켠 듯(벽시계 N 날 앞으로) · `24m` = 하루 24분으로 되살림(저장은 하루 60초 가상 시계로 만든 것이라 앵커 시계가 달라 econ 날은 안 뛴다) · `noear` = 길 찾기 귀 없이 · `cont` = 안 끊고 이어 돎.');
  L.push('');
  // §1 판 한눈에
  const rows = [];
  for (const [tag, r] of [...D.runs.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const m = r.meta || {}; const fb = firstBandit(r);
    const an = m.anchor || {};
    const rec = {
      tag, arm: m.arm, src: path.basename(String(m.src || '')) === 'ck' ? path.basename(path.dirname(String(m.src))) : '', dayMs: m.dayMs, jump: m.jump, ear: !m.earOff, bootMs: m.bootMs, rc: (r.done || '').split(' ')[0], sec: (r.done || '').split(' ')[1],
      saveDay: an.day, first: fb,
    };
    J.runs.push(rec);
    rows.push([`\`${tag}\``, m.arm || '—', rec.src || '—', m.dayMs === 60000 ? '60초' : m.dayMs === 1440000 ? '24분' : String(m.dayMs), String(m.jump == null ? '—' : m.jump), rec.ear ? '귀' : '귀 없음', f1(m.bootMs),
      fb ? String(fb.day) : '—', fb ? f1(fb.wall) : '—', fb ? `${fb.before == null ? '?' : fb.before} → ${fb.gangs == null ? '(로그 없음)' : fb.gangs}` : '—', fb && fb.calls != null ? String(fb.calls) : '—', fb && fb.search != null ? f1(fb.search) : '—', fb && fb.uniq != null ? `${fb.uniq} · ${fb.rep}` : '—',
      fb && fb.calls ? `${fb.fail}(${pct(fb.fail, fb.uniq)}%) · ${f1(fb.failMs)}ms(${pct(fb.failMs, fb.search)}%)` : '—', rec.rc === '0' ? rec.sec : `종료 ${rec.rc} · ${rec.sec}`]);
  }
  L.push('## §1 되살린 첫 마감 — 판마다 (도적 하루 = `close:bandit` 조각 한 번의 벽시계)');
  L.push('');
  L.push(mdTable(['판', '팔', '저장', '하루', '점프(날)', '귀', '부팅 ms', '첫 도적 날', '도적 하루 ms', '단(앞 → 뒤)', '길 찾기 건', '걸린 합 ms', '고유 쌍 · 되풀이', '못 찾은 쌍(고유의 %) · ms(합의 %)', '끝(초)'], rows));
  L.push('');
  L.push('도적 하루 ms = 귀 있는 판은 귀가 `bandits.dayTick` 을 감싸 잰 값 · 귀 없는 판은 존 로그 `🏴 도적 day N … ms`. 단 = 도적 하루 앞(귀의 단 목록) → 뒤(존 로그 `도적 day N: 단 K` — 단이 하나도 없으면 이 줄을 안 찍는다).');
  L.push('');
  // §2 주인
  L.push('## §2 주인 — 오래 걸린 하루에서 길 찾기를 부른 자리');
  L.push('');
  for (const [tag, r] of [...D.runs.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const b = r.bd && r.bd[0]; if (!b || !(b.searchMs > 1000)) continue;
    L.push(`### \`${tag}\` — 도적 하루 ${f1(b.wallMs)} ms · 길 찾기 ${b.nCalls}건 ${f1(b.searchMs)} ms · 고유 쌍 ${b.uniqPairs} · 되풀이 ${b.repeats} · 못 찾은 쌍 ${b.failPairs}(${pct(b.failPairs, b.uniqPairs)}%) ${f1(b.failPairMs)} ms(${pct(b.failPairMs, b.searchMs)}%) · 꺼낸 노드 합 ${(b.by || []).reduce((a, x) => a + (x.pops || 0), 0)} · 하루 앞 단 ${(b.gangs || []).length}`);
    L.push('');
    if (b.gangsAfter && b.gangsAfter.length) { L.push('그날 서거나 있던 단(은거지 칸 · 인원 · 소굴 · 난 날): ' + b.gangsAfter.map((g) => `#${g.id} (${g.cx},${g.cy}) ${g.n}명 소굴${g.den} ${g.born}일`).join(' · ')); L.push(''); }
    L.push(mdTable(['문', '부른 자리 (가까운 셋 ^ 도적 쪽)', '건', 'ms', '꺼낸 노드 합', '못 찾음 건 · ms', '가장 긴 한 건 ms'], (b.by || []).map((x) => [x.fn, '`' + siteShort(x.site) + '`', String(x.n), f1(x.ms), String(x.pops), `${x.fail} · ${f1(x.failMs)}`, f1(x.maxMs)])));
    L.push('');
    const sl = (r.slow || []).find((s) => s.day === b.day);
    if (sl) { L.push('가장 긴 다섯 건(시작 칸 → 끝 칸 · 꺼낸 노드 · 찾았나):'); L.push(''); L.push(mdTable(['시작(칸)', '끝(칸)', '꺼낸 노드', '찾음', 'ms'], sl.slow.slice(0, 5).map((x) => [`${x.s[0]},${x.s[1]}`, `${x.g[0]},${x.g[1]}`, String(x.pops), x.ok ? '예' : '아니오(상한)', f1(x.ms)]))); L.push(''); }
    J.owner.push({ tag, wallMs: b.wallMs, calls: b.nCalls, searchMs: b.searchMs, uniq: b.uniqPairs, repeats: b.repeats, failPairs: b.failPairs, failPairMs: b.failPairMs, gangsBefore: (b.gangs || []).length, by: b.by });
  }
  // §3 안 끊은 판
  if (D.mk) {
    L.push('## §3 안 끊은 판 — 같은 세계가 서버를 안 내리고 도적 하루를 넘긴 날마다의 벽시계 (가상 시계 · 하루 60초 틀 · `t1308-long-run` 마디 · 귀 `t1543-ear.js`)');
    L.push('');
    const rowsC = [];
    for (const p of D.mk.parts.filter((x) => !/^evt-/.test(x.name))) {
      const R = p.rows; if (!R.length) continue;
      const days = R.length, mx = R.reduce((a, b) => (b[1] > a[1] ? b : a), R[0]);
      const ws = R.map((x) => x[1]).sort((a, b) => a - b), p99 = ws[Math.min(ws.length - 1, Math.floor(ws.length * 0.99))];
      const calls = R.filter((x) => x[2] > 0).length, g = R.filter((x) => x[4] > 0).length, over = R.filter((x) => x[1] > 100).length;
      rowsC.push([p.name, `${R[0][0]}~${R[R.length - 1][0]}`, String(days), String(g), f1(p99), `${f1(mx[1])}(날 ${mx[0]})`, String(over), String(calls)]);
    }
    L.push(mdTable(['세계 만들기', '날 범위', '도적 하루 수', '단이 있던 날', 'p99 ms', '가장 긴 ms (날)', '100 ms 넘은 날', '길 찾기가 불린 날'], rowsC));
    L.push('');
    L.push('ms 0 = 0.05 ms 미만(귀가 소수 첫째 자리로 적는다). `chain` 은 날 31 · 400 · 800 에서 껐다 켠 마디 경계(가상 시계 · 날 뜀 0 · 울타리 없음)를 지나므로 그 날들의 첫 도적 하루도 이 표에 든다.');
    L.push('');
    J.cont = rowsC;
  }
  // 안 끊은 판 이어 돌기(r*-cont-*)
  const conts = [...D.runs.entries()].filter(([t]) => /-cont-/.test(t));
  if (conts.length) {
    L.push('### 되살린 뒤 안 끊고 이어 돈 판 (`cont`) — 도적 하루마다');
    L.push('');
    for (const [tag, r] of conts) {
      L.push(`\`${tag}\`:`); L.push('');
      L.push(mdTable(['날', '도적 하루 ms', '단(앞)', '길 찾기 건', '걸린 ms'], (r.bd || []).map((b) => [String(b.day), f1(b.wallMs), String((b.gangs || []).length), String(b.nCalls), f1(b.searchMs)])));
      L.push('');
    }
  }
  if (D.mk) {
    L.push('## §3b 다리 · 마을 사라진 날 (회부 2) — 만든 세계에서 그런 날이 들었나');
    L.push('');
    const ev = D.evCount || {};
    L.push(mdTable(['세계 만들기 로그', '`다리 완공` 줄 수', 'econ 날 줄 수'], Object.keys(ev).sort().map((k) => [k, String(ev[k].bridge), String(ev[k].econDays)])));
    L.push('');
    for (const p of D.mk.parts.filter((x) => /^evt-/.test(x.name))) {
      const em = (p.day || []).reduce((a, x) => Math.max(a, x.empty || 0), 0);
      L.push(`\`${p.name}\`(틱 귀 달고 가상 시계로 더 돈 판): 날 ${p.day && p.day.length ? p.day[0].d + '~' + p.day[p.day.length - 1].d : '—'} · 사람 0 마을 최대 ${em} · 무효화(울타리 · 벽 · 다리) 부름 ${(p.inv || []).length}번 · 다리 완공 ${(p.zl || []).filter((l) => /다리 완공/.test(l)).length}번 · 33 ms 넘은 틱 ${(p.long || []).length}개(가상 시계 판은 틱이 벽시계에 안 묶여 틱 시간 판독 불가 — 표시만).`);
      L.push('');
    }
    J.events = { evCount: ev };
  }
  // §4 켬 ↔ 끔
  const pairs = [];
  for (const [tag, r] of D.runs) { const m = /^(.*)-on$/.exec(tag); if (m && D.runs.has(m[1] + '-off')) pairs.push([m[1], D.runs.get(m[1] + '-off'), r]); }
  if (pairs.length) {
    L.push('## §4 켬 ↔ 끔 (`T1503_DIST_KEEP` · `T1503_CLOSE_SLICE`) — 같은 저장 · 같은 점프');
    L.push('');
    L.push(mdTable(['짝', '끔 도적 하루 ms', '켬 도적 하루 ms', '끔 건 · 켬 건'], pairs.map(([k, a, b]) => { const x = firstBandit(a), y = firstBandit(b); J.onoff.push({ k, off: x && x.wall, on: y && y.wall }); return [`\`${k}\``, x ? f1(x.wall) : '—', y ? f1(y.wall) : '—', `${x && x.calls != null ? x.calls : '—'} · ${y && y.calls != null ? y.calls : '—'}`]; })));
    L.push('');
  }
  if (D.xr && D.xr.length) {
    L.push('## §6 켬 ↔ 끔 덧판 (회부 3) — 하루 24분 · 새 세계 · 한반도 · 봇 여덟 · 15분(`t1526-rig` 그대로 · 귀 + 샘플러)');
    L.push('');
    L.push(mdTable(['판', '팔', '봇 시간 s', '게임 틱 수', '33 ms 넘은 틱', '가장 긴 틱 ms(귀 분 집계)', '큰 틱 위 셋 (ms · 주인 · 불린 것)'], D.xr.map((x) => [`\`${x.tag}\``, x.arm || '—', f1(x.spanS), String(x.agg.gn), String(x.agg.g33), f1(x.agg.gmax),
      x.top.slice(0, 3).map((t) => `${f1(t.ms)} · ${t.o} · ${t.go || '—'}`).join(' ; ')])));
    L.push('');
    const g = (arm) => D.xr.filter((x) => x.arm === arm).map((x) => x.agg.gmax);
    L.push(`가장 긴 틱 — 끔 ${g('off').map(f1).join(' · ') || '—'} ms ↔ 켬 ${g('on').map(f1).join(' · ') || '—'} ms.`);
    L.push('');
    J.xr = D.xr.map((x) => ({ tag: x.tag, arm: x.arm, gmax: x.agg.gmax, g33: x.agg.g33, gn: x.agg.gn, top: x.top.slice(0, 3) }));
  }
  return { md: L.join('\n'), json: J };
}

function main() {
  if (A.includes('--pack')) { const i = A.indexOf('--pack'); pack(A[i + 1], A[i + 2]); return; }
  const inDir = opt('in') || path.join(__dirname, '..', '계측', fs.readdirSync(path.join(__dirname, '..', '계측')).filter((n) => /^T1543_/.test(n)).sort().pop());
  const D = load(inDir);
  const { md, json } = build(D);
  const mdf = opt('md'), jf = opt('json');
  if (mdf) fs.writeFileSync(mdf, md + '\n');
  if (jf) fs.writeFileSync(jf, JSON.stringify(json, null, 1) + '\n');
  if (!mdf && !jf) console.log(md);
}
main();
