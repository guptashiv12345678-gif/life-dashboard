import { addDays, daysBetween, weekStart } from "./dates.ts";
import type { Data, Transaction } from "./types.ts";

const signed = (t: Transaction) => (t.type === "income" ? t.amount : -t.amount);

/** Savings on a given day (inclusive), starting from the amount saved at the start date. */
export function balanceAt(data: Data, date: string): number {
  return data.transactions
    .filter((t) => t.date <= date)
    .reduce((sum, t) => sum + signed(t), data.settings.savingsStart);
}

export function weeksBetween(from: string, to: string): number {
  return Math.max(daysBetween(from, to) / 7, 0);
}

export interface WeekMoney {
  start: string;
  income: number;
  pay: number;
  extra: number;
  expenses: number;
  net: number;
  /** What this week has to save to stay on track for the goal. */
  needed: number;
  /** needed - net: still missing this week (0 if on track). */
  missing: number;
  /** How much can still be spent this week and stay on track (can be negative). */
  spendable: number;
}

export function weekMoney(data: Data, anyDay: string): WeekMoney {
  const start = weekStart(anyDay);
  const end = addDays(start, 6);
  const tx = data.transactions.filter((t) => t.date >= start && t.date <= end);
  const sum = (f: (t: Transaction) => boolean) =>
    tx.filter(f).reduce((a, t) => a + t.amount, 0);
  const pay = sum((t) => t.type === "income" && t.category === "paga");
  const extra = sum((t) => t.type === "income" && t.category !== "paga");
  const expenses = sum((t) => t.type === "expense");
  const income = pay + extra;
  const net = income - expenses;

  const before = balanceAt(data, addDays(start, -1));
  const left = Math.max(data.settings.goalAmount - before, 0);
  const weeks = Math.max(weeksBetween(start, data.settings.goalDate), 1);
  const needed = left / weeks;

  return {
    start,
    income,
    pay,
    extra,
    expenses,
    net,
    needed,
    missing: Math.max(needed - net, 0),
    spendable: income - needed - expenses,
  };
}

/** Expected weekly saving with no extra income: full shifts minus fixed costs. */
export function defaultPace(data: Data, monthlyFixed = 75): number {
  const hours = Object.values(data.settings.schedule).reduce((a, b) => a + b, 0);
  return hours * data.settings.hourlyRate - (monthlyFixed * 12) / 52;
}

/** Average net saving per week over the last `n` complete weeks; falls back to defaultPace. */
export function recentPace(data: Data, today: string, n = 4): number {
  const thisWeek = weekStart(today);
  const firstWeek = weekStart(data.settings.savingsStartDate);
  const weeks: number[] = [];
  for (let i = 1; i <= n; i++) {
    const w = addDays(thisWeek, -7 * i);
    if (w < firstWeek) break;
    weeks.push(weekMoney(data, w).net);
  }
  if (weeks.length === 0) return defaultPace(data);
  return weeks.reduce((a, b) => a + b, 0) / weeks.length;
}

export interface Projection {
  balance: number;
  weeksLeft: number;
  neededPerWeek: number;
  pace: number;
  atGoalDate: number;
  onTrack: boolean;
  /** Weekly points for the chart. */
  points: { date: string; actual?: number; projected?: number; target: number }[];
}

export function projection(data: Data, today: string): Projection {
  const s = data.settings;
  const balance = balanceAt(data, today);
  const weeksLeft = Math.max(weeksBetween(today, s.goalDate), 0);
  const neededPerWeek = weeksLeft > 0 ? Math.max(s.goalAmount - balance, 0) / weeksLeft : 0;
  const pace = recentPace(data, today);
  const atGoalDate = balance + pace * weeksLeft;

  const totalWeeks = Math.max(weeksBetween(s.savingsStartDate, s.goalDate), 1);
  const points: Projection["points"] = [];
  for (let d = s.savingsStartDate; d <= s.goalDate; d = addDays(d, 7)) {
    const elapsed = weeksBetween(s.savingsStartDate, d);
    const target = s.savingsStart + ((s.goalAmount - s.savingsStart) * elapsed) / totalWeeks;
    if (d <= today) points.push({ date: d, actual: balanceAt(data, d), target });
    else points.push({ date: d, projected: balance + pace * weeksBetween(today, d), target });
  }
  // Join the two lines at today.
  const lastActual = [...points].reverse().find((p) => p.actual !== undefined);
  if (lastActual) lastActual.projected = lastActual.actual;

  return {
    balance,
    weeksLeft,
    neededPerWeek,
    pace,
    atGoalDate,
    onTrack: atGoalDate >= s.goalAmount,
    points,
  };
}

export function formatEuro(n: number, decimals = 0): string {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: "always",
  } as Intl.NumberFormatOptions).format(n);
}
