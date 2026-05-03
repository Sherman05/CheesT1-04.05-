import { describe, it, expect } from 'vitest';
import { canCapture } from '../../demo/force-balance/captureRule';
import {
  BoardState,
  Piece,
  PieceColor,
  PieceType,
  Square,
} from '../../logic/pieces';

const W = PieceColor.WHITE;
const B = PieceColor.BLACK;
const { KING, KONNET, PRINCE, RITTER, KNEKHT, SCOUT } = PieceType;

function mk(type: PieceType, color: PieceColor): Piece {
  return { type, color };
}

function boardOf(entries: Array<[Square, Piece]>): BoardState {
  return new Map(entries);
}

// ────────────────────────────────────────────────────────────────────────
// Структурный return shape
// ────────────────────────────────────────────────────────────────────────

describe('canCapture — форма результата', () => {
  it('возвращает объект с полями allowed/whiteForce/blackForce/reason', () => {
    const r = canCapture(new Map(), 'a1', 'b1');
    expect(r).toMatchObject({
      allowed: expect.any(Boolean),
      whiteForce: expect.any(Number),
      blackForce: expect.any(Number),
      reason: expect.any(String),
    });
  });
});

// ────────────────────────────────────────────────────────────────────────
// Ранние отказы (a/b/c)
// ────────────────────────────────────────────────────────────────────────

describe('ранние отказы', () => {
  it('источник пуст → "На исходной клетке нет фигуры"', () => {
    const r = canCapture(new Map(), 'a1', 'b2');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('На исходной клетке нет фигуры');
  });

  it('цель пуста → "На целевой клетке нет фигуры — взятие невозможно"', () => {
    const board = boardOf([['e4', mk(KING, W)]]);
    const r = canCapture(board, 'e4', 'e5');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('На целевой клетке нет фигуры — взятие невозможно');
  });

  it('своя фигура на цели → "Своих не бьём"', () => {
    const board = boardOf([
      ['a1', mk(KING, W)],
      ['a2', mk(KNEKHT, W)],
    ]);
    const r = canCapture(board, 'a1', 'a2');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('Своих не бьём');
  });

  it('from === to → "Своих не бьём" (фигура — своя для себя)', () => {
    const board = boardOf([['e4', mk(KING, W)]]);
    const r = canCapture(board, 'e4', 'e4');
    expect(r.reason).toBe('Своих не бьём');
  });
});

// ────────────────────────────────────────────────────────────────────────
// Достижимость (g)
// ────────────────────────────────────────────────────────────────────────

describe('фигура не достаёт до цели', () => {
  it('одинокий Король не достаёт до клетки на другом конце доски', () => {
    const board = boardOf([
      ['a1', mk(KING, W)],
      ['h8', mk(KNEKHT, B)],
    ]);
    const r = canCapture(board, 'a1', 'h8');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('Эта фигура не достаёт до целевой клетки');
  });

  it('фигура на from не достаёт, хотя ДРУГИЕ свои достают — отказ именно по from', () => {
    const board = boardOf([
      ['a1', mk(KNEKHT, W)],   // не достаёт e4
      ['d3', mk(KING, W)],     // достаёт e4
      ['e4', mk(KNEKHT, B)],
    ]);
    const r = canCapture(board, 'a1', 'e4');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('Эта фигура не достаёт до целевой клетки');
  });

  it('Scout как источник: не проецирует за свою клетку → "не достаёт" (особое взятие гл.5 в DEMO не моделируется)', () => {
    const board = boardOf([
      ['e4', mk(SCOUT, W)],
      ['e5', mk(KNEKHT, B)],
    ]);
    const r = canCapture(board, 'e4', 'e5');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('Эта фигура не достаёт до целевой клетки');
  });
});

// ────────────────────────────────────────────────────────────────────────
// Сравнение сил (f) — вне замка
// ────────────────────────────────────────────────────────────────────────

