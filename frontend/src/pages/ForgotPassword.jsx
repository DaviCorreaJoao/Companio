import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, MailCheck } from "lucide-react";
import api, { formatApiError } from "@/lib/api";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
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
        {sent ? (
          <div className="text-center" data-testid="forgot-success">
            <div className="h-14 w-14 rounded-2xl bg-secondary/60 border border-secondary flex items-center justify-center mx-auto mb-5">
              <MailCheck className="h-6 w-6 text-secondary-foreground" />
            </div>
            <h1 className="font-heading text-2xl font-bold">Verifique seu email</h1>
            <p className="text-muted-foreground mt-2">
              Se existir uma conta com <span className="text-foreground">{email}</span>, enviamos um link de redefinição.
            </p>
            <Link to="/login" className="inline-flex items-center gap-2 text-primary font-medium mt-6 hover:underline">
              <ArrowLeft className="h-4 w-4" /> Voltar para entrar
            </Link>
          </div>
        ) : (
          <>
            <h1 className="font-heading text-3xl font-bold tracking-tight">Redefinir senha</h1>
            <p className="text-muted-foreground mt-2">Enviaremos um link para seu email.</p>
            <form onSubmit={submit} className="space-y-4 mt-8">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" data-testid="forgot-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" className="h-11 rounded-xl" />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" data-testid="forgot-submit" disabled={loading} className="w-full h-11 rounded-xl font-semibold">
                {loading ? "Enviando..." : "Enviar link"}
              </Button>
            </form>
            <Link to="/login" className="inline-flex items-center gap-2 text-muted-foreground text-sm mt-6 hover:text-foreground">
              <ArrowLeft className="h-4 w-4" /> Voltar
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
