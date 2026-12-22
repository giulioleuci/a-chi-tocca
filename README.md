# A chi tocca

**A chi tocca** è un'app per insegnanti che estrae a sorte gli studenti da chiamare alla lavagna (per esercitazioni, interrogazioni, eccetera), in modo equo e trasparente: ogni studente ha il suo turno, e l'app ricorda chi è già stato chiamato.

Funziona su telefoni e tablet Android e su iPhone, **senza internet**: classi, studenti e chiamate restano solo sul dispositivo.

## Schermate

> Le schermate mostrano **dati fittizi di esempio**: classi, nomi degli studenti e chiamate sono inventati e non si riferiscono a persone reali.

| Home | | |
| :---: | :---: | :---: |
| <img src="docs/screenshots/home.png" width="240" alt="La home con le liste di ogni classe e materia, il pulsante delle impostazioni in alto a destra e la barra in basso"> | | |

| Estrazione | Studente estratto | Gruppi casuali |
| :---: | :---: | :---: |
| <img src="docs/screenshots/estrai.png" width="240" alt="La pagina di estrazione di una lista, con i suoi giri e il pulsante Estrai"> | <img src="docs/screenshots/estratto.png" width="240" alt="Uno studente estratto, con il nome in grande e i pulsanti Salva chiamata, Sostituisci, Assente e Giustifica"> | <img src="docs/screenshots/gruppi.png" width="240" alt="La classe divisa in gruppi casuali da tre studenti"> |

| Chi manca da più tempo | Giri | Impostazioni |
| :---: | :---: | :---: |
| <img src="docs/screenshots/attesa.png" width="240" alt="Gli studenti ordinati per giorni dall'ultima chiamata"> | <img src="docs/screenshots/giri.png" width="240" alt="L'elenco dei giri attivi e chiusi di una lista"> | <img src="docs/screenshots/impostazioni.png" width="240" alt="Le impostazioni: aspetto, colore, liste, regole e backup"> |

## Cosa fa

### Navigazione
La barra in basso porta a **Home**, **Classi** e **Storico** e resta visibile in ogni pagina: da qualunque punto si torna alla home, e la freccia in alto riporta alla pagina precedente. Le impostazioni si aprono dal pulsante in alto a destra nella home.

### Estrazione
- Estrae uno o più studenti da una lista (una classe, oppure una classe e una materia).
- Ogni studente estratto si può **salvare** come chiamato, **sostituire**, segnare **assente** o **giustificare**.
- Uno studente si può **escludere sempre da un giro** (per esempio perché ha un'interrogazione programmata): in quel giro non viene mai estratto, finché non lo si riammette.
- **Volontari**: se uno studente si offre, la chiamata si registra senza sorteggio e compare nello storico come «Volontario».
- Il nome estratto compare in grande, da leggere insieme alla classe, e TalkBack lo pronuncia.
- Le azioni di tutti i giorni si annullano con un tocco.

### Giri
- Un giro finisce quando tutti sono stati chiamati; poi ne parte uno nuovo. Se mancano solo studenti assenti o giustificati oggi, il giro li aspetta.
- Ogni lista può avere **più giri attivi insieme**, ciascuno con il suo nome (per esempio «Interrogazione» o «Esercitazione algebra»).
- I giri si possono cambiare, rinominare, chiudere, riaprire ed eliminare.

### Regole
Le regole valgono per tutta l'app, e si possono cambiare per una singola classe o per una singola lista classe + materia:
- chiamate per giro e giorni di pausa prima di richiamare lo stesso studente;
- nuovo giro automatico dopo un certo numero di giorni;
- equità: equo stretto, casuale pesato o casuale puro;
- assenti di oggi esclusi, niente chiamate in giorni consecutivi;
- **giustifiche**: quante ne ha ogni studente in quella lista. Chi si giustifica non viene estratto per tutto il giorno.

### Gruppi casuali
Divide la lista in gruppi a sorte, scegliendo il numero massimo di studenti per gruppo o quanti gruppi. Se gli studenti non bastano a riempirli, alcuni gruppi sono più piccoli. Gli assenti di oggi restano fuori. I gruppi si possono poi sistemare a mano: si tocca uno studente e lo si sposta in un altro gruppo, in uno nuovo, o lo si scambia con un compagno. «Rimescola» si può annullare.

### Storico
- **Registro** di tutte le chiamate, giorno per giorno.
- **Studenti**: chiamate e assenze di ciascuno.
- **Giri**: i giri attivi e quelli chiusi.
- **Attesa**: chi manca da più tempo, a partire da chi non è mai stato chiamato.

### Classi e materie
- Classi, materie e studenti si creano dalla scheda Classi; l'elenco di una classe si può incollare, un nome per riga.
- Ciò che ha chiamate nello storico non viene mai cancellato davvero, così lo storico resta leggibile.

### Aspetto e backup
- Aspetto Android standard (Material 3): tema automatico, chiaro o scuro, e sei colori.
- Backup in un file che si salva e si ripristina a mano.

## Privacy

L'app non ha un server e non fa chiamate di rete. Tutti i dati restano sul dispositivo; escono solo con il file di backup che l'insegnante sceglie di esportare.

## Com'è fatta

- [Expo](https://expo.dev) (React Native) con Expo Router e TypeScript
- NativeWind per lo stile
- Zod e react-hook-form per controllare ciò che si scrive e i file di backup
- Dati salvati sul dispositivo con AsyncStorage

```text
expo/
  app/            schermate
  components/     componenti condivisi
  lib/domain/     regole di estrazione, giri, gruppi e attesa (TypeScript puro, con i test)
  lib/store/      dati dell'app e salvataggio sul dispositivo
  lib/language/   testi in italiano
docs/screenshots/ schermate di questo README, rigenerate con docs/screenshots.sh
```

## Sviluppo

Serve [Bun](https://bun.sh).

```sh
cd expo
bun install
bun run dev        # apre l'app nel browser
bun run android    # apre l'app su un emulatore o un telefono Android
bun test           # test delle regole
```

Dopo una modifica visibile, con l'app installata su un emulatore Android, `docs/screenshots.sh` rifà le schermate (cancella i dati dell'app sull'emulatore e riparte dagli esempi).

### Controlli automatici

Prima di ogni commit un hook di git esegue lint, controllo dei tipi e test. Si attiva una volta, dopo il clone:

```sh
git config core.hooksPath .githooks
```

Su GitHub gli stessi controlli, più la compilazione del pacchetto Android, girano a ogni pull request e a ogni push su `main`.

---

Progetto costruito con [Lovable](https://lovable.dev).
