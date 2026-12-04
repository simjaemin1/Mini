// (@regress 없음 — 러너 밖 · T1603 판 계측기 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1603-vbots.cjs — 가상 시계 판(t1294 · T745)에 **존 안 가짜 소켓 봇**을 붙인다 — 사람이 붙은 판을 바이트로 견주려고 ==========
//   쓰는 법: T1294_PRELOAD=$PWD/scripts/t1603-vbots.cjs T1603_BOTS=20 T1603_OUT=<폴더> [T1498_AWAKE=3] node scripts/t1294/run.cjs <출력> 4
//   ★왜 존 안인가: 진짜 ws 봇(`t1498-bots.cjs`)은 실제 시간에 붙어 가상 시계 판과 어긋난다(끔 ↔ 끔도 갈린다). 여기 봇은 **가상 타이머로만** 말하고
//     (`ws.emit('message')`) · 받은 것은 가짜 소켓의 `send` 가 적는다 ⇒ 같은 트리 · 같은 시드면 받은 묶음이 바이트까지 같아야 한다.
//   ★들어오기: `wss.emit('connection', 가짜 소켓, 가짜 req)` — 종전 접속 길 그대로(central 손님 인증 · 복원 · welcome). 인증은 central 과 실제 I/O 라
//     그동안 **가상 시계 줄을 막는다**(`__t745Ctl.setGate` — `ws.__ready` 가 서거나 닫힐 때까지 V 흐름 0) ⇒ 들어온 틱이 판마다 같다.
//   ★central 이 주는 손님 id(`anon_` + 12) · 열쇠(64 hex)는 판마다 다른 난수다 — 적을 때 처음 본 차례의 이름(`anon#k` · `TOK`)으로 바꾼다.
//   ★계획(가상 분 · 하루 = 24분 — run.cjs 의 VILLAGE_DAY_MS): 0~10 봇 0 · 10~15 봇 하나(S — 0 → 1 → 0) · 18 봇 스물 들어옴(몰림 10 = 회관 0 둘레 ·
//     흩어짐 10 = 회관 (i×5) · 그 가운데 19 번은 회관 3 의 서쪽 밖에서 걸어 들어감) · 40 봇 5 · 15 끊음 → 46 같은 열쇠로 다시 · 60 봇 10 이 먼 회관으로 떠남 ·
//     96(= 4날 첫머리 · 스물이 3날 넘게 붙음) 모두 끊음 → 끝까지 봇 0. 봇은 5초마다 ping(클라 꼴). 봇마다 6초 한 바퀴(4초 걷고 2초 섬 · 방향 돎) · 45초마다 캐기 · 50초마다 짐 하나 내려놓고 3초 뒤 가장 가까운 바닥 것 줍기 ·
//     120초마다 회관 200px 안이면 짐을 곳간에(`village_deposit` 품목마다 1).
//   적는 것(`T1603_OUT`): `win.jsonl` — 10초(가상)마다 봇마다 {v, b, n, bytes, h(누적 sha1 앞 16), ty(그 창의 종류별 수)} + 깬 몸 줄 셈(값 ≥ 1) ·
//     `saves.jsonl` — 봇이 떠날 때 저장이 실을 patch(`_savePatch` · 이름 바꿈 · 키 차례 고정 — central 없는 판이라 실제 저장은 안 일어난다) · `sum.json`(끝) — 틱 실시간(봇 0 · 봇 있음 · 평균 · p50 · p99) ·
//     방송 바이트/초 · 저장 한 번 실시간 · 봇별 끝 해시 · 막힘 문 시한 넘김 수(0 이어야 결정론).
//   `T1603_DUMP=<가상 초 a>-<b>` 이면 그 창의 받은 묶음 전문을 `dump.jsonl` 에(첫 갈림 찾기).
'use strict';
const N = Math.max(0, parseInt(process.env.T1603_BOTS || '0', 10) || 0), OUT = process.env.T1603_OUT;
if (!N || !OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '') || !process.env.T577_SEED) return;
const fs = require('fs'), path = require('path'), crypto = require('crypto'), Module = require('module');
fs.mkdirSync(OUT, { recursive: true });
const _hrb = process.hrtime.bigint;
// ★Math.random 을 시드로 묶는다(이 존 프로세스만 · 모든 팔 같게) — central 이 없는 판(`CENTRAL_URL` 죽은 문)이라 손님은 1회용 신원(`anon_` + Math.random)이고
//   그 id · 이름이 받은 묶음에 실린다. 세계 쪽은 이미 시드 난수라 판에 따라 달라질 것은 이 자리뿐이다(끔 ↔ 끔 대조 판이 그것을 본다).
{ let a = (parseInt(process.env.T577_SEED, 10) || 1) >>> 0; Math.random = function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }   // 가상 시계(뒤에 실린다)가 바꾸기 전 — 실제 시간
const R = globalThis.__T1603 = { hr: () => Number(_hrb()), N, OUT, ticks: { 0: [], 1: [] }, saveNs: [], dump: null };
{ const m = /^(\d+)-(\d+)$/.exec(process.env.T1603_DUMP || ''); if (m) R.dump = [+m[1], +m[2]]; }
// 틱 감싸기 — 같은 함수를 부른다(인수 0 · this 없음). 봇 0 / 봇 있음 둘로 실시간 ns 를 모은다.
R.TW = (fn) => function () { const a = _hrb(); try { return fn(); } finally { const d = Number(_hrb() - a); (R.live > 0 ? R.ticks[1] : R.ticks[0]).push(d); } };
globalThis.__T1603TW = R.TW;
const ZP = path.join('server', 'zone.js'), _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (filename.endsWith(ZP) && content.indexOf('let _npcCursor = null;') >= 0) {
    const i0 = content.indexOf('const TICK_MS = 1000 / TICK_HZ;'), i1 = content.indexOf('setInterval(() => {', i0), i2 = content.indexOf('\n}, TICK_MS);', i1);
    if (i0 < 0 || i1 < 0 || i2 < 0 || i1 - i0 > 8000) throw new Error('[T1603] 틱 자리를 못 찾음');
    content = content.slice(0, i1) + 'setInterval(globalThis.__T1603TW(() => {' + content.slice(i1 + 19, i2) + '\n}), TICK_MS);' + content.slice(i2 + 13);
    content += '\n;(' + DRIVER.toString() + ')();\n';
  }
  return _c.call(this, content, filename);
};

