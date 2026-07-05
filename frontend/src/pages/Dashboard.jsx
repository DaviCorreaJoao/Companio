import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Plus, Flame, ListChecks, CheckCircle2, TrendingUp, Trophy, Sparkles } from "lucide-react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { ACHIEVEMENTS } from "@/lib/constants";
import TaskCard from "@/components/tasks/TaskCard";
import TaskModal from "@/components/tasks/TaskModal";
import CheckinWidget from "@/components/CheckinWidget";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";

function StatCard({ icon: Icon, label, value, tint }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-5">
      <div className={`h-10 w-10 rounded-xl flex items-center justify-center mb-3 ${tint}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-2xl font-bold font-heading">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [partner, setPartner] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const [d, p] = await Promise.all([api.get("/dashboard"), api.get("/partner")]);
      setData(d.data);
      setPartner(p.data.partner);
    } catch {}
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggle = async (task) => {
    try {
      if (task.status === "concluida") await api.post(`/tasks/${task.task_id}/reopen`);
      else {
        await api.post(`/tasks/${task.task_id}/complete`);
        toast.success("Mandou bem! Tarefa concluída 🎉");
      }
      load();
    } catch {}
  };

  const removeTask = async (task) => {
    try { await api.delete(`/tasks/${task.task_id}`); load(); toast.success("Tarefa excluída"); } catch {}
  };

  const firstName = user?.name?.split(" ")[0] || "";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";

  if (!data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-3xl" />)}
        </div>
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">{greeting}, {firstName} 👋</h1>
          <p className="text-muted-foreground mt-1">
            {partner ? `Você e ${partner.name.split(" ")[0]} estão evoluindo juntos.` : "Convide um parceiro para evoluírem juntos."}
          </p>
        </div>
        <Button data-testid="dashboard-new-task" onClick={() => setModalOpen(true)} className="rounded-xl font-semibold gap-1.5">
          <Plus className="h-4 w-4" /> Nova tarefa
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Flame} label="Sequência" value={`${data.streak} dias`} tint="bg-amber-400/15 text-amber-400" />
        <StatCard icon={ListChecks} label="Pendentes" value={data.counts.pending} tint="bg-primary/15 text-primary" />
        <StatCard icon={CheckCircle2} label="Concluídas" value={data.counts.completed} tint="bg-emerald-400/15 text-emerald-400" />
        <StatCard icon={TrendingUp} label="Conclusão" value={`${data.counts.completion_rate}%`} tint="bg-accent/15 text-accent" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Today's tasks */}
        <div className="lg:col-span-2 rounded-3xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg font-semibold">Tarefas de hoje</h2>
            <button onClick={() => navigate("/app/tarefas")} className="text-sm text-primary hover:underline">Ver todas</button>
          </div>
          {data.counts.total > 0 && (
            <div className="mb-4">
              <Progress value={data.counts.completion_rate} className="h-2" />
            </div>
          )}
          {data.today_tasks.length === 0 ? (
            <div className="text-center py-10">
              <div className="h-12 w-12 rounded-2xl bg-secondary/60 flex items-center justify-center mx-auto mb-3">
                <Sparkles className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="font-medium">Nenhuma tarefa para hoje</p>
              <p className="text-sm text-muted-foreground mt-1">Que tal planejar o dia? 💙</p>
              <Button variant="secondary" onClick={() => setModalOpen(true)} className="rounded-xl mt-4 border border-border">Criar tarefa</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {data.today_tasks.map((t) => (
                <TaskCard key={t.task_id} task={t} onToggle={toggle} onEdit={() => navigate("/app/tarefas")} onDelete={removeTask} />
              ))}
            </div>
          )}
        </div>

        {/* Side: checkin + achievements */}
        <div className="space-y-6">
          <CheckinWidget partnerName={partner?.name?.split(" ")[0]} />
          <div className="rounded-3xl border border-border bg-card p-6">
            <h3 className="font-heading text-lg font-semibold flex items-center gap-2"><Trophy className="h-5 w-5 text-amber-400" /> Conquistas</h3>
            {data.achievements.length === 0 ? (
              <p className="text-sm text-muted-foreground mt-3">Complete tarefas para desbloquear conquistas.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 mt-4">
                {data.achievements.map((a) => {
                  const meta = ACHIEVEMENTS[a];
                  if (!meta) return null;
                  return (
                    <div key={a} className="rounded-2xl border border-border bg-secondary/30 p-3 text-center">
                      <div className="text-2xl">{meta.emoji}</div>
                      <p className="text-xs font-medium mt-1">{meta.label}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <TaskModal open={modalOpen} onOpenChange={setModalOpen} onSaved={load} />
    </div>
  );
}
