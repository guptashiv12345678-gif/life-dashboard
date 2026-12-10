"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { formatShort, fromKey, monthName } from "@/lib/dates.ts";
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

function goalMonth(data: Data) {
  const d = fromKey(data.settings.goalDate);
  return `${monthName(d.getMonth())} ${d.getFullYear()}`;
}

function goalMonthShort(data: Data) {
  const d = fromKey(data.settings.goalDate);
  return `entro ${monthName(d.getMonth()).slice(0, 3)} ${d.getFullYear()}`;
}

/** Compact version for the Today screen. */
export function GoalSummary({ data, today }: { data: Data; today: string }) {
  const p = projection(data, today);
  const s = data.settings;
  const pct = Math.min(100, (p.balance / s.goalAmount) * 100);
  return (
    <>
      <div className="row between" style={{ alignItems: "flex-end" }}>
        <div>
          <div className="big">{formatEuro(p.balance)}</div>
          <div className="muted small">da parte su {formatEuro(s.goalAmount)}</div>
        </div>
        <div className="right small">
          <div className="num">{formatEuro(p.neededPerWeek)} a settimana</div>
          <div className="muted">{goalMonthShort(data)}</div>
        </div>
      </div>
      <div className="bar" style={{ marginTop: 16 }}><div style={{ width: `${pct}%` }} /></div>
      <PaceNote p={p} data={data} />
    </>
  );
}

function PaceNote({ p, data }: { p: Projection; data: Data }) {
  return (
    <div className={`notice ${p.onTrack ? "" : "warn"}`}>
      <span>
        Al ritmo attuale, <span className="num">{formatEuro(p.pace)}</span> a settimana, a {goalMonth(data)} avrai circa{" "}
        <strong className="num">{formatEuro(p.atGoalDate)}</strong>
        {p.onTrack
          ? ". Sei in linea"
          : `. Servono altri ${formatEuro(Math.max(p.neededPerWeek - p.pace, 0))} a settimana, tra extra e spese in meno`}
      </span>
    </div>
  );
}

