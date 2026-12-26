// All lines, headlines and rumours. Chosen by situation and start code, so reloading changes nothing.
import * as S from './sim';

const euro = S.euro, pickOne = (s: S.State, list: string[], ...why: (string | number)[]) => list[Math.floor(S.dice(s, 'text', ...why)() * list.length)];
/** Figures of the evening that just ended */
export function evening(s: S.State) {
  const me = s.stations[0], items = S.planOf(me, s.day), ads = S.spotsOf(items), n = Math.max(1, s.curve.length), avg = s.stations.map((_, i) => s.curve.reduce((v, q) => v + q[i + 1], 0) / n);
  const shows = items.filter(x => x.k !== 'w' && x.n).sort((a, b) => S.average(b) - S.average(a)), foe = avg.indexOf(Math.max(...avg.slice(1)), 1);
  return { me, foe: s.stations[foe], avg, win: avg[0] > avg[foe], gap: avg[0] / Math.max(1, avg[foe]), best: shows[0], worst: shows[shows.length - 1], shows: shows.length, dark: s.curve.filter(q => q[0] < S.LAST_START && !S.itemAt(items, q[0])).length * S.STEP,
    failed: ads.filter(x => x.paid === 0).length, paid: ads.filter(x => x.paid).length, spots: ads.length, late: s.minute - 1440, news: items.find(x => x.k === 'n' && x.n) };
}

/** The issue for the day that just ended */
export function paperOf(s: S.State): S.Paper {
  const me = s.stations[0], shows = S.planOf(me, s.day).filter(x => x.k !== 'w').sort((p, q) => S.average(q) - S.average(p)), b = shows[0], w = shows.filter(x => x.n).pop(), av = (q: number) => Math.round(s.curve.reduce((n, h) => n + h[q], 0) / Math.max(1, s.curve.length));
  return { day: s.day, end: s.minute, left: s.days ? s.days - s.day : null, over: s.phase === 'over', ...headline(s), best: b ? { what: b.k === 'n' ? 'news' : S.PROGRAMMES[b.id].genre, title: S.titleOf(me, { ...b, ep: undefined }), at: b.at, v: Math.round(S.average(b)) } : null,
    avg: s.stations.map((_, i) => av(i + 1)), log: { ...me.dayLog }, cash: me.cash, worth: s.stations.map(S.worth), prize: s.goal.state === 'done' ? s.goal.reward : 0, worst: w ? { title: S.titleOf(me, { ...w, ep: undefined }), v: Math.round(S.average(w)) } : null };
}
/** Everything in the special edition after the last day. ranking is sorted by station value, evenings counts those won against every rival. */
export interface Finale { title: string; why: string; won: boolean; broke: boolean; ranking: { slot: number; name: string; worth: number }[]; evenings: number; hit: { title: string; what: S.GenreId | 'news'; day: number; v: number } | null; flop: { title: string; day: number; v: number } | null }
export function finaleOf(s: S.State): Finale {
  const papers = [...s.papers.filter(p => p.day !== s.day), paperOf(s)], me = s.stations[0], broke = me.cash < S.BANKRUPT, ranking = s.stations.map(st => ({ slot: S.slotOf(st), name: st.name, worth: S.worth(st) })).sort((a, b) => (broke ? Number(a.slot === 0) - Number(b.slot === 0) : 0) || b.worth - a.worth);
  const hits = papers.flatMap(p => (p.best && p.best.v > 0 ? [{ title: p.best.title, what: p.best.what, day: p.day, v: p.best.v }] : [])).sort((a, b) => b.v - a.v), flops = papers.flatMap(p => (p.worst ? [{ title: p.worst.title, day: p.day, v: p.worst.v }] : [])).sort((a, b) => a.v - b.v);
  const evenings = s.trend.filter(d => d.avg.slice(1).every(v => d.avg[0] > v)).length, won = ranking[0].slot === 0, own = S.worth(me), foe = Math.max(...s.stations.slice(1).map(S.worth)), part = evenings / Math.max(1, s.trend.length), hit = hits[0] ?? null, flop = flops[0] && (flops[0].title !== hit?.title || flops[0].day !== hit.day || flops[0].v !== hit.v) ? flops[0] : null;
  const [title, why] = HONOURS.find(h => h[0]({ won, broke, part, ratio: own / Math.max(1, foe), awards: s.awards.length }))!.slice(1) as [string, string]; return { title, why, won, broke, ranking, evenings, hit, flop };
}
/** Honorary titles, the first one that fits is awarded. part: share of evenings won, ratio: own station value against the best rival */
const HONOURS: [(q: { won: boolean; broke: boolean; part: number; ratio: number; awards: number }) => boolean, string, string][] = [
  [q => q.broke, 'Meister des Testbilds', 'Kein Geld, kein Strom, aber ein sehr schönes Standbild.'],
  [q => q.won && q.part >= 0.8, 'Quotenkönig', 'Die Stadt kennt nur noch einen Knopf auf der Fernbedienung.'],
  [q => q.won && q.awards >= 6, 'Pokalsammler', 'Das Regal im Büro biegt sich, der Hausmeister ist informiert.'],
  [q => q.won && q.ratio >= 1.5, 'Goldene Antenne', 'Die Konkurrenz fragt schüchtern, ob noch Stellen frei sind.'],
  [q => q.won && q.part < 0.4, 'Sparfuchs der Saison', 'Weniger Zuschauer, mehr Geld. Dita Knapp ist gerührt.'],
  [q => q.won && q.ratio < 1.08, 'Held des Fotofinishs', 'Doktor Prozent musste dreimal nachzählen.'],
  [q => q.won, 'Liebling der Stadt', 'Im Foyer steht Kuchen, der Portier hat ihn schon gezählt.'],
  [q => q.part >= 0.5, 'König der Herzen', 'Die meisten Zuschauer, nur nicht das meiste Geld.'],
  [q => q.ratio >= 0.9, 'Beinahe-Sensation', 'Noch ein Werbespot, und es hätte gereicht.'],
  [() => true, 'Geheimtipp des Jahres', 'Wer zuschaut, schwört darauf. Beide.'],
];
/** Puts today's issue into the archive, the oldest drop out after 60 days */
export function keepPaper(s: S.State) { s.papers = [...s.papers.filter(p => p.day !== s.day), paperOf(s)].slice(-60); }

