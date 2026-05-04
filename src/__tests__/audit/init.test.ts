import { describe, it, expect } from 'vitest';
import {
  createInitialPosition,
  PieceType,
  PieceColor,
  FILES,
  RANKS,
  toSquare,
} from '../../logic/pieces';

// План: audit/audit-plan.md §2.
// Этот раздел не зависит от модулей Билдера — только от createInitialPosition.

describe('audit / §2 начальный состав', () => {
  it('INIT-1: ровно 1 King, 1 Konnet, 2 Prince, 2 Ritter, 2 Scout, 8 Knekht на сторону', () => {
    const board = createInitialPosition();

    const counts: Record<PieceColor, Record<PieceType, number>> = {
      [PieceColor.WHITE]: {
        [PieceType.KING]: 0,
        [PieceType.KONNET]: 0,
        [PieceType.PRINCE]: 0,
        [PieceType.RITTER]: 0,
        [PieceType.SCOUT]: 0,
        [PieceType.KNEKHT]: 0,
        [PieceType.VER_KNEKHT]: 0,
      },
      [PieceColor.BLACK]: {
        [PieceType.KING]: 0,
        [PieceType.KONNET]: 0,
        [PieceType.PRINCE]: 0,
        [PieceType.RITTER]: 0,
        [PieceType.SCOUT]: 0,
        [PieceType.KNEKHT]: 0,
        [PieceType.VER_KNEKHT]: 0,
      },
    };

    board.forEach((piece) => {
      counts[piece.color][piece.type]++;
    });

    for (const color of [PieceColor.WHITE, PieceColor.BLACK]) {
      expect(counts[color][PieceType.KING], `${color} King`).toBe(1);
      expect(counts[color][PieceType.KONNET], `${color} Konnet`).toBe(1);
      expect(counts[color][PieceType.PRINCE], `${color} Prince`).toBe(2);
      expect(counts[color][PieceType.RITTER], `${color} Ritter`).toBe(2);
      expect(counts[color][PieceType.SCOUT], `${color} Scout`).toBe(2);
      expect(counts[color][PieceType.KNEKHT], `${color} Knekht`).toBe(8);
    }
  });

  it('INIT-2: Ver Knekht в начальной позиции отсутствует (count = 0 для обоих цветов)', () => {
    const board = createInitialPosition();
    let whiteVK = 0;
    let blackVK = 0;
    board.forEach((piece) => {
      if (piece.type === PieceType.VER_KNEKHT) {
        if (piece.color === PieceColor.WHITE) whiteVK++;
        else blackVK++;
      }
    });
    expect(whiteVK).toBe(0);
    expect(blackVK).toBe(0);
  });

  it('INIT-3: ряды 3-6 пусты', () => {
    const board = createInitialPosition();
    for (const rank of [3, 4, 5, 6] as const) {
      for (const file of FILES) {
        const sq = toSquare(file, rank);
        expect(board.get(sq), `square ${sq}`).toBeUndefined();
      }
    }
    // На всякий случай проверим, что мы не съели определения RANKS.
    expect(RANKS.length).toBe(8);
  });
});
