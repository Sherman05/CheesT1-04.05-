import { describe, it, expect } from 'vitest';
import { PieceType, PieceColor } from '../../logic/pieces';
import {
  projectForces,
  sumForce,
} from '../../demo/force-balance/forceProjection';
import { FORCE_VALUES } from '../../demo/force-balance/forceValues';
import { boardOf, singlePieceBoard } from './_helpers';

// План: audit/audit-plan.md §6.
// Принцип: атакуемая фигура всегда защищает себя собственной силой.
// §6 проверяет только сложение сырых проекций, без правила замков (§8).

const W_KNEKHT = { type: PieceType.KNEKHT, color: PieceColor.WHITE };
const B_KNEKHT = { type: PieceType.KNEKHT, color: PieceColor.BLACK };
const W_RITTER = { type: PieceType.RITTER, color: PieceColor.WHITE };
const B_RITTER = { type: PieceType.RITTER, color: PieceColor.BLACK };
const W_PRINCE = { type: PieceType.PRINCE, color: PieceColor.WHITE };
const B_KING = { type: PieceType.KING, color: PieceColor.BLACK };

const V_KNEKHT = FORCE_VALUES[PieceType.KNEKHT];
const V_KING = FORCE_VALUES[PieceType.KING];
const V_RITTER = FORCE_VALUES[PieceType.RITTER];
const V_PRINCE = FORCE_VALUES[PieceType.PRINCE];

describe('audit / §6 сложение сил', () => {
  it('SUM-1: одинокий белый Knekht на e4 — защита белых на e4 = V_KNEKHT; атака белых на {d4, f4, e3, e5} = V_KNEKHT; защита чёрных на этих клетках = 0', () => {
    const board = singlePieceBoard('e4', W_KNEKHT);
    const proj = projectForces(board);

    // Защита белых (само-покрытие) на e4.
    expect(sumForce(proj.get('e4')!.white)).toBe(V_KNEKHT);

    // Атака белых на 4 ортогональных соседей.
    for (const sq of ['d4', 'f4', 'e3', 'e5']) {
      expect(sumForce(proj.get(sq)!.white), `white on ${sq}`).toBe(V_KNEKHT);
    }

    // Чёрных на доске нет — везде ноль.
    for (const sq of ['e4', 'd4', 'f4', 'e3', 'e5']) {
      expect(sumForce(proj.get(sq)!.black), `black on ${sq}`).toBe(0);
    }

    // Контроль негативный: диагонали (d3 и т.д.) — защита чёрных = 0, атака белых = 0.
    for (const sq of ['d3', 'd5', 'f3', 'f5']) {
      expect(sumForce(proj.get(sq)!.white), `white on ${sq}`).toBe(0);
      expect(sumForce(proj.get(sq)!.black), `black on ${sq}`).toBe(0);
    }
  });

  it('SUM-2: белые Knekht@d4 и Knekht@f4 + чёрный King@e4 — атака белых на e4 = 2.0; защита чёрных на e4 = V_KING = 1.5', () => {
    const board = boardOf(['d4', W_KNEKHT], ['f4', W_KNEKHT], ['e4', B_KING]);
    const proj = projectForces(board);

    // Атака белых на e4: два Knekht'а проецируют по 1 клетке каждый.
    const whiteOnE4 = proj.get('e4')!.white;
    const whiteFroms = whiteOnE4.map((c) => c.from).sort();
    expect(whiteFroms).toEqual(['d4', 'f4']);
    expect(sumForce(whiteOnE4)).toBe(2 * V_KNEKHT);
    expect(sumForce(whiteOnE4)).toBe(2.0);

    // Защита чёрных на e4: King защищает себя собственной силой.
    const blackOnE4 = proj.get('e4')!.black;
    expect(blackOnE4).toHaveLength(1);
    expect(blackOnE4[0]!.from).toBe('e4');
    expect(sumForce(blackOnE4)).toBe(V_KING);
    expect(sumForce(blackOnE4)).toBe(1.5);
  });

  it('SUM-3: чёрный Knekht@e5 + чёрный Ritter@e6 — защита чёрных на e5 = V_KNEKHT + V_RITTER (само-покрытие + защитник)', () => {
    const board = boardOf(['e5', B_KNEKHT], ['e6', B_RITTER]);
    const proj = projectForces(board);

    const blackOnE5 = proj.get('e5')!.black;
    const froms = blackOnE5.map((c) => c.from).sort();
    expect(froms).toEqual(['e5', 'e6']); // Knekht-цель сам + Ritter-защитник
    expect(sumForce(blackOnE5)).toBe(V_KNEKHT + V_RITTER);
    expect(sumForce(blackOnE5)).toBe(3); // 1 + 2

    // Атака белых на e5 — пусто (нет белых фигур).
    expect(sumForce(proj.get('e5')!.white)).toBe(0);
  });

  it('SUM-4: чёрный King@e8 + чёрный Ritter@f8; белые Prince@c6, Ritter@c8, Knekht@d8 — атака белых на e8 и защита чёрных на e8 равны ручному подсчёту', () => {
    // Поправка к плану rev. 2: в плане был «белый Knekht на d7», но это блокировало
    // диагональ Принца c6→d7→e8 (Принц-диагональ jump=false). Перенёс Knekht на d8
    // (ortho-step E → e8) и Ritter — на c8 (ortho-ray E с прыжком: d8→e8). Защитник
    // Knekht@e7 заменён на Ritter@f8 (ortho-step W → e8) — чтобы не конфликтовать
    // с белым Knekht на пути диагонали Принца.
    const board = boardOf(
      ['e8', B_KING],
      ['f8', B_RITTER],
      ['c6', W_PRINCE],
      ['c8', W_RITTER],
      ['d8', W_KNEKHT],
    );
    const proj = projectForces(board);

    // Атака белых на e8: Prince(c6) + Ritter(c8, прыгает через d8) + Knekht(d8).
    const whiteOnE8 = proj.get('e8')!.white;
    expect(whiteOnE8.map((c) => c.from).sort()).toEqual(
      ['c6', 'c8', 'd8'].sort(),
    );
    expect(sumForce(whiteOnE8)).toBe(V_PRINCE + V_RITTER + V_KNEKHT);
    expect(sumForce(whiteOnE8)).toBe(4.5); // 1.5 + 2 + 1

    // Защита чёрных на e8: King(e8 self) + Ritter(f8 ortho W).
    const blackOnE8 = proj.get('e8')!.black;
    expect(blackOnE8.map((c) => c.from).sort()).toEqual(['e8', 'f8'].sort());
    expect(sumForce(blackOnE8)).toBe(V_KING + V_RITTER);
    expect(sumForce(blackOnE8)).toBe(3.5); // 1.5 + 2
  });
});
