// Сырая проекция сил для DEMO «баланс сил».
// Слой №1 архитектуры: ничего не знает о замках, ходах, шахах и легальности.
// Возвращает Map<Square, {white[], black[]}> — индивидуальные вклады
// каждой фигуры на каждую клетку, которую она пробивает.
//
// Правило замков накладывается слоем выше (castleRule.ts).
// Решение о возможности взятия — слоем выше того (captureRule.ts).

import {
  BoardState,
  FILES,
  Piece,
  PieceColor,
  RANKS,
  Square,
  parseSquare,
  toSquare,
} from '../../logic/pieces';
import { getMoveSet } from './moveSets';
import { valueOf } from './forceValues';

export interface Contribution {
  /** Клетка, где стоит фигура-источник. */
  from: Square;
  /** Сама фигура — для downstream-проверок (isRoyal, valueOf). */
  piece: Piece;
}

export interface ProjectionEntry {
  white: Contribution[];
  black: Contribution[];
}

export type Projection = Map<Square, ProjectionEntry>;

function onBoard(fileIdx: number, rank: number): boolean {
  return fileIdx >= 0 && fileIdx < 8 && rank >= 1 && rank <= 8;
}

function sideKeyOf(piece: Piece): keyof ProjectionEntry {
  return piece.color === PieceColor.WHITE ? 'white' : 'black';
}

/**
 * Сырая проекция сил всех фигур доски.
 *
 * Учитывает:
 *   - самопокрытие (TZ: фигура всегда пробивает свою клетку);
 *   - все MoveDef с projectsForce: true;
 *   - лучи: jump=true пробивает все клетки до maxLen или края доски,
 *           jump=false — все клетки до первой занятой включительно.
 *
 * НЕ учитывает: замки, ходовую валидацию, шах. См. castleRule.ts / captureRule.ts.
 *
 * Map всегда содержит все 64 клетки (пустые entries для непокрытых),
 * чтобы downstream обходился без null-проверок.
 */
export function projectForces(board: BoardState): Projection {
  const projection: Projection = new Map();
  for (const file of FILES) {
    for (const rank of RANKS) {
      projection.set(toSquare(file, rank), { white: [], black: [] });
    }
  }

  board.forEach((piece, fromSq) => {
    const contrib: Contribution = { from: fromSq, piece };
    const side = sideKeyOf(piece);

    // 1. Самопокрытие — универсально, не зависит от moveSet.
    projection.get(fromSq)![side].push(contrib);

    // 2. Вклады по move set'у.
    const { file: fromFile, rank: fromRank } = parseSquare(fromSq);
    const fromFileIdx = FILES.indexOf(fromFile as typeof FILES[number]);

    for (const def of getMoveSet(piece)) {
      if (!def.projectsForce) continue;
      const m = def.move;

      if (m.kind === 'step') {
        const tFileIdx = fromFileIdx + m.df;
        const tRank = fromRank + m.dr;
        if (!onBoard(tFileIdx, tRank)) continue;
        const tSq = toSquare(FILES[tFileIdx], tRank);
        projection.get(tSq)![side].push(contrib);
        continue;
      }

      // m.kind === 'ray'
      for (let i = 1; i <= m.maxLen; i++) {
        const tFileIdx = fromFileIdx + m.df * i;
        const tRank = fromRank + m.dr * i;
        if (!onBoard(tFileIdx, tRank)) break;
        const tSq = toSquare(FILES[tFileIdx], tRank);
        projection.get(tSq)![side].push(contrib);
        if (!m.jump && board.has(tSq)) break;
      }
    }
  });

  return projection;
}

/** Сумма valueOf(piece) по всем вкладам. */
export function sumForce(contribs: Contribution[]): number {
  return contribs.reduce((s, c) => s + valueOf(c.piece), 0);
}
