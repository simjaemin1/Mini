// (@regress 없음 — 러너 밖 · T1535 판 계측기 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1535-night-probe.js — 봇 판: 밤에 몰래 거두는 봇 하나 · 낮에 마을 사람 앞에서 거두는 봇 하나 → 흔적 소식이 뜨나 · 며칠 뒤 · 원한 ==========
//   쓰는 법: `NODE_OPTIONS="--require <t745-vclock> --require $PWD/scripts/t1535-night-probe.js" T1535_NIGHT_OUT=<파일.json> T1535_NIGHT_CFG=<설정.json>
//            T577_BODY=1 T1447_PERSON_GRUDGE=1 VILLAGE_MAX=3 node scripts/t577-server-run.js <날> <시드>`(아이 존에서만 돈다 · 가상 시계 · 운영 하루 24분 · 몸 전부)
//   설정 { d0: 몰래 하는 날(그날 밤 · 기본 2) · k: 판 번호(마을 고르기 돌림) · af: 밤으로 볼 누운 몫(기본 0.9 — 판 조건이지 게임 규칙이 아니다)
//          · kind: 밤 봇이 먼저 고를 종류(없으면 아래 차례) · pos: 그 종류 가운데 어느 자리('far' 한가운데에서 가장 먼 것 · 'mid' 가운데 거리 · 'near' 가장 가까운 것 · 기본 'far') }
//   봇 = 존 안의 사람 몸(접속 길과 같은 몸 칸 — `_bodyInto(parseBody({}))` · 사람 문 `handlePlayerInput` 그대로 — `gather` 메시지 · 손잡이 무관 · 영속 0).
//     밤 봇(N) — 그 마을 몸의 반 넘게 침상에 누운 때(`취침`), 그 마을 영토 안 거둘 것(나무 · 덤불 · 약초 · 군락 · 바위) 가운데 깬 몸이 볼 수 없는 것 하나를 거둔다 → 나간다.
//     낮 봇(D) — 다른 마을에서 낮에 깬 몸 곁의 거둘 것 하나를 거둔다 → 나간다(종전 그대로 원한이 서고 흔적은 0 이어야).
//   적는 것: 거둔 때(날 · 날 몫) · 원한(그 마을 해코지 장부) · 표지 · 그 마을 깬 몸이 흔적을 본 때(`SimVillages.t1535Saw` 를 엿듣는다) · 장부 사건 `TRACE` 가 선 날 ·
//     마을 화면 소식 칸(`villageViewNews` — 마을 창이 그리는 그 줄) · 낮 봇 마을의 흔적 줄 0.
//   ⚠읽기만 — 봇 몸 둘을 넣고 빼는 것 말고 세계를 안 바꾼다(봇이 거두는 것은 사람 문 그대로).
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1535_NIGHT_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
require('./lib-port').noCentral();
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const ZF = path.join(ROOT, 'server', 'zone.js'), VF = path.join(ROOT, 'server', 'villages.js');
const OUT = process.env.T1535_NIGHT_OUT;
const CFG = Object.assign({ d0: 2, k: 0, af: 0.9 }, process.env.T1535_NIGHT_CFG ? JSON.parse(fs.readFileSync(process.env.T1535_NIGHT_CFG, 'utf8')) : {});
const rec = { cfg: CFG, seed: process.env.T577_SEED || null, N: null, D: null, saw: [], traces: [], news: {}, afN: [], notes: [], err: null, last: null, log: [] };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
const lg = (s) => { if (rec.log.length < 200) rec.log.push(s); };
let SVm = null;
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) { if (src.indexOf('__t1535n') < 0) src += '\n;module.exports.__t1535n = function () { return state; };\n'; return _c.call(this, src, fn); };
  }
  const r = _p(m, filename);
  if (filename === VF) {
    SVm = m.exports;
    const saw = m.exports.t1535Saw;
    if (typeof saw === 'function') m.exports.t1535Saw = function (vil, o) { try { rec.saw.push({ vid: vil && vil.dbId, kind: o && o.kind, nm: o && o.nm, t: Date.now(), day: (m.exports.__t1535n().world || {}).day, d0: o && o.d0 }); } catch (e) {} return saw.apply(this, arguments); };
    const g = m.exports.onGameTick; let lastDay = -1;
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const st = m.exports.__t1535n(), d = (st.world && st.world.day) | 0;
        if (d !== lastDay) { lastDay = d; dayTurn(st, d); }
        tick(st, d);
      } catch (e) { rec.err = String(e && e.stack).slice(0, 900); save(); }
      return out;
    };
  }
  return r;
};
let H = null;
const Hz = () => H || (H = require.cache[ZF] && require.cache[ZF].exports && require.cache[ZF].exports.__testBind ? require.cache[ZF].exports.__testBind() : null);
const SZ = 32;
const KIND_ORDER = ['tree', 'sapling', 'berry_bush', 'herb', 'mushroom_patch', 'greens_patch', 'beehive', 'wild_vine', 'rock'];
function bodiesOf(st, vil) { const P = st.deps.players, out = []; for (const pid of vil.npcPids || []) { const p = P.get(pid); if (p && p.hp > 0) out.push(p); } return out; }
function abedFrac(st, vil) { const B = bodiesOf(st, vil); if (!B.length) return 0; let n = 0; for (const p of B) if (p._lifeAct === '취침' || p._lifeAct === '요양') n++; return n / B.length; }
//   영토 안 거둘 것 — 씨 개체(색인 정본) · 깨어 있는 DB 개체 · 종류 차례 → 마을 한가운데에서 먼 것부터(결정론)
function candidates(st, vil) {
  const Z = Hz(), out = [];
  let gd = null; try { gd = Z.gameDayNow(); } catch (e) {}
  for (const k of vil._terrSet) {
    const i = k.indexOf(','), x = +k.slice(0, i), y = +k.slice(i + 1);
    let a = []; try { a = Z._idxAtCell(x, y, false, gd); } catch (e) { a = []; }
    for (const e of a) if (KIND_ORDER.includes(e.type) && e.hp > 0) out.push({ type: e.type, seedKey: e.seedKey, id: e.id, x: e.x, y: e.y, d: Math.hypot(x - vil.ccx, y - vil.ccy) });
  }
  out.sort((a, b) => (KIND_ORDER.indexOf(a.type) - KIND_ORDER.indexOf(b.type)) || (b.d - a.d) || (a.x - b.x) || (a.y - b.y));
  return out;
}
function mkBot(tag, x, y) {
  const Z = Hz(), now = Date.now();
  const ws = { readyState: 1, send: (s) => { try { const m = JSON.parse(s); if (m.type === 'notice' && rec.notes.length < 300) rec.notes.push({ to: tag, t: m.text, day: (SVm.__t1535n().world || {}).day }); } catch (e) {} }, close() {}, terminate() {}, ping() {}, on() {} };
  const b = Object.assign({ pid: 'p_t1535' + tag, playerId: 'bot_t1535_' + tag + '_' + (rec.seed || '0'), ws, name: '봇' + tag, color: '#777777', x, y, vx: 0, vy: 0, inventory: {}, tools: {} },
    Z._bodyInto({}, Z.parseBody({}), null),
    { hunger: 100, thirst: 100, vp: 0, persistent: false, tribeId: null, tribeName: null, pvpEnabled: false, floor: 0, _homeZone: null, _homeX: null, _homeY: null, lastAttackAt: 0, lastDamagedAt: 0, handingOff: false, lastSeen: now, _arrivedAt: now });
  if (b.hp == null) b.hp = 100;
  b.toolItems = (b.toolItems || []).concat([{ id: 'tl_ax_' + tag, type: 'axe', d: 999, max: 999 }, { id: 'tl_pk_' + tag, type: 'pickaxe', d: 999, max: 999 }]);
  return b;
}
const T = {};   // 시험 상태: N · D → { st: 'wait'|'place'|'act'|'out'|'done', vid, bot, cand, … }
function pickVils(st) {
  const vs = (st.villages || []).filter((v) => v.econ && v._terrSet && v._terrSet.size && (v.npcPids || []).length);
  if (vs.length < 2) return null;
  const order = vs.map((v) => ({ v, c: candidates(st, v).length })).filter((o) => o.c > 0);
  if (order.length < 2) return null;
  const i = (CFG.k | 0) % order.length, j = (i + 1) % order.length;
  return { N: order[i].v, D: order[j].v, counts: order.map((o) => [o.v.name, o.c]) };
}
function dayTurn(st, d) {
  rec.last = d;
  { const Z = Hz(); if (Z && Z._t1535Z) rec.z = Object.assign({ marks: Z._t1535M.size, bodies: Z.players.size }, Z._t1535Z); }   // 흔적 문 세기(훑기 CPU µs · 본 수 …)
  //   흔적 줄 — 장부 사건 · 마을 화면 소식 칸(그 마을 · 낮 봇 마을)
  if (st.ledger && (T.N || T.D)) {
    for (const k of ['N', 'D']) {
      const t = T[k]; if (!t) continue;
      const ring = st.ledger.ringOf ? st.ledger.ringOf(t.vid) : [];
      for (const ev of ring) if (ev.type === 'TRACE' && !rec.traces.some((x) => x.vid === ev.vid && x.day === ev.day && x.item === ev.item)) rec.traces.push({ trial: k, vid: ev.vid, day: ev.day, item: ev.item, mag: ev.mag, brief: require(path.join(ROOT, 'server', 'events')).briefLine(ev) });
      newsLook(t, k, d, 'day');
    }
  }
  save();
}
//   마을 화면 소식 칸(마을 창이 그리는 그 줄 · 여덟 줄) — 제 마을 흔적 줄(`from` 없음)과 들려온 흔적 줄(`from` 있음)을 가른다 · 처음 보인 때 · 보인 표본 수
function newsLook(t, k, d, why) {
  let rows = []; try { rows = SVm.villageViewNews(t.vid) || []; } catch (e) { rows = []; }
  const own = rows.filter((r) => r.type === 'TRACE' && !r.from), heard = rows.filter((r) => r.type === 'TRACE' && r.from);
  const V = rec.news[k] || (rec.news[k] = { samples: 0, ownSeen: 0, heardSeen: 0, first: null, firstHeard: null, lines: [] });
  V.samples++; if (own.length) V.ownSeen++; if (heard.length) V.heardSeen++;
  if (own.length && !V.first) V.first = { day: d, t: Date.now(), why, rows: own.map((r) => ({ line: r.line, day: r.day, heard: r.heard })), n: rows.length };
  if (heard.length && !V.firstHeard) V.firstHeard = { day: d, t: Date.now(), rows: heard.map((r) => ({ line: r.line, day: r.day, heard: r.heard, from: r.from })) };
  for (const r of own) if (!V.lines.includes(r.line)) V.lines.push(r.line);
  //   장부에는 선 흔적 줄이 소식 칸(여덟 줄)에 없을 때 — 그 칸을 한 번 찍는다(무엇이 칸을 채웠나)
  if (!own.length && !V.miss && rec.traces.some((x) => x.trial === k && x.vid === t.vid && x.day <= d)) V.miss = { day: d, why, rows: rows.map((r) => [r.type, r.day, r.heard, r.from || null, r.line]) };
}
function place(st, t, cand) {
  const Z = Hz();
  t.cand = cand; t.bot = mkBot(t.tag, cand.x + 18, cand.y);
  Z.players.set(t.bot.pid, t.bot);
  t.st = 'place'; t.placedAt = Date.now(); t.ticks = 0;
}
function act(st, t) {
  const Z = Hz(), c = t.cand;
  t.ticks++;
  //   지금 선 개체(활성 청크 — 봇이 서면 청크가 켜진다)
  const live = [...Z.resources.values()].find((r) => (c.seedKey ? r.seedKey === c.seedKey : r.id === c.id));
  const led = c.seedKey ? Z.harvestedSeeds.get(c.seedKey) : undefined;
  if (!live || Number.isFinite(led) && led >= (t.day0 || 0)) {   // 다 거뒀다(벤 장부) — 또는 사라졌다
    t.done = { ticks: t.ticks, led: Number.isFinite(led) ? led : null, live: !!live };
    return true;
  }
  t.bot.equipped = live.type === 'rock' ? 'tl_pk_' + t.tag : (live.type === 'tree' || live.type === 'sapling') ? 'tl_ax_' + t.tag : null;
  if (Math.hypot(live.x - t.bot.x, live.y - t.bot.y) > 40) { t.bot.x = live.x + 18; t.bot.y = live.y; }
  Z.handlePlayerInput(t.bot, JSON.stringify({ type: 'gather', resId: live.id }));
  return t.ticks > 600;   // 스무 초(가상) 넘게 못 거두면 그만
}
let _hr = null;
function tick(st, d) {
  if (d < CFG.d0) return;
  const Z = Hz(); if (!Z) return;
  { const hr = Math.floor(Date.now() / ((st.dayMs || 1440000) / 24)); if (hr !== _hr) { _hr = hr; for (const k of ['N', 'D']) if (T[k] && T[k].st === 'done') newsLook(T[k], k, d, 'hour'); } }   // 게임 한 시간마다 소식 칸을 본다
  if (!T.N && !T.D) {
    const P = pickVils(st); if (!P) { if (!rec.noPick) { rec.noPick = d; lg('거둘 것이 있는 마을 둘이 없다'); save(); } return; }
    T.N = { tag: 'N', vid: P.N.dbId, name: P.N.name, st: 'wait' }; T.D = { tag: 'D', vid: P.D.dbId, name: P.D.name, st: 'wait' };
    rec.pick = { N: P.N.name, D: P.D.name, counts: P.counts, day: d };
  }
  const G = Z.Grudge;
  for (const k of ['N', 'D']) {
    const t = T[k]; if (!t || t.st === 'done') continue;
    const vil = st.byDbId.get(t.vid); if (!vil) { t.st = 'done'; t.err = '마을 없음'; continue; }
    if (t.st === 'wait') {
      const af = abedFrac(st, vil);
      if (k === 'N') { const hr = Math.floor(Date.now() / ((st.dayMs || 1440000) / 24)); if (hr !== t.hr) { t.hr = hr; if (rec.afN.length < 200) rec.afN.push([d, +af.toFixed(3)]); } }
      if (k === 'N' && af < CFG.af) continue;                  // 밤 — 거의 다 침상에(판 조건)
      if (k === 'D' && (af > 0 || d < CFG.d0)) continue;       // 낮 — 아무도 안 누웠다
      const cs = candidates(st, vil);
      let pick = null;
      if (k === 'N' && CFG.kind) {   // 판 조건 — 고른 종류 · 자리(못 보는 것 가운데)
        const ok = cs.filter((c) => c.type === CFG.kind && !Z._t1447Witness(t.vid, c.x, c.y, true));
        if (ok.length) { ok.sort((a, b) => (b.d - a.d) || (a.x - b.x) || (a.y - b.y)); pick = CFG.pos === 'near' ? ok[ok.length - 1] : CFG.pos === 'mid' ? ok[Math.floor(ok.length / 2)] : ok[0]; }
        else if (!t.noKind) { t.noKind = CFG.kind; lg(`N ${vil.name} — ${CFG.kind} 없음 · 기본 차례`); }
      }
      if (!pick) for (const c of cs) { const seen = Z._t1447Witness(t.vid, c.x, c.y, true); if (k === 'N' ? !seen : seen) { pick = c; break; } }
      if (!pick) continue;
      t.day0 = d; t.t0 = Date.now(); t.abed = +af.toFixed(3); t.harm0 = G.harmOf(vil.econ, 'bot_t1535_' + k + '_' + (rec.seed || '0'));
      place(st, t, pick);
      lg(`${k} ${vil.name} 날 ${d} 누운 몫 ${t.abed} · ${pick.type} @(${Math.floor(pick.x / SZ)},${Math.floor(pick.y / SZ)}) 한가운데에서 ${pick.d.toFixed(1)}칸`);
      continue;
    }
    if (t.st === 'place') { if (Date.now() - t.placedAt >= 200) t.st = 'act'; continue; }   // 청크가 켜지고 쿼드트리에 실리도록 몇 틱(가상 200ms)
    if (t.st === 'act') {
      if (!act(st, t)) continue;
      const pidB = t.bot.playerId;
      t.harm = G.harmOf(vil.econ, pidB) - (t.harm0 || 0); t.note = !!G.noteOf(vil.econ, pidB);
      t.mark = Z._t1535M.has('s:' + (t.cand.seedKey || '')) || Z._t1535M.has('r:' + (t.cand.id || ''));
      t.tDone = Date.now(); t.dayDone = d;
      t.seenLine = rec.notes.some((n) => n.to === k && /보았습니다/.test(n.t));
      Z.players.delete(t.bot.pid);   // 나간다
      t.st = 'done';
      lg(`${k} 거둠 끝 날 ${d} · 원한 ${t.harm} · 표지 ${t.mark} · 본 사람 줄 ${t.seenLine}`);
      rec[k] = Object.assign({}, t, { bot: undefined, cand: t.cand });
      save();
    }
  }
  //   본 때 — 밤 봇 흔적
  if (T.N && T.N.st === 'done' && rec.N && rec.N.mark && !rec.N.seenAt) {
    const s = rec.saw.find((x) => x.vid === T.N.vid && x.t >= (T.N.tDone || 0));
    if (s) { rec.N.seenAt = s; rec.N.seenDays = +((s.t - T.N.t0) / (st.dayMs || 1440000)).toFixed(3); save(); }
  }
}
process.on('exit', save);
