# Changelog

All notable changes for players. Newest first.

## 2027-01-02 (20)

### Removed
- The "Game preset" box in the Rule Editor and the presets in Quick Search. Use Quick Setup or Modules instead. Your saved filter stays as it is.

## 2027-01-02 (19)

### Added
- Modules: "Rares with your affixes". Pick slots, search affixes, set the lowest tier, or start from a template (Caster, Attack, Minion, Jewellery, Defence type).
- Modules: cards for weapon bases, off-hand and jewellery bases, Idols, Riven Lines and special items (Ashen, Core-touched, Gnome-made, 4+ sockets).
- Modules: a Community tab next to "My modules".

### Changed
- Modules: 12 cards in three groups. Several old cards were merged, nothing you added to your filter changes.
- Modules: cards have a "Customize" button instead of "Add". You choose first, then add. Many choices can be picked several at once.
- Modules: Dwarven Runes can be set per rarity to highlight, hide or salvage (salvage from modules is untested in game).
- Modules: on phones the cards are shown without pictures.

## 2027-01-02 (18)

### Changed
- Build import: Apply now writes your filter right away. If you already have your own filter, the button says "Replace my filter"; Ctrl+Z brings the old one back.

### Fixed
- Build import: penetration affixes are no longer dropped as if they were resistances.
- Build import: the strictness you chose is preselected, also when you import from the Rule Editor.

## 2027-01-02 (16)

### Changed
- When Rune bases are off in Quick Setup, their rule stays in the filter, switched off. It sits below Ashen and above Sell, Salvage and Hide, so you can switch it on in the Rule Editor and it works right away.

## 2027-01-02 (15)

### Added
- Uber Strict: every Rare with at least one T1 affix stays visible, without a highlight. That is about 3 of 10 Rares at Rupture Level 200 in our drop simulation.

### Changed
- Quick Setup salvages weak Rares instead of hiding them, so you get affixes for crafting. This also covers Rare Idols, and Rare Dwarven Runes in Uber Strict. A salvaged item is gone.
- Endgame and Uber Strict now sell Normal and Magic gear and Idols by default. Switch to Hide in the Economy step if you want to keep them on the ground. Leveling still hides them. Red Idols are never sold or salvaged.
- Uber Strict no longer keeps Rune bases by default. You can switch them back on under Always keep.
- Your own filter keeps its rules until you apply the new ones.

### Fixed
- Sold and salvaged drops now look the same as hidden ones in the loot preview and the Drop Tester.

## 2027-01-02 (14)

### Fixed
- Older filters that name affixes the game has since renamed are updated on their own when you import or open them, and a short message says how many rules changed. Affixes that were removed from the game stay in the rule, and the rule check lists them. Not yet tested in the game.

## 2027-01-02 (13)

### Changed
- Import: a pasted filter code with Sell rules asks once before it loads, like shared links already do.
- Offline share links hold only the filter and its rule names.

### Fixed
- Holding Enter a little too long while importing a build no longer confirms the next window by accident.

## 2027-01-02 (12)

### Fixed
- Saved pick lists in the rule editor that cannot be read are no longer dropped without a word. The page now says so and keeps the old text in your browser.

## 2027-01-02 (11)

### Fixed
- Very large or damaged filters, modules and backups no longer slow the page down. A code with more than 1,000 rules is refused when you import or open it (the game takes 200). Your own saved filter stays as it is.
- The rule check is faster for filters with many rules.

## 2027-01-02 (10)

### Added
- Guide: five short videos show how to get started, from your first filter to sharing it. About 20 seconds each, with voice and English subtitles. You can jump to a step, and a button opens the part of the page the video shows.

## 2027-01-02 (9)

### Fixed
- Item builder and screenshot check: a Normal item with at least 1 socket now counts as a Rune base. Before, rules for Rune bases could miss it there.

## 2027-01-02 (8)

### Changed
- Game data updated to patch 135.
- 1 new Unique: Signet of the Lost Order (Heartspend)
- Drop Tester: sockets now start at item level 40 (was 15) and Idols at level 58 (was 20), as in patch 135.

## 2027-01-02 (7)

### Changed
- Every loot preview now lies on real, sharp ground from the game: Pale Col, Glowcap Grove, Broken Dunes, Sunken Reach and Whispering Ridge.

## 2027-01-02 (6)

### Changed
- Phones: the Back gesture now goes one step back (close a window, previous setup step, previous page) instead of leaving Oathfilter.
- Loot is as wide as the other editor views, so the bar on top no longer jumps.
- Neon theme: the "All set" card at the end of Quick Setup follows the theme. Guide cards have a straight line on top.

## 2027-01-02 (5)

### Fixed
- Start page: the sample drops no longer cover each other, the title or the strictness cards, on any screen from phone to wide.
- Header: long tab names (Russian, Hungarian, German and others) no longer run into the logo and the search.
- Phones: the Rule Editor shows its ground preview again, the drop log has room for its text.
- Narrow windows: all buttons under "Everything else" in Loot can be reached, and "Open Quick Setup" is no longer cut off.
- Warnings and questions are normal text instead of capitals; drop-downs, checkboxes and file buttons match the theme.
- Many small alignment fixes in Modules, Import filter, Share and Quick Setup.

## 2027-01-02 (4)

### Added
- A link to the Oathfilter start page now shows a picture, a title and a short text in Discord and other chats.

### Fixed
- Quick Setup on Uber Strict now says that all Dwarven Runes are hidden, not only Normal and Magic ones. The filter itself is unchanged.
- The Guide now says that Leveling still shows Idols that do not match your picks. Only Endgame and Uber Strict hide most of them.
- A note in Quick Setup named a button that does not exist. It now says "Only my picks".

## 2027-01-02 (3)

### Removed
- Truesworn is gone from Quick Setup, Loot, Modules, the Rule Editor, the Guide and the Drop Tester, because the game has no such items. Filters from Quick Setup are up to two rules shorter and decide the same for everything else.
- Your saved filters stay as they are. A Truesworn rule in them does no harm, you can delete it.

## 2027-01-02 (2)

### Fixed
- Check rules: a rule with "Runes up to" is no longer reported as never matching, and "Off" is no longer offered for it. Turning it off could have hidden the runes it was showing.

## 2027-01-02

### Added
- Oathfilter now has a phone layout. The five pages sit in a bar at the bottom, and the header is much shorter.
- On a phone, Share can send the link straight to your apps.

### Changed
- On a phone, Loot fits the screen: one column, and you pick the item type from a list.
- On a phone, the Rule Editor shows your rules sooner, because the tools above them start closed.
- On a phone, Back and Next in Quick Setup stay in view, and every step opens at its top.
- On a PC nothing changes. Only a very narrow window gets the phone layout.

### Fixed
- Start page on a phone: the title and the sample drops no longer overlap.

## 2027-01-01 (38)

### Fixed
- Community modules: if a rule name looks like a link, the page now tells you which one before sending. Before, submitting failed with "That did not work (400)".
- Quick Setup, Look step: "Bases & keeps" is only offered when it changes something in your filter. Otherwise it is listed under "Not in this filter", where you can add a highlight rule. Your filter and its colours stay the same.

## 2027-01-01 (37)

### Added
- Page languages other than English: about 200 more Uniques and 140 more bases per language now show their name from the game instead of the English one.

### Changed
- A few item names in other languages follow the current wording of the game.

### Fixed
- The screenshot check recognises Uniques and bases by their name in your language. Before, about half of the Uniques were missed.

## 2027-01-01 (36)

### Changed
- Quick Setup, Uber Strict: a Rare needs two T1 affixes of the same pick, also when another pick shares one of them. Poison together with Bleed therefore no longer shows Rares whose only T1 affix is the Bleed chance.
- Your saved filters stay as they are. Build a new one in Quick Setup to use these changes.

### Fixed
- Quick Setup, Uber Strict: one more pick no longer hides Rares you want. With Energy Shield and Armour picked, body armour with T1 Defences and T1 Energy Shield was hidden.
- Imported builds: red Idols and unique Dwarven Runes the build wears now get a beam like its other reds. The rules are not tested in the game yet.

## 2027-01-01 (35)

### Added
- If a file of the page does not load, a notice says so, with buttons to reload the page and to copy your saved filter code. Before, the page looked normal and no button worked.

## 2027-01-01 (34)

