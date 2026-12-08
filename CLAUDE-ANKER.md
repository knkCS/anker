# anker Design System — AI Rules

This file is designed to be `@`-imported into a consumer project's `CLAUDE.md` so Claude Code instances working on that project automatically follow the anker design system. Add this line to your root `CLAUDE.md`:

```
@node_modules/@knkcs/anker/CLAUDE-ANKER.md
```

The full human-facing spec lives at the anker GitHub Pages docs site (linked from the `@knkcs/anker` README).

---

## Peer dependencies

anker 4.0.0 requires **React >=19** (as of July 2026). The library's
ref-as-prop convention (used across atoms and form wrappers) depends on React
19's ref-as-prop semantics; on React 18 refs were silently stripped. All known
consumers run React 19. See `CHANGELOG.md` for migration notes if you're on 18.

---

## Five design principles

1. **Refined Minimalism.** Surfaces are calm. Brand colors are the crown, not the carpet — primary action only.
2. **Density over air.** Power users spend hours here. Compact rows, tight spacing, small UI sizes — never cramped.
3. **Consistency over creativity.** If a pattern exists (status pill, empty state, filter toolbar), use it as-is. No per-product variants.
4. **Clear hierarchy.** Page title, primary action, content — answerable in under a second.
5. **Keyboard-first where it matters.** Search (`/`), command palette (`⌘K`), navigation must be keyboard-operable. Show shortcuts in tooltips.

---

## Token quick reference

**Palette anchors** (the visually-load-bearing step in each scale):
- `primary.700` (`#134788`) — action color (buttons, links, focus rings, active states)
- `secondary.600` (`#e9580c`) — brand orange (use sparingly; not for standard CTAs)
- `gray.700` — body text
- `gray.900` — headings

**Brand colors** (`brand.*`) — exact knk Brand Guidelines values for logos, headers, about pages. Do **not** use for interactive UI.

**Semantic tokens** (prefer these over raw):
- `bg-canvas` (page frame), `bg-surface` (cards/modals), `bg-subtle` (toolbars), `bg-muted` (hover)
- `default` / `emphasized` / `muted` / `subtle` (text)
- `border` (standard 1px), `border-emphasized` (a border that must show on a sunken `bg-canvas` surface), `accent` (action), `success`, `error`

**Status palettes** — pass as `colorPalette` on `Badge`, `Button`, `Alert`, `Progress`, `Tag` and every other palette-aware component; light + dark mode, `solid` / `subtle` / `outline`:
- `success` — done, healthy, passed ("Active", "Merged", "Passed")
- `warning` — needs attention soon, degraded, at risk ("Expiring", "Waiting for input")
- `danger` — failed, error, broken ("Failed", "Error", "Offline")
- `info` — neutral notice, in progress ("Running", "Queued", "New")
- `subtle` is the default status pill; `solid` for the one status that must stand out; `outline` for dense rows. No status meaning → `gray`.
- **`danger` is a status, `red` is an action.** A destructive action (delete, revoke, suspend) keeps `colorPalette="red"`; a failed/broken *state* uses `colorPalette="danger"`. Never swap them.
- `Alert`'s `status` prop picks Chakra's palettes, not anker's — write `<Alert status="error" colorPalette="danger">`.
- A status badge in code is `<StatusBadge tone="success" label="Passed" />` (`success` / `warning` / `danger` / `info` / `neutral` / `accent`); in a table, `<StatusBadgeCell toneMap={…} />`. `color` / `colorMap` are only for a colour that arrives as data (a user-picked status colour from the backend) — never a literal.

**Chart series palette** — `chart.series.1` … `chart.series.6`, the colours `@knkcs/anker/charts` gives its series in order (light + dark mode). Never colour a chart yourself; see **Charts**.

**Defaults:**
- Border radius: `md` = 6px (use this for buttons, inputs, small cards)
- Body font size: `md` = 14px
- Font stack assumes Inter Tight (UI) and JetBrains Mono (code) — consumer must load via Google Fonts
- Light + dark mode supported via `next-themes`

---

## Do

- **Use semantic tokens before raw tokens.** Reach for `accent` before `primary.700`. Why: semantic tokens are the contract, raw tokens are the implementation; raw use becomes a search-and-replace cost on the next visual update.
- **Show status with a status palette.** `colorPalette="success" | "warning" | "danger" | "info"`, never `green` / `orange` / `yellow` / `blue` from Chakra's defaults. Why: the status palettes are anker's own, tuned for WCAG AA in light and dark mode; Chakra's defaults step outside the closed palette. Destructive actions are the exception — they use `colorPalette="red"` (see Status palettes above).
- **Use `<Button variant="solid">` (not `variant="primary"`).** The `primary` variant is deprecated in anker. Why: `solid` reads from `colorPalette` automatically, so the same component works for `colorPalette="primary"`, `colorPalette="secondary"`, `colorPalette="gray"`.
- **Use `brand.*` only for branding surfaces.** Logos, headers, about pages. Why: brand colors are print-aligned and not WCAG-tuned for interactive UI.
- **Use anker components instead of raw Chakra.** Import from `@knkcs/anker/{primitives,components,atoms,forms,feedback}`. Why: anker wraps Chakra with consistent defaults; consuming raw Chakra bypasses those defaults and creates visual drift.
- **Respect `prefers-reduced-motion`.** No per-component handling needed — anker's theme enforces this globally. Why: users who set this OS preference get a broken UI if components add their own motion.

---

## Don't

- **No hex codes inline in components.** Always use tokens. Why: hex codes don't update when the design system evolves; tokens do.
- **No Material-style large shadows.** Anker shadows are deliberately dezent. Why: heavy shadows read as Material/Bootstrap-4-era and clash with the refined direction.
- **No `secondary.500` for standard CTAs.** The brand orange now lives at `secondary.600`; `secondary.500` is a lighter shade. Why: standard CTAs use `primary.700`, not orange — orange is for branded moments only.
- **No mixing radii within one component group.** A card with `lg` can hold inputs with `md`, but not a mix of `md` and `lg` siblings. Why: visual rhythm breaks when adjacent elements have different roundness.
- **No animations over 300ms.** Outside marketing/onboarding. Why: long animations slow down power users; the design language values immediacy.
- **No Chakra v2 patterns.** No `extendTheme`, `colorScheme`, `useColorMode` from `@chakra-ui/react`. Use `createSystem`, `colorPalette`, `next-themes`. Why: anker is built on Chakra v3 throughout; v2 patterns either error at build time or silently no-op.
- **No new color introductions.** If a color isn't in `colors.ts`, it doesn't exist. Why: the palette is closed by design — adding ad-hoc colors fragments the system.
- **No `maxW` on a Card inside a settings/detail template body.** See **Page layout** under Page templates.
- **No inline create-forms above a DataTable.** Use a header-action button (or `usePageActions` from a tab — the tab's `<Toolbar>` when the header carries the page's Save) that opens a `Modal`. Why: inline forms steal vertical space, drift from the master pattern, and split form state from the rest of the page.
- **Don't leave two `usePageActions` callers mounted at once.** For a tab page use nav-link tabs: a `<Tabs.Root value={current}>` containing only a `<Tabs.List>`, passed to the template's `tabs` prop, with the router rendering the active panel as `children` — only the active panel is ever mounted. If you own a `<Tabs.Root>` with `<Tabs.Content>` panels in the body, set `lazyMount unmountOnExit` yourself. Why: the page-header actions slot holds a single unkeyed registration, so mounted callers overwrite each other on every render — the header ends up showing an inactive tab's button (the "stuck Add button" fixed in anker 1.12). No template enforces this any more; `bodyTabs`, which applied the guard for you, was removed with the page-header redesign in v2.2.0. Pinned by the `usePageActions collision` tests in `detail-page-template.test.tsx`, mirrored for `SettingsPageTemplate`.
- **Never label a thing with an id.** An id (a KSUID, a UUID or any other generated key) never labels a thing in the UI: not in text, a table cell, a link, a title, a breadcrumb or a message. Show a name, a code or a reference instead (a Machine's name, `owner/repo#12`, a Spec's title). An id may appear only as a technical detail, in a field labelled with its name (for example "Session ID", in a Code block). Why: nobody reads or recognises a generated key at a glance; a page that names things by id cannot be read, and the id still serves debugging where it is labelled as what it is.
- **Don't wrap Card children in `<Box p="N">`.** `<Card>` body has built-in padding via Chakra's CardBody (~24px). Wrapping in `<Box p>` doubles it. Pass content directly (use `<Stack>` for layout). Why: a uniform Card body padding is the visual contract; per-Card overrides break visual rhythm and make Cards look heavier than the rest of the design system.