describe('сравнение сил вне замка', () => {
  it('перевес в силе → разрешено (Konnet 3 vs Knekht 1)', () => {
    const board = boardOf([
      ['e4', mk(KONNET, W)],
      ['e5', mk(KNEKHT, B)],
    ]);
    const r = canCapture(board, 'e4', 'e5');
    expect(r.allowed).toBe(true);
    expect(r.reason).toBe('Перевес в силе — взятие разрешено');
    expect(r.whiteForce).toBe(3);
    expect(r.blackForce).toBe(1);
  });

  it('силы равны → отказ "Силы равны — нет перевеса" (Knekht vs Knekht)', () => {
    const board = boardOf([
      ['d3', mk(KNEKHT, W)],
      ['e3', mk(KNEKHT, B)],
    ]);
    const r = canCapture(board, 'd3', 'e3');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('Силы равны — нет перевеса');
    expect(r.whiteForce).toBe(1);
    expect(r.blackForce).toBe(1);
  });

  it('защита превосходит → отказ "Защита превосходит атаку"', () => {
    // Белый Кнехт d3 атакует чёрного Кнехта на e3.
    // Чёрный Коннет e5 защищает e3 (ortho 2 down jump).
    // Белые: 1, чёрные: 1 (self) + 3 (Konnet) = 4.
    const board = boardOf([
      ['d3', mk(KNEKHT, W)],
      ['e3', mk(KNEKHT, B)],
      ['e5', mk(KONNET, B)],
    ]);
    const r = canCapture(board, 'd3', 'e3');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('Защита превосходит атаку');
    expect(r.whiteForce).toBe(1);
    expect(r.blackForce).toBe(4);
  });

  it('сложная атака: 2 Кнехта (d4,f4) + Риттер (e6) бьют чёрного Коннета на e4', () => {
    // White: Knekht d4 (ortho→e4: 1) + Knekht f4 (ortho→e4: 1) + Ritter e6 (ortho 2↓ jump: 2) = 4.
    // Black: Konnet e4 self = 3.
    const board = boardOf([
      ['d4', mk(KNEKHT, W)],
      ['f4', mk(KNEKHT, W)],
      ['e6', mk(RITTER, W)],
      ['e4', mk(KONNET, B)],
    ]);
    const r = canCapture(board, 'd4', 'e4');
    expect(r.allowed).toBe(true);
    expect(r.whiteForce).toBe(4);
    expect(r.blackForce).toBe(3);
  });
});

// ────────────────────────────────────────────────────────────────────────
// Взятие на замке — взаимодействие с castleRule
// ────────────────────────────────────────────────────────────────────────

describe('взятие на замке', () => {
  it('на замке С роял-эскортом: Риттер + Принц атакуют короля e8 → разрешено (3.5 > 1.5)', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e6', mk(RITTER, W)],
      ['d7', mk(PRINCE, W)],
    ]);
    const r = canCapture(board, 'e6', 'e8');
    expect(r.allowed).toBe(true);
    expect(r.whiteForce).toBe(3.5);
    expect(r.blackForce).toBe(1.5);
  });

  it('на замке БЕЗ роял-эскорта: одинокий Риттер атакует короля e8 → отказ "Защита превосходит" (НЕ "не достаёт")', () => {
    // Важно: Риттер РЕАЛЬНО проецирует на e8, поэтому "достаёт" даёт true.
    // Просто фильтр замков обнуляет его силу. Reason должен отражать причину
    // отказа в сравнении сил, а не в достижимости.
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e6', mk(RITTER, W)],
    ]);
    const r = canCapture(board, 'e6', 'e8');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('Защита превосходит атаку');
    expect(r.whiteForce).toBe(0);    // отфильтровано
    expect(r.blackForce).toBe(1.5);  // король сам себя защищает
  });

  it('на замке с НЕкоролевской целью: чёрный Риттер на e8, белый Риттер атакует — фильтр НЕ применяется', () => {
    // Без фильтра: white = 2, black = 2 (Риттер сам себя). Силы равны → отказ.
    const board = boardOf([
      ['e8', mk(RITTER, B)],
      ['e6', mk(RITTER, W)],
    ]);
    const r = canCapture(board, 'e6', 'e8');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('Силы равны — нет перевеса');
    expect(r.whiteForce).toBe(2);
    expect(r.blackForce).toBe(2);
  });

  it('на замке с роял-эскортом, но защита всё равно превосходит', () => {
    // Атака: Ritter e6 (2) + Prince d7 (1.5) = 3.5
    // Защита: King e8 (1.5) + black Konnet e7? Konnet e7 проецирует на e8 ortho? Да.
    // Подберём: чёрный Konnet на f7 — диагональ NE от f7 = g8/h... подожди, e8 от f7 = диагональ NW. Konnet diag maxLen=3 без прыжка. f7 → e8 = 1 диагональный шаг. Да.
    // Защита: 1.5 + 3 = 4.5 > 3.5.
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['f7', mk(KONNET, B)],
      ['e6', mk(RITTER, W)],
      ['d7', mk(PRINCE, W)],
    ]);
    const r = canCapture(board, 'e6', 'e8');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('Защита превосходит атаку');
    expect(r.whiteForce).toBe(3.5);
    expect(r.blackForce).toBe(4.5);
  });
});
