echo 0 > /proc/sys/net/ipv4/ip_forward
mkdir -p /etc
printf "# kernel settings for the gateway\nnet.ipv4.ip_foward = 1\nnet.ipv4.conf.all.rp_filter = 1\n" > /etc/sysctl.conf
