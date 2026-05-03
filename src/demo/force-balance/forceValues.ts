// Сила фигур chess-T1 в "единицах силы" по ТЗ заказчика.
// Источник: ТЗ (подтверждено пользователем 2026-05-03).
// Разведчик в DEMO силы не имеет (особые правила, глава 5 ТЗ).

import { Piece, PieceType } from '../../logic/pieces';

export const FORCE_VALUES: Readonly<Record<PieceType, number>> = {
  [PieceType.KNEKHT]: 1,
  [PieceType.KING]: 1.5,
  [PieceType.PRINCE]: 1.5,
  [PieceType.VER_KNEKHT]: 1.5,
  [PieceType.RITTER]: 2,
  [PieceType.KONNET]: 3,
  [PieceType.SCOUT]: 0,
};

/** Сила фигуры в единицах. Не зависит от цвета. Scout = 0 (исключён в DEMO). */
export function valueOf(piece: Piece): number {
  return FORCE_VALUES[piece.type];
}
