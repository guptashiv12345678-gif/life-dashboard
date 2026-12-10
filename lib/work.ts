import { fromKey, weekDays } from "./dates.ts";
import type { Data, DayStatus } from "./types.ts";

export interface DayPlan {
  date: string;
  hours: number;
  /** planned = shift expected but not confirmed yet. */
  state: "planned" | DayStatus | "free";
}

/** What a given day looks like: the default shift, unless edited. */
export function dayPlan(data: Data, date: string): DayPlan {
  const o = data.work[date];
  const scheduled = data.settings.schedule[fromKey(date).getDay()] ?? 0;
  if (o) {
    if (o.status === "off") return { date, hours: 0, state: "off" };
    if (o.status === "confirmed") return { date, hours: o.hours, state: "confirmed" };
    return { date, hours: o.hours, state: o.hours > 0 ? "planned" : "free" };
  }
  return { date, hours: scheduled, state: scheduled > 0 ? "planned" : "free" };
}

export interface WeekSummary {
  days: DayPlan[];
  /** Hours on the default schedule (23 for Thu/Fri/Sat). */
  target: number;
  done: number;
  remaining: number;
  /** done + remaining: what the week will total if the remaining shifts go as planned. */
  expected: number;
  earned: number;
}

export function weekSummary(data: Data, anyDayOfWeek: string): WeekSummary {
  const days = weekDays(anyDayOfWeek).map((d) => dayPlan(data, d));
  const target = Object.values(data.settings.schedule).reduce((a, b) => a + b, 0);
  const done = days.filter((d) => d.state === "confirmed").reduce((a, d) => a + d.hours, 0);
  const remaining = days.filter((d) => d.state === "planned").reduce((a, d) => a + d.hours, 0);
  return {
    days,
    target,
    done,
    remaining,
    expected: done + remaining,
    earned: done * data.settings.hourlyRate,
  };
}
