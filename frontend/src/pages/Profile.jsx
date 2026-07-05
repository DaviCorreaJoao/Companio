import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Crown, Flame, CheckCircle2, Trophy, Calendar, Settings as SettingsIcon } from "lucide-react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { ACHIEVEMENTS } from "@/lib/constants";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function initials(n = "") { return n.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase() || "U"; }

const PLAN_LABEL = {
  trial: { label: "Premium Trial", tint: "bg-primary/15 text-primary" },
  premium: { label: "Premium", tint: "bg-amber-400/15 text-amber-400" },
  free: { label: "Gratuito", tint: "bg-secondary text-muted-foreground" },
  expired: { label: "Trial expirado", tint: "bg-rose-500/15 text-rose-400" },
};

export default function Profile() {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const [dash, setDash] = useState(null);

  useEffect(() => {
    refresh();
    api.get("/dashboard").then((r) => setDash(r.data)).catch(() => {});
  }, []); // eslint-disable-line

  const plan = PLAN_LABEL[user?.plan_status] || PLAN_LABEL.free;
  const trialEnd = user?.trial_ends_at ? new Date(user.trial_ends_at) : null;
  const daysLeft = trialEnd ? Math.max(0, Math.ceil((trialEnd - Date.now()) / 86400000)) : null;
  const allAch = Object.keys(ACHIEVEMENTS);
  const owned = new Set(user?.achievements || []);

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-3xl font-bold tracking-tight">Perfil</h1>

      <div className="rounded-3xl border border-border bg-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <Avatar className="h-20 w-20">
            <AvatarImage src={user?.picture} />
            <AvatarFallback className="bg-primary/20 text-primary text-2xl">{initials(user?.name)}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <h2 className="font-heading text-xl font-semibold">{user?.name}</h2>
            <p className="text-muted-foreground text-sm">{user?.email}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge className={`rounded-lg border-0 ${plan.tint}`}><Crown className="h-3 w-3 mr-1" /> {plan.label}</Badge>
              {daysLeft !== null && user?.plan_status === "trial" && <span className="text-xs text-muted-foreground">{daysLeft} dias restantes</span>}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => navigate("/app/configuracoes")} className="rounded-xl border border-border gap-1.5"><SettingsIcon className="h-4 w-4" /> Editar</Button>
            {user?.plan_status !== "premium" && <Button onClick={() => navigate("/app/plano")} data-testid="profile-upgrade" className="rounded-xl font-semibold gap-1.5"><Crown className="h-4 w-4" /> Premium</Button>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-border bg-card p-5">
          <Flame className="h-5 w-5 text-amber-400 mb-2" />
          <p className="text-2xl font-bold font-heading">{dash?.streak ?? user?.streak ?? 0}</p>
          <p className="text-sm text-muted-foreground">Sequência (dias)</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 mb-2" />
          <p className="text-2xl font-bold font-heading">{user?.total_completed ?? 0}</p>
          <p className="text-sm text-muted-foreground">Concluídas</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5">
          <Trophy className="h-5 w-5 text-primary mb-2" />
          <p className="text-2xl font-bold font-heading">{owned.size}</p>
          <p className="text-sm text-muted-foreground">Conquistas</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5">
          <Calendar className="h-5 w-5 text-accent mb-2" />
          <p className="text-2xl font-bold font-heading">{user?.created_at ? new Date(user.created_at).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }) : "-"}</p>
          <p className="text-sm text-muted-foreground">Membro desde</p>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6">
        <h3 className="font-heading text-lg font-semibold flex items-center gap-2"><Trophy className="h-5 w-5 text-amber-400" /> Conquistas</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5">
          {allAch.map((key) => {
            const meta = ACHIEVEMENTS[key];
            const has = owned.has(key);
            return (
              <div key={key} className={`rounded-2xl border p-4 text-center transition-all ${has ? "border-amber-400/30 bg-amber-400/5" : "border-border bg-secondary/20 opacity-50"}`}>
                <div className="text-3xl">{has ? meta.emoji : "🔒"}</div>
                <p className="text-sm font-medium mt-2">{meta.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{meta.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
