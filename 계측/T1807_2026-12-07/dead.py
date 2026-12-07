# 굶어 죽음이 난 마을 위 다섯 — 첫 죽음 앞 30날: 출생 · 떠남 · 몫 c(N) · 곳간 날치 · 마지막 출생 날 · 첫 떠남 날 — python3 -I dead.py <obs>
import json, sys, collections as C, statistics as ST
J = json.load(open(sys.argv[1])); c = {x: i for i, x in enumerate(J['cols'])}
nm = lambda i: (J['vill'][i]['name'] if isinstance(J['vill'][i], dict) else J['vill'][i])
dv = C.Counter(x[1] for x in J['deaths']); fd = {}
for x in J['deaths']: fd[x[1]] = min(fd.get(x[1], 10**9), x[0])
rows = C.defaultdict(dict)
for r in J['rows']: rows[r[c['vi']]][r[c['d']]] = r
print('| 마을 | 굶어 죽음 | 첫 죽음 날 | 앞 30날 출생 · 떠남 | 마지막 출생 날 · 첫 떠남 날(앞 60날 안) | 몫 c(N) 30날 전 → 하루 전(최소) | 곳간 날치 30날 전 → 하루 전 | 사람 30날 전 → 하루 전 |')
print('|---|---|---|---|---|---|---|---|')
for v, n in dv.most_common(5):
    d1 = fd[v]; R = rows[v]; W = [R[d] for d in range(d1 - 30, d1) if d in R]; W60 = [R[d] for d in range(d1 - 60, d1) if d in R]
    b = sum(r[c['born']] for r in W); o = sum((r[c['walkOut']] or 0) for r in W)
    lb = max([r[c['d']] for r in W60 if r[c['born']] > 0], default=None); fo = min([r[c['d']] for r in W60 if (r[c['walkOut']] or 0) > 0], default=None)
    cs = [r[c['cN']] for r in W if r[c['cN']] is not None]
    g = lambda r: r[c['FE']] / max(1, r[c['N0']])
    print(f"| {nm(v)} | {n} | {d1} | {b} · {o} | {lb} · {fo} | {f'{cs[0]:.2f} → {cs[-1]:.2f} ({min(cs):.2f})' if cs else '—'} | {g(W[0]):.1f} → {g(W[-1]):.1f} | {W[0][c['N0']]} → {W[-1][c['N0']]} |" if W else f'| {nm(v)} | {n} | {d1} | (줄 없음) |')
