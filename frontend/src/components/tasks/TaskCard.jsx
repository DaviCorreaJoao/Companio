import { Check, Clock, MoreVertical, Pencil, Trash2, RotateCcw, Eye, Bell, Lock } from "lucide-react";
import { categoryMeta, priorityMeta } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const STATUS_STYLES = {
  pendente: "text-muted-foreground",
  concluida: "text-emerald-400 line-through",
  atrasada: "text-rose-400",
};

const VIS_ICON = {
  privada: Lock,
  compartilhada: Eye,
  compartilhada_lembrete: Bell,
};

export default function TaskCard({ task, onToggle, onEdit, onDelete }) {
  const cat = categoryMeta(task.category);
  const pri = priorityMeta(task.priority);
  const CatIcon = cat.icon;
  const VisIcon = VIS_ICON[task.visibility] || Lock;
  const done = task.status === "concluida";

  return (
    <div
      data-testid={`task-card-${task.task_id}`}
      className={`group rounded-2xl border p-4 flex items-start gap-3 transition-colors ${
        done ? "border-border/50 bg-card/50" : "border-border bg-card hover:border-primary/30"
      }`}
    >
      <button
        data-testid={`task-toggle-${task.task_id}`}
        onClick={() => onToggle(task)}
        aria-label={done ? "Reabrir tarefa" : "Concluir tarefa"}
        className={`mt-0.5 h-6 w-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all active:scale-90 ${
          done ? "bg-emerald-400 border-emerald-400" : "border-border hover:border-primary"
        }`}
      >
        {done && <Check className="h-4 w-4 text-background" strokeWidth={3} />}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className={`font-medium truncate ${STATUS_STYLES[task.status]}`}>{task.title}</p>
        </div>
        {task.description && <p className="text-sm text-muted-foreground mt-0.5 line-clamp-1">{task.description}</p>}
        <div className="flex flex-wrap items-center gap-2 mt-2.5">
          <Badge variant="secondary" className="rounded-lg gap-1 font-normal bg-secondary/60">
            <CatIcon className="h-3 w-3" /> {cat.label}
          </Badge>
          <span className={`inline-flex items-center gap-1.5 text-xs ${pri.color}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${pri.dot}`} /> {pri.label}
          </span>
          {(task.date || task.time) && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {task.date && new Date(task.date + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
              {task.time && ` ${task.time}`}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground/70">
            <VisIcon className="h-3 w-3" />
          </span>
          {task.status === "atrasada" && <Badge className="rounded-lg bg-rose-500/15 text-rose-400 border-0">Atrasada</Badge>}
        </div>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button data-testid={`task-menu-${task.task_id}`} aria-label="Ações" className="h-8 w-8 rounded-lg hover:bg-secondary flex items-center justify-center text-muted-foreground transition-colors">
            <MoreVertical className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="bg-card border-border rounded-xl">
          <DropdownMenuItem onClick={() => onToggle(task)} className="gap-2">
            {done ? <><RotateCcw className="h-4 w-4" /> Reabrir</> : <><Check className="h-4 w-4" /> Concluir</>}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onEdit(task)} className="gap-2"><Pencil className="h-4 w-4" /> Editar</DropdownMenuItem>
          <DropdownMenuItem onClick={() => onDelete(task)} className="gap-2 text-destructive focus:text-destructive"><Trash2 className="h-4 w-4" /> Excluir</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
