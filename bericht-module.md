# Prüfung der eingebauten Module

Stand: 28.12.2026, `test` einschließlich 00b7161. Eingebaut sind 45 Module (`js/modules.js:252-315`). Bewertet: 43 Module mit zusammen 67 Regeln. Die zwei neuen Ashen-Module sind auftragsgemäß ausgenommen. Kein Code geändert.
Methode: Regeln erzeugt, gegen die eingebauten Spieldaten und die Match-Logik der Seite laufen lassen, `covers()` für alle Modulpaare in beiden Reihenfolgen gemessen. „Matcht“ heißt hier immer: laut Logik der Seite, nicht im Spiel geprüft.

Diese Fassung ersetzt die erste (Antigravity). Dort war falsch: `chase-p87`, `runes-dwarven-hl` und `quiver-rare` kommen sehr wohl in den Tests vor; `quiver-rare` auf `pos:"end"` wäre schädlich; dass alle Module tun, was sie sagen, stimmt nicht.

## Das Wichtigste

1. **Chase-Module verfehlen Chase-Idols.** Typ „Any gear“ matcht keine Idols. 19 der 165 Chase-Einträge (13 Namen) sitzen auf Idol-Basen und bekommen keinen Beam.
2. **`chase-p87` matcht nie.** Beide genannten Reds sind Idols. Der Test merkt es nicht, weil er sie als Amulett nachbaut (`tests/run.mjs:369-372`).
3. **Die empfohlene Position (`pos`) wird nirgends benutzt.** `js/module-ui.js` liest sie nicht und zeigt sie nicht an. Der Einfügepunkt steht anfangs auf „Ende“, also landen auch „top“-Module unter vorhandenen Hide-Regeln.
4. **`trash-leveling` beschreibt das Gegenteil:** Es versteckt Normal/Magic unter Level 40, der Text sagt „early gear stays visible“.

## 1. Bewertung

### Armour bases
| ID | Urteil | Begründung |
|---|---|---|
| `arm-t1-all` | behalten | Alle 24 T1-Bases in 2 Regeln, klarer Nutzen im Endgame. |
| `arm-t2-all` | behalten | Alle 24 T2-Bases (Level 68), sinnvoll für den Übergang. |
| `arm-t12-all` | entfernen | Gleiche Bases, Farbe und Regelzahl (4) wie `arm-t1-all` + `arm-t2-all` zusammen. |
| `arm-t1-chest` | behalten | Gezielte Auswahl eines Slots mit 1 Regel. |
| `arm-t1-helm` | behalten | Wie oben, für Helme. |
| `arm-t1-gloves` | behalten | Wie oben, für Handschuhe. |
| `arm-t1-boots` | behalten | Wie oben, für Stiefel. |
| `arm-t1-plate` | behalten | Gezielte Auswahl einer Verteidigungsart (Armour) mit 1 Regel. |
| `arm-t1-leather` | behalten | Wie oben, für Evasion. |
| `arm-t1-silk` | behalten | Wie oben, für Energy Shield. |
| `arm-t1-brigandine` | behalten | Wie oben, für Armour + Evasion. |
| `arm-t1-chain` | behalten | Wie oben, für Armour + Energy Shield. |
| `arm-t1-ritual` | behalten | Wie oben, für Evasion + Energy Shield. |

### Ashen bases
| ID | Urteil | Begründung |
|---|---|---|
| `ashen-hl` | ausgenommen | Laut Auftrag nicht bewertet. |
| `ashen-beam` | ausgenommen | Laut Auftrag nicht bewertet. |

### Defence types
| ID | Urteil | Begründung |
|---|---|---|
| `def-plate` | behalten | Alle Rare-Rüstungen der Art, unabhängig von der Base-Stufe; andere Aufgabe als `arm-t1-plate`. |
| `def-leather` | behalten | Wie oben, für Evasion. |
| `def-silk` | behalten | Wie oben, für Energy Shield. |
| `def-brigandine` | behalten | Wie oben, für Armour + Evasion. |
| `def-chain` | behalten | Wie oben, für Armour + Energy Shield. |
| `def-ritual` | behalten | Wie oben, für Evasion + Energy Shield. |

### Chase
| ID | Urteil | Begründung |
|---|---|---|
| `chase-beam` | ändern | Wichtigstes Modul, verspricht aber „every Chase red“ und verfehlt Chase-Idols. |
| `chase-gold` | zusammenlegen | Gleiche Bedingung, Aktion und Ton wie `chase-beam`, nur andere Farbe. |
| `chase-p87` | entfernen | Matcht nie; mit korrigiertem `chase-beam` überflüssig, beide Reds tragen in `data/game.json` das Chase-Flag. |
| `red-all` | ändern | Text sagt „not Chase“, die Regel fängt aber auch Chase und verfehlt Idol-Reds. |

