import React from 'react';
import { Piece, PieceColor, PieceType } from '../../logic/pieces';
import { PIECE_LABELS } from './pieceLabels';

export type PaletteMode = Piece | 'erase' | null;

interface PaletteProps {
  current: PaletteMode;
  onChange: (mode: PaletteMode) => void;
  onClear: () => void;
}

const ALL_TYPES: PieceType[] = [
  PieceType.KING,
  PieceType.KONNET,
  PieceType.PRINCE,
  PieceType.RITTER,
  PieceType.VER_KNEKHT,
  PieceType.KNEKHT,
  PieceType.SCOUT,
];

const Palette: React.FC<PaletteProps> = ({ current, onChange, onClear }) => {
  const isCurrentPiece = (t: PieceType, c: PieceColor) =>
    current && current !== 'erase' && current.type === t && current.color === c;

  return (
    <div data-testid="palette" style={{
      display: 'flex', flexDirection: 'column', gap: 6, padding: 8,
      backgroundColor: '#e5e5e5', border: '1px solid #999', borderRadius: 4,
    }}>
      <div style={{ fontSize: 11, fontWeight: 'bold' }}>
        Палитра (выбери тип, потом кликни клетку):
      </div>
      {[PieceColor.WHITE, PieceColor.BLACK].map((color) => (
        <div key={color} style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <div style={{ minWidth: 64, fontSize: 11 }}>
            {color === PieceColor.WHITE ? 'Белые:' : 'Чёрные:'}
          </div>
          {ALL_TYPES.map((type) => {
            const active = isCurrentPiece(type, color);
            const isWhite = color === PieceColor.WHITE;
            return (
              <button
                key={type}
                data-testid={`palette-${type}-${color}`}
                onClick={() => onChange({ type, color })}
                style={{
                  padding: '4px 8px',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 'bold',
                  border: active ? '2px solid #0028fa' : '1px solid #999',
                  borderRadius: 4,
                  backgroundColor: isWhite ? '#ffffff' : '#1a1a1a',
                  color: isWhite ? '#1a1a1a' : '#ffffff',
                }}
              >
                {PIECE_LABELS[type]}
              </button>
            );
          })}
        </div>
      ))}
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          data-testid="palette-pointer"
          onClick={() => onChange(null)}
          style={modeBtn(current === null)}
        >Курсор (выбор from / to)</button>
        <button
          data-testid="palette-erase"
          onClick={() => onChange('erase')}
          style={{ ...modeBtn(current === 'erase'), backgroundColor: '#fff8d0' }}
        >Стереть фигуру</button>
        <button
          data-testid="palette-clear-board"
          onClick={onClear}
          style={{ ...modeBtn(false), backgroundColor: '#ffd0d0' }}
        >Очистить доску</button>
      </div>
    </div>
  );
};

function modeBtn(active: boolean): React.CSSProperties {
  return {
    padding: '4px 10px',
    cursor: 'pointer',
    fontSize: 12,
    border: active ? '2px solid #0028fa' : '1px solid #999',
    borderRadius: 4,
    backgroundColor: '#fff',
  };
}

export default Palette;
