import React from 'react';
import { Square } from '../../logic/pieces';
import { CaptureDecision } from './captureRule';

interface DiagnosticPanelProps {
  from: Square | null;
  to: Square | null;
  /** Результат canCapture, если ход легален И на цели стоит враг. */
  decision: CaptureDecision | null;
  /** Сообщение об нелегальном ходе (target не входит в getLegalMoves). */
  legalMoveError: string | null;
  /** True если ход легален и target пуст (не взятие). */
  legalMoveOk: boolean;
}

const DiagnosticPanel: React.FC<DiagnosticPanelProps> = ({
  from, to, decision, legalMoveError, legalMoveOk,
}) => {
  return (
    <div data-testid="diagnostic-panel" style={{
      padding: 12, backgroundColor: '#fff', border: '2px solid #999',
      borderRadius: 4, minHeight: 90,
    }}>
      <div style={{ fontSize: 12, fontWeight: 'bold', marginBottom: 6 }}>
        Диагностика хода
      </div>

      {!from && (
        <div style={{ fontSize: 12, color: '#666' }}>
          Кликни клетку с фигурой — это будет <code>from</code>.
        </div>
      )}

      {from && !to && (
        <div style={{ fontSize: 12, color: '#666' }}>
          From: <code>{from}</code>. Теперь кликни целевую клетку — это будет <code>to</code>.
          Жёлтые рамки на доске показывают легальные ходы по правилам фигуры.
        </div>
      )}

      {/* Нелегальный ход — приоритетнее, чем canCapture */}
      {from && to && legalMoveError && (
        <div data-testid="legal-move-error" style={{
          padding: '6px 10px', backgroundColor: '#fff3cd',
          border: '1px solid #f0ad4e', borderRadius: 4,
        }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 4 }}>
            <code style={{ fontSize: 13 }}>{from} → {to}</code>
            <span style={{
              padding: '3px 12px', borderRadius: 4, fontWeight: 'bold', fontSize: 12,
              backgroundColor: '#dc3545', color: '#fff',
            }}>НЕЛЕГАЛЬНЫЙ ХОД</span>
          </div>
          <div style={{ fontSize: 12, color: '#856404' }}>
            ⚠ {legalMoveError}
          </div>
        </div>
      )}

      {/* Легальный ход на пустую клетку (не взятие) */}
      {from && to && !legalMoveError && legalMoveOk && (
        <div data-testid="legal-move-ok">
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 4 }}>
            <code style={{ fontSize: 13 }}>{from} → {to}</code>
            <span style={{
              padding: '3px 12px', borderRadius: 4, fontWeight: 'bold', fontSize: 12,
              backgroundColor: '#28a745', color: '#fff',
            }}>ЛЕГАЛЬНЫЙ ХОД</span>
          </div>
          <div style={{ fontSize: 12, color: '#222' }}>
            Целевая клетка пуста — это просто перемещение, без взятия.
          </div>
        </div>
      )}

      {/* Легальный ход + враг → результат canCapture */}
      {from && to && !legalMoveError && decision && (
        <div data-testid="capture-result" data-allowed={decision.allowed ? 'true' : 'false'}>
          <div style={{
            display: 'flex', gap: 12, alignItems: 'center', marginBottom: 6,
          }}>
            <code style={{ fontSize: 13 }}>{from} → {to}</code>
            <span style={{
              padding: '3px 12px', borderRadius: 4, fontWeight: 'bold', fontSize: 12,
              backgroundColor: decision.allowed ? '#28a745' : '#dc3545',
              color: '#fff',
            }}>
              {decision.allowed ? 'ВЗЯТИЕ РАЗРЕШЕНО' : 'ВЗЯТИЕ ЗАПРЕЩЕНО'}
            </span>
          </div>
          <div style={{ fontSize: 12, marginBottom: 4 }}>
            Силы на <code>{to}</code>:{' '}
            <span data-testid="white-force">белые = {decision.whiteForce}</span>
            {' / '}
            <span data-testid="black-force">чёрные = {decision.blackForce}</span>
          </div>
          <div data-testid="reason" style={{ fontSize: 12, color: '#222' }}>
            <b>Причина:</b> {decision.reason}
          </div>
        </div>
      )}
    </div>
  );
};

export default DiagnosticPanel;
