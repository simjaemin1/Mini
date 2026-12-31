// 표준 Quadtree — 영역 안 entity 빠르게 찾기.
// 매 tick 재구축 가정 (entity 위치 자주 바뀌니까 부분 업데이트보다 단순).
// 사용:
//   const qt = new Quadtree(0, 0, 1024, 1024);
//   qt.insert({ x: 100, y: 200, ref: someObj });
//   const refs = qt.queryCircle(150, 250, 80);  // 반경 80 안 ref들

const _qcCand = [], _qcOut = [];   // ★[T689] `queryCircleScratch` 가 빌려 주는 두 배열(모든 트리가 같이 쓴다)

class Quadtree {
  constructor(x, y, w, h, capacity = 8, depth = 0, maxDepth = 8) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.capacity = capacity;
    this.depth = depth;
    this.maxDepth = maxDepth;
    this.entities = [];
    this.divided = false;
    this.nw = this.ne = this.sw = this.se = null;
  }

  contains(px, py) {
    return px >= this.x && px < this.x + this.w && py >= this.y && py < this.y + this.h;
  }

  intersects(rx, ry, rw, rh) {
    return !(rx + rw < this.x || rx > this.x + this.w ||
             ry + rh < this.y || ry > this.y + this.h);
  }

  subdivide() {
    const hw = this.w / 2, hh = this.h / 2;
    const d = this.depth + 1;
    this.nw = new Quadtree(this.x,      this.y,      hw, hh, this.capacity, d, this.maxDepth);
    this.ne = new Quadtree(this.x + hw, this.y,      hw, hh, this.capacity, d, this.maxDepth);
    this.sw = new Quadtree(this.x,      this.y + hh, hw, hh, this.capacity, d, this.maxDepth);
    this.se = new Quadtree(this.x + hw, this.y + hh, hw, hh, this.capacity, d, this.maxDepth);
    this.divided = true;
    // 기존 entity 재분배
    const old = this.entities;
    this.entities = [];
    for (const e of old) this._insertChild(e);
  }

  insert(e) {
    // e: { x, y, ref }
    if (!this.contains(e.x, e.y)) return false;
    if (!this.divided) {
      if (this.entities.length < this.capacity || this.depth >= this.maxDepth) {
        this.entities.push(e);
        return true;
      }
      this.subdivide();
    }
    return this._insertChild(e);
  }

  _insertChild(e) {
    if (this.nw.insert(e)) return true;
    if (this.ne.insert(e)) return true;
    if (this.sw.insert(e)) return true;
    if (this.se.insert(e)) return true;
    // 어디에도 못 들어가면 (경계 케이스) 여기에 보관
    this.entities.push(e);
    return true;
  }

  queryRect(rx, ry, rw, rh, out = []) {
    if (!this.intersects(rx, ry, rw, rh)) return out;
    for (const e of this.entities) {
      if (e.x >= rx && e.x < rx + rw && e.y >= ry && e.y < ry + rh) out.push(e.ref);
    }
    if (this.divided) {
      this.nw.queryRect(rx, ry, rw, rh, out);
      this.ne.queryRect(rx, ry, rw, rh, out);
      this.sw.queryRect(rx, ry, rw, rh, out);
      this.se.queryRect(rx, ry, rw, rh, out);
    }
    return out;
  }

  queryCircle(cx, cy, r) {
    // bounding rect로 추린 후 거리 필터
    const candidates = [];
    this.queryRect(cx - r, cy - r, r * 2, r * 2, candidates);
    const r2 = r * r;
    const out = [];
    for (const ref of candidates) {
      const dx = ref.x - cx, dy = ref.y - cy;
      if (dx * dx + dy * dy <= r2) out.push(ref);
    }
    return out;
  }

  // ★[T689] 같은 답 · 할당 0 판 — `queryCircle` 과 같은 차례(같은 queryRect 순회 → 같은 거리 거름)로 **빌려 쓰는 배열** 하나에 담아 준다.
  //   ⚠돌려준 배열은 다음 `queryCircleScratch` 부름까지만 옳다(모든 트리가 한 배열을 같이 쓴다) — 받은 쪽이 그 배열을 도는 동안
  //     다른 질의를 부르지 않는 자리(벽·바닥·울타리 술어 — 고리 안에서 묻는 것 0)에서만 쓴다.
  queryCircleScratch(cx, cy, r) {
    const n = this._qrInto(cx - r, cy - r, r * 2, r * 2, _qcCand, 0);
    const r2 = r * r; let k = 0;
    for (let i = 0; i < n; i++) { const ref = _qcCand[i]; const dx = ref.x - cx, dy = ref.y - cy; if (dx * dx + dy * dy <= r2) _qcOut[k++] = ref; }
    _qcOut.length = k;
    return _qcOut;
  }
  _qrInto(rx, ry, rw, rh, out, k) {   // `queryRect` 와 같은 순회 · 같은 차례 — 끝 자리를 돌려준다(배열 길이는 안 고친다)
    if (!this.intersects(rx, ry, rw, rh)) return k;
    const E = this.entities;
    for (let i = 0; i < E.length; i++) { const e = E[i]; if (e.x >= rx && e.x < rx + rw && e.y >= ry && e.y < ry + rh) out[k++] = e.ref; }
    if (this.divided) {
      k = this.nw._qrInto(rx, ry, rw, rh, out, k);
      k = this.ne._qrInto(rx, ry, rw, rh, out, k);
      k = this.sw._qrInto(rx, ry, rw, rh, out, k);
      k = this.se._qrInto(rx, ry, rw, rh, out, k);
    }
    return k;
  }

  // 가장 가까운 1개 (rough — bounding box로만 추리고 거리 계산)
  findNearest(cx, cy, maxRadius) {
    const candidates = this.queryCircle(cx, cy, maxRadius);
    let best = null, bestD = maxRadius;
    for (const ref of candidates) {
      const d = Math.hypot(ref.x - cx, ref.y - cy);
      if (d < bestD) { best = ref; bestD = d; }
    }
    return { ref: best, dist: bestD };
  }
}

