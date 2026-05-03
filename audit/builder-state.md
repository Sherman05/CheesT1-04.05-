# Builder state — checkpoint перед перезагрузкой

Дата: 2026-05-03 19:40. Работа Билдера в роли разработчика DEMO «силовой
баланс chess-T1». Этот файл — точка возобновления для следующей сессии.

---

## Фаза работы

| Фаза | Статус |
|---|---|
| Фаза 1: ядро (forceValues, royalty, projection, castleRule, captureRule, базовый UI) | ЗАКРЫТА |
| Фаза 2: расширение (legalMoves, restrictions, подсветка, переключатели, новые пресеты) | **ЗАКРЫТА** |
| Фаза 3: расширения по запросу заказчика | НЕ НАЧАТА |

**Что в процессе:** ничего. Все согласованные деливераблы фазы 2 в `main` ветке демо.

**Что следующее (по слухам, не запрошено):**
- возможные правки от приёмки заказчиком после показа демо;
- расширение пресетов;
- интеграция с основным приложением (если заказчик одобрит) — на сегодня вне scope.

---

## Файлы в `src/demo/force-balance/` (все мои)

| Файл | Описание (1 строка) |
|---|---|
| `moveSets.ts` | Move sets всех фигур + опциональный `requiresPathClear` для 2-forward Кн/ВК |
| `forceValues.ts` | Константы силы фигур (Кн=1, Кр=Пр=ВК=1.5, Рт=2, Кт=3, Рз=0) |
| `royalty.ts` | `isRoyal(piece)` — Кр/Пр/Кт = роял, остальные нет |
| `forceProjection.ts` | Слой 1: сырая проекция сил по доске (без замков) |
| `castleRule.ts` | Слой 2: фильтр замков на сырой проекции |
| `captureRule.ts` | Слой 3: `canCapture(board, from, to)` — решение по взятию |
| `legalMoves.ts` | `getLegalMoves(piece, from, board)` — куда фигура может ходить |
| `restrictions.ts` | `checkPlacement(piece, square, board)` — валидация палитры |
| `pieceLabels.ts` | Текстовые коды Кр/Кт/Пр/Рт/ВК/Кн/Рз |
| `BoardView.tsx` | Доска 8×8 с подсветкой ходов + лейблами W:/B: |
| `Palette.tsx` | Селектор фигур + режимов «стереть»/«курсор»/«очистить» |
| `PresetsPanel.tsx` | 8 тестовых пресетов с подписями ожидаемого поведения |
| `DiagnosticPanel.tsx` | Правая панель: legal-error / legal-ok / capture-decision |
| `DemoApp.tsx` | Корневой компонент, локальный state, тулбар чекбоксов |

---

## Файлы в `src/__tests__/force-balance/` (все мои)

| Файл | Тестов | Покрывает |
|---|---|---|
| `forceValues.test.ts` | 8 | Значения сил по ТЗ + sanity sum армии = 19.5 |
| `royalty.test.ts` | 9 | Все 7 типов фигур, оба цвета |
| `projection.test.ts` | 35 | Самопокрытие, шаги, лучи jump/no-jump, агрегация, off-board, Scout |
| `castleRule.test.ts` | 27 | Иммутабельность, все 8 клеток замка, защита/атака, фильтр роял/нероял |
| `captureRule.test.ts` | 16 | Ранние отказы, достижимость, перевес/равенство/защита, замки |
| `legalMoves.test.ts` | 23 | Кн/ВК/Кр/Пр/Рт/Кт/Рз — ходы по правилам ТЗ глава 2 |
| `restrictions.test.ts` | 17 | Кн ranks, нероял+замки, рoял+замки, ВК без ranks, замена |

**Итого: 135 тестов, 135 зелёных. Последний прогон 2026-05-03 19:40.**

---

## Контракты публичных API

```ts
// moveSets.ts
export type MoveKind =
  | { kind: 'step'; df: number; dr: number }
  | { kind: 'ray'; df: number; dr: number; maxLen: number; jump: boolean };
export interface MoveDef {
  move: MoveKind;
  projectsForce: boolean;
  fromRanks?: readonly number[];
  requiresPathClear?: boolean;  // SPEC TZ глава 2: для шагов >1
}
export function getMoveSet(piece: Piece): MoveDef[];
export function isMoveAvailableFrom(def: MoveDef, square: Square): boolean;

// forceValues.ts
export const FORCE_VALUES: Readonly<Record<PieceType, number>>;
export function valueOf(piece: Piece): number;

// royalty.ts
export function isRoyal(piece: Piece): boolean;

// forceProjection.ts
export interface Contribution { from: Square; piece: Piece }
export interface ProjectionEntry { white: Contribution[]; black: Contribution[] }
export type Projection = Map<Square, ProjectionEntry>;
export function projectForces(board: BoardState): Projection;  // всегда 64 entries
export function sumForce(contribs: Contribution[]): number;

// castleRule.ts
export function applyCastleRule(projection: Projection, board: BoardState): Projection;
// Чистая функция, не мутирует вход, новая Map. Фильтр только на замках с роял-целью.

// captureRule.ts
export interface CaptureDecision {
  allowed: boolean;
  whiteForce: number;   // после applyCastleRule
  blackForce: number;
  reason: string;       // на русском, для UI tooltip
}
export function canCapture(board: BoardState, from: Square, to: Square): CaptureDecision;

// legalMoves.ts
export function getLegalMoves(piece: Piece, from: Square, board: BoardState): Set<Square>;
// Не учитывает шах/очерёдность. Учитывает: move set + fromRanks + requiresPathClear
// + own-piece блок + castle restrictions (Кн/Рт нельзя на замки;
// ВК на замки нельзя кроме enemy back rank free).

// restrictions.ts
export interface PlacementCheck { allowed: boolean; reason: string }
export function checkPlacement(piece: Piece, square: Square, _board: BoardState): PlacementCheck;
// Кн ranks 6-8 (W) / 1-3 (B); нероялы не на замки; роялы без ограничений.
```

