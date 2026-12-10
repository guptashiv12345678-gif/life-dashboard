"use client";

import type { Data, Settings } from "@/lib/types.ts";
import type { ViewProps } from "./types.ts";

const DAYS = [
  [1, "Lunedì"], [2, "Martedì"], [3, "Mercoledì"], [4, "Giovedì"],
  [5, "Venerdì"], [6, "Sabato"], [0, "Domenica"],
] as const;

export default function SettingsView({ data, update, go, replace }: ViewProps & { replace: (d: Data) => void }) {
  const s = data.settings;
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) =>
    update((d) => ({ ...d, settings: { ...d.settings, [k]: v } }));
  const num = (v: string) => (v === "" ? 0 : Number(v));

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `life-dashboard-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const importData = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Data;
      if (parsed.version !== 1 || !parsed.settings) throw new Error();
      if (confirm("Sostituire tutti i dati attuali con quelli del file?")) replace(parsed);
    } catch {
      alert("Il file non è un backup valido della dashboard.");
    }
  };

  return (
    <>
      <div className="row between">
        <h1>Impostazioni</h1>
        <button className="ghost" onClick={() => go("oggi")}>Fatto</button>
      </div>

      <section className="card">
        <h2>Turni settimanali</h2>
        <div className="grid2">
          {DAYS.map(([i, name]) => (
            <div className="field" key={i}>
              <label>{name} (ore)</label>
              <input type="number" inputMode="decimal" step="0.5" value={s.schedule[i] ?? ""}
                onChange={(e) => set("schedule", { ...s.schedule, [i]: num(e.target.value) })} />
            </div>
          ))}
          <div className="field">
            <label>Paga oraria netta €</label>
            <input type="number" inputMode="decimal" step="0.5" value={s.hourlyRate}
              onChange={(e) => set("hourlyRate", num(e.target.value))} />
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Obiettivo di risparmio</h2>
        <div className="grid2">
          <div className="field"><label>Risparmi iniziali €</label>
            <input type="number" value={s.savingsStart} onChange={(e) => set("savingsStart", num(e.target.value))} /></div>
          <div className="field"><label>Alla data</label>
            <input type="date" style={{ width: "100%" }} value={s.savingsStartDate} onChange={(e) => set("savingsStartDate", e.target.value)} /></div>
          <div className="field"><label>Obiettivo €</label>
            <input type="number" value={s.goalAmount} onChange={(e) => set("goalAmount", num(e.target.value))} /></div>
          <div className="field"><label>Entro il</label>
            <input type="date" style={{ width: "100%" }} value={s.goalDate} onChange={(e) => set("goalDate", e.target.value)} /></div>
        </div>
      </section>

      <section className="card">
        <h2>Obiettivi alimentari</h2>
        <div className="grid2">
          <div className="field"><label>Calorie al giorno</label>
            <input type="number" value={s.kcalTarget} onChange={(e) => set("kcalTarget", num(e.target.value))} /></div>
          <div className="field"><label>Proteine al giorno (g)</label>
            <input type="number" value={s.proteinTarget} onChange={(e) => set("proteinTarget", num(e.target.value))} /></div>
        </div>
      </section>

      <section className="card">
        <h2>Backup</h2>
        <p className="muted small">
          In questa versione i dati restano su questo dispositivo. Scarica un backup ogni tanto; la sincronizzazione tra telefono e computer arriva con la prossima versione.
        </p>
        <div className="row wrap">
          <button onClick={exportData}>Scarica backup</button>
          <label className="btn" style={{ margin: 0, color: "var(--ink)", fontSize: "1rem" }}>
            Carica backup
            <input type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
          </label>
        </div>
      </section>
    </>
  );
}
