# Life Dashboard

Dashboard personale per seguire lavoro, abitudini, soldi e (presto) sport. Web app installabile sul telefono.

## Versione 0.1

- **Oggi:** turno del giorno da confermare, ore rimaste nella settimana, integratori, risparmi.
- **Lavoro:** calendario con i turni fissi (gio 7h, ven 8h, sab 8h), conferma o correzione delle ore, contatore settimanale, paga stimata a 10 €/h.
- **Abitudini:** checklist integratori con serie di giorni, calorie/proteine/peso inseriti a mano.
- **Soldi:** entrate (paga o extra), spese per categoria, quota settimanale per arrivare a 15.000 € entro settembre 2027, proiezione.
- **Impostazioni:** turni, paga, obiettivi, backup dei dati.

I dati restano nel browser del dispositivo (con backup scaricabile). La sincronizzazione arriva insieme a Strava, Yazio e ai consigli AI.

## Sviluppo

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # test della logica (ore, serie, risparmi)
npm run build
```

## Prossime versioni

1. Server + database: sincronizzazione telefono/computer.
2. Strava (corse) e palestra (serie, ripetizioni, peso).
3. Yazio tramite API non ufficiale, con riserva manuale.
4. Consigli AI (Claude) con scelta del modello.
