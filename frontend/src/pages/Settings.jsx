import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { User, Bell, ShieldCheck, LogOut } from "lucide-react";
import api, { formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

function Row({ title, desc, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="font-medium text-sm">{title}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      {children}
    </div>
  );
}

export default function Settings() {
  const { user, refresh, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || "");
  const [settings, setSettings] = useState(user?.settings || {});
  const [saving, setSaving] = useState(false);

  useEffect(() => { setName(user?.name || ""); setSettings(user?.settings || {}); }, [user]);

  const save = async () => {
    setSaving(true);
    try {
      await api.put("/settings", { name, ...settings });
      await refresh();
      toast.success("Configurações salvas");
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally { setSaving(false); }
  };

  const toggle = (key) => setSettings((s) => ({ ...s, [key]: !s[key] }));

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="font-heading text-3xl font-bold tracking-tight">Configurações</h1>

      <div className="rounded-3xl border border-border bg-card p-6">
        <h2 className="font-heading text-lg font-semibold flex items-center gap-2"><User className="h-5 w-5 text-primary" /> Conta</h2>
        <div className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" data-testid="settings-name" value={name} onChange={(e) => setName(e.target.value)} className="h-11 rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input value={user?.email || ""} disabled className="h-11 rounded-xl opacity-60" />
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6">
        <h2 className="font-heading text-lg font-semibold flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-emerald-400" /> Privacidade</h2>
        <div className="mt-2 divide-y divide-border/50">
          <Row title="Compartilhar check-in" desc="Seu parceiro pode ver seu humor diário">
            <Switch data-testid="toggle-share-checkin" checked={!!settings.share_checkin} onCheckedChange={() => toggle("share_checkin")} />
          </Row>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6">
        <h2 className="font-heading text-lg font-semibold flex items-center gap-2"><Bell className="h-5 w-5 text-accent" /> Notificações</h2>
        <div className="mt-2 divide-y divide-border/50">
          <Row title="Lembretes do parceiro" desc="Receber quando seu parceiro te lembrar">
            <Switch data-testid="toggle-notify-reminders" checked={!!settings.notify_reminders} onCheckedChange={() => toggle("notify_reminders")} />
          </Row>
          <Row title="Conclusões" desc="Avisar quando seu parceiro concluir uma tarefa">
            <Switch data-testid="toggle-notify-completions" checked={!!settings.notify_completions} onCheckedChange={() => toggle("notify_completions")} />
          </Row>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button variant="ghost" data-testid="settings-logout" onClick={async () => { await logout(); navigate("/"); }} className="rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10 gap-2">
          <LogOut className="h-4 w-4" /> Sair da conta
        </Button>
        <Button data-testid="settings-save" onClick={save} disabled={saving} className="rounded-xl font-semibold px-6">
          {saving ? "Salvando..." : "Salvar alterações"}
        </Button>
      </div>
    </div>
  );
}
