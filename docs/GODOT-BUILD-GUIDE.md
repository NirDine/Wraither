# Writing Editor — Godot Build Guide

A hand-off document for an agent (or person) building a Godot 4 version of **Writing Editor**. It covers what the app is, every feature in the prototype, how each should behave, and how to build it in Godot.

The main plan is a Tauri build (see "Why this document exists"). Use this guide only if the Godot route is chosen.

---

## 0. Read this first

### What the app is
Writing Editor is a personal, desktop-only essay writing app for one writer and a few invited collaborators. It is not a product for the public. Pick features for one person's essay workflow over generic ones.

### The source of truth
- The prototype is a single HTML file, `writing-editor.html` (about 6,600 lines, roughly 525 KB). It sits next to this guide.
- The published copy is at https://claude.ai/artifact/XTDmha2XD5Zx3gy4LheVr1 (version 101 at the time of writing).
- Open it in Chrome or Edge and use it before building anything.
- **When this guide and the prototype disagree, the prototype wins.**
- The prototype has a "prototype bar" of demo switches (access level, owner online/away, offline edits, join requests, and so on). Those switches are only for demos. They are not app features. The real app drives the same states from Steam and the sync layer.

### Non-negotiable rules from the owner

1. **Visual fidelity.** Match the prototype pixel for pixel: sizes, spacing, colours, radii, font sizes. The owner gives feedback in pixels and expects it applied literally.
2. **Style.** Keep it minimal and calm. It must never look like a "tech website" or a stat dashboard. Every number gets plain words next to it.
3. **Borderless window.** The app draws its own minimize, maximize/restore and close buttons. They sit in the same spot on every screen.
4. **Window chrome must never push content down.** The sidebar and the tab row must not move down. A full-width title strip was tried and rejected.
5. **One font per document.** The font is chosen in Settings (per document or app-wide), never from the floating format bar.
6. **No images anywhere.** Pasting strips images and shows a toast.
7. **The UI says "file", never "essay".** There is one document type only and no templates.
8. **No view-only access.** Access is Owner, Can edit or Can comment only.
9. **No notifications inbox for now.** The owner declined it.
10. **Never bake undo, zoom or per-viewer preferences into the saved file.**

### Why this document exists
- The owner first planned to build in Godot, then chose **Tauri** (WebView2), because the prototype's HTML/CSS carries over 1:1.
- A Godot build is the fallback. The big risk is that **Godot has no rich-text editing control**, so the editor core has to be built (see §4). Read §4 before estimating.

---

## 1. Tech stack (Godot route)

| Concern | Choice | Notes |
|---|---|---|
| Engine | Godot 4.4+ (or newer stable), Forward+ or Compatibility renderer | Windows only. Low-processor mode on (`OS.low_processor_usage_mode = true`) so an idle editor uses no GPU. |
| Language | GDScript for UI; **Rust via godot-rust (gdext)** for the document model, CRDT, import/export, diff | Rust, MSVC Build Tools and a toolchain are installed on `S:\Dev`. |
| Steam | **GodotSteam** (GDExtension build) | Lobbies, P2P networking (`SteamNetworkingMessages`), friends, avatars, rich presence, Cloud. Dev App ID **480**. |
| CRDT | **yrs** (Rust port of Yjs), exposed through gdext | One `Y.Doc` per file. Automerge is an acceptable alternative. |
| Fonts | Bundled: **Poppins** (UI), **Literata** (default writing font) | Plus Georgia, Times New Roman and a mono font as choices. Use `FontVariation` for weights. |
| Import/export | Rust crates: `docx-rs` (Word), `zip` + `quick-xml` (ODT/EPUB), `pulldown-cmark` (Markdown), `printpdf` or `typst` (PDF), `rtf` writer (hand-rolled, it is small) | The prototype only simulates export (toast), so building it for real is new work. |
| Diff | `similar` crate (paragraph alignment, then word-level diff) | Used by Compare and History. |
| Spellcheck | `hunspell-rs` or `spellbook` with bundled dictionaries | Languages: English (US/UK), Español, Français, Deutsch. |

**Window setup**
- `display/window/size/borderless = true`; minimum size about 1100×700.
- Draw the title-bar hit areas yourself. Drag with `DisplayServer.window_start_drag()`. Double-click a header area to maximize.
- Resize edges: add 6 px invisible `Control`s around the window and call `DisplayServer.window_start_resize()`.

---

## 2. Design tokens

Copy these exactly into a Godot `Theme` resource plus a `Tokens.gd` autoload. Every colour is a token, never a literal in a scene.

### Dark (default)
```
bg #0D0F11   panel #181B1F   editor #111315   raised #1F2228   hover #262A31   deep #15171A
line #22262C border #2A2E35  thread #3A3F47
text #E4E6EA bright #F2F3F5  body #C3C7CE    soft #B4B9C1     muted #6B717C   dim #50555E  icon #8B919C
brand #6C47FF  brand-text #B9A6FF  brand-wash rgba(108,71,255,.20)  select rgba(108,71,255,.32)
green #4CC38A  red #F0626E  amber #F2B661
people: you #9B7BFF  ana #F2B661  leo #4FD1C5
scrim rgba(13,15,17,.55)
```

