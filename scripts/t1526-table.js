#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · 표 입 · T1526 · 제품 코드 무접촉)
// =============================================================================
// scripts/t1526-table.js — T1526 표(33 ms 넘게 막은 일 전수 순위)를 파일로(손 셈 0)
//   묶기:  node scripts/t1526-table.js --pack /var/tmp/t1526w 계측/T1526_<날짜>
//          = RAW/raw/<판>/ 의 판 자료(meta.json · 귀 p-<존>.{long|close|day|inv|agg|queue|meta}.jsonl · longp.jsonl(샘플러 붙인 긴 일) ·
//            bots.jsonl · perf.jsonl · zlog-<존>.txt.gz · prof.json)를 판마다 한 줄로 줄여 DIR/packed.jsonl.gz 에(원자료는 레포 밖 — 이 묶음이 증거 정본).
//            주인 · 함수 자리(`파일:줄`)의 제품 글자 한 줄도 같이 묶는다(표가 레포를 다시 안 읽게).
//   표:    node scripts/t1526-table.js --md 계측/T1526_<날짜>/table.md --json 계측/T1526_<날짜>/table.json
//          = 같은 폴더의 packed.jsonl.gz 만 읽는다(다시 내면 바이트 같음).
//   판 이름: ctl-np · ctl-p(관찰기 무변 대조 · 하루 60초) · d60-<han|nip>-<off|on>-<마디> · d24-<han|nip>-<off|on>-<마디>(하루 24분 = 제품 기본) ·
//            war-han-<off|on>(전쟁 시작 날 — 시험 훅 WAR_FIXTURE=auto). 모든 수는 실시계(가상 시계 판 0 — T1503 회부 11).
//   "조각" = 긴 일 하나의 주인: 게임 틱이면 그 틱에서 가장 큰 몫(마감 조각 `close:<이름>` · 틱 문 `villages.onGameTick` 등의 조각 밖 몫 · 틱 몸 `tick:body`) ·
//            그 밖은 타이머를 건 자리(`zone.js:1948` 꼴) · `ws:<종류>` · `http:<경로>` · 귀가 못 본 막힘 `untracked:<맨 바깥 함수>`.
// =============================================================================
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const A = process.argv.slice(2);
const opt = (k) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : null; };
const ROOT = path.join(__dirname, '..');
const readJsonl = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } };
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const R = (x) => (x == null || !Number.isFinite(x) ? null : Math.round(x));
const R1 = (x) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 10) / 10);
const R2 = (x) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 100) / 100);
const q = (arr, p) => { const s = arr.filter((x) => x != null && Number.isFinite(x)).slice().sort((a, b) => a - b); if (!s.length) return null; return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const med = (a) => q(a, 0.5);
const mx = (a) => { let m = null; for (const x of a) if (x != null && Number.isFinite(x) && (m == null || x > m)) m = x; return m; };
const cmpS = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// ── 묶기 ─────────────────────────────────────────────────────────────────────────
const srcCache = new Map();
function lineText(rel, ln) {
  try {
    if (!srcCache.has(rel)) srcCache.set(rel, fs.readFileSync(path.join(ROOT, rel), 'utf8').split('\n'));
    const t = (srcCache.get(rel)[ln - 1] || '').trim();
    return t.slice(0, 110);
  } catch (e) { return null; }
}
function siteKeys(o) {   // 'zone.js:20112' · 'fn server/villages.js:4432' → [rel, line]
  let m = /^([a-zA-Z0-9_.-]+\.js):(\d+)$/.exec(o || '');
  if (m) return ['server/' + m[1], +m[2]];
  m = /\s((server|sim)\/[^\s:]+\.js):(\d+)$/.exec(o || '');
  if (m) return [m[1], +m[3]];
  return null;
}
function pack(RAW, DIR) {
  fs.mkdirSync(DIR, { recursive: true });
  const tags = fs.readdirSync(path.join(RAW, 'raw')).filter((t) => !/^smoke/.test(t)).sort();
  const runs = [], sites = {};
  const note = (k) => { const s = siteKeys(k); if (s && !(k in sites)) sites[k] = lineText(s[0], s[1]); };
  for (const tag of tags) {
    const D = path.join(RAW, 'raw', tag);
    const meta = readJson(path.join(D, 'meta.json')); if (!meta) continue;
    const done = (() => { try { return fs.readFileSync(path.join(RAW, 'done', tag + '.done'), 'utf8').trim(); } catch (e) { return null; } })();
    const z = meta.zone || 'hanbando', pre = path.join(D, `p-${z}`);
    const pm = readJsonl(pre + '.meta.jsonl');
    const st = pm.find((m) => m.k === 'start') || null, ex = pm.find((m) => m.k === 'exit') || null;
    const toW = (s) => (st ? Math.round(st.w + (s - st.s) / 1000) : null);
    const lp = fs.existsSync(path.join(D, 'longp.jsonl')) ? readJsonl(path.join(D, 'longp.jsonl')) : readJsonl(pre + '.long.jsonl').filter((r) => r.k === 'L');
    const long = lp.filter((r) => r.k === 'L' || r.k === 'U').map((r) => {
      const o = { k: r.k, w: r.k === 'L' ? r.w : toW(r.s), ms: R1(r.ms), o: r.o, d: r.d == null ? null : r.d };
      if (r.sec) { const e = Object.entries(r.sec).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1] || cmpS(a[0], b[0])).slice(0, 4).map(([k, v]) => [k, R1(v)]); if (e.length) o.sec = e; }
      if (r.jobs) { o.jobs = r.jobs.slice(0, 3).map(([k, v]) => [k, R1(v)]); o.jn = r.jn; o.jms = R1(r.jms); }
      if (r.go) o.go = r.go;
      if (r.self) o.self = r.self.slice(0, 3);
      if (r.incl) o.incl = r.incl.slice(0, 4);
      note(o.o); if (o.go) note(o.go); for (const [k] of o.self || []) note(k); for (const [k] of o.incl || []) note(k);
      return o;
    }).sort((a, b) => a.w - b.w || b.ms - a.ms);
    const bots = readJsonl(path.join(D, 'bots.jsonl'));
    const req = bots.filter((b) => b.k === 'req').map((b) => [b.at, b.ms, b.type, b.bot, b.refused ? 1 : 0]).sort((a, b) => a[0] - b[0]);
    const gap = bots.filter((b) => b.k === 'gap').map((b) => [b.at, b.ms, b.bot]).sort((a, b) => a[0] - b[0]);
    const ping = bots.filter((b) => b.k === 'ping').map((b) => [b.at, b.ms]).sort((a, b) => a[0] - b[0]);
    const pings = bots.filter((b) => b.k === 'pings').map((b) => [b.bot, b.n, b.sum, b.max, b.lost]);
    const fence = bots.filter((b) => b.k === 'fence').map((b) => ({ act: b.act, at: b.at, ok: b.ok, id: b.id || null, err: b.err || null }));
    const perf = readJsonl(path.join(D, 'perf.jsonl'));
    const ptick = []; const ploop = [];
    for (const p of perf) { for (const t of p.ticks || []) ptick.push(t); if (p.loop) ploop.push([p.at, R1(p.loop.max), R1(p.loop.p99)]); }
    ptick.sort((a, b) => a[0] - b[0]);
    let zl = [];
    try { zl = zlib.gunzipSync(fs.readFileSync(path.join(D, `zlog-${z}.txt.gz`))).toString('utf8').split('\n').filter(Boolean); } catch (e) { zl = []; }
    const zlog = zl.map((l) => { const i = l.indexOf('\t'); return [+l.slice(0, i), l.slice(i + 1)]; })
      .filter(([, t]) => /econ day \d+:|전쟁 day|다리 완공|T728\]|T1503\]|T731\] 현지 자정 정산 — 부팅|flush 완료/.test(t))
      .map(([t, s]) => [t, s.replace(/^\[[a-z]+\]\s*/, '').slice(0, 220)]);
    runs.push({
      tag, done, meta: { arm: meta.arm, zone: z, seg: meta.seg, resumed: meta.resumed, probe: meta.probe, prof: meta.prof, dayMs: meta.dayMs, knobs: meta.knobs, spawn: meta.spawn, up: meta.up, simReady: meta.simReady, bootMs: meta.bootMs,
        botsIn: meta.botsIn, botsAt: meta.botsAt, stopAt: meta.stopAt, zoneExit: meta.zoneExit, zoneStopMs: meta.zoneStopMs, villages: meta.villages, err: meta.err || null },
      tickOwner: ex ? ex.tickOwner : null, prof: readJson(path.join(D, 'prof.json')),
      long, close: readJsonl(pre + '.close.jsonl').map((c) => ({ w: c.w, wall: R1(c.wall), kind: c.kind, d: c.d, n: c.n, jms: R1(c.jms), ticks: c.ticks, open: c.open || 0 })),
      day: readJsonl(pre + '.day.jsonl').map((d) => ({ d: d.d, w: d.w, vil: d.vil, empty: d.empty, pop: d.pop, war: d.war })),
      inv: readJsonl(pre + '.inv.jsonl').map((v) => ({ w: v.w, d: v.d, cx: v.cx, cy: v.cy, ms: R1(v.ms), o: v.o })),
      agg: readJsonl(pre + '.agg.jsonl').map((a) => [a.w, a.w1, a.gn, R1(a.gsum), R1(a.gmax), a.g33, a.an, a.a33]),
      queue: readJsonl(pre + '.queue.jsonl').map((x) => [x.w, R1(x.waitMs), x.type]),
      req, gap, ping, pings, fence, ptick, ploop, zlog,
    });
  }
  const out = [{ k: 'head', sites: Object.fromEntries(Object.entries(sites).sort((a, b) => cmpS(a[0], b[0]))) }].concat(runs);
  fs.writeFileSync(path.join(DIR, 'packed.jsonl.gz'), zlib.gzipSync(out.map((o) => JSON.stringify(o)).join('\n') + '\n', { level: 9 }));
  console.log(`묶음 ${runs.length}판 → ${path.join(DIR, 'packed.jsonl.gz')}`);
}

