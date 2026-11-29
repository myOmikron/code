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

## On the phone

The apps are used on phones first. Every component holds to:

- The console band frames the whole phone screen (`ScreenFrame`) between the
  safe areas, so the look holds below `lg` too
- Tab names in Share Tech Mono, one word each: Michroma is too wide for five tabs
- Navigation at the bottom edge in thumb reach: a `TabBar` with three to five
  destinations, the rest behind a "More" tab that opens a `Sheet`. No hamburger
  menu. From `lg` on the sidebar takes over
- Sheets slide up from the bottom and can be swiped down; their content scrolls
  without dragging the page along (`overscroll-behavior: contain`)
- Touch targets at least 44px; small controls like `Switch` reach past their
  visible box
- Inputs at 16px below `sm`, smaller text makes iOS zoom in on focus
- Bars clear the notch and the home indicator with `env(safe-area-inset-*)`;
  the app's viewport meta needs `viewport-fit=cover`
- Every tappable element shows a pressed state, hover does not exist on touch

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

| Component                                                                   | For                                                                                            |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `ScreenFrame`                                                               | The band around the whole screen on phones, content scrolls inside it                          |
| `ConsoleFrame`                                                              | The band around a whole screen, header and footer lines                                        |
| `TabBar`, `TabBarItem`, `TabBarButton`, `TabBarGate`                        | Bottom navigation below `lg`; the "More" tab as a button, a raised gate ring as the centre tab |
| `Tabs`, `TabList`, `Tab`, `TabPanels`, `TabPanel`                           | Views of one page behind a row of tabs, the selected one filled teal                           |
| `Sheet`                                                                     | Bottom sheet, swipe down to close, closes when a `SidebarItem` in it is tapped                 |
| `SidebarLayout`, `Sidebar*`                                                 | App shell: console frame and sidebar from `lg`, top bar and tab bar below                      |
| `AuthLayout`                                                                | One console frame in the middle of the screen, before login                                    |
| `PageLayout`                                                                | Heading, description and actions of a page                                                     |
| `Outlet`                                                                    | The router's `Outlet` in `Suspense`, the spinning gate ring while the child route loads        |
| `Panel`                                                                     | A framed pane titled behind the teal square, optionally lit                                    |
| `Tile`                                                                      | A tile with a centred head and a hanging `\|\| TAG \|\|` plate                                 |
| `LinkCard`                                                                  | A chamfered card that leads to another page: icon cell, title, a line below, the arrow         |
| `Readout`                                                                   | A `Stat` in a small panel, its `Sparkline` below                                               |
| `Stat`                                                                      | Label, a large value with unit, change and trend, a detail line                                |
| `Sparkline`                                                                 | History of a value as a small line chart, warn and alert bands                                 |
| `Cut`                                                                       | A framed surface with the chamfered corner, for your own                                       |
| `Heading`, `Subheading`, `Text`, `Strong`                                   | Text                                                                                           |
| `Link`                                                                      | Router link inside text, cyan and underlined                                                   |
| `Button`                                                                    | `primary` filled, `secondary` framed, `plain`, `danger`                                        |
| `Fieldset`, `Legend`, `FieldGroup`, `Field`, `Label`, `Description`         | Forms, wired up by Headless UI                                                                 |
| `Form`                                                                      | Hands its submit to a callback, for TanStack Form's `form.handleSubmit`                        |
| `ErrorMessage`, `InlineError`                                               | Errors inside a `Field` and outside of one                                                     |
| `Alert`                                                                     | A message inside a page: `info`, `warm` or `alert`                                             |
| `Input`, `Listbox`, `Switch`, `SwitchField`                                 | Controls; `Listbox` is generic over its value                                                  |
| `DateInput`, `TimeInput`, `DateTimeInput`                                   | Native date and time inputs in the dark scheme, phones open their own picker                   |
| `RadioGroup`, `RadioField`, `Radio`                                         | One of a few options, a square slot that lights up                                             |
| `RadioTileGroup`, `RadioTile`                                               | One of a few options as chamfered tiles, the selected one filled teal                          |
| `FilterTileGroup`, `FilterTile`, `CheckboxFilterTile`                       | Filters as tiles with their counts, the selected one filled teal; one of them or several       |
| `Slider`                                                                    | A dimmer or thermostat level on a track of bars, a native range input underneath               |
| `SegmentedControl`, `Segment`                                               | Aus / Auto / An side by side, the selected segment filled teal; generic over its value         |
| `Checkbox`, `CheckboxField`, `CheckboxGroup`                                | A square box that fills teal when checked, its label beside it                                 |
| `Textarea`                                                                  | Multi-line `Input`, optionally growing with its content                                        |
| `Attachment`, `AttachmentMedia`, `AttachmentTrigger`, `Attachment*`         | A file: dashed while idle, the gate dials while it uploads, red when failed; picks and drops   |
| `Combobox`, `ComboboxOption`, `ComboboxLabel`, `ComboboxDescription`        | Suggestions while typing, optionally the typed text as a new value                             |
| `List`, `ListRow`, `ListContent`, `ListTitle`, `ListDetail`, `ListActions`  | Rows of a shopping or todo list: control, title, detail, actions; `done` strikes through       |
| `ReorderList`, `ReorderItem`                                                | Sorted by dragging the grip, by touch, mouse or arrow keys                                     |
| `EmptyState`                                                                | Icon, title, text and an action while a list has nothing to show                               |
| `Dropdown`, `DropdownButton`, `DropdownMenu`, `DropdownItem`, `Dropdown*`   | A menu of actions behind a button, anchored on phones too; `danger` items in red               |
| `Dialog`, `DialogTitle`, `DialogDescription`, `DialogBody`, `DialogActions` | Modal panel, docks to the bottom on small screens                                              |
| `Avatar`, `AvatarButton`                                                    | A person as a chamfered or square cell, initials or an image; tappable as a button or link     |
| `Badge`                                                                     | Status cell, outlined or filled (`on`)                                                         |
| `DescriptionList`, `DescriptionTerm`, `DescriptionDetails`                  | Term and value pairs, stacked on phones, side by side from `sm`                                |
| `Table`, `TableHead`, `TableBody`, `TableRow`, `TableHeader`, `TableCell`   | Data table; scrolls sideways on phones or, `stacked`, shows each row as labelled cells         |
| `DataTable`, `useDataTable`, `createColumnHelper`                           | A `Table` on TanStack Table: headers that sort, a global filter, pages, rows grouped           |
| `ConfirmDialog`                                                             | Asks before an action, `danger` by default, the ring while it runs                             |
| `toastClassName`                                                            | The console look for react-toastify, the `ToastContainer`'s `toastClassName`                   |
| `Meter`                                                                     | A level as a stack of bars, horizontal or vertical                                             |
| `Ring`                                                                      | A Pegasus gate, `chevrons` lit, `spinning` while loading                                       |
| `Skeleton`, `SkeletonText`                                                  | Square placeholders that breathe while loading, motionless with reduced motion                 |
| `Divider`                                                                   | Teal bars between sections, optionally captioned                                               |

Shared shapes live in `lib/shape.ts` (`CUT`, `FRAME_BAND`, `LABEL`, `MARK`, `FOCUS`);
build new components from them and from `Cut` so every surface reads as one console.
