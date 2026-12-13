# T2168 — 시드 · 갈래 셋(off · ga · na) 둘째 해 수 + 첫 해 싸움 · argv: 판 뿌리(/tmp/t2168) · 시드 · 출력 json
import json, sys, os, re, collections, importlib.util
spec = importlib.util.spec_from_file_location('tab', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'T2143_2026-12-12', 'tab.py')); T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)

# 시한에 끊겨 같은 체크포인트에서 다시 돈 마디: 먼저 쓴 파일(끊긴 몫)에서 뒤 파일이 시작한 날부터는 버림(로그 줄까지 두 번 세지 않게)
def load68(d):
    import glob
    F = []
    for f in glob.glob(d + '/w-*.jsonl'):
        ev = []
        for l in open(f):
            try: ev.append(json.loads(l))
            except Exception: pass
        days = [e['day'] for e in ev if isinstance(e.get('day'), (int, float))]
        if days: F.append((os.path.getmtime(f), min(days), max(days), ev))
    out = []
    for i, (mt, lo, hi, ev) in enumerate(F):
        cut = min([g[1] for g in F if g[0] > mt and g[1] < hi] or [1e9])
        out += [e for e in ev if not isinstance(e.get('day'), (int, float)) or e['day'] < cut]
    out.sort(key=lambda e: e.get('day', 0))
    return out

def safe_agg(R):
    try: return T.agg(R)
    except ZeroDivisionError:   # 읽음 = 실제(가 · 나)면 어긋남 몫의 분모가 0
        import statistics as St
        R = [r for r in R if r.get('gapAll') is not None]
        m = lambda k: St.mean(r[k] for r in R)
        return dict(n=len(R), pWin=m('pWin'), pAct=m('pAct'), dEng=m('dEng'), defStart=m('defStart'), NU=m('NU'),
                    atkDead=sum(r['atkCas'] for r in R), defDead=sum(r['defCas'] for r in R))
ROOT = sys.argv[1]; S = sys.argv[2]; OUT = {}
for arm in ('off', 'ga', 'na'):
    if not os.path.exists('%s/obs-s%s-%s' % (ROOT, S, arm)): continue
    ev = load68('%s/obs-s%s-%s' % (ROOT, S, arm))
    R = T.table(arm, ev, 401, 730); A = safe_agg(R)
    R1 = T.table(arm, ev, 1, 400); D1 = [e for e in ev if e['k'] == 'decl' and 1 <= e['day'] <= 400]
    D = [e for e in ev if e['k'] == 'decl' and 401 <= e['day'] <= 730]
    L = [e for e in ev if e['k'] == 'log' and 401 <= e['day'] <= 730]
    cap = sum(int(m.group(1)) for e in L for m in [re.match(r'포로 (\d+)명', e['m'])] if m)
    loot = sum(float(m.group(1)) for e in L if '노획을 짐에' in e['m'] for m in [re.search(r'곳간 몫 ([\d.]+)', e['m'])] if m)   # 진 마을 곳간에서 가져간 몫(식량 등가)
    trib = sum(1 for e in L if e['m'].startswith('전투') and '+조공' in e['m'])
    walk = [e['m'] for e in L if '무혈' in e['m'] or '항복' in e['m']]
    wd = collections.Counter()
    for r in R: wd[r['atk']] += r['atkCas']; wd[r['df']] += r['defCas']
    res = None; f = '%s/s%s-%s/s%s-%s-%s.json' % (ROOT, S, arm, S, arm, S)
    if os.path.exists(f):
        j = json.load(open(f)); names = j['names']; rows = j['rows']
        def popAt(d):
            best = min(rows, key=lambda r: abs(r[0] - d)); return best[0], dict(zip(names, best[1]))
        d4, p4 = popAt(400); d7, p7 = popAt(730)
        res = dict(eight=j['eight'], empty=j['empty'], dissolved=j['dissolved'], firstEmpty=j.get('firstEmpty'), starveTot=sum(j['deadTot']) if isinstance(j.get('deadTot'), list) else j.get('deadTot'),
                   top3=[(v, wd[v], p4.get(v), p7.get(v)) for v, _ in wd.most_common(3)], d4=d4, d7=d7)
    OUT[arm] = dict(y1=dict(decl=len(D1), n=len(R1), atkWin=sum(r['win'] for r in R1)), n=len(R), atkWin=sum(r['win'] for r in R), decl=len(D), byCasus=dict(collections.Counter(d['casus'] for d in D)), agg=A, cap=cap, loot=round(loot, 1), trib=trib, walk=len(walk), res=res, rows=R)
    print(arm, '첫해 선포', len(D1), '싸움', len(R1), '|', '선포', len(D), '싸움', len(R), '공격승', OUT[arm]['atkWin'], '죽음 공·방', A.get('atkDead'), A.get('defDead'), '포로', cap, '약탈', round(loot), '조공', trib, '무혈·항복', len(walk),
          '읽음', round(A.get('pWin', 0), 3), '실제넣음', round(A.get('pAct', 0), 3), 'dEng', round(A.get('dEng', 0), 1), '막은', round(A.get('defStart', 0), 1), '| 730', res and res['eight'], res and ('빈', res['empty'], 'top3', res['top3']))
json.dump(OUT, open(sys.argv[3], 'w'), ensure_ascii=False)
