// Слой №2 архитектуры: накладывает специальное правило замков на сырую
// проекцию сил. Чистая функция: не мутирует вход, возвращает новую Map.
//
// Правило (TZ глава «Замки»):
//   На клетке замка с КОРОЛЕВСКОЙ фигурой-целью некоролевские атакующие
//   (Кнехт, Вер Кнехт, Риттер) НЕ учитываются, ЕСЛИ среди атакующих той
//   же стороны нет ни одной королевской фигуры (Король, Принц, Коннет).
//   Если хотя бы одна королевская атакует — все нероялы учитываются.
//
// Ограничения применения:
//   - Только клетки замка (c1-f1, c8-f8).
//   - Только когда на клетке стоит КОРОЛЕВСКАЯ фигура.
//   - Только атакующая сторона; защита не трогается никогда.
//   - На пустой клетке замка фильтр не применяется.
//   - На некоролевской цели в замке фильтр не применяется.

import { BoardState, PieceColor, isCastle } from '../../logic/pieces';
import { Projection, ProjectionEntry } from './forceProjection';
import { isRoyal } from './royalty';

export function applyCastleRule(projection: Projection, board: BoardState): Projection {
  const result: Projection = new Map();

  projection.forEach((entry, sq) => {
    // Default: shallow copy (новые массивы, новый объект entry).
    const newEntry: ProjectionEntry = {
      white: [...entry.white],
      black: [...entry.black],
    };

    if (isCastle(sq)) {
      const occupant = board.get(sq);
      if (occupant && isRoyal(occupant)) {
        // Атакующая сторона — противоположная цвету защитника.
        const attackerSide: keyof ProjectionEntry =
          occupant.color === PieceColor.WHITE ? 'black' : 'white';
        const hasRoyalAttacker = entry[attackerSide].some(c => isRoyal(c.piece));
        if (!hasRoyalAttacker) {
          // Все атакующие — нероялы → их сила не учитывается → массив очищаем.
          newEntry[attackerSide] = [];
        }
        // Защитная сторона (та же, что цвет занимающего) не модифицируется.
      }
    }

    result.set(sq, newEntry);
  });

  return result;
}
