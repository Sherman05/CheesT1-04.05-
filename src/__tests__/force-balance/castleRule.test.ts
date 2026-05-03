import { describe, it, expect } from 'vitest';
import { applyCastleRule } from '../../demo/force-balance/castleRule';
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
const { KING, KONNET, PRINCE, RITTER, KNEKHT, VER_KNEKHT, SCOUT } = PieceType;

function mk(type: PieceType, color: PieceColor): Piece {
  return { type, color };
}

function boardOf(entries: Array<[Square, Piece]>): BoardState {
  return new Map(entries);
}

// ────────────────────────────────────────────────────────────────────────
// Структурные инварианты
// ────────────────────────────────────────────────────────────────────────

describe('applyCastleRule — структура и иммутабельность', () => {
  it('возвращает Map ровно из 64 entries', () => {
    expect(applyCastleRule(projectForces(new Map()), new Map()).size).toBe(64);
  });

  it('возвращает НОВУЮ Map (не та же ссылка, что вход)', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e6', mk(RITTER, W)],
    ]);
    const proj = projectForces(board);
    const filtered = applyCastleRule(proj, board);
    expect(filtered).not.toBe(proj);
  });

  it('вход не мутируется: оригинальные contribution-массивы остаются нетронутыми', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e6', mk(RITTER, W)],
    ]);
    const proj = projectForces(board);
    const beforeWhite = proj.get('e8')!.white;
    const beforeWhiteLen = beforeWhite.length;

    applyCastleRule(proj, board);

    expect(proj.get('e8')!.white).toBe(beforeWhite);          // та же ссылка
    expect(proj.get('e8')!.white).toHaveLength(beforeWhiteLen); // не урезана
  });

  it('возвращаемая entry — новый объект с новыми массивами', () => {
    const board = boardOf([['e8', mk(KING, B)]]);
    const proj = projectForces(board);
    const filtered = applyCastleRule(proj, board);
    expect(filtered.get('e8')).not.toBe(proj.get('e8'));
    expect(filtered.get('e8')!.white).not.toBe(proj.get('e8')!.white);
    expect(filtered.get('e8')!.black).not.toBe(proj.get('e8')!.black);
  });
});

// ────────────────────────────────────────────────────────────────────────
// Принцип 1: фильтр срабатывает только на замке с КОРОЛЕВСКОЙ целью
// ────────────────────────────────────────────────────────────────────────

describe('фильтр НЕ применяется вне замка', () => {
  it('чёрный король e4 (центр), белый Риттер e2 атакует — Риттер остаётся', () => {
    const board = boardOf([
      ['e4', mk(KING, B)],
      ['e2', mk(RITTER, W)],
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('e4')!.white).toHaveLength(1);
    expect(sumForce(filtered.get('e4')!.white)).toBe(2);
  });

  it('содержимое не-замковых entries идентично оригиналу', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e6', mk(RITTER, W)],
      ['a4', mk(KING, W)],  // независимая фигура в центре
    ]);
    const proj = projectForces(board);
    const filtered = applyCastleRule(proj, board);
    expect(filtered.get('a4')!.white).toEqual(proj.get('a4')!.white);
    expect(filtered.get('a3')!.white).toEqual(proj.get('a3')!.white);
    expect(filtered.get('b4')!.white).toEqual(proj.get('b4')!.white);
  });
});

describe('фильтр НЕ применяется на пустой клетке замка', () => {
  it('e8 пуста, белый Кнехт на e7 проецирует — остаётся', () => {
    const board = boardOf([['e7', mk(KNEKHT, W)]]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('e8')!.white).toHaveLength(1);
  });
});

describe('фильтр НЕ применяется на некоролевской цели в замке', () => {
  it('чёрный Риттер на e8 (некоролевская цель), белый Риттер атакует — НЕ фильтруется', () => {
    const board = boardOf([
      ['e8', mk(RITTER, B)],
      ['e6', mk(RITTER, W)],
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('e8')!.white).toHaveLength(1);
    expect(sumForce(filtered.get('e8')!.white)).toBe(2);
  });

  it('чёрный Кнехт на c1 (некоролевская цель в замке), белый Король атакует — НЕ фильтруется', () => {
    const board = boardOf([
      ['c1', mk(KNEKHT, B)],
      ['c2', mk(KING, W)],
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('c1')!.white).toHaveLength(1);
  });
});

// ────────────────────────────────────────────────────────────────────────
// Принцип 2: фильтр атакующих, когда нет роял-эскорта
// ────────────────────────────────────────────────────────────────────────

describe('фильтр атакующих: нет роял-эскорта → нероялы очищаются', () => {
  it('чёрный король e8, белый Риттер e6 — Риттер фильтруется', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e6', mk(RITTER, W)],
    ]);
    const proj = projectForces(board);
    expect(proj.get('e8')!.white).toHaveLength(1); // sanity до фильтра

    const filtered = applyCastleRule(proj, board);
    expect(filtered.get('e8')!.white).toEqual([]);
    expect(sumForce(filtered.get('e8')!.white)).toBe(0);
  });

  it('два нероял-атакующих без роял-эскорта (Риттер + Кнехт) — оба отфильтрованы', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e6', mk(RITTER, W)],
      ['f8', mk(KNEKHT, W)],
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('e8')!.white).toEqual([]);
  });

  it('нероял-атакующий Вер Кнехт без эскорта — фильтруется', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e7', mk(VER_KNEKHT, W)],
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('e8')!.white).toEqual([]);
  });
});