### Light (warm paper)
```
bg #E8E6E1 panel #F3F2EE editor #FBFAF7 raised #FFFFFF hover #EAE8E3 deep #EFEDE8
line #E4E1DB border #D9D6CF thread #C9C5BD
text #26282C bright #121316 body #3A3D43 soft #50545B muted #878B92 dim #ABAEB3 icon #70747C
green #2E9466 red #D2404D amber #B97A14   you #6C47FF ana #BF8016 leo #17998D
scrim rgba(40,36,30,.22)
```

### Darker
Darker is Dark with these overrides:
```
bg #060708  panel #101215  editor #0A0B0D  raised #181A1F  line #1A1D22
```

### Other colours
- **Accent choices:** `#6C47FF #3E7BFA #1FA97A #E0833A #D9486B #8A8F98`. The accent replaces `brand` and drives selection, caret, links and your own comments.
- **Note colours:** lemon `#E6D27C`, peach `#F0A27E`, mint `#7DD3A8`, sky `#7EB2F0`, lilac `#BFA3FF`.

### Type
- UI: Poppins.
- Writing: Literata by default.
- Chrome labels in the 48 px top rows: **14 px / 600**.
- Full-view titles (Bibliography, Export, Notes): 18 px in a 72 px header.

### Writing column settings
| Setting | Values |
|---|---|
| Width | Narrow 620 / Medium 728 / Wide 860 px |
| Line spacing | Compact 1.55 / Relaxed 1.75 / Airy 1.95 |
| Text size | 14–24 px |
| Zoom | 80–200%, scales text and column together; the column is capped at 88% of the space so margins stay |

### Motion
- Panels slide; the rail animates 84 → 232 px.
- Settings › Animations off makes everything appear instantly. Respect it everywhere: one `Tokens.motion` flag, and all `Tween`s check it.

### Making it match
- To measure any element, open the prototype in a browser and use DevTools.
- Then take screenshots of both at 1280×800, overlay them, and fix any differences.

---

## 3. Godot architecture

```
res://
  autoload/
    Tokens.gd        # colours, sizes, fonts; emits theme_changed
    Settings.gd      # SET dictionary, defaults, load/save to user://settings.json, emits changed(key)
    Library.gd       # projects, sections, trash, notes, bibliography (shared across projects)
    Tabs.gd          # open tabs, active tab, per-tab cache
    Steam.gd         # GodotSteam wrapper: init, friends, lobbies, P2P, avatars (thin layer, App ID in one place)
    Sync.gd          # CRDT docs, save/sync state, offline queue, review-first merge
    Commands.gd      # command registry (id, label, icon, shortcut, callable), used by the palette, menus and shortcuts
    Undo.gd          # per-file history
    Toasts.gd        # toasts with optional Undo (6 s)
  scenes/
    App.tscn         # root: Rail | Main stack | window buttons (overlay, top-right)
    Gallery.tscn     Editor.tscn  Notes.tscn  Bibliography.tscn  Stats.tscn  Export.tscn  Compare.tscn
    Settings.tscn (floating dialog)  Palette.tscn  ContextMenu.tscn  Dialog.tscn  ShareCard.tscn  JoinDialog.tscn
    editor/ DocView.tscn  FormatBar.tscn  CommentsPanel.tscn  EssayRail.tscn  HeadingTrail.tscn  Footer.tscn
  native/ (gdext Rust crate)  docmodel, crdt, import, export, diff, spell
```

### Rules for the code
- **Single command registry.** Every action is a `Command`. Menus, the right-click menus, the palette and keyboard shortcuts all call into it. Shortcuts can be rebound (Settings › Shortcuts records a key combo). Never hard-code a shortcut in a scene.
- **Escape backs out one step, everywhere.** Keep a global "escape stack" in `App.gd`. Each overlay or state pushes a handler when it opens. The order is:
  1. Menus and dialogs close.
  2. A search clears.
  3. A text field loses focus.
  4. Notes, Bibliography, Stats or Export closes.
  5. Focus mode turns off.

  An open note closes before the Notes wall does.
- **Context menus are one scene, built from data:** a header, rows of `(icon, label, shortcut, callable)`, separators, swatch rows, and an icon-button row for format.
- **Toasts** are bottom-centre. An optional **Undo** button lasts 6 s. Ctrl Z outside the page triggers the last toast's Undo.

---

## 4. The editor core (the hard part)

Godot's `TextEdit` is plain text and `RichTextLabel` is display-only. Neither can do inline formatting, comment ranges, citation chips, footnotes and CRDT-backed collaborative editing. There are two options.

### Option A (recommended for fidelity): build a block-based editor
- **Model (Rust, in yrs):**
  - A document is an ordered list of **blocks**. Block types: `title(h1)`, `heading(h2)`, `subheading(h3)`, `paragraph`, `quote`, `bullet item`, `numbered item`, `section break`.
  - Each block holds a `Y.Text` with **marks**: bold, italic, underline, strike, link(url), highlight, comment(id), idea(noteId), typo (computed, not stored).
  - It also holds **inline embeds**: citation chip(sourceId, locator) and footnote ref(fnId).
  - Footnotes are a separate `Y.Array` of `{id, Y.Text}`, numbered by reading order.
