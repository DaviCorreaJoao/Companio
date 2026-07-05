import { useState, useEffect, useCallback } from "react";
import { Activity, Trophy, CheckCircle2, PlusCircle, Flame } from "lucide-react";
import api from "@/lib/api";
import { REACTIONS } from "@/lib/constants";
import { useAuth } from "@/context/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

const KIND_ICON = {
  task_completed: { icon: CheckCircle2, tint: "bg-emerald-400/15 text-emerald-400" },
  task_created: { icon: PlusCircle, tint: "bg-primary/15 text-primary" },
  achievement: { icon: Trophy, tint: "bg-amber-400/15 text-amber-400" },
  streak: { icon: Flame, tint: "bg-orange-400/15 text-orange-400" },
};

function initials(n = "") { return n.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase() || "U"; }
function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "agora";
  if (diff < 3600) return `${Math.floor(diff / 60)}min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export default function Feed() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);

  const load = useCallback(async () => {
    try { const { data } = await api.get("/feed"); setItems(data); } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const react = async (activityId, emoji) => {
    try { await api.post("/feed/react", { activity_id: activityId, emoji }); load(); } catch {}
  };

  if (!items) return <div className="space-y-4"><Skeleton className="h-8 w-48 rounded-xl" />{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-3xl" />)}</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight">Feed de atividades</h1>
        <p className="text-muted-foreground mt-1">Acompanhe a evolução e incentive com reações.</p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card text-center py-16">
          <div className="h-12 w-12 rounded-2xl bg-secondary/60 flex items-center justify-center mx-auto mb-3">
            <Activity className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="font-medium">Nada por aqui ainda</p>
          <p className="text-sm text-muted-foreground mt-1">Conclua tarefas compartilhadas para aparecerem no feed.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((a) => {
            const meta = KIND_ICON[a.kind] || KIND_ICON.task_created;
            const Icon = meta.icon;
            const counts = {};
            (a.reactions || []).forEach((r) => { counts[r.emoji] = (counts[r.emoji] || 0) + 1; });
            const mine = new Set((a.reactions || []).filter((r) => r.from_user_id === user?.user_id).map((r) => r.emoji));
            return (
              <div key={a.activity_id} className="rounded-3xl border border-border bg-card p-5" data-testid={`feed-item-${a.activity_id}`}>
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={a.author_picture} />
                    <AvatarFallback className="bg-secondary text-xs">{initials(a.author_name)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">
                      <span className="font-semibold">{a.is_mine ? "Você" : a.author_name.split(" ")[0]}</span>{" "}
                      <span className="text-muted-foreground">{a.text}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{timeAgo(a.created_at)}</p>
                  </div>
                  <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${meta.tint}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-4 flex-wrap">
                  {REACTIONS.map((r) => {
                    const active = mine.has(r.emoji);
                    const c = counts[r.emoji] || 0;
                    return (
                      <button
                        key={r.emoji}
                        data-testid={`react-${a.activity_id}-${r.label}`}
                        onClick={() => react(a.activity_id, r.emoji)}
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm transition-all active:scale-90 ${
                          active ? "border-accent bg-accent/15" : "border-border hover:bg-secondary/50"
                        }`}
                      >
                        <span>{r.emoji}</span>
                        {c > 0 && <span className={`text-xs ${active ? "text-accent" : "text-muted-foreground"}`}>{c}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
