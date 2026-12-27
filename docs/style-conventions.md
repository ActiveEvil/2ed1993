# 2ed1993 — style conventions

The single reference for how rules on this site are written and marked up. Every
item here is settled and verified true site-wide, not aspirational. Supersedes
the convention sections scattered through the audit documents.

Last verified 29 July 2026. Heading-level rule (Markup 2) and the Sources
section revised 2 August 2026; source-hierarchy rule and the series-enumeration
exemption added 3 August 2026. Two schema facts added to Working practice
3 August 2026. Revised 8 August 2026: the card-face chart rule (Markup 7),
the em-dash spacing rule (Markup 9), the codex-over-base-game ruling (Sources),
the OCR section, and five Working practice entries. **Revised 13 August 2026:**
Markup 1 scoped honestly; the entity whitelist completed (Markup 9); typography
now enforced and clean across every HTML column, not just `rules`; the noun/verb
clarification on "die"; the pronoun rule's named-character boundary; the
verification suite is now a script (`scripts/verify/verify.py`) and its section
here rewritten; two new Working practice traps; the fan-compilation detector
role made permanent (Sources §4). **Revised 14 August 2026:** the pronoun rule
refined and the dice-naming rule added (Voice); the named-dice markup rule
added (Emphasis); one verbatim formula added (`hits on a d6 roll of`).
**Revised 15 August 2026:** the no-code-comments instruction restated by Thomas
a third time and its Working practice entry hardened; a duplicate
`images.file_name` added to Known data defects. **Revised 17 August 2026:** this
file moved into the repo at `docs/style-conventions.md` and is canonical there;
two Working practice entries added (git stash over the bridge, Prettier and
markdown); the `/design` second-person exception added (Voice); the
custom-property substitution trap added (Working practice); the
justification-and-table-advice rule added (Sources). **Revised 19 August
2026:** the `/design` second-person exception dropped from Voice — granted
17 August, never used once the page's copy pass removed every instance, so
second person is now permitted only in asides and `the-golden-rule`.
**Revised 24 August 2026:** the card-face red
contrast rule and the `--card-stripe` rule added to Working practice; the
`/profiles` names-and-links rule added to Sources.
**Revised 22 August 2026:** the datafax rule and the points-in-rules ruling
added to Sources; the chart-suffix rule extended in Heading naming to name
whatever roll resolves a chart; the exemption-rekeying trap added to Working
practice; the section-naming rule added to Heading naming after the
`Rules by subject` rename; the rulebook-unless-a-Q&A-supersedes instruction and
the Studio-house-rule distinction added to Sources; five Working practice entries
added from the paragraph-audit write (fingerprint verification, the `&`-to-`and`
anchor slug, psychic cards carrying no markup, the obligation to re-read every
text when a term's meaning changes, and the risk carried by a review's own fix
pass); the
`--no-optional-locks` entry corrected in Working practice; two Known data
defects closed on re-measurement — the leading spaces in
`weapon_profiles.short_to_hit` (zero rows now) and the duplicate
`images.file_name` (no file name is shared by two rows anywhere in the table).

**Revised 6 September 2026:** charts span the content column (Markup 7 and
The prose measure); the 36rem chart width is superseded.

**Revised 1 September 2026:** the threshold form added to the dice-naming rule
(Voice); the link-and-capitalise rule and the `Targeter` capitalisation added
(Emphasis and linking); two Working practice entries added — the row-count guard
on a batch write, and running the gates on both sides of a write.

**Revised 17 September 2026:** the aside rule scoped against the footnote and
house-rule shapes, which it had been read as forbidding (Voice); Markup 1
extended to `unit_categories.note`, with the three wrapping constraints that
column's block form carries; Sources §3's worked example replaced, the quotation
in it having been the fan compilation's and not White Dwarf's; a known gap
recorded in Standing verification suite, where Markup 1 now claims more than
`verify.py` checks; that replacement itself corrected, the line the OCR lost
having been recovered on 16 September and the Overwatch turning permission
reinstated at the firing moment; Sources 5 added, recording the four
profile-notation rulings (`*` for `Special`, `User` for `As user`, `Varies` for
`Various`, and `S+D6` for a close-combat weapon printed `Var` with Strength
`As user`).

**Revised 23 September 2026:** Markup 1 records that the two banner intros and
`wargear_categories.rules_intro` hold `<p>`-wrapped block HTML; Markup 9 adds
`wargear_categories.rules_heading` to the plain-JSX fields and records
`rules_intro` as an HTML column.

**Revised 24 September 2026:** Markup 9 records the allowance set `name` and
`singular` and the allowance rule `qualifier` and `label` as plain-text
columns.

**Revised 7 October 2026:** the shadow rider corrected to images and
artefacts; the `text-2xs` caption named as the one exception to the `text-xs`
floor; the wargear card mat recorded in Surfaces and artefacts and in Yellow;
the skip-link decision and the `/design` record added to Shell and tokens;
`design.py` added to the verification suite.

**Revised 7 October 2026 (later):** the skip link restored and Bypass and
focus rewritten; the skip link added to the controls that keep their yellow;
Markup 2's Characteristics case renamed after the new `Numerical
Characteristics` heading; `headings.py` added to the verification suite.

**Revised 8 October 2026:** the weapon-link and discard conventions for the
two card decks added to Sources; the sentence-result exception added to the
card-face chart rule (Markup 7); the vehicle card mats added to Surfaces and
artefacts; the card anchor form added to Markup 5, with the Targeter link
moved to it; card-page fragment links added to `verify.py`.

**Revised 8 October 2026 (later):** the two card pages grouped by
availability, recorded in Surfaces and artefacts; the row filter's
availability facet retired, so a Chip on a card now links to a section.

**Revised 9 October 2026:** the last-result, low-band, total and
characteristic-chart rules added to the dice-naming rule (Voice).

**Revised 15 October 2026:** the `WeaponStrip` made a size container, with
the two-row form below 28rem, recorded in The strip grammar.

**Revised 16 October 2026:** the Source note added beside the aside (Voice);
a linked weapon's rules printed once on a card face, and `origin` as a
card's first printing, added to Sources; `2ed-dark-yellow` on even rows and
on a strip's label bands recorded in Yellow.

**Revised 23 October 2026:** Magazine material added beside the aside
(Voice): the band and spine, `rules.source` and `data-source`.

**Revised 29 October 2026:** the magazine conventions added under Voice:
scope, the citation form and where it lives, the prose register, and
placement in the chapter; a chart inside a `house-rule` section added to
Markup 7; the Targeter sentence brought up to date; the shape count beside
the aside corrected. Later the same day: the origin line on every card and
datafax added to Surfaces and artefacts (CR-8, CR-9); the card anchor
extended to carry the origin, and the strategy, mission and datafax anchors
given the same form (CR-11), in Markup 5; the strategy and mission decks
made one alphabetical run each (CR-10).

**Revised 2 November 2026:** the magazine mark extended to units, whole
lists and army-list entries (Voice): `units.source`, `army_lists.source`,
the head on a profile block and the mark on an entry row. Later the same
day: the mark made the publication's initials in a box in place of the
square, and "optional" dropped from the band and head.

**Revised 4 November 2026:** the removal note (`.mag-note`) added beside the
extension aside, and `data-kind` on the section (Voice); a magazine block
last inside a ProfileFrame inset from the frame; `army_list_entries.note`
made an HTML column (Markup 9, Emphasis and linking); a White Dwarf Q&A that
changes a rule made an aside (Voice).

**Revised 5 November 2026:** `&half;` removed from the permitted-entity list
and inch measurements recorded as decimal (Markup 9).

**Revised 10 November 2026:** the stock transport line left off an entry
sold only as a unit (Sources, BF-23).

**Revised 20 November 2026:** a psychic card may carry a card-face chart, and
every psychic card prints its origin (the psychic-cards paragraph in Working
practice; Markup 7; Sources).

**Revised 21 November 2026:** `weapons.source` added to Magazine material
(Voice), with the mark on a weapon strip and on a weapon's section under
Unique Weapon Special Rules, and the citation set at 10px; the card surface's
exclusion restated in The strip grammar; the weapon checks added to the
Standing verification suite.

**Revised 28 November 2026:** the stock line made the mount's alone, reading
"Mount for…" and printed from `mount_scope`; a transport prints none (Sources,
LB-97, LB-98).

**Revised 27 December 2026:** the no-code-comments entry in Working practice
brought in line with the README: bare ticket tags survive a sweep, and CSS
takes no comments either. The prose comments still in the source were removed
and their reasons recorded here: the magazine and card-face tokens, tables in
prose, faction colours, the scroll offset, APCA and print in Shell and tokens,
and seven entries in Working practice. `database.types.ts` added to the
Prettier ignore list, and `docs/` excluded from Tailwind's scan (Working
practice).

**Revised 27 December 2026:** the Interface copy section added after Voice, for
the words on controls and in messages (LB-298, LB-299); it answers the question
LB-113 carried.

*Dating note: an earlier version of this file dated the 8 August revisions as
6 August. Corrected 8 August.*

---

## Markup

1. **Paragraphs** — `<p>` on its own line, content indented 4 spaces, `</p>` on
   its own line. Exception: inside `<li>`, the inline form `<p>text</p>` stands.
   **Scope, corrected 13 August: this formatting is a `rules`-deck convention.**
   The weapons and card decks store the inline form freely (81 instances) and
   render identically; that is their established format, not a defect. The
   verify script enforces the rule on `rule:*` kinds only.
   **Extended 16 September to `unit_categories.note`**, where all twelve band
   notes take the block form, a paragraph to an idea. Three wrapping constraints
   apply there, and to any later batch in that column:
   1. **A tag is atomic** — never break inside `<…>`.
   2. **A complete `<a href="…">text</a>` is one unbreakable unit** where it
      fits on a line. Where it does not, the break falls immediately before the
      `<a` — never inside the tag, never between the tag and its text.
   3. **118 characters a line, indent included**, so a content budget of 114.
      Row 4 is the reference point and its own longest line measures 117, which
      makes 118 a ceiling rather than a target.
   The first two were learned by breaking them: a plain greedy word-wrap, which
   does not know a tag is atomic, split nine of the eleven values' `<a>` tags
   across the line break. It rendered correctly and was still wrong.
   **Banner and category intros, 23 September.** `factions.description`,
   `army_lists.description` and `wargear_categories.rules_intro` hold block
   HTML, every run of text inside a `<p>`. The 65ch measure is set on `p`, not
   on the container, so bare text runs the full width; in the two banner
   intros, which render into a flex column, each bare run and each bare `<a>`
   also takes a line of its own. Either `<p>` form renders correctly: the
   faction descriptions use the block form, the other two the inline form.
2. **Headings** — `<h3 id="X">Text</h3>`, inline on one line. **Every heading
   carries an id.** Verified: zero id-less headings site-wide — as of 13 August
   verified by script across every text column, not just `rules`.
   **`<h4>` is legitimate for a genuine sub-section nested under an `<h3>`**,
   and is in use in five rules: each individual characteristic under
   `Numerical Characteristics`; the blast-path cases (`Strikes the First Model in its
   Path`, `Draws a Straight Line`) under `Resolving Psychic Powers` and
   `psychic:Vehicles`; `Mission Cards` / `Scenarios` / `Win Conditions` under
   `The Game Steps`; and `Discarding &amp; Redrawing` under `Dealing Psychic
   Powers`. Reach for h4 only when the content is a step or case *within* the
   parent section — not merely because it follows one.
3. **Anchor placement** — ids go on the heading, never the `<li>`. Verified:
   no `<li>` on the site carries an id.
4. **Ids are hand-authored, not derived from heading text.** They may differ
   where that reads better — `Game_Length` for the heading "Decide Game Length",
   `Points` for "Agree on Points", `Winning` for "Determine the Winner",
   `Skimmer_Altitude_Chart` for "Altitude Chart (D6)",
   `Firing_From_a_Fortification` for "Firing Out". Keep them coherent, not
   mechanical.
5. **Scope an id only to disambiguate within a page.** `Victory_Points_Squads`
   and `Vehicle_Draws_a_Straight_Line` exist because their bare forms would
   collide on the same rendered page. **Duplicate anchors across different
   pages are fine and already common** — `psychic#Armour_Penetration` and
   `vehicle-rules#Armour_Penetration` coexist. Do not prefix for that reason
   alone.

   **A card's anchor is its name, every availability and its origin**: the
   availabilities in `availabilities.position` order, then the origin as
   stored, on both card pages: `#Frenzon_Any_Army_Dark_Millennium`,
   `#Scythes_Any_Army_Dark_Millennium` beside `#Scythes_Eldar_White_Dwarf_207`,
   `#Lion_Helm_Imperium_Codex_Angels_of_Death`. The slug rules are
   `generateAnchorId`'s: a colon or an apostrophe becomes a separator, so
   "Codex: Angels of Death" gives `Codex_Angels_of_Death` and "C'tan Phase
   Sword" gives `C_tan_Phase_Sword`. The availabilities were ruled by Thomas
   7 October 2026 (VC-4), when two vehicle cards named Scythes needed telling
   apart; the origin 29 October 2026 (CR-11), when a second Polymorphine
   needed the same. A strategy or mission card, which has no availability,
   anchors on its name and origin (`#Sabotage_White_Dwarf_205`), and so does a
   datafax, whose faction is in its page path
   (`/datafaxes/space-marines#Rhino_Dark_Millennium`). `cardAnchorId` and
   `deckCardAnchorId` in `lib/anchors.ts` compose them, and every link to a
   card, in stored text or in code, uses that form; the stored links were
   rewritten with the code.