### Caster & affixes
| ID | Urteil | Begründung |
|---|---|---|
| `caster-hide-attack` | ändern | Regeln stimmen, aber ganz oben eingefügt versteckt die 2. Regel auch Rares, die tiefere Highlights zeigen sollten. |
| `caster-cold` | behalten | Alle 6 Affixe können laut Daten rollen, klarer Nutzen. |
| `caster-fire` | behalten | Wie oben, für Fire. |
| `caster-lightning` | behalten | Wie oben, für Lightning. |
| `focus-t1-prefix` | behalten | Klare Regel, tut was sie sagt. |
| `focus-t1-suffix` | behalten | Gegenstück für Suffixe. |
| `focus-high-tier` | behalten | Strenger und mit Beam; gehört über die beiden anderen Focus-Module. |
| `bow-lines` | ändern | Nützlich, aber 3 Affix-Einträge können auf dem jeweiligen Item laut Daten nie rollen. |
| `melee-lines` | ändern | Heißt „Melee“, matcht aber alle Waffen, auch Bögen, Stäbe und Zauberstäbe. |

### Runes & quivers
| ID | Urteil | Begründung |
|---|---|---|
| `runes-dwarven-hl` | zusammenlegen | Gleiche Bedingung wie die Beam-Variante, nur ohne Beam und Ton. |
| `runes-dwarven-beam` | zusammenlegen | Als gemeinsames Modul behalten, weil die Runen damit besser auffallen. |
| `quiver-rare` | behalten | Zeigt alle Rare-Köcher; überdeckt zwar die Köcher-Regel aus `bow-lines`, das Ergebnis sieht aber gleich aus. |
| `quiver-hide-nm` | behalten | Sinnvoll, wenn man kein Cleanup-Modul nutzt; sonst doppelt. |

### Gems
| ID | Urteil | Begründung |
|---|---|---|
| `gems-hide` | behalten | Klare Regel im einzigen erlaubten Format. |
| `gems-sell` | behalten | Alternative zu `gems-hide`, mit Verkaufswarnung. |

### Cleanup
| ID | Urteil | Begründung |
|---|---|---|
| `trash-normal` | ändern | Regeln gut; der Text verspricht Truesworn-Schutz, der erst ab Level 75 gilt. |
| `trash-nm` | ändern | Regeln gut, gleicher Textfehler. |
| `trash-leveling` | ändern | Text sagt das Gegenteil der Regel. |
| `trash-mid` | ändern | Regeln gut; der Text verschweigt die drei Schutzregeln. |
| `trash-endgame` | ändern | Wie `trash-mid`. |

**Neue Module:** keine nötig. Die einzige klare Lücke (Chase-Idols) gehört in `chase-beam`.

## 2. Überschneidungen

- **Chase:** `chase-beam` und `chase-gold` verdecken sich gegenseitig vollständig. `red-all` oberhalb verdeckt beide. `covers()` meldet das.
- **Dwarven Runes:** Beide verdecken sich gegenseitig vollständig, die obere gewinnt.
- **`arm-*` untereinander:** `arm-t1-all` verdeckt alle sechs Art-Module (gemeldet) und auch alle vier Slot-Module. Letzteres wird nicht gemeldet, weil sich die Bases auf 2 Regeln verteilen. Harmlos: gleiche Farbe, nur verschwendete Regeln.
- **`arm-*` und `def-*`:** Schnittmenge sind Rare-T1/T2-Rüstungen. Die obere Regel bestimmt die Farbe. Sinnvoll ist `arm-*` über `def-*`. Eine Meldung gibt es nicht.
- **`trash-nm`, `trash-mid`, `trash-endgame`:** Echte Stufen, jede enthält die vorige. Nur eine wählen. Zusammen eingefügt sind 4 von 4 bzw. 4 von 5 Regeln der späteren überflüssig (gemeldet).
- **`quiver-rare` und `bow-lines`:** `quiver-rare` oberhalb verdeckt die Köcher-Regel (gemeldet). Aktion und Farbe sind identisch, der Spieler sieht keinen Unterschied.
- **`melee-lines` und `bow-lines`:** `melee-lines` oberhalb verdeckt die Bogen-Regel (gemeldet), Bögen bekommen dann die Melee-Farbe.
- **`gems-hide` und `gems-sell`:** Schließen sich aus, die obere gewinnt (gemeldet).

## 3. Position und Ashen/Gnome-made

- Die `pos`-Werte sind sinnvoll, bis auf `caster-hide-attack`: Das Paar gehört unter andere Highlights. Wirkung haben die Werte derzeit nicht (siehe Punkt 3 oben).
- **Nur Befund, kein Vorschlag:** Alle fünf `trash-*`-Module verstecken Ashen und Gnome-made, wenn sie über dem Ashen-Block stehen: `trash-normal` Normal, `trash-nm` Normal/Magic, `trash-leveling` Normal/Magic unter 40, `trash-mid` zusätzlich Rare unter 60, `trash-endgame` zusätzlich Rare unter 75. Ohne Ashen-Block im Filter gilt das immer.
- **Nur Befund:** `caster-hide-attack` versteckt über dem Block Rares mit Attack-Flat-Affix. Der Regel-Check meldet das Paar in jeder Lage als Fehler: darüber `ga-below-hide`, darunter `ga-above-tier`.
- **Nur Befund:** `quiver-hide-nm` über dem Block löst `ga-below-hide` aus, obwohl es keine Ashen- oder Gnome-made-Köcher gibt (Fehlalarm).

