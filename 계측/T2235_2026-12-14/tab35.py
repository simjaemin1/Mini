# T2235 — 첫 해(날 1 ~ 400) 세 갈래 수 · argv: 판 뿌리(/tmp/t2235) · 시드 · 출력 json
# 관찰 = $ROOT/obs-s<시드>-<갈래>/w-*.jsonl (t2143-hook) · 사람 = 그 판 로그의 판 폴더 sbc-<시드>.json
import json, sys, os, re, collections, glob, importlib.util
H = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('tab', os.path.join(H, '..', 'T2143_2026-12-12', 'tab.py')); T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
ROOT = sys.argv[1]; S = sys.argv[2]; OUT = {}
def safe_agg(R):
    try: return T.agg(R)
    except ZeroDivisionError:
        import statistics as St
        R = [r for r in R if r.get('gapAll') is not None]
        if not R: return {}
        m = lambda k: St.mean(r[k] for r in R)
        return dict(n=len(R), pWin=m('pWin'), pAct=m('pAct'), dEng=m('dEng'), defStart=m('defStart'), NU=m('NU'),
                    atkDead=sum(r['atkCas'] for r in R), defDead=sum(r['defCas'] for r in R))
for arm in ('off', 'ga', 'na'):
    d = '%s/obs-s%s-%s' % (ROOT, S, arm)
    if not os.path.isdir(d): continue
    ev = []
    for f in glob.glob(d + '/w-*.jsonl'):
        for l in open(f):
            try: ev.append(json.loads(l))
            except Exception: pass
    ev.sort(key=lambda e: e.get('day', 0))
    R = T.table(arm, ev, 1, 400); A = safe_agg(R)
    D = [e for e in ev if e['k'] == 'decl' and 1 <= e['day'] <= 400]
    L = [e for e in ev if e['k'] == 'log' and 1 <= e['day'] <= 400]
    cap = sum(int(m.group(1)) for e in L for m in [re.match(r'포로 (\d+)명', e['m'])] if m)
    loot = sum(float(m.group(1)) for e in L if '노획을 짐에' in e['m'] for m in [re.search(r'곳간 몫 ([\d.]+)', e['m'])] if m)
    trib = sum(1 for e in L if e['m'].startswith('전투') and '+조공' in e['m'])
    wd = collections.Counter()
    for r in R: wd[r['atk']] += r['atkCas']; wd[r['df']] += r['defCas']
    res = None
    log = open('%s/s%s-%s.log' % (ROOT, S, arm)).read()
    m = re.search(r'판 (/tmp/sbc-\w+)', log); same = re.search(r'=== 같음 (\d+)/(\d+)', log)
    f = m and os.path.join(m.group(1), 'sbc-%s.json' % S)
    if f and os.path.exists(f):
        j = json.load(open(f)); names = j['names']; rows = j['rows']
        best = min(rows, key=lambda r: abs(r[0] - 400)); p4 = dict(zip(names, best[1])); first = min(rows, key=lambda r: abs(r[0] - 365)); p0 = dict(zip(names, first[1]))
        res = dict(eight=j.get('eight'), empty=j.get('empty'), dissolved=j.get('dissolved'), starveTot=(j.get('eight') or {}).get('dead'),
                   top3=[(v, wd[v], p0.get(v), p4.get(v)) for v, _ in wd.most_common(3)], d4=best[0])
    OUT[arm] = dict(decl=len(D), n=len(R), atkWin=sum(r['win'] for r in R), byCasus=dict(collections.Counter(x['casus'] for x in D)), agg=A, cap=cap, loot=round(loot, 1), trib=trib,
                    same=same and same.group(0), res=res, rows=R)
    print(arm, '선포', len(D), '싸움', len(R), '공격승', OUT[arm]['atkWin'], '죽음 공·방', A.get('atkDead'), A.get('defDead'), '포로', cap, '노획', round(loot), '조공', trib,
          '읽은승산', round(A.get('pWin', 0), 3), '실제', round(A.get('pAct', 0), 3), '읽은막는', round(A.get('dEng', 0), 1), '실제막은', round(A.get('defStart', 0), 1),
          '|', same and same.group(0), res and (res['eight'], '굶어', res['starveTot'], '빈', res['empty'], 'top3', res['top3']))
json.dump(OUT, open(sys.argv[3], 'w'), ensure_ascii=False)