6. **Nesting** — a `<p>` inside a `<section>` indents one level, and its
   `<small>` / `<em>` children step in from there. Closing tags each get their
   own line; `</em></small></p>` on one line is wrong.
7. **Charts** — `<section class="chart">`, always
   `grid-template-columns: repeat(6, minmax(0, 1fr))`. A chart *title* spans all
   six columns and carries an id; a *column header* spans fewer and carries none.
   **Charts span the content column** (ruled 6 September 2026): a chart
   carries no `max-width`, and no page component wraps one in a `max-w-*`.
   The historical `max-width: 36rem` was removed from every stored chart the
   same day.

   **A chart may sit inside a `house-rule` section**, in this same form,
   after the paragraph it resolves (ruled 22 October 2026; `rules` 36, 91 and
   100 carry one). It takes the section's measure, and inside a magazine
   extension the stylesheet holds it off the spine.

   **Inside a card face** (the wargear and vehicle card pages render at
   roughly half page width) the constraint is width per cell, not column
   count, and the two cases differ:

   - **Label/value charts run their pairs *down*, span 3 + span 3, never
     across.** A four-band row that reads fine on a rules page collapses into
     wrapped labels and run-together dice at card width. Added 3 August after
     Armour Piercing Ammo's chart failed on mobile.
   - **A characteristics profile runs across, at nine columns**, with the grid
     overridden inline and padding and font size reduced per cell. Single-letter
     headings (M, WS, BS…) and single-digit values fit where "Armour
     Penetration | D6+4" does not, and breaking the line into pairs would
     destroy the one thing a profile is for — being read as a row. Added
     8 August for **Night Wing the Psyber Raven**, the first card whose subject
     is a model rather than an item.
   - **A chart whose results are sentences runs span 1 + span 5**, the form
     of the Out of Control Chart (D6): the roll in the narrow column, the
     result beside it. The label/value split is for short values; a sentence
     in half the card's width wraps into a column of fragments. Ruled by
     Thomas 8 October 2026 for Crystalline Web's Crystalline Spider Damage
     Chart, the first card chart with sentence results. Supercharged Engine's
     chart, whose values are dice, stays at span 3 + span 3.

   Note that **weapon profiles on a card face are not charts at all.** They are
   the `WeaponStrip` on its `card` surface, rendered by the page component,
   not `.chart` HTML — see the strip grammar below.

   **Chart titles always include the word "Chart"** (see Heading naming). Now
   true site-wide: the last four holdouts, all in `weapons` texts (Inferno
   Cannon Hit Table, Catastrophic Coil Burnout, Shokk Attack Gun's Misfire
   Table and its Dreadnoughts/Robots/Wraithguard size chart), were renamed with
   their ids on 13 August after confirming zero inbound links.
8. **Tables** — `max-width: 36rem` at **3 columns or fewer**; omitted above
   that. Functional, not cosmetic: 36rem would crush a twelve-column move chart.
9. **Typography** — entities only, in every column rendered via
   `dangerouslySetInnerHTML`. No curly quotes, no primes, no straight quotes in
   copy, no literal em-dashes, no bare `&` — including inside `href` values.
   **The full permitted-entity list, settled 13 August:** `&quot;` `&apos;`
   `&mdash;` `&ndash;` `&deg;` `&amp;` `&dagger;` `&Dagger;` `&sect;`
   `&times;` `&divide;` `&ldquo;` `&rdquo;` `&uarr;` `&sup2;` `&AElig;`.
   Footnote markers run `&dagger;` → `&Dagger;` → `&sect;`, each in a `<sup>`.
   **Inch measurements are decimal**: `1.5&quot;`, `0.5&quot;`, never a
   fraction entity (`&half;` left the list 5 November 2026; its one use, in
   `rules` 33, was converted the same day).

   **Enforced and clean site-wide as of 13 August**: 29 deck texts (psychic,
   warp, faction, mission, wargear card, weapon and the four Blast rules) held
   literal inch marks, apostrophes, em-dashes and one `↑`; all converted to
   entities by a tag-aware pass that left attribute quotes untouched. **The
   plain-JSX fields are the standing exception** and must keep literal
   characters: `psychic_power_cards.note`, `wargear_categories.note` and
   `wargear_categories.rules_heading` render as `{value}`, where an entity
   would display as text. `wargear_categories.rules_intro`, added beside them
   on 23 September, is an HTML column, so entities and links apply there.
   The allowance columns added on 24 September are plain text as well:
   `army_list_allowance_sets.name` and `singular`, and
   `army_list_allowance_rules.qualifier` and `label`. The allowance generator
   composes them into sentences, so they take literal characters and no markup.
   `army_list_entries.note` is an HTML column from 4 November 2026, rendered
   through `markExtensions` so that it can carry a magazine aside or removal
   note; its existing rows take entities, swept the same day.

   **`&mdash;` is always tight — no space on either side.** Ruled by Thomas
   8 August. The one permitted exception is markup whitespace: three
   `<p class="credit">` blocks put a newline and indentation before the dash,
   which HTML collapses, so they render tight and are left alone.

## Voice

Baseline: **`/general-rules`**.

- **Third person, impersonal.** The subject is the model, the squad, the unit.
  Not "you"; not "the player" unless the decision genuinely belongs to a person
  rather than a piece.
- **Declarative, not imperative.** "A cavalry model moves 10 inches", not "move
  the cavalry model 10 inches". Imperative steps inside an ordered procedure
  list are the established exception (Mole Mortar, Thudd Gun).
- **~19-word sentences**, one clause of qualification, semicolon for a second.
- **Second person is permitted only in asides** and in `the-golden-rule`, which
  is direct address by design. The three vetted asides (Psykers, Running, To
  Hit The Target) are recorded in `scripts/verify/exemptions.json`.