// ★★[T421 2026-09-26] **증분 판** — 겉 동작은 `Quadtree` 와 한 글자도 안 다르다: 같은 순서로 넣으면 같은 구조가 서고,
//   같은 구조면 조회가 **같은 것을 같은 순서로** 낸다(자식 순회 nw·ne·sw·se · 칸 안은 넣은 순서).
//   다른 것은 둘뿐이다 — ① 칸에 들어간 항목이 **자기가 든 칸**(`_n`)을 기억한다 · ② `nodeFor(x, y)` 가
//   "지금 구조에 새로 넣었다면 들어갈 칸" 을 답한다(삽입 규칙을 그대로 따라 내려간다).
//   ⇒ 몸이 움직여도 **들 칸이 같으면** 구조가 안 바뀐다(칸마다 들어오는 몸의 차례가 같으니 나누기도 같다)
//     ⇒ 항목의 x·y 만 고치면 **새로 세운 나무와 같은 나무**다. 칸이 바뀌면 부르는 쪽이 통째로 다시 세운다.
//   ⚠원판 `Quadtree` 는 **안 건드렸다**(끔 = 한 글자도 안 바뀐 옛 나무).
class QuadtreeInc extends Quadtree {
  subdivide() {
    const hw = this.w / 2, hh = this.h / 2;
    const d = this.depth + 1;
    this.nw = new QuadtreeInc(this.x,      this.y,      hw, hh, this.capacity, d, this.maxDepth);
    this.ne = new QuadtreeInc(this.x + hw, this.y,      hw, hh, this.capacity, d, this.maxDepth);
    this.sw = new QuadtreeInc(this.x,      this.y + hh, hw, hh, this.capacity, d, this.maxDepth);
    this.se = new QuadtreeInc(this.x + hw, this.y + hh, hw, hh, this.capacity, d, this.maxDepth);
    this.divided = true;
    const old = this.entities;
    this.entities = [];
    for (const e of old) this._insertChild(e);
  }
  insert(e) {
    if (!this.contains(e.x, e.y)) return false;
    if (!this.divided) {
      if (this.entities.length < this.capacity || this.depth >= this.maxDepth) {
        this.entities.push(e); e._n = this;
        return true;
      }
      this.subdivide();
    }
    return this._insertChild(e);
  }
  _insertChild(e) {
    if (this.nw.insert(e)) return true;
    if (this.ne.insert(e)) return true;
    if (this.sw.insert(e)) return true;
    if (this.se.insert(e)) return true;
    this.entities.push(e); e._n = this;
    return true;
  }
  // 지금 구조에 (px,py) 를 넣었다면 들어갈 칸 — `insert` 의 길을 그대로 밟는다(뿌리 밖이면 null)
  nodeFor(px, py) {
    if (!this.contains(px, py)) return null;
    let n = this;
    for (;;) {
      if (!n.divided) return n;
      if (n.nw.contains(px, py)) { n = n.nw; continue; }
      if (n.ne.contains(px, py)) { n = n.ne; continue; }
      if (n.sw.contains(px, py)) { n = n.sw; continue; }
      if (n.se.contains(px, py)) { n = n.se; continue; }
      return n;
    }
  }
}

