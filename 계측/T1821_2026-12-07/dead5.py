# T1821 표 나 덧: 굶어 죽음 많은 마을 위 다섯 (㉮ · ㉯) — 죽은 날들의 c 가운데 · 첫 죽음 날 곳간(FE ÷ N 날치) · 첫 죽음 앞 30날 떠남 · 그 마을 떠난 날 수(판 전체) — python3 -I dead5.py
import json, collections as C, statistics as S
for a, nm in (('ga', '㉮'), ('na', '㉯')):
    for k in ('s', 'b'):
        for s in ('1020', '505'):
            J = json.load(open(f'/tmp/t1821r/{k}-{a}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}; V = J['vill']
            by = C.defaultdict(dict)
            for r in J['rows']: by[r[c['vi']]][r[c['d']]] = r
            dv = C.Counter(x[1] for x in J['deaths']); out = []
            for v, n in dv.most_common(5):
                ds = sorted(x[0] for x in J['deaths'] if x[1] == v); d0 = ds[0]; R = by[v]
                cs = [R[d][c['cN']] for d in set(ds) if d in R and R[d][c['cN']] is not None]
                r0 = R.get(d0); g = (r0[c['FE']] / max(1, r0[c['N0']])) if r0 else float('nan')
                w30 = sum(R[d][c['walkOut']] or 0 for d in range(d0 - 30, d0) if d in R)
                wd = sum(1 for r in R.values() if (r[c['walkOut']] or 0) > 0)
                out.append(f'{V[v]} {n}(날 {d0}–{ds[-1]} · c {S.median(cs) if cs else float("nan"):.2f} · 곳간 {g:.1f} · 앞 30날 떠남 {w30} · 떠난 날 {wd})')
            print(f'| {nm} {k}{s} | {len(J["deaths"])} | {" / ".join(out) or "없음"} |')
