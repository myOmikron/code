# The Workspace replaces the Classic layout, with its views built anew

mtg gets a second surface, the Workspace, in which an Account arranges Tabs freely instead of
seeing one page at a time. It is built beside the Classic layout, switched per device, and is
meant to replace it.

Its views are new code, not the Classic pages inside a docking frame. The Classic pages size
themselves by the window's breakpoints, bind their shortcuts to the whole window, and hold a
deck's state in the page and hand it down, so statistics, advisor or adding cards cannot stand
on their own. In the Workspace every open deck has one shared state that all its Tabs read, and
a Tab sizes itself by its own width.

The API client, the logic in `utils/` and the `components` library are shared by both. Small
building blocks such as the card image are shared as long as they work in a narrow Tab.

## Considered options

- **Classic pages in a docking frame**: quick, but a deck stays one block, and a page in a
  narrow split draws its desktop layout.
- **Both surfaces for good**: every feature would be built twice, forever.

## Consequences

- Until an area exists in the Workspace, its links open the Classic page.
- Once an area exists in the Workspace, new features for it are built there only; its Classic
  page gets bug fixes.
- Both surfaces use the same URLs, so a link works whichever one its reader has chosen.
- When every area has moved, the Classic layout and its switch are removed.
