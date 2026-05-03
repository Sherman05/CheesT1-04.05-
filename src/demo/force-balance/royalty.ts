// Классификация фигур chess-T1 на "королевские" и "некоролевские".
// Используется в правиле замков (см. castleRule.ts).
// Источник: ТЗ заказчика (подтверждено пользователем 2026-05-03).
//
// Королевские:    Король, Принц, Коннет.
// Некоролевские:  Кнехт, Вер Кнехт, Риттер.
// Разведчик:      в DEMO не участвует.

import { Piece, PieceType } from '../../logic/pieces';

const ROYAL_TYPES: ReadonlySet<PieceType> = new Set([
  PieceType.KING,
  PieceType.PRINCE,
  PieceType.KONNET,
]);

export function isRoyal(piece: Piece): boolean {
  return ROYAL_TYPES.has(piece.type);
}
