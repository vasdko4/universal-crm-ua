import type { Locale } from '../config'

/** Names the install writes into the database in Ukrainian: built-in roles and payment methods. */
const RU: Record<string, string> = {
  'Адміністратор': 'Администратор',
  'Повний доступ до всіх модулів': 'Полный доступ ко всем модулям',
  'Керування замовленнями, товарами, клієнтами': 'Управление заказами, товарами, клиентами',
  'Керування контентом і маркетингом': 'Управление контентом и маркетингом',
  'Покупець': 'Покупатель',
  'Клієнт магазину (без доступу в адмінку)': 'Клиент магазина (без доступа в админку)',
  'Накладений платіж': 'Наложенный платеж',
  'Онлайн-оплата (платіжні шлюзи)': 'Онлайн-оплата (платежные шлюзы)',
  'Оплата за реквізитами': 'Оплата по реквизитам',
}

/** A built-in name in the language of the admin; a name the owner typed stays as it is. */
export function stockName(text: string, locale: Locale): string {
  return (locale === 'ru' && RU[text]) || text
}
