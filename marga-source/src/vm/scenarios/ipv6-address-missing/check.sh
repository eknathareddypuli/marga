pass() { echo "PASS $1"; }
fail() { echo "FAIL $1"; }
t() { d=$1; f=$2; shift 2; if "$@" >/dev/null 2>&1; then echo "PASS $d"; else echo "FAIL $f"; fi; }
. /usr/lib/marga-net/netlib.sh
wget -q -T 2 -O - "http://[fd00:6::10]:8080/" 2>/dev/null | grep -q "v6 ready" && pass "the server answers over IPv6" || fail "the server does not answer over IPv6"
t "the IPv4 address still answers" "the IPv4 address does not answer" ping -c1 -W1 10.4.6.10
