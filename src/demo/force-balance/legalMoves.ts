// Множество клеток, куда фигура МОЖЕТ пойти согласно ТЗ глава 2.
// Источник истины — книга ТЗ заказчика. В существующем коде main app
// правил движения практически нет (кроме одного запрета размещения
// Кнехта в Board.tsx) — именно поэтому делается доработка.
//
// Использует MoveDef из moveSets.ts, но БЕЗ projectsForce-фильтра:
// для движения нужны ВСЕ def, включая 2-forward Кн/ВК (projectsForce=false).
//
// Не пересекается с forceProjection: проекция говорит «куда фигура
// направляет силу», legalMoves — «куда фигура может физически пойти».
// Это два разных понятия и реализуются в двух разных слоях.

import {
  BoardState,
  FILES,
  isCastle,
  parseSquare,
  Piece,
  PieceColor,
  PieceType,
  Square,
  toSquare,
} from '../../logic/pieces';
import { getMoveSet, isMoveAvailableFrom } from './moveSets';
import { isRoyal } from './royalty';

function onBoard(fileIdx: number, rank: number): boolean {
  return fileIdx >= 0 && fileIdx < 8 && rank >= 1 && rank <= 8;
}

/**
 * Есть ли на пути from→to (исключая обе границы) занятая клетка?
 * Работает для прямых линий: горизонталь, вертикаль, диагональ.
 * Для 2-forward Кн/ВК проверит ровно одну промежуточную клетку.
 */
function pathBlocked(
  fromFileIdx: number, fromRank: number,
  toFileIdx: number, toRank: number,
  board: BoardState,
): boolean {
  const df = toFileIdx - fromFileIdx;
  const dr = toRank - fromRank;
  const steps = Math.max(Math.abs(df), Math.abs(dr));
  if (steps <= 1) return false;
  const sf = df === 0 ? 0 : Math.sign(df);
  const sr = dr === 0 ? 0 : Math.sign(dr);
  for (let k = 1; k < steps; k++) {
    const fi = fromFileIdx + sf * k;
    const r = fromRank + sr * k;
    if (board.has(toSquare(FILES[fi], r))) return true;
  }
  return false;
}

/**
 * Может ли фигура физически приземлиться на target по правилам замков?
 *
 * SPEC (TZ глава 2):
 *   - Король, Принц, Коннет — на любые клетки замков можно (свои или вражеские).
 *   - Кнехт и Риттер — НИ НА КАКИЕ клетки замков нельзя.
 *   - Вер Кнехт — на клетки замков нельзя, КРОМЕ хода на крайнюю
 *     горизонталь противника (W → ряд 8, B → ряд 1) И только если
 *     целевая клетка СВОБОДНА. Это его механика превращения; в демо
 *     превращение не отыгрываем (упрощение).
 */
function isLegalCastleTarget(piece: Piece, target: Square, board: BoardState): boolean {
  if (!isCastle(target)) return true;
  if (isRoyal(piece)) return true;

  if (piece.type === PieceType.RITTER) return false;
  if (piece.type === PieceType.KNEKHT) return false;

  if (piece.type === PieceType.VER_KNEKHT) {
    // SPEC (TZ глава 2): VK на ряд 8(W)/1(B) — разрешено как ход с превращением,
    // если целевая клетка свободна. Превращение в демо не отыгрываем (упрощение).
    const targetRank = parseSquare(target).rank;
    const enemyBackRank = piece.color === PieceColor.WHITE ? 8 : 1;
    if (targetRank !== enemyBackRank) return false;
    if (board.has(target)) return false;
    return true;
  }

  // SCOUT: getMoveSet пустой, сюда не доходит, но defensive — запрет.
  return false;
}

/** Финальный фильтр target-клетки. */
function passesTargetRestrictions(
  piece: Piece, target: Square, board: BoardState,
): boolean {
  // Нельзя на свою фигуру (универсальное шахматное правило).
  const occupant = board.get(target);
  if (occupant && occupant.color === piece.color) return false;
  return isLegalCastleTarget(piece, target, board);
}

/**
 * Все клетки, на которые фигура может пойти из `from`.
 * НЕ учитывает шах, очерёдность хода, легальность позиции — только
 * правила движения самой фигуры + ограничения по замкам/свой фигуре.
 */
export function getLegalMoves(
  piece: Piece,
  from: Square,
  board: BoardState,
): Set<Square> {
  const legal = new Set<Square>();
  const { file: fromFile, rank: fromRank } = parseSquare(from);
  const fromFileIdx = FILES.indexOf(fromFile as typeof FILES[number]);

  for (const def of getMoveSet(piece)) {
    if (!isMoveAvailableFrom(def, from)) continue;
    const m = def.move;

    if (m.kind === 'step') {
      const tFileIdx = fromFileIdx + m.df;
      const tRank = fromRank + m.dr;
      if (!onBoard(tFileIdx, tRank)) continue;

      // SPEC (TZ глава 2 п.5): длинный ход Кн/ВК на 2 клетки требует
      // СВОБОДНОЙ промежуточной клетки. Это единственный шаг с requiresPathClear.
      if (def.requiresPathClear &&
          pathBlocked(fromFileIdx, fromRank, tFileIdx, tRank, board)) {
        continue;
      }

      const tSq = toSquare(FILES[tFileIdx], tRank);
      if (passesTargetRestrictions(piece, tSq, board)) {
        legal.add(tSq);
      }
      continue;
    }

    // m.kind === 'ray'
    for (let i = 1; i <= m.maxLen; i++) {
      const tFileIdx = fromFileIdx + m.df * i;
      const tRank = fromRank + m.dr * i;
      if (!onBoard(tFileIdx, tRank)) break;
      const tSq = toSquare(FILES[tFileIdx], tRank);
      const occupant = board.get(tSq);

      if (occupant && occupant.color === piece.color) {
        // Своя на target.
        if (!m.jump) break;  // non-jump: блок дальше
        continue;             // jump: проскакиваем эту клетку, идём дальше
      }

      // Пусто или враг — добавляем, если проходит castle-фильтр.
      if (passesTargetRestrictions(piece, tSq, board)) {
        legal.add(tSq);
      }

      // Враг + non-jump → стоп после этой клетки (взяли и блок).
      if (occupant && !m.jump) break;
    }
  }

  return legal;
}
