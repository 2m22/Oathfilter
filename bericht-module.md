# Prüfung der eingebauten Module (`js/modules.js`)

Geprüft: alle **43 eingebauten Module** in `BUILTIN` (`js/modules.js:252-313`), `js/module-ui.js`, `js/presets.js`, `tests/run.mjs`. Ashen Bases / Gnome-made-Block ist ausgenommen (nur als Befund bei Verdeckung genannt).

## 1. Bewertung aller 43 eingebauten Module

### Armour bases (`arm-*`)
| ID | Urteil | Begründung |
|---|---|---|
| `arm-t1-all` | behalten | Nützliches Komplettpaket für die höchsten Rüstungs-Bases (iLvl 82); wird sauber per `splitRule` auf 2 Regeln à 12 Bases aufgeteilt. |
| `arm-t2-all` | behalten | Sinnvoll für den Übergang ins Endgame (iLvl 68); wird sauber auf 2 Regeln aufgeteilt. |
| `arm-t12-all` | ändern | Doppelte Überschneidung mit `arm-t1-all` + `arm-t2-all` (4 Regeln); Hinweis in `desc` ergänzen oder durch Einzelmodule ersetzen. |
| `arm-t1-chest` | behalten | Gezieltes Highlight für Body-Armour-T1-Bases (1 Regel, 6 Bases). |
| `arm-t1-helm` | behalten | Gezieltes Highlight für Helm-T1-Bases (1 Regel, 6 Bases). |
| `arm-t1-gloves` | behalten | Gezieltes Highlight für Gloves-T1-Bases (1 Regel, 6 Bases). |
| `arm-t1-boots` | behalten | Gezieltes Highlight für Boots-T1-Bases (1 Regel, 6 Bases). |
| `arm-t1-plate` | behalten | Sinnvoll für reine Armour-Builds (1 Regel, 4 Bases). |
| `arm-t1-leather` | behalten | Sinnvoll für reine Evasion-Builds (1 Regel, 4 Bases). |
| `arm-t1-silk` | behalten | Sinnvoll für reine Energy-Shield-Builds (1 Regel, 4 Bases). |
| `arm-t1-brigandine` | behalten | Sinnvoll für Armour/Evasion-Builds (1 Regel, 4 Bases). |
| `arm-t1-chain` | behalten | Sinnvoll für Armour/ES-Builds (1 Regel, 4 Bases). |
| `arm-t1-ritual` | behalten | Sinnvoll für Evasion/ES-Builds (1 Regel, 4 Bases). |

### Defence types (`def-*`)
| ID | Urteil | Begründung |
|---|---|---|
| `def-plate` | behalten | Filtert alle Rare-Armour-Teile über `d=1` statt nur T1-Bases; sinnvolle Ergänzung zu `arm-t1-plate`. |
| `def-leather` | behalten | Filtert Rare-Evasion-Teile über `d=2`; andere Zielgruppe als `arm-t1-leather`. |
| `def-silk` | behalten | Filtert Rare-ES-Teile über `d=3`; andere Zielgruppe als `arm-t1-silk`. |
| `def-brigandine` | behalten | Filtert Rare-Armour/Evasion-Teile über `d=4`. |
| `def-chain` | behalten | Filtert Rare-Armour/ES-Teile über `d=5`. |
| `def-ritual` | behalten | Filtert Rare-Evasion/ES-Teile über `d=6`. |

### Chase & Reds
| ID | Urteil | Begründung |
|---|---|---|
| `chase-beam` | zusammenlegen | Überschneidet sich komplett mit `chase-gold` (beide `rarity:5, action:3, sound:1, r:2`, nur `colour` 5 vs. 4 unterschiedlich). |
| `chase-gold` | zusammenlegen | Identische Match-Bedingung wie `chase-beam`; eine Variante genügt oder als Auswahl. |
| `chase-p87` | entfernen | Patch-87-Spezialmodul für 2 konkrete Reds (`u200_shard_of_the_fourth_spark`, `u200_mardoths_last_pebble`); `chase-beam`/`chase-gold` nutzen `r:2` und decken alle Chase-Reds dynamisch ab. |
| `red-all` | behalten | Sinnvolles Fallback-Highlight für alle Nicht-Chase-Reds (`r:1`); `pos:"end"` passt nur, solange kein Hide/Sell darüber alles wegfängt (Uniques werden im Spiel aber nie versteckt). |

