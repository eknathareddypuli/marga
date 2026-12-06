pass() { echo "PASS $1"; }
fail() { echo "FAIL $1"; }
t() { d=$1; f=$2; shift 2; if "$@" >/dev/null 2>&1; then echo "PASS $d"; else echo "FAIL $f"; fi; }
. /usr/lib/marga-net/netlib.sh
[ "$(reach 10.1.0.10 8080)" = "web ready" ] && pass "the web server answers" || fail "the web server does not answer"
inns web ip route | grep -q "10.9.0.0/24 via 10.2.0.20" && pass "the return route is unchanged" || fail "the return route was changed"