- **Asides are plain `<p>`** — no marker, no dedicated class. Decided 29 July.
  **Scope, corrected 16 September: the rule governs asides and does not reach
  the other two shapes.** Five exist, each with its own job:
  - **Aside** — a remark qualifying the whole note. Plain `<p>`, no marker, no
    class. This is the 29 July rule, which is right about asides.
  - **Footnote** — binds a note to one word or clause. `<sup>` marker per
    Markup 9, running `&dagger;` → `&Dagger;` → `&sect;`, with a `<small><em>`
    body. Ten `rules` rows store this, counted live 17 September, and the
    escalation is in use rather than merely documented: one row reaches
    `&Dagger;` and one `&sect;`.
  - **House rule** — signals that the source does not grant the content.
    `<section class="house-rule">` with its label, styled in `globals.css` and
    listed among the capped elements in the prose measure, so it was designed
    in. It is the site's or the community's suggestion where the books leave a
    gap or a known problem, written as prose for flavour and inspiration. It
    never changes what strict mode accepts, and it needs no official FAQ behind
    it. The Virus Outbreak aside, which sets the card drawer's default, is the
    one exception. On a list entry it goes at the end of the entry's note, not
    on an option row. Ruled by Thomas 12 November 2026 (XL-12).
  - **Magazine material** — rules and extensions taken from Citadel Journal
    and White Dwarf. Marked with a band and a spine: the citation once, in the
    band, and nothing added to it; the spine down the right edge for the
    length of the material; a foot where core text resumes. A whole rule
    holds its citation in `rules.source`, null where the rule is not magazine
    material. An extension is a
    `<section class="house-rule">` whose label names the magazine, with the
    citation in a `data-source` attribute rather than opening the paragraph.
    The House Rule aside is for the site's and the community's rulings only.
    Ruled by Thomas 23 October 2026. Extended 1 November (MAG-4 to MAG-7) to
    army lists: a unit that exists only because of a magazine article holds
    its citation in `units.source`, and its profile block carries the head,
    spine and foot, with the mark on its entry row and no band there;
    a whole magazine list holds its citation in `army_lists.source`, the head
    standing at the top of the list and the spine and foot round its content,
    and its units carry no source of their own. A magazine option on a codex
    entry is an extension aside in the entry's text. Where a magazine entry
    replaces a codex entry in terms, both are shown, the magazine entry's
    note naming the codex entry it stands in for. A unit rule carried only by
    magazine units with one shared citation is marked on the faction rules
    page as a whole rule is. It takes that citation; a rule with a codex
    carrier stays unmarked (CJ8-11a, 22 November 2026). The mark itself is the
    publication's initials, CJ or WD, in a 1px box: in the rail beside a whole
    rule and on an entry row beside a magazine unit. It carries no words
    beyond the initials. Ruled by Thomas 2 November 2026, with "optional"
    dropped from the band and head the same day.
    An aside on a codex entry records an addition: an option, rule, profile
    or restriction the codex entry lacks (MAG-8). A removal, something a
    pre-codex printing had that the codex then dropped or reworked (MAG-9),
    takes the quieter removal note: the same `house-rule` section with
    `data-source` and `data-kind="removal"`, which `lib/magazine.ts` renders
    as `.mag-note` — no head; the citation in the row's ink with the initials
    box in front, then the text; the spine and foot as the aside has.
    `verify.py` accepts `data-kind` only from its known set. A removal note
    goes at the very end of the entry: in `army_list_entries.note`, and where
    the entry has a profile block the renderer moves any magazine block in
    that note to the last place inside the ProfileFrame, inset from the
    frame's border by `--spacing * 2`, so the block's own spine stands clear
    of the frame. Ruled by Thomas 4 November 2026.
    A weapon that exists only because of a magazine article holds its
    citation in `weapons.source`, null otherwise. The field is set on
    whatever carries the weapon: beside a card's `origin` where the weapon is
    reached only through a magazine card, and beside the list's source where
    it belongs to a magazine list. Unlike a unit, a weapon of a magazine list
    carries its own source (WS-2). Neither field is derived from the other,
    but `verify.py` reports a weapon whose source names none of the magazine
    issues among the origins of the cards that carry it. On the weapons page
    a marked strip takes the initials box after its name in the black bar,
    outlined in `2ed-white` as on the mobile Jump list; the head directly
    under the bar, at its own padding so that the citation lines up with the
    name; and the spine down the strip's right edge. The cells, label bands
    and targeted state are unchanged, and the bar and head stay black when
    the strip is targeted. The weapon's section under Unique Weapon Special
    Rules keeps its title, with the initials after it and no rule beneath,
    and sets the head and the prose in a `.mag` block below it with the
    spine and foot. A strip on a card face or a datafax carries no mark
    (CR-9). The citation prints at 10px on a 13px line wherever it appears,
    band, head or removal note; the size is off the type scale by decision,
    and the initials box stays at 12px. Ruled by Thomas 20 and 21
    November 2026 (WS-1 to WS-5).
  - **Source note** — records where two printings disagree, or which of them
    the site follows. An unmarked `<p><small><em>`: no marker, set small and
    italic so it reads as editorial rather than as rule. In use before it was
    written down; recorded 16 October 2026, when `weapons` 68 and 148 and
    `rules` 90 carried it.
  Read as a ban on markers, the aside rule cost `unit_options` 253 its dagger in
  the 15 September sweep. That was the only dagger outside the `rules` deck, so
  nothing else was hit; 253 itself is moot, its content having since been found
  unsourced and withdrawn.
- **Magazine material is written as rule.** The scope is Citadel Journal
  content, and White Dwarf material the magazine frames as optional or
  provisional; second edition only, with reader submissions on the same
  footing as studio articles. A letters-page suggestion the editors did not
  take up is not carried. A White Dwarf erratum or Q&A answer that confirms
  the printed rule is not magazine material and stays an inline citation in
  the rule; a Q&A answer that changes what the rule does is an extension
  aside, cited "White Dwarf 192, p33" with no author status, a Studio answer
  carrying none. Ruled by Thomas 22 October 2026 (MAG-1); the mark 23 October
  (MAG-2); placement 24 October (MAG-3); the initials and the band without
  "optional" 2 November; the Q&A distinction 4 November.
  - **The citation reads publication, page, author**: "Citadel Journal 6,
    p26, reader submission", where "reader submission" stands for any author
    who is not Journal or Studio staff. It is stored once, in `rules.source`
    for a whole rule or `data-source` on an extension aside, and never
    written in the paragraph. The device prints it as written.
  - **The paragraph opens on the rule**, in the site's stock forms ("On a
    1-3", "roll a D6 on the chart below"), with no narrative or editorial
    framing, and the magazine named nowhere but the citation. Words to
    avoid: "offers", "lets", "gives", "is not always gone".
  - **A magazine rule sits where its subject puts it in the chapter**, not
    at the end.
  - **The House Rule aside keeps its House Rule meaning.** An extension's
    label names the magazine; `lib/magazine.ts` marks only those labels, and
    `verify.py` requires each to carry `data-source`.
- **"dice", never "die", as the noun.** Clarified 13 August: the *verb* is
  ordinary English — "should that model die" stands. The script flags only
  determiner+die and "die roll".
- **A roll always names its dice, and states the threshold as `n+`.** Never
  "a roll of 4 or more", and never "a D6 roll of 4 or more" — "a D6 roll of
  4+". Ruled by Thomas 14 August for the naming and 1 September for the form;
  each swept site-wide the same day.
- **The last result of a set is a threshold too.** Where the top band covers
  more than one score it is written `n+`, never as a closed range:
  `1-2, 3-4, 5+`. Where it is the single highest score on the dice it stands
  bare: `1-3, 4-5, 6`. Ruled by Thomas 9 October.
- **A low band of two or more scores is a range.** "On a 1-2", never "on a 1
  or 2" or "on a 1, 2 or 3". Ruled by Thomas 9 October.
- **A total takes the same form as a roll.** "A total of 9+", never "a total
  of 9 or more". Ruled by Thomas 9 October.
- **Charts read by a characteristic follow the same rule.** A chart looked up
  by Strength ends `8+`, not `8-10`. Ruled by Thomas 9 October.
- **No gendered terms.** "crew member", not "crewman" — the last nine
  "crewman"s site-wide (three weapon texts, six psychic cards) were purged
  13 August. Singular *they* for a model or player of unstated gender.
  **Boundary, 13 August: pronouns for a named character are correct** — card
  flavour about Leman Russ keeps "his". The script therefore checks pronouns in
  `rules` only, and crewman/crewmen everywhere.
  **Refined by Thomas 14 August: "Pronouns are allowed only when it is correct
  for the model referenced. If there is no clear pronoun or the reference is
  general to models pronouns are assumed they/them."** Applications settled the
  same day: named characters keep their own pronoun; the Imperial Assassins are
  canonically either gender, so the Assassin card texts use they/them (applied
  across the Callidus, Eversor and Culexus cards); and a noun still beats a
  pronoun where the referent would be ambiguous — Poison Blades keeps "the
  Assassin may strike one of them" because "they" would collide with the enemy
  "them", and the Neural Shredder weapon keeps "touching the Assassin" beside
  "no enemy model".

## Interface copy

The words on the site's controls and in its messages: buttons, field labels,
heads, notes, warnings, errors, empty pages and spoken labels. The Voice rules
above govern rules text and are unchanged. Ruled by Thomas 27 December 2026
(LB-298).

- **No "you" and no "we".** A button or field label is a short command or a
  plain noun ("Send code", "Sign in", "Code"). A message is an impersonal
  statement ("A code has been sent to name@example.com."). Ruled by Thomas 1
  December 2026 (LB-113).
- **Impersonal is not passive.** The thing is the subject and the verb is active
  where it can be: "The link will stop working." A passive stands only where
  nothing else can be the subject: "The list could not be saved."
- **The books' words, never the program's.** A player takes, leads and joins.
  Words that exist only in the code or the database stay there.
- **One word for one thing.** Each thing the builder names has one term, kept in
  the table below, and no line uses another. Two different things never share a
  word.
- **A message is a whole sentence.** It has a subject and a verb and ends in a
  full stop. A colon does not stand in for a verb, and nothing is abbreviated:
  "The limit for Command HQ is 1. The army has 2." (LB-292 · Later (3)).
- **A label takes no full stop.** A button, a field label, a head, and a status
  of a few words ("Link copied", "Unsaved changes") are labels. In a unit's
  options panel a row's sentence takes no stop where nothing follows it on its
  line (LB-157).
- **A line on a unit's block takes the unit as its subject.** It opens on the
  verb and ends in a full stop: "Leading Blood Claw Pack.", "Commands the army."
  (LB-262 · Later, LB-277 · Later).
- **A failure says what failed, then what can be done.** "The code could not be
  sent. Another can be sent now." Where nothing can be done the first sentence
  stands alone.
- **A note that a thing cannot be had gives a reason the player can act on.** It
  names only what the player can reach from that page.
- **While a call waits, the button names it:** "Saving list", "Sending code".
- **A head is a plain group name.** A noun phrase in sentence case, as Heading
  naming has it. The one exception is a head over alternatives, which ends "one
  of" or "*n* of" so that the rows beneath read as a choice (LB-151, LB-264).
- **Points.** A figure on a row takes "pts", as the army list pages print it. In
  a sentence the word is "points".
- **A spoken label starts with the visible word and then names the thing as the
  page shows it:** "Remove Imperial Guard Squad", "Options for Imperial Guard
  Squad". Ruled by Thomas 3 December 2026 (LB-147).

**Terms** (LB-299).

| Thing | Word | Not |
| --- | --- | --- |
| What the player makes | list | army list |
| The book's list it is made from | army list, named where it shows on the player's page ("Codex: Space Wolves") | list |
| A character at the head of a unit | lead: "Leads", "Leading", "Led by" | |
| A character with a unit he does not lead | join: "Joins", "Joined by"; on his own block, "Attached to" | |
| Getting a thing | take, carried, bought, as the army lists word them | |
| A card only one unit can have | held by | held, of anything else |
| A unit or choice with no price in the catalogue | not priced | no price held |

