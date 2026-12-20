# T2281 표 — argv: 판 뿌리(/tmp/t2281) 출력 json · 갈래 1~4 × 시드 1020 · 7 · 날 365 ~ 730
# 관찰 = <뿌리>/a<갈래>-<시드>-obs/w-*.jsonl(t2143) · 마을-날 = <뿌리>/a<갈래>-<시드>-day.b*.json(obs81: [N, 식량등가, 굶어, 늙어, 싸움, 모든죽음, 떠남, 끌려감] 누계)
import json, sys, os, re, glob, collections, statistics as St, importlib.util
H = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('tab', os.path.join(H, '..', 'T2143_2026-12-12', 'tab.py')); T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
ROOT = sys.argv[1]; D0, D1 = 365, 730; OUT = {}
def days(a, s):
    D = {}
    for f in sorted(glob.glob('%s/a%s-%s-day.b*.json' % (ROOT, a, s))):
        try: D.update({int(k): v for k, v in json.load(open(f))['D'].items()})
        except Exception: pass
    return D
for a in ('1', '2', '3', '4'):
    for s in ('1020', '7'):
        d = '%s/a%s-%s-obs' % (ROOT, a, s)
        if not os.path.isdir(d): continue
        ev = T.load(d); ev.sort(key=lambda e: e.get('day', 0))
        R = T.table(a, ev, D0, D1)
        DE = [e for e in ev if e['k'] == 'decl' and D0 <= e['day'] <= D1]
        L = [e for e in ev if e['k'] == 'log' and D0 <= e['day'] <= D1]
        cap = sum(int(m.group(1)) for e in L for m in [re.match(r'포로 (\d+)명', e['m'])] if m)
        loot = sum(float(m.group(1)) for e in L if '노획을 짐에' in e['m'] for m in [re.search(r'곳간 몫 ([\d.]+)', e['m'])] if m)
        field = sum(float(m.group(1)) for e in L if '노획을 짐에' in e['m'] for m in [re.search(r'전장 ([\d.]+)', e['m'])] if m)
        ret = sum(1 for e in L if re.search(r'귀환 — 군량 잔량', e['m']))
        lootBy = collections.Counter()   # 털린 마을(막는 쪽)별 곳간 몫 — 노획 줄 앞 마을은 이긴 쪽(치는 쪽) · 같은 날 그 치는 쪽이 이긴 싸움의 막는 쪽
        for e in L:
            if '노획을 짐에' not in e['m']: continue
            w = e['m'].split(' ')[0]; m = re.search(r'곳간 몫 ([\d.]+)', e['m'])
            vs = [r for r in R if r['atk'] == w and r['win'] and abs(r['day'] - e['day']) <= 1]
            if m and vs: lootBy[vs[0]['df']] += float(m.group(1))
        lost = collections.Counter(); won = collections.Counter(); wd = collections.Counter(); fights = collections.defaultdict(list)
        for r in R:
            if r['win']: lost[r['df']] += 1; won[r['atk']] += 1
            else: lost[r['atk']] += 1; won[r['df']] += 1
            wd[r['atk']] += r['atkCas']; wd[r['df']] += r['defCas']
            fights[r['df']].append(('막음', r['day'], r['atk'], 'W' if r['win'] else 'L', r['atkCas'], r['defCas'])); fights[r['atk']].append(('침', r['day'], r['df'], 'W' if r['win'] else 'L', r['atkCas'], r['defCas']))
        DD = days(a, s); res = None
        if DD:
            last = max(DD); first = D0 if D0 in DD else min(DD)
            P0 = DD[first]; P1 = DD[last]; tot = lambda P: sum(v[0] for v in P.values())
            starve = sum(P1[v][2] - P0.get(v, P1[v])[2] for v in P1)
            empty = [v for v in P1 if P1[v][0] == 0 and P0.get(v, [0])[0] > 0]
            low5 = sum(1 for d in DD if D0 <= d <= D1 for v, x in DD[d].items() if x[0] > 0 and x[1] is not None and x[1] < 5 * x[0])
            half = [v for v in P1 if P0.get(v, [0])[0] > 0 and P1[v][0] < P0[v][0] / 2]
            g = lambda d, v: (DD.get(d) or DD[min(DD, key=lambda k: abs(k - d))]).get(v, [None])[0]
            drop = sorted(((P0[v][0] - P1[v][0], v) for v in P1 if v in P0), reverse=True)[:5]
            top5 = [dict(v=v, drop=x, p=[g(365, v), g(500, v), g(600, v), g(last, v)], lost=lost[v], won=won[v], warDead=wd[v], loot=round(lootBy[v])) for x, v in drop]
            res = dict(last=last, pop365=tot(P0), pop730=tot(P1), starve=starve, empty=empty, low5=low5, half=half, top5=top5)
        A = dict(n=len(R), win=sum(r['win'] for r in R), aDead=sum(r['atkCas'] for r in R), dDead=sum(r['defCas'] for r in R))
        aS = [r['atkStart'] for r in R if r['atkStart'] is not None]; dS = [r['defStart'] for r in R if r['defStart'] is not None]
        OUT['%s-%s' % (a, s)] = dict(decl=len(DE), fights=A, cap=cap, loot=round(loot), field=round(field), ret=ret, unfinished=len(DE) - ret,
            atkMed=St.median(aS) if aS else None, atkMax=max(aS) if aS else None, defMed=St.median(dS) if dS else None, defMax=max(dS) if dS else None,
            lost3=sorted([v for v in lost if lost[v] > 3]), res=res, fightsOf={k: v for k, v in fights.items()})
        o = OUT['%s-%s' % (a, s)]
        print(a, s, '선포', len(DE), '싸움', A['n'], '공격승', A['win'], '죽음', A['aDead'], A['dDead'], '포로', cap, '곳간', o['loot'], '전장', o['field'], '치는몸', o['atkMed'], o['atkMax'], '막는몸', o['defMed'], o['defMax'],
              '| 사람', res and (res['pop365'], res['pop730'], '날', res['last'], '굶어', res['starve'], '빈', res['empty'], '5날밑', res['low5'], '절반밑', res['half'], '3패', o['lost3'], '미결', o['unfinished']))
        if res: print('   줄어든 다섯', [(t['v'], t['p'], '패', t['lost'], '전사', t['warDead'], '털림', t['loot']) for t in res['top5']])
json.dump(OUT, open(sys.argv[2], 'w'), ensure_ascii=False)
