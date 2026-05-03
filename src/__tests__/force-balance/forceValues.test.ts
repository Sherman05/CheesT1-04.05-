import { describe, it, expect } from 'vitest';
import { FORCE_VALUES, valueOf } from '../../demo/force-balance/forceValues';
import { PieceType, PieceColor } from '../../logic/pieces';

describe('forceValues — значения по ТЗ', () => {
  it('Кнехт = 1', () => {
    expect(FORCE_VALUES[PieceType.KNEKHT]).toBe(1);
  });
  it('Король = 1.5', () => {
    expect(FORCE_VALUES[PieceType.KING]).toBe(1.5);
  });
  it('Принц = 1.5', () => {
    expect(FORCE_VALUES[PieceType.PRINCE]).toBe(1.5);
  });
  it('Вер Кнехт = 1.5', () => {
    expect(FORCE_VALUES[PieceType.VER_KNEKHT]).toBe(1.5);
  });
  it('Риттер = 2', () => {
    expect(FORCE_VALUES[PieceType.RITTER]).toBe(2);
  });
  it('Коннет = 3', () => {
    expect(FORCE_VALUES[PieceType.KONNET]).toBe(3);
  });
  it('Разведчик = 0 (исключён из DEMO, глава 5 ТЗ)', () => {
    expect(FORCE_VALUES[PieceType.SCOUT]).toBe(0);
  });

  it('valueOf не зависит от цвета', () => {
    const w = { type: PieceType.RITTER, color: PieceColor.WHITE };
    const b = { type: PieceType.RITTER, color: PieceColor.BLACK };
    expect(valueOf(w)).toBe(2);
    expect(valueOf(b)).toBe(2);
  });

  it('сумма сил одной стороны в начальной позиции = 19.5 (sanity)', () => {
    // 1 King(1.5) + 1 Konnet(3) + 2 Prince(1.5) + 2 Ritter(2)
    // + 2 Scout(0) + 8 Knekht(1) = 1.5 + 3 + 3 + 4 + 0 + 8 = 19.5
    const army =
      FORCE_VALUES[PieceType.KING] +
      FORCE_VALUES[PieceType.KONNET] +
      2 * FORCE_VALUES[PieceType.PRINCE] +
      2 * FORCE_VALUES[PieceType.RITTER] +
      2 * FORCE_VALUES[PieceType.SCOUT] +
      8 * FORCE_VALUES[PieceType.KNEKHT];
    expect(army).toBe(19.5);
  });
});
