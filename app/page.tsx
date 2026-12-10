"use client";

import { useEffect, useState } from "react";
import { useData } from "@/lib/store.ts";
import { todayKey } from "@/lib/dates.ts";
import TodayView from "@/components/TodayView.tsx";
import WorkView from "@/components/WorkView.tsx";
import HabitsView from "@/components/HabitsView.tsx";
import MoneyView from "@/components/MoneyView.tsx";
import SportView from "@/components/SportView.tsx";
import SettingsView from "@/components/SettingsView.tsx";
import { CalendarDays, Clock3, ListChecks, Wallet, Activity, type LucideIcon } from "lucide-react";

export type Tab = "oggi" | "lavoro" | "abitudini" | "soldi" | "sport" | "impostazioni";

const TABS: { id: Tab; label: string; Icon: LucideIcon }[] = [
  { id: "oggi", label: "Oggi", Icon: CalendarDays },
  { id: "lavoro", label: "Lavoro", Icon: Clock3 },
  { id: "abitudini", label: "Abitudini", Icon: ListChecks },
  { id: "soldi", label: "Soldi", Icon: Wallet },
  { id: "sport", label: "Sport", Icon: Activity },
];

export default function Home() {
  const { data, update, replace } = useData();
  const [tab, setTab] = useState<Tab>("oggi");
  const [today, setToday] = useState(todayKey());

  useEffect(() => {
    // Keep "today" right if the app stays open past midnight.
    const t = setInterval(() => setToday(todayKey()), 60_000);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => clearInterval(t);
  }, []);

  if (!data) return <main />;

  const props = { data, update, today, go: setTab };

  return (
    <>
      <main>
        {tab === "oggi" && <TodayView {...props} />}
        {tab === "lavoro" && <WorkView {...props} />}
        {tab === "abitudini" && <HabitsView {...props} />}
        {tab === "soldi" && <MoneyView {...props} />}
        {tab === "sport" && <SportView />}
        {tab === "impostazioni" && <SettingsView {...props} replace={replace} />}
      </main>
      <nav className="tabs">
        <div className="inner">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}>
              <t.Icon size={20} strokeWidth={1.5} aria-hidden />
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}