- **View (GDScript + a custom `Control`):**
  - Each block renders through `TextServer` and `TextParagraph`, which gives shaping, line breaking, BiDi and per-run fonts.
  - Do your own hit-testing (`TextParagraph`/`TextLine` give caret positions and grapheme bounds), caret drawing, selection rects and IME (`DisplayServer.ime_*`, `_input` with `InputEventKey.unicode`).
  - Comment corner marks, highlight washes, idea-link edges, the typo squiggle and the search-match highlight are all drawn in `_draw()` from the range rects.
- **Virtualise:** only shape blocks near the viewport, and cache the shaped paragraphs per block per width.
- **Clipboard:**
  - Copy writes plain text plus an internal rich format.
  - Paste reads plain text, or HTML via `DisplayServer.clipboard_get()`. The HTML is cleaned to structure only, using the prototype's `PASTE_TAGS` map: P/DIV→p, H1/H2→h2, H3–H6→h3, B/STRONG→b, I/EM→i, U, S/STRIKE/DEL→s, A, BLOCKQUOTE, UL/OL/LI. Images are dropped, with a toast.

### Option B: embed a web view
- Use **godot-wry** or a WebView2 GDExtension and run the prototype's editor (moved onto ProseMirror/Tiptap) inside it.
- This is much faster to build and pixel-identical, but at that point Godot adds little over Tauri.
- Choose it only if the rest of the app must be Godot.

### Editing behaviours (apply to either option)
- **Typing shortcuts** (setting `mdkeys`, on by default), each followed by a space:
  - `# ` → Heading; `## ` → Subheading; `> ` → Quote; `- ` → bullet; `1. ` → numbered list.
  - `**text**` → bold; `*text*` → italic.
  - `---` + Enter → section break (`* * *`).
- **Smart quotes and dashes** (Language settings): straight quotes become curly; `--` becomes —.
- **Undo/redo is a per-file snapshot history.**
  - Group continuous typing into one step and restore the caret on undo.
  - The undo/redo buttons grey out when their stack is empty.
  - The history never goes into the file. With a CRDT, use `Y.UndoManager` scoped to local origin, so you undo only your own edits.
- **Selection word count:** while text is selected, the footer shows "N of M words".
- **Moving sections:**
  - Alt Shift ↑/↓ moves the current section (a heading plus everything under it).
  - Outline rows (except the H1) drag to move a whole section.
  - Both can be undone.
- **Focus mode** (Ctrl Shift F):
  - Chrome fades and the format bar stays visible.
  - Setting `dim` controls what stays bright: Paragraph / Sentence / Everything.
- **Typewriter scrolling** (setting): keeps the caret line vertically centred.
- **Heading trail** (setting): a cascading H1 › H2 › H3 breadcrumb pinned at the top of the editor. It appears when you scroll past a heading and fades while typing.
- **Spellcheck:**
  - Red squiggle under misspelt words.
  - Right-click shows suggestions, Ignore and Add to dictionary.
  - The language can be overridden per file.
- **Find and replace** (Ctrl F):
  - A floating bar with match count, previous/next, replace and replace all.
  - Gallery search can open a file with Find already on a specific match.

---

## 5. Screens and features

Each subsection says what it does, then how to build it. Exact visuals are in the prototype.

### 5.1 Window and app frame
- **Window buttons:** minimize / maximize-restore / close, each 34×30 with rounded corners; close hovers red.
  - They are always in the same place: vertically centred on the editor's 48 px top row (the row shared by the tabs and the "Comments" title).
  - Other screens' headers reserve space for them with a `--wc` padding, so their controls end 16 px before the buttons.
  - Build them as an overlay `Control` on top of everything, anchored top-right.
- **Header style:** "Inline" is the default. The alternative "Strip" (a 32 px strip) was rejected; don't build it.

### 5.2 Sidebar (rail)
- **Collapsed:** 84 px icon rail with hover tips. **Extended:** 232 px with labels beside the icons. Icons keep the same x position in both. Rows are 40 px, labels 13 px, and counts are right-aligned.
- **Layout:**
  - Top: logo; when extended, "Writing Editor" appears beside it.
  - App section: Gallery/home, Notes, Bibliography, Stats, Export.
  - Then "This file" (a hairline when collapsed, a label when extended): Outline, Bookmarks, Linked ideas, History. These open flyout panels.
  - Bottom: the expand/collapse toggle (Ctrl \\), then Settings.
- **Shared state:** the gallery sidebar is the same element as the editor rail and shares one collapsed/extended state. It defaults to collapsed and the state is remembered per viewer.

### 5.3 Projects gallery (start screen)
The app opens here (Photoshop-style). The logo returns to it. A project is one file.

- **Header:** a sticky 48 px row with the "Projects" title (14 px/600) and, on the right, search and New section. A hairline appears only once cards scroll under it.
- **Sidebar extras:** Open… and Join with code (no borders), plus views: Recent / All projects / Notes / Trash.
- **Sections:**
  - **Pinned** is built in, comes first and holds the New project card.
  - User sections are folder-like: collapsible, renamable and deletable.
  - The rest are unfiled "Projects".
  - A project is in exactly one section.
- **Cards:**
  - Each shows a page-thumbnail, name, status (Idea / Draft / Revising / Done) and edited time.
  - Right-click menu: Open, Pin, Move to, Rename, Duplicate, Compare versions (or "Compare with…"), Show in folder, Select, Trash.
