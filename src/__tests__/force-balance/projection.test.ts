import { describe, it, expect } from 'vitest';
import { projectForces, sumForce } from '../../demo/force-balance/forceProjection';
import {
  BoardState,
  Piece,
  PieceColor,
  PieceType,
  Square,
} from '../../logic/pieces';

const W = PieceColor.WHITE;
const B = PieceColor.BLACK;

function mk(type: PieceType, color: PieceColor): Piece {
  return { type, color };
}

function boardOf(entries: Array<[Square, Piece]>): BoardState {
  return new Map(entries);
}

/** Все клетки, на которых у указанной стороны есть хотя бы один вклад. */
function coveredBy(board: BoardState, side: 'white' | 'black'): Set<Square> {
  const p = projectForces(board);
  const result = new Set<Square>();
  p.forEach((entry, sq) => {
    if (entry[side].length > 0) result.add(sq);
  });
  return result;
}

describe('projectForces — структурные инварианты', () => {
  it('возвращает Map ровно из 64 entries', () => {
    expect(projectForces(new Map()).size).toBe(64);
  });

  it('пустая доска: каждая клетка имеет пустые white/black массивы', () => {
    const p = projectForces(new Map());
    p.forEach((entry) => {
      expect(entry.white).toEqual([]);
      expect(entry.black).toEqual([]);
    });
  });
});

describe('самопокрытие — универсальное', () => {
  it.each([
    PieceType.KING, PieceType.KONNET, PieceType.PRINCE, PieceType.RITTER,
    PieceType.KNEKHT, PieceType.VER_KNEKHT, PieceType.SCOUT,
  ])('фигура %s покрывает свою клетку', (type) => {
    const p = projectForces(boardOf([['e4', mk(type, W)]]));
    expect(p.get('e4')!.white).toHaveLength(1);
    expect(p.get('e4')!.white[0].piece.type).toBe(type);
  });
});

describe('King', () => {
  it('e4: ровно 9 клеток (e4 + 8 соседних)', () => {
    const cov = coveredBy(boardOf([['e4', mk(PieceType.KING, W)]]), 'white');
    expect(cov).toEqual(new Set([
      'e4',                                   // self
      'd3','d4','d5', 'e3','e5', 'f3','f4','f5',
    ]));
  });

  it('a1 (угол): 4 клетки', () => {
    const cov = coveredBy(boardOf([['a1', mk(PieceType.KING, W)]]), 'white');
    expect(cov).toEqual(new Set(['a1', 'a2', 'b1', 'b2']));
  });

  it('h8 (противоположный угол): 4 клетки', () => {
    const cov = coveredBy(boardOf([['h8', mk(PieceType.KING, B)]]), 'black');
    expect(cov).toEqual(new Set(['h8', 'g7', 'g8', 'h7']));
  });
});

describe('Knekht — 4 ortho + self, без диагоналей и без 2-forward в проекции', () => {
  it('белый Knekht e4: 5 клеток, e6 НЕ покрыт', () => {
    const cov = coveredBy(boardOf([['e4', mk(PieceType.KNEKHT, W)]]), 'white');
    expect(cov).toEqual(new Set(['e4', 'd4', 'f4', 'e3', 'e5']));
    expect(cov.has('e6')).toBe(false); // 2-forward — это ход, не сила
    expect(cov.has('d5')).toBe(false); // диагоналей нет
    expect(cov.has('f5')).toBe(false);
  });

  it('белый Knekht e2: 5 клеток, e4 НЕ покрыт', () => {
    const cov = coveredBy(boardOf([['e2', mk(PieceType.KNEKHT, W)]]), 'white');
    expect(cov).toEqual(new Set(['e2', 'd2', 'f2', 'e1', 'e3']));
    expect(cov.has('e4')).toBe(false);
  });

  it('чёрный Knekht e7: 5 клеток, e5 НЕ покрыт', () => {
    const cov = coveredBy(boardOf([['e7', mk(PieceType.KNEKHT, B)]]), 'black');
    expect(cov).toEqual(new Set(['e7', 'd7', 'f7', 'e6', 'e8']));
    expect(cov.has('e5')).toBe(false);
  });

  it('Vee Knekht ведёт себя так же как Knekht (4 ortho + self)', () => {
    const cov = coveredBy(boardOf([['e4', mk(PieceType.VER_KNEKHT, W)]]), 'white');
    expect(cov).toEqual(new Set(['e4', 'd4', 'f4', 'e3', 'e5']));
  });
});

