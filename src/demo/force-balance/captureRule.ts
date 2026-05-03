// Слой №3 архитектуры: решение «можно ли взятие?». Объединяет projection
// и castleRule, добавляет проверку «фигура реально достаёт цель» и
// сравнение сил с правилом строгого перевеса.
//
// Возвращает диагностику (whiteForce, blackForce, reason) — UI использует
// её для тултипа «почему разрешено/запрещено».

import { BoardState, PieceColor, Square } from '../../logic/pieces';
import { projectForces, sumForce } from './forceProjection';
import { applyCastleRule } from './castleRule';

export interface CaptureDecision {
  allowed: boolean;
  /** Сумма сил белых на целевой клетке после правила замков. */
  whiteForce: number;
  /** Сумма сил чёрных на целевой клетке после правила замков. */
  blackForce: number;
  /** Короткое объяснение результата для UI. */
  reason: string;
}

function reject(reason: string): CaptureDecision {
  return { allowed: false, whiteForce: 0, blackForce: 0, reason };
}

export function canCapture(
  board: BoardState,
  from: Square,
  to: Square,
): CaptureDecision {
  const source = board.get(from);
  if (!source) return reject('На исходной клетке нет фигуры');

  const target = board.get(to);
  if (!target) return reject('На целевой клетке нет фигуры — взятие невозможно');

  if (target.color === source.color) return reject('Своих не бьём');

  const attackerSide: 'white' | 'black' =
    source.color === PieceColor.WHITE ? 'white' : 'black';

  // «Достаёт ли фигура» проверяется по СЫРОЙ проекции:
  // правило замков влияет на СИЛУ, не на достижимость.
  const rawProj = projectForces(board);
  const reaches = rawProj.get(to)![attackerSide].some(c => c.from === from);

  // Силы для решения и для диагностики — после правила замков.
  const filtered = applyCastleRule(rawProj, board);
  const fEntry = filtered.get(to)!;
  const whiteForce = sumForce(fEntry.white);
  const blackForce = sumForce(fEntry.black);

  if (!reaches) {
    return {
      allowed: false,
      whiteForce,
      blackForce,
      reason: 'Эта фигура не достаёт до целевой клетки',
    };
  }

  const attackerForce = attackerSide === 'white' ? whiteForce : blackForce;
  const defenderForce = attackerSide === 'white' ? blackForce : whiteForce;

  if (attackerForce > defenderForce) {
    return {
      allowed: true,
      whiteForce,
      blackForce,
      reason: 'Перевес в силе — взятие разрешено',
    };
  }
  if (attackerForce < defenderForce) {
    return {
      allowed: false,
      whiteForce,
      blackForce,
      reason: 'Защита превосходит атаку',
    };
  }
  return {
    allowed: false,
    whiteForce,
    blackForce,
    reason: 'Силы равны — нет перевеса',
  };
}
