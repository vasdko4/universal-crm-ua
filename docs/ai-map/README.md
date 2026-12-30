# Карта проекта для ИИ и разработчиков

Начинать поиск отсюда. Карта отвечает на вопросы «где это лежит», «кто это вызывает», «какие таблицы затронет правка» без чтения всего репозитория.

## Быстрый поиск

```bash
pnpm map:find settlePayment
```

Вместо `settlePayment` подставляется имя функции, путь к файлу, таблица (`orders`), маршрут (`/api/track`) или переменная окружения (`CRON_SECRET`). Если точного совпадения нет, команда покажет похожие.

Без установленных зависимостей подходит обычный `grep`: в файлах `.jsonl` одна запись занимает одну строку.

```bash
grep '"name":"settlePayment"' docs/ai-map/functions.jsonl
```

## Файлы карты

| Файл | Что внутри | Когда открывать |
|---|---|---|
| [MODULES.md](MODULES.md) | Модули, их файлы, таблицы и зависимости | Понять, где живёт фича |
| [FUNCTIONS.md](FUNCTIONS.md) | Все функции с номерами строк | Просмотреть список глазами |
| [DATABASE.md](DATABASE.md) | Таблицы, колонки, индексы, связи, кто читает и пишет | Любая правка данных |
| [ROUTES.md](ROUTES.md) | API, страницы, серверные действия с проверками доступа, env | Вопросы безопасности и API |
| `functions.jsonl` | Функция: сигнатура, проверки, чтение и запись таблиц, вызовы, кто вызывает, тесты | `grep`, `map:find` |
| `files.jsonl` | Файл: экспорты, импорты, кто импортирует, тесты | `grep`, `map:find` |
| `routes.jsonl`, `database.json` | То же, что в `.md`, для машинной обработки | Скрипты |

Файлы MODULES, FUNCTIONS, DATABASE, ROUTES и все `.jsonl`/`.json` создаёт `pnpm map`. Править их руками нельзя. Этот README написан вручную.

Файлы большие (`functions.jsonl` около 900 КБ). ИИ не стоит читать их целиком: нужен `map:find` или `grep`.

## Ключевые цепочки

**Заказ с витрины.** `components/shop/checkout-flow.tsx` или `POST /api/v1/orders` → `createStorefrontOrder` (`app/actions/shop.ts`) → `validateCheckoutInput` → `reservePromoUsageForOrder` → запись `orders`, `order_items`, `customers` → для оплаты при получении `applyOrderFulfillment` (склад), для онлайн-оплаты создаётся счёт шлюза и заказ ждёт в `pending_payment`.

**Оплата.** `/api/payments/{wayforpay,monobank,liqpay}/callback` → проверка подписи или повторный запрос статуса → `settlePayment` (`lib/payments/settle.ts`) → `finalizePaidOrder` → `claimAndFulfillPaidOrder` (склад, промокод, уведомления) → GA4, чек Checkbox, Google Ads. Все пути оплаты сходятся в `settlePayment`.

**Возврат.** `refundOrder` (`app/actions/orders.ts`) → `refundPayment` (`app/actions/payments.ts`) → резерв `pending_refund_amount` → шлюз → `restoreStockOnce` и освобождение промокода при полном возврате.

**Смена статуса.** `updateOrderStatus` (`app/actions/orders.ts`) → `isOrderStatusTransitionAllowed` → `restoreStockOnce` или повторное списание → `notifyShippedOrder`.

**Доставка.** `createTtnForOrder` (`app/actions/ttn.ts`) → API Новой Почты → `orders.tracking_number`. Статусы обновляет `/api/cron/delivery-sync`.

**Доступ в админку.** `proxy.ts` (заголовки, CSP) → `app/admin/layout.tsx` → `requirePermission` на странице → `assertPermission` или `assertWritePermission` в каждом серверном действии (`lib/session.ts`).

**Настройки.** Строка `store_settings` с `id = 1` → `lib/store-settings.ts` → `lib/store-settings-normalize.ts`. Секреты внутри зашифрованы через `lib/secrets.ts`.

## Как обновлять

```bash
pnpm map
```

Запускать после добавления, переноса или удаления функций, файлов, таблиц и маршрутов. `pnpm map --check` ничего не пишет и завершается с ошибкой, если карта устарела. В CI проверка не включена: номера строк меняются почти при каждой правке.

Новый файл без модуля попадёт в `unassigned`, и генератор предупредит об этом. Правила модулей лежат в `scripts/ai-map-modules.mjs`.

## Чего карта не видит

- Вызовы через строковые имена, `fetch('/api/…')` из браузера и ссылки на страницы.
- Таблицы, имя которых собирается в переменной (например, резервная копия перебирает все таблицы).
- Проверки прав в layout и в функциях из других файлов: колонка «Проверки» учитывает только сам обработчик и помощников того же файла.
- Вложенные функции отдельно не индексируются. Их имена лежат в поле `inner` родительской функции.
- «0 вызовов» означает «не найдено статически», а не «можно удалять».

Оценка защиты, подтверждённые ошибки и список доработок: [аудит от 2026-12-30](../audits/2026-12-30-project-audit.md).