Left out: the order of a count ("Name ×2" against "2 × Name"), which reaches the
army list pages as well.

## Emphasis and linking

- **First mention links, later mentions bold** — per rule, site-wide.
- **No numeric emphasis target.** Mark terms as and when it is logical. The
  `general-rules` figure of ~72 marks per 1,000 words is a description of a
  definitional chapter, not a goal for procedural ones.
- **A term whose definition exists elsewhere should link on first mention**, not
  merely bold. Characteristics link to `/rules/general-rules#<Characteristic>`.
- **Named dice are always title case and bold** — `<strong>Sustained Fire
  Dice</strong>`, `<strong>Scatter Dice</strong>`, `<strong>Artillery
  Dice</strong>`. Ruled by Thomas 14 August; the nine lowercase or unbolded
  prose occurrences were fixed the same day. Two standing exceptions: a linked
  mention keeps the link and drops the bold, since links and strong never nest
  (Space Marine Dreadnoughts), and chart headings carry no strong (Plasma
  Overload Chart). Profile stat cells ("Art. Dice") are cells, not prose.
- **Link and capitalise wherever a target exists.** Every weapon, armour, card
  and rule mention in an HTML column takes its capitalised name and its
  first-mention link, and a series marks uniformly (exemption 4). **The name is
  the one the data holds** — `weapons` records **Multimelta**, not
  "multi-melta", and **Boltgun**, so a vehicle's "bolters" have no target and
  stay unmarked. Where a column is plain JSX (`wargear_categories.note`,
  `datafaxes.note`) the capitalisation still applies and the link cannot;
  `army_list_entries.note` became an HTML column 4 November 2026 and links
  as the rest do. **"Where possible" is a real limit**: inventing a name so
  that a link can exist is content-new, which Sources forbids outright. Ruled by
  Thomas 1 September.
- **`Targeter` is capitalised.** It is a wargear card name and links to
  `/wargear/wargear-cards#Targeter_Any_Army` (the card anchor form, Markup 5).
  Ruled by Thomas 1 September, against the review's recommendation; the four
  lower-case occurrences in the two army lists were raised the same day, and
  the two in `wargear_categories` 5 and 13 on 17 September.

Four standing exemptions from the first-mention rule:

1. **Navigational anchors** — "here", "this", "below", "above" stay links
   wherever they fall.
2. **A second distinct term sharing one target** keeps its own link. "Force
   Cards" and "Warp Cards" point at the same page but are different things.
   Inflections are *not* distinct terms: Psyker / Psykers / Psyker's is one.
3. **Chart and table cells are left alone entirely.** They neither consume a
   rule's first-mention link nor get converted to bold.
4. **A series that enumerates members of a set marks uniformly** — all link, or
   none. Where a sentence selects from a catalogue the reader could look up —
   cards, weapons, wargear, units, missions — mixed marking reads as a category
   distinction ("those two must be different somehow"), not as a spent first
   mention, and that misread survives any reading order. The series therefore
   overrides first-mention, duplicate link and all: `general-rules:Mission
   Cards` links **The Assassins** and **Witch Hunt** twice, once per paragraph,
   deliberately. **Two limits.** A run that merely *coordinates clauses* is out
   of scope — `shooting:Hiding` keeps "Moves or Shoots" as it stands. And **a
   member with no target anywhere does not drag its siblings down to bold** —
   see `Terminator Armour`. Added and audited site-wide 3 August: two surviving
   hits, both named here, both intended.

Not every bold term wants a link. A word can be marked because it is a *category
label* rather than a cross-reference — `Choosing a Target` bolds **Vehicles**
alongside **Monstrous Creatures** and **Human-sized Creatures** as target size
bands, and linking it to the vehicle combat rules would mislead.

> **Charts contain prose.** Result cells hold full sentences. Any text-shaped
> operation must strip chart sections *first*. **And one rule embeds a
> `<script>`**: `how-to-play:The Game Steps` carries the scalable-diagram
> script inline, so any text check must strip script blocks too, or JavaScript
> string quotes read as typography violations. Learned 13 August.

## Heading naming

Settled 29 July.

| Form | Use for | Examples |
| --- | --- | --- |
| **Imperative** | a step in an ordered sequence the reader performs | `Place Terrain`, `Declare Charges`, `Roll Attack Dice`, `Calculate Combat Score` |
| **Noun phrase** | a thing the reader looks up — the default | `Armour Value`, `Hard Cover`, `Vision Slit`, `Penetration Tests` |
| **`<Name> Chart`** | any chart title, always including the word "Chart" | `Skid Test Chart (D6)`, `Structure Damage Chart (D6)`, `Turning Chart` |

- **The resolving roll is named in brackets** where the chart is resolved by a
  roll: `(D6)`, `(2D6)`, and so on. **Extended by Thomas 22 August**, when the
  `Drop Pod Scatter Chart (2D6)` needed a form the convention did not grant; until
  then only `(D6)` was sanctioned. Swept the same day across all 57 live charts:
  none needed a new suffix, and none carried one that its body contradicted.
  `Turning Chart` and `Range Chart` are lookups and carry no suffix. Two charts
  bracket what resolves them without naming dice at all — `Bonus Penetration Dice
  Chart (Attack Strength)` and `Plasma Overload Chart (Sustained Fire Dice)` —
  which is the same convention read widely.
- **Gerunds are not a third form.** They survive only where every noun phrasing
  is worse: `Going into Hiding`, `Dealing Psychic Powers`, `Dealing Warp Cards`,
  `Keeping Powers Secret`, `Leading Squads`, `Determining the Warp Flux`,
  `Firing Out`, `Firing Into Hand-to-Hand Combat`, `Firing On Overwatch`,
  `Shooting From Bikes`.
- **Attack topics take "Attacks on X"**; **test topics take "X Tests"**.
- **A source's own section name is kept** where it is the recognisable handle
  for a reader cross-referencing the book — `The Loss of Psykers`, `Waaagh!
  Power`, `Vehicle Squadrons & Support Weapon Batteries`. This exception does
  *not* excuse a chart title from carrying "Chart" (ruled 13 August, when the
  four Table/bare titles were renamed rather than exempted).
- `Characteristics` uses a fourth pattern carrying the abbreviation —
  `Attacks (A)`, `Ballistic Skill (BS)`. Consistent within that rule; leave it.
- **Card names drop a leading definite article.** Ruled 8 August.
- **A section names a concept, never its contents.** `Before the game`,
  `The turn sequence` and `Factions` all name what the section is. The fourth
  enumerated its categories — `General rules, weapons, psychology & vehicles` —
  and so went stale the moment a fifth category joined it, besides being the only
  one of the four that wrapped to two lines on a phone. **Renamed
  `Rules by subject` 22 August**, the reading being that the first two sections
  organise rules by *when* they apply and this one by *what they are about*. A
  name that lists its members has to be edited every time the list changes, which
  the faction categories would have forced again immediately. Sentence case
  throughout; the index renders them upper case itself.

## Sources

**Source hierarchy — standing instruction, 3 August.** Primary published
material outranks fan compilation, always:

1. **Base rulebook** — the spine.
2. **Faction codexes and supplements** (Dark Millennium, Codex Chaos, Codex
   Orks, Codex Imperialis, Citadel Journal) — authoritative in their domain,
   and a codex may supersede a supplement.
3. **White Dwarf Q&A** — official errata and clarification; use it to resolve
   ambiguity in 1 and 2, not to contradict them. **Standing instruction, Thomas,
   22 August: follow the rulebook unless a Q&A supersedes it.** The Q&A does two
   different things and only one of them supersedes. Where it errata's a rule or
   settles a contradiction between two places in the book, it governs — the
   Overwatch shooting window, and the p20-versus-p22 charge declaration, which it
   resolves as "you charge the closest unengaged model". Where it reports what the
   Studio does at its own table it is a house rule and carries no weight. **Read
   the framing of the answer, not just its content — and read that framing on the
   page, never in a compilation.**

   **Corrected 17 September: the worked example that stood here was false.** The
   permission for a model on Overwatch to turn in place was cut on 22 August
   because the fan compilation introduced it with "at the Studio we play a house
   rule". WD192 p32, read in full on 17 September, carries no such framing — it is
   flat clarification, in the same editorial voice as the Overwatch shooting
   window on the facing page, which the site accepts as errata. A generic
   house-rule sidebar sits in the left margin beside the paragraph, attached to no
   question, and is the likely source of the belief. **A compilation can
   manufacture framing the page does not carry.** The line the OCR lost was
   recovered from the page image on 16 September
   (`claude/claude_wd-faq-recovery-and-corrections-2026-09-16.md`), and the
   permission is printed flat: "A model on overwatch may turn before it fires,
   unless it is shooting a move or fire weapon". It was reinstated by ruling on
   16 September at the firing moment only (`rules.38`, Firing On Overwatch). The
   declaring-moment bar in `rules.41`, "may not move at all, not even to turn on
   the spot", stands, because the column does not address that moment.
4. **Fan compilations — never an authority, and never a source.** Four are
   known: `W40K 2nd Ed BattleBible`, `2nd Ed Wargear.pdf` (deleted 8 August),
   `weapons.pdf` ("The Complete, Concise Rules…", Jason E. Payne), and
   `White Dwarf Q&A.pdf` (ruled a compilation 15 September; moved to the
   detector tree 23 September). **One
   permitted use, ruled permanent by Thomas 13 August: pure detectors in the
   verbatim gate**, because they are clean text where GW's own scans are noisy
   OCR. The standing justification is the shared-typo provenance finding
   (`Force Weapons`, "that be may be used"), which only a clean-text detector
   could have caught. Nothing more, ever — not a source, not a tiebreaker, not
   a fallback when a GW page is missing.
5. **Profile notation — four rulings, 17 September.** (a) The site writes `*`
   wherever a source prints `Special`. `Auto` is a distinct token and is not
   flattened into it. (b) `User`, never `As user`, in the strength and
   save-modifier columns alike, and in both it means the user's Strength.
   `No Save` stays in `save_modifier`. (c) `Varies`, never `Various`. (d) A
   close-combat weapon printed `Var`, `varies` or `variable` with Strength
   `As user` is `S+D6` on the site, never `Varies`. This is derived from the
   close-combat reference table at Codex Chaos folio 145, which prints
   `variable` for every As-user weapon and a written formula only where the
   Strength is fixed; the books' shorthand is the formula, and the site writes
   it out.

**For wargear cards, the codex outranks the base game.** Ruled by Thomas
8 August. Wording, content and legibility conflicts all resolve codex-first;
the codex is also more complete.

