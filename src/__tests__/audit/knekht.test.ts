import { describe, it, expect } from 'vitest';
import { PieceType, PieceColor } from '../../logic/pieces';
import { projectForces } from '../../demo/force-balance/forceProjection';
import { singlePieceBoard, forceZone } from './_helpers';

// План: audit/audit-plan.md §3.

const W_KN = { type: PieceType.KNEKHT, color: PieceColor.WHITE };
const B_KN = { type: PieceType.KNEKHT, color: PieceColor.BLACK };
const W_VK = { type: PieceType.VER_KNEKHT, color: PieceColor.WHITE };

describe('audit / §3 Knekht & Ver Knekht — projectForces', () => {
  describe('позитивные', () => {
    it('KN-P1: белый Knekht на e4 → {e4, d4, f4, e3, e5}', () => {
      const proj = projectForces(singlePieceBoard('e4', W_KN));
      expect(forceZone(proj, 'e4', PieceColor.WHITE)).toEqual(
        new Set(['e4', 'd4', 'f4', 'e3', 'e5']),
      );
    });

    it('KN-P2: белый Knekht на a4 → {a4, a3, a5, b4}', () => {
      const proj = projectForces(singlePieceBoard('a4', W_KN));
      expect(forceZone(proj, 'a4', PieceColor.WHITE)).toEqual(
        new Set(['a4', 'a3', 'a5', 'b4']),
      );
    });

    it('KN-P3: белый Knekht на a1 → {a1, a2, b1}', () => {
      const proj = projectForces(singlePieceBoard('a1', W_KN));
      expect(forceZone(proj, 'a1', PieceColor.WHITE)).toEqual(
        new Set(['a1', 'a2', 'b1']),
      );
    });

    it('KN-P4: чёрный Knekht на e5 → {e5, d5, f5, e4, e6}', () => {
      const proj = projectForces(singlePieceBoard('e5', B_KN));
      expect(forceZone(proj, 'e5', PieceColor.BLACK)).toEqual(
        new Set(['e5', 'd5', 'f5', 'e4', 'e6']),
      );
    });

    it('KN-P5: Ver Knekht на e4 — та же зона, что и Knekht', () => {
      const projKn = projectForces(singlePieceBoard('e4', W_KN));
      const projVk = projectForces(singlePieceBoard('e4', W_VK));
      const zoneKn = forceZone(projKn, 'e4', PieceColor.WHITE);
      const zoneVk = forceZone(projVk, 'e4', PieceColor.WHITE);
      expect(zoneVk).toEqual(zoneKn);
      expect(zoneVk).toEqual(new Set(['e4', 'd4', 'f4', 'e3', 'e5']));
    });
  });

  describe('негативные — диагонали', () => {
    it('KN-N1: белый Knekht на e4 — НЕ d3, d5, f3, f5', () => {
      const proj = projectForces(singlePieceBoard('e4', W_KN));
      const zone = forceZone(proj, 'e4', PieceColor.WHITE);
      for (const sq of ['d3', 'd5', 'f3', 'f5']) {
        expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
      }
    });

    it('KN-N2: Ver Knekht на e4 — НЕ d3, d5, f3, f5', () => {
      const proj = projectForces(singlePieceBoard('e4', W_VK));
      const zone = forceZone(proj, 'e4', PieceColor.WHITE);
      for (const sq of ['d3', 'd5', 'f3', 'f5']) {
        expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
      }
    });

    it('KN-N3: Knekht на b2 — НЕ a1, a3, c1, c3', () => {
      const proj = projectForces(singlePieceBoard('b2', W_KN));
      const zone = forceZone(proj, 'b2', PieceColor.WHITE);
      for (const sq of ['a1', 'a3', 'c1', 'c3']) {
        expect(zone.has(sq), `${sq} must NOT be in zone`).toBe(false);
      }
    });
  });

  describe('негативные — длинная клетка прыжка', () => {
    it('KN-N4: белый Knekht на e2 — НЕ e4 (хотя ход e2→e4 легален)', () => {
      const proj = projectForces(singlePieceBoard('e2', W_KN));
      const zone = forceZone(proj, 'e2', PieceColor.WHITE);
      expect(zone.has('e4')).toBe(false);
      // Положительный контроль: соседние ортогональные включены.
      expect(zone).toEqual(new Set(['e2', 'e1', 'e3', 'd2', 'f2']));
    });

    it('KN-N5: белый Knekht на a2 — НЕ a4', () => {
      const proj = projectForces(singlePieceBoard('a2', W_KN));
      const zone = forceZone(proj, 'a2', PieceColor.WHITE);
      expect(zone.has('a4')).toBe(false);
      expect(zone).toEqual(new Set(['a2', 'a1', 'a3', 'b2']));
    });

    it('KN-N6: чёрный Knekht на e7 — НЕ e5', () => {
      const proj = projectForces(singlePieceBoard('e7', B_KN));
      const zone = forceZone(proj, 'e7', PieceColor.BLACK);
      expect(zone.has('e5')).toBe(false);
      expect(zone).toEqual(new Set(['e7', 'e6', 'e8', 'd7', 'f7']));
    });

    it('KN-N7: Ver Knekht на e2 — НЕ e4', () => {
      const proj = projectForces(singlePieceBoard('e2', W_VK));
      const zone = forceZone(proj, 'e2', PieceColor.WHITE);
      expect(zone.has('e4')).toBe(false);
      expect(zone).toEqual(new Set(['e2', 'e1', 'e3', 'd2', 'f2']));
    });
  });
});