- **Multiselect:** hold a click (~450 ms) or Ctrl-click. A floating bar appears with Pin, Move to, Trash and Done. With two cards selected, "Compare these two" is available.
- **Views:**
  - **All projects:** a flat sortable list (Name, Section, Words, Edited).
  - **Notes:** every note from every project on one wall.
  - **Trash:** greyed cards with Restore, Delete forever (with a confirm), and Empty Trash. Files are deleted for good after 30 days.
  - Trashing a project closes its tab. Every trash action can be undone.
- **Search:**
  - Filters the cards.
  - Also shows "In your files": the file name and match count, up to 3 serif snippet lines with the match marked, then "N more in this file".
  - Clicking a line opens that file with Find on that exact match.
- **Import:**
  - Drop files on the project area. The drop overlay covers only the project area, not the sidebar.
  - Or use Open… or the palettes.
  - Formats: .md .txt .html .docx .odt.
  - See §5.17.

### 5.4 Tabs (editor header)
- **Open projects are tabs in the 48 px row.**
  - Clicking the active tab opens its **file menu**, which only holds actions on that file:
    - Rename, Save as…, Save a version…, History, Compare
    - Export…, Print
    - File settings…, Start a writing sprint…
    - Move to trash
  - × or middle-click closes a tab.
  - Drag reorders tabs.
  - Right-click: Close / Close others / Close to the right / Rename.
  - **+** opens the Open palette.
- **Sizes and overflow:**
  - Tabs are at least 120 px; the active tab is at least 150 px.
  - The strip scrolls with the mouse wheel, hidden edges fade, and the active tab is kept in view.
  - A "N ⌄" button appears only when tabs are hidden. It lists every open file.
- **Presence faces:** 16 px overlapping faces after the title show who else is in the file.
  - At most 2 faces, otherwise 1 + "+N".
  - Each is ringed in the tab's colour, with a tooltip like "Ana and Leo are here".
  - Controlled by Settings › Sharing.
- **Keys:** Ctrl N new project, Ctrl W close tab, Ctrl Tab / Ctrl Shift Tab (and Ctrl PgDn/PgUp) cycle tabs.
  - Closing the last tab returns to the gallery.
- **Top-right tools:** undo/redo, find and focus sit in the editor's top-right, on the Comments title line.

### 5.5 Writing page
- A centred serif column (width, spacing and font from Settings or File settings).
- **Footer:**
  - Left: the save/sync status button.
  - Right: the sprint clock button, then word count / goal, a green "+N" for this session's words (setting), a zoom chip like "125%" (click to reset; shown only when zoom isn't 100%), and the spelling language.
- **Gutter bookmarks:** click the left gutter to bookmark a line (sidebar bookmark glyph). They are listed under Bookmarks.
- **Essay rail:** a custom scrollbar showing heading ticks, comment dots and bookmark marks. Click or drag to scroll.
- **Text zoom:** Ctrl + / Ctrl − / Ctrl 0, from 80% to 200%. It is per viewer and never saved in the file.

### 5.6 Floating format bar
Appears above a selection. It stays visible in focus mode. Groups, left to right:
- **Text style** dropdown (Paragraph / Heading / Subheading / Quote). It opens upward and each entry is previewed.
- **B I U S.**
- **Lists:** bullet and numbered.
- **Link, Highlight, Clear formatting.** Clear formatting keeps comments, idea links, citations and footnotes.
- **Footnote** (Ctrl Alt F) and **Section break.**
- No font, alignment or colour controls.

### 5.7 Comments
- **Anchoring:** comments always start from a text selection (Ctrl Alt M, the right-click menu or the selection menu). There is no "+" button.
- **Marking style** (setting):
  - **Corner marks** (default):
    - A faint author-colour wash behind the range: 8% opacity, 14% when selected, square corners.
    - L-brackets at the top-left and bottom-right, offset 3 px outward diagonally, concentric with the wash corners.
    - Arms 7 px long with a 1.5 px stroke (9 px / 2 px when selected).
  - **Dotted underline** is the alternative.
- **Panel:**
  - 392 px wide on the right.
  - Header: "Comments N".
  - Comments are aligned to their anchor and colour-coded per person, with a dotted left rule.
  - Threads use Reddit-style connector lines.
  - The reply box sits under the selected thread, with drafts kept per comment.
  - Posting uses Ctrl Enter or Enter (setting).
- **Comment actions:**
  - Edit in place (⋯ › Edit, double-click, or right-click). Ctrl Enter saves, Esc cancels, and "· edited" appears after the time.
  - Resolve; Delete (undoable).
  - Copy text; Go to the passage.
  - Reassign.
  - Expandable "Original text" snapshot if the passage changed.
- **Corners:** drag the corner marks to adjust a comment's range.
- **Resolved comments:** Collapse or Hide (setting).
- **@mentions:** a popover lists the people on the file; names appear coloured.
- **Scrolling:** the mouse wheel over the panel scrolls the document.
- **Footer:**
  - Faces of the other people, never You. At most 3 discs; past 3 people it shows 2 faces + "+N".
  - **Invite** button on the right, which opens the share card (§5.15).
- **Who can comment:** guests with "Can comment" can comment and reply but not change the text.