// ★★[T2483 2026-12-31] **무리(청크)째 넣고 빼는 판** — 답은 "켜진 무리를 차례대로 처음부터 넣은 `Quadtree`"와 같다(무엇이 · 어떤 차례로).
//   왜 같나: 원판 나무의 꼴은 넣은 차례와 무관하다 — 칸은 그 네모 안 항목 수가 `capacity` 를 넘을 때만 나뉜다(깊이 상한 앞에서). 칸 안의 차례는 넣은 차례다.
//     ⇒ ① 빼서 수가 `capacity` 이하로 내려온 칸은 도로 접는다(`_fold`) — 나뉨이 새로 지은 나무와 같다.
//       ② 칸 안 차례 = (무리의 순번 `c.r`, 무리 안 순번 `s`). 두 무리가 섞였거나 접힌 칸(`mix`)만, 순번이 바뀐 뒤(`R.ov`) 처음 읽힐 때 다시 세운다.
//   항목 = { x, y, ref, c: 무리, s: 무리 안 순번, _n: 든 칸 }. 무리의 순번 `r` 을 바꾸면 부르는 쪽이 뿌리의 `ov` 를 올린다.
const _liveCmp = (a, b) => a.c.r - b.c.r || a.s - b.s;
class QuadtreeLive extends Quadtree {
  constructor(x, y, w, h, capacity = 8, depth = 0, maxDepth = 8, up = null) {
    super(x, y, w, h, capacity, depth, maxDepth);
    this.up = up; this.R = up ? up.R : this;
    this.n = 0; this.mix = false; this.ov = 1; this.oo = 0;   // `ov` = 순번 판(뿌리 것만 읽는다) · `oo` = 이 칸을 세운 판
  }
  subdivide() {
    const hw = this.w / 2, hh = this.h / 2, d = this.depth + 1, C = this.capacity, M = this.maxDepth;
    this.nw = new QuadtreeLive(this.x,      this.y,      hw, hh, C, d, M, this);
    this.ne = new QuadtreeLive(this.x + hw, this.y,      hw, hh, C, d, M, this);
    this.sw = new QuadtreeLive(this.x,      this.y + hh, hw, hh, C, d, M, this);
    this.se = new QuadtreeLive(this.x + hw, this.y + hh, hw, hh, C, d, M, this);
    this.divided = true;
    const old = this.entities; this.entities = []; this.mix = false;
    for (const e of old) { const k = this._kid(e.x, e.y); if (k) k.insert(e); else this._put(e); }
  }
  _kid(px, py) { return this.nw.contains(px, py) ? this.nw : this.ne.contains(px, py) ? this.ne : this.sw.contains(px, py) ? this.sw : this.se.contains(px, py) ? this.se : null; }
  _put(e) {
    const E = this.entities, l = E.length ? E[E.length - 1] : null;
    if (l && (l.c !== e.c || l.s > e.s)) this.mix = true;
    this.oo = 0; E.push(e); e._n = this;
  }
  insert(e) {
    if (!this.contains(e.x, e.y)) { e._n = null; return false; }
    let q = this;
    for (;;) {
      q.n++;
      if (!q.divided) { if (q.n <= q.capacity || q.depth >= q.maxDepth) { q._put(e); return true; } q.subdivide(); }
      const k = q._kid(e.x, e.y); if (!k) { q._put(e); return true; }
      q = k;
    }
  }
  drop(L, c) {   // 무리 c 의 항목 L 을 다 뺀다 — 칸마다 한 번 훑어 그 무리 것을 한꺼번에(차례 그대로)
    for (let i = 0; i < L.length; i++) {
      const q = L[i]._n; if (!q) continue;   // 뿌리 밖이라 안 들었거나 · 앞 항목이 같은 칸에서 같이 뺐다
      const E = q.entities; let k = 0;
      for (let j = 0; j < E.length; j++) { const e = E[j]; if (e.c === c) e._n = null; else E[k++] = e; }
      const d = E.length - k; E.length = k; if (k < 2) q.mix = false;
      let top = null; for (let u = q; u; u = u.up) { u.n -= d; if (u.divided && u.n <= u.capacity) top = u; }
      if (top) top._fold();
    }
  }
  _fold() {
    const out = []; const go = (q) => { for (const e of q.entities) out.push(e); if (q.divided) { go(q.nw); go(q.ne); go(q.sw); go(q.se); } }; go(this);
    this.divided = false; this.nw = this.ne = this.sw = this.se = null;
    this.entities = out; for (const e of out) e._n = this;
    this.mix = out.length > 1; this.oo = 0;
  }
  _ord() { const E = this.entities; E.sort(_liveCmp); this.oo = this.R.ov; if (E[0].c === E[E.length - 1].c) this.mix = false; }
  queryRect(rx, ry, rw, rh, out = []) {   // 원판과 같은 순회(머리에서 차례만 세운다)
    if (!this.intersects(rx, ry, rw, rh)) return out;
    if (this.mix && this.oo !== this.R.ov) this._ord();
    for (const e of this.entities) if (e.x >= rx && e.x < rx + rw && e.y >= ry && e.y < ry + rh) out.push(e.ref);
    if (this.divided) { this.nw.queryRect(rx, ry, rw, rh, out); this.ne.queryRect(rx, ry, rw, rh, out); this.sw.queryRect(rx, ry, rw, rh, out); this.se.queryRect(rx, ry, rw, rh, out); }
    return out;
  }
  _qrInto(rx, ry, rw, rh, out, k) {
    if (!this.intersects(rx, ry, rw, rh)) return k;
    if (this.mix && this.oo !== this.R.ov) this._ord();
    const E = this.entities;
    for (let i = 0; i < E.length; i++) { const e = E[i]; if (e.x >= rx && e.x < rx + rw && e.y >= ry && e.y < ry + rh) out[k++] = e.ref; }
    if (this.divided) { k = this.nw._qrInto(rx, ry, rw, rh, out, k); k = this.ne._qrInto(rx, ry, rw, rh, out, k); k = this.sw._qrInto(rx, ry, rw, rh, out, k); k = this.se._qrInto(rx, ry, rw, rh, out, k); }
    return k;
  }
}
// 두 나무가 칸 꼴 · 칸 안 차례까지 같은가(verify · 하네스) — 같으면 '' · 다르면 까닭
function sameTree(A, B) {
  if (A.mix && A.oo !== A.R.ov) A._ord();
  if (A.divided !== B.divided) return `나뉨 ${A.depth} ${A.x},${A.y} ${A.divided}/${B.divided}`;
  if (A.entities.length !== B.entities.length) return `수 ${A.depth} ${A.x},${A.y} ${A.entities.length}/${B.entities.length}`;
  for (let i = 0; i < A.entities.length; i++) { const a = A.entities[i], b = B.entities[i]; if (a.ref !== b.ref || !Object.is(a.x, b.x) || !Object.is(a.y, b.y)) return `차례 ${A.depth} ${A.x},${A.y} @${i}`; }
  if (A.divided) for (const k of ['nw', 'ne', 'sw', 'se']) { const w = sameTree(A[k], B[k]); if (w) return w; }
  return '';
}

module.exports = { Quadtree, QuadtreeInc, QuadtreeLive, sameTree };
