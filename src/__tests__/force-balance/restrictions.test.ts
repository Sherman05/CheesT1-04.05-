import { describe, it, expect } from 'vitest';
import { checkPlacement } from '../../demo/force-balance/restrictions';
import {
  BoardState, Piece, PieceColor, PieceType,
} from '../../logic/pieces';

const W = PieceColor.WHITE;
const B = PieceColor.BLACK;
const { KING, KONNET, PRINCE, RITTER, KNEKHT, VER_KNEKHT, SCOUT } = PieceType;

const mk = (type: PieceType, color: PieceColor): Piece => ({ type, color });
const empty: BoardState = new Map();

describe('checkPlacement — Кнехт ranges', () => {
  it('W Кн на a1 (ряд 1) — разрешено', () => {
    const r = checkPlacement(mk(KNEKHT, W), 'a1', empty);
    expect(r.allowed).toBe(true);
  });

  it('W Кн на a5 (ряд 5) — разрешено', () => {
    const r = checkPlacement(mk(KNEKHT, W), 'a5', empty);
    expect(r.allowed).toBe(true);
  });

  it('W Кн на a6 (ряд 6) — отказ (правило промоции)', () => {
    const r = checkPlacement(mk(KNEKHT, W), 'a6', empty);
    expect(r.allowed).toBe(false);
    expect(r.reason).toMatch(/ряды 6-8/);
  });

  it('W Кн на a8 (ряд 8) — отказ', () => {
    const r = checkPlacement(mk(KNEKHT, W), 'a8', empty);
    expect(r.allowed).toBe(false);
  });

  it('B Кн на a3 (ряд 3) — отказ', () => {
    const r = checkPlacement(mk(KNEKHT, B), 'a3', empty);
    expect(r.allowed).toBe(false);
    expect(r.reason).toMatch(/ряды 1-3/);
  });

  it('B Кн на a4 (ряд 4) — разрешено', () => {
    const r = checkPlacement(mk(KNEKHT, B), 'a4', empty);
    expect(r.allowed).toBe(true);
  });
});

describe('checkPlacement — нероялы и замки', () => {
  it('Риттер на c1 (замок) — отказ', () => {
    const r = checkPlacement(mk(RITTER, W), 'c1', empty);
    expect(r.allowed).toBe(false);
    expect(r.reason).toMatch(/замк/);
  });

  it('Вер Кнехт на e8 (замок) — отказ (палитра не моделирует промоцию)', () => {
    const r = checkPlacement(mk(VER_KNEKHT, W), 'e8', empty);
    expect(r.allowed).toBe(false);
    expect(r.reason).toMatch(/замк/);
  });

  it('Scout на d8 (замок) — отказ (некоролевская)', () => {
    const r = checkPlacement(mk(SCOUT, W), 'd8', empty);
    expect(r.allowed).toBe(false);
  });

  it('Кнехт на f1 (замок, ряд 1) — отказ по castle-rule (не по rank, для W ряд 1 разрешён)', () => {
    const r = checkPlacement(mk(KNEKHT, W), 'f1', empty);
    expect(r.allowed).toBe(false);
    // Reason — про замок, не про ряды 6-8 (W Кн на ряд 1 по rank-правилу разрешён).
    expect(r.reason).toMatch(/замк/);
  });
});

describe('checkPlacement — рoялы и замки', () => {
  it('Король на c1 (свой замок) — разрешено', () => {
    expect(checkPlacement(mk(KING, W), 'c1', empty).allowed).toBe(true);
  });

  it('Принц на d8 (вражеский замок) — разрешено', () => {
    expect(checkPlacement(mk(PRINCE, W), 'd8', empty).allowed).toBe(true);
  });

  it('Коннет на e1 — разрешено', () => {
    expect(checkPlacement(mk(KONNET, W), 'e1', empty).allowed).toBe(true);
  });
});

describe('checkPlacement — Вер Кнехт без rank-restriction', () => {
  it('W ВК на a8 (некастл-крайняя) — разрешено (нет rank-запрета для ВК)', () => {
    const r = checkPlacement(mk(VER_KNEKHT, W), 'a8', empty);
    expect(r.allowed).toBe(true);
  });

  it('B ВК на a1 (некастл-крайняя) — разрешено', () => {
    const r = checkPlacement(mk(VER_KNEKHT, B), 'a1', empty);
    expect(r.allowed).toBe(true);
  });
});

describe('checkPlacement — занятая клетка', () => {
  it('размещение на занятой клетке — разрешено (произойдёт замена)', () => {
    const board: BoardState = new Map([['e4', mk(KNEKHT, B)]]);
    const r = checkPlacement(mk(PRINCE, W), 'e4', board);
    expect(r.allowed).toBe(true);
  });
});
