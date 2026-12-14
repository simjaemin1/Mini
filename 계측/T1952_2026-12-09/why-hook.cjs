const Module = require('module'), _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (/server\/villages\.js$/.test(filename)) {
    const G = "global.__W=global.__W||{}; const __w=(k)=>{global.__W[k]=(global.__W[k]|0)+1;};";
    content = content.replace("function _t1952Step() {\n  if (!_t1952Q.length || !state.routeCache || !state.byDbId) return false;\n  const now = Date.now(), d = state.deps || {};\n  if (d.ioBusy && d.ioBusy()) return true;\n  if (now - (state._routeBootAt || 0) < ROUTE_WARM_IDLE_MS) return true;\n  if (now - (state._routeWarmAt || 0) < ROUTE_WARM_GAP_MS) return true;",
      "function _t1952Step() {" + G + " __w('call');\n  if (!_t1952Q.length || !state.routeCache || !state.byDbId) return false;\n  const now = Date.now(), d = state.deps || {};\n  if (d.ioBusy && d.ioBusy()) { __w('io'); return true; }\n  if (now - (state._routeBootAt || 0) < ROUTE_WARM_IDLE_MS) { __w('idle'); return true; }\n  if (now - (state._routeWarmAt || 0) < ROUTE_WARM_GAP_MS) { __w('gap'); return true; }");
    content = content.replace("  if (_t1440Cur !== '1') return true;\n  const r = _t1026Door('redig'", "  if (_t1440Cur !== '1') { __w('mode'); return true; }\n  __w('door'); const r = _t1026Door('redig'");
    content = content.replace("function _routeRedigStep() {", "function _routeRedigStep() { global.__W=global.__W||{}; global.__W.redig=(global.__W.redig|0)+1;");
    content = content.replace("function deferLate(now) {", "function deferLate(now) { global.__W=global.__W||{}; global.__W.dl=(global.__W.dl|0)+1; if (state._t695W) global.__W.dlW=(global.__W.dlW|0)+1; if (state.tickJobs) global.__W.tj=(global.__W.tj|0)+1;");
    content += "\n;const __ww=()=>{try{require('fs').writeFileSync('/tmp/t1952/why.'+process.pid+'.json',JSON.stringify(Object.assign({day:state.world&&state.world.day,q:_t1952Q.length},global.__W)))}catch(e){}}; process.on('exit',__ww); setInterval(__ww,5000).unref();\n";
  }
  return _c.call(this, content, filename);
};