describe('фильтр атакующих: роял-эскорт есть → все засчитываются', () => {
  it('Риттер + Принц (роял) атакуют e8 → оба учтены, sum = 1.5+2 = 3.5', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e6', mk(RITTER, W)],
      ['d7', mk(PRINCE, W)],
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('e8')!.white).toHaveLength(2);
    expect(sumForce(filtered.get('e8')!.white)).toBe(3.5);
  });

  it('Кнехт + Король (роял) атакуют e8 → оба учтены, sum = 1+1.5 = 2.5', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e7', mk(KING, W)],
      ['f8', mk(KNEKHT, W)],
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('e8')!.white).toHaveLength(2);
    expect(sumForce(filtered.get('e8')!.white)).toBe(2.5);
  });

  it('Принц-атакующий — сам роял-квалификатор, его сила учитывается без эскорта', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['d7', mk(PRINCE, W)],
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('e8')!.white).toHaveLength(1);
    expect(sumForce(filtered.get('e8')!.white)).toBe(1.5);
  });

  it('Коннет-атакующий — сам роял-квалификатор, его сила учитывается без эскорта', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e6', mk(KONNET, W)],
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('e8')!.white).toHaveLength(1);
    expect(sumForce(filtered.get('e8')!.white)).toBe(3);
  });
});

// ────────────────────────────────────────────────────────────────────────
// Принцип 3: защита НЕ трогается никогда
// ────────────────────────────────────────────────────────────────────────

describe('защита НЕ фильтруется', () => {
  it('чёрный король e8 защищён своим Риттером e6 — Риттер чёрных учтён полностью', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e6', mk(RITTER, B)],
      ['e7', mk(KING, W)],   // атакующий, чтобы фильтр имел субъект
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    // защитники: сам король (self) + Риттер
    expect(filtered.get('e8')!.black).toHaveLength(2);
    expect(sumForce(filtered.get('e8')!.black)).toBe(1.5 + 2);
  });

  it('защита Кнехтом своего короля на замке — Кнехт учтён', () => {
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['f8', mk(KNEKHT, B)],
      ['e7', mk(KING, W)],
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('e8')!.black).toHaveLength(2);
    expect(sumForce(filtered.get('e8')!.black)).toBe(1.5 + 1);
  });
});

// ────────────────────────────────────────────────────────────────────────
// Симметрия: фильтр работает на всех 8 клетках замка
// ────────────────────────────────────────────────────────────────────────

describe('фильтр работает на каждой из 8 клеток замка симметрично', () => {
  // Для каждой клетки замка ставим короля защитной стороны и одинокого Риттера
  // атакующей; Риттер должен быть отфильтрован.
  const cases: Array<{ castle: Square; ritter: Square; defC: PieceColor; atkC: PieceColor }> = [
    { castle: 'c1', ritter: 'c3', defC: W, atkC: B },
    { castle: 'd1', ritter: 'd3', defC: W, atkC: B },
    { castle: 'e1', ritter: 'e3', defC: W, atkC: B },
    { castle: 'f1', ritter: 'f3', defC: W, atkC: B },
    { castle: 'c8', ritter: 'c6', defC: B, atkC: W },
    { castle: 'd8', ritter: 'd6', defC: B, atkC: W },
    { castle: 'e8', ritter: 'e6', defC: B, atkC: W },
    { castle: 'f8', ritter: 'f6', defC: B, atkC: W },
  ];

  for (const { castle, ritter, defC, atkC } of cases) {
    it(`${castle}: одинокий Риттер атакующей стороны фильтруется`, () => {
      const board = boardOf([
        [castle, mk(KING, defC)],
        [ritter, mk(RITTER, atkC)],
      ]);
      const filtered = applyCastleRule(projectForces(board), board);
      const attackerKey: 'white' | 'black' = atkC === W ? 'white' : 'black';
      expect(filtered.get(castle)![attackerKey]).toEqual([]);
    });
  }
});

// ────────────────────────────────────────────────────────────────────────
// Кейс: Scout не считается роял-квалификатором
// ────────────────────────────────────────────────────────────────────────

describe('Scout не является роял-квалификатором', () => {
  it('Scout + Риттер атакуют короля на замке — Риттер всё равно фильтруется', () => {
    // Scout на g8 пробивает только свою клетку (moveSet пустой), на e8 не проецирует.
    // Чтобы Scout проецировал на e8, надо его поставить НА e8 — но там король.
    // Проверим иначе: Scout рядом с e8 — он не пробивает e8, поэтому в атаках
    // на e8 его нет вообще, и роял-эскорта тоже нет → Риттер фильтруется.
    const board = boardOf([
      ['e8', mk(KING, B)],
      ['e6', mk(RITTER, W)],
      ['g8', mk(SCOUT, W)],   // не достигает e8 (Scout без moveSet)
    ]);
    const filtered = applyCastleRule(projectForces(board), board);
    expect(filtered.get('e8')!.white).toEqual([]);
  });
});