### 5.8 Notes (post-it wall) and idea links
- **Convention:** people use a dotted edge; ideas use a solid edge.
- **Wall:**
  - Slightly tilted post-its in 5 colours.
  - The header is 72 px with an 18 px title. Its search sits up on the window-buttons' line.
  - New note is a 52 px round brand "+" button, bottom-right.
  - Order: Newest/Oldest first (setting).
  - Colour for new notes: "Take turns" or a fixed colour.
- **Open note view:** opens as a full note. Escape closes the note before the wall.
- **Idea links:**
  - A text range can be linked to a note.
  - The comments panel shows "Relates to: <title>" plus an open arrow, never the note's content.
  - Deleting a note can be undone, and its links re-wrap in place.
- **Right-click menus:**
  - Note: title header, Open, colour swatches, Show in text (if linked), Copy text, Duplicate, Delete.
  - Empty wall: New note.

### 5.9 Bibliography (Zotero-style)
- **Scope:** a full view, shared by every project; the library path is in Settings.
- **Table:** a sortable table of sources on the left and an editable info pane on the right.
  - The pane header is 48 px and holds the source type.
  - The trash button is at the footer's right.
  - Edits save as you type.
- **Source types and fields:** see `SRC_TYPES` / `SRC_FIELDS` in the prototype. Types are Book, Journal article, Thesis and Web page. Extra fields: Short title, Language, URL, Call number, Extra.
- **Add source:** a floating round + offering ISBN / DOI / URL or blank.
  - ISBN, DOI and URL need lookups; use Open Library, Crossref and page metadata.
- **Citation style:** Chicago author-date (default), Chicago notes, MLA or APA.
  - The style relabels the chips in the text, the bibliography and copied citations.
  - Include a live preview.
- **Cite** (palette or menu): pick a source and insert a **citation chip**. Clicking a chip opens its source.
- **Removing sources:** a cited source can't be removed, only uncited ones.
- **Right-click menus:**
  - Row: Copy citation, Show in text, Duplicate, Remove.
  - Empty table: Add source…

### 5.10 Stats
- A calm single column, never a dashboard grid.
- **Hero card** (flat; no gradient):
  - Goal ring % with Today vs the daily goal.
  - This week vs last week.
  - Streak with 7 dots.
- **Goal cards**, edited inline:
  - File goal (the same number as the footer).
  - Daily goal.
  - Deadline → words/day needed. Wording is "due today" / "due tomorrow" by calendar day, and today counts.
- **14-day bar chart:**
  - A dashed daily-goal line, labelled (e.g. "300 a day") in its own gutter to the right.
  - Bars over the goal are full brand colour.
  - Bars are softer on the Light theme.
- **"This text"** in a 3×2 grid: words, characters, sentences, paragraphs, reading time, read-aloud time.
- **Readability:**
  - A Flesch score on a one-colour scale: a neutral track filled to the score in brand, with faint ticks at band changes.
  - A plain-language band (`READ_BANDS`).
  - Rows compared with typical essay ranges.
  - The longest sentence is quoted; clicking it jumps there.
- **Vocabulary:**
  - Percentage of different words and percentage of long words.
  - "Words you lean on" chips sized by count (a stop-word list is in the prototype).
- **Recent sessions and Writing sprints:**
  - Shown as a tree with cascade lines.
  - Session time (app open) and Active time (typing; pauses after the idle setting) are kept separate.

### 5.11 Writing sprints
- **Starting a sprint:** the quiet clock button in the footer (the timer replaces it while running), File menu › "Start a writing sprint…", the palette, or Ctrl Alt S.
  - Ctrl Alt S also pauses and resumes during a sprint.
- **Options:**
  - Length: 10 / 15 / 25 / 45 min (default from Settings).
  - Optional word target.
  - Optional focus mode.
- **During the sprint:** a ring-timer pill in the footer. Click it to pause or end.
- **Afterwards:** a result dialog, and the sprint is logged under Stats › Writing sprints.
- **Sprint lock** (setting `sprLock`, captured when each sprint starts):
  - A lock icon shows on the timer.
  - Godot: `DisplayServer.window_set_flag(WINDOW_FLAG_ALWAYS_ON_TOP, true)` during the sprint.
  - On `NOTIFICATION_APPLICATION_FOCUS_OUT`, grab focus back (`window_move_to_foreground`) and show a "Sprint lock is on" dialog: Keep writing / Pause sprint / End sprint.
  - Turn the flag off on pause or end.
  - Windows won't let an app fully block Alt Tab. Refocusing is the realistic behaviour; that is what the prototype describes.

### 5.12 Command palette and Open palette
- **Ctrl K:** search commands, projects and headings in this file.
  - With no query: Commands + Recent projects.
  - With a query: Commands, Projects, In this file.
- **Ctrl O (Open mode):**
  - A headerless top group: New project, Import a file….
  - Then Projects (each marked "Open now" / "In a tab" / edited time).
  - Then "Shared with you" › Join with code….
- **Command list:** `COMMANDS` in the prototype, around line 5326. Shortcuts are listed in §6.
- **Keys:** ↑/↓ to move, Enter to run, Esc to close.

