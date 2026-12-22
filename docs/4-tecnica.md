# Tecnica

## Scelta

HTML, CSS e JavaScript senza framework, librerie o compilazione. L'app ha due schermate e una funzione di calcolo: un framework aggiungerebbe solo manutenzione.

## File

```
app/                      tutto ciò che viene pubblicato
  index.html
  style.css               disposizione comune
  themes.css              aspetto dei temi
  dice.css                superfici dei dadi e loro scelta
  js/dice.js              calcolo del tiro, senza accesso allo schermo
  js/log.js               partite e salvataggio
  js/main.js              schermate e comandi
  js/throw.js             dadi 3D e lancio
  js/themes.js            tema attivo e adattamento allo schermo
  js/looks.js             dadi e colori scelti
  js/odds.js              grafico delle probabilità
  js/scenes.js            sfondi disegnati (SVG)
  js/fire.js              trincea animata (WebGL)
  photo/                  trincea 3D già renderizzata
  pieces/                 pulsanti e superfici dei dadi già renderizzati
  previews/               anteprime dei temi
  fonts/                  caratteri e licenza
  icons/                  generate da assets/icon.svg
  manifest.webmanifest
  sw.js                   funzionamento offline
assets/icon.svg           disegno originale dell'icona
assets/trench.py          modello 3D della trincea, per Blender
assets/pieces.py          modelli di pulsanti e dadi, per Blender
assets/pack-pieces.sh     prepara quelle immagini per l'app
assets/pack.sh            prepara le immagini renderizzate per l'app
test/                     test di dadi, log ed elenco dei file offline
.github/workflows/        pubblicazione
docs/                     questi documenti
```

`dice.js` non conosce la schermata: si verifica da solo e resta uguale nell'app nativa.

## Salvataggio

`localStorage`, una sola voce con numero di versione:

```js
{
  version: 1,
  games: [
    { id, startedAt, rolls: [{ at, base, mod, injury, dice, kept, total }] }
  ]
}
```

- Si salva a ogni tiro, prima dell'animazione.
- I tiri salvati prima del Bloodbath non hanno `injury`: vale 0.
- Tema, dadi con colori e `Keep after roll` hanno voci separate.
- Se il salvataggio fallisce l'app continua a lanciare e mostra l'avviso.
- I dati restano sul telefono. Safari e l'app sulla schermata Home hanno memorie separate: va usata sempre l'icona.
- Eliminare l'icona dalla schermata Home può cancellare il log.

## Scena animata

`fire.js` prepara trincea e rovine una sola volta (dipinte in Trench Fire, immagini 3D in Front Line), poi uno shader aggiunge cielo, fuoco e luce a ogni immagine.

- Circa 30 immagini al secondo, per risparmiare batteria.
- Se il telefono rallenta, la scena riduce la risoluzione da sola.
- Si ferma quando l'app è in secondo piano o si aprono `Log` o `Theme`.
- Senza WebGL resta uno sfondo sfumato e l'app funziona lo stesso.

Il risultato del tiro è già deciso e salvato prima che i dadi si muovano: l'animazione non lo influenza.

Se cambia l'aspetto di un tema va rifatta la sua immagine in `previews/`.

### Rifare la trincea 3D

`light.jpg` contiene la trincea illuminata solo dal fuoco, `shape.jpg` la luce notturna e le sagome. Tenerle separate permette alle fiamme di illuminare davvero il legno e di stare davanti e dietro la cattedrale.

Servono Blender 4.4 e ImageMagick; sul Mac M1 Pro il rendering dura circa sei minuti.

```bash
mkdir -p /tmp/trench && /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P assets/trench.py -- /tmp/trench 880 64
```

```bash
zsh assets/pack.sh /tmp/trench app/photo
```

### Rifare pulsanti e dadi

```bash
mkdir -p /tmp/pieces && /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P assets/pieces.py -- /tmp/pieces
```

```bash
zsh assets/pack-pieces.sh /tmp/pieces app/pieces
```

Per un nuovo tipo di dadi servono una funzione in `pieces.py`, due righe in `dice.css`, una voce in `looks.js` e il file nell'elenco di `sw.js`.

## Offline

`sw.js` salva tutti i file alla prima apertura e poi li serve dalla copia locale. A ogni pubblicazione cambia il nome della copia e quella vecchia si elimina. L'aggiornamento si applica alla riapertura, mai durante la partita.

`VERSION` in `sw.js` vale `dev`: la pubblicazione lo sostituisce ogni volta con il codice del commit. Un test controlla che ogni file dell'app sia nell'elenco offline.

In locale la copia offline è spenta, per non nascondere le modifiche. Si prova aprendo l'indirizzo con `?offline`.

GitHub Pages pubblica in una sottocartella (`utente.github.io/repository/`): tutti i percorsi, compresi `start_url` e `scope`, devono essere **relativi**.

## iPhone

- `display: standalone` e `apple-touch-icon` da 180 px per icona e schermo intero.
- La scena sporge di 10 px per coprire i bordi quando lo schermo trema. `overflow: hidden` serve sia su `html` sia su `body`: altrimenti il telefono rimpicciolisce la pagina e in basso compare una riga chiara. Lo sfondo della pagina (`--floor`) ha comunque il colore del fondo della scena.
- `viewport-fit=cover` con i margini `safe-area-inset` per la tacca e la barra in basso.
- `touch-action: manipulation` sui pulsanti, per evitare lo zoom al doppio tocco.
- Niente vibrazione: Safari su iPhone non offre l'API di vibrazione alle pagine web.

## Pubblicazione

1. Repository pubblico su GitHub.
2. A ogni invio sul ramo principale, GitHub Actions esegue i test e, se passano, pubblica la cartella `app/`.
3. Su iPhone: aprire l'indirizzo in Safari, poi Condividi e Aggiungi alla schermata Home.

Prima del primo invio va controllato con `git status` che il PDF non sia incluso.

## App nativa, in futuro

Capacitor racchiude la cartella `app/` in un progetto Xcode, senza riscrivere l'app.

| | Apple ID gratuito | Account developer a pagamento |
|---|---|---|
| Installazione | Dal Mac con Xcode | Anche TestFlight e App Store |
| Durata | 7 giorni, poi si reinstalla | Un anno per la firma di sviluppo |

Conviene solo per funzioni che il web non offre, come la vibrazione. Il log della web app non passa da solo a quella nativa: servirebbe prima un'esportazione. Per l'App Store andrebbe verificato l'uso del nome del gioco.
