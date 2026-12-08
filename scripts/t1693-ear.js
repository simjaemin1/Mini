'use strict';
// (@regress 없음 — 러너 밖 · T1693 판 귀 · 제품 파일 무변 · 읽기만)
// scripts/t1693-ear.js — [T1693] 귀로가 몰린 틱 귀. env `T1693_EAR=<앞머리>` 일 때 zone.js 프로세스에서만 villages.js 메모리 사본 글자를 고쳐
//   ① `startReturnLeg` 이 실제로 귀로를 여는 부름마다(이른 되돌림 `_t1182 && _t707` 은 센 수만) 몸의 머묾 끝 · 바깥길 도착 · 그 마을 오늘 장 끝(`_mkt.end`) · econ 날 ·
//      날 머리 시각(`econDayToMs`) · econ 날 시계(`_t1253Now`)를 모으고
//   ② `tickCaravanBodies` 한 번마다 실제 시계 ms(`process.uptime` — 가상 시계가 hrtime/performance 를 V 에 묶어도 실제로 흐른다) · 그 안에서 연 귀로 수를
//      재어, 귀로가 하나라도 열린 틱만 `<앞머리>.ret.jsonl` 한 줄 { t(실 ms), now, wd, d0, dm, en, n, legs:[…] } 로 적는다(+ 15 ms 넘은 틱은 귀로 0 이어도).
//   감싼 함수는 원 함수를 같은 인자로 부르고 그 값을 그대로 돌려준다(세계 값 무변).
if (require.main === module) require('./lib-port').noCentral();
const EAR = process.env.T1693_EAR || '';
if (!EAR || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs');
const Module = require('module');
const out = fs.openSync(EAR + '.ret.jsonl', 'a');
const HR = process.hrtime.bigint;   // ★[T1754] 가상 시계가 덮기 전 원본
let cur = null, early = 0;
global.__t1693leg = function (o) { if (cur) cur.legs.push(o); else { try { fs.writeSync(out, JSON.stringify({ k: 'outside', ...o }) + '\n'); } catch (e) { /* */ } } };
global.__t1693early = function () { early++; };
global.__t1693rb = function (raw, k) { if (cur) { cur.rb++; if (raw) cur.rbRaw++; cur.rk.add(k); } };
global.__t1693tick = function (f, self, args, ctx, pre) {
  let P = null; try { P = pre(); } catch (e) { P = { err: String(e) }; }
  const prev = cur; cur = { legs: [], rb: 0, rbRaw: 0, rk: new Set() };
  let Y0 = null; try { Y0 = ctxDay(); } catch (e) { /* */ }   // ★[T1754] 켬 판: 알갱이 · 밀림 셈은 `_t1698` 칸 차(켬 식)로
  const h0 = HR(), t0 = process.uptime() * 1000;
  try { return f.apply(self, args); } finally {
    const ms = process.uptime() * 1000 - t0, c = cur; cur = prev;
    try { if (ARRF) ARRF(); } catch (e) { /* */ }   // ★[T1761] 장 손님이 끝점에 선 시각 · 창 닫힘
    try { if (Y0 && Y0.on && P) { const Y1 = ctxDay(); P.grOff = P.gr; P.capdOff = P.capd; P.gr = Y1.g - Y0.g; P.capd = Y1.lag - Y0.lag; } } catch (e) { /* */ }
    if (ms > 30) P.h0 = Number(h0 / 1000n);   // ★[T1754] 프로파일(µs · 같은 단조 시계)과 맞대는 틱 머리
    if (c.legs.length || ms > 8 || c.rb || (P && (P.gr > 400 || P.gap > 200))) { try { const x = ctx(); fs.writeSync(out, JSON.stringify({ t: +ms.toFixed(3), n: c.legs.length, early, rb: c.rb, rbRaw: c.rbRaw, rk: c.rk.size, ...P, ...x, legs: c.legs }) + '\n'); } catch (e) { /* */ } }
    early = 0;
    try { const x = ctxDay(); if (x) dayAdd(x.wd, x.g, x.d, c.rb, ms, x, P, x.en, c.legs.length); } catch (e) { /* */ }
  }
};
//   ★[T1698] 날마다 한 줄 { k:'day', wd, ticks, grMax, grMed(알갱이 > 0 틱의 가운데), grSum, drop(버린 알갱이), rbSum, rbMax, msMax } — `_t1698` 셈 칸 차(없으면 줄 없음)
let DA = null, G0 = null;
function dayAdd(wd, g, d, rb, ms, X, P, en, nl) {
  if (G0 == null) G0 = { g, d };
  const dg = g - G0.g, dd = d - G0.d; G0 = { g, d };
  if (!DA || DA.wd !== wd) { if (DA) dayOut(); DA = { wd, ticks: 0, h: new Map(), grSum: 0, drop: 0, rbSum: 0, rbMax: 0, msMax: 0 }; }
  if (X && X.lag != null) { DA.lag = X.lag; DA.bk = X.bk; } const km = P && P.kMax != null ? P.kMax : null; if (km != null) { if (km > (DA.kPeak || 0)) { DA.kPeak = km; DA.kPeakEn = en; DA.kBackEn = null; } else if (DA.kPeak > 1 && DA.kBackEn == null && km <= 1) DA.kBackEn = en; } if (!DA.top || ms > DA.top.ms) DA.top = { ms: +ms.toFixed(3), gr: dg, rb, n: nl, en }; DA.ticks++; DA.h.set(dg, (DA.h.get(dg) || 0) + 1); DA.grSum += dg; DA.drop += dd; DA.rbSum += rb; if (rb > DA.rbMax) DA.rbMax = rb; if (ms > DA.msMax) DA.msMax = ms;
}
function dayOut() {
  const ks = [...DA.h.keys()].filter((v) => v > 0).sort((a, b) => a - b); let n = 0; for (const v of ks) n += DA.h.get(v);
  let m = 0, acc = 0; for (const v of ks) { acc += DA.h.get(v); if (acc * 2 >= n) { m = v; break; } }
  try { fs.writeSync(out, JSON.stringify({ k: 'day', wd: DA.wd, ticks: DA.ticks, grMax: ks.length ? ks[ks.length - 1] : 0, grMed: m, grSum: DA.grSum, drop: DA.drop, rbSum: DA.rbSum, rbMax: DA.rbMax, msMax: +DA.msMax.toFixed(3), lagCum: DA.lag, kPeak: DA.kPeak || 0, kBackS: (DA.kBackEn != null && DA.kPeakEn != null) ? +((DA.kBackEn - DA.kPeakEn) / 1000).toFixed(2) : null, top: DA.top }) + '\n'); } catch (e) { /* */ }
}
process.on('exit', () => { if (DA) dayOut(); });
let ctxDay = () => null;
//   ★[T1761] 몸이 바깥길 끝점에 처음 선 틱마다 { k:'arr', id, to, wd, en, fr(econ 날 몫), win(창 · 마감 · 가장자리 중) } · 창이 닫힌 첫 틱 { k:'win', wd, en0(창 안 econ 시계), en1(뒤) }
let ARRF = null; const _arrSeen = new Set(); let _winPrev = false;
global.__t1761arr = function (f) { ARRF = () => { const r = f(); if (!r) return; const win = !!r.win; if (_winPrev && !win) { try { fs.writeSync(out, JSON.stringify({ k: 'win', wd: r.wd, en0: _winPrev.en, en1: r.en, dm: r.dm }) + '\n'); } catch (e) { /* */ } } _winPrev = win ? { en: r.en } : false; for (const a of r.arr) { if (_arrSeen.has(a.id)) continue; _arrSeen.add(a.id); try { fs.writeSync(out, JSON.stringify({ k: 'arr', ...a, wd: r.wd, en: r.en, fr: r.dm ? +(((r.en / r.dm) % 1).toFixed(5)) : null, win: win ? 1 : 0 }) + '\n'); } catch (e) { /* */ } } }; };
global.__t1693day = function (f) { ctxDay = f; };
const HOOK = "if (global.__t1693leg) { if (body._t1182 && body.c && body.c._t707) global.__t1693early(); else { const _v = state.byEcon && body.c && state.byEcon.get(body.c.to), _r = _v && _v._mkt; global.__t1693leg({ id: body.c && body.c.id, to: _v ? (_v.dbId != null ? _v.dbId : _v.name) : null, lu: body.lingerUntil, oa: body.arriveAt, od: body.departAt, x: body._t1182 ? 1 : 0, xz: body._xz ? 1 : 0, rd: _r ? _r.d : null, re: _r ? _r.end : null, rn: _r ? _r.cars.size : 0, s952: body._t952 ? body._t952.at : null }); } }";
const CTX = "() => ({ now: arguments[0], wd: state.world ? state.world.day : null, d0: state.world ? econDayToMs(state.world.day | 0) : null, dm: state.dayMs, en: T1253_CLOCK_FIX ? _t1253Now() : null, nb: state.caravanBodies ? state.caravanBodies.size : 0 })";
//   틱 앞: 앞 부름과의 사이(gap · 몸 시계) · 몸 단계 수 · T1182 몸이 이 틱에 걸을 알갱이 합(gr — `tickCaravanBodies` 의 `_sn` 식 그대로 · 상한 500 ms)
const PRE = "() => { const now = arguments[0], B = state.caravanBodies, hz = (state.warLive && state.warLive.TICK_HZ) || 30, en = T1253_CLOCK_FIX ? _t1253Now() : now, cap = Math.floor(500 / (1000 / hz)); let lgNoP = 0, lgDead = 0, lgT707 = 0, lgEx = []; let kMax = 0, gr = 0, capd = 0, lg = 0, lgPast = 0, ob = 0, ib = 0, endw = 0; if (B) for (const b of B.values()) { if (b.phase === 'linger') { lg++; if (en >= b.lingerUntil) { lgPast++; const pl = state.deps && state.deps.players && state.deps.players.get(b.pid); if (!pl) lgNoP++; else if (pl.hp <= 0) lgDead++; if (b._t1182 && b.c && b.c._t707) lgT707++; if (lgEx.length < 3) lgEx.push({ id: b.c && b.c.id, x: b._t1182 ? 1 : 0, o: b._t1182At, nN: b._t1253N, lu: b.lingerUntil }); } } else if (b.phase === 'inbound') ib++; else ob++; if (b.len - b.prog <= 0.5 && b.phase !== 'linger') endw++; if (T1253_CLOCK_FIX && b._t1182) { const o = b._t1182At ?? en, k = Math.floor(Math.max(0, en - o) * hz / 1000) - (b._t1253N | 0); gr += Math.max(0, Math.min(k, cap)); if (k > cap) capd++; if (k > kMax) kMax = k; } } return { kMax, gap: state._carTickAt != null ? now - state._carTickAt : null, tj: state.tickJobs ? 1 : 0, gr, capd, lg, lgPast, lgNoP, lgDead, lgT707, lgEx, ob, ib, endw }; }";
function xfVill(src) {   // villages.js 글자 고치기(귀 둘 + 날 줄) — 실패면 null
  const a = 'function startReturnLeg(body, now) {', b = /^function tickCaravanBodies\(now\) \{/m;
  if (src.split(a).length !== 2 || !b.test(src)) { console.error('[t1693-ear] 자리 못 찾음'); return null; }
  src = src.replace(a, a + ' ' + HOOK);
  src = src.replace(b, 'function __t1693o_tickCaravanBodies(now) {');
  src += `\ntry { if (typeof _t1698 === 'object') global.__t1693day(() => ({ on: !!T1698_WALK_CARRY, wd: state.world ? state.world.day : null, g: _t1698.gr, d: _t1698.drop, lag: _t1698.lag, bk: _t1698.bkSave, en: T1253_CLOCK_FIX ? _t1253Now() : null })); } catch (e) { /* */ }`;
  src += `\ntry { global.__t1761arr(() => { const B = state.caravanBodies, arr = []; if (B) for (const b of B.values()) { if (b._t1182 && b.phase === 'outbound' && b.len - b.prog <= 0.5 && b.c) { const v = state.byEcon && state.byEcon.get(b.c.to); arr.push({ id: b.c.id, to: v ? (v.dbId != null ? v.dbId : v.name) : null, aa: b.arriveAt }); } } return { arr, wd: state.world ? state.world.day : null, en: T1253_CLOCK_FIX ? _t1253Now() : null, dm: state.dayMs, win: !!(state.tickJobs || state._t731 || state._t1253Edge) }; }); } catch (e) { /* */ }`;
  src += `\nfunction tickCaravanBodies(now) { return global.__t1693tick(__t1693o_tickCaravanBodies, this, arguments, ${CTX}, ${PRE}); }\n`;
  console.error('[t1693-ear] villages.js 귀 둘 붙음');
  return src;
}
global.__t1693xf = xfVill;   // ★[T1721] t1611-probe 와 함께 쓸 때(`T1693_COMPOSE=1`) — 그 귀가 villages.js 를 읽어 이 글자 고치기를 먼저 부른다
const prevJs = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (/[\\/]server[\\/]zone\.js$/.test(filename)) { let z = fs.readFileSync(filename, 'utf8'); const a2 = 'function _ringBuild(qx, qy, ledger, day) {'; if (z.split(a2).length === 2) { z = z.replace(a2, a2 + " if (global.__t1693rb) global.__t1693rb(ledger === undefined, qx + ',' + qy);"); console.error('[t1693-ear] zone.js _ringBuild 귀'); return m._compile(z, filename); } return prevJs(m, filename); }
  if (!/[\\/]server[\\/]villages\.js$/.test(filename) || process.env.T1693_COMPOSE === '1') return prevJs(m, filename);
  const src = xfVill(fs.readFileSync(filename, 'utf8'));
  return src ? m._compile(src, filename) : prevJs(m, filename);
};
