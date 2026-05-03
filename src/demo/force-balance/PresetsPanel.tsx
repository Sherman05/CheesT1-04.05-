import React from 'react';
import {
  BoardState, Piece, PieceColor, PieceType, Square,
} from '../../logic/pieces';

const W = PieceColor.WHITE;
const B = PieceColor.BLACK;
const { KING, PRINCE, RITTER, KNEKHT, VER_KNEKHT } = PieceType;

const mk = (type: PieceType, color: PieceColor): Piece => ({ type, color });
const boardOf = (entries: Array<[Square, Piece]>): BoardState => new Map(entries);

interface Preset {
  num: number;
  title: string;
  expected: string;
  board: BoardState;
}

// Все позиции выверены против captureRule вручную:
//   1. Кн a4 → Кн a5: 1 vs 1, силы равны → запрещено.
//   2. ВК b7 → Кн b8: 1.5 vs 1, перевес → разрешено.
//   3. ВК d7 → Кр d8 (замок): фильтр обнуляет ВК → запрещено.
//   4. Рт a1 → Кн a3: Рт прыгает через свою Кн a2; силы Рт(2)+Кн(1) vs Кн(1) = 3:1 → разрешено.
//   5. Рт e6 → Кр e8 (замок): фильтр обнуляет Рт → запрещено.
//   6. Рт e6 + Пр d7 → Кр e8: Пр-эскорт, силы 3.5 vs 1.5 → разрешено.
//
// Координаты Рт e6 → e8 проверены: ortho ↑ maxLen=2 jump=true, e7 (i=1) + e8 (i=2). Достаёт.
const PRESETS: Preset[] = [
  {
    num: 1,
    title: 'Кн против Кн',
    expected: 'a4 → a5: силы 1:1, силы равны → запрещено',
    board: boardOf([
      ['a4', mk(KNEKHT, W)],
      ['a5', mk(KNEKHT, B)],
    ]),
  },
  {
    num: 2,
    title: 'Перевес ВК',
    expected: 'b7 → b8: силы 1.5:1, перевес → разрешено',
    board: boardOf([
      ['b7', mk(VER_KNEKHT, W)],
      ['b8', mk(KNEKHT, B)],
    ]),
  },
  {
    num: 3,
    title: 'Защита Короля',
    expected: 'd7 → Кр d8 (замок): фильтр обнуляет ВК → запрещено',
    board: boardOf([
      ['d7', mk(VER_KNEKHT, W)],
      ['e6', mk(VER_KNEKHT, W)],
      ['e7', mk(KNEKHT, B)],
      ['d8', mk(KING, B)],
    ]),
  },
  {
    num: 4,
    title: 'Прыжок Рт',
    expected: 'a1 → a3 через свою a2: силы 3:1 (Рт+Кн vs Кн) → разрешено',
    board: boardOf([
      ['a1', mk(RITTER, W)],
      ['a2', mk(KNEKHT, W)],
      ['a3', mk(KNEKHT, B)],
    ]),
  },
  {
    num: 5,
    title: 'Замок без эскорта',
    expected: 'e6 → Кр e8 (замок): нет роял-эскорта, фильтр обнуляет → запрещено',
    board: boardOf([
      ['e6', mk(RITTER, W)],
      ['e8', mk(KING, B)],
    ]),
  },
  {
    num: 6,
    title: 'Замок с эскортом',
    expected: 'e6 + Пр d7 → Кр e8: эскорт включает Рт, 3.5:1.5 → разрешено',
    board: boardOf([
      ['e6', mk(RITTER, W)],
      ['d7', mk(PRINCE, W)],
      ['e8', mk(KING, B)],
    ]),
  },
  {
    num: 7,
    title: 'Подсветка ходов Принца',
    expected: 'кликни Пр на e4 — увидишь все легальные ходы (4 ортогональных + 12 диагональных, останов на препятствиях)',
    board: boardOf([
      ['e4', mk(PRINCE, W)],
    ]),
  },
  {
    num: 8,
    title: 'Запрет размещения',
    expected: 'выбери в палитре белого Кн и попробуй на ряд 7-8 — отказ; любую нероял-фигуру на c1 — отказ (замок)',
    board: boardOf([]),
  },
];

interface PresetsPanelProps {
  onLoad: (board: BoardState) => void;
}

const PresetsPanel: React.FC<PresetsPanelProps> = ({ onLoad }) => {
  return (
    <div data-testid="presets-panel" style={{
      padding: 8, backgroundColor: '#e5e5e5',
      border: '1px solid #999', borderRadius: 4,
    }}>
      <div style={{ fontSize: 11, fontWeight: 'bold', marginBottom: 6 }}>
        Тестовые позиции (для приёмки заказчиком):
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {PRESETS.map((p) => (
          <div
            key={p.num}
            style={{ display: 'flex', flexDirection: 'column', maxWidth: 240, gap: 2 }}
          >
            <button
              data-testid={`preset-${p.num}`}
              onClick={() => onLoad(p.board)}
              style={{
                padding: '6px 10px', cursor: 'pointer', fontSize: 12,
                border: '1px solid #0028fa', borderRadius: 4,
                backgroundColor: '#fff', fontWeight: 'bold',
                textAlign: 'left',
              }}
            >
              {p.num}. {p.title}
            </button>
            <div
              data-testid={`preset-expected-${p.num}`}
              style={{ fontSize: 10, color: '#444', lineHeight: 1.3 }}
            >
              ожидается: {p.expected}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PresetsPanel;
