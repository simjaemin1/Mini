# T2024 표: python3 -I tab24.py <b120.t2024.jsonl> <b120.obs.jsonl(T1924)> — 날 1 ~ 120 닷새 칸
import json, sys, statistics as S, collections as C
FISH = {'fish', 'salmon', 'shrimp', 'seaweed', 'crab', 'oyster'}; MEAT = {'meat'}
FORAGE = {'fruit', 'vegetable', 'mushroom', 'walnut', 'mulberry_fruit', 'herb', 'gourd'}
T = {}; P = {}
for l in open(sys.argv[1]):
    o = json.loads(l)
    if 'rows' in o: T[o['d']] = o['rows']; P[o['d']] = o['picks']
J = {}
for l in open(sys.argv[2]):
    o = json.loads(l)
    if 'rows' not in o: continue
    c = C.Counter()
    for r in o['rows']:
        for k, v in (r.get('jin') or {}).items(): c[k] += v
    J[o['d']] = c
def cat(k): return 'h' if k in MEAT else 'fi' if k in FISH else 'fo' if k in FORAGE else 'fa'
bins = [(1, 1)] + [(a, a + 4) for a in range(2, 120, 5)]
print('| 날 | 사람 | 사냥꾼 · 농부 · 채집 · 어부 | 사냥꾼이 된 길(칸 안 · 값 줄 rat / 기근 fam · 출생 / 전환) | 곳간 날치(가운데) | 먹을 것 값 · 고기 값(가운데 · 자르기 전) | 한 사람-날 식량: 사냥 ↔ 농부 ↔ 채집 ↔ 어부 | 값 줄 고름: 사냥꾼 뽑힘 · 그때 사냥 값 ↔ 농부 값(가운데) |')
print('|---|---|---|---|---|---|---|---|')
for a, b in bins:
    ds = [d for d in range(a, b + 1) if d in T]
    if not ds: continue
    z = T[ds[-1]]
    pop = sum(r[1] for r in z); h = sum(r[2] for r in z); fa = sum(r[3] for r in z); fo = sum(r[4] for r in z); fi = sum(r[5] for r in z)
    jc = C.Counter(); [jc.update(J.get(d, {})) for d in ds]
    fd = S.median([r[6] for r in z if r[6] is not None]); pf = S.median([r[7] for r in z if r[7] is not None]); pm = S.median([r[8] for r in z if r[8] is not None])
    prod = C.Counter(); wd = C.Counter()
    for d in ds:
        for r in T[d]:
            for k, q in r[9].items(): prod[cat(k)] += q
            wd['h'] += r[2]; wd['fa'] += r[3]; wd['fo'] += r[4]; wd['fi'] += r[5]
    per = ' ↔ '.join(f"{prod[k] / wd[k]:.2f}" if wd[k] else '—' for k in ('h', 'fa', 'fo', 'fi'))
    pk = [p for d in ds for p in P.get(d, [])]; ph = [p for p in pk if p[1] == 'hunter']
    hv = S.median([p[2] for p in ph if p[2] is not None]) if ph else None; fv = S.median([p[3] for p in ph if p[3] is not None]) if ph and any(p[3] is not None for p in ph) else None
    pks = f"{len(ph)}/{len(pk)} · {hv if hv is not None else '—'} ↔ {fv if fv is not None else '—'}"
    print(f"| {a}{'' if a == b else '~' + str(b)} | {pop} | {h} · {fa} · {fo} · {fi} | {jc.get('birth:rat',0)} / {jc.get('birth:fam',0)} · {jc.get('sw:rat',0)} / {jc.get('sw:fam',0)} | {fd:.1f} | {pf:.3f} · {pm:.1f} | {per} | {pks} |")
# 날 35 사냥꾼의 길: 처음 배정(날 1) + 들어온 길(날 2 ~ 35) — 나간 것은 가르지 않음
d1 = sum(r[2] for r in T[1]); c35 = C.Counter(); [c35.update(J.get(d, {})) for d in range(2, 36)]
h35 = sum(r[2] for r in T[35]); ent = sum(c35.values())
print(f"\n날 35 사냥꾼 {h35}: 처음 배정 {d1} · 날 2 ~ 35 들어옴 {ent}(rat {c35['birth:rat'] + c35['sw:rat']} · fam {c35['birth:fam'] + c35['sw:fam']}) · 나감 어림 {d1 + ent - h35}")
print(f"  몫(들어온 수 기준 · 처음 배정 + 들어옴 = {d1 + ent}): 처음 {d1 / (d1 + ent) * 100:.1f} % · rat {(c35['birth:rat'] + c35['sw:rat']) / (d1 + ent) * 100:.1f} % · fam {(c35['birth:fam'] + c35['sw:fam']) / (d1 + ent) * 100:.1f} %")
print('\n날 1 마을 직업(한 마을 8 명이 한 일로): ' + ' · '.join(f"{k} {v}" for k, v in C.Counter(('hunter' if r[2] else 'farmer' if r[3] else 'forager' if r[4] else 'fisher' if r[5] else '?') for r in T[1]).items()))
