// [T2338] 물 그림의 **고치기 앞 글** — `public/client/10-r1-terrain.js`(main e4581e5f3)의 `WF_N` 부터 `_drawPrisms` 까지 그대로(주석만 뺌 · `_hardTerrain` 선언은 바깥 것을 쓰려고 뺌).
//   하네스(`e2e-t2338-water-same` · `test-t2338-water-cost`)가 지금 글과 **화소 · 비트까지** 맞대는 기준이다. 고치지 않는다 — 물 그림을 일부러 바꾸는 카드가 새로 뜬다.
//   페이지 · vm 안에서 부른다: 클라 조각의 이름(`_t19` · `uiCfg` · `isWaterAtAbs` …)을 바깥에서 읽는다. 캐시 · GL 캔버스는 제 것을 따로 쥔다.
function t2338OldWater() {
  const WF_N = 128;
  const WF_QUANT = 16;
  const WATER_DROP = 5;
  const WF_DEPTH_MAX = 6;
  const WF_ASK_MS = 9;
  const WF_ASK_R = 40;
  let _wfOrd = null;
  function _wfOrder(N) {
    if (_wfOrd && _wfOrd.N === N) return _wfOrd.a;
    const c = (N - 1) / 2, list = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const d = Math.max(Math.abs(i - c), Math.abs(j - c));
      if (d > WF_ASK_R) continue;
      list.push([j * N + i, d]);
    }
    list.sort((p, q2) => p[1] - q2[1]);
    _wfOrd = { N, a: Int32Array.from(list.map((v) => v[0])) };
    return _wfOrd.a;
  }
  const _wfCache = { key: null, ox: 0, oy: 0, bbox: null, rect: null, pending: false };
  let _flowCellCache = new Map();
  let _flowCellOld = new Map();
  let _riverSegs = null;
  function _buildRiverSegs() {
    _riverSegs = [];
    try {
      const H = _hardTerrain;
      for (const zid in (H || {})) {
        const z = zonesMeta[zid]; if (!z) continue;
        const ox = z.worldOffsetX, oy = z.worldOffsetY || 0;
        for (const r of (H[zid].rivers || [])) {
          let acc = 0;
          for (let i = 0; i + 1 < r.path.length; i++) {
            const a = r.path[i].pos, b = r.path[i + 1].pos;
            const wa = r.path[i].width || 0, wb = r.path[i + 1].width || 0;
            const sl = Math.hypot(b[0] - a[0], b[1] - a[1]);
            _riverSegs.push([ox + a[0], oy + a[1], ox + b[0], oy + b[1], i / Math.max(1, r.path.length - 2), wa, wb, acc, sl]);
            acc += sl;
          }
        }
      }
    } catch (e) { console.warn('[water] rivers 읽기 실패:', e.message); }
    return _riverSegs;
  }
  const FLOW_R = 1800;
  const _segGrid = { B: 1024, map: null, ux: null, uy: null, built: 0 };
  function _buildSegGrid(segs) {
    const B = _segGrid.B, m = new Map();
    const ux = new Float32Array(segs.length), uy = new Float32Array(segs.length);
    for (let i = 0; i < segs.length; i++) {
      const s2 = segs[i];
      const x0 = Math.floor(Math.min(s2[0], s2[2]) / B), x1 = Math.floor(Math.max(s2[0], s2[2]) / B);
      const y0 = Math.floor(Math.min(s2[1], s2[3]) / B), y1 = Math.floor(Math.max(s2[1], s2[3]) / B);
      for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
        const k = gx + ',' + gy; let a = m.get(k); if (!a) m.set(k, a = []); a.push(i);
      }
      const dx = s2[2] - s2[0], dy = s2[3] - s2[1], L = Math.sqrt(dx * dx + dy * dy) || 1;
      ux[i] = dx / L; uy[i] = dy / L;
    }
    _segGrid.map = m; _segGrid.ux = ux; _segGrid.uy = uy; _segGrid.built = segs.length;
    return m;
  }
  function _flowAtCell(cx, cy) {
    const k = cx + '_' + cy;
    const hit = _flowCellCache.get(k); if (hit) return hit;
    const old = _flowCellOld.get(k); if (old) { _flowCellCache.set(k, old); return old; }
    const segs = _riverSegs || _buildRiverSegs();
    if (!_segGrid.map || _segGrid.built !== segs.length) _buildSegGrid(segs);
    const px = cx * 32 + 16, py = cy * 32 + 16;
    const B = _segGrid.B;
    const _slow = !!_t19.slowFlow;
    const g0x = _slow ? 0 : Math.floor((px - FLOW_R) / B), g1x = _slow ? -1 : Math.floor((px + FLOW_R) / B);
    const g0y = Math.floor((py - FLOW_R) / B), g1y = Math.floor((py + FLOW_R) / B);
    let best = Infinity, bx = 0, by = 0, bi = Infinity, bhw = 1, bd2 = Infinity, bs = 0;
    const SU = _segGrid.ux, SV = _segGrid.uy;
    const _raw = !!_t19.flowRawDist;
    const _one = (si) => {
      const s2 = segs[si], ax = s2[0], ay = s2[1], dx = s2[2] - ax, dy = s2[3] - ay;
      const L2 = dx * dx + dy * dy || 1;
      let t = ((px - ax) * dx + (py - ay) * dy) / L2; t = t < 0 ? 0 : (t > 1 ? 1 : t);
      const qx = ax + t * dx - px, qy = ay + t * dy - py, d2 = qx * qx + qy * qy;
      const hw = Math.max(48, ((s2[5] + (s2[6] - s2[5]) * t) || 96) * 0.5);
      const sc = _raw ? d2 : d2 / (hw * hw);
      if (sc < best || (sc === best && si < bi)) { best = sc; bi = si; bx = SU[si]; by = SV[si]; bhw = hw; bd2 = d2; bs = s2[7] + t * s2[8]; }
    };
    if (_slow) { for (let si = 0; si < segs.length; si++) _one(si); }
    for (let gy = g0y; gy <= g1y; gy++) for (let gx = g0x; gx <= g1x; gx++) {
      const arr = _segGrid.map.get(gx + ',' + gy); if (!arr) continue;
      for (let n = 0; n < arr.length; n++) _one(arr[n]);
    }
    const dist = Math.sqrt(bd2);
    let w;
    if (_raw) {
      w = dist > 1400 ? 0 : (dist > 700 ? (1400 - dist) / 700 : 1);
    } else {
      const u = dist / bhw;
      w = dist > FLOW_R ? 0 : (u > 1 ? Math.max(0, 2 - u) : 1);
    }
    const v = [bx * w, by * w, dist / bhw, bs];
    if (_flowCellCache.size > 200000) { _flowCellOld = _flowCellCache; _flowCellCache = new Map(); }
    _flowCellCache.set(k, v);
    return v;
  }
  const _wfPrev = { ox: 0, oy: 0, wet: null };
  const _ZERO2 = [0, 0, 99, 0];
  const _WF_NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function _buildFlowTex(gl, ocx, ocy) {
    const N = WF_N, wet = new Uint8Array(N * N), dep = new Float32Array(N * N).fill(255);
    const q = new Int32Array(N * N); let qh = 0, qt = 0;
    const P = _t19.slowFlow ? null : _wfPrev.wet, dxp = ocx - _wfPrev.ox, dyp = ocy - _wfPrev.oy;
    let reused = 0, asked = 0, pending = 0;
    const _tw0 = performance.now();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const pi = i + dxp, pj = j + dyp;
      const pv = (P && pi >= 0 && pj >= 0 && pi < N && pj < N) ? P[pj * N + pi] : 2;
      wet[j * N + i] = pv; if (pv !== 2) reused++;
    }
    const ord = _wfOrder(N);
    const slow = !!_t19.slowFlow, tEnd = _tw0 + WF_ASK_MS;
    const M = slow ? N * N : ord.length;
    for (let n = 0; n < M; n++) {
      const o = slow ? n : ord[n];
      if (wet[o] !== 2) continue;
      if (!slow && (n & 63) === 0 && performance.now() > tEnd) break;
      const i = o % N, j = (o / N) | 0;
      asked++; wet[o] = isWaterAtAbs((ocx + i) * 32 + 16, (ocy + j) * 32 + 16) ? 1 : 0;
    }
    for (let n = 0; n < M; n++) if (wet[slow ? n : ord[n]] === 2) pending++;
    for (let o = 0; o < N * N; o++) if (wet[o] !== 1) { dep[o] = 0; q[qt++] = o; }
    _wfPrev.ox = ocx; _wfPrev.oy = ocy; _wfPrev.wet = wet;
    window.__wfReuse = reused; window.__wfAsked = asked; window.__wfPending = pending;
    window.__wfWetMs = performance.now() - _tw0;
    while (qh < qt) {
      const p2 = q[qh++], i = p2 % N, j = (p2 / N) | 0, d = dep[p2] + 1;
      if (d > WF_DEPTH_MAX) continue;
      if (i > 0 && dep[p2 - 1] > d) { dep[p2 - 1] = d; q[qt++] = p2 - 1; }
      if (i < N - 1 && dep[p2 + 1] > d) { dep[p2 + 1] = d; q[qt++] = p2 + 1; }
      if (j > 0 && dep[p2 - N] > d) { dep[p2 - N] = d; q[qt++] = p2 - N; }
      if (j < N - 1 && dep[p2 + N] > d) { dep[p2 + N] = d; q[qt++] = p2 + N; }
    }
    const lin = new Uint8Array(N * N * 4), msk = new Uint8Array(N * N * 4);
    const _tf0 = performance.now(); let _flowN = 0;
    const fdx = new Float32Array(N * N), fdy = new Float32Array(N * N), phi = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const p2 = j * N + i;
      if (wet[p2] !== 1) continue;
      _flowN++;
      const f = _flowAtCell(ocx + i, ocy + j);
      fdx[p2] = f[0]; fdy[p2] = f[1]; phi[p2] = f[3] || 0;
    }
    const _tp0 = performance.now();
    if (!_t19.dirRawCell) {
      let ax = fdx, ay = fdy;
      for (let pass = 0; pass < 2; pass++) {
        const bx2 = new Float32Array(N * N), by2 = new Float32Array(N * N);
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const p2 = j * N + i; if (wet[p2] !== 1) continue;
          const cL = Math.hypot(ax[p2], ay[p2]);
          const cux = cL > 1e-6 ? ax[p2] / cL : 0, cuy = cL > 1e-6 ? ay[p2] / cL : 0;
          let sx = 0, sy = 0, n2 = 0;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const jj = j + dj, ii = i + di; if (jj < 0 || ii < 0 || jj >= N || ii >= N) continue;
            const q = jj * N + ii; if (wet[q] !== 1) continue;
            const L2 = Math.hypot(ax[q], ay[q]); if (L2 < 1e-6) continue;
            const qux = ax[q] / L2, quy = ay[q] / L2;
            if (!_t19.shearRaw && cL > 1e-6 && (qux * cux + quy * cuy) <= 0) continue;
            sx += qux; sy += quy; n2++;
          }
          const L3 = Math.hypot(sx, sy);
          const mag = Math.hypot(ax[p2], ay[p2]);
          if (n2 && L3 > 1e-6) { bx2[p2] = sx / L3 * mag; by2[p2] = sy / L3 * mag; }
          else { bx2[p2] = ax[p2]; by2[p2] = ay[p2]; }
        }
        ax = bx2; ay = by2;
      }
      fdx.set(ax); fdy.set(ay);
    }
    const ITER = _t19.phaseRelax == null ? 36 : _t19.phaseRelax;
    for (let it = 0; it < ITER; it++) {
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
        const p2 = j * N + i; if (wet[p2] !== 1) continue;
        let acc2 = 0, n2 = 0;
        const cL0 = Math.hypot(fdx[p2], fdy[p2]);
        if (cL0 < 1e-6) continue;
        const cux0 = fdx[p2] / cL0, cuy0 = fdy[p2] / cL0;
        for (const [di, dj] of _WF_NB) {
          const q = (j + dj) * N + (i + di); if (wet[q] !== 1) continue;
          const qL = Math.hypot(fdx[q], fdy[q]); if (qL < 1e-6) continue;
          if (_t19.shearRaw) {
            const ux = (fdx[p2] + fdx[q]) * 0.5, uy = (fdy[p2] + fdy[q]) * 0.5;
            const L2 = Math.hypot(ux, uy); if (L2 < 1e-6) continue;
            acc2 += phi[q] + 32 * (di * ux + dj * uy) / L2; n2++; continue;
          }
          if ((fdx[q] * cux0 + fdy[q] * cuy0) / qL <= 0) continue;
          acc2 += phi[q] + 32 * (di * cux0 + dj * cuy0); n2++;
        }
        if (n2) phi[p2] = acc2 / n2;
      }
    }
    window.__wfPhiMs = performance.now() - _tp0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const p2 = j * N + i;
      let sd = 0, n = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const jj = j + dj, ii = i + di; if (jj < 0 || ii < 0 || jj >= N || ii >= N) continue;
        sd += Math.min(WF_DEPTH_MAX, dep[jj * N + ii]); n++;
      }
      const d01 = (sd / n) / WF_DEPTH_MAX;
      lin[p2 * 4] = ((fdx[p2] * 0.5 + 0.5) * 255) | 0;
      lin[p2 * 4 + 1] = ((fdy[p2] * 0.5 + 0.5) * 255) | 0;
      lin[p2 * 4 + 2] = (Math.min(1, d01) * 255) | 0;
      lin[p2 * 4 + 3] = 255;
      msk[p2 * 4] = lin[p2 * 4]; msk[p2 * 4 + 1] = lin[p2 * 4 + 1];
      msk[p2 * 4 + 2] = wet[p2] === 1 ? ((((phi[p2] % 64) + 64) % 64) / 64 * 255) | 0 : 0;
      msk[p2 * 4 + 3] = wet[p2] === 1 ? 255 : 0;
    }
    window.__wfFlowMs = performance.now() - _tf0; window.__wfFlowN = _flowN;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (wet[j * N + i] === 1) {
      const cx = ocx + i, cy = ocy + j;
      if (cx < bx0) bx0 = cx; if (cx > bx1) bx1 = cx;
      if (cy < by0) by0 = cy; if (cy > by1) by1 = cy;
    }
    return { lin, msk, bbox: bx1 < bx0 ? null : [bx0, by0, bx1 + 1, by1 + 1], pending };
  }
  const WATER_VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const WATER_FS = [
    'precision highp float;',
    'uniform vec2 uRes; uniform vec2 uCam; uniform float uT; uniform float uPx;',
    'uniform sampler2D uLin; uniform sampler2D uMsk; uniform float uFuzz;',
    'uniform vec4 uDbg;',
    'uniform vec3 uRip; uniform vec3 uRip1; uniform float uDith; uniform float uSnap; uniform float uDirLin; uniform vec2 uDirC; uniform float uPhLeg; uniform float uDirNear;',
    'uniform vec2 uOrig; uniform float uN; uniform float uDrop;',
    'uniform float uPre;',
    'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);',
    '  vec2 a=mod(i,per), b=mod(i+vec2(1,0),per), c=mod(i+vec2(0,1),per), d=mod(i+vec2(1,1),per);',
    '  return mix(mix(h2(a),h2(b),u.x),mix(h2(c),h2(d),u.x),u.y);}',
    'vec2 cellUV(vec2 w){return (w/32.0-uOrig)/uN;}',
    'vec2 fuzzW(vec2 p){ if(uFuzz<0.01) return p;',
    '  return p + (vec2(vn(p/8.0,64.0), vn(p/8.0+vec2(37.3,11.9),64.0))-0.5)*uFuzz; }',
    'void main(){',
    '  float ix = gl_FragCoord.x*uPx - uRes.x*0.5 + uCam.x;',
    '  float sy = (uRes.y-gl_FragCoord.y*uPx) - uRes.y*0.5 + uCam.y;',
    '  float iy = sy - uDrop;',
    '  vec2 w = vec2((2.0*iy+ix)*0.5,(2.0*iy-ix)*0.5);',
    '  vec2 uv = cellUV(w);',
    '  if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0) discard;',
    "  if(uPre>0.5 && uFuzz<26.0){ float R=1.6+0.5*uFuzz+1.0;",
    "    if(texture2D(uMsk,cellUV(w+vec2(-R,-R))).a<0.5 && texture2D(uMsk,cellUV(w+vec2(R,-R))).a<0.5 &&",
    "       texture2D(uMsk,cellUV(w+vec2(-R,R))).a<0.5 && texture2D(uMsk,cellUV(w+vec2(R,R))).a<0.5) discard; }",
    '  float cov=0.0;',
    '  cov += step(0.5, texture2D(uMsk, cellUV(fuzzW(w+vec2( 1.6, 0.6)))).a);',
    '  cov += step(0.5, texture2D(uMsk, cellUV(fuzzW(w+vec2(-1.6,-0.6)))).a);',
    '  cov += step(0.5, texture2D(uMsk, cellUV(fuzzW(w+vec2( 0.6,-1.6)))).a);',
    '  cov += step(0.5, texture2D(uMsk, cellUV(fuzzW(w+vec2(-0.6, 1.6)))).a);',
    '  cov *= 0.25;',
    '  vec2 wg = vec2((2.0*sy+ix)*0.5,(2.0*sy-ix)*0.5);',
    '  vec2 uvg = cellUV(wg);',
    '  if(uvg.x>=0.0&&uvg.y>=0.0&&uvg.x<=1.0&&uvg.y<=1.0){ float cg=0.0;',
    '    cg += step(0.5, texture2D(uMsk, cellUV(fuzzW(wg+vec2( 1.6, 0.6)))).a);',
    '    cg += step(0.5, texture2D(uMsk, cellUV(fuzzW(wg+vec2(-1.6,-0.6)))).a);',
    '    cg += step(0.5, texture2D(uMsk, cellUV(fuzzW(wg+vec2( 0.6,-1.6)))).a);',
    '    cg += step(0.5, texture2D(uMsk, cellUV(fuzzW(wg+vec2(-0.6, 1.6)))).a);',
    '    cov = min(cov, cg*0.25); }',
    '  if(cov <= 0.001) discard;',
    '  vec4 L = texture2D(uLin,uv);',
    '  vec4 M = texture2D(uMsk,uv);',
    '  vec2 dir = mix(L.rg, M.rg, uDirNear)*2.0-1.0; float depth = L.b;',
    '  float fl = length(dir);',
    '  float ADV = 64.0;',
    '  vec2 wl = w - uOrig*32.0;',
    '  vec2 cc = (floor(w/32.0)+0.5)*32.0;',
    '  float al;',
    '  if(fl < 0.08){ float e=1.0/uN;',
    '    float gx=texture2D(uLin,uv+vec2(e,0)).b-texture2D(uLin,uv-vec2(e,0)).b;',
    '    float gy=texture2D(uLin,uv+vec2(0,e)).b-texture2D(uLin,uv-vec2(0,e)).b;',
    '    vec2 g2=vec2(gx,gy); dir = length(g2)>0.0001? -normalize(g2) : vec2(1.0,0.0);',
    '    if(uSnap>0.5){ float aa=atan(dir.y,dir.x); float st=6.2831853/uSnap;',
    '      aa=floor(aa/st+0.5)*st; dir=vec2(cos(aa),sin(aa)); }',
    '    al = -depth*192.0; }',
    '  else { dir = dir/fl;',
    '    al = M.b*64.0 + dot(w-cc,dir); }',
    '  if(max(uDirLin,uPhLeg)>0.5) al = dot(w,dir);',
    '  al -= ADV*uT;',
    '  float crn = vn(wl/32.0+vec2(3.0,7.0),16.0)-0.5;',
    '  float cr = max(uDirLin,uPhLeg)>0.5 ? dot(w,vec2(-dir.y,dir.x)) : 0.0;',
    '  float ampMod = 0.45+0.9*vn(wl/32.0,16.0);',
    '  float A1=0.85*ampMod, A2=0.55*ampMod;',
    '  float p1 = al*(6.2831853/64.0)+cr*0.02+crn*1.1*(1.0-max(uDirLin,uPhLeg));',
    '  float p2 = al*(6.2831853/32.0)+cr*0.07+crn*3.2*(1.0-max(uDirLin,uPhLeg));',
    '  vec2 ad = mix(uDirC, dir, max(uDirLin,uPhLeg));',
    '  float n1 = vn((wl-ADV*uT*ad)/uRip1.x,uRip1.y)-0.5;',
    '  float n2 = vn((wl-ADV*uT*ad)/uRip.x+vec2(17.0,9.0),uRip.y)-0.5;',
    '  float s1 = A1*cos(p1)*(6.2831853/64.0), s2 = A2*cos(p2)*(6.2831853/32.0);',
    '  float sn = n1*uRip1.z+n2*uRip.z;',
    '  float sw = -(s1+s2)*uDbg.z - sn*uDbg.w;',
    '  vec3 nrm = normalize(vec3(sw*dir.x, sw*dir.y, 1.0));',
    '  vec3 Ld = normalize(vec3(-0.42,-0.58,0.70));',
    '  vec3 Vd = normalize(vec3(0.5,-0.5,0.707));',
    '  vec3 Hd = normalize(Ld+Vd);',
    '  float diff = max(0.0,dot(nrm,Ld));',
    '  float spec = pow(max(0.0,dot(nrm,Hd)),90.0)*(0.55+0.45*depth)*uDbg.x;',
    '  float r = 26.0+(95.0-26.0)*(1.0-depth)*0.8;',
    '  float g = 64.0+(150.0-64.0)*(1.0-depth)*0.8;',
    '  float b = 96.0+(150.0-96.0)*(1.0-depth)*0.55;',
    '  r = r*(0.55+0.5*diff)+118.0*0.16; g = g*(0.55+0.5*diff)+140.0*0.16; b = b*(0.6+0.45*diff)+160.0*0.20;',
    '  r += spec*230.0; g += spec*240.0; b += spec*245.0;',
    '  float e2=1.0/uN; float wa;',
    '  float mN = texture2D(uMsk,uv-vec2(0.0,e2)).a, mW = texture2D(uMsk,uv-vec2(e2,0.0)).a;',
    '  float ec = 99.0;',
    '  vec2 lc = fract(w/32.0)*32.0;',
    '  if(mN<0.5) ec=min(ec,lc.y);',
    '  if(mW<0.5) ec=min(ec,lc.x);',
    '  float shore = clamp(ec/7.0,0.0,1.0);',
    '  if(shore<1.0){ float fo=vn(wl/4.0+vec2(99.0,0.0),128.0);',
    '    float foam=max(0.0,(1.0-shore)*1.25*(fo-0.28))*1.5*uDbg.y; foam=min(0.85,foam);',
    '    r=r*(1.0-foam)+232.0*foam; g=g*(1.0-foam)+238.0*foam; b=b*(1.0-foam)+240.0*foam; }',
    '  float dth = (h2(gl_FragCoord.xy)-0.5)*uDith;',
    '  r += dth; g += dth; b += dth;',
    '  wa = min(1.0, 0.42+0.58*depth);',
    '  wa *= cov;',
    '  gl_FragColor = vec4(r/255.0*wa, g/255.0*wa, b/255.0*wa, wa);',
    '}',
  ].join('\n');
  const _wgl = { cv: null, gl: null, prog: null, ok: null, uni: {}, texL: null, texM: null };
  let _waterT0 = null;
  function _waterInit() {
    if (_wgl.ok !== null) return _wgl.ok;
    try {
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
      if (!gl) throw new Error('webgl 없음');
      const mk = (t, src) => { const s2 = gl.createShader(t); gl.shaderSource(s2, src); gl.compileShader(s2);
        if (!gl.getShaderParameter(s2, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s2)); return s2; };
      const pr = gl.createProgram();
      gl.attachShader(pr, mk(gl.VERTEX_SHADER, WATER_VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, WATER_FS));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const u of ['uRes', 'uCam', 'uT', 'uPx', 'uLin', 'uMsk', 'uOrig', 'uN', 'uDrop', 'uFuzz', 'uDbg', 'uRip', 'uRip1', 'uDith', 'uSnap', 'uDirLin', 'uDirC', 'uPhLeg', 'uDirNear', 'uPre']) _wgl.uni[u] = gl.getUniformLocation(pr, u);
      const mkTex = (filt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t; };
      _wgl.texL = mkTex(gl.LINEAR); _wgl.texM = mkTex(gl.NEAREST);
      gl.uniform1i(_wgl.uni.uLin, 0); gl.uniform1i(_wgl.uni.uMsk, 1);
      gl.uniform1f(_wgl.uni.uN, WF_N); gl.uniform1f(_wgl.uni.uDrop, WATER_DROP);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      _wgl.cv = cv; _wgl.gl = gl; _wgl.prog = pr; _wgl.ok = true;
      console.log('[water] WebGL 물 레이어 준비');
    } catch (e) {
      console.warn('[water] WebGL 불가 — 단색 폴백:', e.message); _wgl.ok = false;
    }
    return _wgl.ok;
  }
  function _t1052Cheap() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.waterCheap === true); }
  function _t1052WetOnScreen(W2, H2, camX2, camY2) {
    const M = _wfCache.msk, N = WF_N, ox = _wfCache.ox, oy = _wfCache.oy;
    const ix0 = camX2 - W2 / 2, ix1 = camX2 + W2 / 2, sy0 = camY2 - H2 / 2, sy1 = camY2 + H2 / 2;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const ix of [ix0, ix1]) for (const iy of [sy0 - WATER_DROP, sy1]) { const wx = (2 * iy + ix) / 2, wy = (2 * iy - ix) / 2;
      if (wx < a0) a0 = wx; if (wx > a1) a1 = wx; if (wy < b0) b0 = wy; if (wy > b1) b1 = wy; }
    const i0 = Math.max(0, Math.floor(a0 / 32) - ox - 1), i1 = Math.min(N - 1, Math.floor(a1 / 32) - ox + 1);
    const j0 = Math.max(0, Math.floor(b0 / 32) - oy - 1), j1 = Math.min(N - 1, Math.floor(b1 / 32) - oy + 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (M[(j * N + i) * 4 + 3] >= 128) return true;
    return false;
  }
  function _t891Half() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.waterHalf === true); }
  function _drawWaterLayer(ctx2, W2, H2, camX2, camY2, tSec) {
    if (!_waterInit()) return false;
    const gl = _wgl.gl;
    const S = _t891Half() ? 2 : 1;
    const CW = Math.ceil(W2 / S), CH = Math.ceil(H2 / S);
    if (_wgl.cv.width !== CW || _wgl.cv.height !== CH) { _wgl.cv.width = CW; _wgl.cv.height = CH; }
    gl.viewport(0, 0, CW, CH);
    const wpt = { wx: (2 * camY2 + camX2) / 2, wy: (2 * camY2 - camX2) / 2 };
    const ocx = Math.floor(wpt.wx / 32 / WF_QUANT) * WF_QUANT - (WF_N >> 1);
    const ocy = Math.floor(wpt.wy / 32 / WF_QUANT) * WF_QUANT - (WF_N >> 1);
    const key = ocx + '_' + ocy;
    if (_wfCache.key !== key || _wfCache.pending) {
      const _t0 = performance.now();
      const t = _buildFlowTex(gl, ocx, ocy);
      const _ms = performance.now() - _t0;
      window.__wfBuildMs = _ms;
      window.__wfBuildN = (window.__wfBuildN || 0) + 1;
      window.__wfBuildSum = (window.__wfBuildSum || 0) + _ms;
      if (window.__wfBuildN === 1) { window.__wfFirstMs = _ms; }
      else { window.__wfBuildMax = Math.max(window.__wfBuildMax || 0, _ms); window.__wfSteadyN = (window.__wfSteadyN || 0) + 1; window.__wfSteadySum = (window.__wfSteadySum || 0) + _ms; }
      window.__wfLast = { ms: _ms, wet: window.__wfWetMs || 0, reuse: window.__wfReuse || 0 };
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, _wgl.texL);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, WF_N, WF_N, 0, gl.RGBA, gl.UNSIGNED_BYTE, t.lin);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, _wgl.texM);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, WF_N, WF_N, 0, gl.RGBA, gl.UNSIGNED_BYTE, t.msk);
      _wfCache.key = key; _wfCache.ox = ocx; _wfCache.oy = ocy; _wfCache.bbox = t.bbox;
      _wfCache.msk = t.msk;
      _wfCache.pending = (t.pending || 0) > 0;
      window.__wfPendN = t.pending || 0;
    }
    const bb = _wfCache.bbox;
    if (!bb) return false;
    let sx0 = 1e9, sy0 = 1e9, sx1 = -1e9, sy1 = -1e9;
    for (const [cx, cy] of [[bb[0], bb[1]], [bb[2], bb[1]], [bb[0], bb[3]], [bb[2], bb[3]]]) {
      const wx = cx * 32, wy = cy * 32;
      const ix = wx - wy - camX2 + W2 / 2, iy = (wx + wy) / 2 - camY2 + H2 / 2;
      if (ix < sx0) sx0 = ix; if (ix > sx1) sx1 = ix;
      if (iy < sy0) sy0 = iy; if (iy > sy1) sy1 = iy;
    }
    sy0 -= WATER_DROP + 2; sy1 += 2;
    const rx0 = Math.max(0, Math.floor(sx0)), ry0 = Math.max(0, Math.floor(sy0));
    const rx1 = Math.min(W2, Math.ceil(sx1)), ry1 = Math.min(H2, Math.ceil(sy1));
    if (rx1 <= rx0 || ry1 <= ry0) return false;
    const gx0 = Math.floor(rx0 / S), gy0 = Math.floor(ry0 / S), gx1 = Math.ceil(rx1 / S), gy1 = Math.ceil(ry1 / S);
    const rw = gx1 - gx0, rh = gy1 - gy0;
    if (_t1052Cheap() && _wfCache.msk && !_t1052WetOnScreen(W2, H2, camX2, camY2)) { _wfCache.rect = [gx0 * S, gy0 * S, rw * S, rh * S]; return true; }
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(gx0, CH - gy1, rw, rh);
    gl.uniform2f(_wgl.uni.uRes, W2, H2);
    gl.uniform1f(_wgl.uni.uPx, S);
    gl.uniform2f(_wgl.uni.uCam, camX2, camY2);
    gl.uniform2f(_wgl.uni.uOrig, _wfCache.ox, _wfCache.oy);
    gl.uniform1f(_wgl.uni.uT, tSec);
    gl.uniform1f(_wgl.uni.uFuzz, _t19.edgeFuzz == null ? WATER_EDGE_FUZZ : _t19.edgeFuzz);
    gl.uniform1f(_wgl.uni.uPre, _t1052Cheap() ? 1 : 0);
    gl.uniform4f(_wgl.uni.uDbg, _t19.specOff ? 0 : 1, _t19.foamOff ? 0 : 1,
                (_t19.waveOff || _t19.sineOff) ? 0 : 1,
                (_t19.waveOff || _t19.ripOff) ? 0 : (_t19.ripAmp == null ? WATER_RIP_AMP : _t19.ripAmp));
    { const rs = _t19.ripScale == null ? WATER_RIP_SCALE : _t19.ripScale;
      gl.uniform3f(_wgl.uni.uRip, rs, 512 / rs, _t19.ripW == null ? WATER_RIP_W : _t19.ripW);
      const r1 = _t19.ripScale1 == null ? WATER_RIP_S1 : _t19.ripScale1;
      gl.uniform3f(_wgl.uni.uRip1, r1, 512 / r1, _t19.ripW1 == null ? WATER_RIP_W1 : _t19.ripW1); }
    gl.uniform1f(_wgl.uni.uDith, _t19.ditherOff ? 0 : (_t19.dither == null ? WATER_DITHER : _t19.dither));
    gl.uniform1f(_wgl.uni.uSnap, _t19.lakeSnap == null ? WATER_LAKE_SNAP : _t19.lakeSnap);
    gl.uniform1f(_wgl.uni.uDirLin, _t19.dirLinear ? 1 : 0);
    gl.uniform1f(_wgl.uni.uPhLeg, _t19.phaseLegacy ? 1 : 0);
    gl.uniform1f(_wgl.uni.uDirNear, (_t19.dirRawCell || _t19.dirLinear === 'near') ? 1 : 0);
    { const fc = _flowAtCell(Math.round(wpt.wx / 32), Math.round(wpt.wy / 32));
      const fl = Math.hypot(fc[0], fc[1]);
      gl.uniform2f(_wgl.uni.uDirC, fl > 1e-4 ? fc[0] / fl : 1, fl > 1e-4 ? fc[1] / fl : 0); }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
    ctx2.drawImage(_wgl.cv, gx0, gy0, rw, rh, gx0 * S, gy0 * S, rw * S, rh * S);
    _wfCache.rect = [gx0 * S, gy0 * S, rw * S, rh * S];
    return true;
  }
  function _drawPrisms(g, toScr, cx0, cy0, cx1, cy1) {
    const D = WATER_DROP;
    let n = 0;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const px = cx * 32 + 16, py = cy * 32 + 16;
      if (isWaterAtAbs(px, py)) continue;
      const sW = isWaterAtAbs(px, py + 32), eW = isWaterAtAbs(px + 32, py);
      if (!sW && !eW) continue;
      n++;
      const _lip = (k, sunny) => {
        const m = _t19.shMarginOff ? 0 : _shoreMargin(cx, cy, k);
        const h = 1.3 + 1.9 * _cellHash(cx, cy, 5170 + k);
        return [m >= 1.2 ? (sunny ? '#9a8663' : '#8a7757') : (sunny ? '#526e44' : '#4e6b40'), h];
      };
      if (sW) {
        const a = w2i(cx * 32, (cy + 1) * 32), b = w2i((cx + 1) * 32, (cy + 1) * 32);
        const A = toScr(a.x, a.y), B = toScr(b.x, b.y);
        g.fillStyle = '#4a3a26';
        g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.lineTo(B.x, B.y + D); g.lineTo(A.x, A.y + D); g.closePath(); g.fill();
        g.fillStyle = 'rgba(15,25,35,' + (0.34 + 0.30 * _cellHash(cx, cy, 5190)).toFixed(3) + ')';
        g.beginPath(); g.moveTo(A.x, A.y + D - 2); g.lineTo(B.x, B.y + D - 2); g.lineTo(B.x, B.y + D); g.lineTo(A.x, A.y + D); g.closePath(); g.fill();
        const [lc, lh] = _lip(2, false); g.fillStyle = lc;
        g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.lineTo(B.x, B.y + lh); g.lineTo(A.x, A.y + lh); g.closePath(); g.fill();
      }
      if (eW) {
        const a = w2i((cx + 1) * 32, cy * 32), b = w2i((cx + 1) * 32, (cy + 1) * 32);
        const A = toScr(a.x, a.y), B = toScr(b.x, b.y);
        g.fillStyle = '#61492f';
        g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.lineTo(B.x, B.y + D); g.lineTo(A.x, A.y + D); g.closePath(); g.fill();
        g.fillStyle = 'rgba(15,25,35,' + (0.30 + 0.28 * _cellHash(cx, cy, 5191)).toFixed(3) + ')';
        g.beginPath(); g.moveTo(A.x, A.y + D - 2); g.lineTo(B.x, B.y + D - 2); g.lineTo(B.x, B.y + D); g.lineTo(A.x, A.y + D); g.closePath(); g.fill();
        const [lc, lh] = _lip(0, true); g.fillStyle = lc;
        g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.lineTo(B.x, B.y + lh); g.lineTo(A.x, A.y + lh); g.closePath(); g.fill();
      }
    }
    return n;
  }
  return { _drawWaterLayer, _buildFlowTex, _drawPrisms, _wfCache, _wfPrev, _wgl, WATER_FS };
}
if (typeof module !== 'undefined') module.exports = { t2338OldWater };
