import { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate, useLocation, Navigate } from "react-router-dom";
import { LayoutDashboard, ListTodo, Users, Activity, User, Settings as SettingsIcon, Crown, Bell, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/Logo";
import api from "@/lib/api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const NAV = [
  { to: "/app", end: true, label: "Dashboard", icon: LayoutDashboard, testid: "nav-dashboard" },
  { to: "/app/tarefas", label: "Tarefas", icon: ListTodo, testid: "nav-tasks" },
  { to: "/app/parceiro", label: "Parceiro", icon: Users, testid: "nav-partner" },
  { to: "/app/feed", label: "Feed", icon: Activity, testid: "nav-feed" },
  { to: "/app/perfil", label: "Perfil", icon: User, testid: "nav-profile" },
];

function initials(name = "") {
  return name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase() || "U";
}

function NotificationsBell() {
  const [items, setItems] = useState([]);
  const unread = items.filter((n) => !n.read).length;

  const load = async () => {
    try {
      const { data } = await api.get("/notifications");
      setItems(data);
    } catch {}
  };
  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, []);

  const markRead = async () => {
    if (unread === 0) return;
    try {
      await api.post("/notifications/read");
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {}
  };

  return (
    <Popover onOpenChange={(o) => o && markRead()}>
      <PopoverTrigger asChild>
        <button data-testid="notifications-button" className="relative h-10 w-10 rounded-xl bg-secondary/60 hover:bg-secondary border border-border flex items-center justify-center transition-colors">
          <Bell className="h-5 w-5 text-muted-foreground" />
          {unread > 0 && (
            <span data-testid="notifications-badge" className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-accent text-accent-foreground text-[11px] font-semibold flex items-center justify-center">
              {unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 bg-card border-border rounded-2xl p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <p className="font-heading font-semibold text-sm">Notificações</p>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">Nenhuma notificação ainda.</p>
          ) : (
            items.map((n) => (
              <div key={n.notif_id} className="px-4 py-3 border-b border-border/50 hover:bg-secondary/40 transition-colors">
                <p className="text-sm text-foreground">{n.text}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{new Date(n.created_at).toLocaleString("pt-BR")}</p>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (user && user.onboarded === false) {
    return <Navigate to="/onboarding" replace />;
  }

  const plan = user?.plan_status;
  const onLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex w-72 flex-col fixed inset-y-0 border-r border-border bg-card/40 backdrop-blur-xl p-5">
        <div className="px-2 pt-1 pb-6">
          <Logo to="/app" />
        </div>
        <nav className="flex-1 space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              data-testid={item.testid}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors ${
                  isActive ? "bg-primary/15 text-primary border border-primary/20" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                }`
              }
            >
              <item.icon className="h-5 w-5" strokeWidth={2} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {plan !== "premium" && (
          <button
            data-testid="sidebar-upgrade"
            onClick={() => navigate("/app/plano")}
            className="mb-3 text-left rounded-2xl border border-accent/30 bg-accent/10 p-4 hover:bg-accent/15 transition-colors"
          >
            <div className="flex items-center gap-2 text-accent font-semibold text-sm">
              <Crown className="h-4 w-4" /> {plan === "trial" ? "Você está no Trial" : "Plano Gratuito"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Desbloqueie tudo com o Premium.</p>
          </button>
        )}

        <div className="border-t border-border pt-3 flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarImage src={user?.picture} />
            <AvatarFallback className="bg-secondary text-foreground text-xs">{initials(user?.name)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
          <button data-testid="logout-button" onClick={onLogout} aria-label="Sair" className="h-9 w-9 rounded-xl hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen">
        {/* Top header */}
        <header className="sticky top-0 z-30 h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8 backdrop-blur-xl bg-background/70 border-b border-border">
          <div className="lg:hidden">
            <Logo to="/app" size="sm" />
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <NotificationsBell />
            <Button data-testid="header-settings" variant="ghost" size="icon" className="rounded-xl h-10 w-10" onClick={() => navigate("/app/configuracoes")} aria-label="Configurações">
              <SettingsIcon className="h-5 w-5" />
            </Button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-28 lg:pb-10 max-w-6xl w-full mx-auto animate-fade-in">
          <Outlet />
        </main>
      </div>

      {/* Bottom nav (mobile) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-card/90 backdrop-blur-xl border-t border-border flex items-center justify-around px-2">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            data-testid={`bottom-${item.testid}`}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
