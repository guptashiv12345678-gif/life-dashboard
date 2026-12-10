export default function SportView() {
  return (
    <>
      <header className="page-head"><h1>Sport</h1></header>
      <section className="card">
        <h2>In arrivo con le prossime versioni</h2>
        <ul className="list">
          <li><span><strong>Corsa</strong><div className="muted small">Importata in automatico da Strava: distanza, tempo, passo e km a settimana</div></span></li>
          <li><span><strong>Palestra</strong><div className="muted small">Esercizi, serie, ripetizioni e peso, con i progressi nel tempo</div></span></li>
          <li><span><strong>Consigli AI</strong><div className="muted small">Un tasto per chiedere come progredire, scegliendo il modello</div></span></li>
        </ul>
      </section>
    </>
  );
}
