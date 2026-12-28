# Logikprüfung der JavaScript-Module

Stand: 28.12.2026, Branch `test`, Commit da38278. Kein Code geändert.
„Nachgestellt“ = mit einem Node-Aufruf gegen die echten Module belegt. „Code“ = nur am Code und an den Aufrufern belegt, nicht im Browser ausgeführt. Nichts wurde im Spiel geprüft.
Befunde aus `bericht-module.md` und `bericht-datenpruefung.md` sind nicht wiederholt.

## Hoch

### H1. Regel-Check meldet funktionierende Runen- und Gem-Regeln als verdeckt
- **Stelle:** `js/modules.js:43-50` (`covers`, Zeile 47; außerdem `moreImplies` Zeile 11), `js/modules.js:55-56` (`typeHits`, `typeHolds`).
- **Problem:** `covers()` nimmt an, „Any gear“ decke jeden Typ außer Idols ab. `matches()` fängt mit „Any gear“ aber weder Dwarven Runes (Typ 33) noch Gems noch Runen-Regeln (`rt`). Bei `rt` liefert `moreImplies` sofort „wahr“, wenn die obere Regel keine MORE-Optionen hat.
- **Auswirkung:** Falsche Meldungen „Shadowed“ bzw. „Overridden by rule N“ in der Regelliste, im Regel-Check, in der Modul-Vorschau und in der Easy-Vorschau. Der Regel-Check bietet dazu „Move“ oder „Remove rule“ an. Wer folgt, löscht oder verschiebt eine funktionierende Regel.
- **Vorschlag:** In `covers()` `false` liefern, wenn `b.type` 17 oder 33 ist und `a.type` nicht gleich, oder wenn nur eine der beiden Regeln `rt` hat. `typeHits`/`typeHolds` gleich behandeln. Test dazu.
- **Nachgestellt:** ja. Alle drei Fälle: `covers` = wahr, `matches` = falsch.

### H2. Screenshot-Prüfung ignoriert mehrere MORE-Bedingungen
- **Stelle:** `js/drop-check.js:597-645` (`dcRule`, v. a. 625-643).
- **Problem:** `nb`/`nr` („None of these“), `na`, `d`, `k` und `an` werden nicht ausgewertet. `t`/`n` zählen alle Affixe statt nur die benannten. Bei `nb` ist das Ergebnis genau umgekehrt.
- **Auswirkung:** „Check one item“ (Screenshot oder Text) nennt die falsche Regel und das falsche Ergebnis. Der Item-Builder im selben Bereich nutzt die Engine und antwortet für dasselbe Item anders.
- **Vorschlag:** `dcRule` um diese Schlüssel ergänzen. Nicht Lesbares als „maybe“ werten, nie als „yes“.
- **Nachgestellt:** ja. Für `nb`, `na`, `d`, `k`, `an`: Engine „nein“, Screenshot-Prüfung „ja“.

### H3. Nach geteiltem oder importiertem Filter kopiert „Copy“ im Easy Mode den falschen Filter
- **Stelle:** `js/app.js:1065` (Replace my filter), `js/app.js:627` (Copy), `js/app.js:1396` (Erstbesuch startet im Easy Mode), `js/app.js:707` (Import-Tab), `js/module-ui.js:107` und `287-291` (eigene Module).
- **Problem:** Laden eines Filters schaltet nicht in den Advanced Mode. Im Easy Mode ist der Editor ausgeblendet, und „Copy filter code“ kopiert die Easy-Vorschau statt des geladenen Filters.
- **Auswirkung:** Ein neuer Besucher öffnet einen Share-Link, bestätigt „Replace my filter“, sieht Easy Mode (mit Wizard) und kopiert einen ganz anderen Filter ins Spiel.
- **Vorschlag:** Nach `setFilter` aus Share, Build, Import und Modul `ezMode("adv")` aufrufen.
- **Nachgestellt:** nein (Code). Vor der Umsetzung im Browser bestätigen.

## Mittel

