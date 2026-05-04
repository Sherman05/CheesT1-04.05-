import { describe, it, expect } from 'vitest';
import { PieceType, PieceColor } from '../../logic/pieces';
import {
  projectForces,
  sumForce,
} from '../../demo/force-balance/forceProjection';
import { applyCastleRule } from '../../demo/force-balance/castleRule';
import { FORCE_VALUES } from '../../demo/force-balance/forceValues';
import { boardOf } from './_helpers';

// План: audit/audit-plan.md §8.
//
// Поправка к плану rev. 2 при выполнении: примеры в плане использовали Ritter
// на b8 как атакующего e8 — это 3 клетки по горизонтали, что выходит за maxLen=2
// Риттера. Атакующие/защитники в этом файле перенесены на позиции, реально
// проецирующие силу на e8 (Ritter с e6 — 2 клетки N; Knekht с e7 / d8 —
// 1 клетка ortho; Prince/Konnet — диагонали maxLen=3).

const W_KNEKHT = { type: PieceType.KNEKHT, color: PieceColor.WHITE };
const B_KNEKHT = { type: PieceType.KNEKHT, color: PieceColor.BLACK };
const W_RITTER = { type: PieceType.RITTER, color: PieceColor.WHITE };
const B_RITTER = { type: PieceType.RITTER, color: PieceColor.BLACK };
const W_PRINCE = { type: PieceType.PRINCE, color: PieceColor.WHITE };
const W_KONNET = { type: PieceType.KONNET, color: PieceColor.WHITE };
const B_KING = { type: PieceType.KING, color: PieceColor.BLACK };

const V_KNEKHT = FORCE_VALUES[PieceType.KNEKHT];
const V_KING = FORCE_VALUES[PieceType.KING];
const V_RITTER = FORCE_VALUES[PieceType.RITTER];
const V_PRINCE = FORCE_VALUES[PieceType.PRINCE];
const V_KONNET = FORCE_VALUES[PieceType.KONNET];

describe('audit / §8 правило замков (applyCastleRule)', () => {
  it('CASTLE-1: King@e8 vs одиночный Ritter@e6 — нероял без поддержки фильтруется, атака=0, защита=value(King)', () => {
    const board = boardOf(['e8', B_KING], ['e6', W_RITTER]);
    const raw = projectForces(board);
    const filtered = applyCastleRule(raw, board);

    // До фильтра: Риттер действительно проецирует на e8.
    expect(raw.get('e8')!.white.some((c) => c.from === 'e6')).toBe(true);

    // После фильтра: ни одного белого вклада на e8 не остаётся.
    expect(filtered.get('e8')!.white).toEqual([]);
    expect(sumForce(filtered.get('e8')!.white)).toBe(0);

    // Защита не трогается: King защищает себя.
    expect(sumForce(filtered.get('e8')!.black)).toBe(V_KING);
  });

  it('CASTLE-2: + Prince@c6 (квалификатор) — атака=value(Ritter)+value(Prince)=3.5, защита=value(King)=1.5', () => {
    const board = boardOf(['e8', B_KING], ['e6', W_RITTER], ['c6', W_PRINCE]);
    const raw = projectForces(board);
    const filtered = applyCastleRule(raw, board);

    // Оба белых вклада сохранены (Принц — королевский квалификатор).
    const whiteFroms = filtered.get('e8')!.white.map((c) => c.from).sort();
    expect(whiteFroms).toEqual(['c6', 'e6'].sort());

    expect(sumForce(filtered.get('e8')!.white)).toBe(V_RITTER + V_PRINCE);
    expect(sumForce(filtered.get('e8')!.white)).toBe(3.5); // явная сверка с примером пользователя
    expect(sumForce(filtered.get('e8')!.black)).toBe(V_KING);
  });

  it('CASTLE-3: King@e8 + защитник-нероял Ritter@e6 (вне замка); атакующие — два королевских (Prince@c6, Konnet@g6) — Ritter в защите учитывается полностью', () => {
    const board = boardOf(
      ['e8', B_KING],
      ['e6', B_RITTER],
      ['c6', W_PRINCE],
      ['g6', W_KONNET],
    );
    const raw = projectForces(board);
    const filtered = applyCastleRule(raw, board);

    // Атака: оба королевских проецируют, ничего не отфильтровано.
    expect(sumForce(filtered.get('e8')!.white)).toBe(V_PRINCE + V_KONNET);

    // Защита: King + Ritter — некоролевский защитник остался полностью.
    const blackFroms = filtered.get('e8')!.black.map((c) => c.from).sort();
    expect(blackFroms).toEqual(['e6', 'e8'].sort());
    expect(sumForce(filtered.get('e8')!.black)).toBe(V_KING + V_RITTER);
  });

  it('CASTLE-4: некоролевская цель Ritter@e8 в замке — фильтр НЕ применяется', () => {
    const board = boardOf(
      ['e8', B_RITTER],
      ['c8', W_RITTER],   // ortho-ray E: d8, e8 (maxLen=2, jump=true)
      ['e7', W_KNEKHT],   // ortho step N → e8
    );
    const raw = projectForces(board);
    const filtered = applyCastleRule(raw, board);

    // Все нероялы засчитаны без условий — цель не королевская.
    const whiteFroms = filtered.get('e8')!.white.map((c) => c.from).sort();
    expect(whiteFroms).toEqual(['c8', 'e7'].sort());
    expect(sumForce(filtered.get('e8')!.white)).toBe(V_RITTER + V_KNEKHT);

    // Защита Риттера — он сам.
    expect(sumForce(filtered.get('e8')!.black)).toBe(V_RITTER);
  });

  it('CASTLE-5: King@e8 vs одиночный Prince@c6 — Prince сам себе квалификатор', () => {
    const board = boardOf(['e8', B_KING], ['c6', W_PRINCE]);
    const raw = projectForces(board);
    const filtered = applyCastleRule(raw, board);

    expect(filtered.get('e8')!.white).toHaveLength(1);
    expect(filtered.get('e8')!.white[0]!.from).toBe('c6');
    expect(sumForce(filtered.get('e8')!.white)).toBe(V_PRINCE);
    expect(sumForce(filtered.get('e8')!.black)).toBe(V_KING);
  });

  it('CASTLE-6: после фильтрации атака=защита (равенство, не перевес)', () => {
    // Конструкция: атакующих = Prince@c6 (1.5) + Knekht@e7 (1) = 2.5;
    // защищающихся = King@e8 (1.5, само-покрытие) + Knekht@d8 (1) = 2.5.
    // Цель королевская в замке, но Prince — квалификатор → ничего не фильтруется.
    const board = boardOf(
      ['e8', B_KING],
      ['d8', B_KNEKHT],
      ['c6', W_PRINCE],
      ['e7', W_KNEKHT],
    );
    const raw = projectForces(board);
    const filtered = applyCastleRule(raw, board);

    const attack = sumForce(filtered.get('e8')!.white);
    const defense = sumForce(filtered.get('e8')!.black);
    expect(attack).toBe(V_PRINCE + V_KNEKHT);
    expect(defense).toBe(V_KING + V_KNEKHT);
    expect(attack).toBe(defense); // ключевое равенство
    expect(attack).toBe(2.5);
    // Само правило перевеса (СТРОГО больше) проверим в §7 captureRule.
  });
});
