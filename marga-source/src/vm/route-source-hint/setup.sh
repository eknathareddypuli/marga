. /usr/lib/marga-net/netlib.sh
mkns db
vlink h-db d-h db
ip addr add 10.4.2.1/24 dev h-db; ip link set h-db up
ip link add d8 type dummy; ip addr add 10.4.8.1/24 dev d8; ip link set d8 up
inns db sh -c "ip addr add 10.4.2.10/24 dev d-h; ip link set d-h up"
serve db 5432 "orders-db ready"
sleep 1
ip route replace 10.4.2.0/24 dev h-db src 10.4.8.1
