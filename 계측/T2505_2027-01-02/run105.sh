# [T2505] 네 철 먼 길 셈을 네 갈래로 나란히.  bash run105.sh <나온 곳> <THIN> 이름=<70-lobby.js> …   (S="winter autumn" 로 철 고름 · 지도 자리 M=)
O=$1; T=$2; shift 2; D=$(cd "$(dirname "$0")" && pwd); M=${M:-/root/m}; mkdir -p $O; declare -A K=([spring]=봄 [summer]=여름 [autumn]=가을 [winter]=겨울)
for s in ${S:-winter autumn summer spring}; do for i in 0 1 2 3; do echo "$s ${K[$s]} $i"; done; done | xargs -P 4 -L 1 bash -c 'PART=$2/4 OUT='$O'/$0.jsonl THIN='$T' node '$D'/far105.js '$M'/$0.json $1 '"$*"' >/dev/null 2>>'$O'/$0.err'
