# Design

## Idea

Atmosfera grimdark: ferro brunito, osso, sangue rappreso e luce di fuoco. L'app ha sei temi. Cambiano scena, colori e movimento; disposizione, testi e regole restano gli stessi, così passare da uno all'altro non richiede di reimparare nulla.

Tutto è disegnato dal codice o modellato in 3D per questo progetto. Non si usano logo, illustrazioni o testi del gioco: il repository è pubblico.

## Temi

| Tema | Scena | Totale | Dadi |
|---|---|---|---|
| **Front Line** (predefinito) | Trincea fotorealistica in 3D, fango bagnato, lanterna, cattedrale in fiamme | Osso, con bagliore di brace | Cadono e rimbalzano |
| **Trench Fire** | La stessa idea, dipinta | Osso, con bagliore di brace | Cadono e rimbalzano |
| **No Man's Land** | Tramonto di fumo, croci, filo spinato | Dentro il sole spento | Cadono sul bordo della trincea |
| **Stained Glass** | Vetrata gotica | Al centro del rosone | Vetri che si spengono se scartati |
| **Field Gun** | Quadro di un cannone, con lancetta da −8 a +8 | Contatore smaltato | Cadono in un vassoio rosso |

| **Plain Colours** | Nessuna: sfondo in tinta unita | Chiaro o scuro, secondo lo sfondo | Cadono e rimbalzano |

Il tema si sceglie dal menu, voce `Themes and dice`, con anteprime, e resta salvato.

### Plain Colours

Si scelgono sfondo e pulsante `Roll`, da sette tinte pronte o con il selettore di colori del telefono. Le scritte diventano chiare o scure da sole per restare leggibili. Con il Bloodbath lo sfondo diventa rosso scuro.

## Dadi

Bone, Demon, Gunmetal, Brass, Obsidian, Marble, Plague, Lapis, Embers e Plain, che ha il colore a scelta. Valgono in tutti i temi.

- La scena prende la luce dei dadi scelti, e così lo smalto di `Roll`: blu per Lapis, verde per Plague, ottone per Brass, e la tinta scelta per Plain. Bone lascia i colori originali; Plain Colours non cambia mai sfondo.
- La velatura copre al massimo il 72% del colore, il rosso del Bloodbath l'82%: il Bloodbath resta sempre riconoscibile.
- Perché i dadi non si confondano con la scena dello stesso colore hanno più luce, un bordo chiaro e un'ombra scura dietro.
- Un Bloodbath usa sempre i dadi Demon, qualunque siano quelli scelti.
- Gli scartati sono più scuri, barrati **e** più piccoli: su materiali scuri la sola ombra non basterebbe.

## Pulsanti

Piastre di ferro forgiato con bordo consumato, tonde per `−` e `+`, smalto rosso scheggiato per `Roll`. Con il Bloodbath lo smalto si crepa e lascia uscire il fuoco. Riquadri e interruttori hanno angoli arrotondati. In Plain Colours i pulsanti sono piatti.

### Front Line e Trench Fire

- Cielo, fumo, fiamme, braci e luce sulle assi sono calcolati in tempo reale.
- Il modificatore si vede: i +1D alimentano il fuoco, i −1D lo soffocano.
- Quando i dadi toccano terra c'è un'esplosione all'orizzonte e lo schermo trema per un terzo di secondo.
- Ogni tanto si accendono lampi di artiglieria lontana.

## Caratteri

- **Grenze Gotisch** per il totale e `Bloodbath`.
- **Grenze** per tutto il resto, `Roll` compreso: la R gotica si legge male.

Sono inclusi nel progetto con la loro licenza. Resta da provare su iPhone la lettura delle cifre a un metro.

## Schermata principale

```
┌───────────────────────────┐
│ Bloodbath               ≡ │
│                           │
│       ▣     ▢     ▣       │  ▣ tenuto  ▢ scartato
│                           │
│             6             │  totale
│        3 dice, −1D        │  tiro appena fatto
│                           │
│▁▂▁▁▃▂▁▁▁▂▁▁▃▁▂▁▁▂▁▁▁▃▂▁▁▁▁│  orizzonte
│                           │
│    [ − ]     0     [ + ]  │  prossimo tiro
│        Roll 2 dice        │
│      ┌─────────────┐      │
│      │    Roll     │      │
│      └─────────────┘      │
└───────────────────────────┘
```

- `−` e `+` 62 px, `Roll` 212 × 61 px, a portata di pollice. Sui telefoni bassi l'altezza scende a 56 e 52 px.
- `Roll` sta sotto il contatore, non accanto: un tocco impreciso su `+` non deve lanciare.
- Con il Bloodbath attivo cambiano insieme quattro cose: interruttore pieno con scritta `on`, schermo rosso, dadi color sangue con punti incandescenti, pulsante `Bloodbath` al posto di `Roll`.
- I riquadri in alto si chiudono toccando fuori; quel tocco vale comunque, così si può lanciare subito.
- In alto il tiro fatto, in basso quello da fare: così il contatore a 0 non sembra contraddire il risultato.
- Lo spazio dei dadi è sempre alto due righe: passando da 2 a 12 dadi non si sposta nient'altro.
- I dadi restano nell'ordine di lancio.
- Con il telefono in orizzontale, risultato a sinistra e comandi a destra.

### Primo avvio

Due dadi fermi e la frase `Set your dice, then roll`. Nessun totale.

## Log

```
┌───────────────────────────┐
│ Close            New game │
│                           │
│ 23 rolls                  │
│ +0.4 per roll vs average  │
│                           │
│ 21:14   −1D   5 (5) 1   6 │
│ 21:12    0    4 3       7 │
│ 21:09   +1D   5 (1) 4   9 │
│                           │
│ Previous games            │
│ 14 Dec, 20:30    31 rolls │
└───────────────────────────┘
```

Sfondo scuro del tema scelto, testo chiaro. Nell'app gli scartati sono sbiaditi e barrati; le parentesi servono solo a questo schema.

## Testi

| Momento | Testo |
|---|---|
| Log vuoto | `No rolls yet. Every roll you make is saved here.` |
| Conferma nuova partita | `Start a new game? This one, with 23 rolls, stays in the log.` con `New game` e `Cancel` |
| Conferma eliminazione | `Delete this game and its 31 rolls?` con `Delete game` e `Keep` |
| Memoria non disponibile | `Rolls can't be saved on this device. Turn off Private Browsing to keep a log.` |

## Movimento

- I dadi 3D cadono, rimbalzano e si fermano in circa 0,7 secondi, più 0,03 per ogni dado in più. In Stained Glass i vetri tremano per 0,4 secondi.
- Poi appare il totale e gli scartati si spengono.
- Con *Riduci movimento* attivo il risultato appare subito e la scena resta ferma.

## Accessibilità

- Gli scartati sono scuriti **e** barrati: non ci si affida al solo colore.
- VoiceOver annuncia, per esempio, `Total 6. Rolled 5, 5, 1. Kept 5 and 1.`
- Zoom del testo non bloccato; focus da tastiera visibile.