describe('Ritter — 1-2 ortho с прыжком, без диагоналей', () => {
  it('a1 пустая доска: a1, a2, a3, b1, c1', () => {
    const cov = coveredBy(boardOf([['a1', mk(PieceType.RITTER, W)]]), 'white');
    expect(cov).toEqual(new Set(['a1', 'a2', 'a3', 'b1', 'c1']));
  });

  it('a1 + своя на a2 (jump=true): a3 ВСЁ ЕЩЁ покрыт', () => {
    const cov = coveredBy(boardOf([
      ['a1', mk(PieceType.RITTER, W)],
      ['a2', mk(PieceType.KNEKHT, W)],
    ]), 'white');
    expect(cov.has('a3')).toBe(true);
    expect(cov.has('a2')).toBe(true);
  });

  it('a1 + враг на a2 (jump=true): a3 ВСЁ ЕЩЁ покрыт', () => {
    const cov = coveredBy(boardOf([
      ['a1', mk(PieceType.RITTER, W)],
      ['a2', mk(PieceType.KNEKHT, B)],
    ]), 'white');
    expect(cov.has('a3')).toBe(true);
    expect(cov.has('a2')).toBe(true);
  });

  it('e4: ровно 9 клеток (4 ortho × maxLen=2 + self), диагоналей нет', () => {
    const cov = coveredBy(boardOf([['e4', mk(PieceType.RITTER, W)]]), 'white');
    expect(cov).toEqual(new Set([
      'e4',                       // self
      'e3', 'e2',                 // вниз
      'e5', 'e6',                 // вверх
      'd4', 'c4',                 // влево
      'f4', 'g4',                 // вправо
    ]));
    expect(cov.has('d5')).toBe(false);
    expect(cov.has('f3')).toBe(false);
  });

  it('a1 maxLen=2: a4 НЕ покрыт', () => {
    const cov = coveredBy(boardOf([['a1', mk(PieceType.RITTER, W)]]), 'white');
    expect(cov.has('a4')).toBe(false);
    expect(cov.has('d1')).toBe(false);
  });
});

describe('Konnet — 1-2 ortho с прыжком + 1-3 диагональ без прыжка', () => {
  it('e4 пустая доска: 21 клетка', () => {
    const cov = coveredBy(boardOf([['e4', mk(PieceType.KONNET, W)]]), 'white');
    expect(cov.size).toBe(21);
    // self + 2*4 ortho + 3*4 diag = 1 + 8 + 12 = 21
  });

  it('e4 + враг на d5 (диагональ NW, jump=false): d5 покрыт, c6 — нет', () => {
    const cov = coveredBy(boardOf([
      ['e4', mk(PieceType.KONNET, W)],
      ['d5', mk(PieceType.KNEKHT, B)],
    ]), 'white');
    expect(cov.has('d5')).toBe(true);
    expect(cov.has('c6')).toBe(false);
    expect(cov.has('b7')).toBe(false);
  });

  it('e4 + своя на d5 (диагональ NW, jump=false): d5 покрыт, c6 — нет', () => {
    const cov = coveredBy(boardOf([
      ['e4', mk(PieceType.KONNET, W)],
      ['d5', mk(PieceType.KNEKHT, W)],
    ]), 'white');
    expect(cov.has('d5')).toBe(true);
    expect(cov.has('c6')).toBe(false);
  });

  it('e4 + враг на e6 (ортогональ N, jump=true, maxLen=2): e6 покрыт, e7 — нет (по дальности)', () => {
    const cov = coveredBy(boardOf([
      ['e4', mk(PieceType.KONNET, W)],
      ['e6', mk(PieceType.KNEKHT, B)],
    ]), 'white');
    expect(cov.has('e5')).toBe(true);
    expect(cov.has('e6')).toBe(true);
    expect(cov.has('e7')).toBe(false);  // maxLen=2 ограничивает
  });

  it('e4 + своя на e5 (ортогональ N, jump=true): e5 и e6 покрыты', () => {
    const cov = coveredBy(boardOf([
      ['e4', mk(PieceType.KONNET, W)],
      ['e5', mk(PieceType.RITTER, W)],
    ]), 'white');
    expect(cov.has('e5')).toBe(true);
    expect(cov.has('e6')).toBe(true);
  });
});

