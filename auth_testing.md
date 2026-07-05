# Companio Auth Testing Playbook

Companio uses TWO auth methods sharing one user collection (`user_id` UUID field):
1. Email/Password JWT (cookie `access_token`, also accepts Bearer)
2. Emergent Google OAuth (cookie `session_token`, stored in `user_sessions`)

`get_current_user` checks `session_token` (DB lookup) first, then `access_token` JWT.

## Step 1: MongoDB Verification
```
mongosh
use test_database
db.users.find({role: "admin"}).pretty()
db.users.findOne({role: "admin"}, {password_hash: 1})
```
Verify: bcrypt hash starts with `$2b$`; indexes on users.email (unique), login_attempts.identifier, password_reset_tokens.expires_at (TTL), user_sessions.session_token.

## Step 2: Email/Password API
```
curl -c cookies.txt -X POST http://localhost:8001/api/auth/register -H "Content-Type: application/json" -d '{"name":"Maria","email":"maria@test.com","password":"senha123"}'
curl -c cookies.txt -X POST http://localhost:8001/api/auth/login -H "Content-Type: application/json" -d '{"email":"maria@test.com","password":"senha123"}'
cat cookies.txt
curl -b cookies.txt http://localhost:8001/api/auth/me
```
Login returns the user object and sets `access_token` cookie. `/me` returns same user.

## Step 3: Google session (simulate)
```
mongosh --eval "
use('test_database');
var userId = 'user_' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({user_id:userId,email:'g.'+Date.now()+'@test.com',name:'Google User',auth_provider:'google',role:'user',plan_status:'trial',created_at:new Date()});
db.user_sessions.insertOne({user_id:userId,session_token:sessionToken,expires_at:new Date(Date.now()+7*24*3600*1000),created_at:new Date()});
print('session_token: '+sessionToken);
"
curl -X GET http://localhost:8001/api/auth/me -H "Authorization: Bearer <session_token>"
```

## Admin credentials
See /app/memory/test_credentials.md
