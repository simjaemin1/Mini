cd /home/user/t2352/w2; T=/home/user/t2352/tmpM; rm -rf $T; mkdir -p $T /tmp/lp-M; S=$(date +%s)
TMPDIR=$T LIB_PORT_DIR=/tmp/lp-M unshare -n bash -c 'python3 -c "
import fcntl,socket,struct
s=socket.socket();r=struct.pack(\"16sh\",b\"lo\",0x1|0x8|0x40);fcntl.ioctl(s,0x8914,r+b\"\0\"*14)"; node scripts/ci-class.js --measure --server --cap 600 --only test-econ-fast.js' > /home/user/t2352/log/measure.log 2>&1
echo "measure rc $? $(( $(date +%s)-S ))" > /home/user/t2352/log/measure.rc
