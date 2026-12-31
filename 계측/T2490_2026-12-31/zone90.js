// [T2490] 틱 이름표 자(제품 글자 0 · zone86.js 다음에 -r) — 틱 몸통의 맨 바깥 문장마다 걸린 us 를 쌓고, T90_MIN(ms) 넘긴 틱만 갈래 표와 그때 자리를 적는다.
//   틱 밖: 타이머 · setImmediate(만든 자리 줄) · 소켓 글 · HTTP 부름 가운데 T90_OUT(ms) 넘은 것. 끝나면 <T80_OUT>/lab90.json
'use strict';
const path = require('path'), M = require('module'), fs = require('fs'), ZF = path.join(__dirname, '..', '..', 'server', 'zone.js');
if (process.argv[1] && path.resolve(process.argv[1]) === ZF) {
  if (process.env.T90_CPU) try { require('child_process').execSync(`taskset -a -pc ${process.env.T90_CPU} ${process.pid}`, { env: { ...process.env, NODE_OPTIONS: '' } }); } catch (e) {}   // 판 둘을 나란히 돌릴 때 존마다 제 코어
  const OUT = process.env.T80_OUT, MIN = +(process.env.T90_MIN || 50) * 1e3, OMIN = +(process.env.T90_OUT || 10) * 1e3, us = () => Number(process.hrtime.bigint() / 1000n);
  if (process.env.T90_GCV !== '0') require('v8').setFlagsFromString('--trace-gc');   // 가비지 정리 한 줄씩(존 로그) — PerformanceObserver 는 나눠 도는 표시(incremental marking) 몫을 안 준다
  const L = JSON.parse(fs.readFileSync(process.env.T90_MARKS)), N = L.length, acc = new Float64Array(N + 1), R = [], O = []; let at = N, last = 0, t0 = 0, ctx = () => null, depth = 0;
  global.__l90 = (i) => { const t = us(); if (i === 0) { t0 = t; acc.fill(0); } else acc[at] += t - last; at = i; last = t; };
  global.__l90e = () => { const t = us(); acc[at] += t - last; if (t - t0 > MIN) { const a = []; for (let i = 0; i <= N; i++) if (acc[i] > 500) a.push([i, Math.round(acc[i])]); a.sort((p, q) => q[1] - p[1]); R.push([t0, t - t0, a.slice(0, 12), ctx()]); } at = N; last = t; };
  let fin = () => null; global.__l90c = (f, g) => { ctx = f; fin = g || fin; };
  // T90_HELP=1-3: 존의 셈 줄기(맨 처음 줄기)는 제 코어에 두고, 가비지 정리를 돕는 줄기만 그 코어들로 보낸다 — 존을 코어 하나에 묶은 판틀이 정리를 얼마나 늘리나
  if (process.env.T90_HELP) setTimeout(() => { for (const t of fs.readdirSync('/proc/self/task')) if (+t !== process.pid) try { require('child_process').execSync(`taskset -pc ${process.env.T90_HELP} ${t}`, { env: { ...process.env, NODE_OPTIONS: '' } }); } catch (e) {} }, 3000);
  // 틱 밖: 가장 바깥 부름만(안에서 또 부른 것은 안 셈)
  const wrap = (f, nm) => function () { if (depth) return f.apply(this, arguments); depth = 1; const a = us(); try { return f.apply(this, arguments); } finally { depth = 0; const b = us() - a; if (b > OMIN) O.push([a, b, typeof nm === 'function' ? nm(arguments) : nm]); } };
  const site = () => { const s = (new Error().stack || '').split('\n').slice(3).find((l) => !/node:|zone90/.test(l)) || '?'; return s.replace(/.*[\/(]([^\/]+:\d+):\d+\)?$/, '$1'); };
  for (const k of ['setTimeout', 'setInterval']) { const f0 = global[k]; const g = function (f, ...r) { return f0(typeof f === 'function' ? wrap(f, k + ' ' + site()) : f, ...r); }; Object.assign(g, f0); g[require('util').promisify.custom] = f0[require('util').promisify.custom]; global[k] = g; }
  { const f0 = global.setImmediate, C = new WeakMap(); const g = function (f, ...r) { if (typeof f !== 'function') return f0(f, ...r); let w = C.get(f); if (!w) C.set(f, w = wrap(f, 'setImmediate ' + (f.name || site()))); return f0(w, ...r); }; g[require('util').promisify.custom] = f0[require('util').promisify.custom]; global.setImmediate = g; }
  const EE = require('events'), e0 = EE.prototype.emit, we = wrap(e0, (A) => { let x = ''; try { x = A[0] === 'message' ? String(A[1]).slice(0, 60) : A[0] === 'request' ? A[1].method + ' ' + A[1].url.slice(0, 80) : ''; } catch (e) {} return 'emit ' + String(A[0]) + ' ' + x; });
  EE.prototype.emit = function (n) { return depth || !(n === 'message' || n === 'request' || n === 'upgrade' || n === 'connection' || n === 'close' || n === 'data') ? e0.apply(this, arguments) : we.apply(this, arguments); };
  let wr = false; global.__l90w = () => { if (wr) return; wr = true; fs.writeFileSync(OUT + '/lab90.json', JSON.stringify({ L, R, O, F: fin() })); console.log('@@lab90'); };
  const c0 = M.prototype._compile; M.prototype._compile = function (s, f) {
    if (f === ZF) {   // 가장 바깥 고리 = 맨 먼저 — 자리(글자 수)가 아직 안 밀렸다
      const end = s.indexOf('_t2477Idle(_tickHr0);'); if (end < 0) throw new Error('T90 틱 끝');
      const Q = L.map((l, i) => [l[0], `__l90(${i});`]).filter((q) => q[0] < end); if (!L.every((l) => s.startsWith(l[2], l[0]))) throw new Error('T90 이름표가 낡음 — marks90 다시');
      Q.push([end, '__l90e();']); let o = '', p = 0; for (const [a, t] of Q) { o += s.slice(p, a) + t; p = a; } s = o + s.slice(p);
      s += `\n;__l90c(() => { let h = 0; for (const p of players.values()) if (p && !p.isNpc && p.ws) h++; return { h, act: activeChunkKeys.size, q: _t2262Q.length, day: zoneGameDay(), pl: players.size }; }, () => ({ sheets: _ringCache.size, miss: _ringStat.miss, warm: typeof _t2490W === 'undefined' ? null : { ..._t2490W, q: null, xy: null }, scan: SimVillages.t2154Stat().scan }));`;
      s += `\n;{ const iv = setInterval(() => { for (const p of players.values()) if (p && !p.isNpc && p.ws) { clearInterval(iv); setTimeout(__l90w, ${(+(process.env.T80_SEC || 175)) * 1000 + 500}); return; } }, 200); }`; }
    return c0.call(this, s, f); };
}
