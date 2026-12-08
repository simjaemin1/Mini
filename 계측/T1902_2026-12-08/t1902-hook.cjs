'use strict';
// @harness-only  T1902 세는 관찰기(읽기만 · 값 무변 · NODE_OPTIONS 맨 앞에): 서버 존 아이에서 몸 상태별로
//   걸음 문(`npcStep`) 부름 · 결정(`decideNpcBehavior` — 박자를 넘겨 실제로 고른 것만) · 생활 층(`npcLifeTick`) ·
//   길 찾기(`sim/path-core` 의 모든 길 함수 — 성공 · 실패) 수와 실제 초(`process.uptime` — 가상 시계와 무관) · 걸음 바퀴(`_wwPreOne` · `_moveOne` · `sepNpcs`) 초 ·
//   서 있는 몸 거름(`_t1322Skip` 참 · 깨움 줄 주차 `SS.stat.skip`) — 를 게임 날마다 T1902_OUT 에 jsonl 한 줄로.
//   글자 고침은 `Module.prototype._compile` 에서 **같은 줄 안**에서만 한다(줄 번호 무변) — 원래 함수는 이름 끝에 0 을 붙여 그대로 둔다.
//   상태 = 직업 | 생활 라벨(`_lifeAct`, 없으면 behavior) | 일감 종류(`_lifeTask.k`) | 집 크루(C) | 마을 통나무 0(W0). 몸마다 가상 30초에 한 번 다시 셈.
const fs = require('fs');
const Module = require('module');
const OUT = process.env.T1902_OUT;
const isZone = /zone\.js$/.test(String(process.argv[1] || ''));
if (!OUT || !isZone) return;
const up = process.uptime;
const S = new Map();   // key → [step n, step s, dec n, dec s, decSame, decNew, life n, life s, pf n, pf s, pf fail, ww s, mv s, bodies(set size at dump)]
const bodies = new Map();   // key → Set(pid) 그날 본 몸
const other = { pfN: 0, pfS: 0, pfFail: 0, sep: 0, sepN: 0, skip22: 0, skip22T: 0, decOne: 0, tickN: 0 };
let cur = null;   // 걸음 문 안의 몸
let V = null;
const KC = new WeakMap();
const row = (k) => { let r = S.get(k); if (!r) { r = new Float64Array(13); S.set(k, r); bodies.set(k, new Set()); } return r; };
function keyOf(npc) {
  const now = Date.now();
  const c = KC.get(npc); if (c && now < c.at) return c.k;
  let crew = '', w0 = '';
  try {
    const st = V && V.__t1551 && V.__t1551.st();
    const vil = st && st.byDbId && st.byDbId.get(npc.simVillageId);
    if (vil) {
      if (vil._t400Crew && vil._t400Crew.indexOf(npc.pid) >= 0) crew = 'C';
      const ev = vil.econ; if (ev && !((ev.storage && ev.storage.wood) > 0)) w0 = 'W0';
    }
  } catch (e) {}
  const k = [npc.simJob || npc.npcJob || (npc.simVillageId ? '-' : 'x'), npc._lifeAct || ('b:' + (npc.behavior || '')), (npc._lifeTask && npc._lifeTask.k) || '', crew, w0].join('|');
  KC.set(npc, { k, at: now + 30000 });   // 몸 객체에 칸을 안 단다(모양 · 저장 무변)
  return k;
}
globalThis.__t1902 = {
  step(f, npc, dt, now) {
    const k = keyOf(npc), r = row(k); bodies.get(k).add(npc.pid);
    const p0 = cur; cur = r; const t = up();
    try { return f(npc, dt, now); } finally { r[0]++; r[1] += up() - t; cur = p0; }
  },
  dec(f, npc, now) {
    if (npc.canadiaVillage || now < npc.nextDecisionAt) return f(npc, now);
    const r = cur || row(keyOf(npc)); const b0 = npc.behavior, x0 = npc.targetX, y0 = npc.targetY, a0 = npc._lifeAct, t = up();
    try { return f(npc, now); } finally {
      r[2]++; r[3] += up() - t;
      if (npc.behavior === b0 && Object.is(npc.targetX, x0) && Object.is(npc.targetY, y0) && npc._lifeAct === a0) r[4]++; else r[5]++;
    }
  },
  ww(f, p) { if (!p.isNpc) return f(p); const r = row(keyOf(p)), t = up(); try { return f(p); } finally { r[11] += up() - t; } },
  mv(f, p) { if (!p.isNpc) return f(p); const r = row(keyOf(p)), t = up(); try { return f(p); } finally { r[12] += up() - t; } },
  sep(f, dt) { const t = up(); try { return f(dt); } finally { other.sep += up() - t; other.sepN++; } },
  skip(f, s, pid, now) { const v = f(s, pid, now); other.skip22T++; if (v) other.skip22++; return v; },
  decOne() { other.decOne++; },
};
function wrapPC(PC) {
  for (const name of Object.keys(PC)) {
    const f = PC[name]; if (typeof f !== 'function' || !/[Pp]ath/.test(name)) continue;
    PC[name] = function () {
      const t = up(); let v;
      try { v = f.apply(this, arguments); return v; } finally {
        const dt = up() - t, fail = v == null || v === false;
        if (cur) { cur[8]++; cur[9] += dt; if (fail) cur[10]++; } else { other.pfN++; other.pfS += dt; if (fail) other.pfFail++; }
        const n = (other.byFn || (other.byFn = {})); const e = n[name] || (n[name] = [0, 0, 0]); e[0]++; e[1] += dt; if (fail) e[2]++;
      }
    };
  }
}
// ── 글자 고침(같은 줄 안) ──
const REPL = [
  [/^function npcStep\(npc, dt, now\) \{/m, 'function npcStep(npc, dt, now) { return globalThis.__t1902.step(npcStep0, npc, dt, now); } function npcStep0(npc, dt, now) {'],
  [/^function decideNpcBehavior\(npc, now\) \{/m, 'function decideNpcBehavior(npc, now) { return globalThis.__t1902.dec(decideNpcBehavior0, npc, now); } function decideNpcBehavior0(npc, now) {'],
  [/^function _wwPreOne\(p\) \{/m, 'function _wwPreOne(p) { return globalThis.__t1902.ww(_wwPreOne0, p); } function _wwPreOne0(p) {'],
  [/^  const _moveOne = \(p\) => \{ do \{/m, '  const _moveOne = (p) => globalThis.__t1902.mv(_moveOne0, p); const _moveOne0 = (p) => { do {'],
  [/^function sepNpcs\(dt\) \{/m, 'function sepNpcs(dt) { return globalThis.__t1902.sep(sepNpcs0, dt); } function sepNpcs0(dt) {'],
  [/^function _t1322Skip\(s, pid, now\) \{/m, 'function _t1322Skip(s, pid, now) { return globalThis.__t1902.skip(_t1322Skip0, s, pid, now); } function _t1322Skip0(s, pid, now) {'],
  [/^  const _decOne = \(pid, _sL\) => \{ do \{/m, '  const _decOne = (pid, _sL) => { globalThis.__t1902.decOne(); do {'],
];
const hits = {};
const _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (/[\\/]server[\\/]zone\.js$/.test(filename)) {
    for (const [re, to] of REPL) { if (re.test(content)) { content = content.replace(re, to); hits[re.source.slice(0, 30)] = 1; } }
  }
  // ★덧 팔(`T1902_SSFIX=1` · 하네스 글자만): 정확 저장 부팅(`prepareBodies`)이 players 에 넣는 마을 몸에 첫 거름 칸을 준다(존 `spawnNpc` 의 `SS.install` 그 한 줄)
  if (process.env.T1902_SSFIX === '1' && /[\\/]server[\\/]war-snapshot-host\.js$/.test(filename)) {
    const re = /for \(const \[p, npc\] of bodies\) \{ playerMap\.set\(p\.pid, p\);/;
    if (re.test(content)) { content = content.replace(re, 'for (const [p, npc] of bodies) { playerMap.set(p.pid, p); globalThis.__t1902SS(p);'); hits.ssfix = 1; }
  }
  if (/[\\/]sim[\\/]path-core\.js$/.test(filename)) content += '\n;if (globalThis.__t1902WrapPC) globalThis.__t1902WrapPC(PathCore);';
  return _c.call(this, content, filename);
};
globalThis.__t1902WrapPC = wrapPC;
globalThis.__t1902SS = (p) => { const SS = require('/home/user/wt/server/stand-skip.js'); if (SS.ON && SS.slot(p.pid) < 0) { SS.install(p); other.ssfix = (other.ssfix || 0) + 1; } };
// ── 날마다 쏟기 ──
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let dPrev = null, wrapLife = false, SSx = null, skip0 = 0, u0 = up();
function dump(d) {
  const rows = {};
  for (const [k, r] of S) { const a = Array.from(r, (x) => +x.toFixed(4)); a.push(bodies.get(k).size); rows[k] = a; }
  const sk = SSx && SSx.stat ? SSx.stat.skip : 0;
  const u = up();
  fs.appendFileSync(OUT, JSON.stringify({ d, cpu: +(u - u0).toFixed(2), other: Object.assign({}, other, { ssSkip: sk - skip0 }), hits: Object.keys(hits).length, r: rows }) + '\n');
  u0 = u; skip0 = sk; S.clear(); bodies.clear(); for (const k of Object.keys(other)) other[k] = k === 'byFn' ? {} : 0;
}
const t = setInterval(() => {
  if (!V) V = find(/[\\/]server[\\/]villages\.js$/); if (!SSx) SSx = find(/[\\/]server[\\/]stand-skip\.js$/);
  if (!V || !V.__t1551) return;
  if (!wrapLife && V.npcLifeTick) {
    wrapLife = true; const f = V.npcLifeTick;
    V.npcLifeTick = function (npc, now) { const r = cur || row(keyOf(npc)), t0 = up(); try { return f(npc, now); } finally { r[6]++; r[7] += up() - t0; } };
  }
  const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
  const d = st.world.day | 0;
  if (dPrev == null) { dPrev = d; dump(d); fs.appendFileSync(OUT, JSON.stringify({ cols: ['stepN', 'stepS', 'decN', 'decS', 'decSame', 'decNew', 'lifeN', 'lifeS', 'pfN', 'pfS', 'pfFail', 'wwS', 'mvS', 'bodies'], seg0: d, hits: Object.keys(hits) }) + '\n'); return; }
  if (d === dPrev) return; dPrev = d; try { dump(d); } catch (e) { fs.appendFileSync(OUT, JSON.stringify({ d, err: e.message }) + '\n'); }
}, 15);
t.unref && t.unref();
