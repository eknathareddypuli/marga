pass() { echo "PASS $1"; }
fail() { echo "FAIL $1"; }
t() { d=$1; f=$2; shift 2; if "$@" >/dev/null 2>&1; then echo "PASS $d"; else echo "FAIL $f"; fi; }
. /usr/lib/marga-net/netlib.sh
[ "$(reach 10.4.2.10 5432)" = "orders-db ready" ] && pass "the database answers" || fail "the database does not answer"
inns db ip addr show d-h | grep -q "10.4.2.10/24" && pass "the database host is unchanged" || fail "the database host was changed"
