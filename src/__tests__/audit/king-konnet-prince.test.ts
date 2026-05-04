import { describe, it, expect } from 'vitest';
import { PieceType, PieceColor } from '../../logic/pieces';
import { projectForces } from '../../demo/force-balance/forceProjection';
import { boardOf, singlePieceBoard, forceZone } from './_helpers';

// План: audit/audit-plan.md §5.1, §5.2, §5.3.

const W_KING = { type: PieceType.KING, color: PieceColor.WHITE };
const W_KONNET = { type: PieceType.KONNET, color: PieceColor.WHITE };
const W_PRINCE = { type: PieceType.PRINCE, color: PieceColor.WHITE };
const B_KN = { type: PieceType.KNEKHT, color: PieceColor.BLACK };

describe('audit / §5.1 King — projectForces', () => {
  it('K-P1: King на e4 → 9 клеток (8 соседних + собственная)', () => {
    const proj = projectForces(singlePieceBoard('e4', W_KING));
    const zone = forceZone(proj, 'e4', PieceColor.WHITE);
    expect(zone.size).toBe(9);
    expect(zone).toEqual(
      new Set(['e4', 'd3', 'e3', 'f3', 'd4', 'f4', 'd5', 'e5', 'f5']),
    );
  });

  it('K-P2: King на a1 → {a1, a2, b1, b2}', () => {
    const proj = projectForces(singlePieceBoard('a1', W_KING));
    expect(forceZone(proj, 'a1', PieceColor.WHITE)).toEqual(
      new Set(['a1', 'a2', 'b1', 'b2']),
    );
  });

  it('K-N1: King на e4 — НЕ c3, c5, e2, e6, g3, g5 (за пределы 1 шага)', () => {
    const proj = projectForces(singlePieceBoard('e4', W_KING));
    const zone = forceZone(proj, 'e4', PieceColor.WHITE);
    for (const sq of ['c3', 'c5', 'e2', 'e6', 'g3', 'g5']) {
      expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
    }
  });

  it('K-N2: King на a1 — НЕ a3, c1, c3, b3 (за пределы 1 шага)', () => {
    const proj = projectForces(singlePieceBoard('a1', W_KING));
    const zone = forceZone(proj, 'a1', PieceColor.WHITE);
    for (const sq of ['a3', 'c1', 'c3', 'b3']) {
      expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
    }
  });
});

describe('audit / §5.2 Konnet — projectForces', () => {
  it('KO-P1: Konnet на e4 (пустая доска) → 21 клетка (1 + 8 ортогональных + 12 диагональных)', () => {
    const proj = projectForces(singlePieceBoard('e4', W_KONNET));
    const zone = forceZone(proj, 'e4', PieceColor.WHITE);
    expect(zone.size).toBe(21);
    expect(zone).toEqual(
      new Set([
        'e4',
        // Ортогональ: 1-2 в каждую сторону.
        'e5', 'e6', 'e3', 'e2', 'f4', 'g4', 'd4', 'c4',
        // Диагональ: 1-3 в каждую сторону.
        'f5', 'g6', 'h7',
        'd5', 'c6', 'b7',
        'f3', 'g2', 'h1',
        'd3', 'c2', 'b1',
      ]),
    );
  });

  it('KO-P2: Konnet на e4, блок на e5 — e6 в зоне (ортогонально с прыжком)', () => {
    const proj = projectForces(boardOf(['e4', W_KONNET], ['e5', B_KN]));
    const zone = forceZone(proj, 'e4', PieceColor.WHITE);
    expect(zone.has('e5')).toBe(true);
    expect(zone.has('e6')).toBe(true); // ключевая проверка ortho-прыжка
  });

  // Поправка к плану rev. 2: с b2 диагональ NE по правилу maxLen=3 даёт c3, d4, e5
  // (все на доске). В плане было 12 клеток без e5 — это была моя ошибка пересчёта,
  // правило 1-3 диагонально без прыжка даёт 13 клеток, e5 включён.
  it('KO-P3: Konnet на b2 → 13 клеток (плановые 12 + e5 по NE-диагонали)', () => {
    const proj = projectForces(singlePieceBoard('b2', W_KONNET));
    const zone = forceZone(proj, 'b2', PieceColor.WHITE);
    expect(zone).toEqual(
      new Set([
        'b2',
        // Ортогональ из b2: N=b3,b4; S=b1; E=c2,d2; W=a2.
        'b3', 'b4', 'b1', 'c2', 'd2', 'a2',
        // Диагональ из b2: NE=c3,d4,e5; NW=a3; SE=c1; SW=a1.
        'c3', 'd4', 'e5', 'a3', 'c1', 'a1',
      ]),
    );
  });

  it('KO-N1: Konnet на e4 — НЕ e7, e8, b4, a4, h4 (за-2 ортогонально)', () => {
    const proj = projectForces(singlePieceBoard('e4', W_KONNET));
    const zone = forceZone(proj, 'e4', PieceColor.WHITE);
    for (const sq of ['e7', 'e8', 'b4', 'a4', 'h4']) {
      expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
    }
  });

  it('KO-N2: Konnet на c4 — НЕ g8, h8 (за-3 по диагонали)', () => {
    const proj = projectForces(singlePieceBoard('c4', W_KONNET));
    const zone = forceZone(proj, 'c4', PieceColor.WHITE);
    // NE из c4: d5, e6, f7 в зоне (maxLen=3); g8 (i=4) вне зоны.
    expect(zone.has('f7')).toBe(true);
    expect(zone.has('g8')).toBe(false);
    expect(zone.has('h8')).toBe(false);
  });

  it('KO-N3: Konnet на e4, блок на f5 — НЕ g6, h7 (диагональ без прыжка останавливается на блоке)', () => {
    const proj = projectForces(boardOf(['e4', W_KONNET], ['f5', B_KN]));
    const zone = forceZone(proj, 'e4', PieceColor.WHITE);
    // Блок включается в зону (последняя пробитая клетка перед остановкой).
    expect(zone.has('f5')).toBe(true);
    // Дальше луч должен остановиться.
    expect(zone.has('g6')).toBe(false);
    expect(zone.has('h7')).toBe(false);
  });
});

