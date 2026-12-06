pass() { echo "PASS $1"; }
fail() { echo "FAIL $1"; }
t() { d=$1; f=$2; shift 2; if "$@" >/dev/null 2>&1; then echo "PASS $d"; else echo "FAIL $f"; fi; }
. /usr/lib/marga-net/netlib.sh
t "the app answers ping" "the app does not answer ping" ping -c1 -W1 10.4.1.10
[ "$(reach 10.4.1.10 8080)" = "app ready" ] && pass "the app answers on port 8080" || fail "the app does not answer on port 8080"