### M1. Ashen-, Gnome-made- und Core-Touched-Basen fehlen in Item-Builder und Screenshot-Leser
- **Stelle:** `js/catalog.js:52-53` (Varianten stehen nicht in `BASES`), `js/testdrop-ui.js:13`, `js/drop-check.js:550`, `js/item-result.js:74`.
- **Problem:** Beide Prüfwege suchen nur in `BASES`. „Ashen Moonlit Bow“ wird als `bow_7` erkannt.
- **Auswirkung:** Regeln mit Ashen- oder Gnome-Basen (Easy-Block, Ashen-Module) lassen sich nicht testen. Die Screenshot-Prüfung sagt „passt nicht“, obwohl die Regel im Spiel laut Seitenlogik griffe.
- **Vorschlag:** An beiden Stellen `BASES` plus `VARIANTS` und `SPECIAL` verwenden.
- **Nachgestellt:** ja (Erkennung `ash_bow_7` → `bow_7`; 0 `ash_`/`gm_` in `BASES`).

### M2. Drop-Test erzeugt nie Gems, Runen oder Dwarven Runes
- **Stelle:** `js/drop-sim.js:74` (Misc-Drops nur ohne `real` und `cls`), `js/app.js:494` und `1490` (immer `real` oder `cls`), `js/app.js:315` (`dwarven_rune` gilt als testbar).
- **Problem:** Die UI ruft `genItem` nie so auf, dass Misc-Items entstehen. Dwarven Runes erzeugt `genItem` gar nicht.
- **Auswirkung:** Gem- und Runen-Regeln zeigen im Drop-Test nie einen Treffer. Die Hinweise „The Drop Test counts it as Sell“ bei Gems sind nicht beobachtbar.
- **Vorschlag:** Quick-Spawn „Gem / Rune“ ergänzen oder klar sagen, dass der Drop-Test sie nicht erzeugt.
- **Nachgestellt:** ja. 60 000 Drops: 0 Gems, 0 Runen, 0 Dwarven Runes.

### M3. Auto-Split ändert die Bedeutung bei „2+ Affixe“
- **Stelle:** `js/modules.js:198` (`splitRule`, `n` fehlt bei `blocked`).
- **Problem:** Eine Regel mit mehr als 6 benannten Affixen und `n=2` wird in 6er-Blöcke geteilt. Paare über die Blockgrenze gehen verloren.
- **Auswirkung:** Betrifft importierte oder geteilte Module und Filter mit überlangen Listen. Ein passendes Item wird nicht mehr hervorgehoben, gemeldet wird nur „was split“.
- **Vorschlag:** Bei `n>1` mit Liste `a` über dem Limit nicht teilen (wie bei `an`).
- **Nachgestellt:** ja. 7 Affixe, `n=2`: vorher Treffer, nachher keiner.

### M4. Build-Import mit 0 Regeln: Filter wird geleert, „Insert“ bricht ab
- **Stelle:** `js/app.js:1064-1072` (`shPreview`), `js/app.js:666` (`rs[0].id`).
- **Problem:** Ein Build ohne Affixe und Uniques ergibt 0 Regeln. Die Vorschau bietet trotzdem „Replace“, „Insert“ und „Save as module“ an.
- **Auswirkung:** „Replace my filter“ leert den Filter (Undo möglich). „Insert“ wirft einen TypeError. „Save as module“ legt ein leeres Modul an.
- **Vorschlag:** Bei 0 Regeln nur den Hinweis und „Close“ zeigen.
- **Nachgestellt:** 0 Regeln ja; Klickfolgen am Code.

### M5. Unlesbarer gespeicherter Filter wird sofort überschrieben
- **Stelle:** `js/app.js:1486-1499` (`init` → `fullRender` → `save`).
- **Problem:** Scheitert `decode`, lädt die Seite das Standard-Preset und speichert es über `oathfilter4`.
- **Auswirkung:** Der beschädigte, eventuell noch rettbare Code ist weg. Undo hilft nicht. Selten.
- **Vorschlag:** Den alten Wert vorher unter einem zweiten Schlüssel sichern.
- **Nachgestellt:** nein (Code).

## Niedrig

