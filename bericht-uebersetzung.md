# Bericht: Übersetzungs-Alternativen zu DeepL für Oathfilter

Stand: 2026-12-28 | Recherche & Vergleich (keine Code- oder Sprachdatei geändert)

## 1. Ist-Zustand

- **Ablauf (`tools/i18n.mjs`, `CONTRIBUTING.md`):**
  - Quelle der englischen Texte ist **keine** `lang/en.json`, sondern die **Keys** im `ui3`-Objekt der Sprachdateien (Referenz: `lang/de.json`).
  - `node tools/i18n.mjs todo` exportiert fehlende Keys inkl. Glossar-Hinweisen aus `data/i18n-glossary.json` (18 Spielbegriffe aus `ui2`).
  - Bisheriger Hinweis in `tools/i18n.mjs` und `CONTRIBUTING.md`: ganze Sätze in DeepL übersetzen, `{n}`-Platzhalter erhalten, Spielbegriffe manuell gegen das Glossar prüfen (bzw. mechanisch per `align` korrigieren).
  - `apply <file.json>` schreibt die Übersetzungen zurück und verweigert Platzhalter-Abweichungen. `check` prüft Vollständigkeit, leere Werte, Platzhalter und Glossar-Abweichungen.
- **Sprachen:** 29 Dateien in `lang/`. Davon **28 aktive `ui3`-Sprachen**: `bg, cs, da, de, el, es-419, es-ES, fi, fr, hu, id, it, ja, ko, ms, nb, nl, pl, pt-BR, pt-PT, ro, ru, sv, tr, uk, vi, zh-Hans, zh-Hant`. **Thai (`th`)** bleibt absichtlich Englisch (`SKIP_LANG`).
- **Umfang (Bytes je Datei, da kein Skript-One-Liner außerhalb der erlaubten Befehle):**
  - Gesamtgröße `lang/*.json`: ~2,84 MB (davon `th.json` ~66 KB ohne `ui3`).
  - Je aktiver Sprache: ~87 KB (`zh-Hans`) bis ~141 KB (`el`), im Schnitt ~99 KB.
  - Für `de.json` (92.467 Bytes) entfällt knapp die Hälfte auf `lines`/`bases`/`reds`/`ui2` (~42 KB) und der Rest (~50 KB, grob geschätzt ~20.000–25.000 englische Quell-Zeichen) auf `ui3`. Über 28 Sprachen entspricht ein **kompletter Neu-Lauf von `ui3`** geschätzt ~550.000–700.000 Zielzeichen (unbestätigte Schätzung; exakte Messung mit `node tools/i18n.mjs` noch offen). Laufende Updates sind viel kleiner (nur neue/geänderte Keys).
- **Platzhalter:** `{n}`-Stil (z. B. `{n}`, `{m}`, `{max}`, `{count}`, `{modules}`, `{maxRules}`, `{f}`, `{t}`). Regex in `tools/i18n.mjs`: `/\{\w+\}/g`.

## 2. Vergleich der Alternativen

Alle Preise/Limits mit Abrufdatum **28.12.2026**.

