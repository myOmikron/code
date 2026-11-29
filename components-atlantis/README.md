# components-atlantis

React components with the look of the Ancient consoles in Stargate Atlantis.
Built on [Headless UI](https://headlessui.com/react) and Tailwind, used by
`frontend/home-automation`.

The theme is dark only, there is no light variant and no `dark:` twin to write.

## The look

Option M ("Stargate Atlantis") of the Dashboard style prototype for #124, after
the Atlantis city screens. These rules hold for every component:

- **No rounded corners.** Corners are square or cut at 45°: the one chamfer is
  bottom right (`Cut`, `CUT` in `lib/shape.ts`), the console frame cuts all four
  and steps its top and bottom edges in. The gate ring is a drawing, not a corner
- Black field inside a thick teal band (`ConsoleFrame`), a header line of
  labels with a code in the middle, an optional footer line
- Labels in tiny Michroma capitals tracked wide, everything else in Share Tech Mono
- Titles behind a small teal square; tiles carry a `|| TAG ||` plate
- Teal frames, cyan and white text; filled teal marks what is on or selected
- Warm yellow for lit, red only for what is due, broken or destructive
- Levels as stacks of bars (`Meter`), the gate's chevrons for progress (`Ring`)

## Try it

```sh
pnpm run dev
```

serves `test/App.tsx`, every component on one page.

## Using it

The library is consumed as TypeScript source, like `components`. Depend on it
and on its fonts (Share Tech Mono for text, Michroma for labels):

```json
"components-atlantis": "link:../../components-atlantis",
"@fontsource/michroma": "catalog:dependencies",
"@fontsource/share-tech-mono": "catalog:dependencies"
```

and import its stylesheet after Tailwind in the app's CSS entry. It brings the
tokens (`atl-*` colours, `font-atl`, `font-atl-display`, `animate-atl-breathe`), the fonts, the base styles
and the `@source` that lets Tailwind see the library's classes:

```css
@import "tailwindcss";
@import "components-atlantis/styles";
```

## Components

| Component                                                                   | For                                                            |
| --------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `ConsoleFrame`                                                              | The band around a whole screen, header and footer lines        |
| `SidebarLayout`, `Sidebar*`                                                 | App shell in a console frame, framed navigation column         |
| `AuthLayout`                                                                | One console frame in the middle of the screen, before login    |
| `PageLayout`                                                                | Heading, description and actions of a page                     |
| `Panel`                                                                     | A framed pane titled behind the teal square, optionally lit    |
| `Tile`                                                                      | A tile with a centred head and a hanging `\|\| TAG \|\|` plate |
| `Readout`                                                                   | Label, a large value, a detail line                            |
| `Cut`                                                                       | A framed surface with the chamfered corner, for your own       |
| `Heading`, `Subheading`, `Text`, `Strong`                                   | Text                                                           |
| `Button`                                                                    | `primary` filled, `secondary` framed, `plain`, `danger`        |
| `Fieldset`, `Legend`, `FieldGroup`, `Field`, `Label`, `Description`         | Forms, wired up by Headless UI                                 |
| `ErrorMessage`, `InlineError`                                               | Errors inside a `Field` and outside of one                     |
| `Input`, `Listbox`, `Switch`, `SwitchField`                                 | Controls; `Listbox` is generic over its value                  |
| `Dialog`, `DialogTitle`, `DialogDescription`, `DialogBody`, `DialogActions` | Modal panel, docks to the bottom on small screens              |
| `Badge`                                                                     | Status cell, outlined or filled (`on`)                         |
| `Meter`                                                                     | A level as a stack of bars, horizontal or vertical             |
| `Ring`                                                                      | A Pegasus gate, `chevrons` lit, `spinning` while loading       |
| `Divider`                                                                   | Teal bars between sections, optionally captioned               |

Shared shapes live in `lib/shape.ts` (`CUT`, `FRAME_BAND`, `LABEL`, `MARK`, `FOCUS`);
build new components from them and from `Cut` so every surface reads as one console.
