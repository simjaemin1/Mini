# T2329 판 표 — python3 tab.py <이름=run.json> …  (손님마다 첫 먹기 · 먹은 수 · "모자랍니다" 수 · 허기 0 처음 분 · 끝 허기 · 틱 빈틈)
import json, sys
print('| 판 | 마을 | 먹기 알림 | "모자랍니다" | 허기 0 분 | 끝 허기 | 끝 가방 |\n|---|---|---|---|---|---|---|')
for a in sys.argv[1:]:
    n, p = a.split('=', 1)
    for r in json.load(open(p))['guests']:
        if r.get('err'): print('|', n, '|', r['vname'], '| 오류', r['err'][:80], '| | | | |'); continue
        N = [t for _, t in r['notices']]
        z = next((round(g['sec'] / 60, 1) for g in r['gauges'] if g['hunger'] == 0), '없음')
        print('|', n, '|', r['vname'], '|', sum('먹었습니다' in t for t in N), '|', sum('모자랍' in t for t in N), '|', z, '|', r['end'].get('hunger'), '|', r['end'].get('inv'), '|')
