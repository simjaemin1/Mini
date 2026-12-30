#!/bin/bash
# [T2473] 네 철 — bash run-far.sh ore|spot <세계 폴더(spring · summer · autumn · winter .db)> <낼 폴더>   철마다 네 갈래(차례로)
D=$(cd "$(dirname "$0")" && pwd); for s in ${S:-spring:3 summer:100 autumn:240 winter:319}; do n=${s%%:*}; rm -f "$3/$1-$n"-*.json; for i in 0 1 2 3; do V=1 node --no-warnings "$D/far73.js" "$1" "$2/$n.db" "${s##*:}" "$3/$1-$n-$i.json" $i/4 > "$3/$1-$n-$i.log" 2>&1 & done; wait; done; echo done > "$3/$1.done"
