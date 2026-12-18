# NUNKI — Una stella per Ilaria

Sito statico responsive dedicato a Nunki (σ Sagittarii, HIP 92855). È pensato prima di tutto per smartphone, ma si adatta anche a tablet e desktop.

## Avvio in locale

**Consigliato: avviare un piccolo server locale.** Il sito non richiede Node.js, npm, database o compilazione.

### Windows 10/11

1. Estrai tutto lo ZIP in una cartella, ad esempio `C:\Users\TUO_NOME\Desktop\nunki-ilaria`.
2. Apri la cartella in Esplora file.
3. Clicca sulla barra del percorso, scrivi `powershell` e premi Invio.
4. Nella finestra PowerShell esegui:

   ```powershell
   py -m http.server 8000
   ```

5. Apri il browser su <http://localhost:8000>.
6. Per fermare il server torna in PowerShell e premi `Ctrl+C`.

Se il comando `py` non viene riconosciuto, prova `python -m http.server 8000`.

### Linux / macOS

Apri un terminale dentro la cartella estratta ed esegui:

```bash
python3 -m http.server 8000
```

Poi visita <http://localhost:8000>.

> È possibile aprire direttamente `index.html`, ma alcuni browser limitano l'accesso alla geolocalizzazione quando una pagina viene aperta come file. `localhost` è il metodo consigliato e permette di testare il GPS.

## Pubblicazione gratuita con GitHub Pages

Il progetto è composto da file statici: GitHub Pages può pubblicarlo senza server, framework o chiavi API.

### Metodo consigliato: GitHub Desktop (senza terminale)

1. Crea un account su <https://github.com> oppure accedi al tuo.
2. Crea un nuovo repository chiamato `stella-per-ilaria`. Impostalo **Public** e non aggiungere README, `.gitignore` o licenza se vuoi usare direttamente questa cartella.
3. Installa e apri GitHub Desktop: <https://desktop.github.com/>.
4. Scegli **File → Add Local Repository** e seleziona la cartella estratta. Se GitHub Desktop dice che non è ancora un repository, scegli **Create a repository** e conferma la stessa cartella.
5. Scrivi un messaggio, ad esempio `Prima versione del sito di Ilaria`, poi fai **Commit to main**.
6. Premi **Publish repository** e pubblica il repository `stella-per-ilaria` su GitHub. Assicurati che sia pubblico.
7. Apri il repository su GitHub → **Settings → Pages**.
8. In **Build and deployment**, seleziona **Deploy from a branch**.
9. In **Branch**, scegli `main` e cartella `/(root)`, poi premi **Save**.
10. Dopo la pubblicazione, l'indirizzo sarà:

    `https://TUO-USERNAME.github.io/stella-per-ilaria/`

    Sostituisci `TUO-USERNAME` con il tuo username GitHub.

La prima pubblicazione può richiedere qualche minuto. La sezione **Settings → Pages** mostra lo stato e il collegamento al sito.

### Metodo alternativo: Git da terminale

Dopo aver creato su GitHub un repository pubblico vuoto chiamato `stella-per-ilaria`, apri un terminale nella cartella estratta ed esegui:

```bash
git init
git branch -M main
git add .
git commit -m "Prima versione del sito di Ilaria"
git remote add origin https://github.com/TUO-USERNAME/stella-per-ilaria.git
git push -u origin main
```

Poi configura **Settings → Pages → Deploy from a branch → main → /(root) → Save** come descritto sopra.

## Come provare la posizione astronomica

1. Apri il sito da `http://localhost:8000` oppure dal dominio HTTPS di GitHub Pages.
2. Scorri a **Dov'è Nunki adesso?**.
3. Premi **Usa la mia posizione** e autorizza il browser. Su smartphone il browser chiederà il permesso di usare la posizione del dispositivo.
4. La pagina mostrerà altitudine, azimut, direzione cardinale, stato rispetto all'orizzonte e prossimi orari di levata, culminazione e tramonto.
5. In alternativa, cerca una città oppure inserisci latitudine e longitudine.

La posizione GPS viene acquisita solo dopo un'azione esplicita, rimane nella memoria della pagina e non viene inviata dal sito a un server. Se scegli la ricerca per città, il testo cercato viene inviato al servizio pubblico Nominatim/OpenStreetMap per ottenere le coordinate.

## Che cosa è in tempo reale e che cosa no

- **In tempo reale sul dispositivo:** orologio locale, tempo UTC, posizione apparente di Nunki (altezza e azimut), stato sopra/sotto l'orizzonte e calcolo dei prossimi eventi. Sono aggiornati usando l'orologio corrente e le coordinate dell'osservatore.
- **Dati di catalogo:** identificativo, coordinate di riferimento J2000, magnitudine, classe spettrale e distanza. Sono parametri astronomici di catalogo, non cambiano sensibilmente da un minuto all'altro e non vengono scaricati da un'API ad ogni visita.
- **Non incluso:** previsioni meteo, copertura nuvolosa, inquinamento luminoso, ostacoli locali e orientamento fisico del telefono. Una stella sopra l'orizzonte non è necessariamente visibile.

### Metodo astronomico e limiti

La posizione orizzontale è calcolata nel browser a partire dalle coordinate ICRS/J2000, con propagazione lineare approssimata del moto proprio e precessione IAU 1976; il tempo siderale medio converte poi le coordinate in altitudine e azimut per la latitudine e longitudine impostate. Il Sole usa un'approssimazione a bassa precisione, impiegata solo per distinguere giorno e notte/crepuscolo.

Il calcolo non include rifrazione atmosferica, profilo reale dell'orizzonte, parallasse stellare, nutazione completa o correzioni topocentriche. È una guida orientativa per trovare la direzione della stella, non uno strumento di navigazione o misura professionale. Gli orari sono riferiti all'orizzonte geometrico e al fuso orario del dispositivo.

## Fonti e riferimenti

- SIMBAD Astronomical Database — <https://simbad.cds.unistra.fr/simbad/> (identificazione e coordinate di Nunki / HIP 92855).
- IAU — Naming Stars: <https://www.iau.org/public/themes/naming_stars/> (regole sui nomi ufficiali; il nome Nunki è già un nome proprio ufficialmente riconosciuto per Sigma Sagittarii).
- Star Facts — <https://www.star-facts.com/nunki/> (scheda stellare e contesto storico del nome).
- TheSkyLive — <https://theskylive.com/sky/stars/nunki-sigma-sagittarii-star> (dati astronomici di riepilogo).
- Nominatim — <https://nominatim.org/> e OpenStreetMap — <https://www.openstreetmap.org/copyright> (ricerca di località e attribuzione cartografica).

## Struttura

```text
ilaria-star-site/
├── index.html
├── styles.css
├── app.js
├── README.md
├── .nojekyll
└── assets/
    ├── favicon.svg
    └── poster-ilaria-nunki-A4-300dpi.png
```

Non ci sono pacchetti da installare e non c'è una build. Il sito funziona con HTML, CSS e JavaScript nativi.

## Nota sulla dedica

La dedica a Ilaria è simbolica e personale. Non cambia il nome ufficiale della stella nei cataloghi astronomici e non costituisce un acquisto o una registrazione commerciale del nome.