/** Headline and subline of the newspaper, never the same as the day before */
export function headline(s: S.State): { head: string; sub: string } {
  if (s.press?.day !== s.day) s.press = { day: s.day, ...compose(s, s.press?.head ?? '') };
  return { head: s.press!.head, sub: s.press!.sub };
}
function compose(s: S.State, before: string): { head: string; sub: string } {
  const e = evening(s), me = e.me.name, foe = e.foe.name, over = s.phase === 'over';
  if (over) {
    const lead = s.stations.slice(1).reduce((p, q) => (S.worth(q) > S.worth(p) ? q : p));
    if (e.me.cash < S.BANKRUPT) return { head: `${me} ist pleite!`, sub: 'Das Licht ist aus, der Strom war schuld.' };
    return S.worth(e.me) > S.worth(lead) ? { head: `${me} ist die Nummer eins!`, sub: 'Konfetti im Funkhaus, der Aufzug klemmt vor Freude.' } : { head: `${lead.name} gewinnt das Quotenduell`, sub: `${me} gratuliert mit zusammengebissenen Zähnen.` };
  }
  const genre = e.best?.k === 'p' ? S.PROGRAMMES[e.best.id].genre : null, title = e.best ? S.titleOf(e.me, { ...e.best, ep: undefined }) : '';
  const byGenre: Record<S.GenreId, string[]> = {
    crime: ['Stadt im Krimifieber', 'Alle wissen, wer es war'], comedy: ['Gelächter bis zum Marktplatz', 'Stadt lacht, Nachbarn klopfen'], adventure: ['Fernweh legt Reisebüro lahm', 'Stadt packt den Rucksack'], documentary: ['Plötzlich sind alle Experten', 'Stadt wird schlauer'],
    show: ['Applaus aus allen Fenstern', 'Glitzer liegt in der Luft'], kids: ['Kinder besetzen das Sofa', 'Zubettgehen fällt aus'], romance: ['Taschentücher ausverkauft', 'Stadt schluchzt im Chor'], horror: ['Keiner geht mehr in den Keller', 'Nachtlichter ausverkauft'],
  };
  const c: [boolean, number, string[], string][] = [
    [!e.shows, 9, ['Testbild verzückt Kunstkritiker', 'Stille auf allen Bildschirmen', `${me} sendet: nichts`], 'Ein ganzer Abend ohne Programm. Mutig.'],
    [e.shows > 0 && e.dark >= 90, 6, ['Testbild bekommt eigene Fanpost', 'Zuschauer starren ins Leere', 'Das große Flimmern'], `${e.dark} Minuten lang lief bei ${me} nur das Testbild.`],
    [e.failed >= 2, 6, ['Werbekunden flüchten', 'Spots ins Leere gesendet', 'Reklame ohne Publikum'], `${e.failed} Werbespots blieben unbezahlt.`],
    [e.gap >= 1.5, 6, [`${me} fegt die Straßen leer`, `Nur noch ${me}!`, `${foe} schaut in die Röhre`], `Die Konkurrenz sprach von „ungünstigem Wetter“.`],
    [e.gap <= 0.5 && e.shows > 0, 5, [`${foe} hängt alle ab`, `${me} sucht sein Publikum`, `Wo sind die Zuschauer hin?`], `Die meisten Fernseher zeigten ${foe}.`],
    [Math.abs(e.gap - 1) < 0.05, 7, ['Fotofinish im Quotenduell', 'Stadt kann sich nicht entscheiden', 'Unentschieden, fast'], `${me} und ${foe} trennten nur wenige Haushalte.`],
    [e.win && s.stats.wins >= 3, 5, [`${me} nicht zu stoppen`, 'Schon wieder die Nummer eins', 'Siegesserie geht weiter'], `${s.stats.wins} Abende in Folge ganz vorn.`],
    [s.goal.state === 'done', 2, [`${me} liefert`, 'Ziel erreicht, Kuchen im Foyer'], `Das Tagesziel brachte ${euro(s.goal.reward)} Prämie.`],
    [e.late >= 45, 4, ['Nachteulen feiern Überlänge', 'Stadt verschläft den Wecker'], `Sendeschluss war erst um ${S.clock(s.minute)} Uhr.`],
    [e.spots >= 9, 4, ['Reklame, Reklame, Reklame', 'Zwischen der Werbung lief ein Film'], `${e.spots} Spots an einem Abend, wir haben mitgezählt.`],
    [e.best?.k === 'n', 6, ['Nachrichten schlagen jeden Film', 'Alle wollen es genau wissen'], 'Die Redaktion bittet um größere Kaffeetassen.'],
    [(e.me.habit?.streak ?? 0) >= 4 && !!e.news, 3, ['Stadt stellt Uhren nach den Nachrichten', 'Pünktlich wie ein Glockenschlag'], `Seit ${e.me.habit?.streak} Tagen zur gleichen Zeit.`],
    [!!genre && S.average(e.best) >= 280, 5, genre ? byGenre[genre] : [], title ? `Schuld war „${title.length > 34 ? title.slice(0, 33) + '...' : title}“.` : ''],
    [e.win, 1, [`${me} schlägt ${foe}`, `Punktsieg für ${me}`, `Gute Laune bei ${me}`], 'Im Funkhaus wurde kurz geklatscht.'],
    [!e.win && e.shows > 0, 1, [`Die Stadt schaut ${foe}`, `${foe} hat die Nase vorn`, `Lange Gesichter bei ${me}`], 'Morgen ist auch noch ein Sendetag.'],
  ];
  const fit = c.filter(q => q[0]).map(q => ({ w: q[1], sub: q[3], heads: q[2].filter(h => h !== before) })).filter(q => q.heads.length), sum = fit.reduce((n, q) => n + q.w, 0); let r = S.dice(s, 'schlagzeile', s.day)() * sum;
  const hit = fit.find(q => (r -= q.w) < 0) ?? fit[fit.length - 1]; return { head: pickOne(s, hit.heads, 'kopf', s.day), sub: hit.sub };
}

