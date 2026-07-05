import { useState, useEffect } from "react";
import { toast } from "sonner";
import api from "@/lib/api";
import { MOODS } from "@/lib/constants";

export default function CheckinWidget({ partnerName }) {
  const [data, setData] = useState({ mine: null, partner: null });

  const load = async () => {
    try {
      const res = await api.get("/checkin/today");
      setData(res.data);
    } catch {}
  };
  useEffect(() => { load(); }, []);

  const pick = async (mood) => {
    try {
      await api.post("/checkin", { mood });
      setData((d) => ({ ...d, mine: { mood } }));
      toast.success("Check-in registrado 💙");
    } catch {}
  };

  const partnerMood = data.partner?.mood ? MOODS.find((m) => m.value === data.partner.mood) : null;

  return (
    <div className="rounded-3xl border border-border bg-card p-6" data-testid="checkin-widget">
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-lg font-semibold">Como você está hoje?</h3>
        {partnerMood && (
          <span className="text-xs text-muted-foreground">{partnerName || "Parceiro"}: <span className="text-base">{partnerMood.emoji}</span></span>
        )}
      </div>
      <div className="flex gap-2 mt-4 flex-wrap">
        {MOODS.map((m) => {
          const active = data.mine?.mood === m.value;
          return (
            <button
              key={m.value}
              data-testid={`mood-${m.value}`}
              onClick={() => pick(m.value)}
              className={`flex-1 min-w-[70px] rounded-2xl border p-3 text-center transition-all active:scale-95 ${
                active ? "border-primary bg-primary/10" : "border-border hover:border-primary/40 hover:bg-secondary/40"
              }`}
            >
              <div className="text-2xl">{m.emoji}</div>
              <div className={`text-[11px] mt-1 ${active ? "text-primary font-medium" : "text-muted-foreground"}`}>{m.label}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
