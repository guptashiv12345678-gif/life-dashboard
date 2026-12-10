"use client";

import { useState } from "react";
import { addDays, formatDay, fromKey, monthName, toKey, weekStart } from "@/lib/dates.ts";
import { dayPlan, weekSummary } from "@/lib/work.ts";
import { newId } from "@/lib/store.ts";
import { formatEuro } from "@/lib/money.ts";
import type { Data } from "@/lib/types.ts";
import type { ViewProps } from "./types.ts";
import { ChevronLeft, ChevronRight } from "lucide-react";

const SHORT_DAYS = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

/** The week as a timecard: one notch per hour, punched once the hours are confirmed. */
export function Timecard({ data, today }: { data: Data; today: string }) {
  const w = weekSummary(data, today);
  const rows = w.days.filter((d) => d.state !== "free" || (data.settings.schedule[fromKey(d.date).getDay()] ?? 0) > 0);
  if (rows.length === 0) return null;
  return (
    <div className="timecard" role="list" aria-label="Cartellino della settimana">
      {rows.map((d) => {
        const scheduled = data.settings.schedule[fromKey(d.date).getDay()] ?? 0;
        const hours = d.state === "off" ? scheduled : d.hours;
        const slots = Math.max(Math.ceil(hours), scheduled, 1);
        const label = `${SHORT_DAYS[fromKey(d.date).getDay()]} ${fromKey(d.date).getDate()}`;
        return (
          <div key={d.date} className={`day ${d.state}`} role="listitem"
            aria-label={`${label}: ${d.state === "off" ? "non lavoro" : `${d.hours} ore ${d.state === "confirmed" ? "lavorate" : "previste"}`}`}>
            <span className={`day-name ${d.date === today ? "today" : ""}`}>{label}</span>
            <span className="notches" aria-hidden>
              {Array.from({ length: slots }, (_, i) => {
                const punched = d.state === "confirmed" && i < d.hours;
                const half = punched && d.hours - i > 0 && d.hours - i < 1;
                return <span key={i} className={`notch ${half ? "half" : punched ? "punched" : ""}`} />;
              })}
            </span>
            <span className="hours">{d.state === "off" ? "—" : `${d.hours}h`}</span>
          </div>
        );
      })}
    </div>
  );
}

export function WeekCounter({ data, today }: { data: Data; today: string }) {
  const w = weekSummary(data, today);
  return (
    <>
      <div className="row between" style={{ alignItems: "flex-end" }}>
        <div>
          <div className="big">{w.remaining}<span className="secondary" style={{ fontSize: "1.25rem" }}> h</span></div>
          <div className="muted small">da lavorare questa settimana</div>
        </div>
        <div className="right small">
          <div className="num">{w.done} di {w.target} h fatte</div>
          <div className="muted num">{formatEuro(w.earned)} guadagnati</div>
        </div>
      </div>
      <Timecard data={data} today={today} />
      {w.expected < w.target && (
        <div className="notice warn">
          <span>
            Chiudi la settimana a <strong className="num">{w.expected} h</strong>, {w.target - w.expected} in meno del solito
            ({formatEuro((w.target - w.expected) * data.settings.hourlyRate)} in meno)
          </span>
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
      <header className="page-head"><h1>Lavoro</h1></header>
      <section className="card">
        <WeekCounter data={data} today={today} />
        {week.done > 0 && !paidThisWeek && (
          <button className="primary full" style={{ marginTop: 16 }} onClick={logPay}>
            Registra la paga della settimana: {formatEuro(week.earned)}
          </button>
        )}
      </section>

      <section className="card">
        <div className="row between" style={{ marginBottom: 12 }}>
          <button className="ghost icon" onClick={() => shiftMonth(-1)} aria-label="Mese precedente"><ChevronLeft size={18} strokeWidth={1.5} /></button>
          <h2 style={{ margin: 0, textTransform: "capitalize" }}>{monthName(month.m)} {month.y}</h2>
          <button className="ghost icon" onClick={() => shiftMonth(1)} aria-label="Mese successivo"><ChevronRight size={18} strokeWidth={1.5} /></button>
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
          <span><i className="l-planned" />turno previsto</span>
          <span><i className="l-confirmed" />lavorato</span>
          <span><i className="l-off" />non lavoro</span>
        </div>
      </section>

      <section className="card">
        <h2 style={{ textTransform: "capitalize" }}>{formatDay(selected)}</h2>
        <p className="muted small">
          {plan.state === "confirmed" && `Lavorate ${plan.hours} ore`}
          {plan.state === "planned" && `Turno previsto di ${plan.hours} ore, da confermare`}
          {plan.state === "off" && "Giorno in cui non lavori"}
          {plan.state === "free" && "Nessun turno previsto"}
        </p>
        <div className="row" style={{ marginTop: 12 }}>
          <div className="grow field" style={{ marginBottom: 0 }}>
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
        <div className="row wrap" style={{ marginTop: 12 }}>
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