### Caster & affixes
| ID | Urteil | Begründung |
|---|---|---|
| `caster-hide-attack` | ändern | Nützliche Idee (Keep Spell + Hide Attack-Flat), aber die 2. Regel (`action:0` auf `rarity:4`) kann Rare-Items mit gemischten oder Ashen-/Gnome-made-Bases verstecken; Warnhinweis in `desc` ergänzen. |
| `caster-cold` | behalten | Sinnvolles Element-Highlight für Cold-Caster. |
| `caster-fire` | behalten | Sinnvolles Element-Highlight für Fire-Caster; `x2` ist leer, wird aber per `.filter(Boolean)` abgefangen. |
| `caster-lightning` | behalten | Sinnvolles Element-Highlight für Lightning-Caster. |
| `focus-t1-prefix` | behalten | Klare Endgame-Regel (`t:1, k:1, n:2`). |
| `focus-t1-suffix` | behalten | Klare Endgame-Regel (`t:1, k:2, n:2`). |
| `focus-high-tier` | behalten | Klare Endgame-Regel (`t:2, n:3`, Beam). |
| `bow-lines` | behalten | Deckt Bögen und Köcher mit passenden Attack-Affixen ab. |
| `melee-lines` | behalten | Sinnvolles Gegenstück für Nahkampfwaffen (`type:1`). |

### Runes & quivers
| ID | Urteil | Begründung |
|---|---|---|
| `runes-dwarven-hl` | zusammenlegen | Überschneidet sich komplett mit `runes-dwarven-beam` (beide `type:33, action:2/3, colour:4`); ein Modul genügt. |
| `runes-dwarven-beam` | zusammenlegen | Bevorzugte Variante (Beam + Soft-Sound) oder mit `runes-dwarven-hl` zusammenlegen. |
| `quiver-rare` | ändern | Überschneidet sich mit der Quiver-Regel in `bow-lines`; nützlich nur als generelles Rare-Quiver-Fallback unterhalb von `bow-lines`. |
| `quiver-hide-nm` | behalten | Sinnvolles Cleanup für Normal/Magic-Quiver (`pos:"end"`). |

### Gems
| ID | Urteil | Begründung |
|---|---|---|
| `gems-hide` | behalten | Klare, regelkonforme Gem-Regel (`type:17, rarity:0, action:0`). |
| `gems-sell` | behalten | Klare Gem-Sell-Regel mit aktiver Sell-Warnung (`sellCaution`). |

### Cleanup (`trash-*`)
| ID | Urteil | Begründung |
|---|---|---|
| `trash-normal` | behalten | Saubere Leicht-Stufe mit `KEEP()`-Schutz (Core-touched, Rune bases, Truesworn). |
| `trash-nm` | behalten | Standard-Stufe für Normal+Magic mit `KEEP()`-Schutz. |
| `trash-leveling` | behalten | Sinnvoll fürs Leveln (Normal+Magic unter iLvl 40). |
| `trash-mid` | behalten | Sinnvoll fürs Mapping (zusätzlich Rare unter iLvl 60). |
| `trash-endgame` | behalten | Strenge Endgame-Stufe (zusätzlich Rare unter iLvl 75). |

**Lücken:** Ein reines `attack-hide-spell`-Gegenstück zu `caster-hide-attack` fehlt nicht zwingend; bei Bedarf später ergänzbar. Kein zwingender Neubedarf.

## 2. Doppelungen und Überschneidungen
- **`chase-beam` vs. `chase-gold` vs. `chase-p87`:** `chase-beam` und `chase-gold` haben identische Match-Bedingungen (`rarity:5, r:2`); `covers()` erkennt `chase-beam` über `chase-gold` als volle Verdeckung. `chase-p87` nennt zwei Chase-Reds einzeln, die durch `r:2` bereits mit abgedeckt sind (falls sie im Spiel das Chase-Flag haben — siehe Abschnitt 5).
- **`runes-dwarven-hl` vs. `runes-dwarven-beam`:** Beide matchen exakt `type:33`; die obere Regel verdeckt die untere vollständig.
- **`arm-*` vs. `def-*`:** Keine direkte Doppelung: `arm-*` filtert über konkrete `b`-Listen (T1/T2-Bases, alle Rarity-Stufen), `def-*` filtert über `d=` nur **Rare** Armour (`type:2, rarity:4`). `covers()` meldet hier nichts wegen `NEWKEYS=["d",...]`.
- **`trash-nm` vs. `trash-mid` vs. `trash-endgame`:** Gewollte Stufenfolge (`KEEP()` + Normal/Magic, + Rare <60, + Rare <75). Gemeinsam eingefügt verdecken sich die identischen `KEEP()`- und Normal/Magic-Regeln gegenseitig.
- **`quiver-rare` vs. `bow-lines`:** `quiver-rare` (`type:34, rarity:4`, ohne Affix-Filter) ist breiter als die Quiver-Regel in `bow-lines` (`type:34, rarity:4` mit `a=`). Wird `quiver-rare` oben (`pos:"top"`) vor `bow-lines` eingefügt, verdeckt es die Quiver-Regel in `bow-lines`.

