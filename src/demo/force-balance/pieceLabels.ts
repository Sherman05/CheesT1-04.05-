// Текстовые коды фигур chess-T1 на русском (по терминологии заказчика).
// Используются в UI вместо Unicode-символов.

import { PieceType } from '../../logic/pieces';

export const PIECE_LABELS: Record<PieceType, string> = {
  [PieceType.KING]: 'Кр',
  [PieceType.KONNET]: 'Кт',
  [PieceType.PRINCE]: 'Пр',
  [PieceType.RITTER]: 'Рт',
  [PieceType.VER_KNEKHT]: 'ВК',
  [PieceType.KNEKHT]: 'Кн',
  [PieceType.SCOUT]: 'Рз',
};
