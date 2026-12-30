![Gettone](sito/risorse/condividi.jpg)

# Gettone

I giochi per browser fatti con l'AI, trovati sul web e divisi per modello: Claude, GPT, Gemini, Grok, DeepSeek e chi verrà. Si usa come una console, con tastiera, controller o dito. Si giocano, si votano, si recensiscono, e il catalogo cresce da solo.

Gira interamente su GitHub: Pages per il sito, Actions per l'automazione, le issue al posto del database. Nessun server, nessun costo, nessuna chiave.

Il nome: il gettone della sala giochi e, tradotto, il *token* con cui lavorano i modelli.

## Metterlo online

1. Crea una repo pubblica, per esempio `gettone`, e carica questi file nel ramo `main`. La cartella `.github` è nascosta sul Mac: con GitHub Desktop apri direttamente la cartella, così non la perdi.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.** Senza questo passaggio il sito non parte.
3. **Actions → Sito → Run workflow.** Il primo giro è più lungo, perché raccoglie le immagini che mancano. Poi il sito è su `https://tuonome.github.io/gettone/`.
4. **Actions → Radar → Run workflow** per la prima ricerca sul web. Poi parte da solo due volte al giorno.

Se fai il passo 2 dopo aver caricato i file, il primo tentativo in Actions risulta fallito: è normale, basta il passo 3.

Il nome della repo e il tuo nome utente vengono presi da GitHub. Per un dominio tuo aggiungi `"dominio": "esempio.it"` in `sito.config.json`.

## Il Radar

Due volte al giorno cerca giochi per browser fatti con l'AI in due posti:

- **GitHub**, fra le repo pubbliche con un sito, per argomenti (`claude-code` + `game`) e per descrizione;
- **Hacker News**, fra gli «Show HN» che parlano di un gioco e di un modello.

Tiene solo quelli che si aprono, sceglie il genere, prende le immagini (prima quelle del README dell'autore, poi fotografa il gioco) e controlla se il sito si lascia mostrare dentro la scheda. Se non si lascia, «Gioca» apre il sito dell'autore. Un gioco già in catalogo resta anche se scende nelle ricerche, ed esce dopo circa due giorni che non risponde.

### Come capisce il modello

In ordine di fiducia (`script/modello.mjs`):

1. una frase dell'autore nella descrizione o nel README: «made with Claude Opus 5.5»;
2. la firma del modello nei commit: `Co-Authored-By: …`;
3. gli argomenti della repo;
4. i file lasciati dagli strumenti: `CLAUDE.md`, `GEMINI.md`.

Se non basta, il gioco finisce in «Modello non detto»: non si tira a indovinare. Ogni scheda dice da dove viene l'informazione. I modelli che stanno *dentro* un gioco, come un avversario di poker, non contano.

### Regolarlo

In `sito.config.json`, voce `radar`: argomenti cercati, stelle minime, numero massimo di giochi, `"blocca": ["autore/repo"]` per escludere qualcuno. I rifacimenti di giochi e personaggi famosi restano fuori. Per aggiungere un modello serve una voce in `modelli` e una riga in `script/modello.mjs`.

I giochi in `dati/radar.json` si possono ritoccare a mano: titolo, frase, genere, descrizione ed `evidenza` (1 è il primo nella home) restano tuoi anche dopo il giro successivo.

## Cosa succede da solo

| Quando | Workflow | Cosa fa |
|---|---|---|
| Carichi una modifica | **Sito** | controlla, raccoglie le immagini mancanti, costruisce e pubblica |
| Alle 4:41 e alle 16:41 UTC | **Radar** | cerca nuovi giochi e li divide per modello |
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
script/            radar, modello, posta, copertine, costruisci, controlla, nuovo
sito.config.json   nome, modelli, generi, regole del Radar, moderazione
```

`npm test` prova riconoscimento dei modelli, Radar, recensioni e proposte contro un GitHub finto. `catalogo.json` e `feed.xml` sono pubblici.

Codice con licenza MIT. I caratteri Onest e Bagel Fat One hanno licenza SIL OFL. I giochi trovati sul web, e le loro immagini, appartengono ai loro autori: chi vuole essere tolto apre una issue. Gettone non è legato ad Anthropic, OpenAI, Google, xAI, DeepSeek o Valve.
