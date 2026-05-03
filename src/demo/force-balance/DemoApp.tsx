// Корневой компонент DEMO «баланс сил». Изолирован от основного приложения:
// своё локальное состояние, никакого Zustand store. Закрывается через onExit.

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BoardState, Square } from '../../logic/pieces';
import { canCapture, CaptureDecision } from './captureRule';
import { getLegalMoves } from './legalMoves';
import { checkPlacement } from './restrictions';
import BoardView from './BoardView';
import Palette, { PaletteMode } from './Palette';
import PresetsPanel from './PresetsPanel';
import DiagnosticPanel from './DiagnosticPanel';

interface DemoAppProps {
  onExit: () => void;
}

const DemoApp: React.FC<DemoAppProps> = ({ onExit }) => {
  const [board, setBoard] = useState<BoardState>(() => new Map());
  const [selectedFrom, setSelectedFrom] = useState<Square | null>(null);
  const [selectedTo, setSelectedTo] = useState<Square | null>(null);
  const [paletteMode, setPaletteMode] = useState<PaletteMode>(null);
  const [placementError, setPlacementError] = useState<string | null>(null);
  const [highlightMovesEnabled, setHighlightMovesEnabled] = useState(true);
  const [forceCalcEnabled, setForceCalcEnabled] = useState(true);

  // Auto-clear placement error after 3 seconds.
  useEffect(() => {
    if (!placementError) return;
    const t = setTimeout(() => setPlacementError(null), 3000);
    return () => clearTimeout(t);
  }, [placementError]);

  // Легальные ходы для текущей выбранной from-фигуры (для подсветки).
  const legalMoves = useMemo<Set<Square>>(() => {
    if (!selectedFrom) return new Set();
    const piece = board.get(selectedFrom);
    if (!piece) return new Set();
    return getLegalMoves(piece, selectedFrom, board);
  }, [board, selectedFrom]);

  // Решение по from→to разделяется на три случая:
  //   - illegal: target не входит в getLegalMoves
  //   - legal-move: target пуст и легален → не взятие, просто ход
  //   - capture-decision: target занят врагом → запускаем canCapture
  let decision: CaptureDecision | null = null;
  let legalMoveError: string | null = null;
  let legalMoveOk = false;
  if (selectedFrom && selectedTo) {
    if (!legalMoves.has(selectedTo)) {
      legalMoveError = 'Нелегальный ход для этой фигуры по правилам игры';
    } else if (!board.has(selectedTo)) {
      legalMoveOk = true;
    } else {
      decision = canCapture(board, selectedFrom, selectedTo);
    }
  }

  const handleCellClick = useCallback((sq: Square) => {
    if (paletteMode === 'erase') {
      setBoard((prev) => {
        const next = new Map(prev);
        next.delete(sq);
        return next;
      });
      return;
    }
    if (paletteMode !== null) {
      // Палитра: проверяем размещение через checkPlacement.
      const m = paletteMode;
      const check = checkPlacement(m, sq, board);
      if (!check.allowed) {
        setPlacementError(check.reason);
        return;
      }
      setPlacementError(null);
      setBoard((prev) => {
        const next = new Map(prev);
        next.set(sq, m);
        return next;
      });
      return;
    }
    // Pointer mode: формируем пару from/to.
    if (!selectedFrom || selectedTo) {
      setSelectedFrom(sq);
      setSelectedTo(null);
    } else if (sq === selectedFrom) {
      setSelectedFrom(null);
      setSelectedTo(null);
    } else {
      setSelectedTo(sq);
    }
  }, [paletteMode, selectedFrom, selectedTo, board]);

  const loadPreset = useCallback((preset: BoardState) => {
    setBoard(new Map(preset));
    setSelectedFrom(null);
    setSelectedTo(null);
    setPaletteMode(null);
    setPlacementError(null);
  }, []);

  const clearBoard = useCallback(() => {
    setBoard(new Map());
    setSelectedFrom(null);
    setSelectedTo(null);
    setPlacementError(null);
  }, []);

  return (
    <div data-testid="demo-app" style={{
      width: '100vw', height: '100vh', overflow: 'auto',
      backgroundColor: '#f0f0f0', padding: 12, boxSizing: 'border-box',
      display: 'flex', flexDirection: 'column', gap: 10,
      fontFamily: 'sans-serif',
    }}>
      <header style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>
          Демо: баланс сил chess-T1 (proof of concept)
        </h2>
        <button
          data-testid="demo-exit"
          onClick={onExit}
          style={{
            padding: '6px 14px', cursor: 'pointer', fontSize: 13,
            border: '1px solid #999', borderRadius: 4, backgroundColor: '#fff',
          }}
        >← Назад в основное приложение</button>
      </header>

      <PresetsPanel onLoad={loadPreset} />

      <Palette
        current={paletteMode}
        onChange={setPaletteMode}
        onClear={clearBoard}
      />

      {/* Тулбар режимов отображения */}
      <div data-testid="mode-toolbar" style={{
        display: 'flex', gap: 16, padding: '6px 10px',
        backgroundColor: '#e5e5e5', border: '1px solid #999', borderRadius: 4,
      }}>
        <label style={{ fontSize: 12, cursor: 'pointer' }}>
          <input
            type="checkbox"
            data-testid="toggle-highlight-moves"
            checked={highlightMovesEnabled}
            onChange={(e) => setHighlightMovesEnabled(e.target.checked)}
          />
          {' '}Подсветка ходов (п.1 ТЗ)
        </label>
        <label style={{ fontSize: 12, cursor: 'pointer' }}>
          <input
            type="checkbox"
            data-testid="toggle-force-calc"
            checked={forceCalcEnabled}
            onChange={(e) => setForceCalcEnabled(e.target.checked)}
          />
          {' '}Расчёт сил на клетках (п.2 ТЗ)
        </label>
      </div>

      {/* Плашка ошибки размещения — показывается 3 секунды */}
      {placementError && (
        <div data-testid="placement-error" style={{
          padding: '8px 12px', backgroundColor: '#fff3cd',
          border: '1px solid #f0ad4e', borderRadius: 4,
          fontSize: 12, color: '#856404',
        }}>
          ⚠ {placementError}
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <BoardView
          board={board}
          selectedFrom={selectedFrom}
          selectedTo={selectedTo}
          onCellClick={handleCellClick}
          legalMoves={legalMoves}
          showLegalHighlights={highlightMovesEnabled}
          showForceLabels={forceCalcEnabled}
        />
        <div style={{ flex: 1, minWidth: 280 }}>
          <DiagnosticPanel
            from={selectedFrom}
            to={selectedTo}
            decision={decision}
            legalMoveError={legalMoveError}
            legalMoveOk={legalMoveOk}
          />
        </div>
      </div>
    </div>
  );
};

export default DemoApp;