- **A card that gives its bearer a weapon links the weapon; a card that
  changes one names it.** Ruled by Thomas 8 October 2026 for both card decks,
  written from the 147 wargear cards, which already follow it without
  exception. Where a card puts a weapon in the bearer's hands, the card links
  a `weapons` row through its weapons join and the face prints the strip;
  where that weapon is an existing one unchanged, the join points at the
  existing row (Battle Claw → Power Fist, Claw of the Desert Tigers → Power
  Sword). Where a card changes or refers to a weapon the bearer already has,
  the text names it with a link and the join stays empty (Ammo Feed, Inferno
  Bolts, Chalice of Lives, Photon Beam Searchlight). On the vehicle deck:
  Heavy Flamer → Heavy Flamer, Storm Bolters → Storm Bolter, Hunter-Killer
  Missile → its own row, Combi-Bolter → a row of its own, and WD207's Ammo
  Feed in its text only. The face prints the rules of each linked weapon or
  armour beneath the card's own text, except where that text already links to
  it: the link is the reference, and the rules are not printed twice (ruled
  16 October 2026, for Combi-Bolter and its Mk 1 Combi-Weapon). A card that
  relies on its weapon's rules, as Hunter-Killer Missile does, does not link
  that weapon in its own text.
- **`discard_after_use` is true when the card's own text takes it out of
  play.** Ruled by Thomas 8 October 2026 for both card decks. A card is
  played, by choice or when a condition is met, and a card that is then
  discarded has been used; so the flag is true where the text discards the
  card, by choice or on a condition, including its item being destroyed,
  burning out or used up. It is false for loss with the bearer, which rule 90
  covers for every card, and for an effect that repeats ("once per turn").
  The face's "Discard after use" line then reads right, the card's text
  saying when. A weapon destroyed by a misfire or similar result in its own
  firing rules is not a discard: the result belongs to the shooting, not to
  the card (Kustom Shoota, Kustom Blasta; ruled 8 October). Read against
  print for all 147 wargear cards on 8 October 2026: five corrections, every
  one false to true, and none the other way.
- **`origin` records a card's first printing.** Ruled by Thomas 16 October
  2026 for every card table. Where a card is printed in more than one place,
  the first printing is its origin, and later reprints are not recorded. A
  magazine origin carries its issue number (`Citadel Journal 2`), as VC-10
  set out.

- **Dark Millennium is in scope.** Two DM gaps remained after 2 August; gap 2
  (Space Marine Dreadnoughts) closed 8 August; gap 1 folds into the vehicle
  data model.
- Fortifications come from the Citadel Journal "Assault" articles, two
  families.
- Where a rule departs from its source, say so in an aside rather than silently
  house-ruling.
- **Check the faction codex before authoring a supplement's rule.**
- **Rules chapters carry system; factions carry entries.**
- **A source's justification and table advice are out of scope.** Author the
  mechanic and the permissions the source grants; leave behind the reasoning
  for a rule, the modelling suggestions, and the advice on how to handle dice
  and models at the table. Ruled by Thomas 17 August on the shooting drafts,
  where "Dice of different colours let both batches be thrown at once" was
  flagged as a house rule rather than a rule. Six further lines went with it in
  the same pass — in-fiction reasons ("amid the smoke and the explosions no one
  picks a particular target"), pace advice ("speeds the game considerably"),
  and the closing justification of the cover-averaging steps — cutting the
  three drafts from 502 words to 335. The same test had already removed Model
  Buildings and the Buildings chapter's closing Special Rules, and it took one
  sentence back out of `general-rules:Buildings` after that rule went live.
  **Permission is not advice**: "players may agree X" is scope and stays.
- **`/profiles` names and links; it does not restate what another page carries.**
  Ruled by Thomas 24 August, twice in one exchange: **points stay off the
  profile**, and so do **armour saves**. A profile shows what a model *is* —
  its characteristics, its model count, and the weapons and armour it carries,
  by name — and every one of those names is a link to the page that holds the
  full entry. Flak Armour's `6+` and `5+ against Blast and Template` live on
  `/wargear/armour`; a squad's 100 points lives with its army list entry.
  **The codex does restate both inline**, so this is a site decision rather than
  source fidelity, and it is the same shape as the datafax rule above: store
  once, render where it belongs. The datafax is the standing exception — it
  carries full weapon profiles because the printed card is self-contained.
  Applied consistently this also keeps the army list's wargear options off
  `/profiles`, since "from the Assault Weapons section of the Wargear List"
  means nothing outside a list.
- **Nothing a datafax carries is restated in a rule.** Ruled by Thomas 22 August,
  and it outranks the points rule below. Capacity, access, fire arcs, deployment,
  points, armour values and a structure's own damage chart all belong to its
  datafax. The rule carries the mechanics, names the datafax, and leaves the
  figures there — **dangling the reference on purpose** until the datafaxes are
  built, at which point every deferral becomes a link.
  `general-rules:Fortifications` already worked this way and is the model. Applied
  22 August across the field defences, the fortification types and the drop pods,
  which cost the field defences four damage charts and every figure it had.
- **A points cost that is not on a datafax belongs in a rule only where it is
  generic.** Ruled the same day. A cost every army pays for the thing the rule
  describes stays — 50 points for a stronghold's teleport jammer. A cost tied to
  one army's list goes with that list: the Imperial Guard command relay and the
  per-army anti-skimmer weapon options were stripped of their prices in the same
  pass and keep their rules, each closing on a sentence saying the cost sits with
  the army list.
- **The stock mount line is not printed on an entry that cannot be fielded as
  a single model.** BF-23, 10 November 2026; the line made the mount's alone
  on 28 November (LB-97, LB-98). An entry with a `mount_scope` prints one of
  three stock sentences ("Mount for any character."). A transport prints no
  stock line: its `transport_scope` is kept for the builder and is not read by
  the page. The renderer leaves the sentence off where the entry's unit has
  profiles and the smallest `models_min` among its base profiles is above 1:
  the Juggernauts, Steeds and Discs of Tzeentch in Codex Army Lists: Chaos,
  each sold in units of 5-10. The entry's own note says how a single one is
  bought, and the stock line alone would misstate an entry sold as a unit. The
  line still prints for an entry whose unit has no profiles (the bikes,
  jetbikes, Vyper, Nobz Bike and Warbike, which have a datafax) and for the
  Warboar and Cyboar, whose profile starts at one model.
- **Content comes from the one page being transcribed, not its army-list
  cousins.** Added 13 August after a Tarantula draft imported "fitted with a
  targeter" from the Codex Ultramarines entry into the Wargear-book rules text.
  "Mechanics exact, expression new" has a blind side: expression-new must not
  become content-new.
- **Six files have genuine text layers** and need no OCR: the four fan
  compilations, Codex Imperialis, Angels of Death. Everything
  else is image-only and needs rendering plus OCR.
- **A text layer can be real for only part of a book.** The Basegame Wargear
  book PDF carries a genuine text layer for ~31 of its 120 pages — the whole
  front half, support weapons included, is image-only. A grep miss proves
  nothing until coverage is confirmed *per page*, not per file. (The corpus is
  unaffected: `build-corpus.sh` classed the book image-only and OCR'd all 120
  pages — 75,254 words, front-half content verified present 13 August.)
- **Image-only PDFs carry a text layer of OCR sludge** that `pdftotext` happily
  returns; confirm a text layer is real before trusting a miss.

**OCR reads prose well and profile rows badly** — established 3–8 August; the
three techniques that help (invert white-on-black, locate by tsv bounding box,
re-render at higher dpi) and the stop-and-ask-Thomas rule stand unchanged.

**Source text is never reproduced verbatim.** Standing instruction, 3 August:
**mechanics exact, expression new.** The whole-site backlog was cleared
8 August (84 unexempt failures → 0; `verbatim-audit-2026-08-08` in the Claude
project, closed) and **the gate is the standing control**:
`bash scripts/verbatim/gate.sh`, wired into the versioned pre-push hook. A run
of 8+ words against the corpus fails unless exempt; 5–7 is normal. Three limits
on the measurement (corpus coverage, paraphrase blindness, OCR noise) are
stated in the audit doc and still apply.

---

## Shell and tokens

Added 6 September 2026 with the design refresh. These govern the page
chrome and the shared components; the prose markup rules above are
unchanged.

### The `--frame` token

Every 4px frame on a page surface is `border-frame`, never `border-black`.
`--frame` is `#000` in all four scheme blocks and in print, declared in each
for the same reason `--stripe` is: a custom property is substituted where it
is declared. `@theme inline` exposes it as `--color-frame`. Borders stay
black in dark mode by decision (6 September 2026); the token exists so that
decision lives in one place. Card faces and the black heads on tables and
charts are surfaces rather than frames and are not on the token. Chips keep
`border-foreground`, so they read as text-coloured outlines in both schemes.

The magazine mark follows the frames. `--mag-strong` is `var(--frame)`, so the
mark is black in both schemes; the rail square takes an outline in dark,
`--mag-outline` set to `--foreground`, so that it stays visible on the page.
On a marked frame the head's text sits on the first-cell edge of the table
beneath it.

`--card-face` is `#fafafa` in light and `#d8d8d8` in dark. A card face is
printed card stock rather than page background: it keeps its dark ink in both
schemes and loses only the glare in dark.

### The prose measure

Rules prose sits at `max-w-prose` (65ch). It is applied by the
`dynamic-content measure` class in `globals.css`, which caps paragraphs,
lists, headings, house-rule asides and blockquotes at `--container-prose`
and leaves charts and tables alone, so a chart spans the content column
(charts are exempt from the measure, ruled 6 September 2026) and a wide table
may exceed the measure. Pages that render short
descriptions (faction, army list) use the same class inside the title band.

### The strip grammar and the abbreviation set

A weapon or armour entry outside a table is a `WeaponStrip`: a black name
bar with the special rules right-aligned in white, then label/value cells,
one labelled value row per profile under a single name bar when a weapon has
more than one. The strip is a size container: once it is 28rem wide (`@md`)
the cells sit on one line; narrower, they fall into two rows, Range and To
hit above Str, Dam, Save Mod and AP, or two by two for the four-cell
close-combat and armour strips, so no value breaks mid-way. The switch
follows the strip's width rather than the viewport's, so the strips on a
wargear or vehicle card keep two rows on a wide screen (ruled 15 October
2026). The cell labels are the one abbreviation set used everywhere a
profile appears: **Range · To hit · Str · Dam · Save Mod · AP**, in that
order. The strip has two surfaces: `page`, framed and ruled in `--frame`
with `--background` cells and the yellow target highlight, on the weapons
and armour references; and `card`, ruled in black with `--card-face` cells
in `text-2ed-black`, inside a wargear or vehicle card face and a datafax
(ruled 6 September 2026, replacing the profile tables and the datafax weapon
data table). On a card the strip carries no `id`, since the artefact is the
anchor; on the page it carries the entry's `id`, `data-search` and
`data-refs`, so anchors and the filter work exactly as they did on the table
rows. Only the page surface takes the magazine mark, for a weapon with a
`weapons.source`; a strip on the card surface never carries it, whatever the
weapon (CR-9, restated for strips 21 November 2026). A marked weapon's
citation joins its strip's `data-search` string, as a card's origin joins the
card's.

### Tables in prose

A table in stored prose, inside `.table-container`, takes the look of
`CharacteristicTable` inside a `ProfileFrame` on the army lists, so a profile
in prose and one in a list are one thing. A row head on the black stays at
body size; a profile name, which the markup sets left on the page background,
takes the name size.

### Surfaces and artefacts

The refresh draws one line through the components. A surface is part of
the page shell and follows the shell grammar: the `Panel`, the `TitleBand`,
the rail and Jump bar, the contents tables and ruled rows, the `SectionBar`,
the dark-blue randomiser, and the `WeaponStrip` on the weapons and armour
references. A surface takes the `--frame` token, casts no shadow, and lays
its rows out with rules and strips. An artefact is a reproduction of a
printed object and keeps its printed cues: the mission, strategy, psychic
power, special warp, wargear and vehicle cards, and the datafax. An artefact
floats on the page with `shadow-lg` or `shadow-xl`, sits in a black 4px frame in
both schemes (still `border-frame`, since the token is black by decision),
holds a coloured mat around a `--card-face` surface in `text-2ed-black`,
and centres its name. Its weapon and armour data is the `WeaponStrip` on
the `card` surface: the black name bar with the special rules
right-aligned, then the labelled cells on card stock, one strip per weapon
or armour item on a wargear or vehicle card and per weapon under the
datafax's "Weapon data" heading. The hit location chart and damage charts stay
black-headed tables on the datafax face. Body prose on a face is left-set, as the printed cards are;
only the name, and the objective labels on a mission card, are centred. The
mats are the deck colours: dark blue for mission cards, dark red for
strategy cards, the discipline colour for psychic powers, mid blue for
special warp cards, dark blue for wargear cards and the faction colour for
a datafax. A vehicle card takes its mat from its availability, as a psychic
power card takes the discipline colour: `2ed-dark-red` for Any Army,
`faction-imperial-guard` for Imperium (the Space Marine cards included),
`faction-eldar`, `faction-orks` and `faction-chaos` (ruled 7 October 2026).
A card with several availabilities takes the mat of the first in "Available
to" order and shows every availability as a chip, so the two Dark Millennium
Imperial cards that Codex Chaos opens to Chaos keep the Imperium mat (ruled
8 October 2026). Both card pages group their cards by "Available to", one
section per availability in position order, with the Jump rail listing the
sections; a card with several availabilities sits once, in the group of its
first, and keeps every availability as a chip (ruled 8 October 2026). The
mission card name sits on its mat in light yellow, the wargear card name
sits on its mat in white with the points beside it in light yellow, as the
printed cards set them, and the vehicle card name and
points sit on its mat in that mat's ink from `lib/factions.ts`. Every other
name sits on the face, in dark blue where the original set the special warp name in mid
blue, because mid blue does not clear AA on the dark-scheme card stock.
Every card carries its origin as stored in the foot row on its mat, in
Crimson `text-xs` at the regular weight and the mat's ink at full strength:
no label, no border, no link. It is the row's left item on the chips' line
where the left is free, which is every card but the wargear card; there the
rarity holds the left and the origin sits directly beneath it in the same
column, with no line added above it. When the chips do not fit beside it they
drop whole to a second line and stay at the right. A strategy or mission
card and a datafax, which had no foot row, gain one holding the origin
alone. The origin is the site's marking, with the rarity and the chips; it
is the lightest type on the card and the only serif on the mat, and it
joins the card's `data-search` string. A card does not carry the magazine
band: the origin line is its only source marking. The strategy and mission
decks are one alphabetical run each, with no origin sections; the
randomiser keeps its origin checkboxes, which read the cards. Ruled by
Thomas 29 October 2026 (CR-8, CR-9, CR-10). The rider to the shadow rule follows from this: shadows belong to images
and artefacts, because a printed card floats on the page. A Panel, like
every surface, casts none.

`ImageWithCredit` is the one image component; `GalleryImage` is gone and
the gallery is a grid of `ImageWithCredit` tiles sharing one `Lightbox`.
Every figure is a button that opens the plate in the lightbox unless
`openable` is false, which it is only where the click already means
something else, as on the faction card. The figure is a container, and the
caption follows it: below 16rem it drops to `text-2xs` in a thinner box,
so the small band plates keep their art. `text-2xs` exists for that
caption and nothing else.

### Yellow

`2ed-light-yellow` means *current or selected* and nothing else: the current
nav item, the current rail item, the current target named in the mobile Jump
bar, the logo ground, and the `:target` highlight, transient by nature, with
`2ed-dark-yellow` on even rows and on a strip's profile label bands (ruled
16 October 2026; light-yellow at 80% read as olive over the black table
ground). Two deliberate exceptions sit on artefact mats and are printed cues
rather than states: the mission card name, and the wargear card points
(ruled 7 October 2026). Notes in a `SectionBar` are white at `font-normal`.
Three controls keep their yellow by decision: the mobile Jump/Close toggle
and back-to-top (7 September 2026), and the skip link (7 October 2026), all
of which sit over content and were yellow before the refresh; the lightbox
buttons keep their light blue for the same reason, over a dimmed page. The
rest — Draw, the filter, the burger — are black or white with a frame. Chips
do not underline or fill on hover.

