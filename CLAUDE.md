# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Desktop chess variant ("GI chess-T1") — a Tauri 2 desktop app with a React 19 + TypeScript + Vite frontend and a Rust backend. **Not** a web/Rails app despite a vaguely "site"-shaped layout.

A second build target lives in `electron-win7/` — a parallel Electron 22 packaging of the same UI for Windows 7 (Tauri requires WebView2 and won't run there). The two builds share the chess UI but have separate `package.json`, lockfile, and main-process code.

## Stack

- **Frontend:** React 19, TypeScript ~5.8 (strict, `noUnusedLocals`/`noUnusedParameters`), Vite 7. State via Zustand 5.
- **Desktop shell:** Tauri 2 (Rust 2021 edition), `tauri-plugin-fs`, `tauri-plugin-opener`. Window is frameless (`decorations: false`) — title bar is custom in React.
- **Tests:** Vitest 4 + Testing Library (jsdom env). Test setup is configured inline in `vite.config.ts` (no separate vitest config). `tsconfig.json` excludes `src/__tests__` from the build.
- **Screenshots:** `html2canvas` in renderer → bytes → Rust `save_screenshot` command writes to disk.
- **Persistence:** Browser `localStorage` for session restore and intro-skipped flag (see `src/utils/persistence.ts`). No DB, no backend, no network.
- **Win7 build:** Electron 22 + electron-builder, Vite 5 (newer Vite drops Win7 Node support). Lives entirely under `electron-win7/`.

## Commands

Run from `CHEEEEEEEEEEES/` (the Tauri project root) unless noted.

```bash
npm install              # first-time setup
npm run dev              # Vite dev server only (port 1420, strict)
npm run tauri dev        # full desktop app in dev (Tauri spawns Vite)
npm run build            # tsc + vite build (frontend only)
npm run tauri build      # production installers (MSI + NSIS .exe → src-tauri/target/release/bundle/)
npx vitest               # run tests (watch)
npx vitest run           # run tests once
npx vitest run src/__tests__/scout.test.ts   # single file
```

Asset/installer scripts (require Python + Pillow + reportlab):

```bash
python scripts/build_assets.py    # regen icons + README.pdf into dist-installer/
python scripts/gen_icons.py
python scripts/build_readme.py
```

Win7 build (separate node_modules):

```bash
cd electron-win7 && npm install && npm run dist
```

CI builds Windows installers via `.github/workflows/build-windows.yml` on pushes to `main` / `claude/*`.

## Architecture

The app is a single-window state machine driven by Zustand. There is no router.

**Three view modes** (`getViewMode` in `src/stores/gameStore.ts`):
- `start` — `gameMode === 'none'`: entry buttons "Партия" / "Анализ".
- `basic` — active party (`mode='party'`, `stage='play'`) or analysis playback.
- `extended` — analysis setup (`mode='analysis'`, `stage='setup'`): adds left/right `PieceTray` for placing pieces.

**Two top-level user flows:**
- *Party* (`startParty`) — initial position, full move history.
- *Analysis* — two-stage: `startAnalysis` clears the board into setup; `startAnalysisPlay` locks it in and starts recording moves. In `setup` stage `movePiece` skips turn/history bookkeeping (see `gameStore.ts:107`).

**Pieces** are a custom variant — *not* standard chess. See `src/logic/pieces.ts`:
`KING, KONNET, PRINCE, RITTER, KNEKHT, VER_KNEKHT, SCOUT`. The four central files of ranks 1 and 8 (`c1-f1`, `c8-f8`) are "castle" squares with special promotion/capture rules in `logic/promotion.ts` and `logic/scout.ts`. There is no general move validator — `Board.tsx` accepts any drag-drop and only enforces a few rules (e.g. KNEKHT cannot be placed on its three *promotion* ranks: 6-8 for white, 1-3 for black; see `gameStore.ts:159` and `:111`).

**History** is a flat array of full board snapshots in `gameStore.history`. `prevMove`/`nextMove` index into it; new moves truncate the future. Promotion replaces the *last* history entry's board with the promoted piece (`completePromotion`, `gameStore.ts:317`).

**Rust ↔ JS boundary** (`src-tauri/src/lib.rs`): five commands — `greet`, `create_folder_on_desktop`, `check_folder_exists_on_desktop`, `get_pictures_dir`, `save_screenshot`. The Rust setup hook clamps the window to the monitor's work area at high DPI and sets the taskbar icon from `icons/128x128.png`. Permissions are whitelisted in `src-tauri/capabilities/default.json` — adding a new `core:window:*` or `fs:*` call requires editing that file.

Screenshots target the element with `data-board-root` (or `data-board-capture` as fallback) — keep one of these attributes on the board container.

## Conventions

- UI strings are **Russian**. Don't translate them. Comments often reference "TZ X.Y" — clauses in the customer's tech spec (`ТЗ_2_0_уточн.docx`); preserve those references.
- Inline styles via React `style={{}}` objects throughout — there is no CSS-in-JS framework and only a single `App.css`. Don't introduce one.
- Zustand store is a single file. Actions live alongside state; keep new actions there rather than splitting stores.
- Tauri APIs are dynamically imported inside `try/catch` so the UI also runs in the plain Vite dev server (`npm run dev`) without a Tauri host — preserve that pattern (see `App.tsx:15`, `App.tsx:103`).
- TypeScript is strict with `noUnusedLocals`/`noUnusedParameters`; unused params must be `_`-prefixed (see `scout.ts:5`).
- No linter, no formatter configured. Match surrounding style.

## Gotchas

- **`MEGA_PROMPT.md` is stale.** It describes an *Electron* version with bug list (`getCurrentWindow` from `@electron/remote`, etc.). The current desktop shell here is **Tauri 2**, not Electron — that older guidance applies only to `electron-win7/`. Don't follow it for the main app.
- **`README.md` is stale** — it's the Tauri template default and describes nothing project-specific.
- **Two parallel builds.** Changes to chess logic / UI must be ported to `electron-win7/src/` if Win7 parity matters. The two trees do not share source.
- **Build artifacts.** `dist/` is gitignored — regenerated by `npm run build`. `dist-installer/`, `delivery/`, `delivery-win7/` are committed shipped artifacts (icons, README.pdf, signed installers) — don't hand-edit; regenerate via the Python scripts or `npm run tauri build`. `src-tauri/target/` is the Rust build dir, local-only.
- **No move legality checks.** Drag-drop allows arbitrary moves; only KNEKHT placement and promotion rules are enforced. This is intentional (the app is an analysis/recording tool, not an engine) — don't "fix" it by adding chess rules.
- **Tauri permissions are explicit.** New `invoke` calls or `window.*` APIs need entries in `src-tauri/capabilities/default.json` or they'll fail silently in production.
