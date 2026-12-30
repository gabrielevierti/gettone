![Gettone](sito/risorse/condividi.jpg)

# Gettone

I giochi per browser fatti con l'AI, trovati sul web e divisi per modello: Claude, GPT, Gemini, Grok, DeepSeek e chi verrà. Si usa come una console, con tastiera, controller o dito. Si giocano, si votano, si recensiscono, e il catalogo cresce da solo.

Gira interamente su GitHub: Pages per il sito, Actions per l'automazione, le issue al posto del database. Nessun server, nessun costo, nessuna chiave.

Il nome: il gettone della sala giochi e, tradotto, il *token* con cui lavorano i modelli.

## Metterlo online

1. Crea una repo pubblica, per esempio `gettone`, e carica questi file nel ramo `main`. La cartella `.github` è nascosta sul Mac: con GitHub Desktop copiala insieme al resto, perché è lei a far funzionare tutto (`Cmd+Maiusc+.` la mostra nel Finder).
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**

Fatto. Al caricamento partono da soli **Sito**, che pubblica in un minuto, e **Radar**, che fa la prima raccolta. La prima è lunga, anche un'ora; poi **Immagini** fotografa i giochi senza copertina, 45 minuti per volta, e aggiorna il sito a ogni turno finché non ha finito.

Se fai il passo 2 dopo aver caricato i file, il primo tentativo di Sito risulta fallito: in **Actions → Sito → Run workflow** lo rifai.

Il nome della repo e il tuo nome utente vengono presi da GitHub. Per un dominio tuo aggiungi `"dominio": "esempio.it"` in `sito.config.json`.

Il Radar salva l'elenco nella repo: **prima di modificare qualcosa sul computer fai Fetch e Pull**, altrimenti lavori su una copia vecchia.

## Il Radar

Quattro volte al giorno raccoglie giochi per browser fatti con l'AI da cinque posti:

| Fonte | Cosa prende | Come |
|---|---|---|
| **Vibe Jam** | tutti i giochi ancora online della gara per giochi scritti quasi per intero dall'AI | API pubblica |
| **itch.io** | giochi web gratuiti il cui autore dichiara codice fatto con l'AI, dai più popolari di ogni genere | feed RSS |
| **GitHub** | repo di giochi con un sito e una traccia del modello | API GraphQL |
| **Hugging Face** | Space statici fatti con DeepSite e simili | API pubblica |
| **Hacker News** | gli «Show HN» di giochi che parlano di AI | API di Algolia |

Unisce i doppioni, apre ogni gioco per vedere se risponde e se si lascia mostrare dentro la scheda, sceglie il genere, prende le immagini. Se una fonte non risponde, le altre vanno avanti e i suoi giochi restano. Un gioco che non risponde esce dopo cinque giri a vuoto. La ricerca completa si rifà una volta a settimana; in mezzo si guardano le novità.

Dopo ogni giro, in **Actions → Radar**, un riepilogo dice quanti giochi arrivano da ogni fonte e quanti per modello.

### Come capisce il modello

In ordine di fiducia (`script/modello.mjs`):

1. una frase dell'autore nella descrizione o nel README: «made with Claude Opus 5.5»;
2. la firma del modello nei commit: `Co-Authored-By: …`;
3. gli argomenti della repo;
4. i file lasciati dagli strumenti: `CLAUDE.md`, `GEMINI.md`;
5. la pagina del gioco o della sua scheda su itch.io;
6. lo strumento, quando usa un modello solo: Google AI Studio vuol dire Gemini.

Per i giochi ospitati su `nome.github.io` legge anche la repo, da qualunque parte arrivino.

Se non basta, il gioco finisce in «Modello non detto»: non si tira a indovinare. Ogni scheda dice da dove viene l'informazione. I modelli che stanno *dentro* un gioco, come un avversario di poker, non contano.

### Regolarlo

In `sito.config.json`, voce `radar`: `fonti` per accenderle e spegnerle, `limiti` per ognuna, `massimo` in tutto (6000), `perAutore`, `stelleMinime`, e `"blocca"` per escludere qualcuno con `autore/repo` o con l'indirizzo del gioco. I rifacimenti di giochi e personaggi famosi restano fuori. Per aggiungere un modello serve una voce in `modelli` e una riga in `script/modello.mjs`.

I giochi in `dati/radar.json` si possono ritoccare a mano: titolo, frase, genere, descrizione ed `evidenza` (1 è il primo nella home) restano tuoi anche dopo il giro successivo.

## Cosa succede da solo

| Quando | Workflow | Cosa fa |
|---|---|---|
| Carichi una modifica | **Sito** | controlla, costruisce e pubblica |
| Alle 4:41, 10:41, 16:41 e 22:41 UTC | **Radar** | raccoglie i giochi, li divide per modello, scarica le immagini degli autori |
| Dopo ogni Radar | **Immagini** | fotografa i giochi senza copertina, a turni |
| Qualcuno vota o recensisce | **Posta** | legge la issue, salva il voto, risponde, chiude, ricostruisce il sito |
| Qualcuno propone un gioco | **Posta** | controlla i dati, aspetta la tua approvazione, poi lo pubblica |

GitHub sospende i workflow a orario nelle repo pubbliche ferme da 60 giorni. Se succede, si riattivano con un clic dalla scheda Actions.

## Moderare

Con le etichette sulle issue, che può mettere solo chi ha accesso alla repo:

- **`approvato`** su un gioco proposto: va online;
- **`rimossa`** su una recensione o su un gioco proposto: sparisce dal sito.

`"moderazione": "auto"` pubblica i giochi proposti senza aspettarti. Ogni persona ha un voto per gioco, e nessuno può votare il proprio.

## Comandi

| | Tastiera | Controller |
|---|---|---|
| Muoversi | frecce | croce o leva sinistra |
| Aprire | Invio | A |
| Indietro | Esc | B |
| Salvare in libreria | S | X |
| Cercare | / | Y |
| Cambiare sezione | Q, E | L1, R1 |
| Menu | M | Menu |

Dentro un gioco il controller è del gioco. Per uscire: Select + Start, oppure «Esci».

## I giochi della casa

In `giochi/` ce ne sono nove, fatti per Gettone con Claude Opus 5.6. Si tolgono tutti con `"giochiDellaCasa": false`. Per aggiungerne uno:

```bash
npm run nuovo -- "Il mio gioco" azione "Claude Opus 5.6"   # prepara la cartella, già giocabile
npm run dev                                                 # http://localhost:4321
```

Serve Node 22 o più recente. Non ci sono dipendenze da installare. `giochi/_kit/kit.js` dà schermata del titolo, punteggio, record, suoni e comandi, ed è facoltativo.

## Com'è fatto

```
dati/              radar.json, voti, giochi proposti, immagini di partenza
giochi/            i giochi della casa e il kit
sito/              stile, script e icone
script/            fonti, radar, visita, modello, posta, copertine, costruisci, controlla, nuovo
sito.config.json   nome, modelli, generi, regole del Radar, moderazione
```

`npm test` prova riconoscimento dei modelli, Radar, recensioni e proposte contro un GitHub finto. `catalogo.json` e `feed.xml` sono pubblici.

Codice con licenza MIT. I caratteri Onest e Bagel Fat One hanno licenza SIL OFL. I giochi trovati sul web, e le loro immagini, appartengono ai loro autori: chi vuole essere tolto apre una issue. Gettone non è legato ad Anthropic, OpenAI, Google, xAI, DeepSeek o Valve.
