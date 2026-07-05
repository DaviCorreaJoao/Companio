import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import api, { formatApiError } from "@/lib/api";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      toast.success("Senha redefinida! Faça login novamente.");
      navigate("/login", { replace: true });
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm animate-fade-up">
        <Logo to="/" className="mb-10" />
        <h1 className="font-heading text-3xl font-bold tracking-tight">Nova senha</h1>
        <p className="text-muted-foreground mt-2">Escolha uma nova senha para sua conta.</p>
        {!token ? (
          <p className="text-sm text-destructive mt-6">Link inválido ou expirado.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4 mt-8">
            <div className="space-y-2">
              <Label htmlFor="password">Nova senha</Label>
              <Input id="password" data-testid="reset-password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" className="h-11 rounded-xl" />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" data-testid="reset-submit" disabled={loading} className="w-full h-11 rounded-xl font-semibold">
              {loading ? "Salvando..." : "Redefinir senha"}
            </Button>
          </form>
        )}
        <Link to="/login" className="inline-block text-muted-foreground text-sm mt-6 hover:text-foreground">Voltar para entrar</Link>
      </div>
    </div>
  );
}
