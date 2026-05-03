// Полные move sets фигур chess-T1 для DEMO «баланс сил».
// Источник: таблица ходов из ТЗ (подтверждена пользователем 2026-05-03).
// Снимок состояния основного кода: audit/code-rules-snapshot.md.
//
// Конвенция:
//   df — file delta (+1 = вправо, к 'h')
//   dr — rank delta (+1 = вверх, к рангу 8)
//   Для белых "вперёд" = +dr; для чёрных = -dr.

import { Piece, PieceColor, PieceType, Square, parseSquare } from '../../logic/pieces';

export type MoveKind =
  | { kind: 'step'; df: number; dr: number }
  | { kind: 'ray'; df: number; dr: number; maxLen: number; jump: boolean };

export interface MoveDef {
  move: MoveKind;
  /** Учитывается ли этот ход в проекции силы. False — чисто ходовой паттерн. */
  projectsForce: boolean;
  /** Если задано — ход доступен только когда исходный ранг входит в список. */
  fromRanks?: readonly number[];
  /**
   * SPEC (TZ глава 2): для шагов >1 клетки — путь от from до to (исключая
   * обе границы) должен быть свободен. Используется для длинного хода
   * Кнехта/ВК на 2 клетки вперёд. Проверяется только в legalMoves.ts;
   * проекция силы это поле игнорирует (её 2-forward вообще не учитывает).
   */
  requiresPathClear?: boolean;
}

const ORTHO_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
];
const DIAG_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 1], [1, -1], [-1, 1], [-1, -1],
];
const ALL_DIRS = [...ORTHO_DIRS, ...DIAG_DIRS];

// ASSUMPTION (TZ Глава 2): Кнехт/Вер Кнехт ходят на 1 клетку во ВСЕ 4
// ортогональных направления (включая назад). Диагоналей нет вообще —
// ни в ходах, ни в проекции силы. См. audit/code-rules-snapshot.md.
const KNEKHT_ORTHO_STEPS: MoveDef[] = ORTHO_DIRS.map(([df, dr]) => ({
  move: { kind: 'step', df, dr },
  projectsForce: true,
}));

const WHITE_OWN_HALF_RANKS = [1, 2, 3, 4] as const;
const BLACK_OWN_HALF_RANKS = [5, 6, 7, 8] as const;

export function getMoveSet(piece: Piece): MoveDef[] {
  switch (piece.type) {
    case PieceType.KING:
      // Король: 8 соседних, без дальних линий.
      return ALL_DIRS.map(([df, dr]): MoveDef => ({
        move: { kind: 'step', df, dr },
        projectsForce: true,
      }));

    case PieceType.KNEKHT:
    case PieceType.VER_KNEKHT: {
      // SPEC (TZ глава 2): прыжок на 2 клетки вперёд — это ХОД, не
      // проекция силы. Доступен только из своей половины (W:1-4, B:5-8).
      // Промежуточная клетка должна быть свободна (requiresPathClear).
      // См. audit/code-rules-snapshot.md.
      const forwardDr = piece.color === PieceColor.WHITE ? +1 : -1;
      const ownHalfRanks = piece.color === PieceColor.WHITE
        ? WHITE_OWN_HALF_RANKS
        : BLACK_OWN_HALF_RANKS;
      return [
        ...KNEKHT_ORTHO_STEPS,
        {
          move: { kind: 'step', df: 0, dr: 2 * forwardDr },
          projectsForce: false,
          fromRanks: ownHalfRanks,
          requiresPathClear: true,
        },
      ];
    }

    case PieceType.PRINCE:
      // Принц: 1 ортогональная (4 направления) + 1-3 диагональных без прыжка.
      return [
        ...ORTHO_DIRS.map(([df, dr]): MoveDef => ({
          move: { kind: 'step', df, dr },
          projectsForce: true,
        })),
        ...DIAG_DIRS.map(([df, dr]): MoveDef => ({
          move: { kind: 'ray', df, dr, maxLen: 3, jump: false },
          projectsForce: true,
        })),
      ];

    case PieceType.RITTER:
      // Риттер: 1-2 ортогональных с прыжком через занятые. Диагоналей нет.
      return ORTHO_DIRS.map(([df, dr]): MoveDef => ({
        move: { kind: 'ray', df, dr, maxLen: 2, jump: true },
        projectsForce: true,
      }));

    case PieceType.KONNET:
      // Коннет: 1-2 ортогональных с прыжком + 1-3 диагональных без прыжка.
      return [
        ...ORTHO_DIRS.map(([df, dr]): MoveDef => ({
          move: { kind: 'ray', df, dr, maxLen: 2, jump: true },
          projectsForce: true,
        })),
        ...DIAG_DIRS.map(([df, dr]): MoveDef => ({
          move: { kind: 'ray', df, dr, maxLen: 3, jump: false },
          projectsForce: true,
        })),
      ];

    case PieceType.SCOUT:
      // Разведчик в DEMO силы не имеет (особые правила, глава 5 ТЗ).
      return [];
  }
}

/**
 * Применим ли данный MoveDef к фигуре, стоящей на square.
 * Для проекции силы не используется (там projectsForce фильтрует);
 * нужен, если в DEMO мы захотим перечислять реально доступные ходы.
 */
export function isMoveAvailableFrom(def: MoveDef, square: Square): boolean {
  if (!def.fromRanks) return true;
  const { rank } = parseSquare(square);
  return def.fromRanks.includes(rank);
}