/** Greeting to suit yesterday, the bank balance and the time of day */
export function greeting(s: S.State, room: string): string {
  const me = s.stations[0], y = s.last, poor = me.cash < 40_000, rich = me.cash > 600_000, out: string[] = [], add = (ok: unknown, ...t: string[]) => { if (ok) out.push(...t); };
  if (room === 'exchange') {
    add(s.day === 1, 'Rollo Spulmann, Filme aller Art! Aber fix, die Konkurrenz kommt gegen 13 und 16 Uhr.');
    add(s.day > 1 && s.minute < 780, 'Du bist früh dran! Die Konkurrenz schläft noch.', 'Frische Ware! Das Klebeband ist noch warm.', 'Schnell, bevor die anderen kommen!');
    add(s.minute >= 960, 'Viel ist nicht mehr da, aber alles mit Liebe.', 'Reste sind auch Filme!'); add(poor, 'Oh, dünner Geldbeutel? Unten links wird es billiger.', 'Ich nehme auch gebrauchte Kassetten.'); add(rich, 'Mein Lieblingskunde! Darf es etwas Teures sein?');
    add(s.market.length < 5, 'Das Regal ist fast leer. Morgen kommt Nachschub.', 'Leergekauft! Ich verkaufe dir gern das Regal.', 'Nur noch Staub, und der ist unverkäuflich.'); add(s.day > 1, 'Rollo Spulmann, immer eine Rolle voraus!', 'Anfassen erlaubt, Knicken verboten.', 'Was darf es sein, Drama oder Dackel?');
  } else if (room === 'ads') {
    add(s.day === 1, 'Dita Knapp, Werbung. Quote gegen Geld. Keine Quote, kein Geld.'); add(y && y.failed >= 2, `Gestern ${y?.failed} geplatzte Spots. Soll ich das einrahmen?`, 'Die Kunden haben angerufen. Leise war es nicht.');
    add(y && y.paid >= 5, `${y?.paid} bezahlte Spots gestern. Du darfst dich setzen.`, 'Die Kunden schwärmen. Ich bin fast gerührt.'); add(me.contracts.some(c => c.due === s.day), 'Heute läuft ein Vertrag aus. Nur so als Hinweis.');
    add(s.offers.some(o => o.night) && !me.contracts.some(c => c.night), 'Blaue Zettel: Nachtkunden. Kleine Quote, etwas weniger Geld, ab 22 Uhr.', 'Nachtkunden. Wollen erst ab 22 Uhr. Ich nicht.');
    add(me.contracts.length >= S.MAX_CONTRACTS, 'Vier Verträge? Mehr passt nicht in meine Mappe.'); add(!me.contracts.length && s.day > 1, 'Kein einziger Vertrag? Mutig. Oder pleite.'); add(s.day > 1, 'Kurz und knapp: Was willst du unterschreiben?', 'Kaffee ist alle, Verträge sind da.', 'Lies das Kleingedruckte. Ich habe es selbst verkleinert.');
  } else if (room === 'newsroom') {
    add(s.day === 1, 'Ida Eilig, Redaktion! 15 Minuten, gute Mischung, das Stärkste zuerst. Los, los!'); add((me.habit?.streak ?? 0) >= 3, `${me.habit?.streak} Tage zur gleichen Zeit! Die Leute stellen ihre Uhr nach uns.`);
    add(S.newsUsed(s, me) === S.NEWS_LEN, 'Randvoll! So gefällt mir das.', '15 Minuten! Ich könnte platzen, vor Freude.'); add(s.minute > 1140, 'Um diese Zeit noch Neues? Immer her damit!'); add(S.ticker(s).some(r => r.power > 85), 'Da ist ein Knaller im Ticker! Siehst du ihn?', 'Da ist was Großes drin, ich rieche es!');
    add(s.day > 1, 'Schnell, der Ticker tickt!', 'Keine Zeit für Hallo. Hallo!', 'Alte Meldungen sind wie altes Brot. Greif zu den frischen.', 'Ich habe drei Telefone und nur zwei Ohren.');
  } else if (room === 'lab') {
    const on = !!me.now; add(on, 'Die Messgeräte glühen! Sehen Sie selbst.', 'Pst, ich zähle! 211, 212, 213 ...'); add(!on && s.day === 1, 'Prozent mein Name, Doktor Prozent. Hier wird gezählt, wer zuschaut.');
    add(!on && y?.win, 'Gestern lagen Sie vorn. Statistisch gesehen erfreulich!', 'Platz eins! Ich habe dreimal nachgerechnet.'); add(!on && y && !y.win, 'Gestern war kein guter Tag. Sagen die Zahlen, nicht ich.', 'Drehen wir die Kurve um, sieht sie gut aus.'); add(!on && s.day > 1, 'Ab 18 Uhr wird gemessen. Bis dahin poliere ich Nullen.', 'Neun von zehn Zuschauern sind Zuschauer.', 'Kennen Sie schon mein Merkblatt?');
  } else if (room === 'canteen') out.push('Eintopf ist aus. Gerüchte hab ich noch.', 'Setz dich! Der Pudding wackelt vor Neuigkeiten.', 'Ich koche nur, ich lausche nie. Fast nie.', 'Heute frisch: Kartoffelsalat und Klatsch.', 'Wer hier isst, erfährt mehr als in den Nachrichten.');
  else if (room === 'foyer') { add(s.day === 1, 'Guten Tag! Neu hier? Am Anschlag steht, wie der Hase läuft.'); add(y?.win, 'Meine Schwester hat gestern Sie geschaut!'); add(y && !y.win, 'Kopf hoch! Der Hausmeister schaut noch zu.'); add(s.day > 1, 'Füße abtreten, bitte!', 'Post war da. Nur Rechnungen.', 'Der Aufzug hat heute gute Laune.', 'Schlüssel Nummer drei fehlt schon wieder.'); }
  else if (room === 'roof') { add(me.build, 'Wir schrauben schon! Morgen früh ist alles fertig.'); add(!me.build && s.day === 1, 'Toni Kabel, Technik! Was soll ich ausbauen? Ein Auftrag am Tag, fertig bis morgen.'); add(!me.build && S.UPGRADE_IDS.every(id => me.up[id] >= 3), 'Alles ausgebaut! Jetzt poliere ich nur noch.'); add(!me.build && poor, 'Ohne Geld kein Kabel. Tut mir leid.'); add(!me.build && s.day > 1, 'Schöne Aussicht, was? Und so viel Platz für Technik!', 'Mein Schraubenschlüssel langweilt sich.', 'Bei Wind singt der Mast. Falsch, aber laut.'); }
  return out.length ? pickOne(s, out, room, s.day, Math.floor(s.minute / 60)) : '';
}