### Fixed
- The page works when the browser blocks site data. Before, no button did anything.
- When the browser cannot save your filter, a notice with a copy button stays on screen until saving works again. Before, a short message was easy to miss and later changes were lost.
- Your language stays chosen when its file could not be loaded once.
- Same filter on every device: an update of the page no longer leads to the question which filter to keep.
- Two open tabs: Quick Setup choices made in one tab are no longer overwritten by the other.
- The account window no longer gets stuck when the account service does not answer.
- Quick Setup: a build you imported before patch 132 keeps its renamed affixes (skill levels, attack speed, critical strikes) when you apply the new rules.
- Rule check no longer calls a Rune of Reid rule useless, and no longer offers to remove it, when a general rule sits above it.

## 2027-01-01 (33)

### Changed
- More affixes use the words of the current game data, like "increased Damage with Spells" instead of "increased Spell Damage". Nothing changes in what your filters or Quick Setup pick.
- The affix search and the screenshot check understand the old and the new words.

## 2027-01-01 (32)

### Changed
- Quick Setup picks follow what affixes do since patch 125. Spells no longer highlights amulets that only raise Attack Skill Gems. Channelling, Poison, Bleed and Ignite now find Idol lines they missed.
- Endgame and Uber Strict: Grand Idols with maximum Mana or Lightning Damage no longer get a beam of their own, because small Idols carry the same line. The Minion burst line now does.
- Your saved filters stay as they are. Build a new one in Quick Setup to use the new picks.

### Fixed
- 39 affixes showed what they did before patch 125. Maximum Mana and Life regeneration are percentages now, and many Grand Idol lines have a new effect. Some Grand Idol texts follow the game data and can be worded a little differently in the game.
- The screenshot check reads these lines again.

## 2027-01-01 (31)

### Added
- Drop Tester: choose a normal map, a Core map or a Gnome Realm, and a hero for the weapons. The Rupture Level slider now goes on into Riven Tiers.

### Changed
- Drop Tester: drops are much closer to the game. Item level follows the Rupture Level (76 at Rupture Level 120, not 84), a normal map drops about 6 items and a Core map about 29, top tier Idol lines are more common in high Riven Tiers, and Reds are rarer. The Guide says which numbers are counted and which are assumed.
- Endgame without picks now hides Rare gear under item level 70 instead of 75. Before, it hid almost all Rares until Rupture Level 113.

## 2027-01-01 (30)

### Fixed
- Large filters no longer freeze the page for a moment after loading and after every change. The Rule Check finds the same things, only much faster.
- "Update now" always loads the new look together with the new page.
- Rule Editor: adding "Roll quality" no longer opens the help.
- Share: a filter that is too long for a short link now says so, instead of saying that the link service could not be reached.

## 2027-01-01 (29)

### Fixed
- Share links: when the link service answers slowly, the page now waits for it. Before, it gave up after 8 seconds and made a long offline link, or said that a shared link could not be opened.

## 2027-01-01 (28)

### Changed
- The page starts faster.

### Fixed
- Account sync: turning it off or signing out during a save now keeps it off, and an edit made at the same moment, or in a second tab, is never replaced.

## 2027-01-01 (27)

### Fixed
- Build import and Rule Check know the new names of more affixes that patch 132 renamed.

## 2027-01-01 (26)

### Fixed
- Signing in with Discord works again. After the last update the page did not finish loading when you came back from Discord.

## 2027-01-01 (25)

### Added
- Share links show a preview in Discord. Under "Name or update this link" you can name a shared filter and put a newer version behind the same link.
- Account: turn on "Keep my current filter the same on every device" and your filter follows you. It is off until you turn it on. If two devices changed it, you choose, and the other version is kept as a backup.
- Account: "Older versions" brings back up to 10 earlier versions of a saved filter.

### Fixed
- Build import now reads ids written with capital letters and no longer turns worn Idols into rules for any gear.
- Share links open even when the daily limit for new links is reached.

## 2027-01-01 (24)

### Changed
- Data is up to date with Broken Oath patch 134. Items and affixes are unchanged, so your filters keep working.

### Fixed
- Ctrl+Z now also works while a dropdown is selected, for example right after adding a new rule.

## 2027-01-01 (23)

### Changed
- Quick Setup: Rune bases are now highlighted in the base colour, Riven Lines get a green beam in Leveling, and red Idols are highlighted in red. Generate your filter again to get the colours.

## 2027-01-01 (22)

### Added
- Drop Tester: "Open a map" rolls as many drops as one real map and shows the beams, also on average per map.

### Changed
- Drop Tester: drop shares updated from newer game logs (a few more Idols and Rare gear, fewer Dwarven Runes).

## 2027-01-01 (21)

### Added
- Drop Tester: Drop 1000 rolls a thousand samples at once.
- Drop Tester: "Which rules hit" shows how often each rule decided, and which rules had no hit.
- Drop Tester: Leveling, Endgame and Uber Strict buttons. The tester follows your Quick Setup strictness until you pick one.

### Changed
- The sample counters now keep up to 1000 drops instead of 60.

### Fixed
- Dwarven Runes in the Drop Tester now have affixes, so rules for them can match.

## 2027-01-01 (20)

### Added
- The Rule Editor shows every rule and rule group as an in-game loot label on the ground, with its colour and beam. The preview and the hover card match.

### Changed
- One colour, one meaning in Quick Setup presets and modules: green for top finds, blue for your picks, white for Core-touched, red for uniques, cream for bases, grey for Ashen and Gnome-made. No highlighted item is yellow or orange anymore. Apply your preset again to get the new colours.
- The module "Chase reds: gold beam + chime" is now "Chase reds: white beam + chime".
- Leveling and Endgame no longer hide many good rares with newer affix lines when you use picks.
- Leveling and Endgame only add the max resistances rule when you pick Resists or import a build.

### Fixed
- The module workshop showed some rule colours wrong.

## 2027-01-01 (19)

### Changed
- Game data updated to patch 133.
- The game moved the Chase flag on many reds, so Chase rules now match a different set of them.
- "+ Level of all Spell Skill Gems" on Amulets now has a second tier.
- New affix value ranges for the drop tester and the screenshot check.
- The module "Chase reds: Fourth Spark and Last Pebble" is now "Chase reds: Fourth Spark". Mardoth's Last Pebble is no longer a Chase red.

## 2027-01-01 (18)

### Changed
- Reds modules (Chase reds, All other reds) now add a second rule for red Idols, because "Any gear" does not catch Idols.
- A rule without any condition reads "All gear (not Idols or Runes)" instead of "All items".
- Much more of the Guide, the start page, previews and dialogs is translated.

### Fixed
- Quick Setup no longer hides items with "+ Level of all Spell Skill Gems" or "+ Level of all Attack Skill Gems" when you pick Spells or Attacks (Leveling and Endgame). Uber Strict is unchanged here.
- Quick Setup orders its rules so that beam rules are not overshadowed by plain highlights.
- A single excluded affix now reads "not …".
- Rule check reports level ranges that can never match.
- "(not your picks)" no longer shows when you picked Life.
- With the keyboard, focus stays on the affix search after you pick or remove an affix.
- Affix names show "X" instead of "{n}".

## 2027-01-01 (17)

### Added
- Community modules: on the Modules tab, "Community" lists modules from other players. Add a copy to yours, or sign in with Discord to submit your own. Every module is reviewed before it appears, under your Discord name.
- If another tab saves your filter, the older tab says so and waits for you instead of overwriting it.
- Quick Setup tells you when it has newer rules than your filter and lets you apply them.

### Changed
- The Rule Editor reacts much faster, above all with many rules.
- The Guide and help texts match the current page again.
- Shared links with Sell rules ask for confirmation before they change your filter.
- After you rename a rule, Quick Setup asks before it writes over your filter.

### Fixed
- With the colour palette open, the first click on a rule switch was lost.
- The Module workshop no longer opens or saves an outdated copy of a module.
- The Setup Wizard no longer replaces an imported filter without asking.
- Rule Check no longer suggests removing rules that still catch items.
- Undo right after renaming a rule no longer takes back the change before it.
- Loading a module from your account also picks up new rule names and descriptions.

## 2027-01-01 (16)

### Added
- Module details list the affixes each rule looks for.
- The page now says where the game's loot filter is (Settings > Loot Filter).

### Changed
- The "Paste Filter" tab is now called "Import filter".
- Leveling with build picks no longer hides the other Idols, and its sample drops use low item levels.
- "+ Add" on a module works in Quick Setup and switches to the Rule Editor by itself.
- Quick Search finds modules, sharing and importing.

