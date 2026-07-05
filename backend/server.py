from dotenv import load_dotenv
from pathlib import Path
import os

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
from datetime import datetime, timezone, timedelta, date
import logging
import uuid
import secrets
import bcrypt
import jwt
import httpx

# ----------------------------------------------------------------------------
# Setup
# ----------------------------------------------------------------------------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_DAYS = 7
TRIAL_DAYS = 14
FREE_TASK_LIMIT = 15
EMERGENT_SESSION_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"

app = FastAPI(title="Companio API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("companio")


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.isoformat()


# ----------------------------------------------------------------------------
# Auth helpers
# ----------------------------------------------------------------------------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "exp": now_utc() + timedelta(days=ACCESS_TOKEN_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def set_auth_cookie(response: Response, key: str, value: str, days: int):
    response.set_cookie(
        key=key, value=value, httponly=True, secure=True, samesite="none",
        max_age=days * 24 * 3600, path="/",
    )


def public_user(u: dict) -> dict:
    """Strip sensitive/internal fields and compute live plan status."""
    if not u:
        return u
    u = dict(u)
    u.pop("_id", None)
    u.pop("password_hash", None)
    # live trial expiry evaluation
    status = u.get("plan_status", "free")
    trial_ends = u.get("trial_ends_at")
    if status == "trial" and trial_ends:
        te = datetime.fromisoformat(trial_ends) if isinstance(trial_ends, str) else trial_ends
        if te.tzinfo is None:
            te = te.replace(tzinfo=timezone.utc)
        u["plan_status"] = "trial" if te > now_utc() else "expired"
    return u


async def get_current_user(request: Request) -> dict:
    # 1) Emergent Google session_token (cookie or bearer)
    token = request.cookies.get("session_token")
    bearer = None
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        bearer = auth_header[7:]

    for st in [token, bearer]:
        if not st:
            continue
        session = await db.user_sessions.find_one({"session_token": st})
        if session:
            expires_at = session["expires_at"]
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at < now_utc():
                continue
            user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
            if user:
                return user

    # 2) JWT access_token (cookie or bearer)
    jwt_token = request.cookies.get("access_token") or bearer
    if jwt_token:
        try:
            payload = jwt.decode(jwt_token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            if payload.get("type") == "access":
                user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
                if user:
                    return user
        except jwt.PyJWTError:
            pass

    raise HTTPException(status_code=401, detail="Não autenticado")


# ----------------------------------------------------------------------------
# Models
# ----------------------------------------------------------------------------
class RegisterBody(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=6)


class LoginBody(BaseModel):
    email: EmailStr
    password: str


class ForgotBody(BaseModel):
    email: EmailStr


class ResetBody(BaseModel):
    token: str
    password: str = Field(min_length=6)


class TaskBody(BaseModel):
    title: str
    description: Optional[str] = ""
    date: Optional[str] = None
    time: Optional[str] = None
    priority: str = "media"           # baixa | media | alta
    category: str = "geral"
    repeat: str = "nenhuma"           # nenhuma | diaria | semanal | mensal
    visibility: str = "privada"       # privada | compartilhada | compartilhada_lembrete


class ConnectBody(BaseModel):
    code: str


class RemindBody(BaseModel):
    task_id: str
    message: str


class ReactBody(BaseModel):
    activity_id: str
    emoji: str


class CheckinBody(BaseModel):
    mood: str                         # excelente | bem | neutro | cansado | sobrecarregado


class SettingsBody(BaseModel):
    name: Optional[str] = None
    share_checkin: Optional[bool] = None
    notify_reminders: Optional[bool] = None
    notify_completions: Optional[bool] = None


# ----------------------------------------------------------------------------
# Activity / streak helpers
# ----------------------------------------------------------------------------
async def add_activity(user_id: str, kind: str, text: str, meta: dict = None):
    doc = {
        "activity_id": f"act_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        "kind": kind,                 # task_completed | task_created | streak | reaction | checkin | achievement
        "text": text,
        "meta": meta or {},
        "created_at": iso(now_utc()),
    }
    await db.activities.insert_one(doc)
    return doc


async def add_notification(user_id: str, kind: str, text: str, meta: dict = None):
    await db.notifications.insert_one({
        "notif_id": f"ntf_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        "kind": kind,
        "text": text,
        "meta": meta or {},
        "read": False,
        "created_at": iso(now_utc()),
    })


def compute_streak(completed_dates: List[str]) -> int:
    if not completed_dates:
        return 0
    days = sorted({datetime.fromisoformat(d).date() for d in completed_dates}, reverse=True)
    today = now_utc().date()
    if days[0] != today and days[0] != today - timedelta(days=1):
        return 0
    streak = 0
    cursor = days[0]
    for d in days:
        if d == cursor:
            streak += 1
            cursor = cursor - timedelta(days=1)
        elif d < cursor:
            break
    return streak


async def recompute_gamification(user_id: str):
    completed = await db.tasks.find(
        {"user_id": user_id, "status": "concluida", "completed_at": {"$ne": None}},
        {"_id": 0, "completed_at": 1}
    ).to_list(2000)
    dates = [c["completed_at"] for c in completed if c.get("completed_at")]
    streak = compute_streak(dates)
    total_completed = len(dates)
    achievements = []
    if total_completed >= 1:
        achievements.append("primeira_tarefa")
    if streak >= 7:
        achievements.append("7_dias")
    if streak >= 30:
        achievements.append("30_dias")
    if total_completed >= 100:
        achievements.append("100_tarefas")
    await db.users.update_one(
        {"user_id": user_id},
        {"$set": {"streak": streak, "total_completed": total_completed, "achievements": achievements}},
    )
    return {"streak": streak, "total_completed": total_completed, "achievements": achievements}


# ----------------------------------------------------------------------------
# Auth routes
# ----------------------------------------------------------------------------
@api.post("/auth/register")
async def register(body: RegisterBody, response: Response):
    email = body.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Este email já está cadastrado.")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    doc = {
        "user_id": user_id,
        "email": email,
        "name": body.name.strip(),
        "password_hash": hash_password(body.password),
        "auth_provider": "email",
        "picture": None,
        "role": "user",
        "partner_id": None,
        "invite_code": secrets.token_hex(3).upper(),
        "plan_status": "trial",
        "trial_ends_at": iso(now_utc() + timedelta(days=TRIAL_DAYS)),
        "streak": 0,
        "total_completed": 0,
        "achievements": [],
        "settings": {"share_checkin": True, "notify_reminders": True, "notify_completions": True},
        "onboarded": False,
        "created_at": iso(now_utc()),
    }
    await db.users.insert_one(doc)
    token = create_access_token(user_id, email)
    set_auth_cookie(response, "access_token", token, ACCESS_TOKEN_DAYS)
    return public_user(doc)


@api.post("/auth/login")
async def login(body: LoginBody, request: Request, response: Response):
    email = body.email.lower().strip()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"

    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("count", 0) >= 5:
        locked_until = attempt.get("locked_until")
        if locked_until:
            lu = datetime.fromisoformat(locked_until) if isinstance(locked_until, str) else locked_until
            if lu.tzinfo is None:
                lu = lu.replace(tzinfo=timezone.utc)
            if lu > now_utc():
                raise HTTPException(status_code=429, detail="Muitas tentativas. Tente novamente em alguns minutos.")

    user = await db.users.find_one({"email": email})
    if not user or not user.get("password_hash") or not verify_password(body.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$inc": {"count": 1}, "$set": {"locked_until": iso(now_utc() + timedelta(minutes=15))}},
            upsert=True,
        )
        raise HTTPException(status_code=401, detail="Email ou senha inválidos.")

    await db.login_attempts.delete_one({"identifier": identifier})
    token = create_access_token(user["user_id"], email)
    set_auth_cookie(response, "access_token", token, ACCESS_TOKEN_DAYS)
    return public_user(user)


@api.post("/auth/google/session")
async def google_session(request: Request, response: Response):
    session_id = request.headers.get("X-Session-ID")
    if not session_id:
        raise HTTPException(status_code=400, detail="Session ID ausente.")
    async with httpx.AsyncClient(timeout=15) as hc:
        r = await hc.get(EMERGENT_SESSION_URL, headers={"X-Session-ID": session_id})
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Sessão Google inválida.")
    data = r.json()
    email = data["email"].lower().strip()
    user = await db.users.find_one({"email": email})
    if not user:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user = {
            "user_id": user_id,
            "email": email,
            "name": data.get("name", email.split("@")[0]),
            "password_hash": None,
            "auth_provider": "google",
            "picture": data.get("picture"),
            "role": "user",
            "partner_id": None,
            "invite_code": secrets.token_hex(3).upper(),
            "plan_status": "trial",
            "trial_ends_at": iso(now_utc() + timedelta(days=TRIAL_DAYS)),
            "streak": 0,
            "total_completed": 0,
            "achievements": [],
            "settings": {"share_checkin": True, "notify_reminders": True, "notify_completions": True},
            "onboarded": False,
            "created_at": iso(now_utc()),
        }
        await db.users.insert_one(user)
    else:
        await db.users.update_one(
            {"user_id": user["user_id"]},
            {"$set": {"picture": data.get("picture", user.get("picture"))}},
        )

    session_token = data["session_token"]
    await db.user_sessions.insert_one({
        "user_id": user["user_id"],
        "session_token": session_token,
        "expires_at": iso(now_utc() + timedelta(days=7)),
        "created_at": iso(now_utc()),
    })
    set_auth_cookie(response, "session_token", session_token, 7)
    return public_user(user)


@api.post("/auth/logout")
async def logout(request: Request, response: Response):
    st = request.cookies.get("session_token")
    if st:
        await db.user_sessions.delete_one({"session_token": st})
    response.delete_cookie("session_token", path="/")
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return public_user(user)


@api.post("/auth/forgot-password")
async def forgot_password(body: ForgotBody):
    email = body.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if user:
        reset_token = secrets.token_urlsafe(32)
        await db.password_reset_tokens.insert_one({
            "token": reset_token,
            "user_id": user["user_id"],
            "expires_at": now_utc() + timedelta(hours=1),
            "used": False,
            "created_at": iso(now_utc()),
        })
        logger.info(f"[RESET LINK] {os.environ.get('FRONTEND_URL')}/reset-password?token={reset_token}")
    return {"ok": True, "message": "Se o email existir, você receberá um link de redefinição."}


@api.post("/auth/reset-password")
async def reset_password(body: ResetBody):
    rec = await db.password_reset_tokens.find_one({"token": body.token})
    if not rec or rec.get("used"):
        raise HTTPException(status_code=400, detail="Token inválido ou já utilizado.")
    exp = rec["expires_at"]
    if isinstance(exp, str):
        exp = datetime.fromisoformat(exp)
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < now_utc():
        raise HTTPException(status_code=400, detail="Token expirado.")
    await db.users.update_one({"user_id": rec["user_id"]}, {"$set": {"password_hash": hash_password(body.password)}})
    await db.password_reset_tokens.update_one({"token": body.token}, {"$set": {"used": True}})
    return {"ok": True}


# ----------------------------------------------------------------------------
# Partner routes
# ----------------------------------------------------------------------------
async def get_partner(user: dict) -> Optional[dict]:
    if not user.get("partner_id"):
        return None
    return await db.users.find_one({"user_id": user["partner_id"]}, {"_id": 0})


@api.get("/partner")
async def partner_info(user: dict = Depends(get_current_user)):
    partner = await get_partner(user)
    return {
        "invite_code": user.get("invite_code"),
        "partner": public_user(partner) if partner else None,
    }


@api.post("/partner/connect")
async def partner_connect(body: ConnectBody, user: dict = Depends(get_current_user)):
    if user.get("partner_id"):
        raise HTTPException(status_code=400, detail="Você já tem um parceiro conectado.")
    code = body.code.strip().upper()
    if code == user.get("invite_code"):
        raise HTTPException(status_code=400, detail="Você não pode se conectar a si mesmo.")
    other = await db.users.find_one({"invite_code": code})
    if not other:
        raise HTTPException(status_code=404, detail="Código de convite inválido.")
    if other.get("partner_id"):
        raise HTTPException(status_code=400, detail="Essa pessoa já tem um parceiro.")
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"partner_id": other["user_id"]}})
    await db.users.update_one({"user_id": other["user_id"]}, {"$set": {"partner_id": user["user_id"]}})
    await add_notification(other["user_id"], "partner", f"{user['name']} se conectou com você no Companio! 🎉")
    return {"ok": True, "partner": public_user(await db.users.find_one({"user_id": other['user_id']}, {'_id': 0}))}


