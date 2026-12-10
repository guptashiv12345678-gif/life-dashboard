export type DayStatus = "confirmed" | "off";

export interface WorkOverride {
  /** Hours worked or planned that day. */
  hours: number;
  /** confirmed = worked, off = not working that day. Absent = planned only. */
  status?: DayStatus;
}

export type SupplementTime = "mattina" | "pomeriggio" | "sera";

export interface Supplement {
  id: string;
  name: string;
  time: SupplementTime;
}

export type IncomeCategory = "paga" | "extra";
export type ExpenseCategory = "cibo" | "uscite" | "vestiti" | "fisse" | "altro";

export interface Transaction {
  id: string;
  date: string;
  type: "income" | "expense";
  category: IncomeCategory | ExpenseCategory;
  amount: number;
  note?: string;
}

export interface NutritionEntry {
  kcal?: number;
  protein?: number;
  weight?: number;
}

export interface Settings {
  hourlyRate: number;
  /** Planned hours per weekday, 0 = Sunday ... 6 = Saturday. */
  schedule: Record<number, number>;
  savingsStart: number;
  savingsStartDate: string;
  goalAmount: number;
  goalDate: string;
  kcalTarget: number;
  proteinTarget: number;
}

export interface Data {
  version: 1;
  settings: Settings;
  work: Record<string, WorkOverride>;
  supplements: Supplement[];
  supplementLog: Record<string, string[]>;
  transactions: Transaction[];
  nutrition: Record<string, NutritionEntry>;
}

export const DEFAULT_DATA: Data = {
  version: 1,
  settings: {
    hourlyRate: 10,
    schedule: { 4: 7, 5: 8, 6: 8 },
    savingsStart: 4400,
    savingsStartDate: "2026-12-10",
    goalAmount: 15000,
    goalDate: "2027-09-30",
    kcalTarget: 2500,
    proteinTarget: 140,
  },
  work: {},
  supplements: [
    { id: "creatina", name: "Creatina", time: "mattina" },
    { id: "omega3", name: "Omega 3", time: "mattina" },
  ],
  supplementLog: {},
  transactions: [],
  nutrition: {},
};
