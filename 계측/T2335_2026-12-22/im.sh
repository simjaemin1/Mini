cd /tmp/w
for i in 1 2 3; do for v in 12 6; do
 for s in weather rooms; do for o in 1 0; do ./e2e.sh e1 $s-old$o-v$v-$i e2e-$s.js T2335_OLD=$o T2335_RUNNER=$v T2335_LAG=700; done; done
done; done