| ID | Stelle | Problem und Auswirkung | Vorschlag | Nachgestellt |
|---|---|---|---|---|
| N1 | `js/app.js:600` | Der Schalter „Rule is active“ im Editor aktiviert eine Sell-Regel ohne Caution-Rückfrage. Liste und Organizer fragen. | `setRuleOn` verwenden. | Code |
| N2 | `js/app.js:463`, `170`, `680` | Salvage (Aktion 5, nur aus Importen): Der Drop-Test zeigt „Rule #N undefined“, die Zeile bekommt den Show-Stil. | Fünften Eintrag ergänzen. | Code |
| N3 | `js/drop-check.js:547` | „rule 150“ im Tooltip wird nicht erkannt (nur 1-2 Ziffern, Filter erlaubt 200). | `\d{1,3}`. | ja (99 erkannt, 150 nicht) |
| N4 | `js/app.js:661-663`, `1069` | „Insert into my filter“ prüft das Limit vor dem Auto-Split. Mit überlangen Listen kann der Filter über 200 wachsen. Copy/Share warnen dann. | Erst teilen, dann zählen. | Code (Split 30 Basen → 3 Regeln ja) |
| N5 | `js/app.js:1453`, `js/wizard.js:44` | Die Wizard-Karte meldet „code is copied“, ohne auf `ezCopy` zu warten. Bei blockierter Zwischenablage oder offenem Export-Dialog stimmt das nicht. | Ergebnis abwarten. | Code |
| N6 | `js/app.js:317`, `571` | „List saved in this browser“ erscheint auch, wenn das Speichern fehlschlägt. | `PL.save` Erfolg zurückgeben. | Code |
| N7 | `js/app.js:705` | Übernahme alter lokaler Filter: Passen nicht alle in 50 Module, bleibt der Rest unsichtbar in `oathfilter-saved` und fehlt im Backup (`js/backup.js:5`). | Übrige melden oder ins Backup nehmen. | Code |

## Ungeprüft

- **Idols im Build-Import** (`js/build-import.js:17-21`): Idol-Affixe landen in „Any gear“-Regeln, Idol-Basen in einer Basen-Regel mit Typ „Any gear“, die nie greift. Mit Node belegt (`idol_pebble` → `a=life_large`). Ob der Simulator-Export Idols überhaupt enthält, ist unbekannt; der Demo-Build hat keine.
- **Wizard und Preset-Kopf** (`js/app.js:1453`): Gefragt wird nur bei Preset `-1`. Ein importierter eigener Code mit anderem Kopf würde ohne Rückfrage ersetzt. Ob das Spiel für eigene Filter je etwas anderes als `-1` exportiert, ist unbestätigt.
- **Share-Link-Obergrenze** (`js/app.js:1033`, 60 000 Zeichen): 200 Regeln mit je 12 Basen ergeben rund 35 000. Nur konstruierte Filter mit mehreren vollen Listen je Regel kämen darüber; dann ließe sich der Link erstellen, aber nicht öffnen. Grenzen des Workers nicht geprüft.
- **Item-Builder im Easy Mode** prüft den aktiven Filter, die Drop-Liste die Easy-Vorschau. Ein Hinweis steht da (`index.html:106`), also wohl Absicht.
- Runen-, Gem- und `rt`-Verhalten beruht auf der Lesart der Engine, nicht auf einem Spieltest.

## Tests

`node tests/run.mjs`: **3866 bestanden, 3 fehlgeschlagen**. Der Arbeitsordner enthält keine Codeänderung.
- `game.json keeps the importer layout` und `i18n-glossary.json matches …`: bekannt, Windows-Zeilenenden (siehe `bericht-datenpruefung.md`).
- `Tailwind ink-dim equals --text-dim` (`#8491a1` statt `#96a4b5`): vermutlich aus dem parallelen Commit f259d1a (`--text-dim` in `css/theme.css` angehoben), während dieser Prüfung entstanden. Nicht Teil dieses Auftrags, nicht geändert.
- `origin/test` ist inzwischen bei ce0c536 (Data build 130). Von den geprüften Dateien ist dort nur `js/config.js` geändert.

`tests/ui-smoke.mjs` lief nicht (nicht Teil des Auftrags).

## Geprüfte Dateien

**Vollständig gelesen:** `js/filter-engine.js`, `js/rule-match.js`, `js/rule-eval.js`, `js/rule-format.js`, `js/section-kind.js`, `js/catalog.js`, `js/item-result.js`, `js/modules.js`, `js/module-ui.js`, `js/presets.js`, `js/drop-sim.js`, `js/testdrop-ui.js`, `js/check-ui.js`, `js/easy-core.js`, `js/easy-gen.js`, `js/easy-state.js`, `js/wizard.js`, `js/build-import.js`, `js/app.js`, `js/backup.js`, `js/snapshot.js`, `js/quick-search.js`, `js/display-lang.js`, `js/i18n.js`, `js/ergo.js`, `js/feedback.js`, `js/intro.js`, `js/config.js`, `js/texts.js`.

**Teilweise geprüft:** `js/drop-check.js` (ganz gelesen, aber die eingebettete Tier-Tabelle `TIERR_SRC` nicht gegen die Spieldaten geprüft).

**Nicht geprüft:** keine der genannten Dateien.
