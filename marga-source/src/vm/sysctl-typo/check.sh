pass() { echo "PASS $1"; }
fail() { echo "FAIL $1"; }
t() { d=$1; f=$2; shift 2; if "$@" >/dev/null 2>&1; then echo "PASS $d"; else echo "FAIL $f"; fi; }
[ "$(cat /proc/sys/net/ipv4/ip_forward)" = 1 ] && pass "the kernel forwards packets now" || fail "the kernel does not forward packets"
grep -Eq "^net\.ipv4\.ip_forward[ ]*=[ ]*1" /etc/sysctl.conf && pass "the file has the correct setting" || fail "the file does not have a correct net.ipv4.ip_forward line"
grep -q "rp_filter" /etc/sysctl.conf && pass "the other setting is kept" || fail "the rp_filter line was removed"
