'use strict';
// T1924 관찰기(제품 0 · 읽기만) — 사냥 실물 켠 세계에서 누가 왜 굶나.
//   아이 존(T577_SEED)에서만. NODE_OPTIONS 에 `--require` 로 싣는다(villages.js 를 누가 먼저 싣기 전에).
//   ① 메모리 안 글자 덧(Module.prototype._compile · server/villages.js 만): `_t1195HuntIn` 의 몸마다 정산을 적는 부름 두 줄(값 무변 — 부르는 함수는 읽기만).
//   ② 날마다(events.createLedger().scanDay): 마을 × {사람 · 죽음(굶음 _fdDeadTot) · 사냥꾼 · 든 마리 · 고기 곳간 · 수요 D(_huntOutLast) · land.game · 배치가 읽은 고기 값 · 닿는 거리 안 짐승(레거시 · 블록 · 몸 판) · 장부 짐승 · 사냥꾼 걸음 칸}.
//   ③ 30초(가상)마다 사냥꾼 몸 자리 → 하루 걸은 칸(32px).
//   env T1924_OUT=<jsonl> (날 줄을 그날 바로 덧붙인다 — 끊겨도 남는다)
if (!process.env.T577_SEED || !process.env.T1924_OUT) return;
const fs = require('fs'), path = require('path'), Mod = require('module');
const root = path.resolve(__dirname, '..', '..');
const OUT = process.env.T1924_OUT;
const VPATH = path.join(root, 'server', 'villages.js'), EPATH = path.join(root, 'sim', 'economy-sim.js');
const G = globalThis; const inj = { a: 0, b: 0 };
const _comp = Mod.prototype._compile;
Mod.prototype._compile = function (src, file) {
  if (file === VPATH) {
    const A0 = '    if (!(bud > 0) && !(kil > 0)) return null;\n', B0 = '    // ③ 장부 — 뺀 마리 = 든 마리\n';
    if (src.split(A0).length === 2) { src = src.replace(A0, '    if (globalThis.__t1924A) globalThis.__t1924A(vil, p, bud, kil, at);\n' + A0); inj.a = 1; }
    if (src.split(B0).length === 2) { src = src.replace(B0, '    if (globalThis.__t1924B) globalThis.__t1924B(vil, p, bud, kil, at, R.got, got);\n' + B0); inj.b = 1; }
  }
  if (file === EPATH) {
    const R = [
      ['function pickDeficitJob_rational(v, world) {\n', 'function pickDeficitJob_rational(v, world) {\n  globalThis.__t1924Src = \'rat\';\n', 'r'],
      ['    foodOpts.sort((a, b) => b[1] - a[1]);\n    if (foodOpts.length > 0) return foodOpts[0][0];\n', '    globalThis.__t1924Src = \'fam\';\n    foodOpts.sort((a, b) => b[1] - a[1]);\n    if (foodOpts.length > 0) return foodOpts[0][0];\n', 'f'],
      ['    if (_r.length > 0 && _T1085_FOOD[_r[0][0]]) {', '    globalThis.__t1924Src = \'scale\';\n    if (_r.length > 0 && _T1085_FOOD[_r[0][0]]) {', 's'],
      ['function switchNPCJob(npc, newJob, day, v) {\n', 'function switchNPCJob(npc, newJob, day, v) {\n  if (newJob === \'hunter\' && globalThis.__t1924J) globalThis.__t1924J(v, \'sw\');\n', 'w'],
      ['    v.counts[newJob] = (v.counts[newJob] || 0) + 1;\n    v._dPAccum -= 1;\n', '    if (newJob === \'hunter\' && globalThis.__t1924J) globalThis.__t1924J(v, \'birth\');\n    v.counts[newJob] = (v.counts[newJob] || 0) + 1;\n    v._dPAccum -= 1;\n', 'b'],
    ];
    for (const [a, b, k] of R) if (src.split(a).length === 2) { src = src.replace(a, b); inj['e' + k] = 1; }
  }
  return _comp.call(this, src, file);
};
// 사냥꾼이 된 길(출생 · 전환) × 피커 갈래(fam = 기근 블록 land.game×0.7 · rat = 값 후보 · scale = T1545 저울 · null = 강제 식량 전환 등)
const jin = new Map();   // econ 마을 → {key: n}
G.__t1924J = (v, how) => { const src = G.__t1924Src || 'null'; let o = jin.get(v); if (!o) { o = {}; jin.set(v, o); } const k = how + ':' + src; o[k] = (o[k] || 0) + 1; G.__t1924Src = null; };
// 그날 몸 정산(경계에서 어제 몫) — 몸 id → {bud, kil, at, got}
let day = -1; const bod = new Map();
G.__t1924A = (vil, p, bud, kil, at) => { bod.set(p.id || p.pid || p.name, { v: vil.name, bud, kil, at, g0: null, got: 0, seen: 1 }); };
G.__t1924B = (vil, p, bud, kil, at, g0, got) => { const r = bod.get(p.id || p.pid || p.name); if (r) { r.g0 = g0; r.got = got; } };
// 몸 판 W 를 잡는다
let BW = null;
const _load = Mod._load;
Mod._load = function (req, parent) {
  const r = _load.apply(this, arguments);
  if (/beast-body(\.js)?$/.test(req) && r && typeof r.create === 'function' && !r.__t1924) {
    const c = r.create; r.create = function () { const api = c.apply(this, arguments); BW = api && api.W; return api; }; r.__t1924 = 1;
  }
  return r;
};
let walk = new Map(); let ivN = 0, ivErr = null;   // 몸 id → {x, y, px}
const S = () => { const m = require.cache[VPATH]; return m && m.exports.__p3Bind ? m.exports.__p3Bind({}).state : null; };
let price = new WeakMap();   // econ 마을 → 배치가 마지막으로 읽은 {meat, hide}
let wrapped = null;
setInterval(() => {   // 사냥꾼 걸음(가상 30초)
  ivN++; try { const s = S(); const pl = s && s.deps && s.deps.players; if (!pl) return;
    for (const v of s.villages || []) for (const pid of v.npcPids || []) { const p = pl.get(pid); if (!p || p.simJob !== 'hunter' || !Number.isFinite(p.x)) continue;
      const k = pid, o = walk.get(k); if (!o) walk.set(k, { x: p.x, y: p.y, px: 0 }); else { o.px += Math.hypot(p.x - o.x, p.y - o.y); o.x = p.x; o.y = p.y; } }
  } catch (e) { ivErr = String(e).slice(0, 200); }
}, Math.max(33, (+process.env.VILLAGE_DAY_MS || 250) / 48));
const Events = require(path.join(root, 'server', 'events')), create = Events.createLedger;
Events.createLedger = function (...a) {
  const L = create.apply(this, a), scan = L.scanDay;
  L.scanDay = function (w, ...b) {
    try {
      const d = w.day | 0;
      if (d !== day) {
        if (w.priceFn && w.priceFn !== wrapped) { const f = w.priceFn; wrapped = function (v) { const t = f.apply(this, arguments); try { if (t && v) price.set(v, { m: t.meat, h: t.hide }); } catch (e) {} return t; }; w.priceFn = wrapped; }
        const s = S(), pl = s && s.deps && s.deps.players, mobs = s && s.deps && s.deps.mobs;
        const rows = [];
        // 몸 판 몸을 마을 둘레로
        const bb = BW && BW.bodies ? [...BW.bodies.values()] : [];
        const mm = mobs ? [...mobs.values()].filter((m) => m.hp > 0 && m.type !== 'wolf' && m.type !== 'tiger') : [];
        for (const vil of (s && s.villages) || []) {
          const v = vil.econ; if (!v) continue;
          const R = Math.max(vil._maxRPx || 800, 800) + 400 + 600;
          let leg = 0, blk = 0, body = 0;
          const cpx = vil._t1924c || (vil._t1924c = (() => { const SZ = 32; return { x: vil.ccx * SZ + SZ / 2, y: vil.ccy * SZ + SZ / 2 }; })());
          for (const m of mm) { if (Math.hypot(m.x - cpx.x, m.y - cpx.y) < R) { if (m.isWild) blk++; else leg++; } }
          for (const b2 of bb) { if (b2.cx == null) continue; if (Math.hypot(b2.cx * 32 + 16 - cpx.x, b2.cy * 32 + 16 - cpx.y) < R) body++; }
          let led = 0, ledC = 0; if (vil._gameRich) for (const g of vil._gameRich.values()) { led += g; if (g >= 1) ledC++; }
          // 사냥꾼 몸 · 어제 정산
          let hb = 0, hGot = 0, hEmpty = 0, hNoReach = 0, hNoBud = 0, hRefuse = 0, hNoOpen = 0, hFrac = 0, budS = 0, wpx = 0, wn = 0;
          for (const pid of vil.npcPids || []) { const p = pl && pl.get(pid); if (!p || p.simJob !== 'hunter') continue; hb++;
            const r = bod.get(p.id || p.pid || p.name);
            if (r) budS += r.bud || 0;
            if (!r) hNoOpen++; else if (r.got > 0) hGot++; else { hEmpty++; if (!(r.bud > 0) && !(r.kil > 0)) hNoBud++; else if (!r.at && !(r.kil > 0)) hNoReach++; else if (!(r.kil > 0) && Math.floor(r.bud) < 1) hFrac++; else hRefuse++; }
            const o = walk.get(pid); if (o) { wpx += o.px; wn++; o.px = 0; } }
          const pr = price.get(v) || {};
          const st = v.storage || {};
          rows.push({ n: vil.name, pop: (v.npcs || []).length, dead: v._deadTot || 0, fd: v._fdDeadTot || 0, nat: v._natDeadTot || 0,
            h: (v.counts && v.counts.hunter) || 0, hb, hGot, hEmpty, hNoOpen, hNoBud, hNoReach, hRefuse, hFrac, budS: +budS.toFixed(3),
            got: vil._t1195Got || 0, meatIn: +(((v.dailyProductionBuf && v.dailyProductionBuf.meat) || 0)).toFixed(3),
            meat: +((st.meat || 0)).toFixed(2), smoked: +((st.smoked_meat || 0)).toFixed(2), food: +((st.food || 0)).toFixed(1),
            D: v._huntOutLast != null ? +v._huntOutLast.toFixed(3) : null, bal: v._t1195Bal != null ? +v._t1195Bal.toFixed(3) : null,
            game: +((v.land && v.land.game) || 0).toFixed(3), pm: pr.m != null ? +(+pr.m).toFixed(3) : null, ph: pr.h != null ? +(+pr.h).toFixed(3) : null,
            jin: jin.get(v) || null, leg, blk, body, led: +led.toFixed(1), ledC, wcell: wn ? +(wpx / wn / 32).toFixed(1) : null });
        }
        // [T1930] 종별 몸 판 몸 — 어느 마을 닿는 거리 안 ↔ 밖 · 그날 CPU 초(process.cpuUsage · 가상 시계 무관)
        const bsp = {}; const vc = ((s && s.villages) || []).map((vl) => ({ x: vl.ccx * 32 + 16, y: vl.ccy * 32 + 16, R: Math.max(vl._maxRPx || 800, 800) + 1000 }));
        for (const b2 of bb) { if (b2.cx == null) continue; const x = b2.cx * 32 + 16, y = b2.cy * 32 + 16; let nr = 0; for (const c of vc) if (Math.hypot(x - c.x, y - c.y) < c.R) { nr = 1; break; } const o = bsp[b2.sp] || (bsp[b2.sp] = [0, 0]); o[nr ? 0 : 1]++; }
        const cu = process.cpuUsage(), cpuS = G.__t1930Cu ? +(((cu.user - G.__t1930Cu.user) + (cu.system - G.__t1930Cu.system)) / 1e6).toFixed(2) : null; G.__t1930Cu = cu;
        let up = null; try { up = +fs.readFileSync('/proc/uptime', 'utf8').split(' ')[0]; } catch (e) {} const wallS = (G.__t1930Up != null && up != null) ? +(up - G.__t1930Up).toFixed(1) : null; G.__t1930Up = up;
        fs.appendFileSync(OUT.replace(/\.jsonl$/, '') + '.day.jsonl', JSON.stringify({ d, bsp, bodies: bb.length, cpuS, wallS }) + '\n');
        bod.clear(); jin.clear();
        fs.appendFileSync(OUT, JSON.stringify({ d, inj, bw: !!BW, ivN, ivErr, rows }) + '\n');
        day = d;
      }
    } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(e && e.stack || e).slice(0, 600) }) + '\n'); } catch (e2) {} }
    return scan.call(this, w, ...b);
  };
  return L;
};
