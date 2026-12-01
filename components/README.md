# Components

The React component library of all frontends, built on
[Headless UI](https://headlessui.com/react) and Tailwind. Every component comes in two
looks and switches between them at runtime:

- **Catalyst**: based on [Catalyst](https://catalyst.tailwindui.com/), light and dark
- **Atlantis**: the Ancient consoles of Stargate Atlantis, always dark

## Themes

A user picks one of four themes; the light and dark themes share the Catalyst look:

| Theme      | Look     | Colour scheme           |
| ---------- | -------- | ----------------------- |
| `system`   | Catalyst | as the operating system |
| `light`    | Catalyst | light                   |
| `dark`     | Catalyst | dark                    |
| `atlantis` | Atlantis | dark                    |

`ThemeProvider` holds the theme, stores it in `localStorage` under `theme` and puts it on
`<html>`: the `dark` class every `dark:` variant hangs off, `data-theme="atlantis"` for the
Atlantis base styles and the `atlantis:` variant, and `color-scheme`. `ThemeSelect` is the
list to pick it from; `useTheme()` and `useLook()` read it. Outside a `ThemeProvider`
everything renders the Catalyst look.

## Using it

The library is consumed as TypeScript source, there is no build step. Depend on it and on
the Atlantis fonts:

```json
"components": "link:../../components",
"@fontsource/michroma": "catalog:dependencies",
"@fontsource/share-tech-mono": "catalog:dependencies"
```

The app's tsconfig needs `"allowImportingTsExtensions": true`. Import the stylesheet after
Tailwind in the app's CSS entry; it brings the `atl-*` tokens, the fonts, the Atlantis base
styles, the `atlantis:` variant and the `@source` that lets Tailwind see the library's classes:

```css
@import "tailwindcss";
@import "components/styles";

@custom-variant dark (&:where(.dark, .dark *));
```

Render the provider and the library's `ToastContainer` once at the root:

```tsx
<ThemeProvider defaultTheme={"system"}>
    <ToastContainer closeOnClick={true} />
    <RouterProvider router={router} />
</ThemeProvider>
```

`themes` limits what the app offers. Copy `public/theme.js` to the app's `public/`, set its
`fallback` to the `defaultTheme` and load it in the `<head>` with `<script src="/theme.js">`:
it applies the stored theme before the first paint.

`ThemeSelect` and some components read labels from the app's general namespace:
`label.theme-system`, `label.theme-light`, `label.theme-dark`, `label.theme-atlantis`,
`accessibility.open-navigation`, `accessibility.close-navigation`, `accessibility.reorder`.

Styles of the app itself carry their `dark:` twin, and an `atlantis:` variant where the
console look needs something else:

```tsx
<span className={"atlantis:font-atl-display atlantis:text-atl-ink text-zinc-950 dark:text-white"} />
```

## Try it

```sh
pnpm run dev
```

serves `test/App.tsx`: every component on one page, with a `ThemeSelect` on top.

## Layout

| Path                       | Contents                                                            |
| -------------------------- | ------------------------------------------------------------------- |
| `lib/main.ts`              | The public API                                                      |
| `lib/theme/`               | `Theme`, `ThemeProvider`, `useLook`, `themed`                       |
| `lib/components/base/`     | The Catalyst look                                                   |
| `lib/components/atlantis/` | The Atlantis look; shared shapes in `shape.ts`                      |
| `lib/components/themed/`   | One file per component family: picks the implementation of the look |
| `lib/wizard/`              | The form wizard, built on the themed components                     |

The Catalyst API is the API of every component. A themed component takes the Catalyst
properties and hands them to the implementation of the current look; where the Atlantis
implementation has another API, its adapter in `themed/` maps them (e.g. a `Button` with
`color="red"` is the Atlantis `danger` button). Generic components (`Listbox`, `Combobox`,
`DataTable`, ...) are functions that call `useLook()` themselves, `themed()` would lose their
type parameter. A theme switch remounts the components whose look changes.

A new component gets both looks: `base/<name>.tsx` and `atlantis/<name>.tsx` with the same
properties, and `themed/<name>.tsx` with `themed("<Name>", { catalyst, atlantis })`.
Components inside the library import their building blocks from `themed/`, so they follow
the look too.

A few drawings exist only in the Atlantis look and render it in every theme: `Ring`,
`Meter`, `Sparkline`, `Cut`, `ConsoleFrame`, `ScreenFrame`.

## The Atlantis look

After the Atlantis city screens. These rules hold for every Atlantis component:

- **No rounded corners.** Corners are square or cut at 45°: the one chamfer is bottom right
  (`Cut`, `CUT` in `atlantis/shape.ts`), the console frame cuts all four and steps its top
  and bottom edges in. The gate ring is a drawing, not a corner
- Black field inside a thick teal band (`ConsoleFrame`), a header line of labels with a code
  in the middle, an optional footer line
- Labels in tiny Michroma capitals tracked wide, everything else in Share Tech Mono
- Titles behind a small teal square; tiles carry a `|| TAG ||` plate
- Teal frames, cyan and white text; filled teal marks what is on or selected
- Warm yellow for lit, red only for what is due, broken or destructive
- Levels as stacks of bars (`Meter`), the gate's chevrons for progress (`Ring`)

Build new Atlantis components from `CUT`, `FRAME_BAND`, `LABEL`, `MARK`, `FOCUS` and `Cut`
so every surface reads as one console.

## On the phone

The apps are used on phones first. Every component, in both looks, holds to:

- Navigation at the bottom edge in thumb reach: a `TabBar` (`SidebarLayout`'s `tabBar`)
  with three to five destinations, the rest behind a "More" tab that opens a `Sheet`. From
  `lg` on the sidebar takes over
- Sheets slide up from the bottom and can be swiped down; their content scrolls without
  dragging the page along (`overscroll-behavior: contain`)
- Touch targets at least 44px; small controls like `Switch` reach past their visible box
- Inputs at 16px below `sm`, smaller text makes iOS zoom in on focus
- Bars clear the notch and the home indicator with `env(safe-area-inset-*)`; the app's
  viewport meta needs `viewport-fit=cover`
- Every tappable element shows a pressed state, hover does not exist on touch
- In the Atlantis look the console band frames the whole phone screen (`ScreenFrame`)
  between the safe areas, and tab names are in Share Tech Mono, one word each
