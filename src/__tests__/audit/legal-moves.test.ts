import { describe, it, expect } from 'vitest';
import { PieceType, PieceColor } from '../../logic/pieces';
import { getLegalMoves } from '../../demo/force-balance/legalMoves';
import { boardOf, singlePieceBoard } from './_helpers';

// План: audit/audit-plan-phase2.md §9 + §10.

const W_KNEKHT = { type: PieceType.KNEKHT, color: PieceColor.WHITE };
const B_KNEKHT = { type: PieceType.KNEKHT, color: PieceColor.BLACK };
const W_VK = { type: PieceType.VER_KNEKHT, color: PieceColor.WHITE };
const W_KING = { type: PieceType.KING, color: PieceColor.WHITE };
const W_RITTER = { type: PieceType.RITTER, color: PieceColor.WHITE };
const W_PRINCE = { type: PieceType.PRINCE, color: PieceColor.WHITE };
const W_KONNET = { type: PieceType.KONNET, color: PieceColor.WHITE };

describe('audit / §9 getLegalMoves — позитивные', () => {
  // Поправка к плану rev. 2: e1 — клетка замка (CASTLE_WHITE), Кнехт-нероял
  // ходить на e1 не может. Реализация Билдера это корректно ловит. Ожидаемое
  // множество — 3 ortho (без e1) + длинный ход.
  it('LM-P1: W Knekht@e2 — 3 ortho (e1 заблокирован замком) + длинный ход → {e3, d2, f2, e4}', () => {
    const legal = getLegalMoves(W_KNEKHT, 'e2', singlePieceBoard('e2', W_KNEKHT));
    expect(legal).toEqual(new Set(['e3', 'd2', 'f2', 'e4']));
    expect(legal.has('e1')).toBe(false); // явный негативный контроль
  });

  it('LM-P2: W Knekht@e5 (вне своей половины) — только 4 ortho, без длинного хода', () => {
    const legal = getLegalMoves(W_KNEKHT, 'e5', singlePieceBoard('e5', W_KNEKHT));
    expect(legal).toEqual(new Set(['e4', 'e6', 'd5', 'f5']));
  });

  it('LM-P3: King@e4 — 8 соседних клеток', () => {
    const legal = getLegalMoves(W_KING, 'e4', singlePieceBoard('e4', W_KING));
    expect(legal).toEqual(
      new Set(['d3', 'e3', 'f3', 'd4', 'f4', 'd5', 'e5', 'f5']),
    );
  });

  it('LM-P4: Prince@e4 + враг на f5 — f5 в ходах (взятие); g6/h7 НЕТ (диагональ остановлена)', () => {
    const board = boardOf(['e4', W_PRINCE], ['f5', B_KNEKHT]);
    const legal = getLegalMoves(W_PRINCE, 'e4', board);
    expect(legal.has('f5')).toBe(true);
    expect(legal.has('g6')).toBe(false);
    expect(legal.has('h7')).toBe(false);
  });

  it('LM-P5: Ritter@a1 + своя на a2 — {a3, b1}; a2 нельзя; c1 НЕТ (Riter — нероял на замке)', () => {
    const board = boardOf(['a1', W_RITTER], ['a2', W_KNEKHT]);
    const legal = getLegalMoves(W_RITTER, 'a1', board);
    expect(legal).toEqual(new Set(['a3', 'b1']));
    expect(legal.has('a2')).toBe(false);
    expect(legal.has('c1')).toBe(false);
  });

  it('LM-P6: Ritter@a1 пустая — {a2, a3, b1}; c1 НЕТ (замок)', () => {
    const legal = getLegalMoves(W_RITTER, 'a1', singlePieceBoard('a1', W_RITTER));
    expect(legal).toEqual(new Set(['a2', 'a3', 'b1']));
    expect(legal.has('c1')).toBe(false);
  });

  it('LM-P7: Konnet@e4 пустая — 20 клеток (8 ortho + 12 diag)', () => {
    const legal = getLegalMoves(W_KONNET, 'e4', singlePieceBoard('e4', W_KONNET));
    expect(legal.size).toBe(20);
    expect(legal).toEqual(
      new Set([
        // ortho 1-2
        'e5', 'e6', 'e3', 'e2', 'f4', 'g4', 'd4', 'c4',
        // diag 1-3
        'f5', 'g6', 'h7',
        'd5', 'c6', 'b7',
        'f3', 'g2', 'h1',
        'd3', 'c2', 'b1',
      ]),
    );
  });

  it('LM-P8: Konnet@e4 + враг на d5 — d5 в ходах (взятие); c6/b7 НЕТ', () => {
    const board = boardOf(['e4', W_KONNET], ['d5', B_KNEKHT]);
    const legal = getLegalMoves(W_KONNET, 'e4', board);
    expect(legal.has('d5')).toBe(true);
    expect(legal.has('c6')).toBe(false);
    expect(legal.has('b7')).toBe(false);
  });

  // Поправка к плану rev. 2: позиция «Prince@e1 → c1 в ходах» геометрически
  // некорректна — Принц имеет 1 ortho + диагонали, e1→c1 это 2 ortho W (вне
  // достижимости Принца). Демонстрирую правило «роял на замок разрешён» через
  // d1 и f1 — обе клетки замка, обе достижимы 1 ortho-шагом из e1.
  it('LM-P9: Prince@e1 пустая — d1 и f1 ВКЛЮЧЕНЫ (роял может на замок)', () => {
    const legal = getLegalMoves(W_PRINCE, 'e1', singlePieceBoard('e1', W_PRINCE));
    // Обе соседние клетки замка достижимы и разрешены.
    expect(legal.has('d1')).toBe(true);
    expect(legal.has('f1')).toBe(true);
    // Контрольный позитив для остальных ортогональных и диагональных ходов.
    expect(legal.has('e2')).toBe(true); // ortho N
    expect(legal.has('d2')).toBe(true); // diag NW
    expect(legal.has('f2')).toBe(true); // diag NE
  });

  it('LM-P10: W Knekht@d4, d5 свободна — d6 ВКЛЮЧЕНО (длинный ход проходит)', () => {
    const legal = getLegalMoves(W_KNEKHT, 'd4', singlePieceBoard('d4', W_KNEKHT));
    expect(legal.has('d6')).toBe(true);
    expect(legal).toEqual(new Set(['d3', 'd5', 'c4', 'e4', 'd6']));
  });

  it('LM-P11: W Knekht@d4 + блок на d5 — d6 НЕТ (длинный ход блокирован промежуточной)', () => {
    const board = boardOf(['d4', W_KNEKHT], ['d5', B_KNEKHT]);
    const legal = getLegalMoves(W_KNEKHT, 'd4', board);
    expect(legal.has('d6')).toBe(false);
    // Контроль: d5 теперь враг и доступен ortho-шагом.
    expect(legal.has('d5')).toBe(true);
  });

  // Поправка к плану rev. 2: e8 — клетка замка (CASTLE_BLACK), Кнехт-нероял
  // (даже чёрный к собственному замку) ходить туда не может. Аналогично LM-P1.
  it('LM-P12: B Knekht@e7 — 3 ortho (e8 заблокирован замком) + длинный ход «вперёд» → {e6, d7, f7, e5}', () => {
    const legal = getLegalMoves(B_KNEKHT, 'e7', singlePieceBoard('e7', B_KNEKHT));
    expect(legal).toEqual(new Set(['e6', 'd7', 'f7', 'e5']));
    expect(legal.has('e8')).toBe(false); // явный негативный контроль
  });

  it('LM-P13: W VK@c7, c8 свободна — c8 ВКЛЮЧЕНО (исключение ВК на крайнюю горизонталь противника)', () => {
    const legal = getLegalMoves(W_VK, 'c7', singlePieceBoard('c7', W_VK));
    expect(legal.has('c8')).toBe(true);
    // Контроль: остальные ortho-соседи доступны.
    expect(legal.has('c6')).toBe(true);
    expect(legal.has('b7')).toBe(true);
    expect(legal.has('d7')).toBe(true);
  });
});

