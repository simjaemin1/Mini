#!/usr/bin/env node
// [T2460] 온 마을 — 칸이 가리킨 자연물 앞에 섰을 때 [E] 가 다른 것을 집는 자리를 앞뒤로 센다(약 1분).
//   자연물 = 제품 씨앗 그대로(마을 한복판 45걸음 안 · 온 마을) · 서는 자리 = 그것에서 40 px, 여덟 쪽(뭍 · 그 종류 가운데 가장 가까움 = 칸이 가리킬 그것).
//   앞 = 지목 없는 [E](제품 `tryGather` 를 부르고 무엇이 바뀌었나) · 뒤 = 제품 `onbAimPick` · `onbAimNow` 가 낸 id 를 실은 [E](지목이 없으면 앞과 같음).
// 쓰는 법: node 계측/T2460_2026-12-30/aim-count.js [마을마다 볼 개체 수(기본 12)]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
const PER = +process.argv[2] || 12, SITE = process.env.SITE || '/mnt/project-files/T2454/site-summer.json';
require(ROOT + '/scripts/lib-port').noCentral();
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '38466', DB_PATH: require(ROOT + '/scripts/lib-tmp').file('t2460n', '.db'), ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
const L0 = console.log; console.log = console.warn = console.error = () => {};
const H = require(ROOT + '/server/zone.js').__testBind(); console.log = L0;
const CH = require(ROOT + '/server/chunk'), Z = require(ROOT + '/server/zone-config'), cs = CH.CHUNK_SIZE, C = 32;
const biome = ((Z.ZONES || Z).hanbando || {}).biome;
const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, localStorage: { getItem: () => null, setItem() {} }, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: { x: 0, y: 0 }, uiCfg: {} });
X.window = X; vm.runInContext(fs.readFileSync(ROOT + '/public/client/70-lobby.js', 'utf8'), X); vm.runInContext("aimAt = (p, I) => { onbAim = onbAimPick(p, I); const a = onbAimNow(); return a && a.id; }", X);
const con = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, resources: null }; X.conns.set('z', con);
const wet = (x, y) => H.isWaterTileLocal(x, y) || H._wellCellAt(x, y) || H._streamDrinkAt(x, y) || H.isSeaTileLocal(x, y);
let seed = 2460; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000;
const TOOL = { 맨손: null, 도끼: 'crude_axe', 돌괭이: 'crude_pick' }, LIST = [['덤불', 'berry_bush', '맨손', 100], ['덤불', 'berry_bush', '도끼', 100], ['덤불', 'berry_bush', '돌괭이', 100], ['덤불', 'berry_bush', '도끼', 80], ['나무', 'tree', '도끼', 100], ['나무', 'tree', '도끼', 80], ['바위', 'rock', '돌괭이', 100], ['바위', 'rock', '돌괭이', 80], ['바위 곁 자갈', 'rock', '맨손', 100], ['바위 곁 자갈', 'rock', '도끼', 100]];
const T = LIST.map((k) => ({ k, n: 0, a: {}, b: {} }));
const mkP = (tool, th) => { const p = { playerId: 'q', pid: 'q', name: 'q', ws: { readyState: 1, send() {} }, x: 0, y: 0, floor: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, equipped: null, hunger: 100, thirst: th, oreCarry: {}, oreLedger: {}, craftSkill: {}, lots: {}, persistent: false, vp: 0, isDown: false, body: { cold: 0, fatigue: 0, injury: 0, morale: 0, herbUntil: 0, stages: { thirst: 0, hunger: 0 } } };
  if (tool) { for (const [k, v] of Object.entries(H.RECIPES[tool].cost)) p.inventory[k] = v; H.doCraft(p, tool); H.doEquip(p, p.toolItems[0].id); } return p; };
