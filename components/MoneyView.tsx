"use client";

import { useState } from "react";
import { formatShort } from "@/lib/dates.ts";
import { formatEuro, projection, weekMoney, type Projection } from "@/lib/money.ts";
import { newId } from "@/lib/store.ts";
import type { Data, ExpenseCategory, IncomeCategory } from "@/lib/types.ts";
import type { ViewProps } from "./types.ts";

const INCOME: { id: IncomeCategory; label: string }[] = [
  { id: "paga", label: "Paga lavoro" },
  { id: "extra", label: "Lavoretto extra" },
];
const EXPENSE: { id: ExpenseCategory; label: string }[] = [
  { id: "cibo", label: "Cibo" },
  { id: "uscite", label: "Uscite" },
  { id: "vestiti", label: "Vestiti" },
  { id: "fisse", label: "Spese fisse" },
  { id: "altro", label: "Altro" },
];
const LABEL: Record<string, string> = Object.fromEntries([...INCOME, ...EXPENSE].map((c) => [c.id, c.label]));

export function GoalSummary({ data, today }: { data: Data; today: string }) {
  const p = projection(data, today);
  const s = data.settings;
  const pct = Math.min(100, (p.balance / s.goalAmount) * 100);
  return (
    <>
      <div className="row between">
        <div>
          <div className="big">{formatEuro(p.balance)}</div>
          <div className="muted small">da parte, obiettivo {formatEuro(s.goalAmount)}</div>
        </div>
        <div style={{ textAlign: "right" }} className="small">
          <div><strong>{formatEuro(p.neededPerWeek)}</strong> a settimana</div>
          <div className="muted">per arrivarci in tempo</div>
        </div>
      </div>
      <div className="bar" style={{ marginTop: 12 }}><div style={{ width: `${pct}%` }} /></div>
      <div className={`notice ${p.onTrack ? "" : "warn"}`}>
        Al ritmo attuale ({formatEuro(p.pace)} a settimana) a fine settembre 2027 avrai circa{" "}
        <strong>{formatEuro(p.atGoalDate)}</strong>.{" "}
        {p.onTrack
          ? "Sei in linea con l'obiettivo."
          : `Ti mancano circa ${formatEuro(Math.max(p.neededPerWeek - p.pace, 0))} a settimana tra extra e spese in meno.`}
      </div>
    </>
  );
}

function Chart({ p, goal }: { p: Projection; goal: number }) {
  const W = 360, H = 200, L = 34, R = 8, T = 10, B = 22;
  const pts = p.points;
  const maxY = Math.max(goal, ...pts.map((x) => Math.max(x.actual ?? 0, x.projected ?? 0))) * 1.05;
  const minY = Math.min(...pts.map((x) => Math.min(x.actual ?? Infinity, x.projected ?? Infinity, x.target))) * 0.9;
  const x = (i: number) => L + (i / Math.max(pts.length - 1, 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - minY) / (maxY - minY)) * (H - T - B);
  const line = (key: "actual" | "projected" | "target") =>
    pts
      .map((pt, i) => (pt[key] === undefined ? null : `${x(i)},${y(pt[key] as number)}`))
      .filter(Boolean)
      .join(" ");
  const ticks = [minY, (minY + maxY) / 2, maxY].map((v) => Math.round(v / 500) * 500);
  const labels = [0, Math.floor(pts.length / 2), pts.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Andamento dei risparmi verso l'obiettivo">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--line)" />
          <text x={L - 6} y={y(t) + 4} textAnchor="end">{(t / 1000).toLocaleString("it-IT")}k</text>
        </g>
      ))}
      {labels.map((i) => (
        <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle"}>
          {formatShort(pts[i].date)}
        </text>
      ))}
      <polyline points={line("target")} fill="none" stroke="var(--muted)" strokeDasharray="4 4" strokeWidth="1.5" />
      <polyline points={line("projected")} fill="none" stroke="var(--warn)" strokeDasharray="6 4" strokeWidth="2" />
      <polyline points={line("actual")} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
    </svg>
  );
}

