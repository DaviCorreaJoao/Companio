import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Heart, Bell, Activity, ShieldCheck, Flame, Users, ArrowRight, Check,
  Sparkles, Lock, HandHeart,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

const HERO_IMG = "https://images.unsplash.com/photo-1625463006115-09f08489f591?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1MDV8MHwxfHNlYXJjaHwyfHxjb3VwbGUlMjBoYXBweSUyMHBob25lfGVufDB8fHx8MTc4Mjc0Mjc0MHww&ixlib=rb-4.1.0&q=85";
const FRIENDS_IMG = "https://images.unsplash.com/photo-1510972527921-ce03766a1cf1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAxODF8MHwxfHNlYXJjaHwyfHxmcmllbmRzJTIwdG9nZXRoZXIlMjBjb2ZmZWV8ZW58MHx8fHwxNzgyNzQyNzQwfDA&ixlib=rb-4.1.0&q=85";
const NOTIF_IMG = "https://images.unsplash.com/photo-1653762379954-8943c787e78b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxNzV8MHwxfHNlYXJjaHwxfHxwZXJzb24lMjBzbWlsaW5nJTIwaG9sZGluZyUyMHBob25lfGVufDB8fHx8MTc4Mjc0Mjc0Nnww&ixlib=rb-4.1.0&q=85";

const fade = {
  hidden: { opacity: 0, y: 20 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.5, delay: i * 0.08, ease: "easeOut" } }),
};

