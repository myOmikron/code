# Components

This is our Components library built on top of
[Catalyst](https://catalyst.tailwindui.com/), which internally uses
[HeadlessUI](https://headlessui.com/react/menu).

## Testing Changes

```
pnpm run dev
```

For local test page (see `test` folder)

## Using in other packages

The library is consumed as TypeScript source directly — there is no build step.
Apps in this workspace depend on it via `"components": "link:../../components"`
and the consuming app's Vite/tsc pick up `lib/main.ts` through the package
`exports`. (The app's tsconfig needs `"allowImportingTsExtensions": true`.)

```
import { Button } from "components";
```

## CSS Setup

This library ships **no pre-built CSS**. Your app must provide Tailwind CSS v4 and the
required design tokens.

### 1. Import Tailwind and the design tokens

Copy the contents of [`test/index.css`](./test/index.css) into your app's CSS entry point (e.g. `src/index.css`). It
provides:

- `@import "tailwindcss"` — Tailwind v4 base
- `@custom-variant dark` — selector-based dark mode via the `.dark` class
- `@theme` — brand color scale (`--color-brand-*`), semantic colors (`--color-accent`, `--color-success`,
  `--color-warning`, `--color-danger`, `--color-info`), radius tokens (`--radius-card`, `--radius-control`,
  `--radius-pill`), and shadow tokens
- `@layer base` — surface tokens (`--surface-page`, `--surface-card`, `--surface-popover`, `--surface-muted`) for both
  light and dark mode, scrollbar styling, and dark-mode toast overrides

`components/styles` itself registers the library's sources with Tailwind and adds the animations components need
(`animate-attachment-orbit` for a processing `Attachment`), so import it after `tailwindcss`.

```css
/* src/index.css */
@import "tailwindcss";
@import "components/styles"; /* required — tells Tailwind v4 to scan the component library */

@custom-variant dark (&:where(.dark, .dark *));

@theme {
    --color-brand-50: var(--color-blue-50);
    /* … copy the full @theme block from test/index.css … */
}

@layer base {
    /* … copy the full @layer base block from test/index.css … */
}
```

### 2. Import react-toastify styles

The `notify` helper (from `toast.tsx`) requires the `react-toastify` stylesheet. Import it once in your app entry point:

```ts
import "react-toastify/dist/ReactToastify.css";
```

Then render `<ToastContainer />` near the root of your component tree:

```tsx
import { ToastContainer } from "react-toastify";

export function App() {
    return (
        <>
            <Router />
            <ToastContainer />
        </>
    );
}
```

### 3. Dark mode

Add the following `theme.js` script to your app entry point:

```js
(() => {
    if (
        localStorage.theme === "dark" ||
        (!("theme" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches)
    ) {
        document.documentElement.classList.add("dark");
    } else {
        document.documentElement.classList.remove("dark");
    }
})();
```

## Wizards

`Wizard` renders a guided, multi-step form from a definition that is pure data (see `GLOSSARY.md`,
`docs/adr/0003-wizards-are-pure-data.md` and `docs/adr/0004-wizard-secrets-are-write-only.md`). To use it in an app:

1. Wrap the app in `<WizardFieldTypesProvider types={...} icons={...} accent={...}>`; `accent` colors the
   Wizard's buttons and checked controls to match the app (`blue` by default). Without own Field Types, pass
   `standardWizardFieldTypes`; an app's own ones are added as `{ ...standardWizardFieldTypes, "my-type": myType }`.
2. Define each Wizard with `defineWizard` in `src/wizards/<id>.wizard.ts`, its texts in the namespace
   `wizard-<id>` (`public/locales/<language>/wizard-<id>.json`).
3. Add the general keys of `lib/wizard/general-translation-keys.json` to the app's `translation.json`.
4. Render it from a route whose search is `wizardSearchSchema`, passing `step`/`onStepChange`, `onSubmit`, `onDone` and
   optionally a `WizardRunStore` to resume Wizard Runs.
5. Validate every definition in CI with a test calling `testWizardDefinitions` from `components/testing`
   (vitest only, it imports `vitest`).

The default layout, `WizardStageLayout`, puts the steps on a `BrandSurface`, which takes its colors from the app's
`--color-brand-*` ramp.

## Data tables

`DataTable` renders a sortable, filterable, paginated table built on [TanStack Table](https://tanstack.com/table)
(`@tanstack/react-table`, a peer dependency). It comes as a pair: `useDataTable` owns the table state and returns
`{ table, isGrouped, setGrouping }`, `<DataTable table={table} />` renders it.

1. Define the columns with `createColumnHelper<Row>()`. A column's `header` is the header's content; `DataTable` wraps it
   in a `TableHeader`, sortable for every accessor column unless it sets `enableSorting: false`. `meta.className` goes
   on each of the column's cells, `meta.headerClassName` on its header.
2. Keep the page in the route's search (`page`), pass it as `pageIndex` and update it in `onPageChange`. The page
   survives reloads and back/forward navigation; a page beyond the last one moves to the last one.
3. `initialSorting` is the order before any click and the one a cleared sort falls back to. `groupBy` keeps rows of
   the same group together; pass the same column IDs to `<DataTable groupBy={...} />` while `isGrouped` to draw a
   separator between the groups. Both are captured on mount.
4. Filter through the table: `table.setGlobalFilter(search)` matches any cell case-insensitively,
   `table.getColumn(id)?.setFilterValue(value)` one column. The page is not reset on sort or filter changes.
5. `rowHref` with `rowParams`/`rowSearch` turns every row into a router link; `dense`, `striped`, `grid`, `bleed`,
   `stickyHeader` and `scrollable` are passed on to `Table`.

## Translation keys

A few components fall back to English through `defaultValue` and read these general keys, which an app adds to its
`translation.json` to translate them: `accessibility.loading` (`Outlet`), `accessibility.pagination`,
`button.previous` and `button.next` (`DataTable`).

## Other components

- `Outlet`: TanStack Router's `Outlet` inside a `Suspense` boundary that shows a spinner while the child route loads;
  use it in layout routes.
- `FilterTileGroup`/`FilterTile` and `CheckboxFilterTile`: filter options drawn like a `StatTile` with a count, with
  radio or checkbox semantics. Only worth it when every option has a count; otherwise use a `FilterChip` in a
  `FilterBar`.
- `Attachment` with `AttachmentMedia`, `AttachmentContent`, `AttachmentTitle`, `AttachmentDescription`,
  `AttachmentActions`/`AttachmentAction` and `AttachmentGroup`: a file card whose `state` (`idle`, `uploading`,
  `processing`, `error`, `done`) drives its border and the progress ring of its media. `AttachmentTrigger` makes the
  whole card clickable: a router link (`href`), an external link (`external href`), a download with a busy state
  (`onDownload`) or a drop target that opens a file dialog (`onSelectFiles`, `accept`, `multiple`).
- `LinkCard`: a compact card linking to another page (router `href`, or `external href`), for shortcuts and quick
  actions; `color` tints its icon bubble (`brand` by default).

---

## Migrating from copied components

For now you can check for equivalence of components by comparing the checksums
within your components directory with those of the initial commit, listed below.

Files which are the same as the checksums below can just be deleted and the
imports adjusted.

```
# sha1sum *
054b41b8df7aa8475ff0b2c7b5203351b203cfc3  alert.tsx
0d09f081b1fd4932f44f292f64c5bee19e1fba71  avatar.tsx
f9db20c7b11a185a5951592f5b558fb5df27c965  badge.tsx
6bdde854a95c372e4028fdc01d07af29f0c5aea8  button.tsx
b9f222b56388d46b3b1b1a4c29bea0e0c959a01c  checkbox.tsx
844682705a943f27975eae96c5fc05f90175921a  combobox.tsx
d4fb4f388db6c68747de20c286def2f65ed95ca4  description-list.tsx
d0ec1409faa5396fa78e74e95629676ff05ccf3c  dialog.tsx
23a523a15d0ce1c89bd4840d89250021e35a4c69  divider.tsx
09e88f2d357f17aefa681545d145dcd30433e0cd  dropdown.tsx
fd56dda1893dd0dd5d6f82214df50a111581e14a  fieldset.tsx
55e2f309f5bd0235fde6b3eea033545b040dd9ca  file-input.tsx
df63980b453222a2dd4b86e54463baf5322232e4  form.tsx
8f4cba155a25df0b6412020f16394f65500e2dcf  heading-layout.tsx
83a0346d5d613121301793672efb7ee84497d277  heading.tsx
5c5c279f84924ba7a02e10be3473902d3adf29ec  input.tsx
06f0544fc9ee7cd814ece180fc193b5c28349478  language-select.tsx
64b4a6bfc16ca6954894c9e06aec401e5071db18  link.tsx
1c99fd8d32cb38985671fe03f019ecab7b525c01  listbox.tsx
ced65ecf441c8256b4933397c9528b23c4862261  navbar.tsx
2f85f6f671f7f8d1a54bfd6bee43dd4ac6cf2241  pagination.tsx
1fe8d415e56f1999c0c8fa23d5e1923687644d43  progress-bar.tsx
f8fdc393498a4f41288a77b77292d11dd5ad2a63  radio.tsx
42ed0a55bb43569cce4c16f4671756ebef881692  reorder-list.tsx
8af63d3b2a89c79f5145e9760834dd3086694ed7  select.tsx
5d50d941cec04508b6892857607436407f689e54  sidebar-layout.tsx
21fe158471eb7f066a0171a32e17e93ff182a75c  sidebar.tsx
31a3063fa039271df158182f673f9fcbbce8c513  stacked-layout.tsx
285ef81e01c1659bafb40f5b6763becaba01858d  step-bar.tsx
e2bb6fdf0da8da9c1cd77cb6abbbd3d700a7b74f  switch.tsx
42bbd83dd525edf3b647ea6ba2fac8f907a182b3  tab-layout.tsx
da41cf0ae7c5db97ea1225f464d796a203fdde0b  tab-menu.tsx
c63692b67610e3aa5b47501e5285d0db537fc727  table.tsx
cb87d30bd8e2cc96b2966c02492c5d297777d687  text.tsx
c01a67e2fe0ab03974f3e30d2384905477b119f9  textarea.tsx
67327ca0749f94896d94eb4a4bd300257b8c3076  unsaved-changes.tsx
c4be17d1b2e7675969c2d28fcef12d1a3866d5c4  user-info.tsx
```

Currently no extra changes have been made other than a lot of added
documentation and some more exported types. Migrating will stop being possible
as easily once the components get extended with new functionality or get changed
in behavior.
