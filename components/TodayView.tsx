"use client";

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
      <div className="row between">
        <h1 style={{ textTransform: "capitalize" }}>{formatDay(today)}</h1>
        <button className="ghost small" onClick={() => go("impostazioni")}>Impostazioni</button>
      </div>

      {shift.state === "planned" && (
        <section className="card">
          <h2>Turno di oggi: {shift.hours} ore</h2>
          <div className="row wrap">
            <button className="primary" onClick={confirm}>Ho lavorato {shift.hours} h</button>
            <button onClick={() => go("lavoro")}>Sono uscito prima</button>
          </div>
        </section>
      )}

      <section className="card" onClick={() => go("lavoro")} style={{ cursor: "pointer" }}>
        <WeekCounter data={data} today={today} />
      </section>

      <section className="card">
        <div className="row between">
          <h2 style={{ margin: 0 }}>Integratori</h2>
          <span className={s > 0 ? "ok small" : "muted small"}>{s} giorni di fila</span>
        </div>
        <SupplementChecklist data={data} update={update} today={today} />
      </section>

      <section className="card" onClick={() => go("soldi")} style={{ cursor: "pointer" }}>
        <GoalSummary data={data} today={today} />
      </section>
    </>
  );
}
