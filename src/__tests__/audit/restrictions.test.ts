import { describe, it, expect } from 'vitest';
import { BoardState, PieceType, PieceColor } from '../../logic/pieces';
import { checkPlacement } from '../../demo/force-balance/restrictions';

// План: audit/audit-plan-phase2.md §11.

const W_KNEKHT = { type: PieceType.KNEKHT, color: PieceColor.WHITE };
const B_KNEKHT = { type: PieceType.KNEKHT, color: PieceColor.BLACK };
const W_VK = { type: PieceType.VER_KNEKHT, color: PieceColor.WHITE };
const W_KING = { type: PieceType.KING, color: PieceColor.WHITE };
const W_PRINCE = { type: PieceType.PRINCE, color: PieceColor.WHITE };
const W_KONNET = { type: PieceType.KONNET, color: PieceColor.WHITE };
const W_RITTER = { type: PieceType.RITTER, color: PieceColor.WHITE };

const EMPTY: BoardState = new Map();

describe('audit / §11 checkPlacement', () => {
  it('PL-N1: W Knekht на ряды 6, 7, 8 — отказ для всех', () => {
    for (const sq of ['a6', 'e7', 'h8'] as const) {
      const r = checkPlacement(W_KNEKHT, sq, EMPTY);
      expect(r.allowed, `W Knekht@${sq}`).toBe(false);
      expect(r.reason).toMatch(/ряд|6-8|промоци/i);
    }
  });

  it('PL-N2: B Knekht на ряды 1, 2, 3 — отказ для всех', () => {
    for (const sq of ['a3', 'e2', 'h1'] as const) {
      const r = checkPlacement(B_KNEKHT, sq, EMPTY);
      expect(r.allowed, `B Knekht@${sq}`).toBe(false);
      expect(r.reason).toMatch(/ряд|1-3|промоци/i);
    }
  });

  it('PL-P1: W Knekht на ряд 5 (e5) — разрешено (пограничный)', () => {
    const r = checkPlacement(W_KNEKHT, 'e5', EMPTY);
    expect(r.allowed).toBe(true);
  });

  it('PL-P2: B Knekht на ряд 4 (e4) — разрешено (пограничный, симметричный)', () => {
    const r = checkPlacement(B_KNEKHT, 'e4', EMPTY);
    expect(r.allowed).toBe(true);
  });

  it('PL-N3: Нероялы (Knekht, VK, Ritter) на c1 — отказ для всех трёх', () => {
    for (const piece of [W_KNEKHT, W_VK, W_RITTER]) {
      const r = checkPlacement(piece, 'c1', EMPTY);
      expect(r.allowed, `${piece.type}@c1`).toBe(false);
      expect(r.reason).toMatch(/замок|королевск/i);
    }
  });

  it('PL-P3: Роялы (King, Prince, Konnet) на c1 — разрешено для всех трёх', () => {
    for (const piece of [W_KING, W_PRINCE, W_KONNET]) {
      const r = checkPlacement(piece, 'c1', EMPTY);
      expect(r.allowed, `${piece.type}@c1`).toBe(true);
    }
  });

  it('PL-P4: W VK на ряды 7 и 8 (НЕ замок) — разрешено (ВК без рядных запретов; запрещены только замки)', () => {
    // a7, b8, g8, h8 — все не замок (CASTLE_BLACK = c8/d8/e8/f8).
    for (const sq of ['a7', 'b8', 'g8', 'h8'] as const) {
      const r = checkPlacement(W_VK, sq, EMPTY);
      expect(r.allowed, `W VK@${sq}`).toBe(true);
    }
  });

  it('PL-P5: размещение на занятую клетку — разрешено (произойдёт замена)', () => {
    // На e4 уже стоит W King; пытаемся поставить туда же W King повторно.
    const occupied: BoardState = new Map();
    occupied.set('e4', W_KING);
    const r = checkPlacement(W_KING, 'e4', occupied);
    expect(r.allowed).toBe(true);

    // То же — другая фигура на занятую клетку.
    const r2 = checkPlacement(W_PRINCE, 'e4', occupied);
    expect(r2.allowed).toBe(true);
  });
});
