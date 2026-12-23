import socket,fcntl,struct
s=socket.socket();r=struct.pack('16sH14x',b'lo',0x1|0x40);fcntl.ioctl(s,0x8914,r)