/** The savings path: real balance, the path to the goal, and where the current pace leads. */
function SavingsChart({ p, data, today }: { p: Projection; data: Data; today: string }) {
  const W = 360, H = 200, L = 4, R = 76, T = 12, B = 24;
  const pts = p.points;
  const goal = data.settings.goalAmount;
  const values = pts.flatMap((x) => [x.actual, x.projected, x.target]).filter((v): v is number => v !== undefined);
  const maxY = Math.max(goal, ...values) * 1.04;
  const minY = Math.min(...values) * 0.92;
  const x = (i: number) => L + (i / Math.max(pts.length - 1, 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - minY) / (maxY - minY)) * (H - T - B);
  const line = (key: "actual" | "projected" | "target") =>
    pts.map((pt, i) => (pt[key] === undefined ? null : `${x(i)},${y(pt[key] as number)}`)).filter(Boolean).join(" ");

  const todayIdx = Math.max(pts.findLastIndex((pt) => pt.actual !== undefined), 0);
  const actualArea = `${x(0)},${H - B} ${line("actual")} ${x(todayIdx)},${H - B}`;
  const last = pts.length - 1;
  const endProjected = pts[last].projected ?? p.balance;
  const labelsClash = Math.abs(y(goal) - y(endProjected)) < 28;
  const goalLabelY = y(goal) + 4;
  const projLabelY = labelsClash ? goalLabelY + 30 : y(endProjected) + 4;
  const mid = Math.floor(last / 2);

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
      aria-label={`Risparmi: ${formatEuro(p.balance)} oggi, circa ${formatEuro(endProjected)} a ${goalMonth(data)} al ritmo attuale, obiettivo ${formatEuro(goal)}`}>
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--line-strong)" />
      <line x1={L} x2={W - R} y1={y(goal)} y2={y(goal)} stroke="var(--line)" />
      <polygon points={actualArea} fill="var(--accent-soft)" />
      <polyline points={line("target")} fill="none" stroke="var(--ink-3)" strokeDasharray="2 4" strokeWidth="1.5" strokeLinecap="round" />
      <polyline points={line("projected")} fill="none" stroke="var(--ink-2)" strokeDasharray="6 4" strokeWidth="1.5" />
      <polyline points={line("actual")} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(todayIdx)} cy={y(p.balance)} r="4" fill="var(--accent)" stroke="var(--card)" strokeWidth="2" />

      <text x={W - R + 8} y={goalLabelY} className="end-label" style={{ fill: "var(--ink)" }}>{formatEuro(goal)}</text>
      <text x={W - R + 8} y={goalLabelY + 14}>obiettivo</text>
      <text x={W - R + 8} y={projLabelY} className="end-label" style={{ fill: "var(--ink-2)" }}>{formatEuro(endProjected)}</text>
      <text x={W - R + 8} y={projLabelY + 14}>al ritmo</text>

      <text x={x(0)} y={H - 6}>{today === pts[0].date ? "oggi" : formatShort(pts[0].date)}</text>
      <text x={x(mid)} y={H - 6} textAnchor="middle">{formatShort(pts[mid].date)}</text>
      <text x={x(last)} y={H - 6} textAnchor="end">{formatShort(pts[last].date)}</text>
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
  const s = data.settings;

  return (
    <>
      <header className="page-head"><h1>Soldi</h1></header>

      <section className="card">
        <div className="row between" style={{ alignItems: "flex-end" }}>
          <div>
            <div className="big">{formatEuro(p.balance)}</div>
            <div className="muted small">da parte su {formatEuro(s.goalAmount)}</div>
          </div>
          <div className="right small">
            <div className="num">{formatEuro(p.neededPerWeek)} a settimana</div>
            <div className="muted">{goalMonthShort(data)}</div>
          </div>
        </div>
        <div style={{ marginTop: 20 }}>
          <SavingsChart p={p} data={data} today={today} />
        </div>
        <div className="legend">
          <span><i style={{ background: "var(--accent)", height: 3 }} />risparmi</span>
          <span><i style={{ borderTop: "1.5px dashed var(--ink-2)", height: 0 }} />al ritmo attuale</span>
          <span><i style={{ borderTop: "2px dotted var(--ink-3)", height: 0 }} />percorso per l&apos;obiettivo</span>
        </div>
        <PaceNote p={p} data={data} />
      </section>

      <section className="card">
        <h2>Questa settimana</h2>
        <div className="grid2">
          <div className="stat"><div className="label">Entrate</div><div className="value">{formatEuro(w.income)}</div>
            {w.extra > 0 && <div className="muted small num">di cui extra {formatEuro(w.extra)}</div>}</div>
          <div className="stat"><div className="label">Spese</div><div className="value">{formatEuro(w.expenses)}</div></div>
          <div className="stat"><div className="label">Messo da parte</div><div className="value">{formatEuro(w.net)}</div></div>
          <div className="stat"><div className="label">Quota della settimana</div><div className="value">{formatEuro(w.needed)}</div></div>
        </div>
        {w.missing > 0 ? (
          <div className="notice warn">
            <span>Per restare in linea mancano <strong className="num">{formatEuro(w.missing)}</strong> questa settimana, con un lavoretto extra o spendendo meno</span>
          </div>
        ) : (
          <div className="notice">
            <span>Quota raggiunta. Puoi ancora spendere <strong className="num">{formatEuro(Math.max(w.spendable, 0))}</strong> restando in linea</span>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Aggiungi</h2>
        <div className="seg" role="tablist">
          <button role="tab" aria-selected={type === "expense"} className={type === "expense" ? "on" : ""} onClick={() => switchType("expense")}>Spesa</button>
          <button role="tab" aria-selected={type === "income"} className={type === "income" ? "on" : ""} onClick={() => switchType("income")}>Entrata</button>
        </div>
        <div className="grid2">
          <div className="field">
            <label htmlFor="amount">Importo €</label>
            <input id="amount" type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" />
          </div>
          <div className="field">
            <label htmlFor="cat">Categoria</label>
            <select id="cat" value={category} onChange={(e) => setCategory(e.target.value)}>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="note">Nota</label>
            <input id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Facoltativa" />
          </div>
          <div className="field">
            <label htmlFor="date">Data</label>
            <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <button className="primary full" style={{ marginTop: 4 }} onClick={add} disabled={!valid}>
          Salva {type === "income" ? "entrata" : "spesa"}
        </button>
      </section>

      <section className="card">
        <h2>Movimenti</h2>
        {recent.length === 0 && <p className="muted small">Ancora nessun movimento. La paga della settimana si registra anche dalla sezione Lavoro</p>}
        <ul className="list">
          {recent.map((t) => (
            <li key={t.id}>
              <span>
                <div>{LABEL[t.category]}{t.note && <span className="muted"> · {t.note}</span>}</div>
                <div className="muted small num">{formatShort(t.date)}</div>
              </span>
              <span className="row" style={{ gap: 4 }}>
                <span className={`num ${t.type === "income" ? "ok" : ""}`} style={{ fontWeight: 500 }}>
                  {t.type === "income" ? "+" : "−"}{formatEuro(t.amount, 2)}
                </span>
                <button className="ghost icon" aria-label="Elimina movimento"
                  onClick={() => update((d) => ({ ...d, transactions: d.transactions.filter((x) => x.id !== t.id) }))}>
                  <X size={18} strokeWidth={1.5} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
