"""Companio backend integration tests - covers auth, tasks, partner, feed, checkin, dashboard, notifications, subscription, settings."""
import os
import time
import uuid
import pytest
import requests

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://companio-saas.preview.emergentagent.com").rstrip("/")
API = f"{BASE}/api"

ADMIN_EMAIL = "admin@companio.app"
ADMIN_PASSWORD = "Companio@2026"


def _uid():
    return uuid.uuid4().hex[:8]


def _register(name="Test User"):
    email = f"test_{_uid()}@example.com"
    password = "senha123"
    s = requests.Session()
    r = s.post(f"{API}/auth/register", json={"name": name, "email": email, "password": password})
    assert r.status_code == 200, r.text
    return s, r.json(), email, password


# ------------------ Auth ------------------
class TestAuth:
    def test_register_creates_trial_user(self):
        s, u, email, pw = _register("Alice")
        assert u["email"] == email
        assert u["plan_status"] == "trial"
        assert u["onboarded"] is False
        assert u.get("invite_code")
        assert "password_hash" not in u

    def test_login_and_me_and_logout(self):
        s, u, email, pw = _register("Bob")
        # /me via cookie set by register
        r = s.get(f"{API}/auth/me")
        assert r.status_code == 200
        assert r.json()["email"] == email

        # login
        s2 = requests.Session()
        r = s2.post(f"{API}/auth/login", json={"email": email, "password": pw})
        assert r.status_code == 200
        assert r.json()["email"] == email

        # logout
        r = s2.post(f"{API}/auth/logout")
        assert r.status_code == 200
        r = s2.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_login_invalid(self):
        r = requests.post(f"{API}/auth/login", json={"email": "nobody@nope.com", "password": "x"})
        assert r.status_code == 401

    def test_duplicate_register(self):
        s, u, email, pw = _register()
        r = requests.post(f"{API}/auth/register", json={"name": "x", "email": email, "password": "senha123"})
        assert r.status_code == 400

    def test_admin_login(self):
        s = requests.Session()
        r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["email"] == ADMIN_EMAIL
        assert d["plan_status"] == "premium"
        assert d["role"] == "admin"

    def test_forgot_password_ok(self):
        r = requests.post(f"{API}/auth/forgot-password", json={"email": "anyone@x.com"})
        assert r.status_code == 200
        assert r.json().get("ok") is True

    def test_reset_password_invalid_token(self):
        r = requests.post(f"{API}/auth/reset-password", json={"token": "badtoken", "password": "senha123"})
        assert r.status_code == 400


# ------------------ Tasks ------------------
class TestTasks:
    def test_create_complete_reopen_edit_delete(self):
        s, u, email, pw = _register("Task User")
        # create
        r = s.post(f"{API}/tasks", json={"title": "TEST_task1", "priority": "alta", "category": "saude", "visibility": "privada"})
        assert r.status_code == 200
        t = r.json()
        assert t["title"] == "TEST_task1"
        tid = t["task_id"]

        # list
        r = s.get(f"{API}/tasks")
        assert r.status_code == 200
        assert any(x["task_id"] == tid for x in r.json())

        # complete -> streak=1, achievement primeira_tarefa
        r = s.post(f"{API}/tasks/{tid}/complete")
        assert r.status_code == 200
        g = r.json()["gamification"]
        assert g["streak"] == 1
        assert g["total_completed"] == 1
        assert "primeira_tarefa" in g["achievements"]

        # /me shows achievement
        me = s.get(f"{API}/auth/me").json()
        assert "primeira_tarefa" in me.get("achievements", [])

        # reopen -> streak=0
        r = s.post(f"{API}/tasks/{tid}/reopen")
        assert r.status_code == 200
        me = s.get(f"{API}/auth/me").json()
        assert me["streak"] == 0

        # edit
        r = s.put(f"{API}/tasks/{tid}", json={"title": "TEST_updated", "priority": "baixa", "category": "geral", "visibility": "privada"})
        assert r.status_code == 200
        assert r.json()["title"] == "TEST_updated"

        # delete
        r = s.delete(f"{API}/tasks/{tid}")
        assert r.status_code == 200
        # verify gone
        r = s.get(f"{API}/tasks")
        assert not any(x["task_id"] == tid for x in r.json())

    def test_free_plan_task_limit(self):
        s, u, email, pw = _register("Free User")
        # downgrade to free via cancel
        r = s.post(f"{API}/subscription/cancel")
        assert r.status_code == 200
        # create 15 tasks
        for i in range(15):
            r = s.post(f"{API}/tasks", json={"title": f"TEST_t{i}", "visibility": "privada"})
            assert r.status_code == 200, f"failed at {i}: {r.text}"
        # 16th should 402
        r = s.post(f"{API}/tasks", json={"title": "TEST_over", "visibility": "privada"})
        assert r.status_code == 402