### Faction colours

Imperial Guard, Chaos and the Necrons take their colours from the datafax
frames rather than the psychic cards, since those factions have no deck. The
Chaos datafaxes are framed in black on every one of the nine cards, so
`faction-chaos` is the near-black the source prints, `#202028`, and stands in
for no other colour. The Sisters of Battle codex is mono throughout and their
one datafax, the Immolator, is greyscale, which leaves no colour to derive: in
`lib/factions.ts` they take the Imperial Agents red rather than a token of
their own.

### The shell: band, rail, Jump bar and filter

Every page is one `Panel` holding a `TitleBand` and then either full-width
content or a rail-and-content row. The band carries the art uncropped at
`aspect-portrait` in a `w-40` column (`w-56` from `lg`), an optional eyebrow
in Plex `text-xs uppercase tracking-widest`, the H1 in Merriweather (the
`Logo` on faction and army-list pages), and, on the home and gallery pages
only, an introductory paragraph. Text never goes below `text-xs`, except the image caption's `text-2xs`
(Surfaces and artefacts).

Pages have a single header type, by decision of 7 September 2026: a
`TitleBand` with an eyebrow, the title and optional art. The eyebrow carries
the section name, a count of what the page indexes, or both joined by a middle
dot, as in `Card Decks · 12 cards · 5 sources`; a bare count reads
`21 chapters`, singular where the number is one. Chip links do not appear
inside a band, since they duplicated the contents table set out immediately
below it. `Chip` itself is unchanged and remains the form for in-page section
and rule links elsewhere.

Merriweather and IBM Plex Sans are display faces and are each loaded at one
weight &mdash; 900 and 700 &mdash; by decision (7 September 2026). Hierarchy
inside the sans layer is therefore made with size, case and tracking, not
weight, and a weight utility on a `font-subtitle` element does nothing: the
refresh briefly loaded Plex at 400 and 600 to demote labels, and those 26
classes were stripped when it was reverted. Crimson Text is the body face and
does carry 400, 600 and 700.

Pages with jump targets use `JumpBar` in `rail` mode. From `lg` it is a
`w-56` sticky rail on the left of the content, headed "On this page", with
the current item yellow and the rail's right rule aligned with the band's
art column; where a page has a filter it sits in the rail under the list
with the row count beside its label. Below `lg` the rail becomes the sticky
Jump bar described next. Index pages space their sections at `gap-12` and
put `gap-4` between a `SectionBar` and its grid.

A target's scroll offset, `--jump-offset`, is the Jump bar's height plus
`1rem`. It falls back to `3em` on a page with no Jump bar, so those pages keep
their original offset.

### The mobile filter

Below `lg` the Jump bar is a sticky black `<details>` at the top of the
content column, `min-h-11`, whose summary shows a framed "Jump" control on
the left and the current target's name in yellow on the right. Opening it
lists the sections, each a `min-h-11` row, and shows the filter field
beneath the list inside the same sticky block; "Jump" reads "Close" while
open. Choosing a section closes the bar and returns focus to the summary; the
bar never closes on its own while the reader is typing, and closing it keeps
whatever the field holds, so the filtered page stays filtered and the count
in the field is the record of that. The `/` shortcut opens the bar if it is
closed and focuses the field; Escape in the field clears it. Matching is
unchanged from the table days: every strip, row or card that carries
`data-search` is hidden when any typed term is missing from that attribute;
a hidden entry's `data-refs` targets stay visible when a visible entry
references them; a `data-group` section hides when none of its entries is
visible; the `data-empty` message shows when nothing matches; and the Jump
list strikes through a section that the filter has emptied.

### Bypass and focus

The page offers two ways past the repeated header. A skip link, the first
stop on every page and hidden until focused, goes to `main`, which carries
`id="main"` on every page. The heading structure serves readers who move by
heading: one `h1` at the start of `main`, and no skipped levels, checked by
`scripts/verify/headings.py`. The skip link was removed on 7 September 2026
and restored on 7 October, after an audit of all 71 pages found a sighted
keyboard user pressing Tab nine or ten times on most desktop pages before
reaching the content. Back-to-top returns focus to the skip link.

### Print

`globals.css` ends in a print block. Two things go wrong without it: sticky
bars are stamped across page one and appear nowhere else, and browsers drop
background colours by default, so a black-backed block prints its white text
onto nothing. The block resets the scheme tokens to their light values, since
paper is light whatever scheme the reader is in, and sets every sticky element
static. Light text takes ink: text in white, `2ed-white`, `2ed-light-yellow`
or `2ed-light-blue` prints in black. That rule is unconditional on purpose, so
that a surface it does not know about still comes out legible. The dark
surfaces give up their background too, for a reader with "print backgrounds"
switched on, who would otherwise get black bars with black text. `hr` is
excluded, because its rule is its background, and the alpha variants take a
selector of their own, since `bg-black` with an opacity suffix is a different
class. A scroll container prints only what is in view, so `overflow-x-auto`
becomes visible and the table runs.

