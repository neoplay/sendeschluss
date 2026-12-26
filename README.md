<div align="center">

<img src="docs/icon.png" width="112" alt="Sendeschluss-Icon: ein Röhrenfernseher mit zwinkerndem Testbild">

# Sendeschluss

**Eine Stadt. Ein Aufzug. Und Quote, Quote, Quote.**<br>
Leite deinen eigenen Fernsehsender und schlag die Konkurrenz, bevor das Testbild kommt.

[![Jetzt spielen](https://img.shields.io/badge/%E2%96%B6%20Jetzt%20spielen-neoplay.github.io%2Fsendeschluss-ffe14d?style=for-the-badge&labelColor=2a1640)](https://neoplay.github.io/sendeschluss/)

<a href="https://neoplay.github.io/sendeschluss/"><img src="docs/header.png" alt="Sendeschluss: das aufgeschnittene Funkhaus bei Nacht, auf dem Dach läuft gerade ein Krimi" width="100%"></a>

</div>

## Worum geht es?

Herzlichen Glückwunsch, du leitest jetzt einen Fernsehsender! Vier Stockwerke, ein Aufzug und ein Sendeplan, auf dem noch gar nichts steht. Um 18 Uhr geht es auf Sendung, und irgendwer muss bis dahin Filme kaufen, Nachrichten füllen und Werbekunden bei Laune halten. Dieser Irgendwer bist du. Am Ende gewinnt der wertvollste Sender, der Rest zeigt Testbild.

- 📼 **96 Filme und Serien:** Rollo von der Filmbörse schwört auf jeden einzelnen, von „Der Pasta-Pate“ bis „Das Schweigen der Hämmer“. Anfassen erlaubt, Knicken verboten.
- 🕗 **Ein Sendeplan auf fünf Minuten genau:** Kassette hinziehen, Prognose ablesen, Kassette woanders hinziehen. So geht Fernsehen.
- 📺 **Ein oder zwei Gegner:** Tele Tusch und TV Zickzack schnappen dir Filme weg, durchschauen deine Gewohnheiten und stehen vor demselben Aufzug. Vortritt hat, wer zuerst da war.
- 📰 **Fünfzehn Minuten Nachrichten:** Ida Eilig hat keine Zeit, und ihre Meldungen werden auch nicht jünger.
- 💰 **Werbung:** Dita Knapp macht es kurz. Schauen genug Leute zu, gibt es Geld. Sonst nicht.
- 🏙️ **Jede Stadt tickt anders:** Doktor Prozent hat nachgezählt, wer bei dir was mag und wann vor dem Fernseher sitzt. Dreimal.
- 🍲 **Eine Kantine:** Der Koch lauscht nie. Er weiß nur zufällig, was die Konkurrenz vorhat.
- 🏆 **Ein Finale mit Sonderausgabe:** Das Funkblatt kürt Sieger, größten Erfolg und größten Flop und verleiht dir einen Ehrentitel. Manche davon möchte man nicht geschenkt.
- 🛋️ **Die Familie vor dem Fernseher:** Ein Klick auf einen Sender, und du sitzt mit im Wohnzimmer. Wer jubelt, wer gähnt, und wer ist schon wieder in der Küche?
- 🎲 **Startcodes:** Gleicher Code, gleiche Stadt, gleiche Kassetten. Neuladen hilft also nicht, wir haben es versucht.

Drei Schwierigkeitsgrade, zwei Geschwindigkeiten, 10 Tage, 30 Tage oder endlos. Bitte bleiben Sie dran.

## Spielen

Sendeschluss läuft direkt im Browser: **[neoplay.github.io/sendeschluss](https://neoplay.github.io/sendeschluss/)**

Das Spiel lässt sich als App installieren und funktioniert danach auch offline:

- **Computer:** Installieren-Symbol in der Adresszeile
- **Android-Tablet:** Menü → „App installieren“
- **iPad:** Teilen → „Zum Home-Bildschirm“

Gemacht für den Computer. Auf Tablets im Querformat geht es auch mit dem Finger, Handys sind zu klein.

| | Computer | Tablet |
|---|---|---|
| Laufen | ← → oder Klick | tippen |
| Umsehen | ↑ ↓ oder Mausrad | wischen |
| Aufzug | ↑ ↓, 0 bis 4 oder Klick ins Stockwerk | Stockwerk antippen |
| Raum betreten | Enter oder Klick | antippen |
| Einplanen | Kassette oder Spot ziehen | ziehen |
| Aus dem Plan nehmen | Rechtsklick oder herausziehen | herausziehen |
| Infos zu einer Kassette | mit der Maus darüberfahren | antippen oder halten |
| Raum verlassen | Esc | Knopf „Raus“ |
| Pause | Esc | Pausenknopf oben rechts |
| Vollbild | F | in den Optionen |

Der Spielstand liegt im `localStorage` des Browsers und wird laufend gesichert.

## Technik

Gebaut mit TypeScript und [PixiJS](https://pixijs.com). Grafik, Musik und Geräusche werden im Code erzeugt, es gibt keine Bild- oder Tondateien im Spiel.

```bash
npm install
npm start
```

Danach läuft das Spiel auf `http://localhost:8080`. `npm run build` legt es fertig in `dist/` ab.

| Datei | Inhalt |
|---|---|
| `src/sim.ts` | Spielregeln und Simulation, ohne Grafik |
| `src/world.ts` | begehbares Funkhaus, Aufzug, Stadt |
| `src/rooms.ts` | Räume von innen |
| `src/main.ts` | Ablauf, Menüs, Pult, Eingaben |
| `src/texts.ts` | Schlagzeilen, Sprüche, Gerüchte |
| `src/art.ts`, `src/detail.ts`, `src/shows.ts` | Pixelgrafik, im Code gemalt |
| `src/sound.ts` | Musik und Geräusche |
| `src/save.ts` | Spielstand laden, prüfen und sichern |
| `src/family.ts` | Wohnzimmer mit der Familie |
| `src/records.ts` | Bestenliste |
| `src/pwa.ts`, `src/pwa/` | installierbare App: Manifest, Icons, Service Worker |
| `src/touch.ts` | Erkennung von Finger und Maus |
| `src/eggs.ts` | kleine Überraschungen, bitte nicht spicken |
| `src/data/*.json` | Filme und Serien, Genres, Zielgruppen, Werbekunden, Meldungen |
| `scripts/build.mjs` | baut alles nach `dist/`, setzt Version und Prüfsummen ein |
| `docs/` | Icon und Headerbild für diese Seite |

Aller Zufall kommt aus dem Startcode (`dice` in `src/sim.ts`), Neuladen ändert also nichts.

Die Lizenztexte von PixiJS, den Schriften und den übrigen Bibliotheken landen beim Bauen in `dist/LICENSES.txt` und liegen neben dem gehosteten Spiel.

<details>
<summary>Tests</summary>

- `npm test`: Regeln, Startcode, Texte und Balance in simulierten Partien
- `npm run test:start`: startet mit guten, alten und kaputten Spielständen
- `npm run test:pwa`: Installation, Offline-Betrieb und Updates
- `npm run test:layout`: sucht Überlappungen auf allen Bildschirmen, braucht Playwright mit Chromium und vorher `npm run build`
- `node test/finale.cjs`: letzter Abend, Sonderausgabe und Bestenliste, braucht ebenfalls Playwright
- `node test/rooms.cjs`: Kärtchen, Mausrad, Sortierungen und Tageslicht in den Räumen, braucht ebenfalls Playwright
- `node test/touch.cjs`: spielt alle Fingergesten durch, braucht ebenfalls Playwright
- `npx tsx test/measure.ts`: Siegchancen vorher und nachher, Aufruf steht oben in der Datei
- `npx tsx test/longrun.ts 0|1|2`: Schwierigkeit langer Partien
- `npx tsx test/upgrades.ts`: ob sich jeder Ausbau lohnt
- `node test/sound.cjs [Ordner]`: misst alle Stücke und Geräusche und schreibt sie auf Wunsch als WAV

</details>