const I = (p) => ({ toolCfg: H._t1120Cfg(), tools: p.toolItems.map((t) => ({ id: t.id, type: t.type, d: 9 })), held: p.equipped });
let S0 = null;
function press(tool, th, x, y, id, want) {   // 한 타 → 무엇에 손이 갔나 · 자연물 표는 되돌린다
  const p = mkP(tool, th); p.x = x; p.y = y; p.inventory = {}; H.Forage.reset();
  const near = [...H.resources.values()].filter((r) => Math.hypot(r.x - x, r.y - y) <= 48), b4 = near.map((r) => [r, JSON.stringify(r)]);
  H.tryGather(p, id == null ? undefined : id);
  let got = null; for (const [r, s] of b4) if (!H.resources.has(r.id) || JSON.stringify(r) !== s) got = r;
  const drank = p.thirst > th, inv = Object.keys(p.inventory)[0];
  for (const [r, s] of b4) { for (const k of Object.keys(r)) delete r[k]; Object.assign(r, JSON.parse(s)); H.resources.set(r.id, r); }
  if (got) return got === want ? '그것' : got.type === want.type ? '같은 종류의 곁' : got.type; return drank ? '물 마심' : inv ? '줍기 ' + inv : '없음';
}
const V = JSON.parse(fs.readFileSync(SITE)); let vn = 0;
for (const v of V) {
  const at = v.N[0].at, cx = at[0] * C + 16, cy = at[1] * C + 16, R = 45 * C; H.resources.clear();
  for (let a = Math.floor((cx - R) / cs); a <= Math.floor((cx + R) / cs); a++) for (let b = Math.floor((cy - R) / cs); b <= Math.floor((cy + R) / cs); b++) for (const r of CH.generateChunkResources('hanbando', biome, a, b, cs, new Map(), 100)) { r.id = r.id || `s${a}_${b}_${H.resources.size}`; r.hp = r.hp || CH.RESOURCE_HP_TABLE[r.type]; r.maxHp = r.maxHp || r.hp; H.resources.set(r.id, r); }
  con.resources = H.resources; vn++;
  const all = [...H.resources.values()];
  for (const type of ['berry_bush', 'tree', 'rock']) {
    const L = all.filter((r) => r.type === type && r.hp > 0 && Math.hypot(r.x - cx, r.y - cy) < R); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    for (const r of L.slice(0, PER)) for (let k = 0; k < 8; k += 2) {
      const an = (k + rnd()) * Math.PI / 4, x = r.x + 40 * Math.cos(an), y = r.y + 40 * Math.sin(an);
      if (wet(x, y) || L.some((q) => q !== r && Math.hypot(q.x - x, q.y - y) <= 40)) continue;
      for (const t of T) { if (t.k[1] !== type) continue;
        const tool = TOOL[t.k[2]], p = mkP(tool, t.k[3]), a = press(tool, t.k[3], x, y, null, r); X.myAbsPredicted = { x, y };
        const id = X.aimAt({ target: { x: Math.round(r.x), y: Math.round(r.y) }, guide: [{ k: 'E' }] }, I(p)), b = id == null ? a : press(tool, t.k[3], x, y, id, r);
        t.n++; t.a[a] = (t.a[a] | 0) + 1; t.b[b] = (t.b[b] | 0) + 1; } } }
}
// 물가 — 칸이 말하는 두 자리에 제품 글자가 고른 대로 선다: 마실 물(`onbWaterNear` · [E] 가 되는 자리) · 갈대(`onbReedNear`). 지목이 없는 일이라 앞뒤가 같다.
const isW = (x, y) => H.isWaterTileLocal(x, y); Object.assign(X, { isWaterAtAbs: isW, sfxSeaAt: (x, y) => H.isSeaTileLocal(x, y), isStreamAtAbs: (x, y) => !!H._streamDrinkAt(x, y), WaterE: require(ROOT + '/public/water-e.js'), CLIENT_MAP: null });
const W = []; for (const tool of ['맨손', '도끼']) W.push({ k: ['물 마시기', tool, 80], n: 0, bad: {} }, { k: ['물가 갈대', tool, 100], n: 0, bad: {} });
for (const v of V) {
  const at = v.N[0].at; H.resources.clear(); const cx = at[0] * C + 16, cy = at[1] * C + 16, R = 45 * C;
  for (let a = Math.floor((cx - R) / cs); a <= Math.floor((cx + R) / cs); a++) for (let b = Math.floor((cy - R) / cs); b <= Math.floor((cy + R) / cs); b++) for (const r of CH.generateChunkResources('hanbando', biome, a, b, cs, new Map(), 100)) { r.id = r.id || `s${a}_${b}_${H.resources.size}`; r.hp = r.hp || CH.RESOURCE_HP_TABLE[r.type]; r.maxHp = r.maxHp || r.hp; H.resources.set(r.id, r); }
  const B = []; for (let i = -45; i <= 45; i++) for (let j = -45; j <= 45; j++) { const x = cx + i * C, y = cy + j * C; if (!wet(x, y) && [[32, 0], [-32, 0], [0, 32], [0, -32]].some(([p, q]) => wet(x + p, y + q))) B.push([x, y]); }
  for (let n = 0; n < Math.min(PER, B.length); n++) { const q = B[Math.floor(rnd() * B.length)]; X.myAbsPredicted = { x: q[0] + (rnd() - 0.5) * 30, y: q[1] + (rnd() - 0.5) * 30 }; vm.runInContext('onbWaterMemo = null; onbReedMemo = null', X);
    const w = X.onbWaterNear(con), r = X.onbReedNear(con);
    for (const t of W) { const th = t.k[2]; let x, y, ok; if (th === 80) { if (!w || !w.e) continue; ({ x, y } = X.myAbsPredicted); ok = '물 마심'; } else { if (!r || r.cut) continue; ({ x, y } = r); ok = '줍기 fiber'; }
      const g = press(TOOL[t.k[1]], th, x, y, null, { type: '-' }); t.n++; if (g !== ok) t.bad[g] = (t.bad[g] | 0) + 1; } } }
const pct = (t, o) => { const okk = t.k[0].indexOf('자갈') >= 0 ? '줍기 pebble' : '그것', bad = t.n - (o[okk] | 0); return `${bad} (${(100 * bad / t.n).toFixed(1)} %)`; };
const why = (t, o) => Object.entries(o).filter(([k]) => k !== '그것' && k !== '줍기 pebble').sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${k} ${n}`).join(' · ') || '-';
console.log(`마을 ${vn} · 개체 마을마다 ${PER} · 네 쪽\n| 칸이 가리킨 것 | 손 | 목 | 자리 | 앞: 딴 데로 | 뒤: 딴 데로 | 앞에서 간 곳 | 뒤에 남은 것 |\n|---|---|---|---|---|---|---|---|`);
for (const t of T) console.log(`| ${t.k[0]} | ${t.k[2]} | ${t.k[3]} | ${t.n} | ${pct(t, t.a)} | ${pct(t, t.b)} | ${why(t, t.a)} | ${why(t, t.b)} |`);
for (const t of W) { const b = Object.values(t.bad).reduce((a, c) => a + c, 0), z = `${b} (${(100 * b / Math.max(1, t.n)).toFixed(1)} %)`, y = Object.entries(t.bad).sort((a, c) => c[1] - a[1]).slice(0, 4).map(([k, n]) => `${k} ${n}`).join(' · ') || '-'; console.log(`| ${t.k[0]} | ${t.k[1]} | ${t.k[2]} | ${t.n} | ${z} | ${z} | ${y} | ${y} |`); }
process.exit(0);
