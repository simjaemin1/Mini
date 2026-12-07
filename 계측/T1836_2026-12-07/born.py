# T1836 덧붙임 — 겨울 들머리 30날(달력 날 275 ~ 304 · 640 ~ 669) 출생 · 그 뒤 60날 안에 굶은(starveN > 0) 마을에서 난 출생 — python3 -I born.py <D> <팔…>
import json, sys, collections as C
D = sys.argv[1]; ARMS = sys.argv[2:] or ['na']
RUNS = [('s', '1020'), ('s', '505'), ('b', '1020'), ('b', '505')]
ws = lambda d: 274 <= (d - 1) % 365 < 304
print('| 판 · 팔 | 겨울 들머리 출생 | 그 가운데 60날 안에 굶은 마을에서 | 그런 마을 수 / 출생 난 마을 수 | 그 마을들 60날 안 굶어 죽음 |\n|---|---|---|---|---|')
for a in ARMS:
    T = C.Counter()
    for k, s in RUNS:
        J = json.load(open(f'{D}/{k}-{a}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}
        by = C.defaultdict(dict)
        for r in J['rows']: by[r[c['vi']]][r[c['d']]] = r
        dd = C.defaultdict(list)
        for x in J['deaths']: dd[x[1]].append(x[0])
        b = bs = nv = nvs = de = 0
        for vi, R in by.items():
            for w0 in sorted({d - ((d - 1) % 365 - 274) for d in R if ws(d)}):
                win = [d for d in range(w0, w0 + 30) if d in R]
                if not win: continue
                bb = sum(R[d][c['born']] or 0 for d in win)
                if bb <= 0: continue
                last = win[-1]; fut = [R[d] for d in range(last + 1, last + 61) if d in R]
                st = any((x[c['starveN']] or 0) > 0 for x in fut)
                b += bb; nv += 1
                if st: bs += bb; nvs += 1; de += sum(1 for x in dd[vi] if last < x <= last + 60)
        T.update(b=b, bs=bs, nv=nv, nvs=nvs, de=de)
        print(f'| {k}{s} · {a} | {b:,} | {bs:,} ({100 * bs / max(1, b):.0f} %) | {nvs} / {nv} | {de} |')
    print(f"| **합 · {a}** | {T['b']:,} | {T['bs']:,} ({100 * T['bs'] / max(1, T['b']):.0f} %) | {T['nvs']} / {T['nv']} | {T['de']} |")
