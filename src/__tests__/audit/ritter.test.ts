import { describe, it, expect } from 'vitest';
import { PieceType, PieceColor } from '../../logic/pieces';
import { projectForces } from '../../demo/force-balance/forceProjection';
import { boardOf, singlePieceBoard, forceZone } from './_helpers';

// План: audit/audit-plan.md §4.

const W_RT = { type: PieceType.RITTER, color: PieceColor.WHITE };
const B_KN = { type: PieceType.KNEKHT, color: PieceColor.BLACK };

describe('audit / §4 Ritter — projectForces', () => {
  describe('позитивные', () => {
    it('R-P1: Ritter на e4 (открытое поле) → {e4, e3, e2, e5, e6, d4, c4, f4, g4}', () => {
      const proj = projectForces(singlePieceBoard('e4', W_RT));
      expect(forceZone(proj, 'e4', PieceColor.WHITE)).toEqual(
        new Set(['e4', 'e3', 'e2', 'e5', 'e6', 'd4', 'c4', 'f4', 'g4']),
      );
    });

    it('R-P2: Ritter на e4, блок на e5 — e6 ВСЁ РАВНО в зоне (прыжок через блок)', () => {
      const proj = projectForces(boardOf(['e4', W_RT], ['e5', B_KN]));
      const zone = forceZone(proj, 'e4', PieceColor.WHITE);
      expect(zone.has('e5')).toBe(true);
      expect(zone.has('e6')).toBe(true); // ключевая проверка прыжка
      expect(zone).toEqual(
        new Set(['e4', 'e3', 'e2', 'e5', 'e6', 'd4', 'c4', 'f4', 'g4']),
      );
    });

    it('R-P3: Ritter на a1 → {a1, a2, a3, b1, c1}', () => {
      const proj = projectForces(singlePieceBoard('a1', W_RT));
      expect(forceZone(proj, 'a1', PieceColor.WHITE)).toEqual(
        new Set(['a1', 'a2', 'a3', 'b1', 'c1']),
      );
    });
  });

  describe('негативные — диагонали', () => {
    it('R-N1: Ritter на e4 — НЕ d3, d5, f3, f5', () => {
      const proj = projectForces(singlePieceBoard('e4', W_RT));
      const zone = forceZone(proj, 'e4', PieceColor.WHITE);
      for (const sq of ['d3', 'd5', 'f3', 'f5']) {
        expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
      }
    });

    it('R-N2: Ritter на e4 — НЕ c2, c6, g2, g6', () => {
      const proj = projectForces(singlePieceBoard('e4', W_RT));
      const zone = forceZone(proj, 'e4', PieceColor.WHITE);
      for (const sq of ['c2', 'c6', 'g2', 'g6']) {
        expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
      }
    });

    it('R-N3: Ritter на e4 — НЕ b1, b7, h1, h7', () => {
      const proj = projectForces(singlePieceBoard('e4', W_RT));
      const zone = forceZone(proj, 'e4', PieceColor.WHITE);
      for (const sq of ['b1', 'b7', 'h1', 'h7']) {
        expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
      }
    });
  });

  describe('негативные — дальность > 2', () => {
    it('R-N4: Ritter на e4 — НЕ e7, e8, e1, b4, a4, h4', () => {
      const proj = projectForces(singlePieceBoard('e4', W_RT));
      const zone = forceZone(proj, 'e4', PieceColor.WHITE);
      for (const sq of ['e7', 'e8', 'e1', 'b4', 'a4', 'h4']) {
        expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
      }
    });

    it('R-N5: Ritter на a1 — НЕ a4, d1', () => {
      const proj = projectForces(singlePieceBoard('a1', W_RT));
      const zone = forceZone(proj, 'a1', PieceColor.WHITE);
      for (const sq of ['a4', 'd1']) {
        expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
      }
    });
  });
});
