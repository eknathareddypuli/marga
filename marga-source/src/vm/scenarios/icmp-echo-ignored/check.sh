pass() { echo "PASS $1"; }
fail() { echo "FAIL $1"; }
t() { d=$1; f=$2; shift 2; if "$@" >/dev/null 2>&1; then echo "PASS $d"; else echo "FAIL $f"; fi; }
. /usr/lib/marga-net/netlib.sh
t "ping to the server answers" "ping to the server gets no answer" ping -c1 -W1 10.4.0.10
[ "$(reach 10.4.0.10 8080)" = "storefront ready" ] && pass "the web service still answers" || fail "the web service does not answer"
