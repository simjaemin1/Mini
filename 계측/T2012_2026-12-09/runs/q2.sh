#!/bin/bash
/home/user/t2005/sbc2.sh off42 42 41000 X=0 &
sed 's#NODE_OPTIONS="--require /home/user/t2005/obs92.cjs"#NODE_OPTIONS="--require /home/user/t2005/attr.cjs --require /home/user/t2005/obs92.cjs"#' /home/user/t2005/sbc2.sh > /home/user/t2005/sbc2-attr.sh; chmod +x /home/user/t2005/sbc2-attr.sh
/home/user/t2005/sbc2-attr.sh jobs42 42 43000 T2005_RADIUS_GROW=1 T2005_ATTR=jobs &
wait; echo done > /home/user/t2005/q2.done
