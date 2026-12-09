#!/usr/bin/env python3
# T1948 표 — /tmp/t1948/<팔>/sbc-*/ : 띠(사람 · 굶어 죽음 · 빈 · 교역 먹을 것 · 농촌9·10·18·20 날 400 사람) · 흐름(50날 칸) · 세 마을 장부
import json, glob, sys, os, collections
ROOT = os.environ.get('T_ROOT', '/tmp/t1957')
THREE = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20']
def load(a):
    D = glob.glob(ROOT + '/%s/sbc-*/' % a)[0]
    P = os.path.basename(glob.glob(D + 'sbc-*.fd-deaths.json')[0]).replace('.fd-deaths.json', '')
    J = json.load(open(D + P + '.json')); F = json.load(open(D + P + '.fd-deaths.json'))
    L = [json.loads(l) for l in open(D + P + '.json.t1948.jsonl') if l.startswith('{"day"')]
    E = [json.loads(l) for l in open(D + P + '.json.t1927d.jsonl') if l.startswith('{"day"')]
    fk = D + P + '.json.t1948fake.json'; fake = json.load(open(fk)) if os.path.exists(fk) else None
    return dict(J=J, F=F, L={o['day']: o for o in L}, E=E, fake=fake)
def band(a):
    o = load(a); J, L = o['J'], o['L']; last = L[max(L)]
    ed = J.get('emptyDay') or []; names = J['names']
    return dict(arm=a, pop=J['eight']['pop'], starve=o['F']['fdDeadTot'], empty=J['empty'], emptyAt=[(names[i], d) for i, d in enumerate(ed) if d is not None],
                fi=max(e['fi'] for e in o['E']), sent=sum(v[1] for v in last['V'].values()), three={n: last['V'].get(n, [None])[0] for n in THREE}, fake=o['fake'])
def flow(a, bins=50, vs=None):
    o = load(a); L = o['L']; days = sorted(L); rows = []
    for b0 in range(0, 400, bins):
        b1 = b0 + bins; D = [d for d in days if b0 < d <= b1]
        if not D: continue
        p = L.get(b0) or L[days[0]]; q = L[D[-1]]
        sel = (lambda n: True) if not vs else (lambda n: n in vs)
        s = lambda k: sum(q['V'][n][k] - (p['V'].get(n, [0] * 8)[k] if b0 else 0) for n in q['V'] if sel(n))
        end = collections.Counter()
        for d in D:
            for k, n in L[d]['end'].items():
                vn, why = k.split('|')
                if sel(vn): end[why] += n
        leg = [sum(L[d]['leg'][i] for d in D) for i in range(3)]
        nc = [c for d in D for c in L[d]['nc'] if sel(c[0])]
        rows.append(dict(bin='%d-%d' % (b0, b1), sent=s(1), arr=sum(L[d]['arr'] for d in D), raided=s(2), fi=round(s(3)), nc=len(nc),
                         dist=round(sum(c[2] for c in nc) / max(1, len(nc))), tdays=round(sum(c[3] for c in nc) / max(1, len(nc)), 2), esc=round(sum(c[4] for c in nc) / max(1, len(nc)), 2),
                         end=dict(end), leg=leg))
    return rows
def ledger(a, vn, d_end, span=100, step=25):
    o = load(a); L = o['L']; out = []
    for b0 in range(d_end - span, d_end, step):
        b1 = b0 + step; p = L[b0]['V'].get(vn); q = L[b1]['V'].get(vn)
        harv = sum(L[d]['V'][vn][7] for d in range(b0 + 1, b1 + 1) if d in L and vn in L[d]['V'])
        imp = q[3] - p[3]; ate = p[6] + harv + imp - q[6]
        out.append(dict(bin='%d-%d' % (b0, b1), pop=(p[0], q[0]), stock=(p[6], q[6]), harvest=round(harv), imp=round(imp), ate_or_out=round(ate), starve=q[4] - p[4], leave=q[5] - p[5], sent=q[1] - p[1], raided=q[2] - p[2]))
    return out
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'band':
        for a in sys.argv[2:]:
            try: print(json.dumps(band(a), ensure_ascii=False))
            except Exception as e: print(a, '없음', e)
    elif mode == 'flow':
        vs = os.environ.get('VS'); vs = vs.split(',') if vs else None
        for a in sys.argv[2:]:
            print('==', a, vs or '세계')
            for r in flow(a, vs=vs): print(json.dumps(r, ensure_ascii=False))
    elif mode == 'ledger':
        a = sys.argv[2]
        for spec in sys.argv[3:]:
            vn, d = spec.split(':'); print('==', a, vn, '비기 앞 100날 (빈 날', d, ')')
            for r in ledger(a, vn, int(d)): print(json.dumps(r, ensure_ascii=False))
