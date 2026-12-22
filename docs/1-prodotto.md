# Prodotto

## Obiettivo

Al tavolo, con una mano sola: impostare il modificatore, lanciare, leggere il totale. A fine partita: rileggere tutti i tiri.

## Decisioni confermate

| Tema | Decisione |
|---|---|
| Tiri | Indipendenti, 2D6 di base |
| Modificatore | Un contatore, un passo per ogni +1D o -1D |
| Risultato | Tutti i dadi, con gli scartati sbiaditi, e il totale in grande |
| Interpretazione | Nessuna: l'app non scrive successo, critico o ferita |
| Dopo il tiro | A scelta nel menu (`Keep after roll`): si torna a 2 dadi e modificatore 0, oppure resta tutto com'era. Di partenza si torna a 0 |
| Log | Conserva tutti i tiri della partita |
| Chi tira | Una sola persona per telefono: il log non distingue tra giocatori |
| Bloodbath | Pulsante in alto a sinistra: 3 dadi, 4 con un'arma DEADLY, più il modificatore alla ferita |
| Schermo | Resta acceso finché l'app è aperta in primo piano; funziona solo da indirizzo https, quindi dopo la pubblicazione |
| Menu | In alto a destra: log, probabilità, `Themes and dice`, `Keep after roll` e `Buy me a coffee` (pagina Ko-fi) |
| Aspetto | Cinque temi illustrati e uno a colori pieni scelti da chi gioca; dieci tipi di dadi, combinabili con ogni tema |
| Animazione | Meno di un secondo con 2 dadi, circa uno con 12; niente suoni né lancio scuotendo il telefono |
| Lingua dell'app | Inglese |
| Distribuzione | Web app su GitHub Pages, repository pubblico con il solo codice |
| Prototipo precedente | Escluso: si parte da zero |

## Come funziona un tiro

1. Si tocca `+` o `−` fino al modificatore voluto.
2. Si tocca `Roll`.
3. Il tiro viene calcolato e salvato subito nel log, poi parte l'animazione.
4. Restano a schermo dadi, totale e modificatore usato. Il contatore è di nuovo a 0, salvo `Keep after roll`.

Durante l'animazione `Roll` non risponde, così un doppio tocco non produce due tiri.

## Bloodbath

1. Si tocca `Bloodbath` in alto: è un interruttore, un tocco attiva e uno disattiva. Da attivo mostra `Bloodbath on`, tutto lo schermo diventa rosso, compaiono i 3 dadi demoniaci pronti e `Roll` diventa `Bloodbath`.
2. Se serve, nel riquadro si attiva `Deadly weapon` o si cambia `Injury modifier`.
3. Si imposta +1D o -1D come sempre e si tocca il pulsante `Bloodbath` in basso.
4. Lo schermo resta rosso finché i dadi si fermano, poi torna normale, salvo `Keep after roll`. I dadi del risultato restano demoniaci.

Disattivando senza lanciare ricompare l'ultimo tiro.

Il riquadro ricorda il costo in Blood Marker, ma l'app non li conta. Riaprendo l'app si riparte sempre da 2 dadi, anche con `Keep after roll`.

## Probabilità

`Odds` nel menu apre un grafico cartesiano sopra la scena: sull'asse orizzontale i totali, su quello verticale la probabilità di ciascuno, con la curva a campana.

- Parte dal prossimo tiro impostato, di norma 2 dadi, e si sposta a ogni tocco su `+`, `−` o `Bloodbath`: i comandi restano usabili.
- Rosso da 7 in su, grigio sotto. Con un modificatore, una curva punteggiata mostra gli stessi dadi senza modificatori.
- `To hit` mostra il tiro per colpire: successo (7+) e successo critico (12+).
- `Injury` mostra il tiro ferita: Out of Action (9+), Down (7-8), Minor Hit (2-6) e, se possibile, No Effect (1 o meno). Con il Bloodbath è l'unica vista.
- `Enemy armour`, solo in `Injury`, va da 0 a -3 e si somma all'`Injury modifier`, con il limite di -3 in totale (pagine 10 e 22). Conta soltanto nel grafico: non cambia i tiri. Con ARMOUR PIERCING va impostata un punto più bassa, con IGNORE ARMOUR a 0.
- Toccando una barra si leggono la probabilità di quel totale e quella di farlo o superarlo.
- `Roll` chiude il grafico e lancia.

È l'unico punto in cui l'app usa le soglie del manuale: i risultati dei tiri restano senza interpretazione.

## Log

Il log serve a capire com'è andata la partita, quindi non deve perdersi per errore.

- Ogni riga contiene ora, modificatore, tutti i dadi (scartati sbiaditi) e totale. La più recente è in alto.
- In testa: numero di tiri e scarto medio dal totale atteso, per esempio `23 rolls` e `+0.4 per roll vs average`. Il confronto tiene conto del modificatore di ogni tiro; il calcolo è in [Dadi](2-dadi.md#scarto-medio).
- Il log resta salvato chiudendo l'app o riavviando il telefono.
- `New game` chiede conferma e apre una partita nuova. Le precedenti restano consultabili, con data e ora di inizio.
- Una partita si elimina solo con un comando esplicito e una conferma. I singoli tiri non si modificano.

## Fuori dal progetto

Tabelle Success e Injury, armatura, Blood e Blessing Marker, D3, D66, dadi Esplorazione, bande, account, sincronizzazione tra telefoni.
