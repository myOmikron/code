# PROTOTYPE: Workspace docking (#770)

Throwaway code, never merged. It decides the docking library of the mtg Workspace (#769).
FlexLayout and dockview (free edition) hold the same Tabs, so one session on a device compares both.

```sh
pnpm install
pnpm --dir frontend/mtg run prototype:workspace   # http://<host>:5199/flexlayout/ and /dockview/
```

`node prototype/workspace/evidence.mjs <flexlayout|dockview> <mouse|touch>` (in `frontend/mtg`)
measures the same in headless Chromium. Its touch is emulated and cannot start a native drag.

No backend, no login. The first press on the checklist button lists what to try on a phone or
tablet; its text field is the result to paste into #770.
