# Sendeschluss

Eine eigenständige TV-Sender-Simulation in Pixelgrafik für PC, Tastatur und Maus. Du läufst durch dein Funkhaus, kaufst Filme und Serien, stellst Nachrichten zusammen, verkaufst Werbung und planst den Abend auf fünf Minuten genau, gegen einen oder zwei Konkurrenzsender.

**[Im Browser spielen](https://neoplay.github.io/sendeschluss/)**

Gebaut mit TypeScript und PixiJS.

## Starten

```bash
npm install
npm start
```

Danach läuft das Spiel auf http://localhost:8080. `npm run build` legt es fertig in `dist/` ab, `dist/index.html` lässt sich auch direkt öffnen.

## Steuerung

Im Spiel steht sie hinter dem Fragezeichen auf dem Titelbild und in der Pause.

| Taste | Wirkung |
|---|---|
| Pfeil links/rechts | laufen |
| Pfeil hoch/runter, Mausrad | umsehen |
| Mausrad über einer Kassettenliste | blättern |
| Am Aufzug: Pfeil hoch/runter, 0 bis 4 | Aufzug rufen und fahren |
| Klick in den Aufzugschacht | zum angeklickten Stockwerk fahren, auf dem eigenen einsteigen |
| Enter | Raum betreten |
| Esc | Raum verlassen, Pause |
| F | Vollbild |
| Maus | Raum anklicken, Dinge bedienen und ziehen |

Auf Tablets im Querformat geht auch der Finger: tippen, ziehen, halten für Erklärungen, wischen zum Umsehen, Pause oben rechts. Handys sind zu klein und bekommen nur einen Hinweis.

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/sim.ts` | Spielregeln und Simulation, ohne Grafik |
| `src/world.ts` | begehbares Funkhaus, Aufzug, Stadt |
| `src/eggs.ts` | kleine Überraschungen beim Anklicken, rein optisch |
| `src/rooms.ts` | Räume von innen |
| `src/main.ts` | Ablauf, Menüs, Pult, Tastatur |
| `src/texts.ts` | Schlagzeilen, Sprüche, Gerüchte |
| `src/art.ts`, `src/detail.ts`, `src/shows.ts` | Pixelgrafik, im Code gemalt |
| `src/sound.ts` | Musik und Geräusche, im Spiel erzeugt, ohne Tondateien |
| `src/data/*.json` | Filme und Serien, Genres, Zielgruppen, Werbekunden, Meldungen |

Jeder Startcode hat auch seine eigene Stadt mit leicht anderen Vorlieben (`cityOf`).

Aller Zufall kommt aus dem Startcode (`dice` in `src/sim.ts`): gleicher Code, gleiches Angebot.

## Prüfen

- `npm test`: Regeln, Startcode, Texte und Balance in simulierten Partien
- `npm run test:layout`: sucht Überlappungen auf allen Bildschirmen, braucht Playwright mit Chromium und vorher `npm run build`
- `npx tsx test/lang.ts 0|1|2`: Schwierigkeit langer Partien
- `npx tsx test/ausbau.ts`: ob sich jeder Ausbau lohnt
- `node test/ton.cjs [Ordner]`: misst alle Stücke und Geräusche und schreibt sie auf Wunsch als WAV
