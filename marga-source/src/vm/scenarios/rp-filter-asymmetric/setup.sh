. /usr/lib/marga-net/netlib.sh
mkns web; mkns far
vlink h-wa wa web
nslink web wb far fb
vlink h-far f-h far
ip addr add 10.1.0.1/24 dev h-wa; ip link set h-wa up
ip addr add 10.3.0.1/24 dev h-far; ip link set h-far up
ip link add d9 type dummy; ip addr add 10.9.0.1/24 dev d9; ip link set d9 up
for i in all default h-wa h-far d9; do echo 0 > /proc/sys/net/ipv4/conf/$i/rp_filter 2>/dev/null; done
inns web sh -c "ip addr add 10.1.0.10/24 dev wa; ip link set wa up; ip addr add 10.2.0.10/24 dev wb; ip link set wb up; ip route add 10.9.0.0/24 via 10.2.0.20; for i in all default wa wb; do echo 1 > /proc/sys/net/ipv4/conf/\$i/rp_filter; done"
inns far sh -c "ip addr add 10.2.0.20/24 dev fb; ip link set fb up; ip addr add 10.3.0.2/24 dev f-h; ip link set f-h up; ip route add 10.9.0.0/24 via 10.3.0.1; ip route add 10.1.0.0/24 via 10.2.0.10; echo 1 > /proc/sys/net/ipv4/ip_forward; for i in all default fb f-h; do echo 0 > /proc/sys/net/ipv4/conf/\$i/rp_filter; done"
ip route add 10.2.0.0/24 via 10.3.0.2
serve web 8080 "web ready"
sleep 1
ip route replace 10.1.0.0/24 dev h-wa src 10.9.0.1
