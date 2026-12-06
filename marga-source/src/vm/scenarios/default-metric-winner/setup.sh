ip link add u1 type dummy; ip link add u2 type dummy
ip addr add 10.7.1.2/24 dev u1; ip addr add 10.7.2.2/24 dev u2; ip link set u1 up; ip link set u2 up
ip route add default via 10.7.1.1 dev u1 metric 200
ip route add default via 10.7.2.1 dev u2 metric 100