### Fixed
- "Apply to my filter" no longer asks to replace an untouched starting filter.
- The Leveling summary says that some Normal and Magic gear is hidden.
- A Life ring is no longer marked "(not your picks)" when you picked Life.

## 2027-01-01 (15)

### Added
- A new Start page: sample drops lie on the ground and react when you pick Leveling, Endgame or Uber Strict.
- Item pictures from the game on the Start page and in the Drop Tester.

### Changed
- Dropped items now look more like in the game, with its label colours, label font and light beams. Some colours are close estimates.

### Fixed
- Quick Search opens Quick Setup again.

## 2027-01-01 (14)

### Fixed
- Quick Setup with a build picked (Endgame and Uber Strict) no longer hides red Idols.
- The Riven Lines rule now also keeps "% increased maximum Life", block chance and the two-handed minion lines.

## 2027-01-01 (13)

### Fixed
- "Save current filter" could store the Quick Setup preview in your account instead of your own filter. It now saves your filter, asks in Quick Setup which one you mean, and shows the number of rules saved.

## 2027-01-01 (12)

### Added
- The rule list shows a button to move a beam rule up when a rule above swallows it.

### Changed
- Copy and Share in Quick Setup ask which filter you mean and say what was copied.
- A shared module or filter can be inserted from any mode.
- Caster gear with "Hide" puts the Hide rule at the bottom, and modules no longer land above Core-touched.

### Fixed
- Rules with "Has a line" (Life, Spell, Skill levels and so on) work again in the Drop Tester, the rule check and the screenshot check.
- Rule check finds Hide rules with named affixes that take drops away.
- Your own modules keep their rule names everywhere.
- Module cards show the rule's real colours, and the module search finds words like "ring".
- Undo on the Modules page no longer takes back a later edit.
- Saving to your account from Quick Setup saves what Quick Setup shows.
- Translations stay after adding, undoing or fixing rules.
- Quick Search jumps to rules from anywhere and no longer opens behind a window.
- Switching off a rule in the rule check updates the open rule, and renaming a rule hides the outdated share link.
- The Drop Tester no longer drops items above the chosen level.

## 2027-01-01 (11)

### Added
- The header stays on screen when you scroll (wide screens) and shows "Copy filter code" once the button further up is out of sight.

### Changed
- Buttons, chips and cards give a little when you click them, and Quick Setup steps slide in.
- Quick Setup has fewer frames and boxes.

## 2027-01-01 (11)

### Added
- Module workshop: on the Modules page, press "Build a module" to build your own module or edit a saved one, with the same rule panel as in the Rule Editor. A card shows the result while you build, and your filter is not touched.

### Changed
- "Save rules as module": tick the rules you want instead of typing rule numbers.

### Fixed
- Your own modules keep their rule names when you add them to your filter.

## 2027-01-01 (10)

### Added
- The cards on the Modules page are now translated.

### Fixed
- Many translations were wrong or inconsistent, for example "Salvage" read as "rescue" or the same feature having several names. All page languages except Thai (which stays English) have been proofread.

## 2027-01-01 (9)

### Added
- Rule check: tells you which rules still name affixes, bases or uniques that a patch removed. It changes nothing on its own.
- Rule check: a "New in patch 132" list with the new affixes, bases and uniques.

### Fixed
- One shield affix was listed as "undefined.undefined". It is now called "X% increased Damage of this Weapon" (wording from the game files, not seen in game).

## 2027-01-01 (8)

### Changed
- Drop Tester: affix tiers now follow the game files. Top tiers are much rarer than before and get more common at higher Rupture Levels. Magic items no longer have rune sockets, Rares only rarely and just one. Rune bases are white items with sockets.

### Fixed
- Rule check: moving a rule down no longer lets a Hide rule take items that were sold or salvaged before.

## 2027-01-01 (7)

### Added
- Drop Tester: click a dropped item, on the ground or in the drop log, to see which rule decided. Change it right there to Show, Highlight, Beam or Hide and pick the colour. This changes the rule for every item it catches; Ctrl+Z takes it back.

### Changed
- Drop Tester ground view: hidden, sold and salvaged items now stay on the ground, faded and struck through. "All visible items" is now "All items".

## 2027-01-01 (6)

### Fixed
- Rule check: its buttons no longer suggest a move that would hide or dim loot. Where moving a rule would do that, it offers to switch off the useless rule instead.

## 2027-01-01 (5)

### Added
- Accounts: sign in with Discord, save filters and your own modules to your account and load them on another device. Signing in is optional, and nothing is uploaded unless you click Save.

## 2027-01-01 (4)

### Changed
- Rule check: it now tries example drops and tells you when a Hide or Sell rule takes away items that a rule below would show, with an example item.
- Drop Tester: drops now follow the game files and logs much closer. Rune sockets only on items that can have them (four at most), weapons are one slot among many, Idols drop far more often and always Magic, Dwarven Runes from Rupture Level 100, Reds about 1 in 100. Some rates are still estimates.

### Fixed
- Rule check: a Hide rule placed too high now gets one message with a button that moves it down, instead of many.
- Rule check: it no longer offers to remove a rule when that would change how your loot looks.

## 2027-01-01 (3)

### Changed
- The game's ground now sits behind the item labels: in the Rule Editor list and ground preview, in the Drop Tester's ground view and in the Loot preview.
- Screenshot check: the screenshot is on the left and its text on the right.
- Loot: the colour dots moved to the right of each row, so the rows are flatter.
- Rules, drop log entries and cards lift slightly when you point at them. Off if your system asks for reduced motion.

## 2027-01-01 (2)

### Added
- Modules: a new page with loot-style cards, grouped by category, with search. Pick a card, choose its options and press Add. It lands in the right place by itself, and Undo takes it back.
- Rule Editor: the same module cards open as an overlay, so you can add modules without leaving your rules.

### Changed
- The ready-made modules are bundled into 12 cards with options.
- Hovering a rule shows a new preview with its label on the ground, in the rule's colour.
- Help popups (?) have a new look.

### Removed
- Modules: the old two-column view with dragging, manual insert position, multi-select and tag filter.

## 2027-01-01

### Added
- Rule Editor: every rule in the list shows its item label as it looks in the game.
- Rule Editor: "+ New Rule" first asks what the rule should catch.

### Changed
- Rule Editor: rebuilt to be tidier. An open rule has two boxes, "Which items?" and "What happens?", and only shows the conditions you use. Add more with "+". Your saved rules and filter codes stay the same.
- Quick Setup: livelier Strictness cards, and Build focus and Economy now use cards too.
- Quick Setup: "Look" is now its own step 5.
- Paste Filter: new layout with three short steps.
- Guide: easier to read, and it now covers the Loot mode.

### Fixed
- Rule Editor: Idol rules offer the Red options and the 50 Idol uniques again.

## 2026-12-31 (4)

### Changed
- Loot view: wider page, and you can set the colour per row and per group.
- Loot view: Core-touched and Truesworn no longer show affix rows.
- Cleaner look: new switch-style buttons, one blue across the page, clearer dividers in the Loot view and footer links shown as buttons.
- Quick search has a new size.
- Rule Editor hides fields that cannot apply to the rule.
- Quick Setup: two more Grand Idol lines are always highlighted automatically.

### Removed
- The "Style theme" menu above the rule list.

## 2026-12-31 (3)

### Changed
- More of the interface is now translated in all 28 page languages: sentences that still showed in English are now machine translated.

## 2026-12-31 (2)

### Added
- Loot view: a third editor mode that sorts the affixes of each item type into Beam, Highlight and Show rows.
- Quick Setup has a new last step, "Look": pick the colour and Show, Highlight or Beam for each group and each pick, with a preview on real in-game ground.
- "Pick up where you left off" on the start page for returning visitors.
- Quick Search now finds affixes, bases, reds and presets, and can copy, share and back up.
- Drop Tester: quick spawn buttons for gems and Dwarven Runes.
- Ashen, Core-touched and Gnome-made bases in the item builder.
- Idol Engine prefixes can be picked for Idols.

