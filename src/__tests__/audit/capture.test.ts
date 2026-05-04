import { describe, it, expect } from 'vitest';
import { PieceType, PieceColor } from '../../logic/pieces';
import { canCapture } from '../../demo/force-balance/captureRule';
import { FORCE_VALUES } from '../../demo/force-balance/forceValues';
import { boardOf } from './_helpers';

// План: audit/audit-plan.md §7. Минимум 4 теста (CAP-1..CAP-4).
// Дополнительно — CAP-5 (фигура не достаёт цель) и CAP-6 (from===to).

const W_KNEKHT = { type: PieceType.KNEKHT, color: PieceColor.WHITE };
const B_KNEKHT = { type: PieceType.KNEKHT, color: PieceColor.BLACK };
const W_KING = { type: PieceType.KING, color: PieceColor.WHITE };
const W_KONNET = { type: PieceType.KONNET, color: PieceColor.WHITE };
const B_RITTER = { type: PieceType.RITTER, color: PieceColor.BLACK };

const V_KNEKHT = FORCE_VALUES[PieceType.KNEKHT];
const V_RITTER = FORCE_VALUES[PieceType.RITTER];
const V_KONNET = FORCE_VALUES[PieceType.KONNET];

describe('audit / §7 canCapture — условие взятия', () => {
  it('CAP-1: чистый перевес (V_KONNET=3 vs V_KNEKHT=1) → allowed=true, reason содержит "Перевес"', () => {
    // Белый Konnet@e2 атакует чёрного Knekht@e4 (ortho ray N maxLen=2: e3, e4).
    const board = boardOf(['e2', W_KONNET], ['e4', B_KNEKHT]);
    const decision = canCapture(board, 'e2', 'e4');

    expect(decision.allowed).toBe(true);
    expect(decision.whiteForce).toBe(V_KONNET);
    expect(decision.blackForce).toBe(V_KNEKHT);
    expect(decision.whiteForce).toBeGreaterThan(decision.blackForce);
    expect(decision.reason).toMatch(/перевес/i);
  });

  it('CAP-2: равенство (V_KNEKHT vs V_KNEKHT) → allowed=false, reason содержит "равны"', () => {
    // Белый Knekht@d5 атакует чёрного Knekht@e5 (ortho step E).
    // Защитников у чёрного нет — он защищает только сам себя.
    const board = boardOf(['d5', W_KNEKHT], ['e5', B_KNEKHT]);
    const decision = canCapture(board, 'd5', 'e5');

    expect(decision.allowed).toBe(false);
    expect(decision.whiteForce).toBe(V_KNEKHT);
    expect(decision.blackForce).toBe(V_KNEKHT);
    expect(decision.whiteForce).toBe(decision.blackForce);
    expect(decision.reason).toMatch(/равны/i);
  });

  it('CAP-3: атака меньше защиты (1 vs 3) → allowed=false, reason содержит "Защита"', () => {
    // Белый Knekht@d5 атакует чёрного Knekht@e5; защитник Ritter@e7 (ortho S ray
    // maxLen=2: e6, e5).
    const board = boardOf(
      ['d5', W_KNEKHT],
      ['e5', B_KNEKHT],
      ['e7', B_RITTER],
    );
    const decision = canCapture(board, 'd5', 'e5');

    expect(decision.allowed).toBe(false);
    expect(decision.whiteForce).toBe(V_KNEKHT);
    expect(decision.blackForce).toBe(V_KNEKHT + V_RITTER);
    expect(decision.whiteForce).toBeLessThan(decision.blackForce);
    expect(decision.reason).toMatch(/защит/i);
  });

  it('CAP-4: цель — собственная фигура → allowed=false независимо от сил', () => {
    // Белый Knekht@d5 пытается взять белого Knekht@e5.
    const board = boardOf(['d5', W_KNEKHT], ['e5', W_KNEKHT]);
    const decision = canCapture(board, 'd5', 'e5');

    expect(decision.allowed).toBe(false);
    expect(decision.reason).toMatch(/своих/i);
  });

  it('CAP-5 (бонус): фигура не достаёт цель → allowed=false, reason содержит "не достаёт"', () => {
    // Knekht@a1 не проецирует силу на h8.
    const board = boardOf(['a1', W_KNEKHT], ['h8', B_KNEKHT]);
    const decision = canCapture(board, 'a1', 'h8');

    expect(decision.allowed).toBe(false);
    expect(decision.reason).toMatch(/не достаёт|не достает/i);
  });

  it('CAP-6 (бонус): from === to (попытка взять «саму себя») → allowed=false', () => {
    // canCapture(board, 'e4', 'e4') для белого Короля.
    const board = boardOf(['e4', W_KING]);
    const decision = canCapture(board, 'e4', 'e4');

    expect(decision.allowed).toBe(false);
    // Реализация Билдера ловит это через target.color === source.color
    // (то и другое — один и тот же King) → reason "Своих не бьём".
    expect(decision.reason).toMatch(/своих/i);
  });
});
