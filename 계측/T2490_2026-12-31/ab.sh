#!/bin/bash
# [T2490] bash ab.sh <이름:a|b> … — 앞뒤 긴 판(관찰기 뗌 · 하나 약 23분 · 한 판씩). a = 종전(T2490_SITE=0) · b = 지금.  앞 판의 존이 다 내려간 뒤에 띄운다(코어 0 을 나눠 쓰면 멈춤이 거짓으로 는다)
D=$(cd "$(dirname "$0")" && pwd)
for x in "$@"; do n=${x%%:*}; while pgrep -f '^[^ ]*node [^ ]*server/zone[.]js' > /dev/null; do sleep 2; done
  if [ "${x##*:}" = a ]; then V=0; else V=1; fi; S=${T80_SEC:-1260}
  T2490_SITE=$V T80_PROF=0 T80_SEC=$S CAP=${CAP:-22} T77_GC=$((S + 3)) bash "$D/run.sh" "$n"; done
