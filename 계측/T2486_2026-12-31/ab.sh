#!/bin/bash
# [T2486] bash ab.sh <이름:a|b> … — 날 바뀜 둘을 지나는 판(관찰기 뗌 · 하나 약 33분). a = 종전(손잡이 다섯 끔) · b = 지금
D=$(cd "$(dirname "$0")" && pwd)
for x in "$@"; do n=${x%%:*}; if [ "${x##*:}" = a ]; then V=0; else V=1; fi
  T2486_META_TXT=$V T2486_ROW_ONCE=$V T2486_ECON_ONCE=$V T2486_PX_HOLD=$V T2486_CLOSE_WARM=$V T80_PROF=0 T80_SEC=${T80_SEC:-1845} CAP=${CAP:-32} T77_GC=${T77_GC:-1842} bash "$D/run.sh" "$n"; done
