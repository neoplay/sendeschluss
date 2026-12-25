# Regeln für die Arbeit an Sendeschluss

## Commits
- Jedes fertige Feature und jede Korrektur wird sofort committet und nach `main` gepusht, außer es wird ausdrücklich etwas anderes verlangt (zum Beispiel „noch nicht committen“ oder „erst Vorschlag“).
- Vorher müssen Build und passende Tests durchlaufen: `npm run build`, `npm test`, `npm run test:layout`, bei Änderungen an der Bedienung auch `node test/touch.cjs`.

## Gehostete Version auf GitHub Pages
- Adresse: https://neoplay.github.io/sendeschluss/, ausgeliefert vom Zweig `gh-pages`.
- Nur veröffentlichen, wenn ausdrücklich darum gebeten wird. Ein Commit allein ist kein Grund.
- Bei jeder Veröffentlichung die Patch-Version erhöhen (0.1.0, 0.1.1, 0.1.2 ...), außer es wird eine andere Version genannt. Die erste Version ist 0.1.0.
- Ablauf:
  1. `npm version patch --no-git-tag-version` (entfällt bei 0.1.0), committen und pushen
  2. `scripts/pages.sh` baut das Spiel und pusht es auf den Zweig `gh-pages`; Version und Quell-Commit stehen dort in der Commit-Nachricht
- Auf `gh-pages` liegt nur das gebaute Spiel. Dort nie von Hand arbeiten.