## 3. Regelprüfung, Position (`pos`) und Ashen-/Gnome-made-Befund
- **Name/Beschreibung vs. Regeln:** Alle Module tun grundsätzlich, was Name und Beschreibung sagen. Auffälligkeit: `red-all` hat `pos:"end"`; `quiver-rare` hat `pos:"top"` und verdeckt dadurch `bow-lines`-Quiver.
- **`covers()`:** Bei `arm-*` + `def-*` keine Meldung, weil `d` in `NEWKEYS` liegt (`js/modules.js:41`). Bei `chase-beam` + `chase-gold` und `runes-dwarven-hl` + `runes-dwarven-beam` greift `covers()` korrekt.
- **Ashen-/Gnome-made-Befund (nur Hinweis):** Die `trash-*`-Module verstecken `type:0` (Normal/Magic, bei `trash-mid`/`trash-endgame` auch Rare <60/<75) **ohne** `b`-Ausschluss. Liegen sie **über** dem Ashen-/Gnome-made-Block, werden entsprechende Ashen- und Gnome-made-Drops versteckt (`rulesIssues` in `js/presets.js` meldet das als `ga-below-hide`). Auch `caster-hide-attack` (Regel 2: `action:0, rarity:4`) kann Rare Ashen-/Gnome-made-Drops mit Attack-Flat-Affix verstecken.

## 4. Vorschläge (nummeriert) und betroffene Stellen
1. **`chase-beam` und `chase-gold` zusammenlegen** (eine behalten, z. B. `chase-beam`, oder Farbe wählbar machen).
   - Betroffen: `js/modules.js`. Gespeicherte Nutzerfilter/Custom-Module nutzen keine Builtin-IDs → nicht betroffen.
2. **`chase-p87` entfernen** (sofern die beiden Reds im Spiel das Chase-Flag `r:2` tragen).
   - Betroffen: `js/modules.js`. Keine Referenzen in `js/app.js`, `index.html`, `tests/ui-smoke.mjs` gefunden.
3. **`runes-dwarven-hl` und `runes-dwarven-beam` zusammenlegen** (z. B. `runes-dwarven-beam` behalten).
   - Betroffen: `js/modules.js`. Keine Referenzen außerhalb von `js/modules.js` gefunden.
4. **`quiver-rare` auf `pos:"end"` (oder Hinweis in `desc`) setzen**, damit es die Quiver-Regel in `bow-lines` nicht verdeckt.
   - Betroffen: `js/modules.js`.
5. **In `arm-t12-all` und `caster-hide-attack` den Beschreibungstext (`desc`) schärfen** (Hinweis auf Überschneidung bzw. mögliche Verdeckung von Rare-Bases).
   - Betroffen: `js/modules.js` (keine `lang/*.json`-Keys für Builtin-`desc` nötig, solange diese nur englisch in `modules.js` stehen).

Keine der obigen Änderungen berührt gespeicherte Nutzerdaten, `js/app.js`, `index.html`, `lang/*.json` oder `tests/ui-smoke.mjs`. `tests/run.mjs` prüft `BUILTIN.length >= 30` (aktuell 43 → nach 3 Entfernungen 40, weiter erfüllt).

## 5. Unklar / nicht getestet
- Ob `u200_shard_of_the_fourth_spark` und `u200_mardoths_last_pebble` im Spiel tatsächlich das Chase-Flag (`r:2`) haben (unverifiziert, nicht aus Spieldaten geprüft).
- `node tests/run.mjs` und `node tests/ui-smoke.mjs` wurden nicht ausgeführt, da kein Code geändert wurde.
