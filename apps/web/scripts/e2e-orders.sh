#!/usr/bin/env bash
# End-to-end check of ordering, tracking and the admin API against a running Worker.
# LOCAL ONLY: it creates orders and uses up rate limits. Needs admins created with
#   ADMIN_PASSWORD=Local-test-pass-2026 npm run admin:create -- --email owner@test.local --name "Owner" --role super_admin --local
#   (and the same for staff@test.local with --role staff), then `npm run cf:preview` in another terminal.
set -u
B=${BASE_URL:-http://127.0.0.1:8787}; O="Origin: $B"; J="Content-Type: application/json"
pass=0; fail=0
check(){ if [ "$2" = "$3" ]; then echo "PASS $1"; pass=$((pass+1)); else echo "FAIL $1 (got $2, want $3)"; fail=$((fail+1)); fi; }

# 1 customer places an order
R=$(curl -s -w '\n%{http_code}' -X POST $B/api/orders -H "$O" -H "$J" -d '{"name":"Ram Bahadur","phone":"9812345678","email":"ram@example.com","service":"police-clearance","message":"Need it for Korea"}')
check "public order created" "$(echo "$R" | tail -1)" 201
CODE=$(echo "$R" | head -1 | python3 -c 'import json,sys;print(json.load(sys.stdin)["trackingCode"])'); echo "  code=$CODE"
check "code format NOS-YYYY-XXXXXXXX" "$(echo $CODE | grep -cE '^NOS-[0-9]{4}-[0-9A-HJKMNP-TV-Z]{8}$')" 1

# 2 public tracking
T=$(curl -s $B/api/track?code=$(echo $CODE | tr A-Z a-z))
check "track (lower-case code) returns received" "$(echo "$T" | python3 -c 'import json,sys;print(json.load(sys.stdin)["status"])')" received
check "track hides name/phone/email/message" "$(echo "$T" | grep -ciE 'ram|9812345678|example|korea')" 0
check "track unknown code 404" "$(curl -s -o /dev/null -w '%{http_code}' "$B/api/track?code=NOS-2026-ZZZZZZZZ")" 404
check "track garbage 400" "$(curl -s -o /dev/null -w '%{http_code}' "$B/api/track?code=%27%20or%201=1--")" 400
check "track no-store cache header" "$(curl -sI "$B/api/track?code=$CODE" | grep -ci 'cache-control: no-store')" 1

# 3 order form protections
check "order from other origin blocked" "$(curl -s -o /dev/null -w '%{http_code}' -X POST $B/api/orders -H 'Origin: https://evil.example' -H "$J" -d '{}')" 403
check "order invalid input 400" "$(curl -s -o /dev/null -w '%{http_code}' -X POST $B/api/orders -H "$O" -H "$J" -d '{"name":"x","phone":"1","service":"../x"}')" 400
check "order honeypot rejected" "$(curl -s -o /dev/null -w '%{http_code}' -X POST $B/api/orders -H "$O" -H "$J" -d '{"name":"Bot","phone":"9812345678","service":"police-clearance","website":"x"}')" 400

# 4 admin API locked without login
check "admin list without session 401" "$(curl -s -o /dev/null -w '%{http_code}' $B/api/admin/orders)" 401
check "admin forged cookie 401" "$(curl -s -o /dev/null -w '%{http_code}' -H 'Cookie: __Host-nos_admin=forged' $B/api/admin/orders)" 401
check "login wrong password 401" "$(curl -s -o /dev/null -w '%{http_code}' -X POST $B/api/admin/login -H "$O" -H "$J" -d '{"email":"owner@test.local","password":"nope"}')" 401

# 5 admin login
H=$(curl -s -D - -o /dev/null -X POST $B/api/admin/login -H "$O" -H "$J" -d '{"email":"owner@test.local","password":"Local-test-pass-2026"}')
check "login sets HttpOnly Secure SameSite=Strict cookie" "$(echo "$H" | grep -i set-cookie | grep -c 'HttpOnly; Secure; SameSite=Strict')" 1
TOK=$(echo "$H" | grep -i set-cookie | sed -E 's/.*__Host-nos_admin=([^;]+).*/\1/' | tr -d '\r'); C="Cookie: __Host-nos_admin=$TOK"

L=$(curl -s "$B/api/admin/orders?q=9812345678" -H "$C")
check "admin search by phone finds order" "$(echo "$L" | python3 -c 'import json,sys;print(json.load(sys.stdin)["total"])')" 1
ID=$(echo "$L" | python3 -c 'import json,sys;print(json.load(sys.stdin)["rows"][0]["id"])')
check "admin search by code" "$(curl -s "$B/api/admin/orders?q=$CODE" -H "$C" | python3 -c 'import json,sys;print(json.load(sys.stdin)["total"])')" 1
check "admin dashboard page 200" "$(curl -s -o /dev/null -w '%{http_code}' $B/admin -H "$C")" 200
check "admin order page 200" "$(curl -s -o /dev/null -w '%{http_code}' $B/admin/orders/$ID -H "$C")" 200

# 6 status change without Origin is blocked (CSRF), with Origin works
check "status change cross-site blocked" "$(curl -s -o /dev/null -w '%{http_code}' -X POST $B/api/admin/orders/$ID/status -H "$C" -H 'Origin: https://evil.example' -H "$J" -d '{"status":"completed"}')" 403
check "status change invalid status 400" "$(curl -s -o /dev/null -w '%{http_code}' -X POST $B/api/admin/orders/$ID/status -H "$C" -H "$O" -H "$J" -d '{"status":"hacked"}')" 400
curl -s -o /dev/null -X PATCH $B/api/admin/orders/$ID -H "$C" -H "$O" -H "$J" -d '{"internalNotes":"Passport 09876543 checked","estimatedCompletion":"2027-01-10"}'
S=$(curl -s -w '\n%{http_code}' -X POST $B/api/admin/orders/$ID/status -H "$C" -H "$O" -H "$J" -d '{"status":"documents_required","publicRemark":"Please send your citizenship copy on WhatsApp."}')
check "status updated to documents_required" "$(echo "$S" | tail -1)" 200

T=$(curl -s "$B/api/track?code=$CODE")
check "customer sees new status" "$(echo "$T" | python3 -c 'import json,sys;print(json.load(sys.stdin)["status"])')" documents_required
check "customer sees public remark" "$(echo "$T" | grep -c 'citizenship copy')" 1
check "customer sees estimated date" "$(echo "$T" | python3 -c 'import json,sys;print(json.load(sys.stdin)["estimatedCompletionAt"])')" 1799539200
check "internal note never public" "$(echo "$T" | grep -c '09876543')" 0
check "history has 2 entries" "$(echo "$T" | python3 -c 'import json,sys;print(len(json.load(sys.stdin)["history"]))')" 2

# 7 admin creates an order
N=$(curl -s -w '\n%{http_code}' -X POST $B/api/admin/orders -H "$C" -H "$O" -H "$J" -d '{"name":"Sita Sharma","phone":"9800000001","service":"europass-cv","publicRemark":"We will call you today."}')
check "admin create order 201" "$(echo "$N" | tail -1)" 201
check "stats total 2" "$(curl -s $B/api/admin/stats -H "$C" | python3 -c 'import json,sys;print(json.load(sys.stdin)["total"])')" 2
check "filter by status" "$(curl -s "$B/api/admin/orders?status=documents_required" -H "$C" | python3 -c 'import json,sys;print(json.load(sys.stdin)["total"])')" 1

# 8 staff cannot see unassigned orders
SH=$(curl -s -D - -o /dev/null -X POST $B/api/admin/login -H "$O" -H "$J" -d '{"email":"staff@test.local","password":"Local-test-pass-2026"}')
ST=$(echo "$SH" | grep -i set-cookie | sed -E 's/.*__Host-nos_admin=([^;]+).*/\1/' | tr -d '\r')
check "staff sees 0 unassigned orders" "$(curl -s $B/api/admin/orders -H "Cookie: __Host-nos_admin=$ST" | python3 -c 'import json,sys;print(json.load(sys.stdin)["total"])')" 0
check "staff cannot open unassigned order" "$(curl -s -o /dev/null -w '%{http_code}' $B/api/admin/orders/$ID -H "Cookie: __Host-nos_admin=$ST")" 404

# 9 logout kills session
curl -s -o /dev/null -X POST $B/api/admin/logout -H "$C" -H "$O" -H "$J" -d '{}'
check "after logout session rejected" "$(curl -s -o /dev/null -w '%{http_code}' $B/api/admin/orders -H "$C")" 401

# 10 rate limit on tracking (30 per 10 min per IP)
codes=""; for i in $(seq 1 35); do codes="$codes $(curl -s -o /dev/null -w '%{http_code}' "$B/api/track?code=$CODE")"; done
check "tracking rate limit kicks in" "$(echo $codes | tr ' ' '\n' | grep -c 429 | awk '{print ($1>0)}')" 1

# 11 security headers
check "security headers present" "$(curl -sI $B/track-order | grep -ciE 'x-frame-options: DENY|x-content-type-options: nosniff|strict-transport-security')" 3
echo "== $pass passed, $fail failed"