### The `/design` page

`/design` is the rendered record of this section. It shows every component in
`components/`, page assemblies included, and every class under
`.dynamic-content`. Each entry names its source file, and specimens use real
stored content. `scripts/verify/design.py` checks the coverage. The page uses the shell, stays `noindex`, is disallowed in
`robots.ts`, and is kept out of the sitemap and nav. Its scheme switcher lasts
for the visit only and exists on no other page; the site follows the OS. The
scheme tokens, card face, striped rows, house rule and contrast table render
both schemes whatever the switcher says. The contrast table carries the logo
subtitle as exempt under WCAG 1.4.3 (17 August 2026). Its Lc column is APCA
0.1.9, the perceptual measure behind the WCAG 3 draft. Unlike the WCAG 2.1
ratio it is polarity-aware, so light on dark and dark on light with the same
ratio do not score the same. The figure is shown unsigned: the sign only
restates the polarity, which the swatch beside it already shows.
`2ed-light-red` and
`2ed-dark-green` are reserved: declared, shown on `/design`, and used nowhere
else (7 October 2026).

## Working practice — hard-won

**No code comments.** Standing instruction, 3 August; restated by Thomas
13 August when gallery components drifted, and **again 15 August** — "I have
asked you not to leave code comments before, go through and remove any that you
have left" — after 87 comment lines had accumulated across ten files during the
13–14 August sessions. Application code and CSS get no comments;
reasoning belongs in the project docs. Only eslint directives,
deliberately commented-out code and bare ticket tags (`// LB-277`) survive a
sweep; a tag points at the reasoning and carries none of its own
(27 December 2026). Three restatements means this is not a preference to be
re-litigated: **write no comment unless it is a directive or a bare tag.**

**`2ed-dark-red` is a large-text-only colour on a card face.** Measured
24 August: `#ea2323` on `--card-face` is **4.22:1** in light and **3.09:1** in
dark. That is below AA for small text in both schemes, and clears the 3:1
large-text threshold in dark by 0.09. It has always been used legally &mdash;
every occurrence on the site is `text-xl`, and `font-subtitle` is IBM Plex Sans
loaded at weight 700 only, so 20px bold qualifies as large text &mdash; but that
was true by accident rather than by decision, and the first attempt at a denser
datafax put red on `text-sm` table titles, which would have failed both schemes.

**So: red on a card face only at `text-xl` or above.** Below that, use weight and
case in the card's own ink, which measures 13.19:1 light and 9.66:1 dark. Ruled
by Thomas 24 August after the three options were measured; the alternative was a
darker `--card-red` (`#b3141a`, 6.64 / 4.86, passes at any size), left untaken
because it means either a second red token or shifting `2ed-dark-red` under the
wargear cards, mission cards and `/design`.

**The page background measures the same, so the rule is not a card rule.**
`#ea2323` on `--background` is **4.22:1** light and **3.12:1** dark, measured
24 August during the profile layout work &mdash; near-identical to the card-face
figures. The rule therefore generalises: **red at `text-xl` or above, anywhere
on the site.** Below that, weight and case in the surface's own ink.

**The House Rule label is `2ed-dark-blue` in the light scheme, not
`2ed-mid-blue`.** The `.label` is 12px, and mid blue on `#fafafa` measures
3.64:1 against the 4.5:1 AA threshold for small text, so
`--house-rule-accent` is `#005097` there.

**A stripe mixed from `--background` is wrong on a card face.** `--stripe` is
`color-mix(... var(--background) ...)`, and a card face deliberately does not
follow the scheme, so the two disagree. `--card-stripe` was added 24 August,
declared beside **every** `--card-face` declaration &mdash; light, the OS-dark
media query, forced dark, and the print reset &mdash; for the same reason
`--stripe` itself has to be: a custom property is substituted where it is
declared, not where it is used.

**Ask before writing to the database.** Standing instruction from 29 July.
Treat **DDL as a separate permission from row writes**.

