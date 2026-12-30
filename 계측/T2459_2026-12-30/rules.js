// [T2459] 붙들기 꼴 견줌 — mk(이름, 막힘 함수, 낱말 → 세계 쪽) → (서버 답) → 화면이 쓸 답. off = 그대로 · on = 제품 · a<칸>-<각> = 모르는 쪽은 <칸> 걸음 · 아는 쪽은 낱말 가운데에서 <각>도까지
'use strict';
const DW = require('../../public/dir-word.js'), W8 = ['해 뜨는 쪽', '해 뜨는 남쪽', '남쪽', '해 지는 남쪽', '해 지는 쪽', '해 지는 북쪽', '북쪽', '해 뜨는 북쪽'];
module.exports = (rule, open, ctr) => {
  if (rule === 'off') return (A) => A;
  if (rule === 'on') { const P = require('./product.js')(open), f = P.ans; f.word = P.word; return f; }
  const [, L, D, G] = /^a([\d.]+)-([\d.]+)(?:-g(\d+))?$/.exec(rule), R = +L, W = +D, gd = +(G || 4); let H = null;
  const ang = (w, x, y) => { const s = DW.worldToScreen(x, y); let d = Math.abs(Math.atan2(s.y, s.x) * 180 / Math.PI - W8.indexOf(w) * 45) % 360; return d > 180 ? 360 - d : d; };
  const free = (w, x, y, n) => { const u = ctr.get(w); let px = x, py = y; for (let k = 1; k <= n * 4; k++) { const nx = x + u[0] * 8 * k, ny = y + u[1] * 8 * k; if (!open(px, py, nx, ny)) return false; px = nx; py = ny; } return true; };
  return (A) => {
    if (!A.ok || !A.dir) { H = null; return A; }
    const set = () => { H = { w: A.dir, item: A.item, gx: A.gx, gy: A.gy, leg: A.n ? A : null, f: null }; return A; };
    if (!H || H.item !== A.item || H.gx !== A.gx || H.gy !== A.gy) return set();
    if (H.w === A.dir) { return set(); }
    if (A.n) { const o = H.leg; if (!o) return set(); const x = o.ex - A.x, y = o.ey - A.y, n = Math.round(Math.hypot(x, y) / 32); if (n < 1 || ang(H.w, x, y) > W || !free(H.w, A.x, A.y, Math.min(n, gd))) return set(); return Object.assign({}, A, { dir: H.w, n, steps: Math.max(n, A.steps), ex: o.ex, ey: o.ey }); }
    const c = Math.abs(W8.indexOf(A.dir) - W8.indexOf(H.w)); if (c !== 1 && c !== 7) return set();
    if (!A.around && A.ex != null) { if (ang(H.w, A.ex - A.x, A.ey - A.y) > W || !free(H.w, A.x, A.y, gd)) return set(); return Object.assign({}, A, { dir: H.w }); }
    if (!H.f) H.f = [A.x, A.y]; if (Math.hypot(A.x - H.f[0], A.y - H.f[1]) / 32 >= Math.min(R, A.steps) || !free(H.w, A.x, A.y, gd)) return set();
    return Object.assign({}, A, { dir: H.w });
  };
};
