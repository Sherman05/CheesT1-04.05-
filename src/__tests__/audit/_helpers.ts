// Хелперы для аудит-тестов force-balance.
// Не запускается vitest'ом (нет суффикса .test).

import {
  BoardState,
  Piece,
  PieceColor,
  Square,
} from '../../logic/pieces';
import { Projection } from '../../demo/force-balance/forceProjection';

/** Доска с одной фигурой на заданной клетке. */
export function singlePieceBoard(sq: Square, piece: Piece): BoardState {
  const b: BoardState = new Map();
  b.set(sq, piece);
  return b;
}

/** Доска из перечислений [клетка, фигура]. */
export function boardOf(...placements: ReadonlyArray<readonly [Square, Piece]>): BoardState {
  const b: BoardState = new Map();
  for (const [sq, piece] of placements) b.set(sq, piece);
  return b;
}

/**
 * Множество клеток, которые «пробивает» фигура, стоящая на fromSq, цвета color,
 * исходя из проекции proj. Включает клетку fromSq (самопокрытие).
 */
export function forceZone(
  proj: Projection,
  fromSq: Square,
  color: PieceColor,
): Set<Square> {
  const result = new Set<Square>();
  proj.forEach((entry, sq) => {
    const side = color === PieceColor.WHITE ? entry.white : entry.black;
    if (side.some((c) => c.from === fromSq)) result.add(sq);
  });
  return result;
}
