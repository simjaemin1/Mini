# T1821 표 나 — python3 -I tna.py <판 폴더> <팔…>
import json, sys, math, collections as C, statistics as ST
D = sys.argv[1]; ARMS = sys.argv[2:]
q = lambda xs, p: sorted(xs)[min(len(xs) - 1, int(p * len(xs)))] if xs else float('nan')
print('| 팔 · 판 | 떠난 마을-날 | 하루 떠남 몫 가운데 · 위 10 % · 최대 | 닿음 물결 마을-날(닿음 ≥ N ÷ 10) | 상한이 문 마을-날 | 그 가운데 30날 안 그 마을 굶어 죽음 |\n|---|---|---|---|---|---|')
for a in ARMS:
    for k in ('s', 'b'):
        for s in ('1020', '505'):
            J = json.load(open(f'{D}/{k}-{a}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}
            sh = [(r[c['walkOut']] or 0) / max(1, r[c['N0']]) for r in J['rows'] if (r[c['walkOut']] or 0) > 0]
            wave = sum(1 for r in J['rows'] if (r[c['walkIn']] or 0) > 0 and (r[c['walkIn']] or 0) >= r[c['N0']] / 10)
            dd = C.defaultdict(list)
            for x in J['deaths']: dd[x[1]].append(x[0])
            bound = hit = 0
            for r in J['rows']:
                qq = r[c['q1641']]; cc = r[c['cN']]
                if qq is None or qq != qq or cc is None: continue
                m = r[c['N0']] * max(0, 1 - cc) if a != 'na' else (r[c['fdS']] or 0) / r[c['U']]
                if math.floor(qq + 1e-9) > math.floor(min(qq, m) + 1e-9):
                    bound += 1; d = r[c['d']]
                    if any(d < x <= d + 30 for x in dd[r[c['vi']]]): hit += 1
            print(f"| {a} {k}{s} | {len(sh):,} | {100 * ST.median(sh):.0f} · {100 * q(sh, .9):.0f} · {100 * max(sh):.0f} % | {wave:,} | {bound:,} | {hit:,} ({100 * hit / max(1, bound):.0f} %) |")
