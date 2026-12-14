#!/usr/bin/env python3
# T1927 표 — 부팅 1020:400 팔(/tmp/t1927/<팔>/sbc-*/): 사람 · 굶어 죽음 · 빈 마을 · 약탈 · 행상 피살 · 털린 % · 떠난 캐러밴 · 교역 먹을 것 · 호위 분포 · 도적 · 소굴 옮김 · 털 것 순위
import json, glob, sys, statistics, os
ROOT = os.environ.get('T_ROOT', '/tmp/t1932')
def one(a):
    D = glob.glob(ROOT + '/%s/sbc-*/' % a)[0]
    P = os.path.basename(glob.glob(D + 'sbc-*.fd-deaths.json')[0]).replace('.fd-deaths.json', '')
    J = json.load(open(D + ''+P+'.json')); F = json.load(open(D + ''+P+'.fd-deaths.json')); fr = dict(F['rows'])
    L = [json.loads(l) for l in open(D + ''+P+'.json.t1901.jsonl') if l.startswith('{"day"')]
    days = {o['day']: o for o in L}; last = L[-1]
    E = [json.loads(l) for l in open(D + ''+P+'.json.t1927d.jsonl') if l.startswith('{"day"')]; E = {o['day']: o for o in E}
    K = json.load(open(D + ''+P+'.json.t1927.json')); T = json.load(open(D + ''+P+'.json.t1913.json'))
    meets = [m for o in L for m in o['meets']]
    def esc(d):
        o = E.get(d) or E.get(max(k for k in E if k <= d)); h = {int(k): v for k, v in o['esc'].items()}; xs = [k for k, v in h.items() for _ in range(v)]
        return '가운데 %s · 0:%d 1:%d 2+:%d' % (statistics.median(xs) if xs else '–', h.get(0, 0), h.get(1, 0), sum(v for k, v in h.items() if k >= 2))
    pop200 = J['rows'][199][1] if len(J['rows']) >= 200 else None
    ed = J.get('emptyDay') or []
    out = dict(arm=a, pop=J['eight']['pop'], starve=F['fdDeadTot'], starve200=fr.get(200), empty=J['empty'], empty200=sum(1 for x in ed if x is not None and x <= 200),
               raided=last['tr']['raided'], killed=last['tr']['killed'], spared=len(K['spared']), sent=last['tr']['arr'], pct=100.0 * last['tr']['raided'] / max(1, last['tr']['arr']),
               lost=last['tr']['lost'], rep=last['tr']['rep'], fi=max(o['fi'] for o in E.values()), esc60=esc(60), esc200=esc(200), esc400=esc(400),
               gangs=[len(days[d]['gangs']) for d in (60, 200, 400) if d in days], mem=[sum(g['n'] for g in days[d]['gangs']) for d in (60, 200, 400) if d in days],
               bstarve=last['st'].get('starve'), t1469=last['st'].get('t1469'), ranks=K['ranks'], why=T['why'],
               mesc={k: sum(1 for m in meets if (m['esc'] if m['esc'] < 2 else 2) == k) for k in (0, 1, 2)}, mraid={k: sum(m['dr'] for m in meets if (m['esc'] if m['esc'] < 2 else 2) == k) for k in (0, 1, 2)})
    return out
for a in sys.argv[1:]:
    try: o = one(a)
    except Exception as e: print(a, '없음', e); continue
    print('==', a); [print('  %s: %s' % (k, v)) for k, v in o.items()]
