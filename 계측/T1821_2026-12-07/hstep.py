# T1821 덧붙임 — 겨울 첫날 H 계단(날 275 · 640)이 떠남을 한 날에 모으나 · python3 -I hstep.py <파일…>
import json, sys
print('| 판 | 겨울 | H 전날 → 그날 | c < 1 마을 전날 → 그날(새로 넘어간) | 계단 뒤 열흘 떠남 ÷ 그 겨울 떠남 | 열흘 큰 날 ÷ 그 겨울 큰 날 |\n|---|---|---|---|---|---|')
for f in sys.argv[1:]:
    J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}
    by = {}
    for r in J['rows']: by.setdefault(r[c['d']], []).append(r)
    for w0 in (275, 640):
        if w0 not in by: continue
        w1 = w0 + 89
        H0 = sorted({r[c['mH']] for r in by.get(w0 - 1, []) if r[c['mH']] is not None}); H1 = sorted({r[c['mH']] for r in by[w0] if r[c['mH']] is not None})
        lo = lambda d: {r[c['vi']] for r in by.get(d, []) if r[c['cN']] is not None and r[c['cN']] < 1 - 1e-9}
        a, b = lo(w0 - 1), lo(w0)
        out = lambda d0, d1: sum((r[c['walkOut']] or 0) for d in range(d0, d1 + 1) for r in by.get(d, []))
        big = lambda d0, d1: sum(1 for d in range(d0, d1 + 1) for r in by.get(d, []) if (r[c['walkOut']] or 0) > 0 and (r[c['walkOut']] or 0) > r[c['N0']] / 10)
        W, T = out(w0, w1), out(w0, w0 + 9); BW, BT = big(w0, w1), big(w0, w0 + 9)
        nm = f.split('/')[-1].replace('.obs.json', '')
        print(f"| {nm} | {w0}–{w1} | {H0} → {H1} | {len(a)} → {len(b)}({len(b - a)}) | {T:,} ÷ {W:,} = {100 * T / max(1, W):.0f} % | {BT} ÷ {BW} = {100 * BT / max(1, BW):.0f} % |")
