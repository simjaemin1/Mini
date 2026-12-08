# T1816 큰 날 표 — python3 -I bigday.py <판 폴더> <팔> [rep]
#   큰 날 = 그날 떠남 > 그날 앞 사람 ÷ 10. Δ(Rf ÷ N) 를 항으로 가름(전날 줄 → 그날 줄 · 모두 하루치 단위):
#   F: ΔF ÷ (H₁ N₁) · H: F₀ (1/H₁ − 1/H₀) ÷ N₁ + 고리 날 수 n 이 바뀐 몫 q₀ (1/n₁ − 1/n₀) ÷ N₁ · 고리: Δq ÷ (n₁ N₁) · 길 위 짐: Δroad ÷ N₁ · a×W: Δ(a×W) ÷ N₁ · N: Rf₀ (1/N₁ − 1/N₀)
#   (BP4 의 Imp = q/n + 길 위 짐 · 고리 q 는 관찰기 p4q 를 하루치로 · 길 위 짐 = Imp − q/n)
import json, sys, collections as C, statistics as ST
D, ARM = sys.argv[1], sys.argv[2]; REP = len(sys.argv) > 3
TERMS = ['F', 'H', '고리', '길 위 짐', 'a×W', 'N', 'N ← 닿음', '침상', '침상 ← 닿음']
def run(k, s):
    J = json.load(open(f'{D}/{k}-{ARM}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}
    rows = C.defaultdict(dict)
    for r in J['rows']: rows[r[c['vi']]][r[c['d']]] = r
    d0 = min(r[c['d']] for r in J['rows'])
    g = lambda r, k_: r[c[k_]]
    def parts(r):
        U = g(r, 'U'); N = g(r, 'N0'); H = g(r, 'mH'); F = g(r, 'mFH') * H; Imp = g(r, 'mImp'); aW = g(r, 'maW')
        n = g(r, 'p4n') or 0; q = (g(r, 'p4q') or 0) / U; ring = q / n if n else 0
        return dict(N=N, H=H, F=F, Imp=Imp, aW=aW, n=n, q=q, road=Imp - ring, Rf=g(r, 'mRf'), c=g(r, 'cN'))
    out = []
    for v, R in rows.items():
        for d, r in R.items():
            w = r[c['walkOut']] or 0
            if not (w > 0 and w > r[c['N0']] / 10): continue
            p = R.get(d - 1)
            if p is None or g(p, 'mRf') is None or g(r, 'mRf') is None:
                out.append(dict(v=v, d=d, w=w, t='(전날 줄 없음)', early=d <= d0 + 10)); continue
            a, b = parts(p), parts(r); N1 = b['N']; N0 = a['N']
            con = {'F': (b['F'] - a['F']) / (b['H'] * N1), 'H': a['F'] * (1 / b['H'] - 1 / a['H']) / N1 + ((a['q'] * (1 / b['n'] - 1 / a['n'])) / N1 if a['n'] and b['n'] else 0),
                   '고리': ((b['q'] - a['q']) / b['n'] / N1) if b['n'] else (-(a['q'] / a['n']) / N1 if a['n'] else 0), '길 위 짐': (b['road'] - a['road']) / N1, 'a×W': (b['aW'] - a['aW']) / N1, 'N': a['Rf'] * (1 / N1 - 1 / N0)}
            cf0, cf1 = min(1, a['Rf'] / N0), min(1, b['Rf'] / N1)
            raw = b['Rf'] / N1 - a['Rf'] / N0; sc = (cf1 - cf0) / raw if abs(raw) > 1e-12 else 0
            con = {t_: x * sc for t_, x in con.items()}   # 1 에 막힌 몫은 비례로 줄임(합 = ΔcF)
            con['침상'] = min(0, b['c'] - cf1) - min(0, a['c'] - cf0)   # 침상 몫 cB 가 c 를 누른 만큼의 변화
            dc = b['c'] - a['c']
            t = min(con, key=con.get) if dc < -1e-9 and min(con.values()) < -1e-9 else '(c 안 꺾임)'
            if t in ('침상', 'N'): t = t + (' ← 닿음' if (r[c['walkIn']] or 0) + (p[c['walkIn']] or 0) >= N0 / 10 or N1 > N0 * 1.1 else '')
            out.append(dict(v=v, d=d, w=w, t=t, early=d <= d0 + 10, c0=a['c'], c1=b['c'], H0=a['H'], H1=b['H'], q=r[c['q1641']], N=N0, Imp0=a['Imp'], Imp1=b['Imp'], con=con, F0=a['F'], F1=b['F'], n0=a['n'], n1=b['n'], len1=r[c['p4len']]))
    return J, c, rows, d0, out
def table():
    print(f'\n## 큰 날을 가장 크게 꺾은 항 — 팔 {ARM}\n\n| 판틀 · 시드 | 큰 날 | 떠난 사람 | ' + ' | '.join(TERMS) + ' | c 안 꺾임(전날부터 낮음) | 뜬 뒤 열흘 안 | 그 가운데 H 가 뛴 날 |\n|' + '---|' * (len(TERMS) + 6))
    for k in ('s', 'b'):
        for s in ('1020', '505'):
            J, c, rows, d0, out = run(k, s); n = len(out); W = sum(o['w'] for o in out)
            cnt = C.Counter(o['t'] for o in out); ww = C.Counter(); [ww.update({o['t']: o['w']}) for o in out]
            early = [o for o in out if o['early'] and k == 's']; hj = sum(1 for o in out if o.get('H1') and o.get('H0') and o['H1'] > o['H0'] * 1.2)
            cell = lambda t: f"{cnt[t]} · {ww[t]:,}" if cnt[t] else '—'
            print(f"| {k} {s} | {n} | {W:,} | " + ' | '.join(cell(t) for t in TERMS) + f" | {cell('(c 안 꺾임)')} | {len(early)} · {sum(o['w'] for o in early):,} | {hj} |")
    print('\n칸 = 큰 날 수 · 떠난 사람. H 가 뛴 날 = 그날 H 가 전날의 1.2배 넘음(꺾은 항이 무엇이든).')
def detail():
    for k in ('s', 'b'):
        for s in ('1020', '505'):
            J, c, rows, d0, out = run(k, s)
            print(f'\n### {k} {s} — 큰 날 떠난 사람 많은 위 열\n\n| 마을 | 날 | 떠남 / N | q* | c 전날 → 그날 | H | F(하루치) | Imp(고리 n · 고리 길이) | 꺾은 항(Δc 몫: F · H · 고리 · 길 · a×W · N · 침상) |\n|---|---|---|---|---|---|---|---|---|')
            for o in sorted(out, key=lambda o: -o['w'])[:10]:
                if 'con' not in o: print(f"| {J['vill'][o['v']]} | {o['d']} | {o['w']} | | | | | | {o['t']} |"); continue
                cc = ' · '.join(f"{o['con'][t]:+.3f}" for t in ('F', 'H', '고리', '길 위 짐', 'a×W', 'N', '침상'))
                print(f"| {J['vill'][o['v']]} | {o['d']} | {o['w']} / {o['N']} | {o['q']:.1f} | {o['c0']:.3f} → {o['c1']:.3f} | {o['H0']:.0f} → {o['H1']:.0f} | {o['F0']:.0f} → {o['F1']:.0f} | {o['Imp0']:.2f} → {o['Imp1']:.2f} ({o['n0']} → {o['n1']} · {o['len1']}) | {o['t']}({cc}) |")
def repeat():
    for k in ('s', 'b'):
        for s in ('1020', '505'):
            J, c, rows, d0, out = run(k, s); bv = C.Counter(o['v'] for o in out)
            print(f'\n### {k} {s} — 큰 날을 되풀이한 마을 위 다섯(날 줄 · 큰 날과 그 앞뒤 하루)\n\n| 마을 | 큰 날 수 | 날 | N | c(N) | 곳간 날치 | Imp | 떠남 | 닿음 |\n|---|---|---|---|---|---|---|---|---|')
            for v, m in bv.most_common(5):
                ds = sorted(set(x for o in out if o['v'] == v for x in (o['d'] - 1, o['d'], o['d'] + 1)))
                for i, d in enumerate(ds):
                    r = rows[v].get(d)
                    if not r: continue
                    gd = r[c['FE']] / max(1, r[c['N1']] * r[c['U']])
                    print(f"| {J['vill'][v] if i == 0 else ''} | {m if i == 0 else ''} | {d} | {r[c['N0']]} | {r[c['cN']] if r[c['cN']] is None else round(r[c['cN']], 3)} | {gd:.2f} | {r[c['mImp']] if r[c['mImp']] is None else round(r[c['mImp']], 2)} | {r[c['walkOut']]} | {r[c['walkIn']]} |")
if __name__ == '__main__':
    table(); detail()
    if REP: repeat()
