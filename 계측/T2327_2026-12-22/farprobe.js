'use strict';
// T2327 계측(T2325 farprobe 꼴 · 제품 무변 · 하네스 아님) — 갈래: cur = 이 가지(㉢ 다시 물음 뒤로) · main = T2325 꼴(다시 물음 표 뺌) · b<n> = cur + 손님이 "없음" 뒤 n초 더 기다려 물음(ⓑ 흉내)
// (아래는 T2325 머리 그대로)
// T2325 계측(제품 무변 · 하네스 아님) — 켠 겨울 날 319 세계에서 칸 물음 줄(`_t2262Q`)의 차례가 먼 찾기(갈대 · reed) 답 때를 얼마나 바꾸나.
//   판 a1 의 임업1 (sec 249 · 재료 자리를 찾고 있습니다 332초) 자리 그대로: 임업1 reed + 세 손님 food(답 받으면 1초 = 30틱 뒤 다시 물음 — 판의 클라 꼴).
//   틱 = 30 Hz · 조각 몫 2 ms(틱이 10 ms 안일 때 — 판의 몫). 초 = 틱 ÷ 30.
//   쓰는 법: node farprobe.js <세계 db> [갈래 rr|fifo] [틱 상한]  — fifo = T2322 앞 꼴(줄 머리 하나가 끝날 때까지)를 사본에서만 바꿔 돎
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), ZFILE = path.join(ROOT, 'server', 'zone.js');
const [WORLD, ARM = 'cur', CAP = '60000'] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config'));
const DAY = C.WORLD.dayLengthMs;
const TMP = path.join(os.tmpdir(), `t2327probe-${ARM}-${process.pid}.db`);
fs.copyFileSync(WORLD, TMP);
//   세계 날 319 한낮쯤(달 = 겨울 — `_t2315Far` 가 켜짐)
const now = Date.now(); C.WORLD.worldEpoch = Math.round(now - 319.5 * DAY);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39995', DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const NOFRONT = ['    _t2325Front();\n', ''];
const NOREASK = ["if (q.reask) continue; ", ''];
const BW = /^b(\d+)$/.test(ARM) ? +ARM.slice(1) : 0;
const ANYSPOT = ["return !!h && h.cx === Math.floor(p.x / 32) && h.cy === Math.floor(p.y / 32) && h.day", "return !!h && h.day"];
const SWAP = {
  any: [ANYSPOT],   // ㉠′ 갈래 흉내 — 자리와 무관하게(같은 날 · 같은 가방) 방금 "없음"을 받은 손님의 food 물음은 뒤로
  main: [NOREASK],
  rr: [NOFRONT],   // T2322 꼴(물음마다 번갈아)
  fifo: [NOFRONT, ['    if (!q.S.done) { if (_t2262Q.length > 1) _t2262Q.push(_t2262Q.shift()); return; }\n', '    if (!q.S.done) return;\n']],
};
if (SWAP[ARM]) {
  const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === ZFILE) for (const [a, b] of SWAP[ARM]) { if (content.split(a).length !== 2) { console.log('swap 자리 ≠ 1'); process.exit(3); } content = content.split(a).join(b); }
    return _c.call(this, content, filename);
  };
}
(async () => {
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE); console.log = _l;
  const H = Zone.__testBind();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(3000);
  const mk = (id, x, y, inv) => { const got = []; return { id, got, g: { playerId: id, id, name: id, x, y, isNpc: false, hunger: 30, thirst: 60, hp: 100, maxHp: 100, inventory: inv || {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } } }; };
  const G = [mk('임업1', 26146, 111338, { twig: 2 }), mk('어촌1', 45315, 75817), mk('광산4', 40621, 40439)];
  for (const o of G) { H.players.set('sess-' + o.id, o.g); H._t2182Wake(o.g.x, o.g.y); }
  await sleep(500);
  const clr = (o, k) => H._t2262Last.delete(o.g.playerId + '|' + k);
  const out = { arm: ARM, reed: null, food: [], qlen: [], reedSlices: 0, ticks: 0 };
  const again = new Map();   // 'id|kind' → 다시 물을 틱
  const ask = (o, k, t) => { clr(o, k); o.seen = o.seen || {}; o.seen[k] = o.got.length; H._t2262Ask(o.g, { kind: k }); again.delete(o.id + '|' + k); (o.at = o.at || {})[k] = t; };
  //   ★[T2327] WARM=1: 판처럼 세 손님이 이미 그 자리에서 food "없음"을 받은 뒤(손님이 서서 1초마다 다시 묻는 꼴)부터 잼 — 혼자 물어 답을 받고 시작
  if (process.env.WARM === '1') { for (const o of G) { clr(o, 'food'); H._t2262Ask(o.g, { kind: 'food' }); let k = 0; while (H._t2262Q.length && k++ < 400000) H._t2262Tick(2); } out.warm = true; if (process.env.WALK) for (const o of G.slice(1)) o.g.x += 32 * +process.env.WALK; }
  ask(G[0], 'reed', 0); for (const o of G) ask(o, 'food', 0);
  for (let t = 1; t <= +CAP; t++) {
    const rq = H._t2262Q.find((x) => x.pid === '임업1' && x.kind === 'reed');
    out.qlen.push(H._t2262Q.length);
    H._t2262Tick(2);
    if (rq) out.reedSlices = rq.slices;   // 그 물음이 받은 조각(가까운 155걸음 + 먼 650걸음)
    for (const o of G) for (const k of ['food', 'reed']) {
      if (o.seen == null || o.seen[k] == null) continue;
      const m = o.got.slice(o.seen[k]).find((x) => x.type === 'reach_hint' && x.kind === k);
      if (!m) continue;
      o.seen[k] = null;
      if (k === 'reed') { out.reed = { ticks: t, sec: +(t / 30).toFixed(1), ok: m.ok, steps: m.steps, far: !!m.far }; }
      else { out.food.push(+((t - o.at.food) / 30).toFixed(1)); out.foodOk = (out.foodOk || 0) + (m.ok ? 1 : 0); again.set(o.id + '|food', t + 30 + (m.ok ? 0 : BW * 30)); }
    }
    for (const [key, tt] of again) if (tt <= t) { const [id, k] = key.split('|'); const o = G.find((x) => x.id === id); if (process.env.WALK && k === 'food') { o.wk = (o.wk || 0) + 1; o.g.x += (o.wk % 2 ? 1 : -1) * 32 * +process.env.WALK; } ask(o, k, t); }   // ★[T2327] WALK=n: 판 손님처럼 다시 물을 때마다 n칸 옮김(클라는 칸이 바뀔 때만 다시 묻는다)
    if (out.reed) { out.ticks = t; break; }
  }
  const q = out.qlen; out.qlenMean = +(q.reduce((a, b) => a + b, 0) / q.length).toFixed(2); delete out.qlen;
  out.share = out.reed ? +(out.reedSlices / out.reed.ticks).toFixed(3) : null;
  out.far = H._t2315Stat && Object.assign({}, H._t2315Stat); out.reask = H._t2327Stat ? H._t2327Stat.reask : null; { const f = out.food.slice().sort((a, b) => a - b); out.foodMed = f.length ? f[f.length >> 1] : null; out.foodMax = f.length ? f[f.length - 1] : null; out.foodN = f.length; delete out.food; }
  _l(JSON.stringify(out));
  try { fs.unlinkSync(TMP); } catch (e) {}
  process.exit(0);
})();