@api.post("/partner/disconnect")
async def partner_disconnect(user: dict = Depends(get_current_user)):
    pid = user.get("partner_id")
    if not pid:
        raise HTTPException(status_code=400, detail="Você não tem parceiro conectado.")
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"partner_id": None}})
    await db.users.update_one({"user_id": pid}, {"$set": {"partner_id": None}})
    return {"ok": True}


@api.get("/partner/tasks")
async def partner_tasks(user: dict = Depends(get_current_user)):
    pid = user.get("partner_id")
    if not pid:
        return []
    tasks = await db.tasks.find(
        {"user_id": pid, "visibility": {"$in": ["compartilhada", "compartilhada_lembrete"]}},
        {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    return tasks


@api.post("/partner/remind")
async def partner_remind(body: RemindBody, user: dict = Depends(get_current_user)):
    pid = user.get("partner_id")
    if not pid:
        raise HTTPException(status_code=400, detail="Você não tem parceiro conectado.")
    task = await db.tasks.find_one({"task_id": body.task_id, "user_id": pid}, {"_id": 0})
    if not task or task.get("visibility") != "compartilhada_lembrete":
        raise HTTPException(status_code=403, detail="Você não pode lembrar dessa tarefa.")
    await db.reminders.insert_one({
        "reminder_id": f"rem_{uuid.uuid4().hex[:12]}",
        "from_user_id": user["user_id"],
        "to_user_id": pid,
        "task_id": body.task_id,
        "message": body.message.strip(),
        "created_at": iso(now_utc()),
    })
    await add_notification(pid, "reminder", f"💬 {user['name']}: {body.message.strip()}", {"task_id": body.task_id})
    return {"ok": True}


# ----------------------------------------------------------------------------
# Tasks routes
# ----------------------------------------------------------------------------
def task_status_with_overdue(task: dict) -> dict:
    if task.get("status") == "pendente" and task.get("date"):
        try:
            d = datetime.fromisoformat(task["date"]).date()
            if d < now_utc().date():
                task["status"] = "atrasada"
        except Exception:
            pass
    return task


@api.get("/tasks")
async def list_tasks(user: dict = Depends(get_current_user)):
    tasks = await db.tasks.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [task_status_with_overdue(t) for t in tasks]


@api.post("/tasks")
async def create_task(body: TaskBody, user: dict = Depends(get_current_user)):
    pu = public_user(user)
    if pu.get("plan_status") in ("free", "expired"):
        count = await db.tasks.count_documents({"user_id": user["user_id"]})
        if count >= FREE_TASK_LIMIT:
            raise HTTPException(status_code=402, detail="Limite do plano gratuito atingido. Assine o Premium para tarefas ilimitadas.")
    task_id = f"task_{uuid.uuid4().hex[:12]}"
    doc = {
        "task_id": task_id,
        "user_id": user["user_id"],
        "title": body.title.strip(),
        "description": (body.description or "").strip(),
        "date": body.date,
        "time": body.time,
        "status": "pendente",
        "priority": body.priority,
        "category": body.category,
        "repeat": body.repeat,
        "visibility": body.visibility,
        "completed_at": None,
        "created_at": iso(now_utc()),
    }
    await db.tasks.insert_one(doc)
    if body.visibility in ("compartilhada", "compartilhada_lembrete"):
        await add_activity(user["user_id"], "task_created", f"criou a tarefa “{doc['title']}”", {"task_id": task_id})
    doc.pop("_id", None)
    return doc


@api.put("/tasks/{task_id}")
async def update_task(task_id: str, body: TaskBody, user: dict = Depends(get_current_user)):
    task = await db.tasks.find_one({"task_id": task_id, "user_id": user["user_id"]})
    if not task:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada.")
    await db.tasks.update_one({"task_id": task_id}, {"$set": {
        "title": body.title.strip(),
        "description": (body.description or "").strip(),
        "date": body.date,
        "time": body.time,
        "priority": body.priority,
        "category": body.category,
        "repeat": body.repeat,
        "visibility": body.visibility,
    }})
    return await db.tasks.find_one({"task_id": task_id}, {"_id": 0})


@api.post("/tasks/{task_id}/complete")
async def complete_task(task_id: str, user: dict = Depends(get_current_user)):
    task = await db.tasks.find_one({"task_id": task_id, "user_id": user["user_id"]})
    if not task:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada.")
    await db.tasks.update_one({"task_id": task_id}, {"$set": {"status": "concluida", "completed_at": iso(now_utc())}})
    game = await recompute_gamification(user["user_id"])
    if task.get("visibility") in ("compartilhada", "compartilhada_lembrete"):
        await add_activity(user["user_id"], "task_completed", f"concluiu “{task['title']}” ✅", {"task_id": task_id})
        if user.get("partner_id"):
            await add_notification(user["partner_id"], "completion", f"{user['name']} concluiu “{task['title']}” 🎉", {"task_id": task_id})
    if game["streak"] in (7, 30) or game["total_completed"] in (100,):
        await add_activity(user["user_id"], "achievement", f"alcançou uma conquista! 🏆", {"streak": game["streak"]})
    return {"ok": True, "gamification": game}


@api.post("/tasks/{task_id}/reopen")
async def reopen_task(task_id: str, user: dict = Depends(get_current_user)):
    task = await db.tasks.find_one({"task_id": task_id, "user_id": user["user_id"]})
    if not task:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada.")
    await db.tasks.update_one({"task_id": task_id}, {"$set": {"status": "pendente", "completed_at": None}})
    await recompute_gamification(user["user_id"])
    return {"ok": True}


@api.delete("/tasks/{task_id}")
async def delete_task(task_id: str, user: dict = Depends(get_current_user)):
    res = await db.tasks.delete_one({"task_id": task_id, "user_id": user["user_id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada.")
    await recompute_gamification(user["user_id"])
    return {"ok": True}


# ----------------------------------------------------------------------------
# Feed / reactions
# ----------------------------------------------------------------------------
@api.get("/feed")
async def feed(user: dict = Depends(get_current_user)):
    ids = [user["user_id"]]
    if user.get("partner_id"):
        ids.append(user["partner_id"])
    activities = await db.activities.find({"user_id": {"$in": ids}}, {"_id": 0}).sort("created_at", -1).to_list(100)
    # attach author + reactions
    users = {u["user_id"]: u for u in await db.users.find({"user_id": {"$in": ids}}, {"_id": 0}).to_list(10)}
    act_ids = [a["activity_id"] for a in activities]
    reactions = await db.reactions.find({"activity_id": {"$in": act_ids}}, {"_id": 0}).to_list(2000)
    rmap = {}
    for r in reactions:
        rmap.setdefault(r["activity_id"], []).append(r)
    for a in activities:
        author = users.get(a["user_id"], {})
        a["author_name"] = author.get("name", "Usuário")
        a["author_picture"] = author.get("picture")
        a["is_mine"] = a["user_id"] == user["user_id"]
        a["reactions"] = rmap.get(a["activity_id"], [])
    return activities


@api.post("/feed/react")
async def react(body: ReactBody, user: dict = Depends(get_current_user)):
    activity = await db.activities.find_one({"activity_id": body.activity_id}, {"_id": 0})
    if not activity:
        raise HTTPException(status_code=404, detail="Atividade não encontrada.")
    existing = await db.reactions.find_one({
        "activity_id": body.activity_id, "from_user_id": user["user_id"], "emoji": body.emoji
    })
    if existing:
        await db.reactions.delete_one({"_id": existing["_id"]})
        return {"ok": True, "toggled": "removed"}
    await db.reactions.insert_one({
        "reaction_id": f"rct_{uuid.uuid4().hex[:12]}",
        "activity_id": body.activity_id,
        "from_user_id": user["user_id"],
        "from_name": user["name"],
        "emoji": body.emoji,
        "created_at": iso(now_utc()),
    })
    if activity["user_id"] != user["user_id"]:
        await add_notification(activity["user_id"], "reaction", f"{user['name']} reagiu com {body.emoji} à sua atividade")
    return {"ok": True, "toggled": "added"}


# ----------------------------------------------------------------------------
# Check-in
# ----------------------------------------------------------------------------
@api.post("/checkin")
async def do_checkin(body: CheckinBody, user: dict = Depends(get_current_user)):
    today = now_utc().date().isoformat()
    await db.checkins.update_one(
        {"user_id": user["user_id"], "date": today},
        {"$set": {"mood": body.mood, "updated_at": iso(now_utc())}},
        upsert=True,
    )
    return {"ok": True}


@api.get("/checkin/today")
async def get_checkin(user: dict = Depends(get_current_user)):
    today = now_utc().date().isoformat()
    mine = await db.checkins.find_one({"user_id": user["user_id"], "date": today}, {"_id": 0})
    partner_checkin = None
    if user.get("partner_id"):
        partner = await db.users.find_one({"user_id": user["partner_id"]}, {"_id": 0})
        if partner and partner.get("settings", {}).get("share_checkin", True):
            partner_checkin = await db.checkins.find_one({"user_id": user["partner_id"], "date": today}, {"_id": 0})
    return {"mine": mine, "partner": partner_checkin}


# ----------------------------------------------------------------------------
# Dashboard / stats
# ----------------------------------------------------------------------------
@api.get("/dashboard")
async def dashboard(user: dict = Depends(get_current_user)):
    uid = user["user_id"]
    all_tasks = await db.tasks.find({"user_id": uid}, {"_id": 0}).to_list(2000)
    all_tasks = [task_status_with_overdue(t) for t in all_tasks]
    today = now_utc().date().isoformat()
    today_tasks = [t for t in all_tasks if t.get("date") == today or (t.get("status") != "concluida" and not t.get("date"))]
    pending = [t for t in all_tasks if t["status"] in ("pendente", "atrasada")]
    completed = [t for t in all_tasks if t["status"] == "concluida"]
    completion_rate = round(len(completed) / len(all_tasks) * 100) if all_tasks else 0
    return {
        "today_tasks": sorted(today_tasks, key=lambda x: x.get("time") or "99:99"),
        "counts": {
            "total": len(all_tasks),
            "pending": len(pending),
            "completed": len(completed),
            "completion_rate": completion_rate,
        },
        "streak": user.get("streak", 0),
        "achievements": user.get("achievements", []),
    }


# ----------------------------------------------------------------------------
# Notifications
# ----------------------------------------------------------------------------
@api.get("/notifications")
async def notifications(user: dict = Depends(get_current_user)):
    items = await db.notifications.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return items


@api.post("/notifications/read")
async def read_notifications(user: dict = Depends(get_current_user)):
    await db.notifications.update_many({"user_id": user["user_id"], "read": False}, {"$set": {"read": True}})
    return {"ok": True}


# ----------------------------------------------------------------------------
# Profile / settings / onboarding / subscription
# ----------------------------------------------------------------------------
@api.put("/settings")
async def update_settings(body: SettingsBody, user: dict = Depends(get_current_user)):
    update = {}
    if body.name is not None:
        update["name"] = body.name.strip()
    settings = user.get("settings", {})
    for key in ["share_checkin", "notify_reminders", "notify_completions"]:
        val = getattr(body, key)
        if val is not None:
            settings[key] = val
    update["settings"] = settings
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": update})
    return public_user(await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0}))


@api.post("/onboarding/complete")
async def complete_onboarding(user: dict = Depends(get_current_user)):
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"onboarded": True}})
    return {"ok": True}