### Changed
- Game data updated to patch 132: new bases, affixes and reds. Some affix IDs changed and some affixes are gone, so check older rules that name specific affixes.
- New names: Quick Setup (was Easy Mode), Rule Editor (was Advanced Mode), Drop Tester, Paste Filter, Import Build, Restore Backup, Add Module, Build focus.
- "T0 lines" are now called "Riven Lines", as in the game.
- Fresh design: new start page, one-row header with a theme switch, cleaner strictness cards, more consistent Neon theme.
- Rule list: rows name the affixes, bases or reds inside, search finds them, and split rules are grouped. New rules are added above the Hide block and stay off until they have a condition.
- Quick Setup: gems can be set to Show, Hide or Sell, T1 Idols highlights skip resistance, life regeneration and minion life lines, and the live preview follows your picks.
- Import Build preselects only rare affixes.
- Loading a filter jumps straight to it.

### Fixed
- Turning on a Sell rule in the editor now shows the Sell warning too (once per visit).
- Loading a code warns about rules that can never match or cannot be read, and codes without any rules are refused.
- Rule check no longer treats "Any gear" as covering gems or Dwarven Runes.
- Screenshot check counts named affix lines more accurately.
- Drop Tester: readable affix names instead of internal IDs, gems are labelled as gems.
- An unreadable saved filter is kept as a copy instead of being overwritten.
- Missing translations, and several smaller display and keyboard issues.

## 2026-12-31

### Fixed
- The rule check now names the rules in plain words instead of showing raw data.
- The rule check and the note in the rule list now agree on whether a covered rule is redundant, similar or in conflict.

## 2026-12-30

### Added
- Optional "Neon Accent" theme: a theme button in the top bar switches it on and off.
- Rule budget bar: shows how many of the 200 rules you use and turns to a warning from 170 rules.

### Changed
- Named affix lines per rule: up to 12 can now be picked (was 6).
- "Test a drop" now sits inside the editor toolbar and is highlighted.
- "Copy filter code" is the main gold button, "Share" is a secondary button.
- Quick-spawn buttons and sliders in the drop simulator are bigger.
- Game data updated to patch 131. Nothing changed for the filter data.

### Fixed
- Importing a filter or opening a shared link now switches to Advanced Mode, so Copy and Share use the filter you just loaded.
- Safer handling of very large or malformed imported filter codes.

## 2026-12-28

### Added
- Two new modules in the Ashen bases category: "Ashen bases: highlight" and "Ashen bases: beam". They cover every Ashen base at any rarity. Gnome-made bases are not included.

### Changed
- Game data updated to patch 130. Nothing changed for the filter: bases, uniques and affixes match patch 125.

## 2026-12-26

### Added
- Easy Mode: you can now choose the highlight colours per group in every step.

### Changed
- Game data updated to patch 125. Nothing changed for the filter: the only game change is that Bombard no longer fits Brand gems.

### Fixed
- Three Idol lines now match the game: Movement Skills damage is "increased" (not "more"), the Slam Spike line names Fissure Slam, and the Orbit line names Circling Blades. Their translations were redone.

## 2026-12-25

### Added
- 13 new unique items from patches 123 and 124 can now be picked in your rules and show up in the drop simulator.
- New affix line "#% increased Damage" (Oathforged) in the rule picker.
- New base: Ironsworn Ring.
- The preset menu now shows "Loaded: [name]" after you load a preset.
- Colour by section: pick a colour for each section of your filter.

