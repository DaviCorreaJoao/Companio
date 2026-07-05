import { useState } from "react";
import { toast } from "sonner";
import { Crown, Check, Sparkles, BarChart3, Infinity as InfinityIcon, Palette, Trophy } from "lucide-react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const PREMIUM_FEATURES = [
  { icon: InfinityIcon, label: "Tarefas ilimitadas", desc: "Sem limite de 15 tarefas" },
  { icon: BarChart3, label: "Estatísticas avançadas", desc: "Acompanhe padrões e progresso" },
  { icon: Trophy, label: "Gamificação completa", desc: "Todas as conquistas e streaks" },
  { icon: Palette, label: "Personalização e temas", desc: "Deixe do seu jeito" },
];

export default function Subscription() {
  const { user, refresh } = useAuth();
  const [loading, setLoading] = useState(false);
  const isPremium = user?.plan_status === "premium";
  const isTrial = user?.plan_status === "trial";
  const trialEnd = user?.trial_ends_at ? new Date(user.trial_ends_at) : null;
  const daysLeft = trialEnd ? Math.max(0, Math.ceil((trialEnd - Date.now()) / 86400000)) : null;

  const subscribe = async () => {
    setLoading(true);
    try {
      await api.post("/subscription/subscribe");
      await refresh();
      toast.success("Bem-vindo ao Premium! 🎉");
    } catch { toast.error("Não foi possível assinar."); }
    finally { setLoading(false); }
  };

  const cancel = async () => {
    setLoading(true);
    try {
      await api.post("/subscription/cancel");
      await refresh();
      toast.success("Assinatura cancelada. Você voltou ao plano gratuito.");
    } catch {} finally { setLoading(false); }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight">Plano & Assinatura</h1>
        <p className="text-muted-foreground mt-1">
          {isPremium ? "Você tem acesso a tudo. Obrigado por apoiar o Companio 💙"
            : isTrial ? `Você está no Trial Premium — ${daysLeft} dias restantes.`
            : "Desbloqueie todo o potencial do Companio."}
        </p>
      </div>

      {/* Simulated payment notice */}
      <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 px-4 py-3 text-sm text-amber-300/90">
        Modo demonstração: a assinatura é simulada, nenhum pagamento real é processado.
      </div>

      <div className="rounded-3xl border border-primary/40 bg-primary/5 p-7 relative overflow-hidden">
        <div className="absolute top-0 right-0 h-40 w-40 companio-aurora rounded-full blur-3xl opacity-40" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Crown className="h-6 w-6 text-amber-400" />
              <h2 className="font-heading text-2xl font-bold">Premium</h2>
            </div>
            {isPremium && <Badge className="rounded-lg bg-emerald-400/15 text-emerald-400 border-0">Ativo</Badge>}
          </div>
          <p className="text-3xl font-bold mt-4">R$ 19<span className="text-base font-normal text-muted-foreground">/mês</span></p>

          <div className="grid sm:grid-cols-2 gap-4 mt-6">
            {PREMIUM_FEATURES.map((f) => (
              <div key={f.label} className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  <f.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium text-sm">{f.label}</p>
                  <p className="text-xs text-muted-foreground">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-7">
            {isPremium ? (
              <Button variant="secondary" data-testid="cancel-subscription" onClick={cancel} disabled={loading} className="rounded-xl border border-border">
                {loading ? "..." : "Cancelar assinatura"}
              </Button>
            ) : (
              <Button data-testid="subscribe-button" onClick={subscribe} disabled={loading} className="rounded-xl font-semibold h-11 px-8 gap-1.5">
                <Sparkles className="h-4 w-4" /> {loading ? "Processando..." : isTrial ? "Assinar agora" : "Assinar Premium"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6">
        <h3 className="font-heading text-lg font-semibold">Plano Gratuito</h3>
        <p className="text-sm text-muted-foreground mt-1">Sempre disponível, com recursos essenciais.</p>
        <ul className="grid sm:grid-cols-2 gap-2.5 mt-4 text-sm">
          {["1 parceiro conectado", "Até 15 tarefas", "Lembretes e reações", "Feed de atividades"].map((f) => (
            <li key={f} className="flex items-center gap-2 text-muted-foreground"><Check className="h-4 w-4 text-emerald-400" /> {f}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
