// T2154 관찰기(obs41 + T2154 현장 · 영토 안 나무 · 채집물 수 · 집 덧) — T2141 관찰기(읽기만 · 커밋 안 함 · 제품 파일 0) — 메모리 안 글자 덧으로 `_t1422Side`(쉬러 가기 전 문)의 갈래별 문 상태를 잡는다.
//   ① 컴파일 훅: villages.js 안 `_t1422Side` 를 감싸 결과를 받고(`__t2141O`), 문 몸통 앞에서 갈래 다섯의 문 값을 그대로 다시 읽는다(`__t2141G` · 같은 함수 · 같은 차례).
//   ② 날이 바뀔 때 한 줄: 쉬는 몸(그날 문을 한 번이라도 물은 몸) · 물음 · 고른 것 · 갈래별 처음 막은 문(물음마다 · 몸-날 첫 물음마다) · 마을별 모자람과 문.
const fs = require('fs'); const Module = require('module'); const OUT = process.env.LIVE_OUT;
const isZone = /zone\.js$/.test(String(process.argv[1] || ''));
if (OUT && isZone && require('worker_threads').isMainThread) {
  const A = 'function _t1422Side(vil, npc, now, why) {\n';
  const A2 = 'function _t1422Side(vil, npc, now, why) { const __r = _t1422SideX(vil, npc, now, why); if (global.__t2141O) global.__t2141O(vil, npc, now, why, __r); return __r; }\nfunction _t1422SideX(vil, npc, now, why) {\n';
  const B = '  const go = (t, lab) => { if (_T1444)';
  const B2 = `  if (global.__t2141G) try { const _sd2 = state.dayMs ? (T731_ON ? _ledgerDay(vil, now) : gameDayOf(now)) : 0, _ss2 = _lifeJobSites(vil, _sd2); const N2 = (e.npcs && e.npcs.length) || 1;
    const fe2 = E.totalFoodEquivalent(e), nd2 = E.t1374NeedDays(e, (e._world && e._world.day) | 0);
    global.__t2141G(vil, npc, {
      kT: _t1422Kind('terr'), kB: _t1422Kind('build'), kF: _t1422Kind('food'), kW: _t1422Kind('wood'),
      farm: !!vil._farmSet, crew: !!(T1451_CREW_FREE || vil._clearCrew < LIFE_CREW), pot: !!vil._potSet,
      rich: !!(vil._farmSet && E.t1260FoodOf(e) > e.npcs.length * 120), need: !!(vil._farmSet && (T1294_LIFE_MEMO ? _t1294NeedClear(vil, now) : _lifeNeedClear(vil))),
      fallow: !!(vil._farmSet && _t2130Fallow(vil, now)),
      site: !!vil._site, b400: !!E.T400_BUILD_ACT, psite: !!vil._psite,
      w1207: vil._t1207Wait ? String(vil._t1207Wait.why) : '-',
      sF: !!(_ss2 && _ss2.forager && _ss2.forager.length) || (typeof T2154_SIDE_SITES !== 'undefined' && T2154_SIDE_SITES && _t2154Sites(vil, 'forager', _sd2).length > 0), sW: !!(_ss2 && _ss2.lumberjack && _ss2.lumberjack.length) || (T1451_SITES && E.woodActOn(e)) || (typeof T2154_SIDE_SITES !== 'undefined' && T2154_SIDE_SITES && _t2154Sites(vil, 'lumberjack', _sd2).length > 0),
      fe: fe2, nd: nd2, N: N2, fShort: fe2 < N2 * nd2, ws: E.woodSpare(e), vF: E.t1422SideVal(e, 'forager'), vW: E.t1422SideVal(e, 'lumberjack') });
  } catch (_e) { global.__t2141Err = (global.__t2141Err | 0) + 1; if (global.__t2141Err < 4) console.log('[t2141 G err]', _e && _e.message); }
`;
  let hooked = 0;
  const oc = Module.prototype._compile;
  Module.prototype._compile = function (src, fn) {
    if (/[\\/]server[\\/]villages\.js$/.test(fn) && src.indexOf(A) >= 0 && src.indexOf(B) >= 0) {
      src = src.replace(A, A2).replace(B, B2 + B); hooked++;
      const X = '  T1422_SIDE_WORK, t1422Stat, '; if (src.indexOf(X) >= 0) { src = src.replace(X, '  __t2154x: { capBound: (v) => _terrCapBound(v), ring: (v) => _t398Cells(v).xy },\n' + X); hooked += 10; }
      fs.appendFileSync(OUT, JSON.stringify({ hook: fn, hooked }) + '\n');
    }
    return oc.call(this, src, fn);
  };
  // ── 모음 ──
  let bid = 0; const ID = new WeakMap(); const idOf = (o) => { let x = ID.get(o); if (x == null) { x = ++bid; ID.set(o, x); } return x; };
  let cur = null; const fresh = () => ({ ask: 0, body: new Map(), why: {}, out: {}, firstAsk: {}, firstBody: {}, vil: {} });
  let D = fresh(); let lastG = null;
  // 갈래별 처음 막은 문(코드 차례 그대로)
  const fail = (g) => ({
    clear: !g.kT ? '끔' : !g.farm ? '밭 칸 없음' : !g.crew ? '개간 크루 둘 참' : !g.pot ? '논 존닝 없음' : g.rich ? '곳간 120날치 넘음' : !g.need ? '밭 목표 참(사람×12)' : g.fallow ? '묵은 칸 있음' : '열림',
    build: !g.kB ? '끔' : (g.site && !g.b400) || g.psite ? '열림' : g.site && g.b400 ? '집터는 T400 크루 몫' : '짓다 만 집터 없음',
    terr2: !g.kT ? '끔' : g.w1207 === 'body' ? '열림' : '영토 일괄이 몸 안 기다림(' + g.w1207 + ')',
    food: !g.kF ? '끔' : !g.sF ? '채집 현장 없음' : !g.fShort ? '곳간 ≥ 사람×필요날' : !(g.vF > 0) ? '값 0' : '열림',
    wood: !g.kW ? '끔' : !g.sW ? '나무 현장 없음' : !(g.ws <= 0) ? '나무 잉여 > 0' : !(g.vW > 0) ? '값 0' : '열림' });
  const bump = (o, k, n) => { o[k] = (o[k] || 0) + (n || 1); };
  global.__t2141G = (vil, npc, g) => { lastG = { vil, npc, g }; };
  global.__t2141O = (vil, npc, now, why, r) => {
    if (!lastG || lastG.npc !== npc) { // 앞 문(오늘 곁일 이미 함)에서 돌아온 물음 — 문 몸통 앞
      bump(D.out, r ? '?참' : '오늘 곁일 마침'); return; }
    const g = lastG.g; lastG = null; D.ask++; bump(D.why, why);
    let kind = 'rest'; if (r) { const J = npc._t1422J; kind = (J && J.day === npc._hd) ? (J.j === 'forager' ? 'food' : 'wood') : (npc._lifeTask && npc._lifeTask.k) || 'terr2'; }
    bump(D.out, kind);
    const f = fail(g); for (const k in f) { D.firstAsk[k] = D.firstAsk[k] || {}; bump(D.firstAsk[k], f[k]); }
    const id = idOf(npc), vn = vil.name || vil.id; let b = D.body.get(id);
    if (!b) { b = { v: vn, n: 0, got: '' }; D.body.set(id, b); for (const k in f) { D.firstBody[k] = D.firstBody[k] || {}; bump(D.firstBody[k], f[k]); }
      const V = D.vil[vn] || (D.vil[vn] = { idle: 0, ask: 0, got: {}, g: null, f: null }); V.idle++; if (!V.g) { V.g = { rich: g.rich, need: g.need, fallow: g.fallow, crew: g.crew, site: g.site, psite: g.psite, w1207: g.w1207, sF: g.sF, sW: g.sW, fShort: g.fShort, ws: Math.round(g.ws), nd: Math.round(g.nd), fe: Math.round(g.fe), N: g.N }; V.f = f; } }
    b.n++; const V = D.vil[vn]; V.ask++; if (kind !== 'rest') bump(V.got, kind);
  };
  const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
  let VV = null, E = null, lastD = -1;
  setInterval(() => {
    if (!VV) VV = find(/[\\/]server[\\/]villages\.js$/); if (!E) E = find(/[\\/]sim[\\/]economy-sim\.js$/);
    if (!VV || !E || !VV.__t1551) return; const st = VV.__t1551.st(); if (!st || !st.ready || !st.world) return;
    const d = st.world.day | 0; if (d === lastD) return; const prevD = lastD; lastD = d;
    let pop = 0, fd = 0; const vrow = {};
    for (const v of st.world.villages) { const n = (v.npcs || []).length; pop += n; fd += v._fdDeadTot | 0;
      const s = v.storage || {}; const tools = (s.tool || 0) + (s.bronze_tool || 0) + (s.iron_tool || 0); const fe = E.totalFoodEquivalent(v);
      vrow[v.name || v.id] = { N: n, housing: Math.round((v.housing || 0) * 10) / 10, fdays: n ? Math.round(fe / n * 10) / 10 : 0, tools: Math.round(tools * 10) / 10, fuelCov: typeof v._fuelCov === 'number' ? Math.round(v._fuelCov * 1000) / 1000 : null, wood: Math.round(s.wood || 0), jobs: v.counts ? Object.assign({}, v.counts) : null }; }
    let T = null; try { T = VV.t1422Stat(); } catch (e) {}
    let T54 = null; try { T54 = VV.t2154Stat ? VV.t2154Stat() : null; } catch (e) {}
    const deps = st.deps || {}; let trees = 0, groves = 0; const house = {}, ringT = {};
    for (const x of (st.villages || [])) { const e = x.econ; if (!e) continue; const N = (e.npcs || []).length;
      if (deps.t325TreesAtCell && deps.t347GrovesAtCell && x._terrSet) for (const k of x._terrSet) { const i = k.indexOf(','), cx = +k.slice(0, i), cy = +k.slice(i + 1); try { const a = deps.t325TreesAtCell(cx, cy); if (a) trees += a.length; const b = deps.t347GrovesAtCell(cx, cy); if (b) groves += b.length; } catch (er) {} }
      if (deps.t325TreesAtCell && VV.__t2154x && VV.__t2154x.ring) { try { const xy = VV.__t2154x.ring(x); let rt = 0; for (let i = 0; i < xy.length; i += 2) { if (xy[i] < 0 || xy[i + 1] < 0) continue; const a = deps.t325TreesAtCell(xy[i], xy[i + 1]); if (a) rt += a.length; } ringT[x.name || x.id] = rt; } catch (er) { ringT[x.name || x.id] = -1; } }
      if (N && (e.housing || 0) < N) { let cap = null; try { cap = VV.__t2154x ? !!VV.__t2154x.capBound(x) : null; } catch (er) {} const s0 = e.storage || {};
        house[x.name || x.id] = { N, housing: Math.round((e.housing || 0) * 10) / 10, crew: x._buildCrew | 0, site: x._site ? (x._site.stage || 1) : 0, psite: x._psite ? 1 : 0, miss: x._siteMissDay == null ? null : x._siteMissDay, cap, wood: Math.round(s0.wood || 0), stone: Math.round(s0.stone || 0), woodSpare: Math.round(E.woodSpare(e)), houses: (x._houseCells || []).length, t4c: (x._t400Crew || []).length, t4: x._t400Dbg ? { c: x._t400Dbg.crew, tr: x._t400Dbg.trips, tk: x._t400Dbg.took, adv: x._t400Dbg.adv, st: x._t400Dbg.stall } : null, stg: x._site ? (x._site.stage | 0) : null }; } }
    const bodies = D.body.size; let asksPerBody = 0; for (const b of D.body.values()) asksPerBody += b.n;
    const o = { up: Math.round(process.uptime()), d, closedDay: prevD, pop, fd, idleBodies: bodies, ask: D.ask, why: D.why, out: D.out, firstAsk: D.firstAsk, firstBody: D.firstBody, t2154: T54, trees, groves, house, ringT, t1422ms: T ? T.ms : null, t1422: T ? { ask: T.ask, rest: T.rest, build: T.build, clear: T.clear, terr: T.terr, food: T.food, wood: T.wood } : null, gErr: global.__t2141Err | 0, vil: D.vil, vrow };
    fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); D = fresh();
  }, 2000);
}
