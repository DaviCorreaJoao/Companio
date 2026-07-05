import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Plus, ListTodo } from "lucide-react";
import api from "@/lib/api";
import TaskCard from "@/components/tasks/TaskCard";
import TaskModal from "@/components/tasks/TaskModal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const FILTERS = [
  { value: "todas", label: "Todas" },
  { value: "pendente", label: "Pendentes" },
  { value: "concluida", label: "Concluídas" },
  { value: "atrasada", label: "Atrasadas" },
];

export default function Tasks() {
  const [tasks, setTasks] = useState(null);
  const [filter, setFilter] = useState("todas");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    try { const { data } = await api.get("/tasks"); setTasks(data); } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (task) => {
    try {
      if (task.status === "concluida") await api.post(`/tasks/${task.task_id}/reopen`);
      else { await api.post(`/tasks/${task.task_id}/complete`); toast.success("Tarefa concluída 🎉"); }
      load();
    } catch {}
  };
  const edit = (task) => { setEditing(task); setModalOpen(true); };
  const removeTask = async (task) => {
    try { await api.delete(`/tasks/${task.task_id}`); toast.success("Tarefa excluída"); load(); } catch {}
  };
  const openNew = () => { setEditing(null); setModalOpen(true); };

  const filtered = tasks?.filter((t) => filter === "todas" || t.status === filter) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">Minhas tarefas</h1>
          <p className="text-muted-foreground mt-1">Organize sua rotina no seu ritmo.</p>
        </div>
        <Button data-testid="tasks-new" onClick={openNew} className="rounded-xl font-semibold gap-1.5"><Plus className="h-4 w-4" /> Nova</Button>
      </div>

      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList className="bg-card border border-border rounded-xl p-1 h-auto flex-wrap">
          {FILTERS.map((f) => (
            <TabsTrigger key={f.value} value={f.value} data-testid={`filter-${f.value}`} className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              {f.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {!tasks ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card text-center py-16">
          <div className="h-12 w-12 rounded-2xl bg-secondary/60 flex items-center justify-center mx-auto mb-3">
            <ListTodo className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="font-medium">Nenhuma tarefa aqui</p>
          <p className="text-sm text-muted-foreground mt-1">Crie sua primeira tarefa e comece a evoluir.</p>
          <Button variant="secondary" onClick={openNew} className="rounded-xl mt-4 border border-border">Criar tarefa</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => (
            <TaskCard key={t.task_id} task={t} onToggle={toggle} onEdit={edit} onDelete={removeTask} />
          ))}
        </div>
      )}

      <TaskModal open={modalOpen} onOpenChange={setModalOpen} task={editing} onSaved={load} />
    </div>
  );
}
