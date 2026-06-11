# HP Kanban Template

Three drop-in UI variants of a local-first kanban for software tasks, sharing one state layer. React + TypeScript + Vite.

## Run

```bash
npm install
npm run dev
```

Use the floating pill (bottom center) to switch variants, toggle dark/light, or reset demo data.

## Variants

| Variant | Aesthetic | Signature interactions |
|---|---|---|
| **Aurora** | Luminous glassmorphism over a drifting gradient mesh | Glass quick-add bar with live parse preview, glowing drag overlay, right-side vault drawer |
| **Carbon** | Terminal / IDE | `⌘K` command-palette quick add, ANSI-style priorities, bottom status bar, slide-up `vault://sync` log panel |
| **Atelier** | Warm editorial paper | Hand-tilted index cards, urgent "stamp", expanding composer, "Library" card-catalog popover |

## Quick-add grammar (all variants)

```
Fix drag ghost #bug #ui !high /review
#tag → tag · !low|med|high|crit → priority · /backlog|todo|doing|review|done → column
```

## Integrating into your repo

1. **Pick one variant**, delete the other two folders under `src/variants/` and the switcher in `src/App.tsx` (render the board directly).
2. **Swap persistence**: implement `StorageAdapter` in `src/lib/storage.ts` against your existing JSON-file sync (the app only talks to this interface; writes are already debounced in `src/lib/store.ts`).
3. **Wire vault sync**: replace the mock body of `syncVault()` in `src/lib/store.ts` with your obsidian-vault reconcile routine. The staged `syncState` transitions (`pending → synced`) drive all sync animations.
4. **Map your schema** onto `src/lib/types.ts` (or adjust the types — they're the only contract).

No server, no network — state lives in `localStorage` until you swap the adapter.