// ── 존 글자 안에서 도는 몸통(존 지역 변수를 이름으로 읽는다) ─────────────────────────────
function DRIVER() {   // [T1603 봇 · 계측기가 박았다 · 제품엔 없다]
  const R = globalThis.__T1603, fs = require('fs'), path = require('path'), crypto = require('crypto'), EE = require('events');
  const CT = globalThis.__t745Ctl; if (!CT) { console.log('[T1603] 가상 시계 없음 — 봇 안 띄움'); return; }
  const WIN = path.join(R.OUT, 'win.jsonl'), SAV = path.join(R.OUT, 'saves.jsonl'), DMP = path.join(R.OUT, 'dump.jsonl');
  for (const f of [WIN, SAV, DMP]) try { fs.writeFileSync(f, ''); } catch (e) {}
  // 이름 바꾸기 — 처음 본 차례(판마다 같은 차례면 같은 이름)
  const IDS = new Map(); const nm = (s) => { let k = IDS.get(s); if (!k) IDS.set(s, k = 'anon#' + IDS.size); return k; };
  const norm = (s) => (s.indexOf('anon_') < 0 && s.indexOf('uest') < 0) ? s
    : s.replace(/anon_[A-Za-z0-9_-]{12}/g, nm).replace(/("guestToken":")[0-9a-f]{64}"/g, '$1TOK"').replace(/(guest_token=)[0-9a-f]{64}/g, '$1TOK');
  const sortK = (o) => Array.isArray(o) ? o.map(sortK) : (o && typeof o === 'object') ? Object.keys(o).sort().reduce((a, k) => (a[k] = sortK(o[k]), a), {}) : o;
  const SH = crypto.createHash('sha1'); let saveN = 0; const lastSave = {};
  let pending = 0, gateTO = 0, T0 = null; const vs = () => Math.floor((CT.V() - T0) / 1000);
  CT.setGate(() => pending === 0);
  const B = [];   // 봇 상태
  R.live = 0;
  function mkBot(i, label) { return { i, label, ws: null, h: crypto.createHash('sha1'), n: 0, bytes: 0, ty: {}, wb: 0, tok: null, pid: null, k: i % 4, home: null, on: false }; }
  function fakeWs(b) {
    const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
    ws.send = (data, o, cb) => {
      if (ws.readyState !== 1) return;
      let s = typeof data === 'string' ? data : Buffer.isBuffer(data) ? data.toString('latin1') : String(data);
      s = norm(s);
      b.h.update(s); b.n++; b.bytes += s.length; b.wb += s.length;
      const m = /^\{"type":"([^"]+)"/.exec(s); const t = m ? m[1] : (s[0] === '{' ? '?' : 'bin'); b.ty[t] = (b.ty[t] || 0) + 1;
      if (R.dump && T0 != null) { const v = vs(); if (v >= R.dump[0] && v <= R.dump[1]) try { fs.appendFileSync(DMP, JSON.stringify({ v: (CT.V() - T0), b: b.label, s }) + '\n'); } catch (e) {} }
      if (typeof o === 'function') o(); else if (typeof cb === 'function') cb();
    };
    // 날 것의 열쇠는 이름 바꾸기 전에 잡는다(다시 붙을 때 씀)
    const _s = ws.send; ws.send = (data, o, cb) => { if (typeof data === 'string' && data.indexOf('"guestToken":"') >= 0) { const m = /"guestToken":"([0-9a-f]{64})"/.exec(data); if (m) b.tok = m[1]; } return _s(data, o, cb); };
    ws.close = (code) => { if (ws.readyState >= 2) return; ws.readyState = 3; ws.emit('close', code || 1000, Buffer.from('')); };
    ws.terminate = () => ws.close(1006); ws.ping = () => {}; ws.pong = () => {};
    return ws;
  }
  function join(b) {
    const ws = b.ws = fakeWs(b), q = b.tok ? `guest_token=${b.tok}&` : '';
    const req = { url: `/?${q}username=&name=${encodeURIComponent(b.label)}&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't1603' }, socket: ws._socket, method: 'GET' };
    pending++; const t0 = CT.rt.Date.now();
    let done = false; const fin = (why) => { if (done) return; done = true; pending--; if (why === 'to') gateTO++; CT.resume(); };
    ws.on('close', () => fin('close'));
    const poll = () => { if (done) return; if (ws.__ready) return fin('ready'); if (CT.rt.Date.now() - t0 > 15000) { console.log(`[T1603] 들어오기 시한 넘김 ${b.label}`); return fin('to'); } CT.rt.setTimeout(poll, 2); };
    wss.emit('connection', ws, req);
    poll();
    b.on = true; R.live++;
  }
  // 저장 행 — central 이 없는 판이라 손님 몸은 실제로 저장되지 않는다(`canPersist` 거짓). 그래서 저장이 실을 patch(`_savePatch`)를 직접 짓고 적는다 —
  //   창마다(10초) · 떠나기 직전(= 닫힐 때 저장의 행). 짓는 실시간이 "저장 한 번 ms". `_saveVer` 올림은 되돌린다(몸 버전 칸 무접촉).
  function probe(b, why) { const p = me(b); if (!p) return; const sv = p._saveVer, a = R.hr(); let pt; try { pt = _savePatch(p, {}); } catch (e) { pt = { err: String(e && e.message) }; } R.saveNs.push(R.hr() - a); p._saveVer = sv;
    const s = norm(JSON.stringify(sortK(pt))); SH.update(s); saveN++; lastSave[b.label] = s; if (why === 'leave') try { fs.appendFileSync(SAV, JSON.stringify({ v: CT.V() - T0, b: b.label, s }) + '\n'); } catch (e) {} }
  function leave(b) { if (!b.on) return; probe(b, 'leave'); b.on = false; R.live--; try { b.ws.close(1000); } catch (e) {} }
  const say = (b, m) => { if (b.on && b.ws.readyState === 1) b.ws.emit('message', Buffer.from(JSON.stringify(m)), false); };
  const me = (b) => { if (b.pid) { const p = players.get(b.pid); if (p && p.ws === b.ws) return p; } for (const [pid, p] of players) if (p && p.ws === b.ws) { b.pid = pid; return p; } return null; };
  let VS = null;   // 마을 자리(시작 화면과 같은 목록 — `Onboarding.startInfo` · 칸 × 32) — 처음 한 번
  const vils = () => { if (VS && VS.length) return VS; VS = []; try { const si = Onboarding.startInfo({}); for (const v of (si && si.villages) || []) if (v && v.cx != null) VS.push({ vid: v.vid, x: v.cx * 32 + 16, y: v.cy * 32 + 16 }); } catch (e) {} return VS; };
  const halls = () => { const A = []; for (const bd of buildings.values()) if (bd && bd.type === 'village_hall') A.push({ id: bd.id, x: bd.x, y: bd.y }); return A; };
  const free = (x, y) => !(typeof isTerrainBlockedLocal === 'function' && isTerrainBlockedLocal(x, y));
  function spot(hx, hy, dx, dy) { for (let r = 0; r < 12; r++) { const x = Math.round(hx + dx + r * 24), y = Math.round(hy + dy + r * 16); if (free(x, y)) return [x, y]; } return [Math.round(hx + dx), Math.round(hy + dy)]; }
  const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  let seqN = 0;
  function act(b, t) {   // t = 가상 0.1초 눈금(봇마다 같은 박자)
    if (!b.on) return;
    const p = me(b); if (!p) return;
    if (b.goAt === t) { const [x, y] = b.home; say(b, { type: 'teleport_debug', x, y }); }
    if (t < b.goAt) return;
    let vx = 0, vy = 0;
    if (b.walkIn && t < b.goAt + 600) { vx = 1; }   // 19 번 — 서쪽 밖에서 회관 쪽으로 60초
    else { const ph = (t + b.i * 7) % 60; if (ph === 0) b.k = (b.k + 1) % 4; if (ph < 40) { vx = D[b.k][0]; vy = D[b.k][1]; } }
    say(b, { type: 'input', seq: ++seqN, vx, vy });
    if ((t + b.i) % 50 === 0) say(b, { type: 'ping', t: CT.V() });   // 클라처럼 5초마다 — 안 하면 쓰러진 몸은 입력이 안 먹어 30초 뒤 '좀비'로 끊긴다(첫 판)
    const u = t - b.goAt;
    if (u > 0 && u % 450 === (b.i * 13) % 450) say(b, { type: 'gather' });
    if (u > 0 && u % 500 === (b.i * 17) % 500) { const inv = p.inventory || {}; const it = Object.keys(inv).sort().find((k) => (inv[k] | 0) >= 1); if (it) say(b, { type: 'drop_item', item: it, amount: 1 }); }
    if (u > 0 && u % 500 === ((b.i * 17) % 500 + 30) % 500) { let best = null, bd = 80; for (const g of groundItems.values()) { const d = Math.hypot(g.x - p.x, g.y - p.y); if (d < bd) { bd = d; best = g; } } if (best) say(b, { type: 'pickup_item', giId: best.id }); }
    if (u > 0 && u % 1200 === (b.i * 29) % 1200) { let hh = null, bd = 200; for (const h of halls()) { const d = Math.hypot(h.x - p.x, h.y - p.y); if (d < bd) { bd = d; hh = h; } }
      const inv = p.inventory || {}, want = {}; for (const k of Object.keys(inv).sort()) if ((inv[k] | 0) >= 1) want[k] = 1;
      if (hh) say(b, { type: 'village_deposit', buildingId: hh.id, want });
      else { let vv = null, vd = 400; for (const v of vils()) { const d = Math.hypot(v.x - p.x, v.y - p.y); if (d < vd) { vd = d; vv = v; } } if (vv) say(b, { type: 'village_donate', vid: vv.vid, want }); } }
  }
  const MIN = 600;   // 0.1초 눈금으로 1분
  let tick = -1;
  function plan() {
    if (T0 == null) T0 = CT.V();
    tick++;
    const H = vils(); if (!H.length) return;
    if (!B.length) {
      for (let i = 0; i < R.N; i++) B.push(mkBot(i, 't1603b' + i));
      B.push(mkBot(R.N, 't1603s'));
      for (const b of B) {
        let h, dx = 40, dy = 40;
        if (b.i === R.N) h = H[7 % H.length];
        else if (b.i < R.N / 2) { h = H[0]; dx = 40 + 8 * b.i; dy = 40 - 6 * b.i; }
        else if (b.i === R.N - 1) { h = H[3 % H.length]; dx = -900; dy = 0; b.walkIn = true; }
        else h = H[(b.i * 5) % H.length];
        b.home = spot(h.x, h.y, dx, dy);
      }
    }
    const S = B[R.N];
    if (tick === 10 * MIN) { S.goAt = tick + 30; join(S); }
    if (tick === 15 * MIN) leave(S);
    for (let i = 0; i < R.N; i++) if (tick === 18 * MIN + i * 20) { B[i].goAt = tick + 30; join(B[i]); }
    for (const i of [5, 15]) if (i < R.N) { if (tick === 40 * MIN) leave(B[i]); if (tick === 46 * MIN + i) { B[i].goAt = tick + 30; join(B[i]); } }
    if (R.N > 10 && tick === 60 * MIN) { const b = B[10], h = H[H.length - 1]; b.home = spot(h.x, h.y, 40, 40); b.goAt = tick + 1; b.walkIn = false; }
    if (tick === 96 * MIN) for (const b of B) leave(b);
    for (const b of B) act(b, tick);
    if (tick % 100 === 0) { const v = tick / 10; const L = [];
      for (const b of B) { if (b.on) probe(b, 'win'); if (!b.n && !b.on) continue; L.push(JSON.stringify({ v, b: b.label, on: b.on, n: b.n, bytes: b.bytes, wb: b.wb, h: b.h.copy().digest('hex').slice(0, 16), ty: b.ty })); b.ty = {}; b.wb = 0; }
      let aw = null; try { if (typeof AW !== 'undefined' && AW.ON) aw = { H: AW.H.size, sskip: AW.st.sskip, zskip: AW.st.zskip, zwake: AW.st.zwake, vbad: AW.st.vbad, zvbad: AW.st.zvbad }; } catch (e) {}
      L.push(JSON.stringify({ v, live: R.live, hum: (() => { let k = 0; for (const p of players.values()) if (p && !p.isNpc) k++; return k; })(), aw }));
      try { fs.appendFileSync(WIN, L.join('\n') + '\n'); } catch (e) {} }
  }
  setInterval(plan, 100);
  // 저장 — 봇 몸의 patch(이름 바꿈 · 키 차례 고정) · 저장 한 번 실시간(동기 몫)
  process.on('exit', () => {
    const st = (A) => { if (!A.length) return null; const s = Float64Array.from(A).sort(); let t = 0; for (const x of s) t += x; const q = (f) => s[Math.min(s.length - 1, Math.floor(f * s.length))] / 1e6;
      return { n: s.length, avgMs: t / s.length / 1e6, p50: q(0.5), p99: q(0.99), max: s[s.length - 1] / 1e6 }; };
    let botBytes = 0; for (const b of B) botBytes += b.bytes;
    const sum = { gateTO, ids: IDS.size, ticksNoBot: st(R.ticks[0]), ticksBots: st(R.ticks[1]), save: st(R.saveNs), saveN, saveHash: SH.digest('hex'),
      bots: B.map((b) => ({ b: b.label, n: b.n, bytes: b.bytes, h: b.h.digest('hex') })), botBytes, lastSave };
    try { fs.writeFileSync(path.join(R.OUT, 'sum.json'), JSON.stringify(sum, null, 1)); } catch (e) {}
    console.log(`[T1603] 끝 — 봇 ${B.length} · 받은 ${botBytes} B · 저장 ${saveN} · 들어오기 시한 넘김 ${gateTO}`);
  });
  console.log(`[T1603] 존 안 봇 ${R.N} + 1 — 가상 시계 위`);
}