# ------------------ Partner / Feed / Reminders ------------------
class TestPartner:
    def test_pair_and_shared_tasks_and_reminder_permissions(self):
        sA, uA, emailA, pwA = _register("Maria")
        sB, uB, emailB, pwB = _register("João")

        # partner info shows own invite code
        r = sA.get(f"{API}/partner")
        assert r.status_code == 200
        codeA = r.json()["invite_code"]
        assert codeA

        # connect to self -> 400
        r = sA.post(f"{API}/partner/connect", json={"code": codeA})
        assert r.status_code == 400

        # invalid code -> 404
        r = sB.post(f"{API}/partner/connect", json={"code": "ZZZZZZ"})
        assert r.status_code == 404

        # B connects using A's code
        r = sB.post(f"{API}/partner/connect", json={"code": codeA})
        assert r.status_code == 200

        # already paired: A tries to connect anywhere -> 400
        r = sA.post(f"{API}/partner/connect", json={"code": "XXXXXX"})
        assert r.status_code == 400

        # A creates two shared tasks
        r = sA.post(f"{API}/tasks", json={"title": "TEST_shared_view", "visibility": "compartilhada"})
        assert r.status_code == 200
        t_view = r.json()["task_id"]

        r = sA.post(f"{API}/tasks", json={"title": "TEST_shared_remind", "visibility": "compartilhada_lembrete"})
        assert r.status_code == 200
        t_remind = r.json()["task_id"]

        # B sees A's shared tasks
        r = sB.get(f"{API}/partner/tasks")
        assert r.status_code == 200
        task_ids = [t["task_id"] for t in r.json()]
        assert t_view in task_ids and t_remind in task_ids

        # B can NOT remind view-only task -> 403
        r = sB.post(f"{API}/partner/remind", json={"task_id": t_view, "message": "oi"})
        assert r.status_code == 403

        # B CAN remind remind-enabled task
        r = sB.post(f"{API}/partner/remind", json={"task_id": t_remind, "message": "não esqueça!"})
        assert r.status_code == 200

        # A receives notification
        r = sA.get(f"{API}/notifications")
        assert r.status_code == 200
        kinds = [n["kind"] for n in r.json()]
        assert "reminder" in kinds and "partner" in kinds

        # A completes the shared task -> feed activity + B notified
        r = sA.post(f"{API}/tasks/{t_remind}/complete")
        assert r.status_code == 200

        r = sB.get(f"{API}/notifications")
        assert any(n["kind"] == "completion" for n in r.json())

        # feed for B should include A's completion activity
        r = sB.get(f"{API}/feed")
        assert r.status_code == 200
        feed = r.json()
        completed_acts = [a for a in feed if a["kind"] == "task_completed"]
        assert len(completed_acts) >= 1
        act_id = completed_acts[0]["activity_id"]

        # B reacts with heart -> add
        r = sB.post(f"{API}/feed/react", json={"activity_id": act_id, "emoji": "❤️"})
        assert r.status_code == 200
        assert r.json()["toggled"] == "added"

        # A notified of reaction
        r = sA.get(f"{API}/notifications")
        assert any(n["kind"] == "reaction" for n in r.json())

        # B reacts same -> removed
        r = sB.post(f"{API}/feed/react", json={"activity_id": act_id, "emoji": "❤️"})
        assert r.json()["toggled"] == "removed"

        # mark notifications read
        r = sA.post(f"{API}/notifications/read")
        assert r.status_code == 200
        r = sA.get(f"{API}/notifications")
        assert all(n["read"] for n in r.json())

        # disconnect
        r = sA.post(f"{API}/partner/disconnect")
        assert r.status_code == 200
        r = sA.get(f"{API}/partner")
        assert r.json()["partner"] is None


# ------------------ Checkin / Dashboard / Settings / Subscription / Onboarding ------------------
class TestMisc:
    def test_checkin_and_partner_mood(self):
        sA, uA, emailA, pwA = _register("MoodA")
        sB, uB, emailB, pwB = _register("MoodB")
        codeA = sA.get(f"{API}/partner").json()["invite_code"]
        sB.post(f"{API}/partner/connect", json={"code": codeA})

        r = sA.post(f"{API}/checkin", json={"mood": "bem"})
        assert r.status_code == 200
        r = sB.post(f"{API}/checkin", json={"mood": "cansado"})
        assert r.status_code == 200

        r = sA.get(f"{API}/checkin/today")
        d = r.json()
        assert d["mine"]["mood"] == "bem"
        assert d["partner"] is not None and d["partner"]["mood"] == "cansado"

    def test_dashboard(self):
        s, u, email, pw = _register("Dash")
        s.post(f"{API}/tasks", json={"title": "TEST_dash1", "visibility": "privada"})
        r = s.get(f"{API}/dashboard")
        assert r.status_code == 200
        d = r.json()
        assert "today_tasks" in d and "counts" in d
        assert d["counts"]["total"] >= 1

    def test_subscription_simulated(self):
        s, u, email, pw = _register("Sub")
        r = s.post(f"{API}/subscription/subscribe")
        assert r.status_code == 200
        me = s.get(f"{API}/auth/me").json()
        assert me["plan_status"] == "premium"
        r = s.post(f"{API}/subscription/cancel")
        me = s.get(f"{API}/auth/me").json()
        assert me["plan_status"] == "free"

    def test_settings_persist(self):
        s, u, email, pw = _register("Setter")
        r = s.put(f"{API}/settings", json={"name": "New Name", "share_checkin": False, "notify_reminders": False})
        assert r.status_code == 200
        me = s.get(f"{API}/auth/me").json()
        assert me["name"] == "New Name"
        assert me["settings"]["share_checkin"] is False
        assert me["settings"]["notify_reminders"] is False

    def test_onboarding_complete(self):
        s, u, email, pw = _register("Onb")
        r = s.post(f"{API}/onboarding/complete")
        assert r.status_code == 200
        me = s.get(f"{API}/auth/me").json()
        assert me["onboarded"] is True

    def test_unauthenticated_endpoints(self):
        for path in ["/auth/me", "/tasks", "/dashboard", "/partner", "/feed", "/notifications"]:
            r = requests.get(f"{API}{path}")
            assert r.status_code == 401, f"{path} did not require auth"
