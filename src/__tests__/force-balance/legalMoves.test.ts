import { describe, it, expect } from 'vitest';
import { getLegalMoves } from '../../demo/force-balance/legalMoves';
import {
  BoardState, Piece, PieceColor, PieceType, Square,
} from '../../logic/pieces';

const W = PieceColor.WHITE;
const B = PieceColor.BLACK;
const { KING, KONNET, PRINCE, RITTER, KNEKHT, VER_KNEKHT, SCOUT } = PieceType;

const mk = (type: PieceType, color: PieceColor): Piece => ({ type, color });
const boardOf = (entries: Array<[Square, Piece]>): BoardState => new Map(entries);

describe('getLegalMoves — Кнехт', () => {
  it('W Кн e2: 3 ortho + 2-forward; e1 ИСКЛЮЧЁН т.к. e1 — клетка замка (Кн запрещён)', () => {
    const moves = getLegalMoves(mk(KNEKHT, W), 'e2', boardOf([['e2', mk(KNEKHT, W)]]));
    expect(moves).toEqual(new Set(['e3', 'd2', 'f2', 'e4']));
    expect(moves.has('e1')).toBe(false); // e1 — castle, Кн нельзя
  });

  it('W Кн a2: 4 ortho (a1 НЕ замок, разрешено) + 2-forward a4', () => {
    const moves = getLegalMoves(mk(KNEKHT, W), 'a2', boardOf([['a2', mk(KNEKHT, W)]]));
    expect(moves).toEqual(new Set(['a1', 'a3', 'b2', 'a4']));
  });

  it('W Кн e5 (вне своей половины): 2-forward отсутствует, только 4 соседних', () => {
    const moves = getLegalMoves(mk(KNEKHT, W), 'e5', boardOf([['e5', mk(KNEKHT, W)]]));
    expect(moves).toEqual(new Set(['e4', 'e6', 'd5', 'f5']));
    expect(moves.has('e7')).toBe(false);
  });

  it('W Кн e2, на e3 чужая фигура: 2-forward (e4) запрещён — промежуточная занята', () => {
    const moves = getLegalMoves(mk(KNEKHT, W), 'e2', boardOf([
      ['e2', mk(KNEKHT, W)],
      ['e3', mk(KNEKHT, B)],
    ]));
    // e3 — взятие (легально), e4 — нет (промежуточная занята)
    expect(moves.has('e3')).toBe(true);
    expect(moves.has('e4')).toBe(false);
  });

  it('W Кн e2, своя на e3: 2-forward тоже запрещён (промежуточная занята своей)', () => {
    const moves = getLegalMoves(mk(KNEKHT, W), 'e2', boardOf([
      ['e2', mk(KNEKHT, W)],
      ['e3', mk(KNEKHT, W)],
    ]));
    expect(moves.has('e3')).toBe(false); // своя — нельзя
    expect(moves.has('e4')).toBe(false); // путь блокирован
  });

  it('W Кн на c2 — НЕ может пойти на c1 (замок), хотя c1 ortho-сосед', () => {
    const moves = getLegalMoves(mk(KNEKHT, W), 'c2', boardOf([['c2', mk(KNEKHT, W)]]));
    expect(moves.has('c1')).toBe(false); // замок запрещён
    expect(moves.has('c3')).toBe(true);
    expect(moves.has('b2')).toBe(true);
    expect(moves.has('d2')).toBe(true);
  });

  it('B Кн e7: 3 ortho + 2-forward вниз; e8 ИСКЛЮЧЁН т.к. e8 — клетка замка', () => {
    const moves = getLegalMoves(mk(KNEKHT, B), 'e7', boardOf([['e7', mk(KNEKHT, B)]]));
    expect(moves).toEqual(new Set(['e6', 'd7', 'f7', 'e5']));
    expect(moves.has('e8')).toBe(false); // e8 — castle, Кн нельзя
  });
});

describe('getLegalMoves — Вер Кнехт', () => {
  it('W ВК c7 → c8 (замок противника на крайней горизонтали): РАЗРЕШЕНО, если c8 свободно', () => {
    const moves = getLegalMoves(mk(VER_KNEKHT, W), 'c7', boardOf([['c7', mk(VER_KNEKHT, W)]]));
    expect(moves.has('c8')).toBe(true); // VK exception: enemy back rank castle, free
  });

  it('W ВК c7 → c8: ЗАПРЕЩЕНО, если c8 занято (даже врагом)', () => {
    const moves = getLegalMoves(mk(VER_KNEKHT, W), 'c7', boardOf([
      ['c7', mk(VER_KNEKHT, W)],
      ['c8', mk(KNEKHT, B)],
    ]));
    expect(moves.has('c8')).toBe(false); // exception только для свободной клетки
  });

  it('W ВК c2 → c1 (свой замок, ход назад): ЗАПРЕЩЕНО', () => {
    const moves = getLegalMoves(mk(VER_KNEKHT, W), 'c2', boardOf([['c2', mk(VER_KNEKHT, W)]]));
    expect(moves.has('c1')).toBe(false); // свой замок — никогда
  });

  it('W ВК a7 → a8 (некастл-клетка крайней горизонтали): РАЗРЕШЕНО без условий замка', () => {
    const moves = getLegalMoves(mk(VER_KNEKHT, W), 'a7', boardOf([['a7', mk(VER_KNEKHT, W)]]));
    expect(moves.has('a8')).toBe(true);
  });
});

