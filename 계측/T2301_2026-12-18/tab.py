# T2301 — 판마다 막힘 표: 닿는 순간 창(첫 "앞에 와" 알림 −15초 ~ +20초) · 싸움 창(첫 war_battle ~ 끝 알림 +30초)
#   python3 tab.py <판 폴더>… — 막힘 시각은 hrtime(endUs)을 지금 단조 시계와 견주어 UTC 로(상자가 다시 뜨지 않은 동안만 맞다) · CPU 조각 끊음 ±2초는 뺌
import json,sys,time,datetime,re
mono=time.clock_gettime(time.CLOCK_MONOTONIC)*1e6; real=time.time()*1e6
def hms(s): h,m,x=map(int,s.split(':')); return h*3600+m*60+x
for r in sys.argv[1:]:
  L=open(f'{r}/guest.log').read().split('\n')
  arr=[hms(re.match(r'\[(\d\d:\d\d:\d\d)\]',l).group(1)) for l in L if '앞에 와' in l and l.startswith('[')]
  bt=[hms(re.match(r'\[(\d\d:\d\d:\d\d)\]',l).group(1)) for l in L if 'war_battle' in l and l.startswith('[')]
  end=[hms(re.match(r'\[(\d\d:\d\d:\d\d)\]',l).group(1)) for l in L if ('졌습니다' in l or '막아 냈' in l or '이겼습니다' in l) and l.startswith('[')]
  S=[json.loads(l) for l in open(f'{r}/lag/segs.jsonl')]; cuts=[(real-(mono-s['endUs']))/1e6 for s in S]
  B=[]
  for l in open(f'{r}/lag/blocks.jsonl'):
    b=json.loads(l); t=(real-(mono-b['endUs']))/1e6; d=datetime.datetime.fromtimestamp(t,datetime.UTC); sec=d.hour*3600+d.minute*60+d.second+d.microsecond/1e6
    cut=any(abs(t-c)<2 for c in cuts); B.append((sec,b['ms'],cut))
  def win(a,z):
    X=[(s,m) for s,m,c in B if a<=s<=z and not c]; ms=sorted([m for s,m in X],reverse=True)
    return f"막힘>50 {len(X)} · 0.5초 넘음 {sum(1 for m in ms if m>500)} · 합 {sum(ms)} ms · 가장 큰 {ms[:5]}"
  print(f"== {r}")
  if arr: print("  닿는 순간 창:", win(arr[0]-15, arr[0]+20))
  if bt and end: print("  싸움 창:", win(bt[0], end[-1]+30))
  allc=[(s,m) for s,m,c in B if c and m>500]; print("  CPU 조각 끊음(뺀 것):", len(allc), "개 ·", sorted([m for s,m in allc])[-3:] if allc else '')
