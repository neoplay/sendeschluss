# Regeln für die Arbeit an Sendeschluss

Sendeschluss ist eine TV-Sender-Simulation in Pixelgrafik für den Browser. Aufbau und Befehle stehen in der `README.md`. Dieses Repository ist öffentlich: nichts Privates hineinschreiben, auch nicht in Commits.

## Zusammenarbeit
- Deutsch und per Du. Kurz erklären, was sich im Spiel ändert, statt Code zu beschreiben.
- Bei „Vorschlag“, „erst zeigen“ oder „was meinst du“ nichts bauen, sondern Möglichkeiten mit einer klaren Empfehlung nennen und warten. Ist der Auftrag klar: umsetzen, testen, committen.
- Ehrlich berichten: was geprüft ist, was nicht (Ton und echte Geräte lassen sich hier nicht prüfen) und was Zufall sein kann.
- Fragen zum Spiel im Code nachsehen oder messen, nicht aus dem Gedächtnis beantworten.

## Spielgefühl
- Ein PC-Spiel mit festem 16:9-Bild (1280 × 720, im Ganzen skaliert), keine App-Optik, keine Webseite, kein responsives Layout. Tablets im Querformat gehen mit dem Finger, Handys bekommen nur einen Hinweis.
- Es gibt nur Tasten, die das Spiel auch anzeigt. Kürzel stehen klein und rechtsbündig auf den gelben Knöpfen, bei Touch gar nicht.
- Ruhige Oberfläche: keine erklärenden Texte, wo Tooltip oder Hilfe reichen, keine zwei Wege zur selben Funktion, kein Knopf ohne Nutzen in der aktuellen Ansicht. Die Leiste unten ist Anzeige, nur ihre Fernseher öffnen abends die Familienansicht.
- Der Ton ist warmherzig und trocken-witzig, nie gemein.

## Grafik und Bedienung
- Alles wird im Code gemalt, keine Bilddateien im Spiel. Ein Kunstpixel sind zwei Bildpunkte. Kurven als Pixelstufen, Balken als Kästchen, keine glatten Schrägen.
- Figuren und Möbel haben keine schwarzen Umrisse: Fläche, helle Kante links oben, Schatten rechts, Gesichter wie bei den Porträts. Neue Bilder neben vorhandene legen und vergleichen.
- Farben und Bausteine aus `ui.ts`, `art.ts` und `detail.ts` verwenden. Gleiches sieht überall gleich aus: Reiter (aktiv leuchtet, die anderen blass), Seitenpfeile, Kärtchen, Zettel, Knöpfe. Thematisch gestalten, etwa Holzlaschen am Regal.
- Nichts überlappt, nichts ragt aus dem Bild, lange Namen werden gekürzt. Tooltips erscheinen mit der Maus sofort, mit dem Finger durch Antippen oder Halten.
- Easter Eggs sind rein optisch, dort bleibt der Mauszeiger der normale Pfeil.
- Neue oder geänderte Ansichten immer als Bildschirmfoto ansehen, nicht nur testen.

## Texte
- Figuren behalten ihre Stimme: Rollo (Filmhändler mit Schmäh), Dita Knapp (Werbung, kurz und trocken), Ida Eilig (Redaktion, immer gehetzt), Doktor Prozent (Quotenlabor, siezt, liebt Zahlen), der Koch (Klatsch), der Portier (höflich, umständlich), Toni Kabel (Technik, schwindelfrei).
- Filmtitel sind Wortspiele auf bekannte Titel. Keine nur leicht veränderten Figurennamen aus fremden Werken. Werbekunden und Sender sind immer erfunden.
- Kurz genug für die Sprechblase, mit mehreren Varianten, Antworten nie zweimal hintereinander gleich. Regeln und Hinweise dagegen eindeutig und immer gleich. Schreibweise mit ß und „deutschen Anführungszeichen“.

## Regeln und Technik
- Dateinamen, Variablen, Funktionen und Kommentare im Code sind auf Englisch. Texte im Spiel bleiben deutsch. Ausnahme sind die Anlässe in `dice`: Sie gehören zum Startcode, ein neuer Name würde laufende Partien verändern.
- `sim.ts` rechnet ohne Grafik, alles andere zeigt an. Neue Regeln gehören dorthin und bekommen eine Prüfung in `test/balance.ts`.
- Zufall mit Einfluss aufs Spiel kommt immer aus dem Startcode (`dice`). Neuladen darf nie einen Vorteil bringen.
- Gegner spielen nach denselben Regeln und Preisen wie der Spieler und kennen seinen heutigen Plan nicht.
- Prognosen im Spiel stammen immer aus derselben Rechnung wie der echte Abend, keine zweite Schätzformel.

## Balance
- Nach jeder Änderung an Regeln, Titeln, Werbung oder Gegnern messen: `npx tsx test/measure.ts` vergleicht mit dem letzten Commit bei gleichen Startcodes. Alle Gegnerkombinationen, Normal und Schwer, 10 und 30 Tage, dazu ein Spieler, der spät zur Werbung geht (`--ads 870`).
- Mindestens 300 Partien je Zeile und mit anderen Startcodes bestätigen (`--from 3000`). Unterschiede von wenigen Punkten sind meist Zufall.
- Richtwerte auf 10 Tagen für Tele Tusch, TV Zickzack und beide: Normal rund 73, 88 und 77 % Siege, Schwer rund 33, 55 und 19 %, Leicht fast immer.
- Die vier Ausbauten sollen etwa gleich viel bringen, `npx tsx test/upgrades.ts` vergleicht sie. Die Werte stehen in `PER_LEVEL`.
- Die Schwierigkeit nie ungefragt erhöhen. Nachgestellt wird zuerst über den Zuschuss der Gegner (`sponsor` in `LEVELS`).

## Praktisches
- Den Layout-Test allein laufen lassen, neben anderen Tests überschreitet er sein Zeitlimit. Von den übrigen Browsertests höchstens zwei gleichzeitig starten.
- Im Browser stellt `window.sendeschluss` (`S`, `g`, `world`, `rooms`, `begin` ...) jede Situation direkt her, praktisch für Tests und Bildschirmfotos.
- Gibt es einen privaten Vorschau-Link, wird er nach jedem Feature aktualisiert. Er steht nicht hier, sondern kommt aus dem Gespräch.

## Commits
- Commit-Nachrichten sind auf Englisch.
- Jedes fertige Feature und jede Korrektur wird sofort committet und nach `main` gepusht, außer es wird ausdrücklich etwas anderes verlangt (zum Beispiel „noch nicht committen“ oder „erst Vorschlag“).
- Vorher müssen Build und passende Tests durchlaufen: `npm run build`, `npm test`, `npm run test:layout`, bei Änderungen an der Bedienung auch `node test/touch.cjs` und `node test/rooms.cjs` (die Hälften `"" 1` und `"" 2` dürfen gleichzeitig laufen), bei Änderungen an Build, Service Worker oder Laden auch `npm run test:pwa` und `npm run test:start`.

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