### Changed
- Game data updated to patch 124.
- The drop simulator now drops uniques by their game drop weight. Uniques with weight 0 in the game data (for example Jarlsbane, Twinscar and Raijin's Fist) still drop, but very rarely. The exact rate is an estimate.
- Eight Grand Idol prefixes now have drop weight 0 (very rare): Chain, Ballista, Orbit, Slam Spike, Bow Projectile, Melee Afterimage, Trap and Spark.
- Starcaller's Staff and The Long Vigil now have a much lower drop weight.

## 2026-12-19 (2)

### Added
- 9 new unique items from patch 120, including the chase item The Vesper Carillon, can now be picked in your rules and show up in the drop simulator.
- Two new Grand Idol prefixes: +# to maximum Zombies and +# to maximum Holy Elementals.

### Changed
- Game data updated to patch 120. About 30 uniques (for example Jarlsbane, Twinscar, Raijin's Fist and Frostmoon Katana) now have drop weight 0 in the game data. They stay available in the rule picker.
- Dwarven Rune of the Falling Sky is now item level 66.

## 2026-12-19

### Added
- 27 new unique items from the latest patch, including 13 chase items, can now be picked in your rules and show up in the drop simulator.

### Changed
- Game data updated to patch 116. No affix, base or Idol changes affect your filters.

## 2026-12-12

### Changed
- Game data updated to patch 113. No affix, base, unique or Idol changes affect your filters.

## 2026-12-10

### Added
- Feedback button in the footer: send a message (and an optional screenshot) to the developer.

### Changed
- Game data updated to patch 111. The unique Facebreaker is now called Bare Oath. No affix, base or Idol changes affect your filters.

## 2026-12-09

### Changed
- Game data updated to patch 108. No affix, base or Idol changes affect your filters.

## 2026-12-08

### Added
- Import tab: download your filters as a backup file and restore them later. Restoring tells you what will be replaced before it does anything.
- Copying or sharing more than 200 rules: you can leave out switched-off rules, and the rules past the limit are listed.

### Changed
- "Test a drop" and "Screenshot check" are now one single item checker: build an item or read a screenshot or text, and see the first matching rule, the closest rules and switched-off rules that would match first.
- The Guide has a new layout with side navigation, search, steps and rewritten texts.
- Drop Test: Drop 1, 25 and Auto use the game's real drop mix.
- Drop Test follows more of what the game logs show: Rares roll 4, 5 or 6 lines, fewer low drops, Riven T0 lines by Rupture Level and more T1 lines from item level 84. Parts of this are estimates.

### Fixed
- Item checker: a "T0 lines" rule now counts only Riven T0 lines.
- Help texts no longer say Dwarven Runes are never hidden. Hide rules work on them in game.
- Item checker: more notes and labels are translated, and the roll quality words are corrected.

## 2026-12-06

### Changed
- Easy Mode Uber Strict: Idol lines you picked now beam only at tier 1, and Idols without your picked lines are hidden (Top-roll Idols stay shown).
- Game data updated to patch 104 (new Skeleton Grand Idol line, Entropy line grouping).
- Drop Test: item drops now use the game's rarity weights by item level, so Rare and Magic shares are closer to real runs.

### Fixed
- Easy Mode no longer generates gear rules for lines that only Idols have (they never matched).
- Easy Mode: "% Energy Shield" is part of the Energy Shield chip.

## 2026-12-04

### Added
- Easy Mode Leveling has a "Show T0 lines" rule: any item with a T0 line is shown, so no hide below it takes a T0 item. Not yet tested in game.
- Idols step: Idol lines that your Step 2 picks look for carry a blue "Matches your picks" tag, and "More" shows how many match. The gold chips (the beam picks) stay as they were.
- Setup Wizard: a "Test a drop" button on every step opens Drop Test & Screenshot Check as a dialog; closing it returns you to the same step with your picks kept.
- The "Check rules" button shows a badge with the number of notes and conflicts (grey for notes only, orange when there is a conflict, hidden when there are none).
- Short "not tested in the game yet" hints for Idol shape lists, the Endgame count and Tier 6 with named lines; colour names and approximations are listed under "Real vs. guessed".
- Rule check: new notes for a Show rule that Hide rules above it cover only in part, that several Hides above it cover together, or that a Hide with "none of these" lists, Any N or All of them may catch. They are notes only, never conflicts.
- Rule budget by kind (Gear, Idols, Ashen, Bases, Hide, Other, rules left of 200) in the Setup Wizard and in both Import build dialogs, before you apply anything.

### Changed
- Easy Mode Endgame and Uber Strict show the T0 Rares and the Grand Idol lines in white.
- Easy Mode Endgame and Uber Strict now hide Normal and Magic Idols that no rule shows (Rare Idols stay shown). Not yet tested in game for Magic.
- Affix line names now use the game's current wording (for example "Your Ignites deal #% increased damage", "Gain # Mana per enemy killed", "Channelling Skills cost #% less"). The Entropy lines read "Your Ignites, Poisons and Bleeds deal #% increased damage (Entropy)". Saved filters keep working; some line names are English until translated.
- Game data updated to patch 102 (Drop Test text and About): new Idol lines (Ignite damage, Chance to Block), new % Life and % Energy Shield lines, a new Primal red (The Red Carousel), the Rupture Sigil base, and several reds now drop only as Chase items. Curse limit and the Grand Idol lines are rarer.
- The new patch 102 Idol lines (Your Ignites deal increased damage, Chance to Block) and % maximum Energy Shield can be picked in Easy Mode (Idols, More) and in Named lines.
- Easy Mode: the automatic Idol lines are now the rarest Grand Idol lines (lowest weight, now all ten 2x2 Grand lines), so Leveling without picks keeps its three hide rules.
- Easy Mode Leveling without picks and without an imported build now hides Normal gear from item level 10, Magic gear from item level 20 and Normal Idols. Rares are never hidden by this. Leveling with picks or a build is unchanged (Normal and Magic from item level 20).
- Easy Mode Leveling: Idol picks follow the item level with tier limits like gear picks; Idol lines without a known limit stay on at every level. Endgame and Uber Strict keep their Idol picks as before.
- Easy Mode Endgame no longer highlights Truesworn bases (a Truesworn Rare with matching lines is still shown).
- Import build: the Build focus picks are ticked by default (you can untick them), so Idol highlights follow the build.
- Import build in Leveling: a pair of lines where only one has a tier limit is now always covered, with the looser limit instead of never.
- Module organizer: draggable cards show a grip icon, a hint above the rules and a thicker labelled drop line; the card Insert button is gone.
- The wizard's Back / Next bar stays in view while you scroll; Blood and rarity text colours are easier to read.
- The automatic Idol lines are the two lowest-weight 2x2 Grand lines, read from the game data.
- The picked colour's name is shown in the colour palette; "Replay Setup Wizard" has a clearer name.
- Screenshot check status says the reader is downloaded from a CDN and your image is never uploaded.
- The page now loads its libraries from its own server and sets a Content-Security-Policy; only the screenshot reader's worker and language files still come from jsDelivr.

### Fixed
- Easy Mode Endgame no longer hides T0 lines: it keeps every T0 Rare line and every Grand Idol line whatever you picked. Uber Strict keeps your Idol picks, or every Grand Idol line while you picked none.
- Finishing the Setup Wizard no longer replaces a filter of your own without asking first.
- Easy Mode no longer cuts ticked Idol lines when there are many.
- Names with a single quote (rules, modules, shared filters) are shown safely.
- Czech, Hungarian, Polish, Romanian and Turkish headings now use the Cinzel font for every letter (Vietnamese still falls back to another font).
- Choosing a game preset while you have your own rules now asks before replacing them (Ctrl+Z still brings them back).

## 2026-12-03

### Added
- Setup Wizard: on your first visit (and from the Start page's Quick Filter) Easy Mode opens as a 4-step guide: Strictness, Build, Idols and Misc. It ends with a "Generate & Copy Filter" button and a done screen with Share, Fine-tune in Easy Mode, Advanced Editor and a replay link. You can replay it any time from Easy Mode.
- Idols step: choose how Idols are handled, which shapes you want, and which Idol lines get a gold beam and the Chime. The rarest 2x2 Grand lines are picked automatically until you choose yourself (named lines on Idol rules are not yet confirmed in the game).
- T0 lines picker in Easy Mode: choose which T0 lines you want to see; your build highlights are marked in the list.
- Accent colour swatches in the wizard (colour only, nothing changes in the filter).
- Easy Mode Uber Strict leaves resistance lines out of its T0 rule, hides Truesworn bases and no longer keeps top-roll Rares.
- Easy Mode Endgame keeps top-roll Rares with 2 or more lines; Ashen bases are kept at any rarity.

### Changed
- All Hide and Sell rules from Easy Mode now sit at the end of the filter.
- Rule list: a T0 lines rule is no longer reported as overriding a T1 rule (they are different lists).
- Idol shape filters and the strictness cards were redesigned (clearer text and spacing).
- Game data version shown as patch 100 (Drop Test text and About). Checked against the public API at patch 101: no changes to item bases, affixes, Riven lines or drop weights.

### Fixed
- Easy Mode Uber Strict no longer adds the Max resistances rule when you picked only other gear groups (for example just Armour); it stays when your picks include resistances.

### Removed
- Accent colour swatches in the Setup Wizard (they only changed some UI colours, not the beams or the filter). They may return later as a full theme option.

## 2026-12-02

### Added
- Start page: hero card with Quick Search, three quick actions (Quick Filter, Advanced Rule Editor, Import Build Link), a 3-step "How Oathfilter works" section and a footer bar. The page always opens on Start.
- Quick Search (Ctrl+K, or the search bar in the header and on Start): jump to a page, an action, a Guide topic or one of your rules.
- Tier list follows the game: Any tier, T1 lines, T2 to T5 or better, and the new T0 lines (Riven lines).
- Easy Mode Uber Strict keeps Rares with a T0 line, keeps top-roll Rares only with 3 or more lines, highlights Idols with a top-roll line (one Idol rule, tested in game) and hides Rare Dwarven Runes too.
- Rule check: a four-stage conflict check for your rules.
- Easy Mode in 3 steps (strictness, Build focus, keep/hide options) and a Drop Test area in the Editor.
- The language selector covers the new texts in 28 languages.

### Changed
- The tier steps for Leveling and imported builds no longer use T6 to T8, because the game's list ends at T5 and its entry 6 is T0 lines. Those steps now have no tier limit.
- Game data from the Playtest files of 1 December: 8 new Riven lines, changed stats on 17 reds, Intelligence can roll on Tomes, and 3 new uniques, a signet rename and two drop weights from the data build 98.
- New look (Obsidian and Gold) with clearer rule list, drag a rule anywhere on its row, and Dwarven Runes in their own section.
- Export check for list limits and for the 200-rule limit names the field that is too long.

## 2026-11-30

### Added
- Rule list sections (for example Idols, Gear highlights, Hide & sell and Dwarven Runes) with rule counts. You can close each one. They only organise the view and add no rules.
- Style themes for highlight rules: they change action, colour and sound, never what a rule matches. "Original look" brings your own settings back.
- Test a drop: pick an item above the rule list and see which rule catches it first, or why none does.
- Highlight colour and light beam can be changed directly in the rule row.

### Changed
- The rule list uses the full width, rows are slimmer and the rule editor opens below the selected rule.
- Drag a rule anywhere on its row to move it, also past closed sections.
- Easy Mode Endgame is stricter: with Build focus picks, tiered lines are now limited to the best tier (before: one tier more).
- Easy Mode Uber Strict is stricter: tiered Gear pick rules that list two or more lines now need at least 2 of them.
- Drop Test: affix tiers now roll with the game's tier weights, so T1 is the rarest.
- Share in Easy Mode now sends the Easy preview, like Copy filter code. Your active filter stays unchanged.
- Sell is described as confirmed behaviour: it hides the item like Hide and turns gear into gold. Dwarven Runes give no gold.
- The page text now names Patch 96 as its data version.

### Fixed
- An open share link is hidden when you switch between Easy Mode and Advanced or change Easy Mode settings, so you do not copy an outdated link.
- Dim text is easier to read.

## 2026-11-29

### Added
- Salvage action (from the game's new filter option): the editor and the code import know it now. The Drop Test treats it like Sell. What it salvages exactly is not confirmed yet.
- Game preset "Clear loot" in the preset list.

### Changed
- Game data checked against the local files of Patch 96 and the public API (Build 97): no new bases, affixes or uniques.

## 2026-11-28

### Added
- Easy Mode: T1 Idols are always highlighted in red, even when you pick Idol lines. They stay visible before any Idol hide rule.

### Fixed
- The page no longer fails to start when an imported build is saved in your browser (the editor stayed empty before).
- Easy Mode: the Idol setting "none" (hide Idols) now works. Before, it was reset to the default.

## 2026-11-27

### Added
- Import build: paste a build link (`#buildz=`) or code in the Advanced editor (Rules column) or in Easy Mode. The build's gear lines are highlighted per item type and by tier, shaped by the chosen strictness (Leveling, Endgame or Uber Strict). Lines are grouped into rules by their tier limit, and lines with mixed limits all stay highlighted.
- Easy Mode: an imported build stays loaded (shown by name with a "+ builds" badge) until you press "Remove build". Build focus pills can be picked during import.
- Builds without rolled lines (only bases) import as well. Their Rare bases are highlighted from item level 82.

### Changed
- Easy Mode Leveling hides Normal and Magic gear from item level 20 when you have Build focus picks or an imported build. Without either, nothing is hidden by this rule.
- Easy Mode Endgame and Uber Strict hide rules also apply to an imported build without Gear picks. With Gear picks nothing changes.

### Fixed
- Easy Mode: Truesworn bases of Rare rarity are highlighted too (before, only Normal and Magic ones were kept).
- Build import keeps Rare Ashen and Gnome-made bases visible above the import's hide rules.
- Build import: Skill level lines take the build's tier in Endgame and Uber Strict, like other build lines. Leveling is unchanged.
- Build import: an item with two matching core lines of the build's item type is now highlighted even when those lines fell into different rules before (for example, Rings with many core lines). Builds that would need too many rules keep the previous grouping, so the 200-rule limit still holds.

## 2026-11-25

### Added
- Game data of Patch 90 (local game files): 49 more bases, 14 more uniques, updated drop weights, the Hewing Axe and the Signet names.
- New affix "X% faster Energy Shield Recharge" (amulets, belts and Energy Shield armour), also in the Easy Mode Energy Shield group.
- Easy Mode: new "Chaos" button under Ailments.
- Easy Mode: 9 rules keep every Rare Ashen and Gnome-made base highlighted in Ash colour. They sit below your tier highlights and above every hide. Switch: "Highlight Rare Ashen and Gnome-made" (on by default).
- Easy Mode: optional "Hide Normal and Magic Dwarven Runes" (off by default). Sell does not work on Dwarven Runes in the game, so it hides them.
- Copy filter code and Share Filter Link check the 200 rule limit when the filter leaves the page. Over 200, the page offers a safe merge of neighbouring rules (nothing is copied until you confirm) or tells you it cannot fit. The game cuts a pasted filter at rule 200 and drops the rules after it. Editing is never blocked.
- Order check at copy and share: it warns when a Hide or Sell sits above the Ashen block, when a tier highlight sits below it, and about Sell on Dwarven Runes.
- Share links made offline also carry the game data build and a check hash, and the code from before a merge.
- Rules that can never match are marked "never matches". Nothing is deleted.
- Easy Mode is now three steps: pick a filter strictness (Leveling, Endgame or Uber Strict), optionally a build focus, then keep or hide extras. Uber Strict also keeps top-roll Rare gear (item level 82+) and hides the other Rares. A badge shows Leveling, Endgame, Uber Strict, + builds or Custom.
- The language selector now translates the whole page (buttons, tabs, Easy Mode, Drop Test, Import), not only game texts. 28 languages are covered; Thai and the long Guide, About and help texts stay English.
- Leveling now steps its tier limits by item level on its own (under 20, 40, 60 and 75, then 75+), keeping the best tier that can drop plus one more. It only affects the lines of your Build focus picks.
- Leveling always shows "+X to Level of all Skill Gems" (skill level affixes), whatever the tier or item level.
- Advanced editor: choosing an item type now filters the lists at once. The Named line and Not these lines pickers show only mods that can roll on that item type ("Show mods": All mods, Can roll on this item type, Only on this item type), and the Base and Named red pickers show only bases and reds of that type.
- Advanced editor: Defence type narrows the base, mod and red lists as well, together with the item type (for example Body armour + Armour shows plate chests only).
- Advanced editor: "Item kind" splits Shields, foci and quivers in the mod, base and red lists.
- Advanced editor: with bases picked, the mod lists hide mods that cannot roll on those bases, and the red list shows only reds on them. Two switches in the column headers turn this off.

### Changed
- Patch 90 affixes: the top tier of 26 affixes (attack, cast and move speed, leech, on-kill, ailment chance and effect, minion speed, curse effect and limit) now needs item level 84. New Added Damage ranges. Curse limit is rarer.
- Patch 90 uniques: Halo of the Restless Saint and Quarrybreaker Fists drop far less often; the Ashen-style Rotfang Cleaver, Codex, Quiver, Claw and Fist uniques now sit on their normal bases.
- New layout: centred 1280px page, calmer top bars, equal cards and one slim status bar with the rule count (X / 200) on all tabs.
- Leveling keeps 2 tiers (was 3). Lines without any tier limit, such as the Max Resistance lines, stop showing from item level 75 in Leveling.
- The Easy Mode rarity-0 catch-all no longer hides Normal and Magic gear when only one of them is hidden; it now has separate Hide rules for each.
- Named lines: the tier limit and the line counts (n, Any N, All of them) now count only the named lines, as the game does. Without named lines they still count all lines. Top roll still looks at the whole item.

## 2026-11-24

### Added
- Game data of Build 89: 106 more red uniques (including 12 new chase reds) in the pickers and the Drop Test, plus the new Entropy affixes (Entropy Multiplier, Entropy implodes sooner, Implosions ignore Chaos Resistance).
- Easy Mode: new Chaos button under Ailments with the Entropy lines.

### Changed
- Drop weights and flags of a few existing uniques follow Build 89 (for example Kimono, three uniques that no longer count as sold-only).
- Red labels no longer show internal ids for the new Afterimage uniques.

## 2026-11-23

### Added
- Game data of Build 88: 42 more red uniques (16 normal reds, 7 chase reds and 19 Primal versions) in the pickers and the Drop Test.
- Module & Rule Organizer: the Modules button opens a two-pane window with your modules on one side and your rules on the other. Reorder by dragging a row (on touch: press and hold) or with the arrow buttons, tick several modules at once, use tags, and collapse or expand all cards. Create and Import sit at the top of the library.
- Advanced Mode: the preset, order check, rule list, What happens, Item conditions and Look and sound areas can be folded, and the page remembers which ones you closed.
- Sound select: a Play button previews the chosen sound (the sound files are not included yet, so it shows a short message for now).
- Affix database export (JSON and CSV) and an Easy Mode matrix, generated from the code.
- Notes next to the controls: SHOW* lines in the Drop Test, "Sell is not confirmed in the game", and the difference between the game code and a share link.

### Changed
- Easy Mode groups are reorganised: attributes sit under their defence group, max resistances and Physical taken are under Resists, and some lines are excluded. Separate rules per pick are now the default.
- Idol tiers were checked against the game files (Grand tier item levels, two wrong Grand tags, one line alias). Idol rules in Easy Mode never carry a tier limit.
- All fold and arrow controls use the same chevron icons with a gold hover. Clear filter is set apart from the other buttons, and the language select looks like the other selects.
- "The Ninefold Wound" is now called "The Ninth Cut", as in the game.
- Drop weights of existing reds follow Build 88 (24 reds can no longer drop in the Drop Test, a few drop less often or more often).

### Fixed
- Easy Mode: Hide magic no longer limits Idol rules to Rare. Idol rules match any rarity.
- Module Insert stayed disabled after switching from Easy Mode to Advanced Mode.
- Update message and toasts were hidden behind the organizer window.
- In the Organizer, the module list overlapped the rules column on narrow screens.

## 2026-11-22 (8)

### Changed
- Named line pickers: lines that roll on the weapon itself (Adds X to Y Damage, Increased Physical Damage) now say "(local)", for example on bows. The Adds Physical, Fire, Cold and Lightning Attack Damage lines show a "?" that explains they roll on quivers, gloves, rings, amulets and boots, not on the weapon.

## 2026-11-22 (7)

### Added
- Penetration lines (Fire, Cold and Lightning, one-handed and two-handed, and the Elemental amulet line) with their four tiers from the game files. Easy Mode uses them for its tier limits. They do not drop in the Drop Test, because the game loads them only while a game switch is on.
- Easy Mode: the Bow / Projectile pick now covers bows and quivers (Adds Physical, Fire, Cold and Lightning Attack Damage, Increased and Added Physical Damage, Attack Speed, Crit Chance, Crit Multiplier and +Level of all Skill Gems). Before, it had no gear lines at all.

### Changed
- Easy Mode puts a line without a tier limit into a rule whose limit already covers all its tiers, so some picks need one rule fewer (for example Attacks + Cold at Rupture Level 60: two rules instead of three).
- Reds that share a name are told apart in the picker: Primal copies show "(Primal)", the Signets of the Lost Order show their variant.

### Fixed
- The pick lists stopped after 4 entries. They now allow the game limits again: 6 named lines, 6 not-these lines, 12 bases and 12 reds.
- "X% increased effect of your Vows" was listed twice.
- Thunderwake Maul uses the right base (Mace 1h 2) and level 10 in the Drop Test.

## 2026-11-22 (6)

### Added
- Module library in the Editor: built-in modules for armour base tiers, defence types, chase reds (including Shard of the Fourth Spark and Mardoth's Last Pebble), caster affix control (hides Adds X to Y Cold Damage and Adds Fire / Cold Attack Damage, keeps Cold Damage to Spells), Dwarven Runes and Quivers, gems and cleanup. Search by name, description, category, base or line, and filter by category.
- Before a module is inserted you see how many rules it adds, the total out of 200, the insert position, and a warning if it would pass 200 rules or earlier rules would catch its items first.
- Modules that are too long are split into several rules at the game limits (6 named lines, 12 bases, 12 reds, 6 not-these lines). "Any N" and "all" rules are never split.
- Your own modules: save from selected rules, rename, edit, duplicate, delete, add a description and category, copy and share. Module and rule names stay in your browser and in shared files, never in the game code.
- Sell asks for confirmation when it is used for Hide Magic, Hide Normal or custom rules, because a broad or misordered Sell rule can sell items you wanted.

### Changed
- Cleaner look: duplicate styles removed, hover and focus colours fixed, long names wrap inside lists, the Drop Test control bar scrolls on short windows, and dialogs and messages are no longer covered by help tooltips.

## 2026-11-22 (5)

### Added
- Gems rules in the Editor and in Easy Mode: Hide gems or Sell gems (Type Gems, Rarity Any, no other condition, as the game allows). The Drop Test shows gems and support gems; currency, runes, gold, flasks and uniques are never hidden.
- "Vow effect" in Has a line (group 27), linked to the named line.
- Easy Mode: a Gems setting (off, Hide gems, Sell gems). Fire and Cold picks now include Adds Fire and Cold Attack Damage.

### Changed
- Any N of them only counts named lines. For bases and reds the game keeps it in the code but ignores it, so Oathfilter blocks it there. It needs at least 3 lines.
- Oathfilter writes the conditions of a rule in the order the game exports them (Bases, Named lines, Not these lines, Tier, Count lines, Lines needed, Defence type, Item level, Quality, Gold, Max gold, Reroll, Not these reds, Reds, Unique, Rune tier). Codes you import keep their own order.
- Easy Mode only shares rules between picks when the filter would pass the 200 rule limit, so every pick keeps its own rules and colour.
- The Sources text now says: game files from build 87, public API checked at build 86.

## 2026-11-22 (4)

### Added
- Patch 87 filter options in the Editor (More conditions): Defence type (Armour, Evasion, Energy shield and the three mixes), Count lines of type (Prefix or Suffix lines only, for Tier and Lines), Not these lines (up to 6), None of these for bases and reds, and Any N of them for named lines.
- Item types Dwarven Runes and Quivers. Type 9 is now "Shields, foci & quivers".
- New named line: Vow effect (amulet suffix). Two missing lines, Adds Fire and Cold Attack Damage, were added too.
- Easy Mode: the Defences chip is split into Armour, Evasion and Energy Shield.
- Drop Test: 34 new Core Touched armour bases, 52 new reds (including the chase reds Shard of the Fourth Spark and Mardoth's Last Pebble) from game build 87.

### Changed
- New list limits as in the game: 6 named lines, 12 bases, 12 reds and 6 not-these lines per rule. The rule limit is 200.
- Easy Mode puts six lines into one rule instead of four, so the filter needs fewer rules.
- Easy Mode has a new layout: full width, a result bar at the bottom, grouped chips with a check mark, a Clear all button, and new chip icons and hover and selected states.
- Advanced Mode: modules start collapsed, an "Active only" toggle, a one-line summary on each rule, a badge when More conditions are set, a dimmed look section for Hide and Sell, a Clear link and Esc in the picker search. The RULES column stays in place while the rule editor scrolls.
- Rule editor: the Base, Named line and Named red pickers line up, Normal rarity dims Roll quality and Lines needed with a note, and More conditions are grouped into Level & tier, Item properties and Special flags. Changed dropdowns are highlighted.
- The tooltip text now says Good roll = T1-T2 and Top roll = T1, as in the game's filter text.
- Imported codes keep the key order they came with. Oathfilter writes new codes in the order the game uses.

### Removed
- The drag handle on rule cards (rules can still be moved with Alt+Shift+Arrow and by dragging the card).
- The Privacy & technical section, the privacy wording in the footer and the privacy section in the README.

### Fixed
- Ids that the game writes with a capital letter (Life, Mana, Bow_1) are now found. Before, their names were missing and the rule did not match in the Drop Test.

## 2026-11-22 (3)

### Changed
- Easy Mode: the Life chip is split into three chips. Life keeps only +Life. Mana (+Mana and Mana Regen) and Leech & Regen (Life Leech, Mana Leech, Energy Shield Leech and Life Regen) are new. If you had Life picked before, only +Life stays, so pick Mana or Leech & Regen again if you want them.
- Easy Mode: all chips now use the same colour (white), and picks share rules. Lines from several picks fill the same rule, four lines per rule, with the same result as before but fewer rules. With all chips picked, the filter fits in 37 rules instead of falling back to one shared colour and list.

## 2026-11-22 (2)

### Changed
- Easy Mode: Rupture Level now stops at 84. Item level 84 is the highest tier level for affixes, so 90 never gave anything new. A saved 90 is loaded as 84.

### Fixed
- Easy Mode tier limits were too loose in some rules, so a rule could show "T2 or better" where "Best tier only" should give T1. Two causes: a line without known tier data (for example fire_pen95_2h) took the whole rule's tier limit away, and Idol lines with the same text loosened the limit for gear. Such lines now get their own rule, and Idol lines no longer count for gear.

## 2026-11-22 (1)

### Added
- Modules can be shared as a link ("Share" on a module, Copy link or Copy for Discord). A shared link can be inserted into your own filter from the share preview ("Insert into my filter"), at the top, after the selected rule or at the end. An insert that would go over 40 rules is blocked.
- Easy Mode: new AoE chip (under Other). It keeps gear and Idols with the "increased Area of Effect" line.

## 2026-11-21 (11)

### Added
- Clear filter button next to Share (Advanced Mode). It removes all rules, and Ctrl+Z brings them back.

## 2026-11-21 (10)

### Added
- Modules (Editor, Advanced Mode): save one rule, several rules or your whole filter as a reusable module. Insert it at the top, after the selected rule or at the end, or replace your filter with it ("Replace filter", Ctrl+Z brings yours back). Modules keep rule names, MORE options and all rule fields. An insert that would go over 40 rules is blocked, with a preview like 27 + 16 = 43 / 40.
- Shared filters can be saved as a module from the share preview.

### Changed
- Local filters are now modules. Your saved local filters are copied into Modules automatically.

### Removed
- The Local filters section in the Import tab.

## 2026-11-21 (9)

### Changed
- Screenshot reader: works with other game languages (beta). The text is translated back to English before reading, and the text reader language follows the Language selector. It still works best with the game in English.

## 2026-11-21 (8)

### Added
- Language selector in the header: affix lines, item bases and unique names can be shown in any of the game's 30 languages, using the game's own texts. The page itself, the filter code and shared filters stay English. Search in the pick lists finds both the translated and the English name.
- Easy Mode: Holy chip (Holy Damage exists on Idols only, so it adds an Idol rule)

## 2026-11-21 (7)

### Changed
- Easy Mode: when Normal and Magic gear are both hidden, the last rule ("Everything else") now hides Rare gear only. Normal and Magic are already hidden by the rule above it, so the result is the same, but the filter code is cleaner.

## 2026-11-21 (6)

### Changed
- Easy Mode: "Elemental" and "Damage over time" are replaced by Physical, Fire, Cold, Lightning, Poison, Bleed and Ignite. The picks are grouped into Playstyle, Damage type, Ailments and Other. Saved Easy Mode picks are converted automatically.
- Easy Mode: a damage type or ailment narrows Attacks and Spells. With Spells + Cold, Fire and Lightning spell lines are no longer kept, so gear that only has those lines is hidden. Gear that also has another picked line (for example Spell Damage) stays visible. Spells alone still keeps every Spell line.
- Easy Mode: Attacks now also keep flat Fire, Cold and Lightning damage on weapons. Shock, Chill, Freeze and Penetration lines belong to their element.

## 2026-11-21 (5)

### Added
- Small ? help buttons next to Easy Mode, Rupture Level, Tier strictness, What I want to see, Copy filter code, Share, the rule order, Hide, Sell, More conditions, the screenshot reader, the tier marker, the Sell counter and Local filters. They open on hover, keyboard focus or click/tap and close with Esc.
- The Guide explains Easy Mode (Rupture Level, Tier strictness, picks, preview) and the Drop Test Easy preview.

### Changed
- Easy Mode texts for Rupture Level and Tier strictness are shorter and clearer. The result panel has a collapsible Details section and the controls are wider.
- Messages that appear in several places now use the same wording (rule limit, Undo, Sell not confirmed, copy blocked, browser storage full). Too many rules in Easy Mode now reads "Too many rules: n / 40. Uncheck some options."
- Local filters and Import now point to Copy filter code instead of the old Export.
- The Guide says that Ctrl+D and Alt+Up / Down work in Advanced Mode only.

## 2026-11-21 (4)

### Changed
- The Drop Test simulates the Easy Mode preview while Easy Mode is on (up to 40 rules), and a line in the Result panel says which rules are simulated.
- The Copy filter code button shows the rule count in red when the filter is over the 40-rule limit.
- Easy Mode changes you have not applied yet can be undone with Ctrl+Z.
- Loading a saved filter that is unreadable, has more than 40 rules or a rule with more than 4 named lines now shows a warning.
- Share links with an oversized payload are refused instead of freezing the page.
- The Easy / Advanced bar, the Share panel and the Rupture Level ticks fit narrow screens and zoomed pages better.

### Fixed
- Ctrl+D and Alt+Up / Down no longer change your hidden Advanced rules while Easy Mode is on.
- A share link shown in the Editor is hidden as soon as the filter changes.
- Ctrl+Z no longer undoes your filter while you type in a form field or work outside the Editor.

## 2026-11-21 (3)

### Changed
- Easy Mode uses affix tiers instead of an item level floor. Rupture Level (slider, Any to 90) tells the page which affix tiers can drop at that level. Every gear pick gets a tier limit per line (Keep tiers: best tier, best 2 or best 3), so gear with only low lines is hidden. Idol rules are not affected.
- The update box shows "What's new" below its buttons. After a reload, the same box shows the changes once instead of a separate box.
- Copy filter code and Share are now two buttons in the Easy / Advanced bar at the top of the Editor. In Easy Mode, Share first replaces your filter with the Easy Mode rules. The Import / Export tab is now just Import, and the top-right Copy button and Download .txt are gone.

### Fixed
- Easy Mode no longer fails with too many rules when you pick many options. Over the 40-rule limit, your picks share rules and one colour (43 rules become 33 with every pick on).

## 2026-11-21 (2)

### Added
- Update box shows what is new. When a new version is ready, the box lists only the changes since the version you have. If you dismissed it and reloaded later, a one-time "Oathfilter was updated" box shows what changed since your last visit. Nothing is sent anywhere.

### Changed
- Easy Mode picks follow your Magic setting. While Magic gear is hidden, every match rule (gear, Idols, level floor) uses Rarity Rare. When Magic gear is not hidden, they use any Rarity. Magic gear is now hidden by default.
- Easy Mode rule order: the Hide rule for Normal and Magic gear now sits after your picks and before "Everything else", so shown matches are never caught by it. With only a level floor it still comes before the floor's Show rule.

## 2026-11-21

### Added
- Easy Mode. A big **Easy | Advanced** switch at the top of the Editor. In Easy Mode you set a Rupture Level floor and click what you want to see, and the page builds the whole filter for you.
  - Rupture Level steps 10, 20, 30, 40, 50, 60, 70 and 84+, with an adjustable "item level = RL + offset" assumption and a level floor (Off, Relaxed, Normal, Strict). RL = item level from RL 10 is reported by players and not confirmed in the game files.
  - One list of picks: Attacks, Spells, Minions, Damage over time, Elemental, Curse / Vow, Move Speed, Melee, Slam, Bow / Projectile, Chain, Trap, Totem / Ballista, Channelling, Orbiting, Life, Resists and Defences. A pick keeps the matching gear and the matching Idols and hides the other Idols. Picks without gear lines only change Idols.
  - Hide Normal gear and/or Magic gear. "Always keep" for Core-touched, Rune bases and Truesworn bases. Show or Highlight for your picks.
  - Lines that two picks share (for example crit chance) are listed once, so they never waste a Named Line slot or a rule.
  - The page chooses the strategy: only a few Hide rules when nothing else restricts the loot, otherwise Show or Highlight rules first and "Everything else" as the last Hide rule.
  - A result panel with the rule count of the active filter and of the Easy Mode preview, the strategy, the rule list and warnings for rules that can never be reached. When a result would need more than 40 rules, it shows an error with the exact number and does not apply it.
  - "Copy Easy Mode filter code" in the result panel copies the preview rules without applying them.
  - Easy Mode never overwrites rules you changed in Advanced: it asks first, and Ctrl+Z brings your previous rules back. Its settings are stored in your browser only.
- Check a drop screenshot (Drop Test). Paste, drop or choose a screenshot of a drop or tooltip. The text is read on your device, you can fix it, and the page finds the first matching rule top to bottom (rarity, type, item level, tiers, lines). If the tooltip names a rule, it is compared with the result. Things the screenshot cannot show are listed as open points. It recognises rune bases, skips runes and jewels with a note, and reads right-aligned tier markers and wrapped lines. The first scan downloads the text reader (tesseract.js) once; your image is never uploaded.

### Changed
- The top-right "Active filter" badge shows the rule count of the filter you have now. The "Copy filter code" button is hidden while Easy Mode is open, because Easy Mode has its own copy button.
- Copying a filter with more than 40 rules still works, but now warns that the game takes 40.
- "Any gear" no longer matches Idols in the Drop Test, like in the game. Rules for Idols need the Idol type.
- Hide now works on Idols in the Drop Test, like in the game.

### Fixed
- Drop Test: loot on the ground view no longer overlaps or runs outside the stage when you zoom or resize the window. The stage scrolls when there is more loot than fits.

## 2026-11-20

### Added
- Optional rule names. Give each rule a name in the Rule Editor; it shows in the rule list and the Drop Test log. Names are never part of the game code.
- Local filters in Import / Export: "Save existing filters" and "Load existing filters". Filters are stored in your browser only, with rename, delete and a confirmation before replacing your current filter. Undo brings the previous filter back.
- The Drop Test log shows which rule (`Rule #N`) showed, highlighted, sold or hid an item, or that no rule matched and the item is shown normally.
- Rules can be dragged and dropped to change their order, and removed with the red X next to the rule number.
- Sell action for rules (marked as unconfirmed, since the game's exact behaviour is not known).
- "Any of them / All of them" for the mods you pick on a rule.
- Guide and About cards can be collapsed.
- More Named Lines: Riven lines, Penetration lines (Fire / Cold / Lightning, Elemental on amulets) and "increased effect of your Vows". Lines that only exist while a game switch is on are tagged "switch-dependent".
- Searching Named Lines now also finds raw game terms and ids, and several words must all match.
- Pick lists keep their scroll position when you select or deselect entries.
- Share links: "Create link" in Import / Export makes a short link to your filter and its rule names. One click copies it as a Discord link. Opening a link shows a preview (rule count, rule names, how often it was opened) and lets you replace your filter or save it to your local filters. Sharing the same filter again gives the same link. If the share service is down, an offline link is created instead. Your game code is never changed by this.
- Rule preview: hover over a rule in the list to see its named lines, bases, reds and conditions. Shows "Any of them" or "All of them", shortens long lists and says so when no specific mods are picked.

### Changed
- All lists are sorted alphabetically: item types, line groups, sounds, colours, presets, saved lists and filters, and picked lines. Your own rules keep your order.
- Local filters hint now says that saving there uploads nothing.
- The Drop Test is now described as a rule test, not a drop-rate simulation. Guide and About are regrouped and easier to scan.
- The "new version available" prompt is centered on screen with a light backdrop and works with the keyboard (Esc = remind me later).
- The Sell counter only appears when a Sell rule exists or Sell samples were counted.
- The Rule Editor no longer shows test-drop hit counts or the roll strip.
- Named Lines, Bases and Reds are sorted alphabetically by their readable text.
- Affix texts are shown in plain readable form (no template syntax like `#|plural(...)`). Long entries are shortened in the list, with the full text and game ids in the tooltip.

### Removed
- The "Readable" export view. The export area now shows the game code only.

### Fixed
- Attack Speed is now one Named Line, as in the game. It used to show twice ("Attack Speed" and "Attack Attack Speed").
- The Named Lines list no longer stops after 80 entries, so every line can be found.
- Searching in the rule list now filters while you type.
- Copy fixes: stray empty brackets, doubled spaces, and the lone dot before "Source on GitHub".
