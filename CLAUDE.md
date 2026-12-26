# Regeln für die Arbeit an Sendeschluss

## Commits
- Jedes fertige Feature und jede Korrektur wird sofort committet und nach `main` gepusht, außer es wird ausdrücklich etwas anderes verlangt (zum Beispiel „noch nicht committen“ oder „erst Vorschlag“).
- Vorher müssen Build und passende Tests durchlaufen: `npm run build`, `npm test`, `npm run test:layout`, bei Änderungen an der Bedienung auch `node test/touch.cjs`, bei Änderungen an Build, Service Worker oder Laden auch `npm run test:pwa` und `npm run test:start`.

## Spielstand
- Laufende Partien sollen Updates überstehen. Neue Felder in `State` deshalb möglichst so ergänzen, dass alte Stände weiter passen.
- Geht das nicht: `FORMAT` in `src/sim.ts` erhöhen und in `src/save.ts` einen kleinen Umbauschritt ergänzen. Keine Sonderfälle für alte Stände im übrigen Code.
- Passt ein Stand trotzdem nicht, legt das Spiel ihn beiseite und startet normal. `npm run test:start` prüft das.

## Gehostete Version auf GitHub Pages
- Adresse: https://neoplay.github.io/sendeschluss/, ausgeliefert vom Zweig `gh-pages`.
- Nur veröffentlichen, wenn ausdrücklich darum gebeten wird. Ein Commit allein ist kein Grund.
- Vor jeder Veröffentlichung selbst eine neue Version vorschlagen und die Entscheidung abwarten. Erst danach Version erhöhen und veröffentlichen. Wird mit der Bitte schon eine Version genannt, gilt diese ohne Rückfrage.
- Grundlage ist, was seit der letzten Veröffentlichung passiert ist: Der letzte Commit auf `gh-pages` nennt Version und Quell-Commit, `git log <Quell-Commit>..main` zeigt den Rest.
  - **patch** (0.1.0 → 0.1.1): Korrekturen, Texte, Optik, kleine Verbesserungen an Vorhandenem
  - **minor** (0.1.0 → 0.2.0): neue Funktionen, neue Inhalte oder spürbar andere Balance
  - **major** (0.1.0 → 1.0.0): grundlegender Umbau oder ein Meilenstein wie die erste fertige Fassung
- Der Vorschlag enthält die neue Version, eine kurze Begründung und die wichtigsten Änderungen für Spieler. Dazu sagen, falls laufende Partien nicht mehr weitergehen.
- Ablauf nach der Entscheidung:
  1. `npm version <patch|minor|major> --no-git-tag-version`, committen und pushen
  2. `scripts/pages.sh` baut das Spiel und pusht es auf den Zweig `gh-pages`; Version und Quell-Commit stehen dort in der Commit-Nachricht
  3. prüfen, dass die neue Fassung unter der Adresse läuft
- Die Version aus `package.json` steht klein unten auf dem Titelbild. Installierte Apps holen sich eine neue Fassung von selbst, der Service Worker bekommt seine Prüfsummen beim Bauen.
- Unter `neoplay.github.io` laufen noch andere Spiele. Speicher und Einträge deshalb immer mit `sendeschluss` beginnen lassen und nie fremde löschen.
- Auf `gh-pages` liegt nur das gebaute Spiel. Dort nie von Hand arbeiten.
