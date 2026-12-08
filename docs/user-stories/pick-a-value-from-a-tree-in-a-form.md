# Pick a value from a tree in a form

As a UI developer, I want a form field that picks a value from a searchable tree, so that tree choices look and behave the same everywhere.

## Context

A developer adds `TreeSelectField` from `@knkcs/anker/forms` to a React Hook Form form, like any other anker `*Field`. They give it the tree as `nodes` (id, label, children), a `getValue` that turns a chosen node and its ancestors into the stored value, and optionally a `formatValue` that turns a stored value into a readable label. The field holds no meaning of its own: importhub's selector picker builds XPath on it, but anker knows no XPath. With `allowFreeText`, a switch beside the field shows and edits the raw value.

## Acceptance Criteria

1. `TreeSelectField` is exported from `@knkcs/anker/forms`, bound to React Hook Form like every anker `*Field`.
2. Opening it shows the given tree in a popover, searchable by label, with branches that expand and collapse.
3. Choosing a node stores the value the developer derives from it, and the field shows the developer's readable label for it.
4. Free text is accepted when the developer allows it, and a switch at the field shows and edits the raw value.
5. The field is operable by keyboard alone.

## Evidence

Checked at commit `9cd890ef48092d514f2b49f70b6fc3a16c4ab096`. `src/forms/tree-select-field.test.tsx` passed 16 of 16 tests when run with `npx vitest run src/forms/tree-select-field.test.tsx`. CI's `check` job (`npm run test`) passed on the same commit. The screenshots show the Storybook stories `Forms/TreeSelectField › Default` and `› Free Text`, built with `storybook build` and driven in headless Chromium.

- AC1: `npm run build`, then `import("./dist/forms/index.js")`, gave `TreeSelectField` as a function. The test "is exported from the forms entry" passed. Every test renders the field inside a `useForm` + `FormProvider` form by `name` and reads the value back with `form.getValues`. The field wraps anker's `FormField` (label, helper text, dirty marker).
- AC2: checked again at commit `1077711db0ebee17701fdec6c321c313fa347776`, which anchors the popover to its field (#380). These tests passed: "opens the tree in a popover, with branches that expand and collapse" (`aria-expanded` toggles through Expand and Collapse, and expanding chooses nothing) and "searches by label and opens the branches leading to the matches" (with "Nothing matches" when no label matches). The Chromium test `src/forms/tree-select-field-layout.browser.test.tsx` also passed, five times in a row: "opens its popover under the field, not at the page's corner". It places the field away from the page origin and asserts the popover's positioner sits right below the field, starts at its inline-start edge, and has the field as its reference (`--reference-width` equals the field's width). In the Storybook story, the trigger was at (16, 42), 448×32, and the popover's search box at (25, 91), just below it, with `--reference-width: 448px`. Moved to (400, 300), the trigger was at (400, 326) and the search box at (409, 375), still right below it. The popover opens under the field, with a search box above the tree and the `article` branch expanded: ![The tree in a popover under the field, with the article branch expanded](assets/pick-a-value-from-a-tree-in-a-form/ac2-ac5-tree-in-popover.png) Searching "gueltig" keeps only the matching attributes and the branches leading to them: ![Search by label narrows the tree to the matches](assets/pick-a-value-from-a-tree-in-a-form/ac2-search.png)
- AC3: the test "stores the developer's value for the chosen node and shows its label" passed. In the story, choosing `@gueltig-ab` stored `"article/para/@gueltig-ab"`, and the field reads `article › para › @gueltig-ab`: ![The field shows the readable label; the form holds the derived value](assets/pick-a-value-from-a-tree-in-a-form/ac3-chosen-value.png)
- AC4: these tests passed: "offers no free text unless the developer allows it", "shows and edits the raw value behind a switch when free text is allowed" and "starts on the raw value when the developer cannot label it". In the Free Text story, switching on "XPath" showed a text input. Typing `//para[@n > 2]` stored exactly that: ![The XPath switch on, with the raw value edited](assets/pick-a-value-from-a-tree-in-a-form/ac4-raw-value.png)
- AC5: the test "is operable by keyboard alone" passed. Tab focuses the field and Enter opens it with focus in the search box. Arrow keys move between the search box and the tree, Right opens a branch and Enter chooses, returning focus to the field. Escape closes without choosing. The free-text test also reaches the switch by Tab and flips it with Space. The AC2 popover screenshot, taken at `1077711`, was reached by keyboard alone in the story (Tab, Enter, ArrowDown, ArrowRight).

## Shaped by

- knkCS/importhub#4246: created
