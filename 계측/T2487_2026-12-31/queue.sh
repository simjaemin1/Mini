#!/bin/bash
# T2487 — queue.sh <겨울 세계 db> <가을 세계 db> : 겨울 · 가을 두 번씩, 하나씩 차례로(끝난 판은 one.sh 가 바로 프로젝트 폴더로)
D=$(cd "$(dirname "$0")" && pwd); for r in "winter1 $1 319" "autumn1 $2 240" "winter2 $1 319" "autumn2 $2 240"; do bash "$D/one.sh" $r; done
