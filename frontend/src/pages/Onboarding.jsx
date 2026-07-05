import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Heart, Users, ListTodo, ArrowRight, Copy, Check } from "lucide-react";
import api, { formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, refresh } = useAuth();
  const [step, setStep] = useState(0);
  const [code, setCode] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [copied, setCopied] = useState(false);

  const inviteCode = user?.invite_code;

  const copyCode = () => {
    navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    toast.success("Código copiado!");
    setTimeout(() => setCopied(false), 2000);
  };

  const connect = async () => {
    if (!code.trim()) return;
    setConnecting(true);
    try {
      await api.post("/partner/connect", { code: code.trim() });
      toast.success("Parceiro conectado! 🎉");
      setStep(2);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setConnecting(false);
    }
  };

  const finish = async () => {
    try {
      await api.post("/onboarding/complete");
      await refresh();
      navigate("/app", { replace: true });
    } catch {
      navigate("/app", { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-background companio-aurora flex items-center justify-center p-6">
      <div className="w-full max-w-md animate-fade-up">
        <Logo to={null} className="mb-8 justify-center flex" />
        <div className="rounded-3xl border border-border bg-card p-7 sm:p-8">
          {/* Progress dots */}
          <div className="flex gap-1.5 mb-7 justify-center">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-8 bg-primary" : "w-4 bg-border"}`} />
            ))}
          </div>

          {step === 0 && (
            <div className="text-center">
              <div className="h-14 w-14 rounded-2xl bg-accent/15 flex items-center justify-center mx-auto mb-5">
                <Heart className="h-7 w-7 text-accent" />
              </div>
              <h1 className="font-heading text-2xl font-bold">Bem-vindo(a), {user?.name?.split(" ")[0]}!</h1>
              <p className="text-muted-foreground mt-3 leading-relaxed">
                O Companio ajuda você e alguém de confiança a se apoiarem nas tarefas do dia a dia.
                Você controla o que compartilha — sempre.
              </p>
              <Button data-testid="onboarding-next-0" onClick={() => setStep(1)} className="w-full rounded-xl h-11 mt-7 font-semibold">
                Vamos começar <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}

          {step === 1 && (
            <div>
              <div className="h-14 w-14 rounded-2xl bg-primary/15 flex items-center justify-center mx-auto mb-5">
                <Users className="h-7 w-7 text-primary" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-center">Conecte seu parceiro</h1>
              <p className="text-muted-foreground mt-2 text-center text-sm">Compartilhe seu código ou insira o de alguém.</p>

              <div className="mt-6 rounded-2xl border border-border bg-secondary/30 p-4">
                <p className="text-xs text-muted-foreground">Seu código de convite</p>
                <div className="flex items-center justify-between mt-1">
                  <span data-testid="onboarding-invite-code" className="font-mono text-2xl font-bold tracking-widest text-primary">{inviteCode}</span>
                  <button onClick={copyCode} data-testid="copy-code" className="h-9 w-9 rounded-lg hover:bg-secondary flex items-center justify-center">
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4 text-muted-foreground" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 my-5">
                <div className="h-px flex-1 bg-border" /><span className="text-xs text-muted-foreground">ou insira um código</span><div className="h-px flex-1 bg-border" />
              </div>

              <Input data-testid="onboarding-code-input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Código do parceiro" className="h-11 rounded-xl font-mono tracking-widest text-center" maxLength={6} />
              <div className="flex gap-2 mt-5">
                <Button variant="ghost" data-testid="onboarding-skip" onClick={() => setStep(2)} className="flex-1 rounded-xl h-11">Pular por agora</Button>
                <Button data-testid="onboarding-connect" onClick={connect} disabled={connecting || !code.trim()} className="flex-1 rounded-xl h-11 font-semibold">
                  {connecting ? "Conectando..." : "Conectar"}
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="text-center">
              <div className="h-14 w-14 rounded-2xl bg-emerald-400/15 flex items-center justify-center mx-auto mb-5">
                <ListTodo className="h-7 w-7 text-emerald-400" />
              </div>
              <h1 className="font-heading text-2xl font-bold">Tudo pronto!</h1>
              <p className="text-muted-foreground mt-3 leading-relaxed">
                Agora crie suas primeiras tarefas e comece a evoluir. Que tal planejar o dia?
              </p>
              <Button data-testid="onboarding-finish" onClick={finish} className="w-full rounded-xl h-11 mt-7 font-semibold">
                Ir para meu painel <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
