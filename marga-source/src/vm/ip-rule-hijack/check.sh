pass() { echo "PASS $1"; }
fail() { echo "FAIL $1"; }
t() { d=$1; f=$2; shift 2; if "$@" >/dev/null 2>&1; then echo "PASS $d"; else echo "FAIL $f"; fi; }
. /usr/lib/marga-net/netlib.sh
[ "$(reach 10.4.3.10 8080)" = "portal ready" ] && pass "the web server answers" || fail "the web server does not answer"
ip route show | grep -q "^10.4.3.0/24" && pass "the main route is still there" || fail "the main route was removed"
