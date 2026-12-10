import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_DATA, type Data } from "./types.ts";
import { weekSummary } from "./work.ts";
import { streak, toggleTaken } from "./habits.ts";
import { balanceAt, projection, weekMoney } from "./money.ts";
import { weekStart, addDays } from "./dates.ts";

const base = (): Data => structuredClone(DEFAULT_DATA);

test("week starts on Monday", () => {
  assert.equal(weekStart("2026-12-10"), "2026-12-07"); // Thursday -> Monday
  assert.equal(weekStart("2026-12-13"), "2026-12-07"); // Sunday -> Monday
});

test("default week is 23 hours on Thu/Fri/Sat", () => {
  const w = weekSummary(base(), "2026-12-10");
  assert.equal(w.target, 23);
  assert.equal(w.remaining, 23);
  assert.equal(w.done, 0);
});

test("confirming and leaving early updates the counter and pay", () => {
  const d = base();
  d.work["2026-12-10"] = { hours: 7, status: "confirmed" };
  d.work["2026-12-11"] = { hours: 5, status: "confirmed" }; // sent home early
  const w = weekSummary(d, "2026-12-10");
  assert.equal(w.done, 12);
  assert.equal(w.remaining, 8);
  assert.equal(w.expected, 20);
  assert.equal(w.earned, 120);
});

test("day off removes the shift", () => {
  const d = base();
  d.work["2026-12-12"] = { hours: 0, status: "off" };
  assert.equal(weekSummary(d, "2026-12-10").remaining, 15);
});

test("streak counts full days and tolerates an unfinished today", () => {
  let d = base();
  for (const day of ["2026-12-08", "2026-12-09"]) {
    d = toggleTaken(d, day, "creatina");
    d = toggleTaken(d, day, "omega3");
  }
  assert.equal(streak(d, "2026-12-10"), 2);
  d = toggleTaken(d, "2026-12-10", "creatina");
  assert.equal(streak(d, "2026-12-10"), 2);
  d = toggleTaken(d, "2026-12-10", "omega3");
  assert.equal(streak(d, "2026-12-10"), 3);
});

test("balance and weekly money", () => {
  const d = base();
  d.transactions.push(
    { id: "1", date: "2026-12-12", type: "income", category: "paga", amount: 230 },
    { id: "2", date: "2026-12-12", type: "income", category: "extra", amount: 50 },
    { id: "3", date: "2026-12-13", type: "expense", category: "uscite", amount: 40 },
  );
  assert.equal(balanceAt(d, "2026-12-13"), 4640);
  const w = weekMoney(d, "2026-12-10");
  assert.equal(w.net, 240);
  assert.ok(w.needed > 240 && w.needed < 260, `needed ${w.needed}`);
  assert.ok(w.missing > 0);
});

test("projection without data is not on track for 15.000 by September", () => {
  const p = projection(base(), "2026-12-10");
  assert.equal(p.balance, 4400);
  assert.ok(p.neededPerWeek > 250 && p.neededPerWeek < 256, `needed ${p.neededPerWeek}`);
  assert.equal(p.onTrack, false);
  assert.equal(p.points[0].actual, 4400);
  assert.ok(Math.abs(p.points.at(-1)!.target - 15000) < 300);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});
