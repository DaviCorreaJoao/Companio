import { useState, useEffect } from "react";
import { toast } from "sonner";
import api, { formatApiError } from "@/lib/api";
import { CATEGORIES, PRIORITIES, VISIBILITIES, REPEATS } from "@/lib/constants";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

const empty = {
  title: "", description: "", date: "", time: "",
  priority: "media", category: "geral", repeat: "nenhuma", visibility: "privada",
};

export default function TaskModal({ open, onOpenChange, task, onSaved }) {
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(false);
  const editing = Boolean(task);

  useEffect(() => {
    if (open) {
      setForm(task ? { ...empty, ...task, date: task.date || "", time: task.time || "" } : empty);
    }
  }, [open, task]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form, date: form.date || null, time: form.time || null };
      if (editing) {
        await api.put(`/tasks/${task.task_id}`, payload);
        toast.success("Tarefa atualizada");
      } else {
        await api.post("/tasks", payload);
        toast.success("Tarefa criada");
      }
      onOpenChange(false);
      onSaved?.();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border rounded-3xl max-w-lg" data-testid="task-modal">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{editing ? "Editar tarefa" : "Nova tarefa"}</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Defina os detalhes, prioridade e quem pode ver esta tarefa.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Título</Label>
            <Input id="title" data-testid="task-title" required value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Ex: Treino de pernas" className="h-11 rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="desc">Descrição (opcional)</Label>
            <Textarea id="desc" data-testid="task-description" value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Detalhes..." className="rounded-xl resize-none" rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="date">Data</Label>
              <Input id="date" data-testid="task-date" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} className="h-11 rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Hora</Label>
              <Input id="time" data-testid="task-time" type="time" value={form.time} onChange={(e) => set("time", e.target.value)} className="h-11 rounded-xl" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select value={form.category} onValueChange={(v) => set("category", v)}>
                <SelectTrigger data-testid="task-category" className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Prioridade</Label>
              <Select value={form.priority} onValueChange={(v) => set("priority", v)}>
                <SelectTrigger data-testid="task-priority" className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Repetição</Label>
              <Select value={form.repeat} onValueChange={(v) => set("repeat", v)}>
                <SelectTrigger data-testid="task-repeat" className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REPEATS.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Visibilidade</Label>
              <Select value={form.visibility} onValueChange={(v) => set("visibility", v)}>
                <SelectTrigger data-testid="task-visibility" className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {VISIBILITIES.map((v) => <SelectItem key={v.value} value={v.value}>{v.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="ghost" className="rounded-xl" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" data-testid="task-save" disabled={loading} className="rounded-xl font-semibold">
              {loading ? "Salvando..." : editing ? "Salvar" : "Criar tarefa"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