**A rewrite pass drifts the conventions it is not looking at.** 8 August:
seventeen spaced `&mdash;` crept in during the verbatim rewrites. 13 August:
new support-weapon texts arrived with "crewman" and duplicate links. 14 August:
the dice-naming sweep itself minted an 8-word fan-corpus run ("blade hits on a
D6 roll of 3+") — a convention sweep can create verbatim runs, so **run the
suite *and* the gate after any batch prose change.**

**Thomas edits the repo too. Check `git status` before touching a file.**
**He edits the database directly too** — 15 August he added eight `images` rows
and wrapped three `factions.description` values in `<p>` while a session was
running. Re-read a table before assuming the shape you last measured.

**A write that matches no row reports success.** Three times on 22 August a
database write returned cleanly and did nothing: twice a rule was dropped from a
long multi-statement paste (`Victory Points`, `Psykers`), and once a `WHERE`
clause carried `&amp;` where the row's name has a literal `&`
(`Vehicle Squadrons & Support Weapon Batteries`). An `UPDATE` matching no row is
not an error, and neither is a `replace()` that finds nothing. **Verify every
write against a computed fingerprint, never against the absence of an error.**
The cheap form is an order-independent sum over the whole table:

```sql
select count(*), sum(('x'||substr(md5(<key>||'|'||md5(<column>)),1,8))::bit(32)::bigint) from ...
```

Compute the same figure locally from the drafts, check it before writing and
again after, and take a mid-write reading on a long run so a miss is localised
to a chunk rather than hunted across the whole set. This is what caught all
three.

**A write that row-level security refuses reports no error either.**
`shareList` and `stopSharing` in `lib/share-link.ts` each read the row back
after the write and throw if it did not take.

**Guard a batch write with a row count, not a `WHERE` clause alone.** Run every
update of a batch as a data-modifying CTE returning its ids, tally the counts
against expected values in the final select, and force an error on any mismatch
so the whole statement rolls back. **Do not write the guard as `1/0`** —
Postgres constant-folds it at plan time and the statement throws whether or not
the guard is violated. Cast a column-derived string instead:
`('GUARD FAILED: '||k)::int::text`, which cannot be folded and names the failing
statement. Established 1 September. **A row may be updated only once per
statement** — two CTEs touching the same row silently lose the second edit,
since both read the pre-statement snapshot; combine the replacements into one
CTE per row.

**Anchors derive from the rule name with `&` written `and` and commas stripped.**
`Dreadnoughts & War Walkers` is reached at `#Dreadnoughts_and_War_Walkers`. A
naive space-to-underscore slug reported two false broken links on 22 August;
under the real rule the only unresolved anchor site-wide is
`/rules/infantry#Terminators`, in the Cyclone Missile Launcher weapon text,
pointing at a page that does not exist.

**Psychic cards carry no markup.** 59 of the 60 are plain prose with no tags at
all; the sole exception is `Eldritch Storm`, which bolds `Scatter Dice`.
Consistency in that deck means using the site's *terms*, not marking them &mdash;
`psychic:Scan` was brought into line on 22 August by writing "automatically
Detected" in bare text, where the wargear cards link both terms. A printed
chart is the one exception (20 November 2026): the Vengeance of Khaine of the
Harlequin deck carries its Striking Chart in Markup 7's card-face form, the
page rendering a card's description through a `dynamic-content` block as the
wargear cards do. Every psychic card prints its origin in the foot row, as the
other decks do (CR-8); the psychic deck page anchors a card on its name alone,
which no two psychic cards share.

**Changing what a term means obliges you to re-read every text that uses it.**
The 22 August split of *Spotted* from *Detected* in `general-rules:Hiding` silently
inverted a sentence in `vehicle-rules:Vehicle Squadrons & Support Weapon Batteries`
&mdash; "the crew cannot be shot at unless detected" became the opposite of the
rule it depends on. Thirty passages outside `Hiding` mention spotting, detection
or hiding. Sweep them all: the check also *vindicated* the split, since
`Holo-Field`, `Cameleoline`, `Stealth Suit`, `Executioner`, `Spy Mask` and
`Sentinel Array` already encoded the distinction the core rule had lost.

**A review's own fixes are the riskiest edits in the batch.** Batch 7 of the
22 August audit was the fix pass for a style review, and three of the seams a
later review found were opened by it; the follow-on sweep repeated the pattern.
Fixing a finding moves text, and moved text strands connectives, pronouns and
list introductions. **Re-run the checks after fixing, not only after drafting**,
and treat a deletion as more dangerous than an insertion.
1 September: the fix pass for the two army-list reviews introduced a dead link
of its own — **Wound** linked to `#Wound`, where the anchor is `#Wounds` —
because the survey that found the anchor had matched a prefix. `verify.py` on
the regenerated dump caught it after applying, not on the drafts before.
**Run the gates on both sides of a write.**

**Scope every string replacement to the block it belongs to**, and check the
removal count against what you expected.

**Entity conversion must be tag-aware.** A blind `replace('"', '&quot;')` over
stored HTML destroys every attribute delimiter in the column. The 13 August
literal-to-entity pass walked each value tag-by-tag (split on `(?=<)`, convert
text bodies only) and was verified with an attribute-damage query afterwards.

**The bridge cannot unlink files**, so `git checkout -- <path>` fails; restore
with `git show HEAD:path > path`. **A plain `git status` leaves an
index.lock** the bridge cannot remove. **The flag belongs to `git`, not to the
subcommand** — `git --no-optional-locks status` works and leaves nothing behind,
while `git status --no-optional-locks` is rejected as an unknown option.
Corrected 22 August, after the wrong form was tried and the plain one then left a
stale lock behind.
**And `git stash` is unusable over the bridge** for the same reason: it half
runs, reports "the stash entry is kept", and leaves whatever was already
stashed in place. 17 August it was reached for to compare a file against its
committed state; the comparison that actually works is
`git show HEAD:path | diff - path`. Never stash to answer a question.

**`pkill -f <pattern>` kills the calling shell** if the pattern appears in its
own command line. Kill by PID.

**The editor's TypeScript is not the repo's.** Write explicit type predicates;
point the editor at `node_modules/typescript/lib`.

**A custom property is substituted where it is DECLARED, not where it is
used.** Found 17 August, and it had been wrong in `globals.css` since the
variable was introduced — with a comment asserting the opposite.
`--stripe` was declared once on `:root` as
`color-mix(in oklab, var(--background) 85%, var(--foreground))`, so both `var()`
calls resolved against `:root` and **a nested `[data-theme]` could not change
it**. The zebra always carried the page's stripe, so a light specimen inside a
dark page struck its rows in dark grey and vice versa; the print block reset the
other four variables and left the stripe on whatever scheme the reader was in.
The fix is to declare `--stripe` inside every scheme block — light, the
OS-dark media query, forced dark, and the print reset — rather than once.
**The reason the other four never showed this** is Tailwind's `@theme inline`:
`inline` means the alias is substituted at use, which is exactly the behaviour
a plain `:root` declaration does not have. Verified in headless Chromium across
both schemes and print.

**`getComputedStyle` returns `oklab()` for a `color-mix()` value, not `rgb()`.**
Found 17 August on the `/design` contrast table, which read `--stripe` back from
the DOM and parsed the first three numbers of
`oklab(0.88187 0.0000401683 0.0000176661)` as if they were 0–255 channels.
The zebra pair reported 1.52:1 against a true 9.66:1, and reported it as a
failure. **Never regex a computed colour.** Round-trip it through a 1×1
canvas — `fillStyle = value; fillRect; getImageData` — which returns
sRGB bytes and lets the browser own the conversion. Plain hex tokens return
`rgb()` and hid the fault, so it only appeared on the one derived colour.

**Prettier does not format the markdown or the JSON here, by decision.**
`.prettierignore` carries `*.md`, `scripts/verify/exemptions.json`, the lock
file, the generated dumps and `database.types.ts`, which is generator output
and would lose its formatting at the next regeneration (27 December 2026).
Two reasons for the first two, both found 17 August: on markdown,
Prettier de-indents a continuation line inside a numbered list item wherever a
backtick span wraps across the line break, which silently changes the rendered
output of this file; and it would explode `exemptions.json` from one readable
entry per line into multi-line objects. Everything else is formatted, and
`npx prettier --check .` passes clean — keep it that way.

**Tailwind builds every class it finds named in a file it scans, and it
scanned this one.** On 27 December a draft of the Print section named two
classes no component uses, and the build emitted a rule for each. `docs/` is
now excluded in `globals.css` with `@source not`, which also dropped
`--color-frame` from the built stylesheet: nothing but this file referred to
it. The README and `scripts/` are still read, so name a colour or describe
the class there before writing out one the code does not use.

**Next.js ignores Back and Forward onto a history entry that lacks its router
state**, and every hash navigation the browser makes itself leaves one behind.
`components/RouterHistory.tsx` keeps the last router state and writes it back
onto such an entry on `hashchange`; `replaceLocation` does the same after a
same-page replace.

**Supabase image transformations accept widths up to 2500.** `deviceSizes` in
`next.config.ts` stops there.

**`lib/supabase` builds its client on import.** `check-item-words.tsx` and
`check-option-words.tsx` import it inside `checkLists`, the first so that it
loads only once the script runs and the second so that a fixture run never
loads it.

**A shared list arrives without its id.** The database function behind a share
link returns none, so `rowsFromShared` in `lib/saved-list.ts` puts the token
in its place.

**The list-editor fixtures are not the live data.** In
`scripts/builder/list-editor-cases.ts`, option 9901, section 9902 and item
9903 are made up (LE-116), as is card 9904 (LE-129). So are the points of
entries 241, 242 and 244 (null), the grades' prices (none), the Legionnaire's
and Pirate Boyz's model counts, and every origin and rarity the brief does not
give. Band 139 is made up as well: live, the Bigboss is in category 49 and the
Pirates in 50.

**Every schema change goes in as a migration.** `supabase/migrations/` starts
from a baseline dumped from the live database on 6 October 2026; add to it with
`supabase migration new` and apply with `supabase db push`, never with SQL run
directly against the database.

**A new table needs RLS enabled and a public select policy.**

**A schema change and the code that reads it must ship together.**

**Identity sequences lag across this schema.** `rules` (2 Aug), `weapons` and
`weapon_profiles` (3 Aug), `weapon_special_rules` (13 Aug — 31 against max 32).
**Assume every table has it until checked**, and check before any insert:

```sql
select last_value from pg_sequences where sequencename = '<table>_id_seq';
```

**Moving a rule between categories silently breaks its exemptions.** Both
exemption files key on `kind`, and `kind` is `rule:<category-slug>` — so a rule
that changes category stops matching its own entry, and the gate begins failing
on runs that were deliberately allowed. Found 22 August, when `Buildings` moved
into `buildings-fortifications` and its whole-text exemption, keyed
`rule:general-rules`, stopped applying: the full-dump gate went from clean to one
unexempt failure across eight runs, all of them the armour-value table the
exemption exists for. **Re-key every exemption for any rule that moves, and run
the gate over the whole dump rather than the changed texts** — measuring only
what you wrote would have missed this entirely.

**Scope every verification query to the whole table**, never to the chapter
being worked in.

**A negative result is only as wide as its pattern.** Fire the pattern at a
synthetic positive before believing a zero. (The verify script was shaken down
on a synthetic five-text sample before its first real run.)

**The Postgres greediness trap** — the first quantifier sets the greediness of
the whole expression; write `[^>]*?` throughout. `.` matches newlines in
Postgres by default.

**Check what a capture group actually swallowed.** **Escape hyphens in
generated patterns.** **Use `\s+`-tolerant patterns for every copy edit.**
**Prefer positional replacement to counted regex.**

**Derive anchors with the full rule, not the shorthand:**

```sql
replace(regexp_replace(regexp_replace(replace(x,'&','and'),
  '[^A-Za-z0-9 ._-]','','g'),'\s+',' ','g'),' ','_')
```

**Line-broken `<a` tags are not a defect.** Count `<a` openers
whitespace-tolerantly or the tally misreports.

## Parked by decision — do not raise piecemeal

- **`equipment_weapons` denormalisation** — ruled 8 August: folds into the
  army-lists rework.
- **A `Twin-Linked` sweep beyond the Tarantula** — ruled 13 August: "park
  until there is an elsewhere." The rule (`weapon_special_rules` id 33) exists
  and applies the moment attack bikes, vehicle datafaxes or further codex
  options are modelled; nothing on the site today needs it beyond the four
  Tarantula profiles.

## Known data defects

- **Mole Mortar profile cells** store empty strings where the printed chart
  says "See special rules" across S/Dmg/Save. Cosmetic, undecided, 13 August.

*The two defects recorded here on 8 and 15 August — the leading spaces and the
duplicate `Blood-Angels.jpg` — were re-measured 22 August and are closed.*
**`images.file_name` still has no unique constraint**, which is what let the
duplicate in.

## Standing verification suite

**The suite is now a script** — added 13 August, superseding the manual table
that stood here. It covers **every prose column**, not just `rules`:

```
python3 scripts/verify/verify.py          # reads scripts/verbatim/texts.json
python3 scripts/verify/verify.py --list   # show exempt hits too
```

It reads the same `texts.json` the gate dumps, so the working order is:
`dump-texts.py` (or `gate.sh`, which runs it) → `verify.py`. Exit 1 on any
unexempt finding. Exemptions live in `scripts/verify/exemptions.json`, each
with a reason; currently: three vetted second-person asides, the Game Steps
chart arrows, the Frenzy/Stupidity shared paragraph, and the standard
secondary objective identical on four mission cards.

Scripted checks: tag balance (`<p[ >]`-style counters, `<a` wrap-tolerant),
heading ids (with the `span 6` chart-column qualifier), empty ids, ids on
`<li>`, stray whitespace in tags, chart titles lacking "Chart", spaced
`&mdash;`, the entity whitelist, literal characters (HTML columns only, script
blocks stripped), gendered terms (crewman everywhere; pronouns in `rules`
only), "die" as a noun (determiner+die and "die roll" — the verb passes),
second person outside the Golden Rule, inline `<p>` outside `<li>` (`rules`
only), nested `<a>`/`<strong>`, duplicate ids within a category, dead
`/rules/…#fragment` links, dead `/wargear/wargear-cards#…` and
`/wargear/vehicle-cards#…` links (against the card anchors built from the
`cards` list the dump carries, as `cardAnchorId` builds them, so the dump
and the check carry each card's origin), `/rules/…`
links to a chapter slug that does not exist (from the `chapters` list the
dump carries beside `texts`), duplicate paragraphs across texts, a magazine
aside without `data-source` or with a `data-kind` outside the known set,
and, from the `sources` list the dump carries, every `rules.source`,
`units.source`, `army_lists.source` and `weapons.source` in the citation
form, no unit with a source on a list that has one (MAG-5), and a weapon
source naming the issue of one of the magazine cards that carry the weapon,
where any does (`weapon_card_origin`).

**Known artefact:** running `verify.py` against a single-text JSON reports a
false `dead_link`, because the anchor population it checks against is derived
from the input file. Verify a slice against the full dump, not a slice.

**Known gap, 17 September:** Markup 1 extends the block `<p>` form to
`unit_categories.note`, but the paragraph-form check still runs on `rule:*`
kinds only, so that column is documented and unenforced. The band-note batch of
16 September carried its own block-form regex as a post-write guard, which
covered those twelve rows and nothing written after them.

**Still manual, by design** — they need judgment: first-mention
links-then-bold discipline, repeat link groups, mixed-marking series
(exemption 4), links landing inside charts, and fragment links into the
weapons and armour pages (`/wargear/weapons#X`, `/wargear/armour#X`), whose
anchor population isn't derivable from `texts.json`.

**Baseline, 13 August: the full suite passes at zero unexempt findings** after
the day's fixes (crewman purge, 29-text entity conversion, four chart-title
renames). The verbatim gate is a separate, complementary control:
`bash scripts/verbatim/gate.sh`.

`python3 scripts/verify/design.py` checks `/design` and the palette: contrast
pairs, fixed backgrounds without a text colour, palette hexes outside
`globals.css`, and the page's coverage of `components/` and
`.dynamic-content`. Its exemptions share `exemptions.json`. It reads source, so
two checks are partial: the contrast check sees only the pairs declared in
`app/design/pairs.json` and the faction mats, and the background check only
`className` literals on elements with content of their own.

`python3 scripts/verify/headings.py <base-url>` checks every page in the
sitemap, and `/design`, for one `main` with `id="main"`, one `h1` as the
first heading in it, no headings outside it, and no skipped levels. It reads
server-rendered HTML, so it does not count tab stops.
