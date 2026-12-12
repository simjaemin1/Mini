# grid.py <rows.json> <out.jsonl> — T2082 ② 한 겨울 그림: 불 꺼진 마을 줄마다 T2082 봇(winter · vilout · T2082_DARKD = 그 마을의 불 꺼진 econ 날)을
#   집 자리(가운데 c · 가장자리 e · 바람 센 l) × 방한(맨몸 0 · 삼베 17 · 모시 19) × S(0 · 0.05 · 0.08)로 돌려 사람 수로 더한다.
#   옷 끔 팔 = 모두 방한 0(마을 몸은 장비 옷이 없음 · T2070) · 옷 켬 팔 = 그림 옷 재질 방한(`clothes.warmthOf` · T2078 재질표).
import json, sys, subprocess, os
rows = json.load(open(sys.argv[1])); out = open(sys.argv[2], 'w')
H = {'c': '0,0,1', 'e': '0,0,0.93', 'l': '62672,5520,0.5743'}   # T2078 grid.sh 그대로
WM = {'none': 0, 'hemp': 17, 'ramie': 19, 'leather': 23, 'hide': 23, 'fur': 45}
memo = {}
def bot(S, h, w, Y, days):
  k = (S, h, w, Y, days)
  if k in memo: return memo[k]
  env = dict(os.environ, T2070_WARM=str(w), T2082_DARKD=days, T2074_HOUSE=H[h], T1958_COLD_SHELTER=str(S))
  o = subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)),'t2100-bot.js'), 'winter', str(S), str(Y), 'vilout'], env=env, capture_output=True, text=True).stdout
  r = json.loads([l for l in o.splitlines() if l.startswith('{')][0]); memo[k] = r; return r
for R in rows:
  days = ','.join(map(str, R['days'])); N = R['N']
  shT = sum(R['sh'].get(c, 0) for c in 'cel') or 1
  clT = sum(R['cl'].values()) or 1
  for S in ([0] if os.environ.get('T2100_UNSET')=='1' else (0, 0.05, 0.08)):
    for arm in ('off', 'on'):
      agg = {'slept': 0.0, 'lt100': 0.0, 'lt50': 0.0, 'dead': 0.0}; cells = []
      for h in 'cel':
        fh = R['sh'].get(h, 0) / shT
        if fh <= 0: continue
        for m, cnt in R['cl'].items():
          w = WM.get(m, 0) if arm == 'on' else 0
          n = N * fh * cnt / clT
          r = bot(S, h, w, R['Y'], days)
          agg['slept'] += n
          if r['hpMin'] < 100: agg['lt100'] += n
          if r['hpMin'] < 50: agg['lt50'] += n
          if r['dead']: agg['dead'] += n
          cells.append([h, m, round(n, 1), r['hpMin'], r['dead']])
      out.write(json.dumps({'world': R['world'], 'vil': R['vil'], 'S': S, 'arm': arm, **{k: round(v, 1) for k, v in agg.items()}, 'cells': cells}, ensure_ascii=False) + '\n')
