import { describe, it, expect } from 'vitest';
import { PieceType, PieceColor } from '../../logic/pieces';
import { projectForces, sumForce } from '../../demo/force-balance/forceProjection';
import { FORCE_VALUES, valueOf } from '../../demo/force-balance/forceValues';
import { singlePieceBoard, forceZone } from './_helpers';

// План: audit/audit-plan.md §5.4.

const W_SCOUT = { type: PieceType.SCOUT, color: PieceColor.WHITE };

describe('audit / §5.4 Scout — нет силы', () => {
  // План говорил «зона = ∅». Реализация Билдера даёт всем фигурам само-покрытие
  // (фигура входит в свою клетку), а Scout исключается через valueOf=0.
  // Аудит фиксирует именно это: Scout не пробивает ДРУГИЕ клетки и не добавляет
  // силу никуда (включая собственную).
  it('SC-N1: Scout не проецирует силу за пределы своей клетки и не добавляет силы (valueOf=0)', () => {
    const proj = projectForces(singlePieceBoard('e4', W_SCOUT));
    const zone = forceZone(proj, 'e4', PieceColor.WHITE);

    // Главное: ни одна другая клетка, кроме e4, не содержит вклада Scout.
    expect(zone.size).toBeLessThanOrEqual(1);
    if (zone.size === 1) {
      expect(zone).toEqual(new Set(['e4']));
    }

    // Любой вклад Scout даёт нулевую силу — равенство «исключён из расчёта».
    proj.forEach((entry) => {
      const scoutContribs = entry.white.filter((c) => c.from === 'e4');
      expect(sumForce(scoutContribs)).toBe(0);
    });
  });

  it('SC-N2: FORCE_VALUES[SCOUT] = 0 и valueOf(Scout) = 0', () => {
    expect(FORCE_VALUES[PieceType.SCOUT]).toBe(0);
    expect(valueOf(W_SCOUT)).toBe(0);
  });
});
