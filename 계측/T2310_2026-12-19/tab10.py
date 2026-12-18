# T2310 — 판 하나의 첫 35일(날 365 ~ 400) 전쟁 수 + 날 400 사람 · argv: 관찰 폴더(t2143-hook w-*.jsonl) · 판 로그(server-baseline-check 출력) · 시드 · [날 끝=400]
# 셈은 T2239 tab39.py 와 같다: 죽음 = 치는 쪽 + 막는 쪽 사상(atkCas + defCas) · 가장 많이 준 마을 = sbc-<시드>.json rows 의 날 365 ↔ 날 끝
import json, sys, os, re, glob
OBS, LOG, S = sys.argv[1], sys.argv[2], sys.argv[3]; D1 = int(sys.argv[4]) if len(sys.argv) > 4 else 400
ev = []
for f in glob.glob(OBS + '/w-*.jsonl'):
    for l in open(f):
        try: ev.append(json.loads(l))
        except Exception: pass
inr = lambda e: 365 <= e.get('day', 0) <= D1
D = [e for e in ev if e['k'] == 'decl' and inr(e)]
B = [e for e in ev if e['k'] == 'battle' and inr(e)]
L = [e for e in ev if e['k'] == 'log' and inr(e)]
cap = sum(int(m.group(1)) for e in L for m in [re.match(r'포로 (\d+)명', e['m'])] if m)
hooked = [e for e in ev if e['k'] == 'hooked']
log = open(LOG).read(); m = re.search(r'판 (/tmp/sbc-\w+)', log)
f = m and os.path.join(m.group(1), 'sbc-%s.json' % S)
res = {}
if f and os.path.exists(f):
    j = json.load(open(f)); names = j['names']; rows = j['rows']
    pick = lambda d: dict(zip(names, min(rows, key=lambda r: abs(r[0] - d))[1]))
    p0, p4 = pick(365), pick(D1)
    drop = sorted(((p4.get(v, 0) - p0.get(v, 0), v, p0.get(v), p4.get(v)) for v in names if isinstance(p0.get(v), (int, float))))[:3]
    res = dict(eight=j.get('eight'), empty=j.get('empty'), dissolved=j.get('dissolved'), drop3=drop)
o = dict(seed=S, hooked=[h.get('n') for h in hooked], decl=len(D), battles=len(B), atkWin=sum(1 for b in B if b.get('atkWin')),
         atkDead=sum(b.get('atkCas', 0) for b in B), defDead=sum(b.get('defCas', 0) for b in B), cap=cap, res=res)
print(json.dumps(o, ensure_ascii=False))