/** Replies to what you have just done */
export const REPLIES = {
  bought: ['Gute Wahl! Liegt schon im Programmbüro.', 'Eingepackt! Wartet im Programmbüro.', 'Verkauft! Die Kassette ist schon oben.'],
  sold: ['Abgemacht, das Geld ist auf deinem Konto.', 'Hand drauf! Das Geld ist unterwegs.', 'Danke! Ich finde schon einen Dummen.'],
  unsign: ['Zerrissen. Nie passiert.', 'Gut. Hängt wieder.', 'Kalte Füße? Kommt vor.'],
  toSell: ['Zeig mal, was du loswerden willst.', 'Ausmisten? Ich hole die Lupe.', 'Na, was drückt im Regal?'],
  toBuy: ['Zurück zur Neuware!', 'Jetzt aber wieder die guten Sachen!', 'So, und nun wird eingekauft.'],
  scoop: ['Das ist ein Knaller! Ab in die Sendung.', 'Ha! Das wird Stadtgespräch!'],
  report: ['Nehmen wir.', 'Passt, wackelt, ist gekauft.'],
  stale: ['Ganz schön alt, aber bitte.', 'Neu ist anders, aber gut.'],
  out: ['Raus damit!', 'Ab in den Papierkorb!'],
  lead: ['Damit machen wir auf! Gutes Näschen.', 'Neuer Aufmacher! Ich schreibe die Schlagzeile um.'],
  evening: ['Zahlen lügen nie. Fast nie.', 'Schauen wir, wer geschaut hat!'],
  upgrade: ['Wird gemacht! Morgen früh läuft alles.', 'Schon am Schrauben! Bis morgen steht es.'],
};
const said = new Map<string, string>();
/** A suitable reply, never the same one twice in a row */
export function reply(s: S.State, key: keyof typeof REPLIES): string { const t = pickOne(s, REPLIES[key].filter(q => q !== said.get(key)), 'antwort', key, s.day, s.minute); said.set(key, t); return t; }
/** Sublines on the title screen */
export const TAGLINES = ['Eine Stadt. Ein Aufzug. Und Quote, Quote, Quote.', 'Sechs Stunden Programm. Und alle schauen zu.', 'Bitte bleiben Sie dran. Bitte!', 'Wer umschaltet, verpasst was.'];