@api.post("/subscription/subscribe")
async def subscribe(user: dict = Depends(get_current_user)):
    # SIMULATED subscription — no real payment processing
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"plan_status": "premium", "trial_ends_at": None}})
    return {"ok": True, "plan_status": "premium"}


@api.post("/subscription/cancel")
async def cancel_subscription(user: dict = Depends(get_current_user)):
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"plan_status": "free", "trial_ends_at": None}})
    return {"ok": True, "plan_status": "free"}


@api.get("/")
async def root():
    return {"message": "Companio API", "status": "ok"}


# ----------------------------------------------------------------------------
# App wiring
# ----------------------------------------------------------------------------
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:3000")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("invite_code")
    await db.users.create_index("user_id", unique=True)
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.login_attempts.create_index("identifier")
    await db.user_sessions.create_index("session_token")
    await db.tasks.create_index("user_id")
    await db.activities.create_index("user_id")

    admin_email = os.environ.get("ADMIN_EMAIL", "admin@companio.app")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "user_id": f"user_{uuid.uuid4().hex[:12]}",
            "email": admin_email,
            "name": "Admin Companio",
            "password_hash": hash_password(admin_password),
            "auth_provider": "email",
            "picture": None,
            "role": "admin",
            "partner_id": None,
            "invite_code": secrets.token_hex(3).upper(),
            "plan_status": "premium",
            "trial_ends_at": None,
            "streak": 0,
            "total_completed": 0,
            "achievements": [],
            "settings": {"share_checkin": True, "notify_reminders": True, "notify_completions": True},
            "onboarded": True,
            "created_at": iso(now_utc()),
        })
    elif not verify_password(admin_password, existing.get("password_hash", "")):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
    logger.info("Companio API started.")


@app.on_event("shutdown")
async def shutdown():
    client.close()
