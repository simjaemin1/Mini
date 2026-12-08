/tmp/t1918run.sh fakeRice T1918_FAKE=rice &
/tmp/t1918run.sh fakeOld T1918_FAKE=old &
/tmp/t1918run.sh d-1457 T1838_HEALTH_NO_DEL=1 T1769_BIRTH_IN_K=1 &
/tmp/t1918run.sh d-1838 T1457_NO_K_DEATH=1 T1769_BIRTH_IN_K=1 &
wait
/tmp/t1918run.sh d-1769 T1457_NO_K_DEATH=1 T1838_HEALTH_NO_DEL=1 &
wait