const VISITS: Record<string, string[]> = {
  foyer: ['Schöne Schlüssel.', 'Wir kommen wieder.', 'Ist die Klingel echt?', 'Nett habt ihr es hier. Noch.'],
  canteen: ['Ist der Eintopf von heute?', 'Mmh, Pudding.', 'Bei uns gibt es nur Kekse.', 'Einmal Klatsch, bitte.'],
  lab: ['Ist die Kurve da unsere?', 'Nur mal schauen!', 'So viele Knöpfe.', 'Zählt ihr auch mich?'],
  newsroom: ['Ich war nie hier.', 'Schreibt ihr das etwa auf?', 'Gibt es was Neues?', 'Nicht zitieren!'],
};
/** Where a buyer strolls after errand n and what they say there. Purely visual, fixed per start code and day. */
export function detour(s: S.State, rival: number, n: number): { room: string; line: string } {
  const tusch = S.slotOf(s.stations[rival + 1]) === 1, r = S.dice(s, 'abstecher', s.day, S.slotOf(s.stations[rival + 1]), n);
  const list = n === 0 ? (tusch ? ['foyer', 'canteen'] : ['canteen', 'canteen', 'foyer']) : n === 1 ? ['canteen'] : tusch ? ['lab', 'lab', 'newsroom', 'canteen'] : ['canteen', 'canteen', 'newsroom', 'lab'];
  const room = list[Math.floor(r() * list.length)]; return { room, line: VISITS[room][Math.floor(r() * VISITS[room].length)] };
}