| Option | ARPG-/Gaming-Qualität | Abdeckung (28 Sprachen) | Kosten & Limits | Automatisierbar mit `tools/i18n.mjs` | Platzhalter `{n}` | Glossar |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DeepL (Ist-Zustand)** | Mittel–schwach (kein Kontext, siehe Stichprobe) | Gut; `ms`, `bs` u. Ä. historisch eingeschränkt (für `ms` unbestätigt) | Developer: 1 Mio. Zeichen **einmalig** kostenlos; Growth: ab ~1 Mio. Zeichen/Monat + Overage ([DeepL](https://www.deepl.com/en/pro-api)) | Manuell (Copy/Paste) oder API | Gut, aber teils Umbauten | Ja (pro Sprachpaar, begrenzt) |
| **LLM via Abo-CLI** (Claude Code, Gemini CLI, Codex) | **Sehr gut** (Kontext, Ton, Gaming-Begriffe) | **Alle 28** | **$0 Zusatzkosten** (im bestehenden Abo enthalten; Nutzungsbedingungen/Rate-Limits des Abos beachten) | **Sehr gut** (Prompt mit JSON aus `todo` → `apply`) | **Sehr gut** (per Prompt + `apply`-Prüfung) | **Ja, nativ** (`data/i18n-glossary.json` direkt im Prompt) |
| **LLM via API** (Gemini Flash, Claude Haiku/Sonnet, GPT-4o-mini / 4.1-mini) | **Sehr gut** | **Alle 28** | Gemini AI Studio Free Tier: **$0** (Daten werden ggf. für Training genutzt! [Google](https://ai.google.dev/pricing)); bezahlt: Gemini Flash ~$0,75–1,50/1M in, Haiku 5.5 ~$0,10/1M in & $0,50/1M out ([Anthropic](https://www.anthropic.com/pricing)), GPT-4o-mini $0,15/1M in & $0,60/1M out ([OpenAI](https://openai.com/api/pricing/)). Bei ~0,7M Zeichen: **<$1** | **Sehr gut** (direktes Node-Skript) | **Sehr gut** (+ `apply`-Prüfung) | **Ja, nativ** (im System-Prompt) |
| **Google Cloud Translation (NMT)** | Mittel (wie DeepL: wortwörtlich, kein ARPG-Kontext) | **Alle 28** | **500.000 Zeichen/Monat** kostenlos ($10 Guthaben), danach **$20 / 1M Zeichen** ([Google Cloud](https://cloud.google.com/translate/pricing)) | Gut (REST API) | Mittel (HTML-Masking nötig) | Ja (nur Advanced v3, Aufwand) |
| **Azure AI Translator** | Mittel (wie Google/DeepL) | **Alle 28** | **F0: 2 Mio. Zeichen/Monat kostenlos**; S1: **$10 / 1M Zeichen** ([Azure](https://azure.microsoft.com/en-us/pricing/details/translator/)) | Gut (REST API, max. 50.000 Zeichen/Request) | Mittel (Tag-Masking nötig) | Nur Custom Translator ($40/1M) |
| **Lokale/offene Modelle (z. B. NLLB-200)** | Schwach–mittel (Einzelsatz-Fokus, Domänenfehler bei Gaming) | Alle 28 (200 Sprachvarianten) | **$0** (lokale Hardware nötig). Lizenz: **CC-BY-NC-4.0** (nur nicht-kommerziell; [Meta](https://huggingface.co/facebook/nllb-200-distilled-600M)) | Mittel (Python/Transformers nötig) | Schwach (beschädigt `{n}` öfter) | Nein (nicht nativ) |
| **Community (Weblate / Crowdin)** | **Am besten** (echte Spieler), aber langsam | Abhängig von Helfern | **Weblate**: Self-Host $0 / Gratis-Hosting für Open Source ([Weblate](https://weblate.org/en/hosting/)). **Crowdin**: Open-Source-Tarif $0 bei OSI-Lizenz ([Crowdin](https://crowdin.com/page/open-source-project-hosting)) | Gut (GitHub-Sync, PRs) | Gut (built-in Checks) | Ja (built-in Glossar) |

## 3. Stichprobenvergleich (`lang/de.json` vs. LLM mit Glossar)

10 echte, begriffslastige Texte aus `lang/de.json`:

| # | Englischer Key | Aktuell in `lang/de.json` (DeepL) | LLM-Vorschlag mit Glossar (Du-Form, ARPG-Kontext) | Hauptproblem |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `1+ affix` | `1+ Suffix` | `1+ Affix` | Fachbegriff falsch (`Suffix` statt `Affix`) |
| 2 | `Any affix` | `Beliebiges Suffix` | `Beliebiges Affix` | Fachbegriff falsch |
| 3 | `Named affix` | `Namensbestandteil` | `Benanntes Affix` | Komplett falscher Kontext |
| 4 | `Type an affix that must NOT be on the item` | `Geben Sie ein Suffix ein, das NICHT auf dem Artikel stehen darf.` | `Gib ein Affix ein, das NICHT auf dem Item sein darf.` | Siezen, `Suffix`, `Artikel` |
| 5 | `Duplicate` | `Regel für Duplikate` | `Duplikat` | Sinnentstellt |
| 6 | `Shadowed` | `Regel mit Schatten` | `Verdeckt` | Wörtliche Fehlübersetzung |
| 7 | `Reset to Leveling defaults` | `Auf die Standardwerte für die Nivellierung zurücksetzen` | `Auf Leveling-Standardwerte zurücksetzen` | `Nivellierung` statt ARPG-Begriff |
| 8 | `{n} Highlights` | `{n} Höhepunkte` | `{n} Highlights` | `Höhepunkte` unpassend |
| 9 | `It names reds, but its rarity leaves out uniques, so it never matches.` | `Es nennt rote Karten, aber aufgrund seiner Seltenheit werden einzigartige Karten nicht berücksichtigt, sodass es nie eine Übereinstimmung gibt.` | `Sie nennt Reds, schließt über die Seltenheit aber Uniques aus – daher greift sie nie.` | `rote/einzigartige Karten` statt ARPG-Begriffe |
| 10 | `None of its reds is of its item type, so it never matches.` | `Keines seiner roten Elemente entspricht dem Elementtyp, daher wird nie eine Übereinstimmung gefunden.` | `Keines ihrer Reds gehört zu diesem Item-Typ – daher greift sie nie.` | `Elementtyp` statt `Item-Typ` |

## 4. Empfehlung & grober Umstellungsplan

**Empfehlung:** **LLM-Übersetzung mit dem bestehenden Glossar (`data/i18n-glossary.json`) über die bereits vorhandenen Abo-CLIs (Claude Code / Gemini / Codex)** als Standard-Workflow — ergänzt durch **Community-Korrekturen** (GitHub-PRs oder später optional **Weblate** gratis für GPL-3.0) für Muttersprachler-Feinschliff.

**Begründung:**
1. **Qualität:** Versteht ARPG-Kontext, Du-Form und Glossar-Begriffe direkt (vermeidet Fehler wie „Nivellierung“, „rote Karten“, „Regel mit Schatten“).
2. **Kosten:** $0 Zusatzkosten über vorhandene Abos; selbst per API (Haiku/GPT-4o-mini) unter $1 pro Komplettlauf.
3. **Passung:** Funktioniert nahtlos mit dem bestehenden JSON-Workflow `todo` → `apply` → `check` (inkl. Platzhalter-Prüfung). Keine neuen externen Dienste, Konten oder Datenschutz-Risiken durch Trainings-Free-Tiers.

**Grober Umstellungsplan (erst nach Freigabe):**
- `tools/i18n.mjs`: Kommentar im Kopf aktualisieren (DeepL-Hinweis ersetzen); optional Prompt-Vorlage / `--prompt`-Ausgabe in `todo` ergänzen, damit Ton (Du-Form) und Glossar immer mitgegeben werden.
- `CONTRIBUTING.md`: Abschnitt „Translations“ von DeepL auf LLM + Glossar umstellen.
- `data/i18n-glossary.json`: Fehlende UI-/ARPG-Begriffe (z. B. `Affix`, `Prefix`, `Suffix`, `Roll`, `Shadowed`, `Leveling`, `Highlight`) prüfen und ggf. ergänzen.
- Danach schrittweise Review/Nachkorrektur der vorhandenen `lang/*.json` (zuerst `de.json`, dann nach Bedarf).
- **Keine** Änderungen an `js/`, `index.html`, Worker oder `data/*`-Spieldaten nötig.
