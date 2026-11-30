. /usr/lib/marga-net/netlib.sh
mkns web
vlink h-web w-h web
ip addr add 10.4.3.1/24 dev h-web; ip link set h-web up
inns web sh -c "ip addr add 10.4.3.10/24 dev w-h; ip link set w-h up"
serve web 8080 "portal ready"
sleep 1
ip route add unreachable default table 200
ip rule add priority 100 from all lookup 200
