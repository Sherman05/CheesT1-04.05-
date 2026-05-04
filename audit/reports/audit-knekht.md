# Отчёт §3 — Knekht & Ver Knekht (projectForces)

Дата: 2026-05-03
Файл: `src/__tests__/audit/knekht.test.ts`
Команда: `npx vitest run src/__tests__/audit/knekht.test.ts`

## Сводка
- Всего тестов: **12**
- Зелёных: **12**
- Красных: 0
- Pending: 0
- Длительность: 942 мс

## Перечень
| ID | Описание | Статус |
|---|---|---|
| KN-P1 | белый Knekht на e4 → {e4, d4, f4, e3, e5} | ✅ |
| KN-P2 | белый Knekht на a4 (край) → {a4, a3, a5, b4} | ✅ |
| KN-P3 | белый Knekht на a1 (угол) → {a1, a2, b1} | ✅ |
| KN-P4 | чёрный Knekht на e5 → {e5, d5, f5, e4, e6} | ✅ |
| KN-P5 | Ver Knekht на e4 — та же зона, что и Knekht | ✅ |
| KN-N1 | белый Knekht на e4 — НЕ d3, d5, f3, f5 | ✅ |
| KN-N2 | Ver Knekht на e4 — НЕ d3, d5, f3, f5 | ✅ |
| KN-N3 | Knekht на b2 — НЕ a1, a3, c1, c3 | ✅ |
| KN-N4 | белый Knekht на e2 — НЕ e4 (длинный прыжок) | ✅ |
| KN-N5 | белый Knekht на a2 — НЕ a4 | ✅ |
| KN-N6 | чёрный Knekht на e7 — НЕ e5 | ✅ |
| KN-N7 | Ver Knekht на e2 — НЕ e4 | ✅ |

## Найденные баги
Нет.

## Замечания
- Билдер реализовал длинный прыжок Кнехта/VK как `MoveDef` с `projectsForce: false` и `fromRanks` ограничением — корректное разделение «ходовая клетка» vs «силовая клетка».
- Самопокрытие (Knekht защищает свою клетку) подтверждено всеми позитивными тестами.
- Ver Knekht проецирует силу идентично Knekht — соответствует принятым правилам §1.2 плана.
