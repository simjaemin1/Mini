# T1834 = T1833 dead87.py · 팔 A=env(na · la · ca · cl) · D /tmp/t1834r
# T1833 덧붙임 — ㉯ 굶어 죽음 87 의 갈래 — python3 -I dead87.py  (T1823 판 JSON · /tmp/t1823r)
#   ⓒ 닿은 뒤 30날 안(나이 맞춤 어림) · ⓐ 죽기 앞 30날 안에 그 마을 빚 가운데 ≥ D 이고 q* < 1 인 날 · ⓑ 죽기 앞 30날 안에 c(N) ≥ 0.999 인데 못 먹은 입 ≥ 1 인 날 · ⓓ 그 밖
import json, collections as C
import os; ARM = os.environ.get('A', 'na'); D = '/tmp/t1834r'; RUNS = [('s', '1020'), ('s', '505'), ('b', '1020'), ('b', '505')]
tot = C.Counter(); vil = C.defaultdict(C.Counter)
print('| 판 | 굶어 죽음 | ⓒ 닿은 뒤 30날 | ⓐ 와 ⓑ 둘 다 | ⓐ 빚 ≥ D 만 | ⓑ c = 1 인데 굶음 만 | ⓓ 그 밖 | 마을(갈래) |\n|---|---|---|---|---|---|---|---|')
for k, s in RUNS:
    J = json.load(open(f'{D}/{k}-{ARM}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}; V = J['vill']
    P = json.load(open(f'{D}/{k}-{ARM}-{s}.pr.json')); pc = {x: i for i, x in enumerate(P['cols'])}
    by = C.defaultdict(dict)
    for r in J['rows']: by[r[c['vi']]][r[c['d']]] = r
    pm = C.defaultdict(dict)
    for p in P['rows']:
        if p[0] != 'err': pm[V.index(p[pc['v']])][p[pc['d']]] = p
    LU = C.defaultdict(list)
    for L in J['leavers']: LU[L[2]].append(L)
    used = set(); cnt = C.Counter(); vv = C.defaultdict(C.Counter)
    for x in J['deaths']:
        d, vi = x[0], x[1]; arr = False
        for L in LU[vi]:
            da = L[0] + (L[6] or 1)
            if id(L) in used or not (da <= d <= da + 30) or x[3] is None: continue
            if abs(x[3] - (L[3] + (d - da) / 365)) < 0.01: used.add(id(L)); arr = True; break
        A = any((p := pm[vi].get(y)) and p[pc['dmed']] is not None and p[pc['D']] and p[pc['dmed']] >= p[pc['D']] and (p[pc['q']] or 0) < 1 for y in range(d - 30, d + 1))
        B = any((r := by[vi].get(y)) and r[c['cN']] is not None and r[c['cN']] >= 0.999 and (r[c['fdS']] or 0) / max(1e-9, r[c['U']]) >= 1 for y in range(d - 30, d + 1))
        g = 'c' if arr else ('ab' if A and B else ('a' if A else ('b' if B else 'd')))
        cnt[g] += 1; vv[V[vi]][g] += 1
    tot.update(cnt)
    vs = ' · '.join(f"{v} {sum(n.values())}({'/'.join(f'{g}{m}' for g, m in n.items())})" for v, n in sorted(vv.items(), key=lambda t: -sum(t[1].values()))[:5])
    print(f"| {k}{s} | {len(J['deaths'])} | {cnt['c']} | {cnt['ab']} | {cnt['a']} | {cnt['b']} | {cnt['d']} | {vs} |")
print(f"| 합 | {sum(tot.values())} | {tot['c']} | {tot['ab']} | {tot['a']} | {tot['b']} | {tot['d']} | |")
