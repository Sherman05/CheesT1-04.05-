import React from 'react';
import {
  BoardState, FILES, isCastle, PieceColor, RANKS, Square, toSquare,
} from '../../logic/pieces';
import { projectForces, sumForce } from './forceProjection';
import { applyCastleRule } from './castleRule';
import { PIECE_LABELS } from './pieceLabels';

interface BoardViewProps {
  board: BoardState;
  selectedFrom: Square | null;
  selectedTo: Square | null;
  onCellClick: (sq: Square) => void;
  /** Клетки, куда выбранная фигура может пойти. Подсвечиваются жёлтой рамкой. */
  legalMoves?: Set<Square>;
  /** Если false — жёлтая рамка не рисуется (даже если legalMoves передан). */
  showLegalHighlights?: boolean;
  /** Если false — лейблы W:/B: под клетками скрыты. */
  showForceLabels?: boolean;
}

const CELL_SIZE = 64;

const BoardView: React.FC<BoardViewProps> = ({
  board, selectedFrom, selectedTo, onCellClick,
  legalMoves, showLegalHighlights = true, showForceLabels = true,
}) => {
  // Проекция силы нужна только если включено отображение лейблов W:/B:.
  // При выключенных лейблах — не считаем зря.
  const proj = showForceLabels ? applyCastleRule(projectForces(board), board) : null;

  // Стандартный вид: ранг 8 сверху, ранг 1 снизу.
  const rows = [...RANKS].reverse();

  return (
    <div data-testid="board-view" style={{
      display: 'inline-block',
      border: '2px solid #1a1a1a',
      backgroundColor: '#fff',
    }}>
      {rows.map((rank) => (
        <div key={rank} style={{ display: 'flex' }}>
          {FILES.map((file) => {
            const sq = toSquare(file, rank);
            const piece = board.get(sq);
            const fileIdx = FILES.indexOf(file);
            const isLight = (fileIdx + rank) % 2 !== 0;
            const castle = isCastle(sq);
            const wForce = proj ? sumForce(proj.get(sq)!.white) : 0;
            const bForce = proj ? sumForce(proj.get(sq)!.black) : 0;
            const isFrom = selectedFrom === sq;
            const isTo = selectedTo === sq;
            const isLegalTarget = showLegalHighlights && (legalMoves?.has(sq) ?? false);

            let bg = isLight ? '#f0d9b5' : '#b58863';
            if (castle) bg = '#c4c4c4';
            if (isFrom) bg = '#a3d9a5';
            if (isTo) bg = '#f5a3a3';

            const pieceIsWhite = piece?.color === PieceColor.WHITE;

            return (
              <div
                key={sq}
                data-testid={`cell-${sq}`}
                onClick={() => onCellClick(sq)}
                style={{
                  width: CELL_SIZE, height: CELL_SIZE,
                  backgroundColor: bg,
                  border: '1px solid rgba(0,0,0,0.25)',
                  position: 'relative',
                  cursor: 'pointer',
                  userSelect: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'sans-serif',
                  boxSizing: 'border-box',
                }}
              >
                {/* Координата клетки (мелким шрифтом в углу) */}
                <div style={{
                  position: 'absolute', top: 1, left: 3,
                  fontSize: 9, color: 'rgba(0,0,0,0.45)',
                  fontFamily: 'monospace',
                }}>{sq}</div>

                {/* Подсветка легальных ходов — жёлтая рамка-оверлей.
                    Не заливка, чтобы не путать с from (зелёный) / to (розовый). */}
                {isLegalTarget && (
                  <div
                    data-testid={`legal-${sq}`}
                    style={{
                      position: 'absolute', inset: 0,
                      border: '3px solid #ffd700',
                      pointerEvents: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                )}

                {/* Фигура — текстовый код в цветном «чипе» */}
                {piece && (
                  <div
                    data-testid={`piece-${sq}`}
                    style={{
                      backgroundColor: pieceIsWhite ? '#ffffff' : '#1a1a1a',
                      color: pieceIsWhite ? '#1a1a1a' : '#ffffff',
                      border: '1.5px solid #1a1a1a',
                      borderRadius: 4,
                      padding: '3px 7px',
                      fontWeight: 'bold',
                      fontSize: 14,
                      letterSpacing: 0.5,
                    }}
                  >
                    {PIECE_LABELS[piece.type]}
                  </div>
                )}

                {/* Лейбл сил под клеткой — только когда включён расчёт. */}
                {showForceLabels && (
                  <div
                    data-testid={`force-${sq}`}
                    style={{
                      position: 'absolute',
                      bottom: 1, left: 0, right: 0,
                      textAlign: 'center',
                      fontSize: 9,
                      color: '#222',
                      fontFamily: 'monospace',
                      backgroundColor: 'rgba(255,255,255,0.7)',
                      lineHeight: 1.1,
                    }}
                  >
                    W:{wForce} / B:{bForce}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default BoardView;
