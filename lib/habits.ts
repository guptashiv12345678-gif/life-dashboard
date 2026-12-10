import { addDays } from "./dates.ts";
import type { Data } from "./types.ts";

export function allTaken(data: Data, date: string): boolean {
  if (data.supplements.length === 0) return false;
  const taken = new Set(data.supplementLog[date] ?? []);
  return data.supplements.every((s) => taken.has(s.id));
}

/**
 * Consecutive days with every supplement taken, ending today.
 * An unfinished today does not break the streak: counting starts from yesterday.
 */
export function streak(data: Data, today: string): number {
  let day = allTaken(data, today) ? today : addDays(today, -1);
  let count = 0;
  while (allTaken(data, day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

export function toggleTaken(data: Data, date: string, id: string): Data {
  const current = new Set(data.supplementLog[date] ?? []);
  if (current.has(id)) current.delete(id);
  else current.add(id);
  return { ...data, supplementLog: { ...data.supplementLog, [date]: [...current] } };
}