export default function MoneyView({ data, update, today }: ViewProps) {
  const [type, setType] = useState<"income" | "expense">("expense");
  const [category, setCategory] = useState<string>("cibo");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today);

  const w = weekMoney(data, today);
  const p = projection(data, today);
  const cats = type === "income" ? INCOME : EXPENSE;
  const value = Number(amount.replace(",", "."));
  const valid = amount !== "" && value > 0;

  const switchType = (t: "income" | "expense") => {
    setType(t);
    setCategory(t === "income" ? "paga" : "cibo");
  };

  const add = () => {
    if (!valid) return;
    update((d) => ({
      ...d,
      transactions: [
        ...d.transactions,
        { id: newId(), date, type, category: category as IncomeCategory | ExpenseCategory, amount: value, note: note.trim() || undefined },
      ],
    }));
    setAmount("");
    setNote("");
  };

  const recent = [...data.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);

  return (
    <>
      <h1>Soldi</h1>
      <section className="card">
        <GoalSummary data={data} today={today} />
      </section>

      <section className="card">
        <h2>Questa settimana</h2>
        <div className="grid2">
          <div><div className="muted small">Entrate</div><strong>{formatEuro(w.income, 2)}</strong>
            {w.extra > 0 && <div className="muted small">di cui extra {formatEuro(w.extra, 2)}</div>}</div>
          <div><div className="muted small">Spese</div><strong>{formatEuro(w.expenses, 2)}</strong></div>
          <div><div className="muted small">Messo da parte</div><strong>{formatEuro(w.net, 2)}</strong></div>
          <div><div className="muted small">Quota della settimana</div><strong>{formatEuro(w.needed, 2)}</strong></div>
        </div>
        {w.missing > 0 ? (
          <div className="notice warn">
            Per restare in linea ti mancano <strong>{formatEuro(w.missing, 2)}</strong> questa settimana: con un lavoretto extra o spendendo meno.
          </div>
        ) : (
          <div className="notice">
            Quota raggiunta. Puoi ancora spendere {formatEuro(Math.max(w.spendable, 0), 2)} restando in linea.
          </div>
        )}
      </section>

      <section className="card">
        <h2>Aggiungi</h2>
        <div className="seg" style={{ marginBottom: 10 }}>
          <button className={type === "expense" ? "on" : ""} onClick={() => switchType("expense")}>Spesa</button>
          <button className={type === "income" ? "on" : ""} onClick={() => switchType("income")}>Entrata</button>
        </div>
        <div className="grid2">
          <div className="field">
            <label htmlFor="amount">Importo €</label>
            <input id="amount" type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" />
          </div>
          <div className="field">
            <label htmlFor="cat">Categoria</label>
            <select id="cat" style={{ width: "100%" }} value={category} onChange={(e) => setCategory(e.target.value)}>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="note">Nota</label>
            <input id="note" style={{ width: "100%" }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="facoltativa" />
          </div>
          <div className="field">
            <label htmlFor="date">Data</label>
            <input id="date" type="date" style={{ width: "100%" }} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <button className="primary" style={{ width: "100%" }} onClick={add} disabled={!valid}>
          Salva {type === "income" ? "entrata" : "spesa"}
        </button>
      </section>

      <section className="card">
        <h2>Verso {formatEuro(data.settings.goalAmount)}</h2>
        <Chart p={p} goal={data.settings.goalAmount} />
        <div className="legend">
          <span style={{ color: "var(--accent)" }}>— risparmi reali</span>
          <span style={{ color: "var(--warn)" }}>- - proiezione al ritmo attuale</span>
          <span>- - percorso per l&apos;obiettivo</span>
        </div>
      </section>

      <section className="card">
        <h2>Movimenti</h2>
        {recent.length === 0 && <p className="muted small">Nessun movimento ancora.</p>}
        <ul className="list">
          {recent.map((t) => (
            <li key={t.id}>
              <span>
                {LABEL[t.category]} {t.note && <span className="muted small">· {t.note}</span>}
                <div className="muted small">{formatShort(t.date)}</div>
              </span>
              <span className="row">
                <strong className={t.type === "income" ? "ok" : ""}>
                  {t.type === "income" ? "+" : "−"}{formatEuro(t.amount, 2)}
                </strong>
                <button className="ghost small" aria-label="Elimina"
                  onClick={() => update((d) => ({ ...d, transactions: d.transactions.filter((x) => x.id !== t.id) }))}>
                  ×
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
