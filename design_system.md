# Design System — Conversation Book Reader

**Version:** 3.0.0 — proposed canonical design specification  
**Date:** 2026-11-24  
**Style:** Modern Editorial Minimalism / Content-first Digital Library  
**Reference:** Malaka Books (public UI patterns)  
**Product:** Conversation Book Reader (brand name configurable; `Lingua Books` is a prototype name)

> This is an original, implementation-oriented design system for our product, not the official design system of Malaka Books. It is a proposed replacement for the visual rules in `MalakaBooks_Design_System.md` v2 after approval. Existing product, API, security, editorial and persistence contracts remain authoritative. Do not infer that a feature exists merely because this document specifies its appearance.

## 0. How to use this document

- **MUST**: mandatory rule for new UI and affected UI refactors.
- **SHOULD**: default; deviations require documented reasoning.
- **MAY**: optional when a real product need exists.
- Read `AGENTS.md`, `PRD_RINGKAS.md`, `ARCHITECTURE.md`, `API.md`, `DATABASE.md`, `TASKS.md` and this document before changes. Check the latest repository versions rather than assuming the copies used for this audit match production.
- This document governs presentation and interaction. It does not authorize a database migration, API change, new entitlement model, feature deletion, content rewrite, or route rename.
- If the old design system conflicts, use this version for visual decisions only after approval. Preserve legacy features until explicit deprecation; reconcile business-rule conflicts with the PRD owner.
- Never copy the reference site's logo, cover art, proprietary text, CSS bundle or brand identity. Implement reusable patterns with our own assets and components.

## 1. Reverse-engineering audit and provenance

### 1.1 Evidence register