## 4. Vorschläge

Für alle gilt: Eingebaute Modul-IDs werden nicht gespeichert, eigene Module und Filter speichern nur den Regelcode. Nutzerdaten sind also nie betroffen, bereits eingefügte Regeln bleiben unverändert. Modulnamen und -texte stehen nur englisch in `js/modules.js`, nicht in `lang/*.json`. `js/app.js` und `index.html` sind nirgends betroffen. Der Test verlangt mindestens 30 Module; nach 1, 2, 4 und 5 wären es 41.

1. **`chase-beam`: zweite Regel für Idols ergänzen** (Typ 14, sonst gleich). Kostet 1 Regel mehr.
   Stellen: `js/modules.js`, neuer Testfall mit Idol-Red in `tests/run.mjs`.
2. **`chase-p87` entfernen** (nur zusammen mit 1). ID entfällt.
   Stellen: `js/modules.js` (auch `CHASE_NEW`), `tests/run.mjs:369`, `:372` und `:397`.
3. **`red-all`: Idol-Regel ergänzen, Text berichtigen** (fängt auch Chase, daher unter das Chase-Modul).
   Stellen: `js/modules.js`, neuer Testfall.
4. **`chase-gold` in `chase-beam` aufgehen lassen.** Farbe lässt sich im Editor ändern. ID entfällt.
   Stellen: `js/modules.js`.
5. **`runes-dwarven-hl` in `runes-dwarven-beam` aufgehen lassen**, ein Modul „Dwarven Runes“, und **`arm-t12-all` entfernen**. Zwei IDs entfallen.
   Stellen: `js/modules.js` (auch `t12` in `TIER_IDX`/`TIER_TXT`), `tests/run.mjs:384-385`.
6. **`pos` nutzen:** Empfehlung auf der Karte zeigen, z. B. „Recommended: top“. Alternativ den Einfügepunkt automatisch setzen; das ändert das gewohnte Verhalten.
   Stellen: `js/module-ui.js`, evtl. `css/theme.css`, neuer UI-Text mit `ui3`-Eintrag in allen `lang/*.json`, `tests/ui-smoke.mjs`.
7. **Cleanup-Texte berichtigen:** `trash-leveling` (versteckt unter 40), Truesworn-Schutz erst ab Level 75 bei allen, Schutzregeln bei `trash-mid` und `trash-endgame` nennen.
   Stellen: `js/modules.js`.
8. **`caster-hide-attack`: Text ergänzen**, dass das Paar unter andere Highlights gehört, weil es sonst deren Rares versteckt.
   Stellen: `js/modules.js`.
9. **`melee-lines` umbenennen** in „Weapons: attack affixes“ (einfach). Echte Nahkampf-Beschränkung bräuchte eine Regel pro Waffentyp.
   Stellen: `js/modules.js`.
10. **Wirkungslose Affixe entfernen:** `attack_added_phys` bei Bögen und in `melee-lines`, `crit_multi` und `phys_added_local` bei Köchern. Dazu in den Caster-Modulen der ungenutzte Parameter `x2` (`js/modules.js:285`). Ändert kein Ergebnis, nur Aufräumen.
    Stellen: `js/modules.js`.

Empfohlen zuerst: 1, 2, 3 und 7 (echte Fehler), danach 6.

## 5. Unklar / nicht getestet

- **Nichts wurde im Spiel geprüft.** Dass „Any gear“ keine Idols fängt, stammt aus einem Spieltest mit Idols (Kommentar in `js/rule-match.js`). Ob das auch für **rote** Idols gilt, ist unbestätigt. Davon hängen 1, 2 und 3 ab. Vorher im Spiel testen oder als unbestätigt kennzeichnen.
- Ob `r=2` im Spiel bei Idols genauso wirkt, ist unbestätigt.
- Welche Affixe auf Bögen, Köchern und Waffen rollen (Vorschlag 10), stammt aus den eingebauten Daten, nicht aus Drops.
- Welche Module Spieler tatsächlich nutzen, ist unbekannt; dazu gibt es keine Daten.
- `tests/ui-smoke.mjs` lief nicht: Playwright ist hier nicht installiert. Aussagen zur Oberfläche stammen aus dem Code.
- `tests/run.mjs`: im Arbeitsordner 3867 bestanden, 2 Fehler (Layout von `game.json`, `i18n-glossary.json`). Auf einer Kopie desselben Commits mit LF-Zeilenenden 3869 bestanden, 0 Fehler. Ursache sind also die Windows-Zeilenenden (`core.autocrlf=true`), nicht die Module.
