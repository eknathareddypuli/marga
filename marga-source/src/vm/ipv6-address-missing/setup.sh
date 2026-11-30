. /usr/lib/marga-net/netlib.sh
mkns web
vlink h-web w-h web
ip link set h-web up; ip addr add 10.4.6.1/24 dev h-web; ip -6 addr add fd00:6::1/64 dev h-web
inns web sh -c "ip addr add 10.4.6.10/24 dev w-h; ip link set w-h up; httpd -f -p [::]:8080 -h /srv/v6 >/dev/null 2>&1 &"
mkdir -p /srv/v6; echo "v6 ready" > /srv/v6/index.html
sleep 1
