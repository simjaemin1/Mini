# ㉯ 시제품: 내려놓은 자리 기억 — 쓸 몫으로 붙들지 않고(㉮ 끔), 먹은 뒤 그 더미를 먼저 줍게 한다
import sys
p=sys.argv[1];s=open(p,encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("(onbLotHold(I) || {})[top.k] | 0, Math.floor(","((!p || !p.body) && onbLotHold(I) || {})[top.k] | 0, Math.floor(")
r("Math.max(Math.min(all, hold[k] | 0), use ?","Math.max(0, use ?")
r("p && (p.claimStep || onbLotHold(I)) && cost","p && p.claimStep && cost")
r("h = (onbLotHold(I) && !(p","h = (false && !(p")
r("function onbSpare(I, p) {   // 가방에서","""let onbLotPile = null;   // [㉯] 내려놓은 터 재료 { x, y, t }
function onbLotBack(I) {
  const cost = onbLotHold(I), P = onbLotPile, me = I && I.me;
  if (!cost || !P || !me) return null;
  if (Date.now() - P.t > 600000) { onbLotPile = null; return null; }
  const c = conns.get(primaryZoneId), off = I.off || { x: 0, y: 0 }, bag = I.bag || {};
  const near = Math.hypot(me.x - P.x, me.y - P.y) < 320;
  const piles = []; if (c && c.groundItems) for (const [gid, g] of c.groundItems) if (cost[g.item] && Math.hypot(g.x + off.x - P.x, g.y + off.y - P.y) < 160) piles.push({ gid, item: g.item, x: g.x + off.x, y: g.y + off.y, n: Math.floor(g.count || 0) });
  const lack = (k) => (cost[k] | 0) - Math.floor(bag[k] || 0);
  const T = piles.filter((q) => lack(q.item) > 0).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
  if (!T) { if (near) { if (!P.miss) P.miss = Date.now(); if (Date.now() - P.miss > 4000) { onbLotPile = null; return null; } } }
  else P.miss = 0;
  if (!Object.keys(cost).some((k) => lack(k) > 0)) return null;
  const at = T || P, base = { stage: 'claim', claimStep: true, use: cost, item: '내려놓은 터 재료 줍기' };
  if (T && Math.hypot(T.x - me.x, T.y - me.y) < 48) { const n = Math.min(T.n || 1, lack(T.item)), L = I.itemKo(T.item); return Object.assign(base, { target: null, btn: 'stash', btnLabel: `${L} ${n}개 줍기`, stashLot: { item: T.item, gid: T.gid, n }, guide: [`여기 내려놓은 ${L}가 있습니다. 주워서 빈터로 가십시오.`] }); }
  const w = onbWordsWhere(I, '내려놓은 재료', at);
  return Object.assign(base, { target: { x: at.x, y: at.y }, noun: '내려놓은 재료', guide: [`${w ? w.text + ' ' : ''}내려놓은 터 재료를 도로 주우십시오.`] });
}
function onbSpare(I, p) {   // 가방에서""")
# 배고픔 · 목마름 걸음이 서 있으면 그 걸음이 먼저 — 다 먹고 난 뒤에만 더미로(앞 두 시제품은 줍기가 먹기를 앞질러 번갈아 떴다)
#   ⚠판틀 guest89 는 그린 칸이 아니라 onbNextPlan 을 직접 읽는다 — 감싸는 자리는 그 함수여야 한다
r("function onbNextPlan(I) {","function onbNextPlan(I) {\n  const q = onbNextPlan0(I), lk = (q && !q.body && !q.deliver && q.btn !== 'join') ? onbLotBack(I) : null;\n  if (lk) lk.place = q.place;\n  return lk || q;\n}\nfunction onbNextPlan0(I) {")
r("  if (!home) return Object.assign(base, drop, {","  if (!home && onbLotHold(I) && onbLotHold(I)[H.k] && p.body) onbLotPile = { x: I.me.x, y: I.me.y, t: Date.now(), miss: 0 };\n  if (!home) return Object.assign(base, drop, {")
open(p,'w',encoding='utf8').write(s)