describe('Prince — 1 ortho step + 1-3 диагональ без прыжка', () => {
  it('e4 пустая доска: 16 клеток (self + 4 ortho + 3*4 diag)', () => {
    const cov = coveredBy(boardOf([['e4', mk(PieceType.PRINCE, W)]]), 'white');
    expect(cov.size).toBe(17); // self + 4 ortho + 12 diag = 17
    // sanity: ортогональ = только 1 шаг
    expect(cov.has('d4')).toBe(true); expect(cov.has('c4')).toBe(false);
    expect(cov.has('e5')).toBe(true); expect(cov.has('e6')).toBe(false);
    // sanity: диагональ = до 3 шагов
    expect(cov.has('d5')).toBe(true);
    expect(cov.has('c6')).toBe(true);
    expect(cov.has('b7')).toBe(true);
    expect(cov.has('a8')).toBe(false);  // 4 шага — за maxLen
  });

  it('e4 + враг на c6 (диагональ NW, jump=false): c6 покрыт, b7 — нет', () => {
    const cov = coveredBy(boardOf([
      ['e4', mk(PieceType.PRINCE, W)],
      ['c6', mk(PieceType.KNEKHT, B)],
    ]), 'white');
    expect(cov.has('d5')).toBe(true);
    expect(cov.has('c6')).toBe(true);
    expect(cov.has('b7')).toBe(false);
  });
});

describe('off-board: вклады за пределами доски не появляются', () => {
  it('Konnet a1: за пределами доски ничего не покрыто', () => {
    const p = projectForces(boardOf([['a1', mk(PieceType.KONNET, W)]]));
    // невидимые «клетки» отсутствуют в Map (Map содержит только реальные 64),
    // проверяем явно несколько клеток на доске, прилегающих к краю:
    expect(p.get('a1')!.white).toHaveLength(1); // self
    expect(p.get('b2')!.white.length).toBeGreaterThan(0);
    expect(p.size).toBe(64);
  });
});

describe('агрегация — несколько фигур на одну клетку', () => {
  it('два белых Кнехта d3+f3 бьют e3 → 2 вклада, sumForce=2', () => {
    const p = projectForces(boardOf([
      ['d3', mk(PieceType.KNEKHT, W)],
      ['f3', mk(PieceType.KNEKHT, W)],
    ]));
    expect(p.get('e3')!.white).toHaveLength(2);
    expect(sumForce(p.get('e3')!.white)).toBe(2);
  });

  it('белая и чёрная фигуры на одной клетке учитываются раздельно', () => {
    const p = projectForces(boardOf([
      ['e2', mk(PieceType.KING, W)],
      ['e6', mk(PieceType.KING, B)],
    ]));
    // e3, e4, e5 в зоне обоих? e3 — только белого (King e2 покрывает e3),
    // e5 — только чёрного. Проверим e3 и e5.
    expect(p.get('e3')!.white).toHaveLength(1);
    expect(p.get('e3')!.black).toHaveLength(0);
    expect(p.get('e5')!.white).toHaveLength(0);
    expect(p.get('e5')!.black).toHaveLength(1);
  });

  it('сумма сил при смешанной атаке: King(1.5) + Ritter(2) бьют e4 → 3.5', () => {
    const p = projectForces(boardOf([
      ['e3', mk(PieceType.KING, W)],   // King e3 покрывает e4
      ['e6', mk(PieceType.RITTER, W)], // Ritter e6 покрывает e4 (2 ortho вниз)
    ]));
    expect(sumForce(p.get('e4')!.white)).toBe(3.5);
  });
});

describe('Scout — нулевой вклад', () => {
  it('Scout e4 — самопокрытие есть, но sumForce = 0', () => {
    const p = projectForces(boardOf([['e4', mk(PieceType.SCOUT, W)]]));
    expect(p.get('e4')!.white).toHaveLength(1);
    expect(sumForce(p.get('e4')!.white)).toBe(0);
  });

  it('Scout не пробивает соседних клеток (moveSet пустой)', () => {
    const p = projectForces(boardOf([['e4', mk(PieceType.SCOUT, W)]]));
    expect(p.get('d4')!.white).toHaveLength(0);
    expect(p.get('e5')!.white).toHaveLength(0);
  });
});

describe('Contribution — содержит точные данные источника', () => {
  it('contribution.from = клетка фигуры, .piece = сама фигура', () => {
    const piece = mk(PieceType.KNEKHT, W);
    const p = projectForces(boardOf([['e4', piece]]));
    const contrib = p.get('e5')!.white[0];
    expect(contrib.from).toBe('e4');
    expect(contrib.piece).toBe(piece);
    expect(contrib.piece.type).toBe(PieceType.KNEKHT);
    expect(contrib.piece.color).toBe(W);
  });
});
