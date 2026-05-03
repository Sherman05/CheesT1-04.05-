import { describe, it, expect } from 'vitest';
import { isRoyal } from '../../demo/force-balance/royalty';
import { PieceType, PieceColor } from '../../logic/pieces';

describe('royalty — классификация фигур', () => {
  const W = PieceColor.WHITE;
  const B = PieceColor.BLACK;

  it('Король — королевская', () => {
    expect(isRoyal({ type: PieceType.KING, color: W })).toBe(true);
  });
  it('Принц — королевская', () => {
    expect(isRoyal({ type: PieceType.PRINCE, color: W })).toBe(true);
  });
  it('Коннет — королевская', () => {
    expect(isRoyal({ type: PieceType.KONNET, color: W })).toBe(true);
  });
  it('Кнехт — НЕ королевская', () => {
    expect(isRoyal({ type: PieceType.KNEKHT, color: W })).toBe(false);
  });
  it('Вер Кнехт — НЕ королевская', () => {
    expect(isRoyal({ type: PieceType.VER_KNEKHT, color: W })).toBe(false);
  });
  it('Риттер — НЕ королевская', () => {
    expect(isRoyal({ type: PieceType.RITTER, color: W })).toBe(false);
  });
  it('Разведчик — НЕ королевская', () => {
    expect(isRoyal({ type: PieceType.SCOUT, color: W })).toBe(false);
  });

  it('цвет не влияет на классификацию', () => {
    expect(isRoyal({ type: PieceType.KING, color: B })).toBe(true);
    expect(isRoyal({ type: PieceType.RITTER, color: B })).toBe(false);
  });
});