function Feature({ icon: Icon, title, desc, tint }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-6 hover:border-primary/30 transition-colors">
      <div className={`h-11 w-11 rounded-2xl flex items-center justify-center mb-4 ${tint}`}>
        <Icon className="h-5 w-5" strokeWidth={2} />
      </div>
      <h3 className="font-heading text-lg font-semibold">{title}</h3>
      <p className="text-muted-foreground text-sm mt-1.5 leading-relaxed">{desc}</p>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/70 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Logo to="/" />
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/login"><Button variant="ghost" data-testid="nav-login" className="rounded-xl">Entrar</Button></Link>
            <Link to="/register"><Button data-testid="nav-register" className="rounded-xl font-semibold">Começar grátis</Button></Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 companio-aurora" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 grid lg:grid-cols-2 gap-12 items-center">
          <motion.div initial="hidden" animate="show" variants={fade}>
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1.5 text-xs font-medium text-accent">
              <Sparkles className="h-3.5 w-3.5" /> Responsabilidade compartilhada
            </span>
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05] mt-6">
              A plataforma que ajuda <span className="text-primary">duas pessoas</span> a evoluírem <span className="text-accent">juntas</span>.
            </h1>
            <p className="text-muted-foreground text-base sm:text-lg mt-5 leading-relaxed max-w-xl">
              O Companio conecta casais, amigos e família para se apoiarem nas tarefas do dia a dia.
              Sem controlar o outro — apenas incentivando. Porque ninguém precisa perseguir seus objetivos sozinho.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              <Link to="/register"><Button size="lg" data-testid="hero-cta" className="rounded-xl h-12 px-7 font-semibold w-full sm:w-auto">
                Começar grátis <ArrowRight className="h-4 w-4 ml-1" />
              </Button></Link>
              <Link to="/login"><Button size="lg" variant="secondary" className="rounded-xl h-12 px-7 w-full sm:w-auto border border-border">Já tenho conta</Button></Link>
            </div>
            <p className="text-xs text-muted-foreground mt-4">14 dias de Premium grátis · Sem cartão de crédito</p>
          </motion.div>

          <motion.div initial="hidden" animate="show" variants={fade} custom={1} className="relative">
            <div className="rounded-[2rem] overflow-hidden border border-border shadow-2xl">
              <img src={HERO_IMG} alt="Casal planejando junto" className="w-full h-[420px] object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent" />
            </div>
            <div className="absolute -bottom-5 -left-3 sm:left-6 rounded-2xl bg-card border border-border shadow-xl p-4 w-56 animate-fade-up">
              <div className="flex items-center gap-2 text-secondary">
                <Flame className="h-4 w-4 text-amber-400" />
                <span className="text-sm font-semibold text-foreground">7 dias seguidos!</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Ana concluiu "Academia 💪" — mande um incentivo!</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Problem / Solution */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl">
          <h2 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">Apps de tarefas organizam. O Companio conecta.</h2>
          <p className="text-muted-foreground mt-3 leading-relaxed">
            Você continua dono da sua rotina. Seu parceiro acompanha o que você escolher compartilhar,
            envia lembretes carinhosos e comemora suas conquistas. Nunca controla — sempre apoia.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5 mt-10">
          <Feature icon={Users} tint="bg-primary/15 text-primary" title="Vínculo 1:1" desc="Conecte-se a alguém de confiança por um código de convite. Privado e seguro." />
          <Feature icon={Bell} tint="bg-accent/15 text-accent" title="Lembretes que apoiam" desc="Seu parceiro pode lembrar de tarefas compartilhadas com uma mensagem de incentivo." />
          <Feature icon={Activity} tint="bg-emerald-400/15 text-emerald-400" title="Feed de evolução" desc="Acompanhe conquistas, sequências e reaja com ❤️ 👏 🔥 💪." />
          <Feature icon={Flame} tint="bg-amber-400/15 text-amber-400" title="Sequências & conquistas" desc="Mantenha a consistência com streaks e desbloqueie marcos ao longo do caminho." />
          <Feature icon={Lock} tint="bg-purple-400/15 text-purple-400" title="Privacidade total" desc="Cada tarefa é privada por padrão. Você decide o que compartilhar." />
          <Feature icon={HandHeart} tint="bg-rose-400/15 text-rose-400" title="Check-in diário" desc="Compartilhe como está se sentindo e receba apoio nos dias difíceis." />
        </div>
      </section>

      {/* Audience bento */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid md:grid-cols-2 gap-5">
          <div className="rounded-3xl overflow-hidden border border-border relative min-h-[300px]">
            <img src={FRIENDS_IMG} alt="Amigos juntos" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
            <div className="relative p-7 h-full flex flex-col justify-end">
              <h3 className="font-heading text-xl font-semibold">Feito para todo tipo de dupla</h3>
              <p className="text-muted-foreground text-sm mt-2 max-w-md">
                Casais, amigos, parceiros de estudo, dupla de academia, mentor e mentorado, ou familiares cuidando uns dos outros.
              </p>
            </div>
          </div>
          <div className="rounded-3xl overflow-hidden border border-border relative min-h-[300px]">
            <img src={NOTIF_IMG} alt="Pessoa recebendo incentivo" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
            <div className="relative p-7 h-full flex flex-col justify-end">
              <h3 className="font-heading text-xl font-semibold">O poder de um pequeno incentivo</h3>
              <p className="text-muted-foreground text-sm mt-2 max-w-md">
                Quando alguém acredita em você, concluir aquela tarefa fica mais fácil. Essa é a nossa missão.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-xl mx-auto">
          <h2 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">Comece grátis. Evolua no Premium.</h2>
          <p className="text-muted-foreground mt-3">Todo novo usuário ganha 14 dias de Premium para experimentar tudo.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-5 mt-10 max-w-3xl mx-auto">
          <div className="rounded-3xl border border-border bg-card p-7">
            <h3 className="font-heading text-lg font-semibold">Gratuito</h3>
            <p className="text-3xl font-bold mt-2">R$ 0</p>
            <ul className="space-y-2.5 mt-6 text-sm">
              {["1 parceiro conectado", "Até 15 tarefas", "Lembretes e reações", "Feed de atividades"].map((f) => (
                <li key={f} className="flex items-center gap-2 text-muted-foreground"><Check className="h-4 w-4 text-emerald-400" /> {f}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-primary/40 bg-primary/5 p-7 relative">
            <span className="absolute top-5 right-5 text-xs font-semibold text-primary bg-primary/15 rounded-full px-3 py-1">Recomendado</span>
            <h3 className="font-heading text-lg font-semibold flex items-center gap-2">Premium</h3>
            <p className="text-3xl font-bold mt-2">R$ 19<span className="text-base font-normal text-muted-foreground">/mês</span></p>
            <ul className="space-y-2.5 mt-6 text-sm">
              {["Tarefas ilimitadas", "Estatísticas avançadas", "Histórico ilimitado", "Gamificação completa", "Personalização e temas"].map((f) => (
                <li key={f} className="flex items-center gap-2 text-foreground"><Check className="h-4 w-4 text-primary" /> {f}</li>
              ))}
            </ul>
            <Link to="/register"><Button className="w-full rounded-xl mt-6 font-semibold" data-testid="pricing-cta">Testar 14 dias grátis</Button></Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="rounded-[2rem] border border-border companio-aurora p-10 sm:p-14 text-center">
          <Heart className="h-10 w-10 text-accent mx-auto mb-5" strokeWidth={1.5} />
          <h2 className="font-heading text-2xl md:text-4xl font-bold tracking-tight max-w-2xl mx-auto">
            Ninguém precisa evoluir sozinho.
          </h2>
          <p className="text-muted-foreground mt-4 max-w-lg mx-auto">Convide quem importa e comecem hoje a apoiar um ao outro.</p>
          <Link to="/register"><Button size="lg" className="rounded-xl h-12 px-8 font-semibold mt-7" data-testid="footer-cta">Criar minha conta grátis</Button></Link>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo to="/" size="sm" />
          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" /> Privacidade em primeiro lugar · © {new Date().getFullYear()} Companio
          </p>
        </div>
      </footer>
    </div>
  );
}