const GOSSIP = [
  'Schlau wird man im Quotenlabor. Der Doktor hat ein Merkblatt über die Zuschauer.', 'Kinder hocken um 18 Uhr vorm Fernseher. Um 21 Uhr schlafen die.', 'Nach 22 Uhr wollen die jungen Leute Grusel. Versteh einer die Jugend.', 'Ein starker Film zieht die nächste Sendung mit. Alte Fernsehregel!',
  'Toni war gestern mit Schraubenschlüssel im Aufzug. Seitdem fährt er leiser.', 'Rollo schläft zwischen den Kassetten. Sagt Rollo.', 'Dita lächelt nur bei fünfstelligen Beträgen.', 'Ida hat neulich eine Meldung über sich selbst gebracht.', 'Der Portier zählt die Schlüssel. Jede Nacht einer weniger.',
  'Drei Spots am Stück, und meine Frau schaltet um. Jedes Mal.', 'Eine neue Folge ist wie frisches Brot. Zwei am Abend, und keiner hat mehr Hunger.', 'Eine frisch gezeigte Kassette braucht Ruhe. Wie mein Teig.', 'Nachrichten immer zur gleichen Zeit! Meine Mutter schwört darauf.', 'Doktor Prozent zählt sogar die Erbsen im Eintopf.',
  'Im dritten Stock spukt es. Oder jemand macht Überstunden.', 'Wer jeden Abend dasselbe sendet, den durchschauen die anderen.', 'Das Sofa in deinem Büro? Da schläft mittags die halbe Belegschaft.', 'Der Eintopf von gestern ist der Star von heute.',
];
/** What the canteen talks about today: first solid news about the rivals, then gossip */
export function rumours(s: S.State): string[] {
  const out: string[] = [];
  s.stations.slice(1).forEach((r, i) => {
    const say = (id: string, ...t: string[]) => out.push(pickOne(s, t, 'geruecht', id, i, s.day)), re = S.reaction(s, i + 1), w = S.aiWant(s, i + 1), n = s.errands[i], big = S.planOf(r, s.day).find(x => x.k === 'p' && S.endOf(x) > 1200), g = re && S.GENRES[re.genre].name;
    if (re && s.minute < 1200) { if (re.kind === 'dodge') say('re', `${r.name} hat genug von deinem Genre ${g}. Heute wollen sie lieber die Gruppe ${S.GROUPS[re.group].name} holen.`, `Bei ${r.name} heißt es: Finger weg von ${g}! Sie zielen heute auf die Gruppe ${S.GROUPS[re.group].name}.`); else { const at = S.clock(Math.max(1140, re.at - 10)); say('re', `${r.name} will dir heute das Genre ${g} streitig machen, und zwar schon ab ${at}!`, `Vorsicht! ${r.name} plant ${g} gegen dich. Start ${at}, hab ich gehört.`); } }
    if (n < 3 && w !== undefined) { const t = S.PROGRAMMES[w].title, at = n < 1 ? '13' : '16'; say('kauf', `${r.name} schwärmt von „${t}“. Der Einkauf kommt gegen ${at} Uhr!`, `„${t}“ steht bei ${r.name} ganz oben auf dem Zettel. Gegen ${at} Uhr kaufen sie.`, `Pst! ${r.name} will „${t}“. Wenn du vor ${at} Uhr da bist ...`); }
    if (s.minute >= 1070 && s.minute < 1200 && big) { const t = S.PROGRAMMES[big.id].title; say('film', `Um Punkt ${S.clock(big.at)} startet bei ${r.name} „${t}“. Wer früher anfängt, hat die Leute schon!`, `${r.name} bringt heute „${t}“, Beginn ${S.clock(big.at)}. Stand auf einer Serviette.`); }
    if (r.build) say('bau', `${r.name} lässt gerade bauen: ${S.UPGRADES[r.build].name}. Hab ich vom Elektriker.`, `Bei ${r.name} wird gebohrt. Es geht um: ${S.UPGRADES[r.build].name}.`);
    say('geld', `${r.name} hat ${euro(r.cash)} auf dem Konto, sagt die Putzkolonne.`, `Kontostand bei ${r.name}: ${euro(r.cash)}. Der Zettel lag im Müll.`);
  });
  const talk = S.cityOf(s).talk; out.push(talk[(s.day - 1) % talk.length]); // one tip about the city per day
  const r = S.dice(s, 'klatsch', s.day), pool = [...GOSSIP]; for (let i = 0; i < 5; i++) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out;
}
/** Comment when looking at a film */
export function opinion(s: S.State, id: number, sell: boolean): string {
  const q = S.PROGRAMMES[id].quality; if (sell) return pickOne(s, ['Gebraucht nehme ich das. Je frischer, desto mehr zahl ich.', 'Na, die hat schon Abende gesehen.', 'Ich mache dir einen ehrlichen Preis. Ehrlich!'], 'ankauf', id);
  return pickOne(s, q > 75 ? ['Ein Juwel! Das wollen alle sehen.', 'Davon träumt die Konkurrenz.', 'Teuer, aber jeden Knopf wert!'] : q > 50 ? ['Solide Ware, kann man senden.', 'Damit machst du nichts falsch.', 'Ein ehrlicher Film für einen ehrlichen Abend.'] : ['Naja. Billig ist es ja.', 'Das Plakat ist besser als der Film.', 'Meine Tante mag ihn. Nur meine Tante.'], 'film', id);
}
export const all = { GOSSIP };