---

## Page templates

anker ships canonical page-level templates under `@knkcs/anker/templates`. **Use templates before composing primitives manually.** They guarantee visual parity across knkCMS solutions — module federation will assemble multiple solutions into one browser frame, and inconsistent page chrome will look broken.

Available templates:

| Template | Use for |
|---|---|
| `<AppShell>` | Authenticated chrome (sidebar · main · rail). Mounts the host contract (see **Host contract** below) and renders a `<PageHeader>` band spanning main + rail from the frame the page templates report. Renders the rail each screen reports via `usePageRail(node)` in its rail column. Also provides the opaque `usePageActions(node)` and `usePageHeader(node)` slots for bespoke chrome. |
| `<ContextRail>` | Right-rail container with sticky positioning, collapse toggle on the leading edge, and five mode-aware atom subcomponents for compact rendering at 44px: `IconButton`, `ValueTile`, `StatusIcon`, `Avatar`, `Divider`. Sections (`<ContextRail.Section>`) keep their expanded-mode chrome; in collapsed mode, only atom-tagged children render. Opt-in `resizable` width; `expandOn={selectedId}` opens a collapsed rail whenever the value changes. `<ContextRail.Tabs value onValueChange>` with `<ContextRail.Tab value label icon indicator>` children splits the sections into tabs under the header — controlled (the screen holds the tab, so it works in a reported rail), only the selected tab's sections render, an optional `indicator` is a count badge or a dot with an accessible label; collapsed, each tab is an icon button that expands the rail on that tab. To select a tab *and* open the rail, set `value` and change `expandOn` together. See `docs/page-patterns.md` §ContextRail patterns. |
| `<PageHeader>` | Three-row page header band (breadcrumb · detail · tabs). Props: `breadcrumbs`, `title`, `subtitle`, `eyebrow`, `actions`, `avatar`, `badges`, `meta`, `tabs`. Each row is independently optional except title. See `docs/page-patterns.md` §Page header anatomy. |
| `<IndexPageTemplate>` | List pages — header + optional tabs + toolbar + DataTable |
| `<DetailPageTemplate>` | Single-entity pages — reports a three-row header frame via `usePageFrame`. Props: `avatar`, `badges`, `meta`, `tabs`. Removed in v2.2.0: `subheader` (migrate to the `avatar` / `badges` / `meta` slots) and `bodyTabs` (migrate to nav-link tabs — see the `usePageActions` rule under Don't). |
| `<SettingsPageTemplate>` | Tabbed settings pages with form Cards |
| `<DashboardPageTemplate>` | Widget-grid overview pages |
| `<AuthPageTemplate>` | Login, register, MFA, verify — centered card, no shell |
| `<MarketingPageTemplate>` | Unauthenticated landing pages |
| `<ErrorPage>` | 404 / 500 / 403 |
| `<LoadingPage>` | Initial app boot |
| `<MaintenancePage>` | Service-down screens |
| `<SubNavLayout>` | Multi-resource navigation inside a `<DetailPageTemplate>` tab body — grouped vertical nav (left) + detail pane (right) with collapse toggle and `localStorage` persistence. |

**Rule:** if a template doesn't fit your page, file an issue — don't reinvent the layout.

- For multi-resource navigation inside a tab body, use `<SubNavLayout>` rather than rolling your own master-detail. It owns collapse state, persistence, and the divider — wire `<NavList.Item asChild>` to `<NavLink>` for URL deep-linking.
- For a tree in a `NavList` (a node and its child nodes, an outline), give the parent `NavList.Item` its children as `subItems` — never fake the nesting with padding. Own the open state: `expanded` + `onExpandedChange` (persistence, auto-expanding the selected item's parents, Expand all are yours). The chevron at the row start only toggles; the label keeps its own action (`asChild` button or link). Put a hidden child's status in the parent's `indicator` slot (it stays visible while collapsed) and its meaning in the label's accessible name. Arrow Right / Left open and close, and Arrow Left on a child focuses its parent, for free. See `docs/page-patterns.md` §8 "Nested items".

Full spec with composition diagrams, slot tables, and authoring rules: `docs/page-patterns.md` in the anker repo (linked from the GitHub Pages docs site).

### Page layout: the rules packages most often break

- **Tab bodies are flush; a form tab pads itself.** `DetailPageTemplate` and
  `IndexPageTemplate` render the body unpadded. A tab that is a `DataTable` or
  a full-width editor renders as it is, reaching both edges. A form tab wraps
  its own content in `<Box px="8" py="6">`. **Never pad every tab in one
  wrapper** around the router outlet or `children`. Why: a shared wrapper
  insets every table on the page, and undoing it from inside with `mx="-8"`
  couples the tab to the wrapper's exact value. `px="8"` is the `PageHeader`'s
  own inset, so a padded card lines up with the title above it.
- **`SettingsPageTemplate` needs ≥ 2 tabs**; with one tab or none, use
  `DetailPageTemplate`. Why: the settings template assumes a tab strip that
  switches between settings sections. Without tabs it is a detail page with
  the wrong body defaults (padded, capped at `3xl`). On a settings page with a
  table tab, pass `bodyPadding="none"` and let the form tabs pad themselves,
  as above.
- **No `maxW` on a Card in a template body.** Why: the template owns the body
  width (`maxBodyWidth`). A Card that caps itself sits orphaned and narrow on
  a full-width page, next to siblings that don't.
- **Quick actions go in the rail, not the header.** What you do *to* the
  entity (cut a release, duplicate, archive) belongs in the rail's Actions
  section, and the header keeps the one Save. Why, and how: the next section
  and ADR 0004 (`docs/adr/0004-one-save-in-the-header-entity-actions-in-the-rail.md`).

**Worked example:** taskhub-ui's task type detail
(`packages/taskhub-ui/src/components/task-types/task-type-detail.tsx` in
knkCS/taskhub). Its form tabs sit in a `DetailBody` (`<Box px="8" py="6">`),
its Versions `DataTable` is flush, and its quick actions are in a
`ContextRail`. Copy its layout but not its Save: it saves from a Card footer,
which predates ADR 0004.

**Checked, or prose.** `checkAnkerRules` (below) catches `SettingsPageTemplate`
without `tabs` and `maxW` on a `Card`. Padding and rail placement are judgement
calls, not checkable from source text, so they stay prose. Read them before
you lay out a page.

### Checking the rules: `anker-rules.test.ts`

`@knkcs/anker/rules` exports `checkAnkerRules(sources)`, the mechanical half of
this file. Hand it your package's sources and assert the result is empty:

```ts
// src/anker-rules.test.ts
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { checkAnkerRules } from "@knkcs/anker/rules";
import { expect, it } from "vitest";

const SRC = path.resolve(__dirname);
const sources = (dir: string): string[] =>
	readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const full = path.join(dir, e.name);
		if (e.isDirectory()) return sources(full);
		return /\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [full] : [];
	});

it("follows anker's rules", () => {
	const files = sources(SRC).map((f) => ({ file: path.relative(SRC, f), text: readFileSync(f, "utf8") }));
	expect(files.length).toBeGreaterThan(0);
	expect(checkAnkerRules(files)).toEqual([]);
});
```

Each violation carries `rule`, `file`, `line` and a `message` that gives the
reason. The rules are:

| `rule` | Flags |
|---|---|
| `no-raw-chakra` | an import from `@chakra-ui/*` |
| `no-hex-colour` | a quoted hex colour literal |
| `settings-template-needs-tabs` | `<SettingsPageTemplate>` without a `tabs` prop (a `{...spread}` passes) |
| `no-card-max-width` | `maxW` / `maxWidth` on `<Card>` |
| `no-select-field` | `SelectField` / `SelectFieldProps` imported (or re-exported) from `@knkcs/anker/*` — use `BaseSelectField` or `LookupSelectField` |

The checks read text, not an AST, and skip comments. Because the checks come
from the installed anker, a new rule reaches your test when you upgrade, with
no copy-paste.

### One Save in the header; the entity's actions in the rail (ADR 0004)

- **The `PageHeader` Save is the one Save on a detail or settings page.** Pass
  it as the template's `actions`. A Card footer never saves; settings that
  genuinely save on their own get a tab of their own. (Modals keep their own
  Save/Cancel footer — a modal is its own scope.)
- **Tabs keep a draft each; Save persists every changed tab at once.** Only
  the active nav-link tab is mounted, so hold the drafts above the router
  outlet, not in each tab's form state. A tab publishes
  `setTabDirty(key, isDirty)` from its draft and does **not** clear it on
  unmount.
- **The Save shows unsaved changes and leaving asks first.** Mount
  `<TabDirtyProvider key={id}>` (`@knkcs/anker/navigation`; the key starts
  a clean registry per record) *above* the component that renders the
  template; there read `const { dirtyTabs } = useTabDirty()` and
  build the Save from it — `disabled={dirtyTabs.length === 0}`, label
  "Save · 2 tabs changed", `onClick={() => saveAll(dirtyTabs)}` — plus
  `<UnsavedChangesGuard isDirty={dirtyTabs.length > 0} safePathPrefix=…>`.
  The Save closes over that state because a reported action renders outside
  the screen's providers (Host contract below); never read dirty state from
  context inside the action.
- **The header holds the one primary action; what you do *to* the entity goes
  in the rail.** Cut a release, duplicate, archive, delete, make default →
  the rail's **Actions** section (`ContextRail.IconButton`); at-a-glance facts
  → an **About** section. The rail never holds Save. A detail page whose tabs
  are forms **keeps** its quick-actions rail — `<ContextRail storageKey=…>`.
- **An explicit `actions` Save hides `usePageActions`.** On a page whose
  header carries Save, a tab's add goes in that tab's `<Toolbar>`, not
  `usePageActions`. A drawer editing a nested child applies into the tab's
  draft ("Apply"); it never persists on its own.
- **A rail action that opens a dialog sets screen state; the screen renders
  the dialog.** The rail renders outside the screen's providers, so a dialog
  inside the rail node loses its form/query/router context.

Spec and example: `docs/page-patterns.md` §4.2 and §10 "Save-button placement".

---

## Host contract

`@knkcs/anker/host` is how a screen and the host that draws its page frame
talk. **If your screens are mounted by another application (core), the host
renders the header — not you.** Build screens on the page templates and the
frame reports itself.

- **Screens report state, hosts render it.** `usePageFrame({ title, subtitle,
  eyebrow, breadcrumbs, avatar, badges, meta, tabs, actions, sticky })` — the
  same fields as `<PageHeader>`. `DetailPageTemplate`, `IndexPageTemplate` and
  `SettingsPageTemplate` call it for you; call it yourself only on a screen
  that uses none of them. `actions`, `avatar`, `badges`, `meta`, `tabs` are
  `ReactNode`s: you own what an action does, the host owns where it goes.
- **A host mounts `<HostProvider identity onFrameChange>` once**, at its root,
  and keeps the frame it receives in a component that gets the screens as
  `children` — never in a component that re-creates the screen tree, or a
  frame carrying a fresh element re-renders itself forever. `onFrameChange`
  gets `null` when the reporting screen unmounts. `<AppShell>` is a host:
  under it nothing changes, the band is drawn from the frame.
- **The side rail travels on the contract too.** `usePageRail(node)` (from
  `/host`, also re-exported from `/templates`) reports the screen's rail —
  status tiles, activity, the entity's actions (never Save) — to the provider's
  `onRailChange` (`null` on unmount). The host renders it where its layout
  puts rails; `<AppShell>` renders it in the rail column, over its `rail`
  prop. It is not a `PageFrame` field.
- **A screen's actions travel on the contract as data.**
  `useScreenActions([{ id, label, icon, shortcut, isAllowed, onSelect | to }])`
  reports the actions that belong to the screen; the host draws them in its
  own controls (`HostSidebar`: "On this page" in "+ New") and reads them with
  `useReportedScreenActions()` or `onActionsChange` (`[]` on unmount). Not
  `usePageActions` — that is `AppShell`'s opaque header slot. Leave out an
  action the user may not run with `isAllowed`, never by disabling it. Fresh
  `onSelect` / `isAllowed` closures each render are fine; the latest ones run,
  and only a data change or a predicate's changed answer re-reports.
- **Reported nodes render outside your screen's providers.** A host draws
  the frame's `actions` and the rail node away from the providers your
  screen mounts, so those nodes must not read screen-local context (form
  context, a provider the screen mounts) — close over state or pass
  handlers. Example: `<DirtyCounter />` reads `useFormContext`, so reported as a
  toolbar action it silently renders nothing under a host — build the chip
  from `formState` read inside the screen instead.
- **Identity comes from the contract, not props.** `useHostIdentity()` returns
  `{ userId, workspaceId, members }`; `members.list()` and `members.byId(userId)`
  are synchronous over what the host already fetched. Build one with
  `createHostMembers(list)`. Don't take a current-user or members prop on a
  screen any more.
- **No provider is fine.** The reporting hooks (`useScreenActions` too) are no-ops and identity is
  `emptyHostIdentity` (`""` ids, no members) — never null, so compare against
  `userId` and get no match rather than null-checking. Stories and isolated
  tests need no wrapper.
- **A nested provider without `identity` inherits its parent's.** Wrap your
  standalone `<AppShell>` in `<HostProvider identity=…>` to provide identity;
  an `AppShell` nested under a host does not shadow the host's identity, but
  it does capture the frames and rails beneath it.
- **Test with `<TestHost ref>`** from the same subpath: `host.current.frame` is
  the last reported frame, `host.current.rail` the last reported rail node, `host.current.actions` the last reported screen actions, `host.current.setIdentity(…)` (in `act()`) changes
  who is looking. Assert the title, breadcrumbs and actions your screen
  reports; never reach into the slot store.
- **`usePageActions` from a tab body reaches `AppShell` only.** Under a foreign
  host it registers into nothing; a screen that needs its actions everywhere
  passes them to the template's `actions` prop.

---

## DataTable cells

anker ships 16 reusable cell components for `<DataTable>` columns. They are exported from `@knkcs/anker/components` (the same import path as `DataTable`, `Card`, `Modal`, etc.). **Use cells before composing primitives.** Inline `<Badge>` / `<Box>` / `<Text>` / `<Tooltip>` cell content fragments the visual language and silently misses later improvements (a11y, dark mode, density).

**Rule:** cells are the contract — if no cell fits, file an issue and propose a new cell. Don't hand-roll.

**Rule:** a DataTable cell renders its value through one of anker's cells; a long text value through TruncatedTextCell (without `maxLength` it is the plain text cell), never through raw text. Why: how a long value is shortened and shown whole lives in anker's text cells, so it improves in one place for every table; a raw string has none of it and runs into the next column, where neither value can be read.

**Rule:** a cell never shows an id as the label of a row's thing — see **Never label a thing with an id** under Don't. Where an id must appear as a technical detail, its column is headed with the id's name ("Session ID") and renders it through `CodeCell`.

| Cell | Use for |
|---|---|
| `ActionCell` | row action icons |
| `BooleanCell` | yes/no |
| `CodeCell` | monospace code |
| `ColorSwatchCell` | color swatch |
| `CountCell` | "N items" |
| `DateCell` | timestamps and days, in the UI language |
| `DeviceCell` | User-Agent → browser/OS + tooltip |
| `IdentityCell` | avatar + name (+ subText) |
| `LinkCell` | internal link |
| `MenuCell` | row overflow menu |
| `NumberCell` | numbers |
| `SlugCell` | mono slugs, handles and codes |
| `StatusBadgeCell` | status pill: `toneMap={{ failed: "danger" }}` + `fallbackTone` (`colorMap` only for data-driven colours) (+ optional `tooltip`) |
| `SwitchCell` | inline toggle |
| `TruncatedTextCell` | text (+ optional `subText`, `maxLength`) |
| `UrlCell` | external URL |

Import path: `@knkcs/anker/components`.

```ts
import { IdentityCell, StatusBadgeCell, DateCell } from "@knkcs/anker/components";
```

Full slot/prop tables: `docs/react-table-reference.md`. Mapping guide for common column intents: `docs/page-patterns.md` §11.13.

### DataTable column widths

- **Give a wide table's columns a `size`**, the width of the column's content
  in px: `columnHelper.accessor("due", { header: "Due", size: 110 })`. The
  header and every cell get that plus the cell's padding — anker adds the
  padding, so never add it yourself.
- **A trailing actions column takes `minSize`, not `size`**: at least that
  much, and whatever room the table has over.
- **The table is then never narrower than its columns** (the drag-handle and
  selection columns counted by anker) and scrolls sideways inside its
  container instead of squeezing them. Don't set a `min-width` on the table or
  widths on `th:nth-child` yourself — that copies anker's padding and built-in
  column widths into your code, and it breaks when they change.
- With no `size` / `minSize` on any column, the columns share the width as
  before.

---

## Form fields

- **A select in a form is `BaseSelectField`, or `LookupSelectField` when the
  options come from a server; a native select only for toolbar filters**
  (`NativeSelect` from `@knkcs/anker/primitives`). `SelectField` (a native
  select) is **deprecated** and removed in the next major; the
  `no-select-field` rule flags new imports of it.
- **`BaseSelectField`** (`@knkcs/anker/forms`) is a form-bound `BaseSelect`:
  `options` are `BaseOption`s (`id`, `label`, …), flat or as
  `{ label, options }` groups; `isMulti`, `isClearable` (default `true`) and
  `placeholder` are props, everything else of `BaseSelect` goes in
  `selectProps`. **The form value is the option's `id`** — a string, `null`
  when cleared, or an array of ids (`[]` when empty) with `isMulti` — so a
  schema reads `z.string()` / `z.array(z.string())`. A stored id with no
  matching option shows as the raw id rather than blank. Label, helper,
  description and error text are wired as for `InputField`
  (`aria-describedby`, `aria-invalid`, focus-on-first-error).
- **`LookupSelectField`** is the same over `LookupSelect`: pass `search`
  (and `resolve`, so a stored id loads with its label) instead of `options`.
  It stores ids the same way.
- **An icon in a form is `IconPickerField`**, never a text input asking for
  "a Lucide icon name". The form value is the lucide name string
  (`"file-text"`), `null` when cleared — see **IconPicker**.
- **A choice from a tree in a form is `TreeSelectField`** (`@knkcs/anker/forms`),
  never a hand-built popover around a `TreeView`. Pass `nodes`
  (`TreeSelectNode`s: `id` unique across the tree, `label`, `children`,
  optional `disabled` and `data`). The trigger opens the tree in a popover,
  searchable by label (a search opens the branches leading to the matches),
  with branches that expand and collapse; a click or Enter on a node chooses
  it, branches included unless `isSelectable(node, ancestors)` says no.
  **The form value is the string `getValue(node, ancestors)` derives** (the
  node's `id` by default), `null` when empty; the trigger shows
  `formatValue(value)`, else the chosen node's label, else the raw value. The
  field is generic: a path language (XPath, JSON pointer) is the consumer's,
  built in `getValue` / `formatValue`. `allowFreeText` adds a switch at the
  field (its text is `labels.raw`, e.g. "XPath") that shows and edits the raw
  value in a text input; a value nothing can label opens there.
  `renderNodeDetail` adds badges or hints after a node's label. Keyboard: Enter
  opens with the search focused, Down moves into the tree, arrows walk and
  open branches, Enter chooses, Escape closes. Strings are `labels`.
- `FormField`/`ControlledFormField` render §10 label markers: `required`
  shows `*` (suppress with `showRequiredIndicator={false}`);
  `optionalText` renders a muted marker after non-required labels.
  `FormMarkersProvider` (from `@knkcs/anker/forms`) sets form-level
  defaults — mostly-required forms use
  `{ showRequiredIndicator: false, optionalText: "(optional)" }`.
  String labels only.
- `FormMarkersProvider` also carries `dirtyLabel` for customizing the
  per-field dirty-dot aria-label (default "Unsaved changes"); per-field
  `FormField` `dirtyLabel` prop overrides the provider default.
- **react-hook-form integration (restored in 4.0.0):** Form wrappers merge
  RHF's `field.ref` with consumer refs (via `mergeRefs()`), so element
  registration is active — `setFocus()` and form-level focus-on-first-error
  now work correctly. Inputs carry the `name` attribute (not just `id`) for
  autofill and `[name=…]` selector targeting.
- `SearchInput` accepts a `ref` exposing `clear()` (empties the input,
  cancels pending debounce, emits `onSearch("")`) and `focus()`
  methods via `SearchInputHandle`.
- **`IconSearch`** (`@knkcs/anker/forms`) is a `SearchInput` that rests as an
  icon button and opens in place — for a field's label row or a dense
  toolbar's end; a standing `SearchInput` is still the default. Same contract
  (debounced `onSearch`, `value`/`onValueChange` or `defaultValue`, a ref with
  `clear()` and `focus()`). `label` is required (the button's and input's
  accessible name); `shortcut` (one key, e.g. `"/"`) opens it from anywhere
  outside a field. It sits at the inline end of a flex row and grows towards
  the inline start. Escape and the clear button empty and close it
  (`onSearch("")`); blur closes it only while empty. `counter` renders next to
  the open input for a match count and previous/next.

---

## Feedback

- `toaster` / `Toaster` (`@knkcs/anker/primitives`): module-singleton
  toast store + region. Mount `<Toaster />` once per app; extra mounts
  of the same pair are deduped automatically (first live mount wins),
  so embedding components that bring their own `Toaster` is safe.

---

## Modal mount pattern

- **Always keep `Modal` mounted; drive it with `open` and set
  `lazyMount unmountOnExit`.** Never `{open ? <Modal open … /> : null}` and
  never `if (!open) return null` inside a dialog component. A dialog machine
  that mounts already-open or unmounts while open orphans zag's cleanup under
  React StrictMode (dev): the body scroll lock leaks (`overflow: hidden` +
  `pointer-events: none` on `<body>`, `aria-hidden` on `#root`) and the whole
  app is unclickable until reload — and one leaked lock poisons every later
  dialog. `lazyMount unmountOnExit` still gives you fresh content per open.
- **`onExitComplete` is NOT a reliable session-end hook.** zag's presence
  machine fires it only on the unmount transition; a reopen that interrupts
  the exit animation — or a same-tick close+reopen — skips it silently. Pair
  it with the open-transition fallback-reset idiom: when `open` flips to
  true, re-seed the dialog's per-session state in case the exit callback
  never ran.
- **Two blessed dialog shapes** (copyable exemplars in mediahub):
  single-component dialog → `web/src/components/asset-type/asset-type-form-dialog.tsx`;
  create/edit wrapper → `web/src/components/status/status-form-dialog.tsx`
  (both inner dialogs stay mounted with complementary `open` booleans + a
  render-top entity latch). Dedicated create-only/edit-only call sites pair
  naturally with a latched-branch shape (both-mounted leaves
  permanently-inert off-branches).
- **Avoid uncontrolled inputs inside Modal content.** On an interrupted
  reopen the content never unmounts, so `defaultValue`-style inputs (e.g. a
  bare `SearchInput`) keep stale DOM text while your state resets. Use
  controlled inputs or a per-session `key`.
- **Nested dialogs:** an inner dialog's `preventBodyScroll` no-ops when the
  body is already locked — safe only for machines that mount closed, which
  the rules above guarantee.

---

## WizardDrawer

A multi-step flow in a drawer is `WizardDrawer` (`@knkcs/anker/components`):
`DrawerRoot` with a `Stepper` of the steps in its header. Never hand-build
step navigation in a `DrawerRoot` or a `Modal`.

```tsx
<WizardDrawer
  open={open}
  onClose={() => setOpen(false)}
  title="Start Import"
  steps={[
    { id: "file", title: "Source File", canProceed: uploaded, content: <FileStep /> },
    { id: "profile", title: "Import Profile", canProceed: !!profileId, content: <ProfileStep /> },
    { id: "review", title: "Review", content: <ReviewStep /> },
  ]}
  lastStepActions={<><Button variant="outline" onClick={dryRun}>Dry Run</Button><Button onClick={start}>Start Import</Button></>}
/>
```

- **Footer:** Cancel; Back (hidden on the first step); Next, disabled while
  the step's `canProceed` is `false`. On the last step `lastStepActions`
  take Next's place — they do the work and close the wizard (`open={false}`).
- **Going back:** a step's content calls `useWizardDrawer().goTo(id)` (or an
  index) — a review step's "Change" links. It only goes back: forward is
  Next's, which asks `canProceed`. `step` + `onStepChange` make the step
  controlled (reset it yourself on opening); uncontrolled it starts on
  `defaultStep` at every opening.
- **Discarding asks first:** Cancel, the close button, Escape and the
  backdrop confirm through `useConfirmModal` once there is input, so render
  it inside a `ConfirmModalProvider` (`@knkcs/anker/feedback`). Input is a
  change event from a field in the body or a move forward with Next —
  opening on a later `defaultStep`, or a step the developer sets through
  `step`, is not input; `dirty` adds input the wizard cannot see (an
  auto-advance after an upload, say, or a drop zone keeping files in
  state). `discardConfirm` overrides the confirmation's wording.
- Steps mount when first reached and stay mounted, so typed values survive
  Back. Keep the wizard mounted and drive it with `open`, as in the Modal
  mount pattern above.

---

## Chat message primitives

`MessageGroup` + `MessageBubble` (`@knkcs/anker/components`) render chat
message runs. Presentation-only: props in, callbacks out — your service owns
fetching, segment rendering, and time formatting.

- **Group per consecutive same-author run**: `<MessageGroup author avatar>`
  renders the author header and avatar once; child bubbles inherit
  alignment/tint from the group. `isSelf` right-aligns the run with a soft
  primary tint — bubbles never take an `isSelf` prop themselves. Self groups
  typically omit `author`/`avatar`.
- **The bubble body is an opaque segment slot**: `<MessageBubble>` renders
  its `children` untouched (no typography reset, no content assumptions) —
  pass your service's rendered segments.
- **States are props**: `timestamp` (pre-formatted ReactNode), `isEdited` +
  `editedLabel`, `isDeleted` + `deletedLabel` (tombstone line replaces the
  bubble; children/actions not rendered).
- **`actions` is a slot**: a floating pill toolbar shown on row hover /
  `focus-within`. Supply your own buttons; icon-only buttons must carry an
  `aria-label`. Touch has no hover — provide a touch affordance (e.g.
  long-press) in your service if you target touch.

---

## ConversationListItem

`ConversationListItem` (`@knkcs/anker/components`) is one row in a
conversation list: title, preview/subtitle slot, timestamp, avatar slot, badge
slot, hover + selected states. Presentation-only: your service owns the
conversation data, unread counts, and time formatting.

- **The row is a native button**: `onSelect` fires on click/Enter/Space. Wrap
  rows in your own list container; anker renders only the row.
- **`preview`, `avatar`, `badge` are opaque slots** — last-message line or
  typing hint in `preview`, `<Avatar />`/`<Persona hideDetails />` in
  `avatar`, an unread badge in `badge`. No data assumptions.
- **`isSelected`** marks the active conversation: `aria-current="true"` plus
  the soft `primary.subtle` tint (readable default text — not an inverted
  surface).
- **`timestamp` is pre-formatted** (string or `<DateTime />`) — consumer
  decides locale/granularity.
- Title and preview truncate to one line; timestamp and badge never shrink.
  Size the list column — the row fills its container's width.

---

## UnreadBadge

`UnreadBadge` (`@knkcs/anker/atoms`) is the count pill that normally fills
`ConversationListItem`'s `badge` slot. Presentation-only: your service owns the
counts and what counts as a mention.

- **Pass the count unconditionally** — `count={0}` (and any negative,
  fractional-below-one, or non-finite value) renders `null`, so call sites
  need no `{unread > 0 && …}` guard.
- **`max` caps the label** (default 99): above it the badge reads `99+` and
  stops growing. Narrow list columns often cap lower (`max={9}`).
- **`hasMention` is the mention variant** — mentions-of-you get the accent
  fill *and* an `@` glyph; plain unread counts stay neutral. Keep them
  distinct: unread counts and mention badges mean different things.
- **`label` overrides the announced name** (defaults `"{count} unread"` /
  `"{count} unread, mentions you"`). The digits alone say nothing to a screen
  reader, so pass a translated string rather than relying on the visible text.

---

## TypingIndicator

`TypingIndicator` (`@knkcs/anker/atoms`) is the "who is typing" row — bouncing
dots plus names — that sits between the message list and the composer.
Presentation-only: your service owns who is typing and for how long.

- **Pass the names unconditionally** — an empty list (and one of nothing but
  blanks) renders `null`, so call sites need no `{typists.length > 0 && …}`
  guard.
- **Expiry is yours.** anker holds no timers: a name shows for exactly as long
  as you pass it. Drop it from the array when its TTL lapses.
- **`maxNames` is a hard cap** (default 2): past it the tail folds into "and N
  others", so the row's width stays predictable. Three names at `maxNames={2}`
  read "Alice, Bob and 1 other" — it never widens itself to avoid the count.
- **`formatLabel(summary)` composes the sentence** (defaults to English,
  `"Alice, Bob and 2 others are typing…"`). It is a callback rather than a
  string so the truncation stays with anker: you get a `TypistSummary`
  (`{ named, overflowCount, total }`) already capped, and localise the wording
  and plural rules around it.
- **`reserveSpace` holds the row's height** and fades between states instead of
  unmounting. Prefer it directly under a message list — it stops the history
  nudging every time somebody starts and stops typing, and it leaves the
  `role="status"` live region mounted, which is where screen readers announce
  the first name most reliably. The cost is a permanent row of vertical space.
- The dots are decorative (`aria-hidden`); the sentence is what gets announced,
  politely — never as an alert.

---

## Avatar presence

`Avatar` (`@knkcs/anker/primitives`) takes an optional `presence` prop — an
online/offline dot anchored to its bottom-inline-end corner. Presentation-only:
your service owns what "online" means and when it changes.

- **Absent is not offline.** Leaving `presence` unset renders exactly the
  Avatar you had before — no dot, no extra markup. Pass `"offline"` only when
  you actually know somebody is away; pass nothing when you have no presence to
  report. That is why it is `presence?: "online" | "offline"` and not a boolean.
- **Binary only.** No idle, no away, no last-seen. A richer vocabulary is a
  design decision, not a prop default — raise it as a ticket rather than
  encoding it in a label.
- **Online is filled, offline is a hollow ring.** The distinction survives
  greyscale and colour-blindness (WCAG 1.4.1), so never re-style one of them
  into a differently-coloured filled dot.
- **`presenceLabel` overrides the announced name** (defaults `"Online"` /
  `"Offline"`). A dot says nothing to a screen reader, so pass a translated
  string.
- **It scales itself.** The dot and both its rings are sized from Chakra's
  `--avatar-size`, so it stays in proportion at every avatar `size` down to
  `2xs`. Don't hand-size it per call site.
- **In an `AvatarGroup` it is lifted above the next avatar's overlap** — but
  not if you set `stacking` on the group. That prop z-indexes every avatar
  root, which traps each dot inside its own stacking context and hides the ones
  the following avatar covers. Leave `stacking` unset when the group shows
  presence.
- The dot's ring reads the `bg-surface` token. On a strongly off-surface
  backdrop it will read as a hairline mismatch — put the avatar on a surface,
  or accept it. (Chakra's own ring on grouped avatars reads its `bg` token, so
  in dark mode the two greys differ slightly.)

---

## Reactions

`ReactionChips` and `ReactionQuickSetPopover` (`@knkcs/anker/components`) are
the reaction pair: the chips show a message's aggregated reactions, the popover
offers a curated set to add one from. Presentation-only: your service owns the
aggregate and what a reaction means.

```tsx
<ReactionChips
  reactions={[{ emoji: "👍", count: 4, label: "thumbs up", reactedByMe: true }]}
  onToggle={(emoji) => toggleReaction(messageId, emoji)}
  addAction={<ReactionQuickSetPopover onSelect={(e) => addReaction(messageId, e)} />}
/>
```

- **They are two components joined by a slot**, not one pair. `addAction`
  renders last in the row and is the popover's normal home; a trigger in
  `MessageBubble`'s `actions` toolbar works just as well. Use either alone.
- **`onToggle` reports the emoji, not the intent.** Add or remove is yours to
  decide — an already-reacted chip reports exactly like a fresh one.
- **Pass the reactions unconditionally** — an empty list renders `null` (unless
  you passed an `addAction`), so call sites need no
  `{reactions.length > 0 && …}` guard. Counts below 1, fractional-below-one and
  non-finite counts drop out the same way.
- **Order is yours**; anker never re-sorts. A repeated emoji is merged, counts
  summed, first position held — the list arrives aggregated, so a duplicate is
  malformed input.
- **`maxVisible` is a hard cap** (default 8): the tail folds into one `+N`.
  Supply `onShowAll` and that chip is a real button; omit it and it is an inert
  readout, because a button that does nothing takes a tab stop to promise an
  action that never happens.
- **Reacted-by-me is a pressed toggle button.** `aria-pressed` carries it; the
  accent tint and bolder count are the sighted half. Don't repeat it in
  `formatChipLabel` — screen readers would announce it twice.
- **Give every emoji a `label`.** It *is* the accessible name — a bare glyph is
  announced inconsistently across screen readers and sometimes not at all. On
  the quick set it is required; on a chip it falls back to the glyph.
- **The quick set is sixteen glyphs and no dependency.** Pass your own via
  `options`. The full searchable picker is v2 behind an optional subpath — a
  search index means an emoji catalogue in every consumer's bundle.
- **The popover closes itself on pick** and mounts its grid only while open.
  Open state is its own unless you pass `open`/`onOpenChange`.
- **`disabled` covers only what each component owns.** Pass it to the popover
  too when a conversation is archived.
- Every announced string is a prop with an English default: `label` on each
  reaction and option, `formatChipLabel`, `formatOverflowLabel`, and `label` on
  both the row and the trigger.

---

## VirtualizedMessageList

`VirtualizedMessageList` (`@knkcs/anker/components`) renders virtualized
message history: newest at the bottom, scroll anchoring, day dividers, a
load-older callback. Presentation-only: your service owns the messages, their
order, and all fetching.

- **Give the parent a bounded height** — the list fills its container.
- **`items` are oldest → newest** and opaque to anker: supply `getItemKey`
  (stable unique key) and render each row via `renderItem` (typically
  `MessageGroup`/`MessageBubble`). Append new messages at the end, prepend
  older pages at the start — scroll position is preserved in both cases.
- **Pinning**: at the bottom the list follows appended items; once the user
  scrolls up it holds position and shows a jump-to-latest pill
  (`jumpToLatestLabel`). Tune with `pinThreshold` (default 48px).
- **`onLoadOlder` fires once per approach** to the top (within
  `loadOlderThreshold`, default 240px) and re-arms when the user scrolls
  away. Load the previous page and prepend it; the component never fetches.
  A list too short to scroll never fires.
- **Day dividers** come from `getItemDate` (local calendar days); label via
  `formatDayLabel` (default "Today"/"Yesterday"/locale date). Omit
  `getItemDate` to disable.
- The scroll region is a `role="log"` landmark — set `aria-label` (default
  "Message history").

---

## Kanban

`Kanban` (`@knkcs/anker/components`) is a board — read-only unless you pass
`onMove`: columns with a title, a count and an action slot, and cards you
render. Use it whenever a
screen shows items by status side by side — never hand-build columns from
`Stack`s. Full guidance: `docs/page-patterns.md` §11 "Boards".

- **Data in, cards out**: `columns` (`{ id, title, items, count?, action?,
  emptyState?, tone?, emphasis? }`), `getItemKey`, and `renderCard(item)` returning a
  `Kanban.Card`. Status derivation stays in your code.
- **Always render `Kanban.Card`** — the board moves keyboard focus through
  it. Build its content from `Kanban.CardMeta` (with `Kanban.CardAvatar`
  inside), `Kanban.CardTitle` and `Kanban.CardBadges`.
- **A card opens the item**: `href` (link), `onClick` (button), or `asChild`
  around a router `<Link>`.
- **Tones** say whether anyone must act: `default`; `quiet` — waits on
  nobody (sunken surface, dashed border); `attention` — someone must act (a
  `warning` edge). Keep `attention` rare. The status itself still goes in a
  `StatusBadge` with a `tone`.
- **Phases**: `groups` (`{ id, title, columnIds, tone? }`) puts a header
  with the total count over runs of consecutive columns (non-consecutive or
  unknown ids: the group is ignored, with a dev warning). A column's `tone`
  (`neutral` / `info` / `warning` / `success` / `danger`, defaulting to its
  group's) colours its top edge. `emphasis: "highlight"` fills its header
  and tints it — rare like `attention`, and only while true (e.g. "Needs
  you" while it holds items).
- `collapseEmptyColumns` narrows empty columns; a board with no card shows
  `emptyState` (`false` keeps the columns). Strings are props with English
  defaults (`emptyBoardLabel`, `emptyColumnLabel`, `formatColumnLabel`).
- Long columns virtualise on their own: more than `virtualizeAbove` cards
  (default 100) scroll within `columnMaxHeight` (default `70vh`) and only
  the visible cards mount — keep `renderCard` free of side effects. The
  arrow keys still reach every card.
- **Editable boards**: pass `onMove(move)` only when users set the status by
  hand. Cards then drag between and within columns with the pointer, and
  with the keyboard (Space picks up, arrows move, Space/Enter drops, Escape
  cancels). `move` is `{ item, itemKey, from, to }` with `{ columnId, index }`
  positions — `to.index` is the card's index once moved. Apply it to your
  `columns`, or return `false` to veto: the card snaps back. A board over
  derived status passes no `onMove` and loads no drag-and-drop code.

---

## DiffView

`DiffView` (`@knkcs/anker/components`) renders a unified diff per file. Use
it whenever a screen shows what changed in code — never hand-build a
monospace block with line numbers and colours. Full guidance:
`docs/page-patterns.md` §11 "Diffs".

- **Text in**: `diff` takes the text exactly as `git diff` prints it
  (also `diff -u` output or bare `@@` hunks). Or parse once with
  `parseUnifiedDiff(text)` — plain `DiffFile` data with path, change type,
  binary flag, counts and numbered lines — and pass `files`.
- Each file gets a header (path, change type badge, `+N -N`), old and new
  line numbers, added lines on `success`, removed on `danger`. Colours are
  fixed; never restyle the lines.
- Long unchanged runs fold behind an expand control (`contextLines`,
  default 3; `Infinity` folds nothing). Files collapse from their header;
  `defaultCollapsed` (`true` or a predicate) and `onFileCollapsedChange`.
  `renderFileActions(file)` adds header actions.
- **`variant="compact"`** for a single file in a detail pane or inspector.
- **Comments**: `comments` takes `DiffComment`s (`id`, `path`, optional
  `line` and `side: "new" | "old"`, `author`, `avatar`, `timestamp`,
  `tone`, `label`, `body`). Each renders under its line (never folded away)
  with anker's message blocks, edged in its tone; give a `label` whenever
  the tone means something. A comment outside the hunks shows at the top
  of its file, one on a file not in the diff after the files — none is
  dropped. `renderComment(comment, file)` supplies your own content.
- **Keyboard**: `j` / `k` jump between files, `n` / `p` between comments
  while focus is in the diff (`keyboardNavigation={false}` to turn off).
- **Large files** virtualise on their own: a file of more than
  `virtualizeAbove` rows (default 500, folds closed) scrolls in a pane of its
  own, at most 70% of the viewport tall, that draws only the code lines in
  view; comments stay drawn. Line numbers, folds, comments and `n` / `p` work
  as in any file. `Infinity` renders every file whole.
- Strings are props with English defaults (`labels`).

---

## Composer

`Composer` (`@knkcs/anker/components`) is the chat message input: auto-growing
multiline textarea, send button, submit-on-enter, optional mention
autocomplete. Presentation-only: your service owns sending, typing signals,
and all suggestion data.

- **Submit**: `onSubmit(text)` fires on Enter (Shift+Enter = newline;
  disable with `submitOnEnter={false}`) or the send button — never with blank
  text. Uncontrolled composers clear afterwards; with a controlled
  `value`/`onValueChange` pair the reset is yours.
- **`onInputActivity` fires per keystroke** — throttle it yourself and wire
  your typing signal; anker never emits one.
- **`disabled`** is for archived/read-only conversations (input + send off).
- **Mentions are injected**: `mention.getSuggestions(query)` (sync or async)
  supplies the items — the dropdown renders whatever it is given via
  `renderSuggestion` + `getSuggestionKey`; empty results close it. The
  trigger (default `@`) only counts at a word boundary, so emails never open
  it.
- **Insertion semantics are yours**: `onSelect(item, { query, start, end })`
  returns the text that replaces the `@query` token verbatim (include
  trigger + trailing space), or nothing to leave the input unchanged and
  rewrite a controlled `value` yourself — `start`/`end` locate the token.
- Keyboard: arrows move the highlight (wrapping), Enter/Tab select, Escape
  dismisses for the rest of that token. Full combobox ARIA is wired in;
  label via `submitLabel`, `aria-label`, `mention["aria-label"]`.

---

## SplitButton

`SplitButton` (`@knkcs/anker/atoms`) is a default action paired with a menu of
alternatives to it. Both halves are always present — that pairing is what makes
it a split button.

- **Pick the right control**: a default action plus alternatives → `SplitButton`;
  a list of actions with no default among them → `MenuButton` (it collapses to a
  plain button at one action); a single action → `Button`.
- **`menuAriaLabel` is required** — the chevron half is icon-only. Name the
  choice the menu offers ("Choose a task type"), not the icon and not "More
  actions".
- **It sets no visual defaults.** `variant` / `size` / `colorPalette` reach both
  halves; anything you leave out falls back to `Button`'s defaults, so the bare
  control is not a primary action until you make it one.
- **No icon unless you pass one** — `icon={<Plus size={16} />}` for create
  buttons.
- **`loading` is the default action's**: spinner on the action half, chevron
  half disabled but still a chevron. `disabled` applies to both.
- **Menu items** take `value` (give one when labels can collide), `disabled`,
  and `destructive` (renders in the `error` token). There is no raw `color`.

---

## LookupSelect

`LookupSelect` (`@knkcs/anker/atoms`) is the searchable select for options that
live on a server. It owns the interaction — debounce, menu-open gating,
cancellation, stale-answer guarding, paging, loading and failure presentation,
and turning a stored id into a label — and owns no data: it calls two functions
you supply and knows nothing about transports, endpoints or auth.

- **Pick the right control**: options already in hand → `BaseSelect`; options
  on a server → `LookupSelect`. Do not fetch a whole table and filter in the
  browser. Inside a react-hook-form form, use the form-bound
  `BaseSelectField` / `LookupSelectField` (see **Form fields**).
- **`search` is required** and is handed `{ query, cursor, signal }`, answering
  `{ items, nextCursor }`. `items` are `BaseOption`s (`id`, `label`, and
  optionally `avatar` / `color` / `icon`) — the same shape `BaseSelect` takes,
  rendered by the same renderers.
- **The Source is not asked until the menu opens.** Forty of these on a page
  issue zero searches until someone uses one. `resolve` is the exception and
  runs on mount — a stored id has to be readable before anyone touches the
  control.
- **Typing is debounced** (`debounceMs`, default 300) and superseded requests
  are aborted; a late answer for an abandoned query is discarded even if your
  Source ignores the signal. Honour it anyway and the request is really
  cancelled.
- **Scrolling to the bottom asks for `nextCursor`** and appends. Return
  `nextCursor: null` (or omit it) at the end.
- **The Source is the filter** — client-side filtering is off, so whatever you
  return is shown.
- **`value` is the item, its id, or an array of either** (with `isMulti`). The
  label shown is the resolved one, then the just-picked one, then the raw id —
  so a control with no `resolve` degrades visibly instead of rendering blank.
  `onChange` emits the item(s); store the ids and hand them back.
- **`resolve({ ids, signal })` runs on mount, not on open** — a stored id has to
  be readable before anyone touches the control.
- **Don't reach for `options`, `filterOption`, `inputValue`, `loading`, the
  menu callbacks, or `defaultValue` / `defaultInputValue` / `defaultMenuIsOpen`**
  — this control owns all of them, and they are absent from its type rather
  than accepted and ignored. The same goes for the `Menu` and `MenuList`
  renderers, which carry the failure line and paging.
- **Strings are props**: `emptyMessage`, `errorMessage`, `loadingMessage`.
- Not named `AsyncSelect`: `chakra-react-select` exports one, and the select
  module re-exports vendor names directly.

---

## IconPicker

For a value that **is a lucide icon name** (a blueprint's, a catalog's, a nav
item's icon). The stored value is the lucide name string — `"file-text"` — so
replacing a free-text icon field needs no migration.

- **Choose** with `IconPicker` (`@knkcs/anker/atoms`, controlled `value` /
  `onChange(name | null)`) or, in a react-hook-form form, `IconPickerField`
  (`@knkcs/anker/forms`; label/helper/error wired as for `InputField`,
  picker options in `pickerProps`). Schema: `z.string().nullable()`.
- **Render** a stored name with `DynamicIcon name={…}` (`@knkcs/anker/atoms`)
  in lists, rails and cells — never a hand-written `name → component` map or
  `import * as icons from "lucide-react"` (that bundles every icon). Unknown
  or empty names render a neutral dashed circle at the same size (`fallback`
  overrides); renamed lucide names (`alert-triangle`) render as their
  successor. Decorative unless given `aria-label`.
- Search matches names and lucide's tags ("money" → `banknote`); category
  chips are lucide's categories (`formatCategory` translates them); a
  recently-used row lives in `localStorage` under `recentStorageKey` (`null`
  keeps none). Clearable by default (`isClearable`).
- Everything loads lazily — icons one chunk each, tag data on first open — so
  using it costs consumers nothing until a picker opens.
- **Strings are props**: `labels` (`placeholder`, `search`, `clear`, `grid`,
  `categories`, `allCategories`, `recent`, `allIcons`, `noResults`).

---

## Pointers

- Full spec: anker GitHub Pages docs site (`/design-system`, `/page-patterns`)
- Components: `node_modules/@knkcs/anker/dist/{primitives,components,atoms,forms,feedback}`
- Templates: `import { AppShell, IndexPageTemplate, … } from "@knkcs/anker/templates"`
- Theme entry: `import system from "@knkcs/anker/theme"`
- Provider entry: `import { Provider } from "@knkcs/anker/primitives"`
- Rules check: `import { checkAnkerRules } from "@knkcs/anker/rules"` (see **Checking the rules** under Page templates)
- Anker development rules (for working *on* anker, not consuming it): `node_modules/@knkcs/anker/CLAUDE.md` is **not** included in the package; see the anker GitHub repo

## Dashboard & Widgets

Build configurable widget dashboards with the `Dashboard` framework from
`@knkcs/anker/dashboard`. anker owns the grid, edit UX, and chrome; your
service owns the widgets, their data, and persistence.

**The contract.** A widget is a `WidgetDefinition` (`type`, `name`, `icon?`,
`category?`, `minSize` / `defaultSize` / `maxSize?` in grid units,
`defaultSettings?`, `settingsSchema?`, `requiredPermissions?`, `isAvailable?`,
`Component`, `ConfigEditor?`). Build a registry with
`createWidgetRegistry(defs)`. Render
`<Dashboard registry widgets mode onModeChange onCommit grantedPermissions />`.

**Controlled model.** Your app owns the saved `widgets: WidgetInstance[]` and
`mode`; anker owns the edit-session draft. Integration is: load → pass
`widgets` → persist on `onCommit` → toggle `mode`. Save calls `onCommit(draft)`;
Discard reverts.

### Do
- **Let each widget fetch its own data** inside its `Component`. Why: anker is
  domain-free and never fetches — centralizing data would couple the library to
  your backend.
- **Memoize the registry and `widgets`.** Why: a new registry/array reference
  each render churns the grid.
- **Pass already-translated strings** for `name` / `description` / `labels`.
  Why: anker uses props, not i18n keys.
- **Map your permission model to `requiredPermissions`** (opaque string tokens)
  and pass `grantedPermissions`; use `isAvailable(ctx)` for feature
  flags / license tiers.
- **Persist the `WidgetInstance[]` from `onCommit`** and pass it back as
  `widgets` to restore.

### Don't
- **Don't mutate the `widgets` array** you pass in — treat it as immutable and
  apply `onCommit`'s result. Why: it's the controlled source of truth.
- **Don't import any `react-grid-layout` CSS** — anker ships the grid styles. Just `npm i react-grid-layout@^2.2.3` (optional peer dep, required only by services that import `@knkcs/anker/dashboard`).
- **Don't rebuild draft / discard / dirty logic** — anker owns the edit
  session; read `onDraftChange` if you need an unsaved-changes indicator.

## Charts

`LineChart`, `AreaChart` and `BarChart` (`@knkcs/anker/charts`) are token-coloured
charts over Recharts. Install `recharts@^3.10.0` (optional peer dep, required
only by services that import `@knkcs/anker/charts`). Full guidance:
`docs/page-patterns.md` §11 "Charts".

- **Data and series in, never colours**: `data`, `xKey`, `series`
  (`{ key, label?, tone?, hidden? }`) and a required `aria-label`. A series
  takes the palette slot of its position (`chart.series.1` …); give it a
  `tone` (`accent` / `success` / `warning` / `danger` / `info` / `neutral`)
  only when its meaning matters ("over budget" → `warning`).
- **Which chart**: `LineChart` to compare how a few series move;
  `AreaChart` when the volume matters, `stacked` when the series add up to
  a whole; `BarChart` to compare amounts per category, grouped or
  `stacked`. One headline number is a stat tile, not a chart.
- **Thresholds**: `thresholds={[{ value, to?, label, tone? }]}` — a line
  (a budget limit) or, with `to`, a band; `tone` defaults to `warning`.
  Never a constant series for a limit.
- **Text alternative**: every chart holds its data as a hidden table for
  screen readers; give `xLabel` (the x column's heading) and a one-sentence
  `summary`.
- **Live data**: pass new rows; `animate` animates the first draw only.
- **Formatters** apply to axis and tooltip: `formatX`, `formatValue`; build
  them with `numberFormatter({ style: "currency", currency: "EUR" })` /
  `timeFormatter({ hour: "2-digit", minute: "2-digit" })` (UI language).
  `xType="time"` reads epoch ms, `Date`s and ISO strings.
- **Sizing**: fills its container — in a `Widget` / `<Dashboard>` cell give
  it no height; elsewhere pass `height`.
- **States**: `loading` and an empty state (`emptyLabel`) in the chart's
  footprint.

### Don't
- **Don't import `recharts` to draw a chart yourself**, and never pass a hex,
  `rgb()` or raw colour step to a chart — `checkAnkerRules()` flags hex.
  Why: raw colours don't follow dark mode or the palette.
- **Don't remove a series to filter it** — set `hidden`, so the others keep
  their colours.
- **Don't put two scales on one chart** (no second y axis) and don't chart
  more than six series — fold the rest into "Other" or split the chart.