// ── 표 ──────────────────────────────────────────────────────────────────────────
const EXCL = new Set(['http:/perf', 'http:/startinfo']);   // 판 쪽 관측 문(제품 /perf 를 5초마다 · 봇 시작 정보) — 순위 밖 · 따로 적는다
function sliceOf(r, tickOwner) {
  if (r.k === 'U') return r.o;
  if (r.o !== tickOwner) return r.o;
  const parts = [];
  for (const [n, v] of r.jobs || []) parts.push(['close:' + n, v]);
  let vs = 0, others = 0;
  for (const [k, v] of r.sec || []) { if (/^villages\./.test(k)) vs += v; else { parts.push([k, v]); } others += v; }
  parts.push(['villages:조각 밖', Math.max(0, vs - (r.jms || 0))]);
  parts.push(['tick:body', Math.max(0, r.ms - others)]);
  parts.sort((a, b) => b[1] - a[1] || cmpS(a[0], b[0]));
  return parts[0][0];
}
function load(DIR) {
  const rows = zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'packed.jsonl.gz'))).toString('utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  return { head: rows[0], runs: rows.slice(1) };
}
function groupOf(tag) { const m = /^(d60|d24)-(han|nip)-(off|on)-(\d+)$/.exec(tag); return m ? { day: m[1], zone: m[2], arm: m[3], seg: +m[4] } : null; }
// 긴 일마다 "그때 늦은 요청 · 멎은 화면" 붙이기
function feel(run) {
  const req = run.req, gap = run.gap;
  const maxR = mx(req.map((x) => (x[1] == null ? 90000 : x[1]))) || 0;
  const starts = req.map((x) => x[0]);
  const lb = (arr, v) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < v) lo = m + 1; else hi = m; } return lo; };
  const gEnds = gap.map((x) => x[0]);
  for (const r of run.long) {
    const a = r.w, b = r.w + r.ms;
    const rd = [];
    for (let i = lb(starts, a - maxR); i < req.length && req[i][0] <= b; i++) { const rm = req[i][1] == null ? 90000 : req[i][1]; if (req[i][0] + rm >= a) rd.push(rm); }
    r._req = rd;
    const gd = [];
    for (let i = lb(gEnds, a); i < gap.length && gap[i][0] - gap[i][1] <= b; i++) gd.push(gap[i][1]);
    r._gap = gd;
  }
}
function windowOf(run) { const M = run.meta; return [M.up || 0, M.stopAt || (M.up || 0)]; }
function inWin(run) { const [a, b] = windowOf(run); return run.long.filter((r) => r.w >= a && r.w <= b && !EXCL.has(r.o)); }
function rank(runList, sites) {
  let hours = 0; const by = new Map();
  let n33 = 0, sum33 = 0, nAll = 0;
  for (const run of runList) {
    const [a, b] = windowOf(run); hours += (b - a) / 3.6e6;
    for (const r of inWin(run)) {
      const s = sliceOf(r, run.tickOwner);
      const B = by.get(s) || { ms: [], req: [], gap: [], go: new Map(), at: null };
      B.ms.push(r.ms); n33++; sum33 += r.ms;
      for (const x of r._req) B.req.push(x); for (const x of r._gap) B.gap.push(x);
      const g = r.go || (r.self && r.self[0] && r.self[0][0]) || null;
      if (g) B.go.set(g, (B.go.get(g) || 0) + r.ms);
      if (!B.at || r.ms > B.at.ms) B.at = { ms: r.ms, run: run.tag, d: r.d, go: g };
      by.set(s, B);
    }
    nAll++;
  }
  const rows = [...by.entries()].map(([s, B]) => {
    const go = [...B.go.entries()].sort((a, b) => b[1] - a[1] || cmpS(a[0], b[0]))[0];
    return { slice: s, site: sites[s] || null, n: B.ms.length, perH: R1(B.ms.length / hours), med: R1(med(B.ms)), p99: R1(q(B.ms, 0.99)), max: R1(mx(B.ms)), sPerH: R2(B.ms.reduce((x, y) => x + y, 0) / 1000 / hours),
      go: go ? go[0] : null, goText: go ? (sites[go[0]] || null) : null, maxAt: B.at, reqMed: R(med(B.req)), reqMax: R(mx(B.req)), nReq: B.req.length, gapMed: R(med(B.gap)), gapMax: R(mx(B.gap)) };
  }).sort((a, b) => b.sPerH - a.sPerH || cmpS(a.slice, b.slice));
  return { hours: R2(hours), runs: runList.map((r) => r.tag), perH: R1(n33 / hours), sPerH: R2(sum33 / 1000 / hours), rows };
}
// 드문 것 — 날마다 가장 긴 틱 · 주인
function longestIn(run, a, b, sites) {
  let best = null;
  for (const r of run.long) { if (r.w < a || r.w > b || EXCL.has(r.o)) continue; if (!best || r.ms > best.ms) best = r; }
  if (!best) return null;
  const s = sliceOf(best, run.tickOwner), g = best.go || (best.self && best.self[0] && best.self[0][0]) || null;
  return { ms: best.ms, slice: s, d: best.d, go: g, goText: g ? sites[g] || null : null, req: R(mx(best._req)), gap: R(mx(best._gap)) };
}
function dayWin(run, d) {   // 귀 날 줄(그 날이 처음 선 게임 틱) → [시작, 다음 날 시작)
  const D = run.day; const i = D.findIndex((x) => x.d === d); if (i < 0) return null;
  return [D[i].w, i + 1 < D.length ? D[i + 1].w : windowOf(run)[1]];
}
function rare(runs, sites) {
  const out = [];
  for (const run of runs) {
    if (!run.meta.probe) continue;
    const [a, b] = windowOf(run);
    // 첫 마감(갓 뜬 · 저장에서 다시 뜬)
    const c0 = run.close.find((c) => c.w >= (run.meta.simReady || run.meta.spawn || 0));
    if (c0) { const L = longestIn(run, c0.w, c0.w + c0.wall, sites); out.push({ run: run.tag, ev: run.meta.resumed ? '저장에서 다시 뜬 첫 마감' : '갓 뜬 서버 첫 마감', d: c0.d, closeWall: c0.wall, kind: c0.kind, at: c0.w, longest: L, dayLongest: (() => { const w = dayWin(run, c0.d); return w ? longestIn(run, w[0], w[1], sites) : null; })() }); }
    const c1 = run.close.find((c) => c.w >= (run.meta.simReady || 0) && c.kind === 'tail');
    if (c1 && c1 !== c0) { const L = longestIn(run, c1.w, c1.w + c1.wall, sites); out.push({ run: run.tag, ev: (run.meta.resumed ? '저장에서 다시 뜬' : '갓 뜬 서버') + ' 첫 꼬리 마감', d: c1.d, closeWall: c1.wall, kind: c1.kind, at: c1.w, longest: L }); }
    // 울타리 · 벽(무효화 부름) — 그날 · 이튿날
    for (const v of run.inv) {
      if (v.w < a || v.w > b) continue;
      const ev = v.cx == null ? '다리 · 칸 없는 무효화' : (/^ws:place/.test(v.o || '') ? '울타리 섬(봇)' : /^ws:dismantle/.test(v.o || '') ? '울타리 헐림(봇)' : '울타리 · 벽 무효화(' + (v.o || '?') + ')');
      const w0 = dayWin(run, v.d), w1 = dayWin(run, v.d + 1);
      out.push({ run: run.tag, ev, d: v.d, at: v.w, invMs: v.ms, dayLongest: w0 ? longestIn(run, v.w, w0[1], sites) : longestIn(run, v.w, b, sites), nextLongest: w1 ? longestIn(run, w1[0], w1[1], sites) : null });
    }
    // 다리 완공(로그)
    for (const [t, s] of run.zlog) if (/다리 완공/.test(s) && t >= a && t <= b) { const d = (run.day.filter((x) => x.w <= t).pop() || {}).d; const w0 = d != null ? dayWin(run, d) : null; out.push({ run: run.tag, ev: '다리 섬(마을 완공)', d, at: t, text: s.slice(0, 80), dayLongest: w0 ? longestIn(run, t, w0[1], sites) : null, nextLongest: d != null && dayWin(run, d + 1) ? longestIn(run, ...dayWin(run, d + 1), sites) : null }); }
    // 전쟁 시작 · 마을 사라짐(날 줄)
    for (let i = 1; i < run.day.length; i++) {
      const p = run.day[i - 1], c = run.day[i];
      if (c.w < a || c.w > b) continue;
      const w = dayWin(run, c.d);
      if (c.war && p.war && c.war.decl > p.war.decl) out.push({ run: run.tag, ev: '전쟁 시작(선포 +' + (c.war.decl - p.war.decl) + ')', d: c.d, at: c.w, dayLongest: w ? longestIn(run, w[0], w[1], sites) : null, prevLongest: (() => { const pw = dayWin(run, p.d); return pw ? longestIn(run, pw[0], pw[1], sites) : null; })() });
      if (c.vil < p.vil || c.empty > p.empty) out.push({ run: run.tag, ev: '마을 사라짐(마을 ' + p.vil + '→' + c.vil + ' · 빈 마을 ' + p.empty + '→' + c.empty + ')', d: c.d, at: c.w, dayLongest: w ? longestIn(run, w[0], w[1], sites) : null });
    }
    // 저장하는 틱(타이머 자리 글자에 save · flush · 저장)
    let sv = null;
    for (const r of inWin(run)) { const t = sites[r.o] || ''; if (r.o !== run.tickOwner && /save|Save|flush|Flush|저장|persist|walTick|checkpoint/.test(t + ' ' + r.o)) { if (!sv || r.ms > sv.ms) sv = r; } }
    out.push({ run: run.tag, ev: '저장하는 틱(주기 저장 타이머 가장 김)', d: sv ? sv.d : null, at: sv ? sv.w : null, longest: sv ? { ms: sv.ms, slice: sv.o, site: sites[sv.o] || null, go: sv.go || null, goText: sv.go ? sites[sv.go] || null : null, req: R(mx(sv._req)), gap: R(mx(sv._gap)) } : null, shutdownSaveMs: run.meta.zoneStopMs });
  }
  return out;
}
function observer(runs) {
  const one = (run) => {
    if (!run) return null;
    const [a, b] = windowOf(run), h = (b - a) / 3.6e6;
    const pt = run.ptick.filter((t) => t[0] >= a && t[0] <= b);
    const gm = run.gap.filter((g) => g[0] >= a && g[0] <= b).map((g) => g[1]);
    const rq = run.req.filter((x) => x[0] >= a && x[0] <= b).map((x) => (x[1] == null ? 90000 : x[1]));
    const pl = run.ploop.filter((x) => x[0] >= a && x[0] <= b).map((x) => x[1]);
    return { run: run.tag, hours: R2(h), perfTickMax: R(mx(pt.map((t) => t[1]))), perfTick33PerH: R1(pt.length / h), perfTickSumSPerH: R2(pt.reduce((s, t) => s + t[1], 0) / 1000 / h), loopMax: R(mx(pl)), gapMax: R(mx(gm)), gap100PerH: R1(gm.filter((x) => x > 100).length / h), reqMed: R(med(rq)), reqP99: R(q(rq, 0.99)), reqMax: R(mx(rq)), probeLongMax: run.meta.probe ? R1(mx(inWin(run).map((r) => r.ms))) : null, probeN33PerH: run.meta.probe ? R1(inWin(run).length / h) : null };
  };
  return { noProbe: one(runs.find((r) => r.tag === 'ctl-np')), probe: one(runs.find((r) => r.tag === 'ctl-p')) };
}
function build(DIR) {
  const { head, runs } = load(DIR);
  const sites = head.sites || {};
  for (const run of runs) feel(run);
  const main = runs.filter((r) => groupOf(r.tag));
  const G = {};
  for (const day of ['d60', 'd24']) for (const zone of ['han', 'nip']) for (const arm of ['off', 'on']) {
    const L = main.filter((r) => { const g = groupOf(r.tag); return g.day === day && g.zone === zone && g.arm === arm; });
    if (L.length) G[`${day}-${zone}-${arm}`] = rank(L, sites);
  }
  for (const day of ['d60', 'd24']) for (const arm of ['off', 'on']) {
    const L = main.filter((r) => { const g = groupOf(r.tag); return g.day === day && g.arm === arm; });
    if (L.length) G[`${day}-all-${arm}`] = rank(L, sites);
  }
  // 켬 ↔ 끔 순위
  const cmp = {};
  for (const k of Object.keys(G)) {
    if (!/-off$/.test(k)) continue;
    const on = G[k.replace(/-off$/, '-on')]; if (!on) continue;
    const off = G[k];
    const names = [...new Set(off.rows.slice(0, 8).map((r) => r.slice).concat(on.rows.slice(0, 8).map((r) => r.slice)))];
    const pos = (g, s) => { const i = g.rows.findIndex((r) => r.slice === s); return i < 0 ? null : i + 1; };
    const val = (g, s) => { const r = g.rows.find((x) => x.slice === s); return r ? { sPerH: r.sPerH, max: r.max, perH: r.perH } : null; };
    cmp[k.replace(/-off$/, '')] = names.map((s) => ({ slice: s, offRank: pos(off, s), onRank: pos(on, s), off: val(off, s), on: val(on, s) })).sort((a, b) => (a.offRank || 99) - (b.offRank || 99) || (a.onRank || 99) - (b.onRank || 99) || cmpS(a.slice, b.slice));
  }
  // 한 번이 가장 긴 것(끔 · 실시계 본판 전체 · 드문 날 포함) — 조각마다 최대
  const longestBy = (arm) => {
    const by = new Map();
    for (const run of main) {
      if (groupOf(run.tag).arm !== arm) continue;
      for (const r of inWin(run)) { const s = sliceOf(r, run.tickOwner); const b = by.get(s); if (!b || r.ms > b.ms) by.set(s, { slice: s, ms: r.ms, run: run.tag, d: r.d, go: r.go || (r.self && r.self[0] && r.self[0][0]) || null, req: R(mx(r._req)), gap: R(mx(r._gap)) }); }
    }
    return [...by.values()].map((x) => Object.assign(x, { goText: x.go ? sites[x.go] || null : null, site: sites[x.slice] || null })).sort((a, b) => b.ms - a.ms || cmpS(a.slice, b.slice)).slice(0, 10);
  };
  // 플레이어가 겪는 것 — 판마다 요청 늦음 · 화면 멎음 가장 김
  const feelRuns = runs.filter((r) => r.meta.probe).map((run) => {
    const [a, b] = windowOf(run);
    const rq = run.req.filter((x) => x[0] >= a && x[0] <= b);
    const worst = rq.reduce((m, x) => (x[1] != null && (!m || x[1] > m[1]) ? x : m), null);
    const lost = rq.filter((x) => x[1] == null).length;
    let own = null;
    if (worst) { let best = null; for (const r of run.long) if (r.w <= worst[0] + worst[1] && r.w + r.ms >= worst[0] && !EXCL.has(r.o)) { if (!best || r.ms > best.ms) best = r; } if (best) own = { slice: sliceOf(best, run.tickOwner), ms: best.ms }; }
    const gm = run.gap.filter((g) => g[0] >= a && g[0] <= b);
    const gw = gm.reduce((m, x) => (!m || x[1] > m[1] ? x : m), null);
    let gown = null;
    if (gw) { let best = null; for (const r of run.long) if (r.w <= gw[0] && r.w + r.ms >= gw[0] - gw[1] && !EXCL.has(r.o)) { if (!best || r.ms > best.ms) best = r; } if (best) gown = { slice: sliceOf(best, run.tickOwner), ms: best.ms }; }
    const pall = run.pings.reduce((s, p) => s + p[1], 0), psum = run.pings.reduce((s, p) => s + p[2], 0);
    const pin = run.ping.filter((p) => p[0] >= a && p[0] <= b).map((p) => p[1]);
    return { run: run.tag, nReq: rq.length, reqMed: R(med(rq.map((x) => x[1]))), reqP99: R(q(rq.map((x) => x[1]), 0.99)), reqMax: worst ? worst[1] : null, reqMaxType: worst ? worst[2] : null, reqMaxOwner: own, reqLost: lost, reqRefused: rq.filter((x) => x[4]).length,
      gapMax: gw ? gw[1] : null, gapMaxOwner: gown, gap100: gm.filter((g) => g[1] > 100).length, gap500: gm.filter((g) => g[1] > 500).length, pingMean: pall ? R1(psum / pall) : null, pingMax: R(mx(pin)) };
  });
  const obs = observer(runs);
  const runsT = runs.map((r) => ({ tag: r.tag, done: r.done, arm: r.meta.arm, zone: r.meta.zone, dayMs: r.meta.dayMs, seg: r.meta.seg, resumed: r.meta.resumed, probe: r.meta.probe, prof: r.meta.prof, war: r.meta.knobs && r.meta.knobs.WAR_FIXTURE || '', bootMs: r.meta.bootMs, hours: R2((windowOf(r)[1] - windowOf(r)[0]) / 3.6e6), villages: r.meta.villages, bots: r.meta.botsIn, days: r.day.length ? [r.day[0].d, r.day[r.day.length - 1].d] : null, closes: r.close.length, long: r.long.length, untracked: r.long.filter((x) => x.k === 'U').length, prof: r.prof ? { samples: r.prof.samples, matched: R1(r.prof.matchedMs / Math.max(1, r.prof.longMs)) } : null, fence: r.fence.map((f) => `${f.act}${f.ok ? '○' : '✗'}`).join(' '), zoneExit: r.meta.zoneExit, stopMs: r.meta.zoneStopMs, err: r.meta.err }));
  const obsCost = {};
  for (const run of runs) for (const r of run.long) if (EXCL.has(r.o) && r.w >= windowOf(run)[0] && r.w <= windowOf(run)[1]) { const b = obsCost[r.o] || (obsCost[r.o] = { n: 0, max: 0 }); b.n++; if (r.ms > b.max) b.max = r.ms; }
  return { groups: G, cmp, longestOff: longestBy('off'), longestOn: longestBy('on'), rare: rare(runs, sites), feel: feelRuns, observer: obs, observerCost: obsCost, runs: runsT };
}
const fmt = (x) => (x == null ? '—' : String(x));
const goCell = (g, t) => (g ? `\`${g}\`${t ? ' — `' + t.replace(/`/g, "'").slice(0, 70) + '`' : ''}` : '—');
function md(T) {
  const L = [];
  L.push('# T1526 표 — 33 ms 넘게 막은 일 전수 순위 (실시계만 · 손 셈 0 · `node scripts/t1526-table.js` 가 `packed.jsonl.gz` 만 읽어 낸다)', '');
  L.push('조각 = 긴 일 하나의 주인(게임 틱이면 그 틱의 가장 큰 몫: `close:<마감 조각>` · `villages:조각 밖`(마을 틱 문 안 조각 밖 몫) · `bandits.onGameTick` 등 틱 문 · `tick:body`(이동 · 결정 · 몹 · 방송 — 틱 문 밖) · 그 밖은 타이머 건 자리 · `ws:<종류>` · `http:<경로>` · `untracked:<맨 바깥 함수>`). ' +
    '한 시간에 막은 초 = 그 조각 긴 일 ms 의 합 ÷ 판 시간(존이 선 때 → 끝 SIGTERM). 무엇을 불렀나 = 샘플러(1 ms)가 그 일 안 표본의 절반 넘게 품은 제품 함수 가운데 가장 깊은 것(ms 합이 큰 것) · 요청 늦음 = 그 일과 겹친 봇 요청의 왕복 · 화면 멎음 = 걷는 봇 셋이 받은 틱 쪽지 사이 틈(50 ms 넘는 것)이 그 일과 겹친 것.', '');
  const grp = (k, title) => {
    const g = T.groups[k]; if (!g) return;
    L.push(`## ${title} — \`${k}\` (판 ${g.runs.join(' · ')} · ${g.hours}시간 · 33 ms 넘는 일 ${g.perH}번/시간 · 막은 초 ${g.sPerH}초/시간)`, '');
    L.push('| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |');
    L.push('|---|---|---|---|---|---|---|---|---|---|---|');
    g.rows.slice(0, 18).forEach((r, i) => L.push(`| ${i + 1} | \`${r.slice}\`${r.site ? ' (`' + r.site.replace(/`/g, "'").slice(0, 50) + '`)' : ''} | ${r.perH} | ${r.med} | ${r.p99} | ${r.max} | ${r.sPerH} | ${goCell(r.go, r.goText)} | ${fmt(r.reqMed)} · ${fmt(r.reqMax)} (${r.nReq}) | ${fmt(r.gapMed)} · ${fmt(r.gapMax)} | ${r.maxAt.run} · ${fmt(r.maxAt.d)} |`));
    if (g.rows.length > 18) L.push(`| | … 그 밖 ${g.rows.length - 18}조각 | | | | | ${R2(g.rows.slice(18).reduce((s, r) => s + r.sPerH, 0))} | | | | |`);
    L.push('');
  };
  L.push('## §1 순위표 — 하루 24분(제품 기본 = 라이브 길이)', '');
  for (const k of ['d24-all-off', 'd24-all-on', 'd24-han-off', 'd24-han-on', 'd24-nip-off', 'd24-nip-on']) grp(k, '하루 24분');
  L.push('## §1b 순위표 — 하루 60초(날 일이 24배 잦다 — 날 경계 일의 초/시간은 라이브의 24배 꼴)', '');
  for (const k of ['d60-all-off', 'd60-all-on', 'd60-han-off', 'd60-han-on', 'd60-nip-off', 'd60-nip-on']) grp(k, '하루 60초');
  L.push('## §2 드문 것 — 그날 가장 긴 틱 · 주인', '');
  L.push('| 판 | 일 | 날 | 마감 벽시계 ms | 그 창 · 그날 가장 긴 틱 ms · 조각 | 무엇을 불렀나 | 이튿날(또는 앞날) 가장 긴 틱 | 요청 늦음 · 멎음 가장 김 |');
  L.push('|---|---|---|---|---|---|---|---|');
  const lc = (x) => (x ? `${x.ms} · \`${x.slice}\`` : '—');
  for (const e of T.rare) {
    const a = e.longest || e.dayLongest;
    const nx = e.nextLongest || e.prevLongest || (e.longest && e.dayLongest ? e.dayLongest : null);
    L.push(`| ${e.run} | ${e.ev}${e.shutdownSaveMs != null ? ` (끝 SIGTERM 종료 저장 ${e.shutdownSaveMs} ms — 손님 없는 때)` : ''} | ${fmt(e.d)} | ${fmt(e.closeWall)} | ${lc(a)} | ${a ? goCell(a.go, a.goText) : '—'} | ${lc(nx)} | ${a ? fmt(a.req) + ' · ' + fmt(a.gap) : '—'} |`);
  }
  L.push('');
  L.push('## §3 플레이어가 겪는 것 — 판마다', '');
  L.push('| 판 | 요청 n | 가운데 · p99 · 가장 김 ms | 가장 김 종류 · 그때 주인 | 답 없음(90초) · 마감 중 거절 | 화면 멎음 가장 김 ms · 주인 | 멎음 >100 · >500 ms 수 | 핑 평균 · 가장 김 |');
  L.push('|---|---|---|---|---|---|---|---|');
  for (const f of T.feel) L.push(`| ${f.run} | ${f.nReq} | ${fmt(f.reqMed)} · ${fmt(f.reqP99)} · ${fmt(f.reqMax)} | ${fmt(f.reqMaxType)} · ${f.reqMaxOwner ? '`' + f.reqMaxOwner.slice + '` ' + f.reqMaxOwner.ms : '—'} | ${f.reqLost} · ${f.reqRefused} | ${fmt(f.gapMax)} · ${f.gapMaxOwner ? '`' + f.gapMaxOwner.slice + '` ' + f.gapMaxOwner.ms : '—'} | ${f.gap100} · ${f.gap500} | ${fmt(f.pingMean)} · ${fmt(f.pingMax)} |`);
  L.push('');
  L.push('## §4 켬(T1503_DIST_KEEP=1 · T1503_CLOSE_SLICE=1) ↔ 끔 — 순위가 어떻게 바뀌나 (초/시간 순위 · 끔 위 8 ∪ 켬 위 8)', '');
  for (const [k, rows] of Object.entries(T.cmp)) {
    L.push(`### \`${k}\``, '', '| 조각 | 끔 순위 | 켬 순위 | 끔 초/시간 · 가장 김 | 켬 초/시간 · 가장 김 |', '|---|---|---|---|---|');
    for (const r of rows) L.push(`| \`${r.slice}\` | ${fmt(r.offRank)} | ${fmt(r.onRank)} | ${r.off ? r.off.sPerH + ' · ' + r.off.max : '—'} | ${r.on ? r.on.sPerH + ' · ' + r.on.max : '—'} |`);
    L.push('');
  }
  L.push('## §5 한 번이 가장 긴 것 — 실시계 본판 전체(하루 24분 · 60초 · 첫 마감 · 울타리 날 포함)', '');
  for (const [nm, arr] of [['끔', T.longestOff], ['켬', T.longestOn]]) {
    L.push(`### ${nm}`, '', '| # | 조각 | ms | 판 · 날 | 무엇을 불렀나 | 요청 늦음 · 멎음 가장 김 |', '|---|---|---|---|---|---|');
    arr.forEach((r, i) => L.push(`| ${i + 1} | \`${r.slice}\` | ${r.ms} | ${r.run} · ${fmt(r.d)} | ${goCell(r.go, r.goText)} | ${fmt(r.req)} · ${fmt(r.gap)} |`));
    L.push('');
  }
  L.push('## §6 관찰기 무변 — 귀 없음(ctl-np) ↔ 귀 + 샘플러(ctl-p) · 하루 60초 · 한반도 · 끔 · 같은 시각 나란히', '');
  L.push('| 판 | 시간 | 제품 /perf 틱 ≥33 ms 가장 김 · 번/시간 · 초/시간 | 루프 지연 가장 김 | 화면 멎음 가장 김 · >100 번/시간 | 요청 가운데 · p99 · 가장 김 | 귀 긴 일 가장 김 · 번/시간 |');
  L.push('|---|---|---|---|---|---|---|');
  for (const o of [T.observer.noProbe, T.observer.probe]) if (o) L.push(`| ${o.run} | ${o.hours} | ${fmt(o.perfTickMax)} · ${fmt(o.perfTick33PerH)} · ${fmt(o.perfTickSumSPerH)} | ${fmt(o.loopMax)} | ${fmt(o.gapMax)} · ${fmt(o.gap100PerH)} | ${fmt(o.reqMed)} · ${fmt(o.reqP99)} · ${fmt(o.reqMax)} | ${fmt(o.probeLongMax)} · ${fmt(o.probeN33PerH)} |`);
  L.push('', `판 쪽 관측 문(순위 밖): ${Object.entries(T.observerCost).sort((a, b) => cmpS(a[0], b[0])).map(([k, v]) => `\`${k}\` 33 ms 넘음 ${v.n}번 · 가장 김 ${v.max} ms`).join(' · ') || '0'}`, '');
  L.push('## §7 판', '', '| 판 | 끝 | 팔 | 존 | 하루 ms | 마디 | 저장에서 | 귀 · 샘플러 | 시간 | 부팅 ms | 마을 | 봇 | 날 | 마감 | 긴 일(U) | 샘플러 덮음 | 울타리 | 존 종료 · ms | 오류 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of T.runs) L.push(`| ${r.tag} | ${fmt(r.done)} | ${r.arm}${r.war ? ' · WAR_FIXTURE=' + r.war : ''} | ${r.zone} | ${r.dayMs} | ${r.seg} | ${r.resumed ? '○' : '—'} | ${r.probe ? '○' : '—'} · ${r.prof ? '○' : '—'} | ${r.hours} | ${fmt(r.bootMs)} | ${fmt(r.villages)} | ${fmt(r.bots)} | ${r.days ? r.days.join('~') : '—'} | ${r.closes} | ${r.long}(${r.untracked}) | ${r.prof ? r.prof.samples + ' · ' + r.prof.matched : '—'} | ${r.fence || '—'} | ${fmt(r.zoneExit)} · ${fmt(r.stopMs)} | ${fmt(r.err)} |`);
  L.push('');
  return L.join('\n');
}
if (opt('--pack')) { const i = A.indexOf('--pack'); pack(A[i + 1], A[i + 2]); }
else if (opt('--md')) {
  const mdF = opt('--md'), jsF = opt('--json');
  const T = build(path.dirname(mdF));
  fs.writeFileSync(mdF, md(T));
  if (jsF) fs.writeFileSync(jsF, JSON.stringify(T, null, 1) + '\n');
  console.log(`표 → ${mdF}${jsF ? ' · ' + jsF : ''}`);
} else { console.error('쓰는 법: --pack <RAW> <DIR> | --md <DIR/table.md> [--json <DIR/table.json>]'); process.exit(2); }