---

## Правки в существующих файлах (вне `src/demo/force-balance/`)

### `src/App.tsx`
- Добавлен импорт: `import DemoApp from './demo/force-balance/DemoApp';`
- Добавлен state: `const [showDemoForceBalance, setShowDemoForceBalance] = useState(false);`
- Добавлен early-return перед `if (showIntroPage)`:
  ```tsx
  if (showDemoForceBalance) {
    return <DemoApp onExit={() => setShowDemoForceBalance(false)} />;
  }
  ```
- Добавлена плавающая кнопка в start view (`gameMode === 'none'`):
  `data-testid="open-demo-force-balance"`, `position: fixed; bottom: 60; right: 16`.

**Это всё. Никаких других изменений в основном коде.**

### `src/demo/force-balance/moveSets.ts` (мой файл, но был принят в фазе 1)
- Добавлено опциональное поле `requiresPathClear?: boolean` в `MoveDef`.
- Установлено `requiresPathClear: true` для 2-forward Кн/ВК.
- Backward-compatible: проекция/замки/captureRule поле игнорируют (оно нужно
  только legalMoves.ts).

---

## Параллельная работа (НЕ моя, лежит в working tree)

Перед перезагрузкой в `git status` видны ещё изменения, которые я НЕ делал
и НЕ коммичу:
- `electron-win7/electron/main.cjs`, `electron-win7/electron/preload.cjs`
- `electron-win7/src/__tests__/gameStore.test.ts`
- `electron-win7/src/components/FolderDialog.tsx`, `electron-win7/src/components/TopBar.tsx`
- `electron-win7/tsconfig.json`
- `src/components/TopBar.tsx`
- Untracked: `electron-win7/src/__tests__/{components-rtl,customer-fixes-10apr,extra-100,extra-200}.test.ts`
- Untracked: `src/__tests__/audit/`
- Untracked: `audit/audit-plan.md`, `audit/audit-plan-phase2.md`, `audit/reports/`

Это работа Аудитора и/или другой параллельной задачи. Решение что с этим
делать — за оркестратором.

---

## Открытые задачи / TODO

Никаких блокирующих. Из обсуждённых, но не реализованных:
1. Tauri-сборка (`npm run tauri build`) не проверена локально — Rust toolchain
   отсутствует в текущей среде. CI workflow `.github/workflows/build-windows.yml`
   собирает на push в `main` или `claude/*` ветки.
2. RTL-тесты на UI-компоненты демо (DemoApp / BoardView через testing-library)
   — пользователь явно не запрашивал, не делал. Логика покрыта unit-тестами.
3. Промоция ВК в UI — в демо не отыгрывается, только разрешается ход. Если
   потребуется — отдельная фаза.

---

## Pre-existing failures (не мои)

Полный прогон `npx vitest run --exclude '**/electron-win7/**'` даёт **977/981**.
4 падения — pre-existing test pollution в:
- `src/__tests__/customer-fixes-10apr.test.ts` × 3 (FolderDialog: «Found multiple
  elements with title: Отмена» / «Found multiple elements with text: Пропустить» /
  таймаут на overwrite warning).
- `src/__tests__/components-rtl.test.tsx` × 1 (TopBar promotion: span «GI chess-T1»
  не очищен между тестами).

Подтверждено через `git stash` — без моих изменений падают те же 4 теста.

---

## Команды для возобновления работы

```bash
cd "C:\Users\EsDea\Documents\Chees03\chees\CHEEEEEEEEEEES"

# Проверить что всё на месте
npx tsc --noEmit
npx vitest run src/__tests__/force-balance/

# Запустить демо в браузере
npm run dev
# → http://localhost:1420/, кнопка «Демо: баланс сил» в правом-нижнем углу

# Production build (без Tauri)
npm run build

# Tauri build (требует Rust)
npm run tauri build
# или CI: push в claude/* ветку → .github/workflows/build-windows.yml
```

Если HMR-сервер из прошлой сессии остался жив — на нужном порту 1420 что-то слушает:
```bash
netstat -ano | findstr ":1420" | findstr "LISTENING"
taskkill //F //PID <pid>
```