### 5.13 Settings
- **Layout:** a floating dialog like the palette (Ctrl , or the rail). Categories on the left; on the right, one column of label + hint rows with toggle / segmented / select / stepper / number / text / swatch / path / key controls.
- **Search:** a search box filters the rows.
- **Changes apply live.**
- **Categories and keys:** copy the `SETTINGS` array (prototype around line 4952) exactly:
  - **Writing:** live type preview; font; text size; zoom; line width; line spacing; heading trail; typewriter scrolling; focus-mode brightness (`dim`); typing shortcuts.
  - **Appearance:** theme (Light / Dark / Darker); accent; sidebar (Collapsed / Extended); animations.
  - **Language:** spelling language; check as you type; smart quotes; em dashes.
  - **Goals & stats:** word goal for new projects; daily goal; idle pause (1/2/5/10 min); streak threshold; session words in the footer; sprint default length; sprint focus; sprint lock.
  - **Comments:** your name; mark style; resolved (Collapse / Hide); post with Ctrl Enter / Enter.
  - **Sharing:** invite permission (Edit / Comment); presence faces on tabs; who can ask to join (Anyone with the code / Steam friends only; *enforced*); hide the room code until revealed.
  - **Notes:** colour for new notes; wall order.
  - **Citations:** style; library path.
  - **Export:** format; page size; font; folder.
  - **Files & saving:** projects folder; version history retention; show the last-synced time; backup to a second folder.
  - **Importing:** Word/ODT comments (Keep / Leave out); name the file after its first heading.
  - **Shortcuts:** rebind every shortcut in `KEYS`.
- **File settings** (file menu) override, per file: word goal, spelling language, citation style and export page size. Each defaults to "Same as Settings".
- **Keyboard shortcuts sheet** (Ctrl /): two columns (Files and tabs, View, Writing, Comments, As you type). It reads the current bindings.

### 5.14 Versions, History and Compare
- **Automatic versions:**
  - Saved when you leave a file (tab switch or close) and after 2 minutes idle, but only if the text changed.
  - "Save a version…" saves a named one.
- **History flyout:**
  - Current text first, then versions newest first, grouped by day.
  - Two-line rows: a 13 px name, and 11.5 px "time · words" with a +/− word delta.
  - A dot per kind: green ringed = current; filled brand = named; hollow = autosave.
  - Right-click a version: Compare / Restore / Name / Delete (with an undo toast).
