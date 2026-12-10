"use client";

import { Settings } from "lucide-react";
import { formatDay } from "@/lib/dates.ts";
import { dayPlan } from "@/lib/work.ts";
import { streak } from "@/lib/habits.ts";
import { WeekCounter } from "./WorkView.tsx";
import { SupplementChecklist } from "./HabitsView.tsx";
import { GoalSummary } from "./MoneyView.tsx";
import type { ViewProps } from "./types.ts";

export default function TodayView({ data, update, today, go }: ViewProps) {
  const shift = dayPlan(data, today);
  const s = streak(data, today);

  const confirm = () =>
    update((d) => ({ ...d, work: { ...d.work, [today]: { hours: shift.hours, status: "confirmed" } } }));

  return (
    <>
      <header className="page-head">
        <div>
          <h1 style={{ textTransform: "capitalize" }}>{formatDay(today)}</h1>
          <div className="sub">
            {shift.state === "planned" && `Turno di ${shift.hours} ore`}
            {shift.state === "confirmed" && `Turno timbrato, ${shift.hours} ore`}
            {shift.state === "off" && "Giorno libero"}
            {shift.state === "free" && "Nessun turno oggi"}
          </div>
        </div>
        <button className="ghost icon" onClick={() => go("impostazioni")} aria-label="Impostazioni">
          <Settings size={20} strokeWidth={1.5} />
        </button>
      </header>

      {shift.state === "planned" && (
        <section className="card">
          <h2>Hai finito il turno?</h2>
          <div className="row wrap">
            <button className="primary" onClick={confirm}>Timbra {shift.hours} ore</button>
            <button onClick={() => go("lavoro")}>Sono uscito prima</button>
          </div>
        </section>
      )}

      <section className="card">
        <WeekCounter data={data} today={today} />
      </section>

      <section className="card">
        <div className="row between">
          <h2 style={{ margin: 0 }}>Integratori</h2>
          <span className={`small num ${s > 0 ? "ok" : "muted"}`}>{s === 1 ? "1 giorno di fila" : `${s} giorni di fila`}</span>
        </div>
        <SupplementChecklist data={data} update={update} today={today} />
      </section>

      <section className="card">
        <GoalSummary data={data} today={today} />
        <button className="ghost full" style={{ marginTop: 12 }} onClick={() => go("soldi")}>Segna un&apos;entrata o una spesa</button>
      </section>
    </>
  );
}
