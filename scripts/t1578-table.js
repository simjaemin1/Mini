#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1578 표 도구 · 제품 무변) 쓰는 법: [RAW=/var/tmp/t1578a] node scripts/t1578-table.js [시드 …]
//   입력 $RAW/raw/s<시드>.{long,ev,gc,dayagg,cnt}.jsonl (t1578-probe 가 쓴다) → 계측/T1578_2026-12-03/a-table.md · a-table.json · a-packed.jsonl.gz
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const RAW = process.env.RAW || '/var/tmp/t1578a';
const OUT = path.join(__dirname, '..', '계측', 'T1578_2026-12-03');
const seeds = process.argv.slice(2).length ? process.argv.slice(2) : ['1020', '7', '42'];
fs.mkdirSync(OUT, { recursive: true });
const rd = (s, k) => { try { return fs.readFileSync(`${RAW}/raw/s${s}.${k}.jsonl`, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } };
const r1 = (x) => Math.round(x * 10) / 10;
const packed = [], R = {}, md = [];
md.push('# T1578 — 도적 `routePts` · `pairSync` 한 틱에 길을 몰아 파나 (계측 · 제품 무변)\n');
md.push('판: 새 세계 · 시드 ' + seeds.join(' · ') + ' · 200날 · 가상 시계(`T745_VCLOCK=1 VILLAGE_DAY_MS=60000`) · 도적 켬(기본 `ENABLE_BANDITS`≠0 · `T1551_PAIR_SLICE` 켬 기본) · 귀 `scripts/t1578-probe.js`(가상 시계가 `process.hrtime` · `performance.now` 를 V 에 묶어 늘 0 이라 실제 시계 `process.uptime()` 으로 일마다 직접 잼). **세 판을 한꺼번에 돌려 CPU 를 나눠 썼다(4코어) — ms 절대값은 병렬 영향 있음.**\n');
for (const s of seeds) {
  const L = rd(s, 'long'), E = rd(s, 'ev'), G = rd(s, 'gc'), D = rd(s, 'dayagg'), C = rd(s, 'cnt');
  const ticks = D.reduce((a, d) => a + d.n, 0), o33 = D.reduce((a, d) => a + d.o33, 0), o100 = D.reduce((a, d) => a + d.o100, 0);
  const tmax = D.reduce((a, d) => Math.max(a, d.max), 0);
  const days = D.length ? Math.max(...D.map((d) => d.d || 0)) : 0;
  // 틱별 묶음
  const key = (e) => e.pid + ':' + e.t;
  const byTick = new Map();
  for (const e of E) { const k = key(e); if (!byTick.has(k)) byTick.set(k, []); byTick.get(k).push(e); }
  const boot = E.filter((e) => e.t == null && e.fn === 'routePts' && e.rebuilt);   // 틱 밖(프로세스 띄우기 · 마디 첫 부름)
  const rp = E.filter((e) => e.t != null && e.fn === 'routePts'), rebuilds = rp.filter((e) => e.rebuilt);
  let maxMiss = { n: 0 }, maxMs = { ms: 0 };
  for (const [k, es] of byTick) {
    if (es[0].t == null) continue;
    const r = es.filter((e) => e.fn === 'routePts');
    const miss = r.reduce((a, e) => a + e.nMiss, 0), ms = r.reduce((a, e) => a + e.ms, 0);
    if (miss > maxMiss.n) maxMiss = { n: miss, d: es[0].d, k };
    if (ms > maxMs.ms) maxMs = { ms, d: es[0].d, k };
  }
  const ps = E.filter((e) => e.t != null && (e.fn === 'pairSync' || e.fn === '_t1551PairSync'));
  const psMax = ps.reduce((a, e) => Math.max(a, e.ms), 0), psMiss = ps.reduce((a, e) => Math.max(a, e.nMiss), 0);
  const psCalls = C.reduce((a, c) => a + (c.pairSync || 0), 0), rpCalls = C.reduce((a, c) => a + (c.routePts || 0), 0), rbCnt = C.reduce((a, c) => a + (c.rebuild || 0), 0);
  // 설명 붙이기
  const evOf = new Map(); for (const e of E) { const k = key(e); if (!evOf.has(k)) evOf.set(k, e.d); }
  const explain = (l) => {
    const es = byTick.get(l.pid + ':' + l.s) || [];
    const parts = [];
    const bb = l.bb || {};
    const g = G.filter((x) => x.pid === l.pid && x.st < l.pe && x.st + x.dur > l.ps).reduce((a, x) => a + Math.min(x.st + x.dur, l.pe) - Math.max(x.st, l.ps), 0);
    const rpm = es.filter((e) => e.fn === 'routePts').reduce((a, e) => a + e.ms, 0), psm = es.filter((e) => e.fn === 'pairSync' || e.fn === '_t1551PairSync').reduce((a, e) => a + e.ms, 0);
    const cand = [];
    if (rpm >= 1) cand.push(['routePts(bandits.js:628)', rpm]);
    if (psm >= 1) cand.push(['pairSync(bandits.js:811)', psm]);
    for (const [n, v] of Object.entries(bb)) if (!['routePts', 'pairSync', '_t1551PairSync', 'ensureRouteField', '_fieldStep', 'onGameTick', 'dayTick', '_dayRun'].includes(n) && v >= 3) cand.push(['도적 ' + n, v]);
    if (bb._fieldStep >= 3) cand.push(['_fieldStep(bandits.js:~655)', bb._fieldStep]);
    if (l.pf >= 3) cand.push(['길 찾기(path-core ' + l.pfn + '건)', l.pf]);
    if (l.gm) cand.push(['getRoute 캐시 없음 ' + l.gm + '건(A*)', l.gmms]);
    if (g >= 3) cand.push(['GC', g]);
    for (const [n, v] of (l.jobs || [])) if (v >= 3) cand.push(['마감 조각 ' + n, v]);
    if (l.sec) for (const [n, v] of Object.entries(l.sec)) if (v >= 3) cand.push(['문 ' + n, v]);
    cand.sort((a, b) => b[1] - a[1]);
    return { cause: cand.slice(0, 4).map(([n, v]) => `${n} ${r1(v)}ms`).join(' · ') || '(귀가 못 가른 몫)', gc: r1(g) };
  };
  const big = L.filter((l) => l.k === 'L').map((l) => Object.assign({}, l, explain(l)));
  R[s] = { ticks, o33, o100, tmax: r1(tmax), days, rpCalls, rbCnt, boot: boot.map((e) => ({ d: e.d, ms: e.ms, nGet: e.nGet, nMiss: e.nMiss, why: e.why, caller: e.caller, ps: e.ps })), rebuilds: rebuilds.map((e) => ({ d: e.d, ms: e.ms, nGet: e.nGet, nMiss: e.nMiss, why: e.why, add: e.add, del: e.del, caller: e.caller, o: e.o })), maxMiss, maxMs, psMax, psMiss, psCalls, big100: big.filter((l) => l.ms > 100).length };
  for (const e of E) packed.push(Object.assign({ seed: s }, e));
  for (const l of big) packed.push(Object.assign({ seed: s }, l));
  for (const d of D) packed.push(Object.assign({ seed: s }, d));
  md.push(`\n## 시드 ${s}\n`);
  md.push(`- 게임 틱 ${ticks}개(귀가 센 날 ${D.length}줄 · 마지막 날 ${days}) · 33ms 넘음 ${o33} · 100ms 넘음 ${o100} · 가장 긴 게임 틱 ${r1(tmax)}ms`);
  md.push(`- \`routePts\` 부름 ${rpCalls} · **전체 재조립(서명 바뀜/표본 null) ${rbCnt}회**(귀가 한 줄씩 남긴 것 ${rebuilds.length})`);
  md.push(`- 한 틱 가장 많이 판 길(A* 캐시 미스) **${maxMiss.n}**${maxMiss.d != null ? ` (day ${maxMiss.d})` : ''} · 한 틱 routePts 가장 긴 **${r1(maxMs.ms)} ms**${maxMs.d != null ? ` (day ${maxMs.d})` : ''}`);
  md.push(`- 대조 \`pairSync\`: 부름 ${psCalls} · 한 번 최대 ${r1(psMax)} ms · 한 번 최대 캐시 미스 ${psMiss}`);
  md.push(`- **틱 밖(프로세스를 띄운 직후 · 10날 마디 첫 부름) routePts 재조립** ${boot.length}회: ` + (boot.map((e) => `[day ${e.d} · ${r1(e.ms)}ms · getRoute ${e.nGet} · 미스 ${e.nMiss} · ${e.why}]`).join(' ') || '없음'));
  md.push('\n틱 안 재조립 줄(day · routePts ms · getRoute 수 · 미스 수 · 왜 · 부른 자리):\n');
  md.push('| day | ms | getRoute | 미스(A*) | 왜 | 늘어난 마을 | 사라진 마을 | 부른 자리 |\n|---|---|---|---|---|---|---|---|');
  for (const e of rebuilds) md.push(`| ${e.d} | ${r1(e.ms)} | ${e.nGet} | ${e.nMiss} | ${e.why} | ${(e.add || []).join(',') || '-'} | ${(e.del || []).join(',') || '-'} | ${e.caller} |`);
  const row = (l) => `| ${s} | ${l.d} | ${r1(l.ms)} | ${l.tick ? '게임 틱' : l.o} | ${l.cause} | ${r1(l.bms)} / ${r1(l.ms - l.bms)} |`;
  md.push('\n### 100 ms 넘는 일 전부\n');
  md.push('| seed | day | ms | 일 주인 | 원인(큰 몫 순) | 도적 몫 / 나머지 ms |\n|---|---|---|---|---|---|');
  const b100 = big.filter((l) => l.ms > 100).sort((a, b) => a.d - b.d);
  for (const l of b100) md.push(row(l));
  if (!b100.length) md.push('| (없음) | | | | | |');
  md.push('\n### 가장 긴 일 열 개\n');
  md.push('| seed | day | ms | 일 주인 | 원인(큰 몫 순) | 도적 몫 / 나머지 ms |\n|---|---|---|---|---|---|');
  for (const l of big.slice().sort((a, b) => b.ms - a.ms).slice(0, 10)) md.push(row(l));
}
md.push('\n## 답 한 줄 · 판 조건 메모\n- 200날 동안 마을 51곳이 늘거나 줄지 않아(서명 `_routeSig` 불변) `routePts` 전체 재조립은 **틱 안에서 0회**. 재조립은 프로세스 띄운 직후 첫 부름 1회뿐(틱 밖 · 길 1,275쌍 A* · 약 93~98 s) — 이는 판 자(`t577-server-run.js:163`)가 `T640_BOOT_SLICE=0` 을 박아서 부팅 안에서 한 번에 도는 것이라 제품 기본(조각 켬)과 다르다.\n- 판 자의 10날 체크포인트(`T722_STOP_DAY`)가 안 걸려(코드 0 · 체크포인트 없음 · 종료 코드 3) 프로세스 하나가 가상 시계 끝(200날)까지 한 번에 돌았다 — 자료는 날 0~200 전부 있다.\n- 도적 몫이 가장 큰 틱은 단 해산 날(day 119 · 124 등 세 시드 같은 날)의 `dayTick` → `daily` 400~540 ms 이다(`routePts` 아님). `pairSync`(T1551 뒤 `_t1551PairSync`)는 길을 안 파지만(미스 0) 해산 날 CPU 15~50 ms 를 쓴다.\n\n## 읽는 법 · 한계\n- "일 주인"이 `게임 틱`이면 존 게임 틱 setInterval 한 번(그 안에서 마을 하루 마감 조각 · 도적 하루도 돈다). 그 밖은 타이머를 건 자리(파일:줄).\n- 도적 몫 = bandits.js 안 맨 바깥 부름의 합(함수 14개를 메모리 안 사본으로 감쌈 + 내보낸 문 전부). 안에서 부른 villages 일(getRoute A* 포함)도 도적 몫에 든다.\n- "원인"의 `마감 조각` · `문`은 t1526-probe 와 같은 귀. GC 는 perf_hooks 가 늦게 주는 줄을 시각으로 겹쳐 셈(3ms 이상 것만). 서로 겹쳐 셀 수 있어 합이 총 ms 와 같지 않다.\n- 판 병렬 3개 = CPU 공유. 새 세계 부팅(첫 날들)의 교역로 표본(`_bootSliceStep`)은 별개 조각 경로다.\n');
fs.writeFileSync(path.join(OUT, 'a-table.md'), md.join('\n'));
fs.writeFileSync(path.join(OUT, 'a-table.json'), JSON.stringify(R, null, 1));
const gz = zlib.gzipSync(packed.map((o) => JSON.stringify(o)).join('\n') + '\n');
if (gz.length < 2e6) fs.writeFileSync(path.join(OUT, 'a-packed.jsonl.gz'), gz); else console.error('packed 2MB 넘음 — 안 씀', gz.length);
console.log('ok', Object.keys(R).join(','), gz.length);