| ID | Source | Evidence and limitations |
|---|---|---|
| R1 | [malakabooks.com](https://malakabooks.com/) | On the audit date, the web result was titled “Kopi Mardika”; no readable page content was returned. It is not used as the design reference. |
| R2 | [Malaka Books public homepage](https://malakabooks.id/) | Indexed public content: introductory section, filter categories/languages/access tiers, catalog items, collections, membership, podcasts, FAQ. FAQ describes highlights, progress, continue reading, saved library and typography preferences. |
| R3 | [Public book detail example](https://malakabooks.id/book/4e3d728c-1885-4169-bf06-0a926508d9b0) | Indexed title, author/editor, description, rating, category and numbered contents. Exact placement and interactions not available from text extraction. |
| R4 | [Public collection example](https://malakabooks.id/collection/90cfd2f7-b8ef-4b1e-ba69-bdfd67126971) | Collection title, description and numbered books with access labels. |
| R5 | [Free catalog](https://malakabooks.id/type/free) and [About](https://malakabooks.id/about) | Access tiers, catalog metadata and editorial product positioning. |
| R6 | `image.png` (884×2048, earlier supplied reference screenshot) | Actual visible historical screenshot: compact left navigation, top utility bar, neutral canvas, serif section headings, cover-led catalog, reading progress bars, understated metadata, red accents. Screenshot date and viewport CSS dimensions unknown. Not proof of current live pixel values. |
| R7 | `image(1).png`, `image(2).png`, `image(3).png` | User-supplied screenshots of our existing Home, Explore and Detail. They are product baseline evidence, not Malaka Books screenshots. |
| R8 | `conversation_reader_docs_v2/MalakaBooks_Design_System.md` and `PRD_RINGKAS.md` | Prior project decisions: purple accent, editorial font pair, multilingual filters, responsive shell, bilingual reader and legacy functionality. |
| R9 | Previously generated Home, Explore and Detail mockups | Concept inspiration only; not live-site evidence or exact implementation acceptance targets. |

**Method:** public content and supplied screenshots were inspected; no authenticated access, live browser DOM inspection, CSS extraction or private API access. Direct network fetch from the working environment failed. Thus visual numeric tokens below are **normative product choices**, informed by R6/R8, not measured reference-site CSS. Responsive behavior and private reader details are design recommendations unless independently confirmed. No claim of pixel-perfect reverse engineering is made.

### 1.2 Observed pattern → design decision

| Pattern | Evidence | Decision for our product |
|---|---|---|
| Compact vertical navigation | R6 | Shared desktop AppShell; active state uses subtle neutral or lavender fill. |
| Header with utility actions | R6 | One consistent header, no duplicate primary nav; only real actions. |
| Book-cover-led cards | R2, R6 | Cover 2:3; minimal surrounding chrome; titles and learning metadata below. |
| Curated collections and discovery | R2, R4 | Keep collections if implemented; prioritize target language and learning facets. |
| Resume-reading entry | R2 FAQ, R6 | Show genuine progress, chapter title and resume action; hide when none. |
| Detailed title information and TOC | R3 | Cover + synopsis + outcomes + chapter list; make reading CTA obvious. |
| Membership and access labels | R2, R5, R6 | Preserve entitlement distinctions; do not let promotions dominate learning pages. |
| Reader customization | R2 FAQ | Scope themes, typography, highlight and progress to reading experience. Exact visual layout is our adaptation. |
| Understated decoration | R6 | Avoid excessive shadows, floating gradients, oversized illustration and card nesting. |

### 1.3 Gaps identified in our screenshots

- Home: legacy top navigation and sidebar duplicate responsibilities; language section can look empty; generic genre, author and rating dominate learning metadata.
- Explore: search and too many equivalent-priority controls make catalog feel like a form; legacy edition language is exposed beside target language; cards lack learning focus.
- Detail: cover centered inside very large neutral area; reading action visually distant from title; missing learning outcomes for uncurated books. Do not invent those outcomes.
- Prior concept images: attractive but sometimes show illustrative notifications, progress, metadata and filtered results inconsistent with actual state. Production UI must never use them as seed data.

## 2. Design philosophy

**Books first, interface second.** This product is a digital language library, not a dashboard, marketplace or LMS.

1. Editorial hierarchy: use typography and whitespace before color, panels or decoration.
2. Quiet interface: neutral background, thin dividers, low visual noise; let covers carry color.
3. Progressive disclosure: useful controls visible; advanced filters, settings and annotations available on demand.
4. Consistency: shared shell, grid, tokens and component variants; never reinvent the same component per route.
5. Content truth: show real published metadata and actual access/progress. No fake rating, user, progress, book count, notifications or grammar.
6. Accessibility by default: keyboard, semantic markup, readable contrast, text zoom, reduced motion and responsive flow.
7. Reading comfort: preserve text selection, stable anchors and uninterrupted reading. Grammar is part of the book, not a mandatory exercise.

### What to avoid

- Huge decorative hero consuming the first viewport, glassmorphism, multicolor gradients, repeated marketing slogans, multiple filled buttons for one task.
- Excessive rounded cards (especially cards inside cards), unnecessary icons/emoji, dashboard metrics, badges for ordinary metadata.
- Generic AI-generated copy, stock photos as mandatory heroes, arbitrary changes to font/spacing, placeholder state disguised as real content.
- Do not force a language → level → grammar wizard, quizzes, streaks, points or unlock-by-completion. Reading remains chapter-addressable subject to real access policy.

## 3. Foundations and design tokens

All values in this section are proposed product implementation standards, not exact measurements of Malaka Books. Reuse existing semantic variable names where possible. Avoid hardcoded hex values in component files.

### 3.1 Color roles

| CSS token | Light | Dark | Purpose |
|---|---|---|---|
| `--color-background` | #FAFAFA | #0A0A0A | App canvas |
| `--color-surface` | #FFFFFF | #141414 | Raised/contained surface |
| `--color-surface-subtle` | #F5F5F5 | #1B1B1B | Cover frame, inset background |
| `--color-surface-muted` | #EFEFEF | #252525 | Skeleton, quiet hover |
| `--color-ink` | #0A0A0A | #FAFAFA | Primary text |
| `--color-ink-soft` | #171717 | #E5E5E5 | Secondary heading |
| `--color-muted` | #666666 | #A3A3A3 | Readable metadata |
| `--color-muted-soft` | #737373 | #A3A3A3 | Placeholder and low-priority readable text |
| `--color-border` | #E5E5E5 | #2A2A2A | Decorative dividers |
| `--color-border-strong` | #8A8A8A | #737373 | Control boundary when needed |
| `--color-accent` | #6D28D9 | #6D28D9 | Filled primary control |
| `--color-accent-hover` | #5B21B6 | #5B21B6 | Primary hover |
| `--color-accent-pressed` | #4C1D95 | #4C1D95 | Primary pressed |
| `--color-on-accent` | #FFFFFF | #FFFFFF | Text on filled primary |
| `--color-accent-text` | #5B21B6 | #C4B5FD | Accent text on surface |
| `--color-accent-soft` | #DDD6FE | #3B285D | Selected / pressed tint |
| `--color-accent-subtle` | #EDE9FE | #2A203E | Quiet accent surface |
| `--color-focus` | #6D28D9 | #C4B5FD | Keyboard focus ring |
| `--color-danger` | #B91C1C | #FCA5A5 | Error text |
| `--color-success` | #166534 | #86EFAC | Success text |
| `--color-warning` | #92400E | #FCD34D | Warning text |
| `--color-free-bg` | #DCFCE7 | #143622 | Free access label |
| `--color-free-text` | #14532D | #BBF7D0 | Free access text |
| `--color-premium-bg` | #FEF3C7 | #422D12 | Premium access label |
| `--color-premium-text` | #78350F | #FDE68A | Premium access text |

Use accent selectively for primary CTA, selected controls, text links and progress. Do not use dark purple text on dark backgrounds; use `accent-text`. Status color is supplementary to explicit text. `border` is decorative, not a sufficient control indicator on its own. All meaningful text/controls require contrast validation in actual context, including overlays and selected states. Inactive controls remain distinguishable; avoid using reduced opacity for readable helper text.

### 3.2 Typography

| Role | Font | Desktop size/line height | Mobile size/line height | Weight |
|---|---|---|---|---|
| Editorial display | Crimson Text | 56/62 px | 38/44 px | 600–700 |
| Page H1 | Crimson Text | 44/50 px | 34/40 px | 600–700 |
| Section H2 | Crimson Text | 30/36 px | 26/32 px | 600 |
| H3 | Crimson Text or UI | 22/28 px | 20/26 px | 600 |
| Book title | Plus Jakarta Sans | 16/24 px | 15/22 px | 600 |
| UI body | Plus Jakarta Sans | 16/24 px | 16/24 px | 400 |
| Labels / buttons | Plus Jakarta Sans | 14/20 px | 14/20 px | 500–600 |
| Metadata | Plus Jakarta Sans | 13/20 px | 13/20 px | 400–500 |
| Small status / eyebrow | Plus Jakarta Sans | 12/18 px | 12/18 px | 600 |
| Reader prose | User preference | 18–22 px, 1.65–2.0 | Same | 400 |

- Limit to two intentional font families per screen. Japanese fallback fonts for glyph coverage are not a decorative third family.
- Font stacks: `"Plus Jakarta Sans", system-ui, "Noto Sans JP", sans-serif`; `"Crimson Text", Georgia, "Noto Serif JP", serif`. Configure actual available assets via current project font loader; never assume a fallback is installed. Use licensed fonts only.
- Use rem units so browser text scaling works. Serif headings give book-like character; body and labels should not be overly small. Use real heading tags, not typography alone.
- Avoid forced uppercase except short non-essential section labels. Allow German long compounds, Japanese natural line breaking and Indonesian copy to wrap. `lang` attributes on content spans and reader paragraphs; no fixed character-based truncation that hides critical information.
- Book titles may visually clamp to 2 lines in grid with accessible full link name; actual detail title must wrap freely.

### 3.3 Spacing, radii and elevation

4 px base unit; use `space-1` through `space-20` (4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 72, 80 px; naming equals value/4). Typical component internal gap 8–12 px, form gap 16–24 px, grid gap 24 px desktop / 16 px mobile, section gap 48–64 px desktop / 32–40 px mobile.

| Token | Value | Use |
|---|---|---|
| `radius-xs` | 4 px | Small labels |
| `radius-sm` | 8 px | Inputs, cover edges |
| `radius-md` | 12 px | Contained card, panel |
| `radius-lg` | 16 px | Large modal, isolated feature panel |
| `radius-pill` | 9999 px | Main action, language pill |
| `shadow-xs` | 0 1px 2px rgb(0 0 0 / .05) | Optional cover / subtle separation |
| `shadow-overlay` | 0 12px 32px rgb(0 0 0 / .12) | Popover, dialog |

Catalog card itself SHOULD be flat; use a neutral cover frame and simple text. No strong shadow on every card. Use 1 px separators sparingly. Shadows in dark mode can be reduced; contrast the surface instead.

### 3.4 Iconography, media and motion

- Use the current outline icon library consistently, 18–20 px for navigation and 16–20 px for actions, one stroke style. Target 44×44 px for controls even when icon is smaller.
- Text labels are primary; icons assist recognition. Icon-only controls require accessible name and visible tooltip where appropriate. No emoji flags required; language name must always be readable.
- Book covers are original 2:3 images. Use a shared fallback with title/neutral background, no fabricated art from a third party. Use intrinsic dimensions or reserved aspect-ratio to avoid layout shift. Display entire cover (`object-fit: contain` when needed); do not distort. Decorative imagery is optional, never required to understand the page.
- Motion: 120 ms hover, 200 ms standard, 300 ms drawer max guideline. Ease `cubic-bezier(.2,0,0,1)`; no parallax, bounce, auto-play carousel. Honor `prefers-reduced-motion` (disable nonessential transitions and smooth scroll).

## 4. Layout and responsive system

### 4.1 Breakpoints and dimensions

| Range | App shell | Main padding | Catalog columns |
|---|---|---|---|
| 320–639 px | Header + mobile bottom navigation | 16 px | 2 when card width ≥140 px; otherwise 1 |
| 640–767 px | Header + mobile navigation | 24 px | 2–3 |
| 768–1023 px | Compact rail if usable; otherwise mobile shell | 24 px | 2–3 by available width |
| 1024–1279 px | Desktop sidebar 224 px | 32 px | 3–4 by available width |
| ≥1280 px | Desktop sidebar 240 px | 40 px | 4–5 by available width |

- Desktop collapsed rail 72 px only if actual toggle is implemented and accessible. Preserve tooltips, keyboard order and active labels; not required at launch.
- Desktop topbar 64 px min-height, mobile 56 px min-height; mobile bottom nav ≥64 px + safe area. Sidebar border 1 px, sticky viewport height on desktop; internal overflow for its menu rather than clipping account.
- Main content max-width 1440 px inside shell; center content, not the shell. `min-width: 0` on grid/flex children. Use `grid-template-columns: repeat(auto-fit, minmax(...))` or explicit breakpoints with container-aware sizing; cap cards at 5 columns. Test empty grids and a single card (avoid stretching it to full page).
- Do not hardcode viewport widths from screenshots. At 320 px viewport with 16 px gutters and 16 px gap, 2 columns would be 136 px; switch to 1. At zoom or with long labels, let layout reflow.
- Reader uses its own centered content region, default 70ch for Latin and German; min-width 0, max-width 100%. Japanese text can use a locale-specific measure (e.g. ~36 ideographic characters) when implemented and tested. Do not equate `ch` with Japanese character width.

### 4.2 Shell anatomy

```text
Desktop AppShell
┌───────────────┬─────────────────────────────────────┐
│ Brand         │ Breadcrumb / page name   Search  Account │
│ Home          ├─────────────────────────────────────┤
│ Explore       │ Main content: page-specific sections │
│ My Library    │                                      │
│ Settings      │                                      │
│               │                                      │
│ Account       ├─────────────────────────────────────┤
│               │ Footer (catalog/public content only) │
└───────────────┴─────────────────────────────────────┘

ReaderShell
┌───────────────────────────────────────────────────────┐
│ Back to book   Chapter / TOC    Reading settings / actions │
├───────────────────────────────────────────────────────┤
│           centered reading column                     │
│           narrative / dialogue / translation          │
│           grammar / vocabulary / previous / next      │
└───────────────────────────────────────────────────────┘
```

Do not render the catalog sidebar in immersive Reader by default; TOC accessible via drawer or optional secondary panel at wide widths. Do not duplicate footer in sidebar. Use landmark elements: `header`, `nav`, `main`, `aside` when complementary, `footer`; one primary main per page.

## 5. Shared component contracts

These component names are conceptual contracts. Reuse current project equivalents; do not create duplicates solely to match names.

| Component | Anatomy / variants | Required behavior |
|---|---|---|
| `AppShell` | Sidebar, topbar, content slot, footer | Consistent across Home/Explore/Detail/Library/Settings; mobile adaptation |
| `NavItem` | optional icon, label, active state | native link, `aria-current=page` for actual active page; Explore parent highlighted on detail without mislabeling current URL |
| `Button` | primary, secondary outline, ghost, destructive | 44px min height, loading, disabled, focus-visible; link for navigation, button for actions |
| `SearchField` | label, query, clear, submit | keyboard submit, real label, state persistence; no duplicate search on same page unless global search differs |
| `SelectField` | label, value, options, description/error | native select preferred unless custom combobox needed; keyboard + screen reader, clear dependent state |
| `FilterChip` | text, selected state | button + pressed state if toggle; ordinary metadata not interactive |
| `Tag` | neutral/learning/access | text only unless explicitly a link/filter; no badge overload |
| `BookCover` | 2:3 art, fallback | reserved dimensions, accessible title via card link; decorative duplicate image may use empty alt |
| `BookCard` | cover, title, level/language, grammar | single navigational link; separate save action as sibling not nested |
| `ContinueReadingCard` | cover, title, chapter, progress, CTA | real anchor/progress; no fake numbers; handle unavailable chapter |
| `ChapterRow` | sequence, title, grammar optional, status | native link when allowed; preview/locked state accurate; inaccessible content not preloaded |
| `ProgressBar` | value and label | use `progress`/accessible value only for known metric; unknown not rendered as 0% |
| `Tabs` | active label and panel | use appropriate tab semantics with arrow key navigation; route tabs as links if navigation |
| `Dialog/Drawer` | title, content, close | focus management, Escape, restore focus, scroll management; real modal semantics only when modal |
| `Feedback` | skeleton, empty, error, retry, status | informative copy; announce dynamic updates politely; keep context |
| `Footer` | brand, tagline, legal/help links | only live destinations, wraps on mobile |

### 5.1 Buttons and inputs

- Default buttons: min-height 44 px, horizontal padding 16–24 px, `radius-pill` for primary/secondary, ghost may use radius-sm. Primary is filled accent, secondary white/neutral with readable boundary, ghost transparent. One dominant action per task region, not one arbitrary action per screen.
- Form inputs: min-height 44 px, horizontal padding 12–16 px, radius-sm, visible label. Border-strong if essential to identify the control. Error text underneath and associated with input; preserve entered data after failure.
- Focus ring: 2 px solid `--color-focus`, 2 px offset. Never remove outline without equivalent. Focus must not be clipped by overflow or sticky bars.
- Loading preserves button width and uses `aria-busy` or status text; block duplicate submissions. A spinner alone is not meaningful. Disabled reason is available near control when necessary.
- Toggle switches/checkboxes use native semantics with label. Do not implement inaccessible clickable `div` elements.

### 5.2 Book card detailed specification

```text
[optional access label, only if relevant]
┌────────────────────┐
│   Cover 2:3        │
└────────────────────┘
Ein Zimmer für Lina
German · A1
Akkusativ · Dativ · +2
```

- Cover frame neutral; title margin-top 12 px; metadata gap 4–8 px. Title may be two lines. Grammar primary max 2–3 labels by space; overflow +N has accessible meaning or link to full detail. Do not render all tags as a wall of pills. Neutral text with middot separation is preferred for compact cards.
- Keep access tier when meaningful. A free access label is not an availability promise independent of auth/entitlement. Do not show an access badge when status unknown.
- Use `Book.targetLanguageCode` (or verified current equivalent), framework/level and ordered primary grammar from API. Edition language is distinct. Legacy unknown fields: display “Level belum tersedia” or omit missing grammar, never infer from title.
- Author, rating, reviews optional secondary metadata for legacy surfaces; no author avatar/rating priority in learning catalog. No fake star counts. No duration unless derived from validated data.
- Cover and title can be one link; avoid nested interactive children. Hover can underline title or subtly change surface, no large lift.

## 6. Page recipes (canonical product UX)

### 6.1 Home

Purpose: resume reading or find a suitable new book in one or two actions. Shared shell, page label Home, compact search/account.

Order:
1. Editorial intro: short H1, one short paragraph, one CTA `Explore Books`. 48–64 px vertical spacing desktop, 32 px mobile; illustration optional only if useful. No mandatory full-height billboard. Returning reader may see Continue Reading immediately after compact greeting.
2. Continue Reading: show when real progress exists. Horizontal compact card desktop; stacked or compact row mobile. Book title, current chapter, actual progress with defined metric and resume link. Do not use chapter index as actual scroll progress.
3. Choose a language: English, German, Japanese (from available product metadata). Label inactive/coming soon only if true. Choosing a language updates featured results or opens Explore with targetLanguage; pick one behavior consistent with current product, default to filter in place.
4. Explore Books: 4–5 featured cards if enough space; “Lihat semua” links to current Explore state. Level filter optional, not a second catalog form.
5. Footer: neutral, useful links. Membership and collection routes remain available; no large promotion in core flow.

New user: hide resume section, show curated or latest published books. Empty language: honest empty state with Explore all or reset, not fake book cards. Returning user: real data from API; progress failures isolated from catalog.

### 6.2 Explore (`/books` existing route)

Purpose: discover books by learning goals without mandatory hierarchy. Header H1 Explore Books, 1–2 lines intro, search and refinements. No oversized hero image; reserve viewport for results.

- Search: title, description and supported metadata; use current public API capabilities. Global search may route here with `q`. Avoid duplicate field on desktop if topbar already controls current result set.
- Primary facet: target language pill group (all/English/German/Japanese as allowed by actual metadata). Level depends on language/framework. English/German CEFR; Japanese editorial labels, no fabricated CEFR/JLPT equivalence.
- Secondary facets: Level, Grammar Focus, Conversation Topic, Sort. Access and edition language optional advanced controls if current contract supports them. Do not expose “legacy” as user-facing jargon.
- Desktop: one aligned filter row where space permits, otherwise wraps. Mobile: search + language row + filter drawer/bottom sheet with applied count, Apply and Reset; accessible selections remain visible.
- Show result count from API, not number of cards guessed by UI. Grid and list toggle only if both implemented; default grid. Display applied filter summary when useful. Pagination/load-more follows existing API; do not replace with infinite scroll without explicit decision.
- URL state: use existing parameter names (`targetLanguage`, `level`, `grammar`, `topic`, `q`, and existing sort/access/pagination keys). Validate values, reset incompatible level/grammar/topic when language changes, reset pagination on filter change. Back/forward/reload restores filters. Legacy `language` refers to edition language if that contract applies; never silently reinterpret. API/server enforces published data only.
- Loading: same grid geometry, maintain chosen filters, mark result area busy. Empty: “Tidak ada buku yang sesuai” plus reset filters. Error: retry without losing query; distinguish error from empty.

### 6.3 Book Detail

Purpose: answer what the book teaches, what is inside and how to start.

Desktop: cover approximately 240–300 px wide (2:3) with content column using remaining width, gap 32–40 px. No oversized centered cover slab. Mobile: stack; cover max 200–240 px centered, metadata and CTA full content width. Use actual available width instead of forcing two columns.

Order:
- Breadcrumb Explore → target language → level (when known) → book. Back route retains filter state where supported. H1 book title, real language/level and access, synopsis. Show edition selector only if multiple relevant published editions; maintain correct edition chapter list.
- Primary action Start Reading or Continue Reading determined by access and progress; optional Save Book and Share Book via implemented functionality. If unauthorized, present appropriate login/access action and explain, not a misleading enabled Start button. Do not download/preload protected chapter content before server guard.
- What You'll Learn: ordered primary grammar and concrete learning outcomes from metadata; no theoretical lesson here. Legacy uncurated books omit unsupported outcomes.
- Conversation Topics: short list of real topics, optionally links to Explore if navigation is defined. Avoid a second decorative chip grid duplicating content.
- TOC: numbered chapter title + optional chapter grammar, known time/status. Two-column desktop (overview and TOC) when readable; stack at narrow width. If Overview/Chapters tabs used, Overview may show a short TOC preview and link to full list; do not render full duplicate lists. Chapter links preserve correct edition and identity.
- Footer / related items if relevant, not mandatory. Rating/author/category existing features remain reachable where specified.

### 6.4 Chapter Reader (existing `/reader/[chapterId]`)

Goal: comfortable reading, clear language pairing, meaningful grammar explanation. A quiet ReaderShell, not a course player. Keep chapter navigation available without showing every control permanently.

**Header:** back to book, compact chapter/book label, Table of Contents, reading settings, bookmark/highlight actions only as implemented. Optional thin progress line; label metric distinctly from chapter sequence. Sticky header must not hide focus targets. Use `scroll-margin-top` on anchors.

**Reading column:** default 70ch, 18 px Sans, line-height 1.75; existing choices 65/70/75ch, 18/20/22 px, 1.65/1.8/2.0, Serif/Sans; preserve current settings if expanded in repo. Do not apply UI font changes to headings/labels indiscriminately. Allow browser zoom and text reflow. Paragraph spacing 0.8–1.2em; chapter heading editorial, short objective optional.

**Content hierarchy (GA1 editorial manuscript):**

```text
Chapter number + title
Tujuan membaca (where published)
Narrative (target language)
Translation (Indonesian)
Speaker: target text
Translation
... continuous narrative/dialogue ...
Grammar dalam konteks
  function, source example, pattern, substitution/table
Kosakata inti dan pengulangan
Pengayaan opsional (if present)
Yang sudah Anda temui (if present)
Curated expressions (as rendered in existing product)
Previous / Next chapter
```

Do not impose hardcoded sections on books with different content. The published JSON AST and existing content renderer remain source of truth. `dialogue` block rows, paragraphs and translations must remain selectable text, not images, cards or chat bubbles. Render speaker label above utterance or aligned within a consistent narrow column; avoid avatars and heavy row dividers. Target text at selected body size; translation typically 0.9em with muted accessible color, same language order and directly following its source. Avoid forced italic for all long paragraphs if it hurts readability; optional italic for short translations. Use language tags (`de`, `id`, `en`, `ja` as appropriate).

- Bilingual/focus modes: follow existing behavior, show/hide translation without changing source IDs, block order or anchors. Preserve current place when layout changes. Hidden translation not the only support for a term in normal mode; do not invent new grammar overlay or runtime AI.
- Grammar: use heading/paragraph/list/table existing blocks; emphasize one key pattern with light border or simple inset, not cards around every line. Tables semantically marked, scrollable within labeled region, never whole page horizontal scroll.
- Vocabulary: article + lemma + plural when relevant, meaning and examples, active vs review vs recognition as published. Flat list or semantic table; don't turn into flashcards/mandatory tests.
- Curated expressions: reuse current published quote/anchor contract if present. Never reassign stable IDs or source offsets to make design easier. Highlight selection must not intercept text copy or keyboard interactions.
- TOC drawer: book title, numbered rows, active chapter `aria-current`, access status. Scroll active item into view when opening; no focus trap for non-modal desktop side panel. Modal on mobile restores trigger focus.
- Previous/Next native links after content, disable/omit appropriately at ends. On chapter navigation focus the new chapter H1; preserve reading history. If P/N shortcuts exist, ignore while editing, selecting text or interacting with controls; offer off/remap for single-letter shortcuts.
- Themes: light / sepia / dark scoped to Reader, including tables, settings, TOC and selection; server applies stored preference before first paint for accounts. Persist through existing API, announce save failure and allow reading to continue. Do not invent localStorage as canonical preference store.
- Progress: restore `chapterId/blockId/offset` through existing mechanism; anchor to published content version; save using current contract. UI never equates opening a chapter with completing it. If anchor stale, use existing fallback; surface understandable notice if needed.
- Access: server checks entitlement before content fetch/serialization. Preview only allowed units; never rely on CSS hiding, client-side overlay or text truncation to secure premium text. Denial state shows title/access action, not protected blocks.

### 6.5 Library / account / pricing

- My Library: Saved, Reading, Completed only if backed by actual state. Empty each group with contextual CTA. Use same BookCard or compact list variant; resume from real anchor, remove saved item via accessible action (undo where implemented).
- Account: profile, reading preferences, membership and transaction history with clear hierarchy. Do not show fake plan badge or avatar name. Guest account link follows current auth flow.
- Pricing/membership: simple plan cards, full real amount, period, recurring/expiry semantics, selected state; no fake discount or urgency. Payment status pending/success/failure from backend; no activation based only on client redirect. Existing checkout/auth/payment contracts remain unchanged.
- Auth: focused form, one primary action, clear labels, server validation, password manager support, accessible errors. Support only existing provider options. Preserve post-login destination safely.
- Footer links: about/help/privacy/terms/contact only if real routes or approved destinations. Footer text wraps, no duplicate navbar. Reader may omit marketing footer.

### 6.6 Admin / CMS

Separate density and shell from reader; use shared foundations and controls. No destructive migration. Keep existing metadata workspace, author/category/collection management, import, editor, media upload, chapter ordering, validation, shared preview, review, publish, audit, users/plans/payments features intact.

- Book workspace: title/synopsis/cover, target language, level framework, grammar (primary/secondary/order/outcome), conversation topics, edition language. Dependent facets and compatibility warnings; never silently delete incompatible relations.
- Editor: semantic content blocks, stable IDs, dialogue speaker/source/translation, quote/range validation where present. Editor toolbar compact; validation shows field/block and fix guidance. Preserve manuscript text and translations.
- Status badges Draft / In Review / Published only according to actual workflow. Publish action gated by role, validation and explicit confirmation. Shared preview uses same reader renderer; draft content stays out of public API/cache.
- Media: dimensions, alt, MIME, upload progress and retry per existing validators. No leaking private asset URLs.
- Tables: clear headers, pagination, sorting, filtering, empty/error states. Mobile horizontal region when necessary, not page overflow. Destructive actions explain consequences and confirm when irreversible.

## 7. UX states and accessibility

| State | Required UI |
|---|---|
| Initial loading | reserved geometry skeleton; no fake content, announce busy once |
| Refetch | preserve filter values and existing results where safe; no stale cross-language data presented as current |
| Empty | clear reason, one useful next action; distinguish no saved books from no matches |
| Network error | readable explanation and Retry; preserve inputs, avoid exposing stack traces |
| Not found | explain item unavailable and return to catalog/book |
| Locked | actual access reason and valid next step; no protected body in HTML/JS |
| Saving | immediate control state when safe; server-confirmed success, rollback on failure |
| Disabled | visible state and meaningful reason where useful; no dead primary controls |

Target WCAG 2.2 AA; verification required, not a claim of compliance. Text contrast 4.5:1 normal, 3:1 large text; non-text essential control/state indicator 3:1. Decorative dividers exempt where not necessary for understanding. Test actual pairs including themes, status and focus. Every control keyboard-accessible; no color-only state. Use skip link, landmarks, meaningful labels, `aria-live` for asynchronous messages, real headings, image alt policy and visible focus. No content loss at 200% text zoom and 320 CSS px reflow except intrinsically two-dimensional content (tables) contained in scroll region. Touch target guideline 44×44 px. Do not force hover interaction. Respect safe areas, reduced motion and screen reader navigation. Ensure sticky UI never covers focused element.

Reference: [WCAG 2.2](https://www.w3.org/TR/WCAG22/). This is a standards target adopted for the product; no independent accessibility audit has been performed.

## 8. CSS implementation starter

Map to existing variables first. The following is a reference baseline for the app (not copied CSS). Use current Tailwind configuration mechanism; do not install a new UI library or change Tailwind version merely to adopt this file.

```css
:root {
  --color-background: #fafafa;
  --color-surface: #fff;
  --color-surface-subtle: #f5f5f5;
  --color-surface-muted: #efefef;
  --color-ink: #0a0a0a;
  --color-ink-soft: #171717;
  --color-muted: #666666;
  --color-muted-soft: #737373;
  --color-border: #e5e5e5;
  --color-border-strong: #8a8a8a;
  --color-accent: #6d28d9;
  --color-accent-hover: #5b21b6;
  --color-accent-pressed: #4c1d95;
  --color-on-accent: #fff;
  --color-accent-text: #5b21b6;
  --color-accent-soft: #ddd6fe;
  --color-accent-subtle: #ede9fe;
  --color-focus: #6d28d9;
  --color-danger: #b91c1c;
  --color-success: #166534;
  --color-warning: #92400e;
  --color-free-bg: #dcfce7;
  --color-free-text: #14532d;
  --color-premium-bg: #fef3c7;
  --color-premium-text: #78350f;
  --font-ui: "Plus Jakarta Sans", system-ui, "Noto Sans JP", sans-serif;
  --font-editorial: "Crimson Text", Georgia, "Noto Serif JP", serif;
  --space-1: .25rem;
  --space-2: .5rem;
  --space-3: .75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-7: 1.75rem;
  --space-8: 2rem;
  --space-10: 2.5rem;
  --space-12: 3rem;
  --space-14: 3.5rem;
  --space-16: 4rem;
  --space-18: 4.5rem;
  --space-20: 5rem;
  --radius-xs: .25rem;
  --radius-sm: .5rem;
  --radius-md: .75rem;
  --radius-lg: 1rem;
  --radius-pill: 9999px;
  --sidebar-width: 15rem;
  --header-height: 4rem;
  --content-max: 90rem;
  --control-min: 2.75rem;
  --duration-fast: 120ms;
  --duration-normal: 200ms;
  --duration-slow: 300ms;
  --ease-standard: cubic-bezier(.2, 0, 0, 1);
  --shadow-xs: 0 1px 2px rgb(0 0 0 / .05);
  --shadow-overlay: 0 12px 32px rgb(0 0 0 / .12);
}

[data-theme="dark"] {
  --color-background: #0a0a0a;
  --color-surface: #141414;
  --color-surface-subtle: #1b1b1b;
  --color-surface-muted: #252525;
  --color-ink: #fafafa;
  --color-ink-soft: #e5e5e5;
  --color-muted: #a3a3a3;
  --color-muted-soft: #a3a3a3;
  --color-border: #2a2a2a;
  --color-border-strong: #737373;
  --color-accent-text: #c4b5fd;
  --color-accent-soft: #3b285d;
  --color-accent-subtle: #2a203e;
  --color-focus: #c4b5fd;
  --color-danger: #fca5a5;
  --color-success: #86efac;
  --color-warning: #fcd34d;
  --color-free-bg: #143622;
  --color-free-text: #bbf7d0;
  --color-premium-bg: #422d12;
  --color-premium-text: #fde68a;
}

/* Apply on the reader subtree only. Reader controls inherit scoped tokens. */
.reader-shell[data-reader-theme="sepia"] {
  --color-background: #f7f0e3;
  --color-surface: #fff9ee;
  --color-surface-subtle: #f0e6d6;
  --color-surface-muted: #e9ddca;
  --color-ink: #40372e;
  --color-ink-soft: #493e33;
  --color-muted: #6d6053;
  --color-muted-soft: #6d6053;
  --color-border: #e0d4c2;
  --color-border-strong: #827462;
  --color-accent-text: #5b21b6;
  --color-accent-soft: #ddd6fe;
  --color-accent-subtle: #ede9fe;
  --color-focus: #6d28d9;
  --color-danger: #b91c1c;
  --color-success: #166534;
  --color-warning: #92400e;
  --color-free-bg: #dcfce7;
  --color-free-text: #14532d;
  --color-premium-bg: #fef3c7;
  --color-premium-text: #78350f;
}
/* Reader light/dark must apply the complete corresponding token set on the
   reader subtree, including overriding inherited app theme when different. */
.reader-shell {
  --reader-font: var(--font-ui);
  --reader-size: 1.125rem;
  --reader-leading: 1.75;
  --reader-measure: 70ch;
  background: var(--color-background);
  color: var(--color-ink);
}
.reader-prose {
  width: 100%;
  max-width: var(--reader-measure);
  margin-inline: auto;
  font-family: var(--reader-font);
  font-size: var(--reader-size);
  line-height: var(--reader-leading);
  overflow-wrap: anywhere;
}
.reader-prose .translation {
  color: var(--color-muted);
  font-size: .9em;
  line-height: inherit;
}
:where(a, button, input, select, textarea, [tabindex]):focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
.book-cover {
  aspect-ratio: 2 / 3;
  width: 100%;
  object-fit: contain;
  border-radius: var(--radius-sm);
  background: var(--color-surface-subtle);
}
/* Responsive grid uses the actual container width, not device name. */
.book-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 140px), 1fr));
  gap: var(--space-4);
}
@media (min-width: 768px) {
  .book-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr)); }
}
@media (min-width: 1024px) {
  .book-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 195px), 1fr)); gap: var(--space-6); }
}
/* Parent recipe must cap at five columns at wide sizes; use container queries
   or explicit column count where available and verify at the actual shell width. */
@media (prefers-reduced-motion: reduce) {
  :root { --duration-fast: 0ms; --duration-normal: 0ms; --duration-slow: 0ms; }
  html { scroll-behavior: auto; }
}
```

Use shared semantic utility mappings (e.g. `bg-background`, `text-ink`, `text-muted`, `border-border`, `bg-accent`, `text-on-accent`) through the project's existing Tailwind mechanism. Avoid declaring alternate hardcoded color scales per page. The code is a starter, not a complete stylesheet: responsive shell, exact grid cap, theme scoping, typography controls and state logic require integration and tests. Existing highlight colors must be validated for readability on each reader theme; never substitute different persisted color IDs without migration decision.

## 9. Agent workflow and implementation sequence

### Phase 0 — Baseline audit (read-only)

1. Read project docs and inspect actual routes, global CSS, token names, components, themes, data sources and existing tests.
2. Inventory current implementations of AppShell, book card, filters, detail, reader and legacy surfaces. Map each to this document; identify reuse vs conflict. Capture baseline screenshots at 360, 768, 1024, 1440 CSS px (also 320 for reflow) using available browser tooling.
3. Report missing functionality, not just visual differences. Do not guess from concept images. Run existing baseline checks and record pre-existing failures separately.

### Phase 1 — Foundations

Introduce/normalize semantic tokens and aliases, fonts, spacing, focus, button/input/tag/feedback variants. Avoid broad restyling of CMS or reader until their contract tests are ready. No wholesale dependency change.

### Phase 2 — Shared shell and catalog

Refactor shell once, then Home and Explore. Preserve real API, URL state, guest/auth navigation. Adopt shared BookCard and ContinueReadingCard. Verify published/legacy/unavailable metadata, error and empty states. Ensure no duplicate navbars.

### Phase 3 — Book Detail

Reorganize actual cover/title/metadata, learning outcomes, topics and TOC. Preserve edition and access behavior, save/share/resume and deep links. Do not make a new DB field solely for decorative UI.

### Phase 4 — Reader

Refine spacing/typography/translation and grammar/vocabulary rendering through existing AST. Preserve themes, anchor IDs, highlight, progress, TOC, access guard and version integrity. Regression tests cover old books and newer German/English/Japanese content. No automatic content rewrite or republish.

### Phase 5 — Account/CMS regression and polish

Ensure legacy screens still work, accessibility and responsive testing, document changes and exceptions. Run existing lint, typecheck, relevant tests and build. Update task records only for completed verified work; report changed files, screenshots, tests, unresolved items. Never claim tests ran if unavailable.

### Suggested component organization (adapt to repo, not a mandated rewrite)

```text
styles/                   # canonical semantic tokens and theme aliases
components/ui/            # controls, feedback, overlays
components/layout/        # AppShell, Sidebar, Topbar, Footer, ReaderShell
components/books/         # BookCover, BookCard, ContinueReadingCard, ChapterRow
components/reader/        # existing renderer, preferences, TOC, bilingual blocks
components/cms/           # existing editing and workflow surfaces
```

Keep Server/Client boundaries appropriate to Next.js App Router: server for public data and access checks, client for interactive controls; don't turn all pages into client components. Preserve current Prisma/Postgres/Auth.js/storage/payment infrastructure. No API, migration, seed or content version mutation authorized by this document.

## 10. Definition of done / acceptance checklist

Mark only after actual implementation and verification.

- [ ] All new UI uses semantic tokens and shared component variants; no unrelated duplicate styles.
- [ ] Home, Explore, Detail and Library share navigation shell; Reader has quieter dedicated shell.
- [ ] Layout works at 320/360/768/1024/1440 CSS px and 200% zoom; no unintentional horizontal page scroll.
- [ ] Cards cover 2:3, visible titles, authentic learning metadata and access state; no fabricated values.
- [ ] Explore query, filters, pagination and browser back/forward survive refresh; result count correct.
- [ ] Empty, loading, refetch, error, unauthorized, locked and unavailable states tested with real or explicitly test-only fixtures.
- [ ] CTA opens correct existing book/chapter; save/resume and edition behavior preserved.
- [ ] Reader translation mode, light/sepia/dark, typography, highlighting and progress keep stable anchors; old/new content renders.
- [ ] Premium content absent from unauthorized HTML, serialized data and public cache; drafts remain private.
- [ ] Keyboard navigation, focus order, dialog close/restore, screen-reader labels and status announcements checked.
- [ ] Contrast checked for rendered token pairs, status, selected, hover, focus and reader themes; reduced motion checked.
- [ ] Media fallback and long titles, German compounds, Japanese glyphs, bilingual pairs and tables checked.
- [ ] No copied brand/cover assets from reference site. Real links only; no fake notifications, rating or progress.
- [ ] CMS edit/preview/publish/version, auth, membership and payment behavior remain intact.
- [ ] Lint/typecheck/tests/build executed as applicable; actual outputs and remaining risks reported.
- [ ] Design review compares product to these recipes, not pixel-perfect generated mockups.

## 11. Governance and reusable design rules

The foundations (typography hierarchy, spacing, neutral palette, accessibility, feedback, component variants) are reusable for other editorial products. Brand accent, app routes, learning metadata and reader behavior are product-specific. For a new project, create a product profile and override semantic brand tokens once instead of copying the entire book application architecture.

- Versioning: patch for clarifications, minor for backward-compatible tokens/variants, major for breaking visual contracts. Record date, rationale, impacted components and migration/test needs in changelog.
- New component proposal: identify need and existing alternatives, specify anatomy/state/responsive/a11y/data contract, add implementation and acceptance tests, then update this file.
- Design decisions: use ADR when a change affects architecture, persisted behavior or cross-page navigation. Do not silently override this source of truth in a one-off prompt.
- No need to update all existing screens at once. Use incremental migration with compatibility aliases and verified regression scope.

## 12. Agent trigger prompt

```text
Read design_system.md and the current project documentation (AGENTS.md, PRD,
architecture, database, API and tasks). You are implementing our original
editorial digital library inspired by Malaka Books, not cloning its branding.

First audit existing UI and map tokens/components/routes to the design system.
Report gaps and propose an incremental implementation plan. Do not edit code
until the requested phase is authorized. When authorized, reuse existing
components and preserve data, routes, business logic, book/chapter IDs,
content versions, highlights, progress, authentication and entitlement.

Use semantic tokens, restrained editorial layouts, real API data, responsive
behavior and all relevant loading/empty/error/access states. Keep catalog
navigation consistent and Reader distraction-free. Do not add fake features,
new dependencies or schema changes without explicit justification and approval.
Treat screenshots as references, not production data.

For each phase, validate the acceptance checklist, run applicable existing
checks, and report exactly what changed, what was tested, and what remains.
Do not claim pixel-perfect match, accessibility compliance, or successful
verification without evidence. If docs conflict with current implementation,
report the conflict and propose the least disruptive resolution.
```

## Changelog

- **3.0.0 (proposed, 2026-11-24):** refreshed public reference evidence, inspected prior screenshot and existing project screens, consolidated product-specific layout and semantic tokens, component contracts, bilingual reader, accessibility, integration and phased agent workflow. Exact live CSS and authenticated flows remain unverified. No repository code or data changed during preparation.
