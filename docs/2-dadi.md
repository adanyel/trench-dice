# Dadi

Fonte: *Trench Crusade Digital Rulebook* 1.1, pagine 9, 13, 14 e 22.

## Regola

Con `base` = 2 e `mod` = valore del contatore:

1. Si lanciano `base + |mod|` dadi a sei facce.
2. Se `mod` è positivo si tengono i `base` dadi più alti.
3. Se `mod` è negativo si tengono i `base` dadi più bassi.
4. Il totale è la somma dei dadi tenuti.

+1D e -1D si annullano a coppie. Un contatore unico lo fa già: +2D e -1D danno +1D.

Il contatore va da -8 a +8: 6 è il massimo di Blood o Blessing Marker su un modello, più 2 di margine per altri modificatori. Si lanciano quindi al massimo 10 dadi, 12 con un Bloodbath DEADLY.

### Esempi

| Modificatore | Dadi | Tenuti | Totale |
|---|---|---|---|
| 0 | 4, 3 | 4, 3 | 7 |
| +1D | 5, 1, 4 | 5, 4 | 9 |
| -1D | 5, 5, 1 | 5, 1 | 6 |

Sono tutti esempi del manuale (pagine 13 e 14).

### Dadi uguali

Se più dadi hanno lo stesso valore, si tiene il primo in ordine di lancio. Va segnata la **posizione** del dado tenuto, non il valore: altrimenti con 5, 5, 1 l'app può accendere o spegnere entrambi i 5.

## Casualità

Si usa `crypto.getRandomValues`, mai `Math.random`. Un byte vale 0-255 e 256 non è divisibile per 6: i valori da 252 in su si scartano e si riestraggono, altrimenti alcune facce uscirebbero più spesso.

## Bloodbath

Regole alle pagine 11, 22 e 25.

| Tiro | `base` | Si sommano |
|---|---|---|
| Normale | 2 | 2 dadi |
| Bloodbath | 3 | 3 dadi |
| Bloodbath con arma DEADLY | 4 | 4 dadi |

- I +1D e -1D aggiungono dadi come sempre: si tengono i 3 (o 4) più alti o più bassi.
- L'`Injury modifier` si somma al totale e non cambia i dadi. Il minimo è -3, come da manuale; il manuale non fissa un massimo, l'app si ferma a +6.
- Un tiro ferita normale con arma DEADLY somma 3 dadi: per l'app è identico a un Bloodbath.

## Forma dei dati

```js
roll({ base: 2, mod: -1 })
// { base: 2, mod: -1, injury: 0, dice: [5, 5, 1], kept: [0, 2], total: 6 }
```

`kept` contiene posizioni, non valori.

## Valori di riferimento

Calcolati contando tutte le combinazioni possibili.

| Mod | Media 2D | Totale ≥ 7 (2D) | Totale 12 (2D) | Media 3D |
|---|---|---|---|---|
| -3 | 4,070 | 9,4% | 0,01% | 6,726 |
| -2 | 4,656 | 17,4% | 0,08% | 7,570 |
| -1 | 5,542 | 31,9% | 0,46% | 8,755 |
| 0 | 7,000 | 58,3% | 2,78% | 10,500 |
| +1 | 8,458 | 80,6% | 7,41% | 12,245 |
| +2 | 9,344 | 91,0% | 13,19% | 13,430 |
| +3 | 9,930 | 95,8% | 19,62% | 14,274 |

Il grafico `Odds` usa questo stesso conteggio (`odds` in `dice.js`): sono probabilità esatte, non simulate né approssimate con una gaussiana. Soglie: 7+ e 12+ a pagina 13, 9+ a pagina 22.

## Scarto medio

Per ogni tiro: totale ottenuto, senza il modificatore alla ferita, meno media prevista per quel `base` e `mod`. Lo scarto della partita è la media di queste differenze.

Positivo significa totali più alti del previsto. I tiri sono tutti della stessa persona, quindi in genere indica dadi fortunati.

## Test richiesti

- I tre esempi sopra, passando dadi fissi alla funzione di selezione.
- Il modificatore alla ferita cambia il totale, non i dadi.
- Dadi uguali: numero di posizioni tenute sempre pari a `base`.
- Numero di dadi corretto per ogni `mod` da -8 a +8.
- Medie esatte uguali alla tabella, per 2D e 3D.
- Probabilità di 7+ e 12+ uguali alla tabella; per ogni caso la somma fa 1.
- Scarto dei byte da 252 a 255.
- 600.000 dadi simulati: ogni faccia entro l'1% di 100.000 (oltre 3 deviazioni standard, quindi un falso allarme è raro).