describe('audit / §5.3 Prince — projectForces', () => {
  it('P-P1: Prince на e4 (пустая доска) → 17 клеток (1 + 4 ортогональных + 12 диагональных)', () => {
    const proj = projectForces(singlePieceBoard('e4', W_PRINCE));
    const zone = forceZone(proj, 'e4', PieceColor.WHITE);
    expect(zone.size).toBe(17);
    expect(zone).toEqual(
      new Set([
        'e4',
        // Ортогональ: только по 1.
        'e5', 'e3', 'f4', 'd4',
        // Диагональ: 1-3 в каждую сторону.
        'f5', 'g6', 'h7',
        'd5', 'c6', 'b7',
        'f3', 'g2', 'h1',
        'd3', 'c2', 'b1',
      ]),
    );
  });

  it('P-P2: Prince на c1 (своя замковая клетка) → по правилу 1 ортогонально + 1-3 диагонально', () => {
    const proj = projectForces(singlePieceBoard('c1', W_PRINCE));
    const zone = forceZone(proj, 'c1', PieceColor.WHITE);
    expect(zone).toEqual(
      new Set([
        'c1',
        // Ортогональ из c1: N=c2; E=d1; W=b1; S off-board.
        'c2', 'd1', 'b1',
        // Диагональ из c1: NE=d2,e3,f4; NW=b2,a3; SE/SW off-board.
        'd2', 'e3', 'f4', 'b2', 'a3',
      ]),
    );
  });

  it('P-N1: Prince на e4 — НЕ e2, e6, c4, g4 (за-1 ортогонально)', () => {
    const proj = projectForces(singlePieceBoard('e4', W_PRINCE));
    const zone = forceZone(proj, 'e4', PieceColor.WHITE);
    for (const sq of ['e2', 'e6', 'c4', 'g4']) {
      expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
    }
  });

  it('P-N2: Prince на c4 — НЕ g8, h8 (за-3 по диагонали)', () => {
    const proj = projectForces(singlePieceBoard('c4', W_PRINCE));
    const zone = forceZone(proj, 'c4', PieceColor.WHITE);
    expect(zone.has('f7')).toBe(true); // i=3 NE — в зоне
    expect(zone.has('g8')).toBe(false); // i=4 NE — вне
    expect(zone.has('h8')).toBe(false);
  });

  it('P-N3: Prince на e4, блок на f5 — НЕ g6, h7 (диагональ без прыжка)', () => {
    const proj = projectForces(boardOf(['e4', W_PRINCE], ['f5', B_KN]));
    const zone = forceZone(proj, 'e4', PieceColor.WHITE);
    expect(zone.has('f5')).toBe(true);
    expect(zone.has('g6')).toBe(false);
    expect(zone.has('h7')).toBe(false);
  });
});
