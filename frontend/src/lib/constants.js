import { BookOpen, Dumbbell, Briefcase, Heart, Home, Pill, Utensils, Sparkles } from "lucide-react";

export const CATEGORIES = [
  { value: "geral", label: "Geral", icon: Sparkles },
  { value: "estudos", label: "Estudos", icon: BookOpen },
  { value: "academia", label: "Academia", icon: Dumbbell },
  { value: "trabalho", label: "Trabalho", icon: Briefcase },
  { value: "saude", label: "Saúde", icon: Heart },
  { value: "casa", label: "Casa", icon: Home },
  { value: "medicamentos", label: "Medicamentos", icon: Pill },
  { value: "alimentacao", label: "Alimentação", icon: Utensils },
];

export const PRIORITIES = [
  { value: "baixa", label: "Baixa", color: "text-slate-400", dot: "bg-slate-400" },
  { value: "media", label: "Média", color: "text-amber-400", dot: "bg-amber-400" },
  { value: "alta", label: "Alta", color: "text-rose-400", dot: "bg-rose-400" },
];

export const VISIBILITIES = [
  { value: "privada", label: "Privada", desc: "Apenas você vê" },
  { value: "compartilhada", label: "Compartilhada", desc: "Seu parceiro pode ver" },
  { value: "compartilhada_lembrete", label: "Compartilhada + lembrete", desc: "Parceiro pode ver e lembrar" },
];

export const REPEATS = [
  { value: "nenhuma", label: "Não repetir" },
  { value: "diaria", label: "Diariamente" },
  { value: "semanal", label: "Semanalmente" },
  { value: "mensal", label: "Mensalmente" },
];

export const MOODS = [
  { value: "excelente", label: "Excelente", emoji: "🤩" },
  { value: "bem", label: "Bem", emoji: "🙂" },
  { value: "neutro", label: "Neutro", emoji: "😐" },
  { value: "cansado", label: "Cansado", emoji: "😴" },
  { value: "sobrecarregado", label: "Sobrecarregado", emoji: "😫" },
];

export const REACTIONS = [
  { emoji: "❤️", label: "apoio" },
  { emoji: "👏", label: "parabéns" },
  { emoji: "🔥", label: "motivação" },
  { emoji: "💪", label: "incentivo" },
];

export const ACHIEVEMENTS = {
  primeira_tarefa: { label: "Primeira tarefa", emoji: "🌱", desc: "Você concluiu sua primeira tarefa" },
  "7_dias": { label: "7 dias seguidos", emoji: "🔥", desc: "Uma semana de consistência" },
  "30_dias": { label: "30 dias seguidos", emoji: "🏆", desc: "Um mês imparável" },
  "100_tarefas": { label: "100 tarefas", emoji: "💯", desc: "100 tarefas concluídas" },
};

export function categoryMeta(value) {
  return CATEGORIES.find((c) => c.value === value) || CATEGORIES[0];
}
export function priorityMeta(value) {
  return PRIORITIES.find((p) => p.value === value) || PRIORITIES[1];
}
