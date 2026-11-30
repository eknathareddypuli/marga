ip link add p1 type dummy; ip addr add 10.20.0.2/24 dev p1; ip link set p1 up
ip link add p2 type dummy; ip addr add 10.30.0.2/24 dev p2; ip link set p2 up
ip route add 192.168.0.0/16 via 10.20.0.1 dev p1 table 20
ip route add default via 10.30.0.1 dev p2 table 30
ip rule add priority 100 from 172.16.0.0/12 lookup 30
ip rule add priority 200 to 192.168.0.0/16 lookup 20
ip rule add priority 300 from all lookup 30
