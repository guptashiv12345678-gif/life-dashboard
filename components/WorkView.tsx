"use client";

import { useState } from "react";
import { addDays, formatDay, fromKey, monthName, toKey, weekStart } from "@/lib/dates.ts";
import { dayPlan, weekSummary } from "@/lib/work.ts";
import { newId } from "@/lib/store.ts";
import { formatEuro } from "@/lib/money.ts";
import type { Data } from "@/lib/types.ts";
import type { ViewProps } from "./types.ts";

export function WeekCounter({ data, today }: { data: Data; today: string }) {
  const w = weekSummary(data, today);
  const pct = w.target > 0 ? Math.min(100, (w.done / w.target) * 100) : 0;
  return (
    <>
      <div className="row between">
        <div>
          <div className="big">{w.remaining} h</div>
          <div className="muted small">da lavorare questa settimana</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div><strong>{w.done}</strong> / {w.target} h fatte</div>
          <div className="muted small">{formatEuro(w.earned)} guadagnati</div>
        </div>
      </div>
      <div className="bar" style={{ marginTop: 12 }}><div style={{ width: `${pct}%` }} /></div>
      {w.expected < w.target && (
        <div className="notice warn">
          Questa settimana chiudi a {w.expected} h, {w.target - w.expected} in meno del solito
          ({formatEuro((w.target - w.expected) * data.settings.hourlyRate)} in meno).
        </div>
      )}
    </>
  );
}

export default function WorkView({ data, update, today }: ViewProps) {
  const [month, setMonth] = useState(() => {
    const d = fromKey(today);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [selected, setSelected] = useState(today);
  const plan = dayPlan(data, selected);
  const [hours, setHours] = useState<string>("");

  const first = toKey(new Date(month.y, month.m, 1));
  const gridStart = weekStart(first);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const week = weekSummary(data, today);

  const select = (d: string) => {
    setSelected(d);
    setHours(String(dayPlan(data, d).hours || ""));
  };

  const setDay = (status: "confirmed" | "off" | "plan" | "reset", h?: number) =>
    update((d) => {
      const work = { ...d.work };
      if (status === "reset") delete work[selected];
      else if (status === "off") work[selected] = { hours: 0, status: "off" };
      else work[selected] = { hours: h ?? plan.hours, ...(status === "confirmed" ? { status } : {}) };
      return { ...d, work };
    });

  const shiftMonth = (n: number) =>
    setMonth(({ y, m }) => {
      const d = new Date(y, m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const typed = Number(hours);
  const validHours = hours !== "" && typed >= 0 && typed <= 24;

  const logPay = () =>
    update((d) => ({
      ...d,
      transactions: [
        ...d.transactions,
        {
          id: newId(),
          date: today,
          type: "income",
          category: "paga",
          amount: week.earned,
          note: `Paga settimana (${week.done} h)`,
        },
      ],
    }));

  const paidThisWeek = data.transactions.some(
    (t) => t.category === "paga" && t.date >= weekStart(today) && t.date <= addDays(weekStart(today), 6),
  );

  return (
    <>
      <h1>Lavoro</h1>
      <section className="card">
        <WeekCounter data={data} today={today} />
        {week.done > 0 && !paidThisWeek && (
          <button className="primary" style={{ marginTop: 12, width: "100%" }} onClick={logPay}>
            Registra la paga della settimana: {formatEuro(week.earned)}
          </button>
        )}
      </section>

      <section className="card">
        <div className="row between" style={{ marginBottom: 12 }}>
          <button className="ghost" onClick={() => shiftMonth(-1)} aria-label="Mese precedente">‹</button>
          <h2 style={{ margin: 0, textTransform: "capitalize" }}>{monthName(month.m)} {month.y}</h2>
          <button className="ghost" onClick={() => shiftMonth(1)} aria-label="Mese successivo">›</button>
        </div>
        <div className="cal">
          {["L", "M", "M", "G", "V", "S", "D"].map((d, i) => (
            <div key={i} className="head">{d}</div>
          ))}
          {cells.map((d) => {
            const p = dayPlan(data, d);
            const cls = [
              p.state,
              fromKey(d).getMonth() !== month.m ? "outside" : "",
              d === today ? "today" : "",
              d === selected ? "selected" : "",
            ].join(" ");
            return (
              <button key={d} className={cls} onClick={() => select(d)}>
                {fromKey(d).getDate()}
                <span className="h">{p.state === "off" ? "libero" : p.hours ? `${p.hours}h` : ""}</span>
              </button>
            );
          })}
        </div>
        <div className="legend">
          <span className="l-planned">turno previsto</span>
          <span className="l-confirmed">lavorato</span>
          <span className="l-off">non lavoro</span>
        </div>
      </section>

      <section className="card">
        <h2 style={{ textTransform: "capitalize" }}>{formatDay(selected)}</h2>
        <p className="muted small">
          {plan.state === "confirmed" && `Lavorato: ${plan.hours} ore.`}
          {plan.state === "planned" && `Turno previsto: ${plan.hours} ore, da confermare.`}
          {plan.state === "off" && "Segnato come giorno in cui non lavori."}
          {plan.state === "free" && "Nessun turno previsto."}
        </p>
        <div className="row" style={{ marginTop: 8 }}>
          <div className="grow">
            <label htmlFor="hours">Ore</label>
            <input
              id="hours"
              type="number"
              inputMode="decimal"
              step="0.5"
              min="0"
              max="24"
              value={hours}
              placeholder={String(plan.hours || 0)}
              onChange={(e) => setHours(e.target.value)}
            />
          </div>
        </div>
        <div className="row wrap" style={{ marginTop: 10 }}>
          <button
            className="primary"
            onClick={() => setDay("confirmed", validHours ? typed : plan.hours)}
            disabled={!validHours && plan.hours === 0}
          >
            Conferma {validHours ? typed : plan.hours} h lavorate
          </button>
          {validHours && typed !== plan.hours && (
            <button onClick={() => setDay("plan", typed)}>Prevedi {typed} h</button>
          )}
          <button onClick={() => setDay("off")}>Non lavoro</button>
          {data.work[selected] && <button className="ghost" onClick={() => setDay("reset")}>Ripristina</button>}
        </div>
      </section>
    </>
  );
}
