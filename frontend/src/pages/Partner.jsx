import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Users, Copy, Check, Link2, Bell, Unlink, Clock } from "lucide-react";
import api, { formatApiError } from "@/lib/api";
import { categoryMeta } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

function initials(n = "") { return n.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase() || "U"; }

export default function Partner() {
  const [info, setInfo] = useState(null);
  const [partnerTasks, setPartnerTasks] = useState([]);
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [remindTask, setRemindTask] = useState(null);
  const [remindMsg, setRemindMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/partner");
      setInfo(data);
      if (data.partner) {
        const t = await api.get("/partner/tasks");
        setPartnerTasks(t.data);
      }
    } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const copyCode = () => {
    navigator.clipboard.writeText(info.invite_code);
    setCopied(true); toast.success("Código copiado!");
    setTimeout(() => setCopied(false), 2000);
  };

  const connect = async () => {
    if (!code.trim()) return;
    setConnecting(true);
    try {
      await api.post("/partner/connect", { code: code.trim() });
      toast.success("Parceiro conectado! 🎉");
      setCode(""); load();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally { setConnecting(false); }
  };

  const disconnect = async () => {
    try { await api.post("/partner/disconnect"); toast.success("Parceiro desconectado"); setPartnerTasks([]); load(); } catch {}
  };

  const openRemind = (task) => { setRemindTask(task); setRemindMsg(`Ei, lembra da sua tarefa: ${task.title} 💪`); };
  const sendRemind = async () => {
    try {
      await api.post("/partner/remind", { task_id: remindTask.task_id, message: remindMsg });
      toast.success("Lembrete enviado com carinho 💙");
      setRemindTask(null);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    }
  };

  if (!info) return <div className="space-y-4"><Skeleton className="h-40 rounded-3xl" /><Skeleton className="h-64 rounded-3xl" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight">Parceiro</h1>
        <p className="text-muted-foreground mt-1">Evoluam juntos, apoiando um ao outro.</p>
      </div>

      {!info.partner ? (
        <>
          <div className="rounded-3xl border border-border bg-card p-6">
            <h2 className="font-heading text-lg font-semibold flex items-center gap-2"><Link2 className="h-5 w-5 text-primary" /> Seu código de convite</h2>
            <p className="text-sm text-muted-foreground mt-1">Compartilhe com alguém de confiança para se conectarem.</p>
            <div className="flex items-center justify-between mt-4 rounded-2xl border border-border bg-secondary/30 p-4">
              <span data-testid="invite-code" className="font-mono text-2xl font-bold tracking-widest text-primary">{info.invite_code}</span>
              <Button variant="ghost" size="icon" onClick={copyCode} data-testid="copy-invite" className="rounded-lg">
                {copied ? <Check className="h-5 w-5 text-emerald-400" /> : <Copy className="h-5 w-5" />}
              </Button>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card p-6">
            <h2 className="font-heading text-lg font-semibold flex items-center gap-2"><Users className="h-5 w-5 text-accent" /> Conectar a um parceiro</h2>
            <p className="text-sm text-muted-foreground mt-1">Insira o código que você recebeu.</p>
            <div className="flex gap-2 mt-4">
              <Input data-testid="connect-code-input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Código do parceiro" maxLength={6} className="h-11 rounded-xl font-mono tracking-widest" />
              <Button data-testid="connect-button" onClick={connect} disabled={connecting || !code.trim()} className="rounded-xl font-semibold px-6">
                {connecting ? "..." : "Conectar"}
              </Button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="rounded-3xl border border-border bg-card p-6" data-testid="partner-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Avatar className="h-14 w-14">
                  <AvatarImage src={info.partner.picture} />
                  <AvatarFallback className="bg-primary/20 text-primary text-lg">{initials(info.partner.name)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-heading text-lg font-semibold">{info.partner.name}</p>
                  <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">🔥 {info.partner.streak || 0} dias</span>
                    <span>✅ {info.partner.total_completed || 0} concluídas</span>
                  </div>
                </div>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon" data-testid="disconnect-button" className="rounded-xl text-muted-foreground hover:text-destructive" aria-label="Desconectar">
                    <Unlink className="h-5 w-5" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-card border-border rounded-3xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Desconectar parceiro?</AlertDialogTitle>
                    <AlertDialogDescription>Vocês deixarão de ver as atividades um do outro. Isso pode ser refeito depois.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-xl">Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={disconnect} data-testid="confirm-disconnect" className="rounded-xl bg-destructive hover:bg-destructive/90">Desconectar</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card p-6">
            <h2 className="font-heading text-lg font-semibold">Tarefas compartilhadas de {info.partner.name.split(" ")[0]}</h2>
            <p className="text-sm text-muted-foreground mt-1">Acompanhe e incentive — você nunca edita ou conclui por ele(a).</p>
            {partnerTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-10">Nenhuma tarefa compartilhada ainda.</p>
            ) : (
              <div className="space-y-3 mt-4">
                {partnerTasks.map((t) => {
                  const cat = categoryMeta(t.category);
                  const CatIcon = cat.icon;
                  const done = t.status === "concluida";
                  return (
                    <div key={t.task_id} className="rounded-2xl border border-border bg-secondary/20 p-4 flex items-center gap-3">
                      <div className={`h-6 w-6 rounded-lg border-2 flex items-center justify-center shrink-0 ${done ? "bg-emerald-400 border-emerald-400" : "border-border"}`}>
                        {done && <Check className="h-4 w-4 text-background" strokeWidth={3} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-medium truncate ${done ? "line-through text-muted-foreground" : ""}`}>{t.title}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <Badge variant="secondary" className="rounded-lg gap-1 font-normal bg-secondary/60"><CatIcon className="h-3 w-3" /> {cat.label}</Badge>
                          {t.time && <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" /> {t.time}</span>}
                        </div>
                      </div>
                      {t.visibility === "compartilhada_lembrete" && !done && (
                        <Button variant="secondary" size="sm" data-testid={`remind-${t.task_id}`} onClick={() => openRemind(t)} className="rounded-lg gap-1.5 border border-border">
                          <Bell className="h-3.5 w-3.5" /> Lembrar
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      <Dialog open={Boolean(remindTask)} onOpenChange={(o) => !o && setRemindTask(null)}>
        <DialogContent className="bg-card border-border rounded-3xl">
          <DialogHeader><DialogTitle className="font-heading">Enviar lembrete</DialogTitle></DialogHeader>
          <Input data-testid="remind-message" value={remindMsg} onChange={(e) => setRemindMsg(e.target.value)} className="h-11 rounded-xl" />
          <DialogFooter>
            <Button variant="ghost" className="rounded-xl" onClick={() => setRemindTask(null)}>Cancelar</Button>
            <Button data-testid="send-remind" onClick={sendRemind} className="rounded-xl font-semibold">Enviar 💙</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
