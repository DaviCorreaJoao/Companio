import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles } from "lucide-react";
import api, { formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/Logo";
import { GoogleButton } from "@/components/GoogleButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Register() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate(user.onboarded ? "/app" : "/onboarding", { replace: true });
  }, [user, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", { name, email, password });
      setUser(data);
      navigate("/onboarding", { replace: true });
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="hidden lg:flex companio-aurora relative flex-col justify-between p-12 border-r border-border">
        <Logo to="/" />
        <div className="max-w-md">
          <Sparkles className="h-10 w-10 text-primary mb-6" strokeWidth={1.5} />
          <h2 className="font-heading text-3xl font-bold leading-tight">Comece sua jornada compartilhada.</h2>
          <p className="text-muted-foreground mt-3 leading-relaxed">
            14 dias de Premium grátis. Convide alguém de confiança e evoluam juntos, no seu ritmo.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">Incentivo acima de cobrança. Sempre.</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm animate-fade-up">
          <div className="lg:hidden mb-8"><Logo to="/" /></div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">Criar conta</h1>
          <p className="text-muted-foreground mt-2">Grátis por 14 dias, sem cartão.</p>

          <div className="mt-8">
            <GoogleButton label="Cadastrar com Google" testid="google-register-button" />
          </div>
          <div className="flex items-center gap-3 my-6">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">ou</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" data-testid="register-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" className="h-11 rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" data-testid="register-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" className="h-11 rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input id="password" data-testid="register-password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" className="h-11 rounded-xl" />
            </div>
            {error && <p data-testid="register-error" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" data-testid="register-submit" disabled={loading} className="w-full h-11 rounded-xl font-semibold">
              {loading ? "Criando..." : "Criar conta"}
            </Button>
          </form>

          <p className="text-sm text-muted-foreground text-center mt-6">
            Já tem conta?{" "}
            <Link to="/login" data-testid="goto-login" className="text-primary font-medium hover:underline">Entrar</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
