'use strict';
// Derived caches only: exact floating point questions and the canonical predicate
// generation. Neither the spiral's order nor its existing radius changes.
function create(state, cellPx) {
  let epoch = null;
  const bodies = new WeakMap(), rings = new Map();
  const stats = { ask: 0, hit: 0, solve: 0, skipped: 0, probes: 0, generation: 0 };
  function generation() {
    const d = state.deps;
    if (!epoch || epoch.rect !== state._warRectCells || epoch.terr !== state._warTerrMemo || epoch.tree !== state._warTreeMemo || epoch.no !== state._warNoCollide || epoch.stand !== d.standCellNear || epoch.terrain !== d.isTerrainBlockedLocal || epoch.trees !== d.treeCellBlocked) {
      epoch = { rect:state._warRectCells, terr:state._warTerrMemo, tree:state._warTreeMemo, no:state._warNoCollide,
        stand:d.standCellNear, terrain:d.isTerrainBlockedLocal, trees:d.treeCellBlocked, token:{}, closed:new Set() };
      stats.generation++;
    }
    return epoch;
  }
  function index() {
    const gen = generation();
    return {
      ring(r) {
        let a = rings.get(r); if (a) return a;
        a = [];
        for (let i=0;i<8*r;i++) { const th=(2*Math.PI*i)/(8*r);a.push(Math.cos(th)*r*cellPx,Math.sin(th)*r*cellPx); }
        rings.set(r,a); return a;
      },
      blocked(B,x,y) {
        stats.probes++;
        const k=Math.floor(x/cellPx)*65536+Math.floor(y/cellPx);
        if (gen.closed.has(k)) { stats.skipped++; return true; }
        const yes=B(x,y); if (yes) gen.closed.add(k); return yes;
      }
    };
  }
  function target(body, tx, ty, slow, reuse) {
    stats.ask++;
    const gen=generation();
    // With no canonical generation (e.g. a harness replacing a live predicate),
    // ask the original path rather than making an unverifiable cache promise.
    if (!body || !gen.rect || gen.no) { stats.solve++; return slow(tx,ty); }
    const old=bodies.get(body);
    if(old && old.gen===gen.token && Object.is(old.tx,tx) && Object.is(old.ty,ty) && (!reuse || reuse(old.meta,tx,ty))) { stats.hit++; return {...old.answer}; }
    stats.solve++; const answer=slow(tx,ty);bodies.set(body,{gen:gen.token,tx,ty,answer:{...answer},meta:slow.meta});return answer;
  }
  return { target, index, stats };
}
module.exports={create};
