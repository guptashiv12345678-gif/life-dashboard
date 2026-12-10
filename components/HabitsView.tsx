"use client";

import { useState } from "react";
import { streak, toggleTaken } from "@/lib/habits.ts";
import { newId } from "@/lib/store.ts";
import type { Data, SupplementTime } from "@/lib/types.ts";
import type { ViewProps } from "./types.ts";

const TIMES: SupplementTime[] = ["mattina", "pomeriggio", "sera"];

export function SupplementChecklist({ data, update, today }: Pick<ViewProps, "data" | "update" | "today">) {
  const taken = new Set(data.supplementLog[today] ?? []);
  return (
    <>
      {TIMES.map((time) => {
        const items = data.supplements.filter((s) => s.time === time);
        if (items.length === 0) return null;
        return (
          <div key={time}>
            <h3 style={{ textTransform: "capitalize" }}>{time}</h3>
            {items.map((s) => (
              <button
                key={s.id}
                className={`check ${taken.has(s.id) ? "done" : ""}`}
                onClick={() => update((d) => toggleTaken(d, today, s.id))}
              >
                <span className="box" />
                <span className="label">{s.name}</span>
              </button>
            ))}
          </div>
        );
      })}
    </>
  );
}

function Nutrition({ data, update, today }: Pick<ViewProps, "data" | "update" | "today">) {
  const entry = data.nutrition[today] ?? {};
  const set = (field: "kcal" | "protein" | "weight", value: string) =>
    update((d: Data) => {
      const n = value === "" ? undefined : Number(value);
      return { ...d, nutrition: { ...d.nutrition, [today]: { ...d.nutrition[today], [field]: n } } };
    });
  const { kcalTarget, proteinTarget } = data.settings;
  const pct = (v: number | undefined, t: number) => (v ? Math.min(100, (v / t) * 100) : 0);

  return (
    <section className="card">
      <h2>Alimentazione e peso</h2>
      <p className="muted small">
        Per ora inserisci i numeri a mano dal diario di Yazio. Il collegamento automatico arriva nella prossima versione.
      </p>
      <div className="grid2" style={{ marginTop: 10 }}>
        <div className="field">
          <label htmlFor="kcal">Calorie (obiettivo {kcalTarget})</label>
          <input id="kcal" type="number" inputMode="numeric" value={entry.kcal ?? ""} onChange={(e) => set("kcal", e.target.value)} />
          <div className="bar" style={{ marginTop: 6 }}><div style={{ width: `${pct(entry.kcal, kcalTarget)}%` }} /></div>
        </div>
        <div className="field">
          <label htmlFor="protein">Proteine g (obiettivo {proteinTarget})</label>
          <input id="protein" type="number" inputMode="numeric" value={entry.protein ?? ""} onChange={(e) => set("protein", e.target.value)} />
          <div className="bar" style={{ marginTop: 6 }}><div style={{ width: `${pct(entry.protein, proteinTarget)}%` }} /></div>
        </div>
      </div>
      <div className="field" style={{ maxWidth: "50%" }}>
        <label htmlFor="weight">Peso kg</label>
        <input id="weight" type="number" inputMode="decimal" step="0.1" value={entry.weight ?? ""} onChange={(e) => set("weight", e.target.value)} />
      </div>
    </section>
  );
}

export default function HabitsView({ data, update, today }: ViewProps) {
  const [name, setName] = useState("");
  const [time, setTime] = useState<SupplementTime>("mattina");
  const s = streak(data, today);

  const add = () => {
    if (!name.trim()) return;
    update((d) => ({ ...d, supplements: [...d.supplements, { id: newId(), name: name.trim(), time }] }));
    setName("");
  };

  return (
    <>
      <h1>Abitudini</h1>
      <section className="card">
        <div className="row between">
          <h2 style={{ margin: 0 }}>Integratori di oggi</h2>
          <span className={s > 0 ? "ok" : "muted"}>
            {s === 1 ? "1 giorno di fila" : `${s} giorni di fila`}
          </span>
        </div>
        <SupplementChecklist data={data} update={update} today={today} />
      </section>

      <Nutrition data={data} update={update} today={today} />

      <section className="card">
        <h2>Gestisci integratori</h2>
        <ul className="list">
          {data.supplements.map((sup) => (
            <li key={sup.id}>
              <span>{sup.name} <span className="muted small">· {sup.time}</span></span>
              <span className="row">
                <select
                  value={sup.time}
                  aria-label={`Momento per ${sup.name}`}
                  onChange={(e) =>
                    update((d) => ({
                      ...d,
                      supplements: d.supplements.map((x) => (x.id === sup.id ? { ...x, time: e.target.value as SupplementTime } : x)),
                    }))
                  }
                >
                  {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <button
                  className="ghost"
                  onClick={() => update((d) => ({ ...d, supplements: d.supplements.filter((x) => x.id !== sup.id) }))}
                >
                  Togli
                </button>
              </span>
            </li>
          ))}
        </ul>
        <div className="row" style={{ marginTop: 12 }}>
          <input className="grow" placeholder="Nuovo integratore" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
          <select value={time} onChange={(e) => setTime(e.target.value as SupplementTime)} aria-label="Momento">
            {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <button className="primary" onClick={add} disabled={!name.trim()}>Aggiungi</button>
        </div>
      </section>
    </>
  );
}