- **Compare** is a full view built like Export:
  - One sheet split in two: Before (red dot) and After (green).
  - Paragraphs are aligned row by row.
  - Reworded text is marked word by word (struck red / green).
  - Added or removed paragraphs are tinted, with a hatched gap on the other side.
  - Right column:
    - Before/After pickers (current text, this file's versions, or any other file) and Swap.
    - +added / −removed / N changes.
    - Whole text / Changes only (unchanged runs fold).
    - A change list (Reworded / Added / Removed, "in <heading>") with prev/next (Alt ↑/↓).
  - Footer: Restore this version (saves the current text first; can be undone), or Save a version.
  - "Bring back" on the live side for a removed or reworded paragraph.
- **Godot:**
  - Store versions as CRDT snapshots: `yrs` `Snapshot`, or the encoded state vector plus a full encode.
  - Diff in Rust with `similar`.
  - Render the two columns as read-only block views that reuse the editor renderer.

### 5.15 Sharing, access and joining (Steam)
- **Access roles:** Owner / Can edit / Can comment (`ACC_RANK` comment 1, edit 2, owner 3).
  - Invites start at the Settings default (Comment).
  - Guests see no invite UI.
  - Comment-only guests get a read-only page; menus are gated to match.
- **Share card (Invite):**
  - A friend search box.
  - Steam friends grouped Online / Offline, with status dots and an Invite → "Invited" button for each.
  - An "On this file" list with a role button for each person. It opens a menu: Can edit / Can comment (one-line descriptions), and Remove from this file (Cancel invite if pending). All of these can be undone.
  - A **room code** `XXX-XXX` with copy and regenerate.
    - The code is masked `•••-•••` until revealed with an eye button.
    - Copy works while masked, and the code re-masks when the card closes.
    - This is a hard requirement, for streaming.
- **Join with code** (gallery sidebar, Ctrl O › Shared with you, palette):
  - One large monospace field; input is auto-uppercased and auto-dashed.
  - Join opens the shared file as a project and a tab.
- **Owner's join-request card:** appears top-right under the window buttons and stays until answered.
  - **Steam friend:** coloured avatar with an online dot, green "Steam friend · Online", and a primary **Let in** button.
  - **Non-friend:** faceless dashed avatar and "Not on your Steam friends list".
    - An amber-ruled note: "They used your room code. Didn't share it? Make a new code".
    - Let in is only a plain outline button, with no nudge to accept.
  - If "Steam friends only" is set, non-friend requests are refused automatically and a toast is shown.
- **Branding:** keep everything in the app's own style, with no Steam branding.
- **Godot / GodotSteam:**
  - One **Steam lobby** per shared file, hosted by the owner. Lobby data holds the file ID, the room code hash and the owner.
  - Lobby type is friends-only or invisible. **Never list lobbies:** App ID 480 is shared with the world, so join by invite (`activateGameOverlayInviteDialog` / `inviteUserToLobby`) or by lobby ID resolved from the room code.
  - A join request is a P2P message to the owner. The owner's Let in adds the guest's SteamID to the file's ACL and replies with the role.
  - Transport: `SteamNetworkingMessages` (reliable channel for CRDT updates, unreliable for cursors and presence).
  - Avatars: `getPlayerAvatar` → `Image` → `ImageTexture`, then a circle mask.
  - Presence (faces on tabs): from lobby members.

### 5.16 Collaboration and sync model
- **Live editing:**
  - Live, Google Docs-style co-editing, **hosted on the owner's machine**.
  - The file is live only while the owner is online. There is no server.
- **Guests:**
  - Guests keep a **local copy**. When the owner is offline they keep working on it.
  - The save indicator shows "Owner away", then "Sent for review" with change counts.
- **One CRDT doc per file (yrs):**
  - On connect, exchange state vectors and send the missing updates.
  - Remote cursors and selections are drawn in each person's colour.
- **Review first:**
  - A guest's offline changes reach the owner as a **review**, not a silent merge.
  - The owner sees a card: "Ana made N changes while you were away" with Later / Accept all / Review.
  - **A version is saved before applying.**
  - Review mode shows green insertions and red strikethrough deletions inline, and a review bar ("N of M left", tooltip "Made while you were away") with Accept/Reject per change and prev/next.
  - Comments from offline guests arrive directly, with no review.
  - The version system is the safety net, not the merge tool.
  - Implementation: apply the guest's offline updates to a **fork** of the doc, diff the fork against the owner's doc (block and word level), and present the hunks. Accepting a hunk applies that change to the real doc.
- **Save/sync button** in the footer: Saved / Saving / Offline (N changes queued) / Syncing / Owner away / Sent for review.
  - It opens a popover with the last-synced time (setting) and the state.
- **Saving to disk:** the CRDT's encoded state is written under the projects folder after every change (debounced about 500 ms). Do an atomic write: temp file + rename.
- **Steam Cloud** is only an optional backup between the owner's own machines. Don't trust App 480's shared Cloud.

### 5.17 Import
- **Formats:**
  - **.md:** pulldown-cmark.
  - **.txt:** blank line = new paragraph.
  - **.html:** the paste cleaner.
  - **.docx:** docx-rs or a hand parser of `document.xml`.
  - **.odt:** `content.xml`.
- **Title:**
  - The first H1 becomes the title (setting: or use the file name).
  - Word/ODT `Title` style → title; `Subtitle` → subtitle paragraph.
- **Comments** (setting Keep / Leave out):
  - Word: read `comments.xml` plus `commentsExtended.xml` (replies via `paraIdParent`) and anchor the comments on their `commentRangeStart`/`End` ranges.
  - ODT: `office:annotation` / `annotation-end`.
  - An ODT comment by "Unknown Author" whose first line is "Name:" takes that name as the author.
- **Cleaning:** images, fonts and colours are dropped.

### 5.18 Export and Print
- **Entry points:** a full section in the rail (after Stats), the file menu Export…, Ctrl E, or the palette.
- **Header:** back, "Export", page count. A Fit / 100% zoom control floats in the preview's top-right.
- **Preview:**
  - Print-like, at real page sizes (A4 794×1123, Letter 816×1056, A5 559×794 px at 96 dpi), paginated block by block.
  - EPUB previews as reader screens; Web as one long sheet; MD and TXT as the actual file text.
- **Options column** (392 px):
  - Format tiles: PDF, Word, OpenDocument, Rich Text, EPUB, Web page, Markdown, Plain text. Each has a one-line hint.
  - Then only the sections that format supports:
    - **Page:** size; margins (Narrow 48 / Normal 76 / Wide 104); page numbers.
    - **Text:** font; size; line spacing (Single 1.35 / Relaxed 1.6 / Double 2).
    - **Colours:** paper (White, Cream, Grey, Night) and heading colour (Ink, Violet, Navy, Sepia, Forest).
    - **Include:** title, bibliography, footnotes, comments.
  - Comments: Leave out / As notes / In the margin. In the margin is Word and ODT only, as real comments with replies, previewed as Word-style balloons in a grey markup margin. Resolved comments are left out.
  - Footer: the file name with its extension, then Export; Print sits beside it.
- **Print** (Ctrl P) prints the preview pages at real size.
  - Godot has no print API. Export a temporary PDF and open it with `OS.shell_open`, or call Windows printing through a small Rust helper.

---

## 6. Keyboard shortcuts (defaults; all rebindable)
```
Ctrl K command palette     Ctrl O open a project     Ctrl N new project      Ctrl F find & replace
Ctrl Shift F focus mode    Ctrl Alt M comment        Ctrl Alt S sprint       Ctrl Alt F footnote
Ctrl E export              Ctrl P print              Ctrl Shift S save as    Ctrl W close tab
Ctrl Tab / Ctrl Shift Tab (Ctrl PgDn / PgUp) next / previous tab
Ctrl \ sidebar             Ctrl , settings           Ctrl / shortcuts sheet
Ctrl + / Ctrl − / Ctrl 0 text zoom      Ctrl Z / Ctrl Y undo / redo
Alt Shift ↑/↓ move section             Alt ↑/↓ prev/next change in Compare     Esc back out one step
```

---

## 7. Right-click menus (all contextual)
- **Text, by what is under the cursor:**
  - **Misspelt word:** suggestions, Ignore, Add to dictionary.
  - **Citation chip:** Open source, Change locator, Copy citation, Remove.
  - **Idea link:** Open note, Unlink.
  - **Commented text:** Open comment, Resolve.
  - **Selection:** a format icon row, then Cut / Copy / Paste, then Comment / Link idea / Cite / Find.
  - **Caret:** Paste, Insert footnote, Section break, Cite.
- **Elsewhere:** tabs (§5.4), gallery cards (§5.3), notes (§5.8), sources (§5.9), comments and replies (§5.7), versions (§5.14).

---

## 8. Data on disk
```
<Projects folder>/
  library.json            # sections, project order, pins, trash (with deletedAt), shared bibliography path
  <projectId>/
    doc.ycrdt             # yrs encoded state (text, comments, footnotes, bookmarks, idea links)
    meta.json             # name, colour, status, goal, deadline, file-settings overrides, ACL (SteamIDs + roles), room code hash
    notes.json            # notes for this project (or a Y.Map in doc.ycrdt if notes should sync)
    versions/<ts>[-name].ysnap
    stats.json            # sessions, sprints, daily word counts
<user://>
  settings.json           # SET (per viewer: theme, zoom, rail state, shortcuts…)
  bibliography.json       # default library location
```
- **Comments** live in the CRDT as a `Y.Map` of `{id, author, steamId, text, time, edited, resolved, replies[], originalText}`. Their range is the `comment(id)` mark in the text.
- **Trash** keeps files for 30 days; purge them at startup.

---

## 9. Build order (milestones)

Each milestone ends with a side-by-side screenshot check against the prototype at 1280×800 in all three themes.

1. **Shell:** borderless window, window buttons, Tokens/Theme, fonts, rail (collapsed and extended, animated), empty screens, Escape stack, command registry, toasts.
2. **Editor core (§4):** blocks, marks, caret, selection, IME, clipboard, undo, typing shortcuts, smart quotes, focus mode, typewriter scrolling, heading trail, footer word counts, zoom. *This is the biggest milestone; prototype it first to de-risk.*
3. **Gallery and tabs:** projects, sections, pins, multiselect, trash, search inside files, tab strip behaviours, file menu, Open palette, command palette.
4. **Format bar, spellcheck, find and replace, footnotes, section breaks, outline, bookmarks, essay rail.**
5. **Comments:** corner marks, panel alignment, threads, replies, editing, resolve, @mentions, range dragging.
6. **Notes and idea links; Bibliography and citations.**
7. **Settings, File settings, shortcuts sheet, rebinding.**
8. **Versions, History, Compare.**
9. **Stats and sprints** (including sprint lock).
10. **Import and Export/Print.**
11. **Steam:** init on 480, friends, share card, room codes, join requests, ACL.
12. **Live sync:** yrs over Steam P2P, remote cursors, presence faces, offline queue, Owner away, review-first merge.
13. **Polish:** motion setting, Light theme pass, performance (60 fps scrolling on a 20k-word file, idle CPU near 0%), installer, Steam depot.

---

## 10. Acceptance checklist
- [ ] Every screen matches the prototype at 1280×800 in Light, Dark and Darker, overlaid at the same size.
- [ ] Window buttons sit in the same place on every screen, and nothing pushes the sidebar or tabs down.
- [ ] No font, colour or alignment controls in the format bar; no images anywhere.
- [ ] Escape always backs out exactly one step.
- [ ] Every destructive action has Undo (toast) or a confirm (delete forever).
- [ ] Undo, zoom and per-viewer settings never enter the saved file.
- [ ] Room code is masked by default, re-masks when the card closes, and copy works while masked.
- [ ] "Steam friends only" really refuses non-friends.
- [ ] Comment-only guests cannot change the text through any path (typing, paste, drag, menus, shortcuts, import).
- [ ] Offline guest edits never land without the owner's review, and a version is saved first.
- [ ] The App ID lives in exactly one place.
- [ ] Two Steam accounts on App 480 can co-edit, go offline, edit, reconnect and review.

---

## 11. Where to look in the prototype
Search `writing-editor.html` for these names:

| Topic | Names |
|---|---|
| Colours and type | `:root`, `:root.light` (top of the file); Darker overrides near `applySettings` |
| Settings | `SETTINGS`, `KEYS`, `FONTS`, `WIDTHS`, `SPACING`, `ACCENTS`, `ZOOMS` |
| Palette | `COMMANDS`, `palGroups` |
| Undo | `HIST`, `histTick`, `histUndo` |
| Sync and access | `SYNC`, `drawSave`, `setOnline`, `OWN`, `RV`, `rvApply`, `drawRv`, `showOfflineCard`, `ACCESS`, `ACC_RANK` |
| Sharing | `SHARE`, `PERMS`, `FRIENDS`, `JOINERS` |
| Sprints | `SPR`, `sprintLockAsk` |
| Export | `EX_FMTS`, `EX_SIZES`, `EX_MARGINS`, `EX_FONTS`, `EX_SPACING`, `EX_PAPER`, `EX_HEAD`, `EX_REALCM`, `exCmMode` |
| Import | `IMPORT_EXT`, `docxPrep`, `PASTE_TAGS` |
| Versions and Compare | `VERS`, `VLAST`, `KIND` |
| Stats | `STATS`, `READ_BANDS`, `STOP` |
| Notes | `NOTE_COLORS`, `TILT` |
| Bibliography | `SRC_TYPES`, `SRC_FIELDS`, `SRC_TAIL` |
| Gallery and tabs | `GAL`, `GAL_VIEWS`, `TABS`, `PRESENT`, `STATUS` |
