. /usr/lib/marga-net/netlib.sh
mkns app
vlink h-app a-h app
ip addr add 10.4.1.1/24 dev h-app; ip link set h-app up
inns app sh -c "ip addr add 10.4.1.10/24 dev a-h; ip link set a-h up"
serve app 8080 "app ready"
sleep 1
arp -i h-app -s 10.4.1.10 02:00:00:00:00:99
