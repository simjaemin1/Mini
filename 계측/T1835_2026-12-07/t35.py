# T1835 표 나 — 읽기 넷 ÷ 참값(그 뒤 H 날 실제 하루 거둠 평균) — python3 -I t35.py [D=/tmp/t1834r] [팔=na]
#   참값 T = mean(prodFE[d+1 .. d+H]) (같은 마을 · H = 그날 식의 H `mH` · 판 끝을 넘으면 뺌)
#   ⓐ a·W = maW · ⓑ 지난해 = Σ prodFE[d−365+1 .. d−365+H] ÷ Σ cntF[같은 창] × 오늘 cntF(창이 다 없으면 뺌)
#   ⓒ 철 배수 앞당김(T1419 `_t1419FlowAt` 꼴 · 손 셈) = Σ갈래 오늘 거둠 × mean(앞 H 날 철 배수) ÷ 오늘 철 배수
#   ⓓ 오늘 = prodFE
import json, sys, collections as C
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/t1834r'; ARM = sys.argv[2] if len(sys.argv) > 2 else 'na'
RUNS = [('s', '1020'), ('s', '505'), ('b', '1020'), ('b', '505')]
SM = {'spring': (1.10, 1.0, 1.05, 1.0, 1.0), 'summer': (1.0, 1.15, 1.0, 1.05, 1.0), 'autumn': (1.15, 0.95, 1.0, 1.0, 1.0), 'winter': (0.80, 0.85, 0.90, 0.90, 0.95)}  # fert · water · game · wood · stone (economy-sim-v2.js:279)
def season(d):   # 달력(판 smF 로 확인: 봄 1 · 여름 92 · 가을 184 · 겨울 275 · 한 해 365)
    x = (d - 1) % 365
    return 'spring' if x < 91 else 'summer' if x < 183 else 'autumn' if x < 274 else 'winter'
def block(d):
    x = (d - 1) % 365
    if 274 <= x < 304: return '① 겨울 들머리 30날'
    if x >= 304: return '② 한겨울'
    if x < 91: return '③ 봄'
    if 183 <= x < 274: return '④ 거두는 철(가을)'
    return '⑤ 그 밖(여름)'
def kind(n): return '밭 마을' if n.startswith('농촌') else '물 마을' if n.startswith('어촌') else '그 밖'
def q(xs, p): xs = sorted(xs); return xs[min(len(xs) - 1, int(p * (len(xs) - 1) + 0.5))] if xs else None
out = C.defaultdict(lambda: C.defaultdict(list)); miss = C.Counter(); tot = C.Counter()
for k, s in RUNS:
    J = json.load(open(f'{D}/{k}-{ARM}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}; V = J['vill']
    by = C.defaultdict(dict)
    for r in J['rows']: by[r[c['vi']]][r[c['d']]] = r
    for vi, R in by.items():
        nm = V[vi] if isinstance(V[vi], str) else V[vi]['name']; kd = kind(nm)
        for d, r in R.items():
            H = r[c['mH']]; aw = r[c['maW']]
            if H is None or aw is None: continue
            H = int(round(H))
            fut = [R.get(t) for t in range(d + 1, d + H + 1)]
            if any(x is None for x in fut): continue
            T = sum(x[c['prodFE']] for x in fut) / H
            if not (T > 0.5): continue
            st = (r[c['starveN']] or 0) > 0
            g = lambda col: r[c[col]] or 0
            farm, wat, hun, fo = g('aGrain') + g('aGrainBy'), g('aFish') + g('aSea'), g('aMeat'), g('aForage') + g('aAcorn') + g('aOther')
            s0 = SM[season(d)]; ms = [SM[season(t)] for t in range(d + 1, d + H + 1)]
            mean = lambda i: sum(m[i] for m in ms) / len(ms)
            cc = farm * mean(0) / s0[0] + wat * mean(1) / s0[1] + hun * mean(2) / s0[2] + fo * ((mean(0) + mean(3) + mean(4)) / (s0[0] + s0[3] + s0[4]))
            past = [R.get(t) for t in range(d - 365 + 1, d - 365 + H + 1)]
            key = (block(d), kd)
            tot[key] += 1
            if all(x is not None for x in past) and sum(x[c['cntF']] or 0 for x in past) > 0:
                b = sum(x[c['prodFE']] for x in past) / sum(x[c['cntF']] or 0 for x in past) * (r[c['cntF']] or 0)
            else: b = None; miss[key] += 1
            for tag in (('모두',) + (('굶는 날',) if st else ())):
                o = out[(tag,) + key]
                o['a'].append(aw / T); o['c'].append(cc / T); o['d'].append(r[c['prodFE']] / T)
                if b is not None: o['b'].append(b / T)
BL = ['① 겨울 들머리 30날', '② 한겨울', '③ 봄', '④ 거두는 철(가을)', '⑤ 그 밖(여름)']; KD = ['밭 마을', '물 마을', '그 밖']
f = lambda xs: '—' if not xs else f'{q(xs, .5):.2f} ({q(xs, .1):.2f} – {q(xs, .9):.2f})'
for tag in ('모두', '굶는 날'):
    print(f'\n### {tag} — 읽기 ÷ 참값: 가운데 (10 % – 90 %) · 팔 {ARM} 넷 판\n\n| 철 덩이 · 마을 | 마을-날 | ⓐ a·W | ⓑ 지난해(빠진 몫) | ⓒ 철 배수 앞당김 | ⓓ 오늘 |\n|---|---|---|---|---|---|')
    for bl in BL:
        for kd in KD:
            o = out.get((tag, bl, kd))
            if not o or not o['a']: continue
            n = len(o['a']); mb = 100 * (1 - len(o['b']) / n)
            print(f"| {bl} · {kd} | {n:,} | {f(o['a'])} | {f(o['b'])} ({mb:.0f} % 빠짐) | {f(o['c'])} | {f(o['d'])} |")
# 덩이마다 ± 30 % 안 몫(모두)
print('\n### ± 30 % 안에 든 마을-날 몫(모두)\n\n| 철 덩이 · 마을 | ⓐ | ⓑ | ⓒ | ⓓ |\n|---|---|---|---|---|')
for bl in BL:
    for kd in KD:
        o = out.get(('모두', bl, kd))
        if not o: continue
        w = lambda xs: '—' if not xs else f'{100 * sum(1 for x in xs if 0.7 <= x <= 1.3) / len(xs):.0f} %'
        print(f"| {bl} · {kd} | {w(o['a'])} | {w(o['b'])} | {w(o['c'])} | {w(o['d'])} |")
print('\n### ⓐ a·W ÷ 참값 > 2 인 마을-날 몫(PM 읽음 ①)\n\n| 철 덩이 · 마을 | 모두 | 굶는 날 |\n|---|---|---|')
for bl in BL:
    for kd in KD:
        a = out.get(('모두', bl, kd)); b = out.get(('굶는 날', bl, kd))
        if not a: continue
        w = lambda o: '—' if not o or not o['a'] else f"{100 * sum(1 for x in o['a'] if x > 2) / len(o['a']):.1f} % ({len(o['a'])})"
        print(f'| {bl} · {kd} | {w(a)} | {w(b)} |')