describe('getLegalMoves — Король', () => {
  it('Король e4: ровно 8 соседних', () => {
    const moves = getLegalMoves(mk(KING, W), 'e4', boardOf([['e4', mk(KING, W)]]));
    expect(moves).toEqual(new Set([
      'd3', 'd4', 'd5', 'e3', 'e5', 'f3', 'f4', 'f5',
    ]));
  });

  it('Король МОЖЕТ ходить на свой замок (роял)', () => {
    const moves = getLegalMoves(mk(KING, W), 'd2', boardOf([['d2', mk(KING, W)]]));
    expect(moves.has('d1')).toBe(true); // d1 — белый замок, Король разрешён
  });
});

describe('getLegalMoves — Принц', () => {
  it('Принц e4 на пустой доске: 4 ortho + 12 диагональных (1-3 без прыжка)', () => {
    const moves = getLegalMoves(mk(PRINCE, W), 'e4', boardOf([['e4', mk(PRINCE, W)]]));
    expect(moves.size).toBe(4 + 12);
    // sanity diagonals
    expect(moves.has('d5')).toBe(true);
    expect(moves.has('c6')).toBe(true);
    expect(moves.has('b7')).toBe(true);
    expect(moves.has('a8')).toBe(false); // 4 шага — за maxLen
  });

  it('Принц e4, враг на c6: c6 в legal (взятие), b7 — нет (jump=false)', () => {
    const moves = getLegalMoves(mk(PRINCE, W), 'e4', boardOf([
      ['e4', mk(PRINCE, W)],
      ['c6', mk(KNEKHT, B)],
    ]));
    expect(moves.has('d5')).toBe(true);
    expect(moves.has('c6')).toBe(true);
    expect(moves.has('b7')).toBe(false);
  });

  it('Принц e4, своя на d5: d5 — нет (своя), c6 — нет (блок дальше)', () => {
    const moves = getLegalMoves(mk(PRINCE, W), 'e4', boardOf([
      ['e4', mk(PRINCE, W)],
      ['d5', mk(KNEKHT, W)],
    ]));
    expect(moves.has('d5')).toBe(false);
    expect(moves.has('c6')).toBe(false);
  });
});

describe('getLegalMoves — Риттер', () => {
  it('Риттер a1 пустая доска: 4 ortho × maxLen=2 — но c1 (замок) исключён', () => {
    const moves = getLegalMoves(mk(RITTER, W), 'a1', boardOf([['a1', mk(RITTER, W)]]));
    // Геометрически: a2, a3, b1, c1. Но c1 — замок, для Риттера запрещён.
    expect(moves).toEqual(new Set(['a2', 'a3', 'b1']));
    expect(moves.has('c1')).toBe(false);
  });

  it('Риттер a1, своя на a2 (jump=true): a3 ВСЁ ЕЩЁ доступен', () => {
    const moves = getLegalMoves(mk(RITTER, W), 'a1', boardOf([
      ['a1', mk(RITTER, W)],
      ['a2', mk(KNEKHT, W)],
    ]));
    expect(moves.has('a2')).toBe(false); // своя
    expect(moves.has('a3')).toBe(true);  // jump через свою
    expect(moves.has('b1')).toBe(true);
  });

  it('Риттер e4 не может пойти на e8 (за дальностью maxLen=2)', () => {
    const moves = getLegalMoves(mk(RITTER, W), 'e4', boardOf([['e4', mk(RITTER, W)]]));
    expect(moves.has('e8')).toBe(false);
    expect(moves.has('e6')).toBe(true);
  });
});

describe('getLegalMoves — Коннет', () => {
  it('Коннет e4 пустая доска: 8 ortho (через jump×2) + 12 diag (1-3 без прыжка) = 20 (e4 не входит)', () => {
    const moves = getLegalMoves(mk(KONNET, W), 'e4', boardOf([['e4', mk(KONNET, W)]]));
    // 4 направления × 2 шага ortho = 8; 4 направления × 3 шага diag = 12. Всего 20.
    expect(moves.size).toBe(20);
  });

  it('Коннет e4 МОЖЕТ ходить на свой замок (роял)', () => {
    // Коннет e4 диагональ NE: f5, g6, h7. Запада: d5, c6, b7, a8. И т.д.
    // Возьмём пример: Konnet d2 → d1 (свой замок, рoял допущен).
    const moves = getLegalMoves(mk(KONNET, W), 'd2', boardOf([['d2', mk(KONNET, W)]]));
    expect(moves.has('d1')).toBe(true); // ortho 1 шаг, замок, роял разрешён
  });
});

describe('getLegalMoves — Scout', () => {
  it('Scout: пустое множество (нет moveSet, превращение не моделируем)', () => {
    const moves = getLegalMoves(mk(SCOUT, W), 'e4', boardOf([['e4', mk(SCOUT, W)]]));
    expect(moves.size).toBe(0);
  });
});

describe('getLegalMoves — общие проверки', () => {
  it('возвращаемое множество не содержит исходную клетку from', () => {
    const moves = getLegalMoves(mk(KING, W), 'e4', boardOf([['e4', mk(KING, W)]]));
    expect(moves.has('e4')).toBe(false);
  });

  it('фигура не выходит за границы доски', () => {
    const moves = getLegalMoves(mk(KING, W), 'a1', boardOf([['a1', mk(KING, W)]]));
    expect(moves).toEqual(new Set(['a2', 'b1', 'b2']));
  });
});
