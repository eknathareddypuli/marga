. /usr/lib/marga-net/netlib.sh
mkns web
vlink h-web w-h web
ip addr add 10.4.0.1/24 dev h-web; ip link set h-web up
inns web sh -c "ip addr add 10.4.0.10/24 dev w-h; ip link set w-h up; sysctl -w net.ipv4.icmp_echo_ignore_all=1"
serve web 8080 "storefront ready"
sleep 1