describe('audit / §10 getLegalMoves — негативные', () => {
  it('LM-N1: W Knekht@c2 — c1 НЕТ (Кнехт-нероял на замке)', () => {
    const legal = getLegalMoves(W_KNEKHT, 'c2', singlePieceBoard('c2', W_KNEKHT));
    expect(legal.has('c1')).toBe(false);
    // Контроль: c2 в своей половине, длинный ход на c4 доступен.
    expect(legal.has('c4')).toBe(true);
  });

  it('LM-N2: W Knekht@d7 — d8 НЕТ (вражеский замок тоже запрещён)', () => {
    const legal = getLegalMoves(W_KNEKHT, 'd7', singlePieceBoard('d7', W_KNEKHT));
    expect(legal.has('d8')).toBe(false);
    // d7 не в своей половине — длинного хода нет; ortho соседи кроме d8.
    expect(legal).toEqual(new Set(['d6', 'c7', 'e7']));
  });

  it('LM-N3: W Ritter@b1 — c1 и d1 НЕТ (Риттер-нероял, замки запрещены)', () => {
    const legal = getLegalMoves(W_RITTER, 'b1', singlePieceBoard('b1', W_RITTER));
    expect(legal.has('c1')).toBe(false); // 1 ortho E, замок
    expect(legal.has('d1')).toBe(false); // 2 ortho E, замок
    // Доступные направления: W (a1) и N (b2, b3). c1/d1/e1/f1 заблокированы замком.
    expect(legal).toEqual(new Set(['a1', 'b2', 'b3']));
  });

  it('LM-N4: W VK@c2 — c1 НЕТ (свой замок, исключение работает только для крайней горизонтали ПРОТИВНИКА)', () => {
    const legal = getLegalMoves(W_VK, 'c2', singlePieceBoard('c2', W_VK));
    expect(legal.has('c1')).toBe(false);
    // Контроль: VK имеет ход и длинный ход вперёд (в свою половину).
    expect(legal.has('c3')).toBe(true);
    expect(legal.has('c4')).toBe(true); // длинный ход
  });

  it('LM-N5: W VK@c7 + враг на c8 — c8 НЕТ (исключение требует СВОБОДНОЙ целевой клетки)', () => {
    const board = boardOf(['c7', W_VK], ['c8', B_KNEKHT]);
    const legal = getLegalMoves(W_VK, 'c7', board);
    expect(legal.has('c8')).toBe(false);
    // Соседние ortho клетки кроме c8 — доступны.
    expect(legal.has('c6')).toBe(true);
    expect(legal.has('b7')).toBe(true);
    expect(legal.has('d7')).toBe(true);
  });

  it('LM-N6: King@e4 + своя на d4 — d4 НЕТ (нельзя на свою фигуру)', () => {
    const board = boardOf(['e4', W_KING], ['d4', W_KNEKHT]);
    const legal = getLegalMoves(W_KING, 'e4', board);
    expect(legal.has('d4')).toBe(false);
  });

  it('LM-N7: King@a1 — все возвращённые клетки соответствуют [a-h][1-8] (контроль API)', () => {
    const legal = getLegalMoves(W_KING, 'a1', singlePieceBoard('a1', W_KING));
    expect(legal).toEqual(new Set(['a2', 'b1', 'b2']));
    for (const sq of legal) {
      expect(sq, `${sq} must be valid square`).toMatch(/^[a-h][1-8]$/);
    }
  });
});
