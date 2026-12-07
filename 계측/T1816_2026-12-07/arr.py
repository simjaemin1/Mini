# T1816 덧붙임(T1811 arr.py · 팔 인수) — 떠난 사람이 굶는 마을을 고르나 · python3 -I arr.py /tmp/t1816r <팔>
# 실제 먹은 몫 = 1 − 그날 못 먹은 식량(Σ p._fdS) ÷ (남은 사람 × 하루치) — `eaten` 칸은 날것 무게라 1 을 넘어 안 씀
import json, sys, collections as C, statistics as ST
D = sys.argv[1]; ARM = sys.argv[2] if len(sys.argv) > 2 else 'base'; med = lambda xs: ST.median(xs) if xs else float('nan')
f = lambda x, n=2: '—' if x is None or x != x else f'{x:.{n}f}'
for s in ('1020', '505'):
    J = json.load(open(f'{D}/s-{ARM}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}
    rows = C.defaultdict(dict)
    for r in J['rows']: rows[r[c['vi']]][r[c['d']]] = r
    d0 = min(r[c['d']] for r in J['rows'])
    dv = C.Counter(x[1] for x in J['deaths']); fd = {}
    for x in J['deaths']: fd[x[1]] = min(fd.get(x[1], 10 ** 9), x[0])
    top = [v for v, _ in dv.most_common(10)]
    eat = lambda r: max(0, 1 - (r[c['fdS']] or 0) / max(1e-9, r[c['N1']] * r[c['U']])); gd = lambda r: r[c['FE']] / max(1, r[c['N1']] * r[c['U']])
    A = J.get('arr', [])
    print(f'\n### {s} — 죽은 마을 위 열 곳에 첫 죽음 앞 30날 동안 닿은 사람\n\n| 마을 | 굶어 죽음 · 첫 날 | 닿은 사람 | 떠날 때 들은 몫 가운데(최소) | 닿은 날 실제 먹은 몫 가운데 | 닿은 날 곳간 날치 가운데 | 들은 줄의 나이(날) 가운데 · 최대 | 보낸 마을(많은 셋) |\n|---|---|---|---|---|---|---|---|')
    for v in top:
        X = [a for a in A if a[1] == v and fd[v] - 30 <= a[0] < fd[v]]
        ex = [a[2] for a in X if a[2] is not None]; ea = [eat(rows[v][a[0]]) for a in X if a[0] in rows[v]]; g = [gd(rows[v][a[0]]) for a in X if a[0] in rows[v]]
        ag = [a[4] - a[5] for a in X if a[5] >= 0]; fr = C.Counter(J['vill'][a[3]] for a in X if a[3] >= 0).most_common(3)
        print(f"| {J['vill'][v]} | {dv[v]} · {fd[v]} | {len(X)} | {f(med(ex))}({f(min(ex) if ex else None)}) | {f(med(ea))} | {f(med(g))} | {f(med(ag), 0)} · {max(ag) if ag else '—'} | {', '.join(f'{k} {n}' for k, n in fr) or '—'} |")
    W = [a for a in A if a[0] <= d0 + 199]
    lo = [a for a in W if a[0] in rows[a[1]] and gd(rows[a[1]][a[0]]) < 1]
    hi = [a for a in lo if a[2] is not None and a[2] > 0.9]
    t = J['meta'].get('t1641', {})
    print(f"\n세계 {ARM} {s} · 다시 떠남(닿은 사람 30날 안) {t.get('re30', 0)} / 닿음 {t.get('arrived', 0)} = {100 * t.get('re30', 0) / max(1, t.get('arrived', 0)):.0f} % · 첫 겨울(날 {d0}–{d0 + 199}): 닿음 {len(W):,} 가운데 닿은 날 곳간 날치 < 1 마을로 간 몫 {100 * len(lo) / max(1, len(W)):.0f} % ({len(lo):,}) · 그 가운데 떠날 때 들은 몫 > 0.9 {100 * len(hi) / max(1, len(lo)):.0f} %")
