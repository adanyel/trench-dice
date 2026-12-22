# Piano

Ogni fase finisce quando il suo criterio è verificato.

## Versione 1

Fasi 1-4 costruite e provate in Chrome il 22 dicembre 2026, con i temi. Restano da provare su un iPhone vero la leggibilità a un metro, il log dopo il riavvio del telefono, la fluidità e il consumo di batteria di Front Line e Trench Fire.

| Fase | Lavoro | È finita quando |
|---|---|---|
| 1. Calcolo | `dice.js` e test | Passano tutti i test elencati in [Dadi](2-dadi.md#test-richiesti) |
| 2. Schermata | Contatore, Roll, dadi, totale, stile | Si usa con una mano e il totale si legge a un metro; provata a 0, ±1 e ±8 |
| 3. Log | Salvataggio, elenco, partite | I tiri restano dopo chiusura e riavvio; `New game` non cancella nulla |
| 4. Offline | Icona, manifest, `sw.js` | In locale, l'app si riapre e lancia senza rete |
| 5. Pubblicazione | Repository e GitHub Pages | Installata sull'iPhone dal link pubblico, funziona in modalità aereo; PDF assente dal repository |

Fase 5: pubblicata il 22 dicembre 2026 su <https://adanyel.github.io/trench-dice/>, provata in Chrome anche senza rete. Resta la prova sull'iPhone in modalità aereo. Ogni invio sul ramo `main` ripubblica l'app.

## Versione 2

Bloodbath, menu unico, `Keep after roll` e tema fotorealistico: costruiti e provati in Chrome il 22 dicembre 2026. Pubblicati insieme alla versione 1.

## Da valutare dopo qualche partita

- App nativa con Capacitor.

Esclusi dall'utente il 22 dicembre 2026: annulla ultimo tiro, etichette sui tiri, esportazione del log. Il log serve solo a capire la fortuna nei tiri.

## Rischi

| Rischio | Contromisura |
|---|---|
| Il log si perde se si elimina l'icona | Rischio accettato |
| Cifre gotiche poco leggibili | Prova in fase 2, con Grenze come alternativa |
| Le scene animate consumano troppa batteria | Gli altri tre temi hanno lo sfondo fermo; si può abbassare la frequenza |
| Una versione vecchia resta in memoria | Nome della copia diverso a ogni pubblicazione, controllato in fase 4 |
| Materiale del gioco pubblicato per errore | `.gitignore` e controllo prima del primo invio |
