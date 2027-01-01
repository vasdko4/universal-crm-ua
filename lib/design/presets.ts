import { newBlock, type Block } from '@/lib/design/blocks'
import type { Localized, Text, Values } from '@/lib/design/fields'
import type { TemplateId } from '@/lib/shop/templates'

/**
 * Ready home pages to start from. Texts promise nothing the shop may not keep:
 * no numbers, no delivery times, no "official".
 */

const t = (uk: string, ru: string): Localized => ({ uk, ru })

export type Preset = {
  id: string; label: Text; about: Text; build: () => Block[]
  /** A trade with its own needs: the template and the insides of the pages come along with the blocks. */
  kit?: { template: TemplateId; shop: Values }
}

const steps = () =>
  newBlock('steps', { title: t('Як замовити', 'Как заказать') }, [
    { title: t('Оберіть товар', 'Выберите товар'), text: t('Знайдіть потрібне в каталозі або через пошук', 'Найдите нужное в каталоге или через поиск') },
    { title: t('Оформіть замовлення', 'Оформите заказ'), text: t('Вкажіть контакти, доставку та спосіб оплати', 'Укажите контакты, доставку и способ оплаты') },
    { title: t('Дочекайтеся дзвінка', 'Дождитесь звонка'), text: t('Підтвердимо наявність і деталі', 'Подтвердим наличие и детали') },
    { title: t('Отримайте посилку', 'Получите посылку'), text: t('Огляньте товар під час отримання', 'Осмотрите товар при получении') },
  ])

const faq = () =>
  newBlock('faq', { title: t('Часті питання', 'Частые вопросы') }, [
    { title: t('Як дізнатися, чи є товар?', 'Как узнать, есть ли товар?'), text: t('Наявність указана на сторінці товару. Якщо сумніваєтеся, напишіть нам.', 'Наличие указано на странице товара. Если сомневаетесь, напишите нам.') },
    { title: t('Як повернути товар?', 'Как вернуть товар?'), text: t('Умови описані на сторінці «Обмін і повернення».', 'Условия описаны на странице «Обмен и возврат».') },
    { title: t('Де моє замовлення?', 'Где мой заказ?'), text: t('Статус видно в особистому кабінеті, номер накладної надішлемо після відправлення.', 'Статус виден в личном кабинете, номер накладной пришлём после отправки.') },
  ])

const question = () =>
  newBlock('cta', {
    title: t('Не знаєте, що обрати?', 'Не знаете, что выбрать?'),
    text: t('Напишіть нам: підкажемо та допоможемо оформити замовлення.', 'Напишите нам: подскажем и поможем оформить заказ.'),
    button: t('Контакти', 'Контакты'), link: '/kontakty',
    button2: t('До каталогу', 'В каталог'), link2: '/catalog',
  })
const fresh = (view: 'grid' | 'scroll' = 'grid') => newBlock('products', { title: t('Новинки', 'Новинки'), source: 'new', count: 8, view })
const reviews = () => newBlock('reviews')
const look = (block: Block, values: Block['look']): Block => ({ ...block, look: { ...block.look, ...values } })

export const PRESETS: readonly Preset[] = [
  {
    id: 'sales', label: ['Більше продажів', 'Больше продаж'], about: ['Товари, знижки, відгуки та питання', 'Товары, скидки, отзывы и вопросы'],
    build: () => [
      newBlock('hero'), newBlock('benefits'), newBlock('categories'), newBlock('popular'), newBlock('deal'), newBlock('discounts'),
      look(reviews(), { bg: 'soft' }), fresh(), steps(), faq(), look(question(), { bg: 'primary' }), newBlock('all'),
    ],
  },
  {
    id: 'story', label: ['Історія магазину', 'История магазина'], about: ['Більше фото та тексту, менше товарів', 'Больше фото и текста, меньше товаров'],
    build: () => [
      newBlock('hero'), newBlock('categories'),
      look(newBlock('media', {
        eyebrow: t('Про нас', 'О нас'), title: t('Магазин, якому довіряють', 'Магазин, которому доверяют'),
        text: t('Розкажіть тут, чим ви займаєтеся, як обираєте товари та чому до вас повертаються.', 'Расскажите здесь, чем вы занимаетесь, как выбираете товары и почему к вам возвращаются.'),
      }), { bg: 'soft' }),
      newBlock('popular'), newBlock('spotlight'), newBlock('benefits'), reviews(), newBlock('articles'), look(newBlock('contacts'), { bg: 'soft' }),
    ],
  },
  {
    id: 'landing', label: ['Посадкова сторінка', 'Посадочная страница'], about: ['Одна пропозиція від першого екрана до кнопки', 'Одно предложение от первого экрана до кнопки'],
    build: () => [
      newBlock('hero'), newBlock('benefits'), newBlock('spotlight'), steps(), look(reviews(), { bg: 'soft' }), fresh(), faq(),
      look(question(), { bg: 'deep' }),
    ],
  },
  {
    id: 'compact', label: ['Коротка', 'Короткая'], about: ['Одразу до товарів, для повторних покупців', 'Сразу к товарам, для постоянных покупателей'],
    build: () => [newBlock('categories'), newBlock('recent'), newBlock('popular'), fresh('scroll'), newBlock('discounts'), newBlock('all')],
  },
  {
    id: 'furniture', label: ['Меблевий магазин', 'Мебельный магазин'],
    about: [
      'Шаблон «Меблі», головна, фільтри за розмірами, схема розмірів у товарі, збірка та підйом у замовленні',
      'Шаблон «Мебель», главная, фильтры по размерам, схема размеров в товаре, сборка и подъём в заказе',
    ],
    build: () => [
      newBlock('hero'), newBlock('categories'), newBlock('popular'),
      look(newBlock('media', {
        eyebrow: t('Підбір', 'Подбор'), title: t('Допоможемо вписати меблі у вашу кімнату', 'Поможем вписать мебель в вашу комнату'),
        text: t(
          'Надішліть розміри кімнати або фото місця. Підкажемо, що стане за габаритами та пасуватиме за кольором.',
          'Пришлите размеры комнаты или фото места. Подскажем, что станет по габаритам и подойдёт по цвету.',
        ),
        button: t('Написати нам', 'Написать нам'), link: '/kontakty',
      }), { bg: 'soft' }),
      fresh(),
      newBlock('steps', { title: t('Як купити меблі', 'Как купить мебель') }, [
        { title: t('Зніміть розміри', 'Снимите размеры'), text: t('Виміряйте місце, двері та ліфт: великі речі мають пройти', 'Измерьте место, двери и лифт: крупные вещи должны пройти') },
        { title: t('Оберіть модель', 'Выберите модель'), text: t('У каталозі є фільтри за шириною, висотою та глибиною', 'В каталоге есть фильтры по ширине, высоте и глубине') },
        { title: t('Узгодьте деталі', 'Согласуйте детали'), text: t('Уточнимо наявність, колір, доставку та збірку', 'Уточним наличие, цвет, доставку и сборку') },
        { title: t('Огляньте й прийміть', 'Осмотрите и примите'), text: t('Перевірте комплект і поверхні під час отримання', 'Проверьте комплект и поверхности при получении') },
      ]),
      newBlock('discounts'), reviews(),
      newBlock('faq', { title: t('Питання про меблі', 'Вопросы о мебели') }, [
        { title: t('Чи поміститься річ у мене вдома?', 'Поместится ли вещь у меня дома?'), text: t('На сторінці товару впишіть розміри свого місця, і сайт порівняє їх із розмірами меблів.', 'На странице товара впишите размеры своего места, и сайт сравнит их с размерами мебели.') },
        { title: t('Чи можна замовити збірку?', 'Можно ли заказать сборку?'), text: t('Позначте потрібні послуги під час оформлення замовлення. Вартість підтвердить менеджер.', 'Отметьте нужные услуги при оформлении заказа. Стоимость подтвердит менеджер.') },
        { title: t('Чи такий колір, як на фото?', 'Такой ли цвет, как на фото?'), text: t('Екрани показують колір по-різному. Якщо відтінок важливий, напишіть нам до замовлення.', 'Экраны показывают цвет по-разному. Если оттенок важен, напишите нам до заказа.') },
      ]),
      look(question(), { bg: 'primary' }),
    ],
    kit: {
      template: 'furniture',
      shop: {
        pdSizes: true, pdPhoto: 'wide', pdView: 'open', ctFurniture: true, ctFilters: 'side',
        coServices: t('Збірка меблів\nПідйом на поверх', 'Сборка мебели\nПодъём на этаж'),
      },
    },
  },
]

/** Starting values of a new block, so it is visible at once and shows what to type. */
const STARTERS: Partial<Record<Block['type'], () => Block>> = {
  steps, faq, cta: question, products: () => fresh(),
  banner: () => newBlock('banner', { title: t('Заголовок банера', 'Заголовок баннера'), text: t('Коротко про пропозицію', 'Коротко о предложении'), button: t('До каталогу', 'В каталог'), link: '/catalog' }),
  media: () => newBlock('media', { title: t('Заголовок', 'Заголовок'), text: t('Розкажіть тут про товар або магазин.', 'Расскажите здесь о товаре или магазине.') }),
  text: () => newBlock('text', { title: t('Заголовок', 'Заголовок'), text: t('Ваш текст.', 'Ваш текст.') }),
  features: () =>
    newBlock('features', { title: t('Чому обирають нас', 'Почему выбирают нас') }, [
      { icon: 'truck', title: t('Доставка', 'Доставка'), text: t('Опишіть умови', 'Опишите условия') },
      { icon: 'shield', title: t('Гарантія', 'Гарантия'), text: t('Опишіть умови', 'Опишите условия') },
      { icon: 'card', title: t('Оплата', 'Оплата'), text: t('Опишіть способи', 'Опишите способы') },
      { icon: 'headphones', title: t('Підтримка', 'Поддержка'), text: t('Опишіть, як звернутися', 'Опишите, как обратиться') },
    ]),
  ticker: () =>
    newBlock('ticker', {}, [{ title: t('Ваша фраза', 'Ваша фраза') }, { title: t('Ще одна фраза', 'Ещё одна фраза') }]),
  countdown: () => newBlock('countdown', { title: t('Акція триває', 'Акция продолжается'), button: t('До акцій', 'К акциям'), link: '/promotions' }),
  chosenCategories: () => newBlock('chosenCategories', { title: t('Категорії', 'Категории') }),
  slider: () =>
    newBlock('slider', {}, [1, 2].map((n) => ({ title: t(`Слайд ${n}`, `Слайд ${n}`), text: t('Текст слайда', 'Текст слайда'), button: t('До каталогу', 'В каталог'), link: '/catalog' }))),
}

export const starterBlock = (type: Block['type']): Block => STARTERS[type]?.() ?? newBlock(type)

/** One-click colour sets for any template. */
export const COLOR_SETS: readonly { id: string; label: Text; colors: Record<string, string> }[] = [
  { id: 'indigo', label: ['Індиго', 'Индиго'], colors: { primary: '#4338ca', background: '#fafaff', card: '#ffffff', deep: '#1e1b4b', pop: '#fbbf24' } },
  { id: 'emerald', label: ['Смарагд', 'Изумруд'], colors: { primary: '#047857', background: '#f7fbf9', card: '#ffffff', deep: '#063b2d', pop: '#fcd34d' } },
  { id: 'coral', label: ['Корал', 'Коралл'], colors: { primary: '#c2410c', background: '#fffaf7', card: '#ffffff', deep: '#43170a', pop: '#fdba74' } },
  { id: 'rose', label: ['Троянда', 'Роза'], colors: { primary: '#be185d', background: '#fffafc', card: '#ffffff', deep: '#4a0d27', pop: '#f9a8d4' } },
  { id: 'sky', label: ['Небо', 'Небо'], colors: { primary: '#0369a1', background: '#f6fbff', card: '#ffffff', deep: '#0c2d48', pop: '#7dd3fc' } },
  { id: 'sand', label: ['Пісок', 'Песок'], colors: { primary: '#8a5a2b', background: '#fbf7f0', card: '#fffdf9', deep: '#3b2a1a', pop: '#e9c46a' } },
  { id: 'graphite', label: ['Графіт', 'Графит'], colors: { primary: '#18181b', background: '#fafafa', card: '#ffffff', deep: '#18181b', pop: '#a3e635' } },
  { id: 'night', label: ['Ніч', 'Ночь'], colors: { primary: '#818cf8', background: '#0f1220', card: '#181c2e', deep: '#090b14', pop: '#f0abfc' } },
  { id: 'black-gold', label: ['Чорне золото', 'Чёрное золото'], colors: { primary: '#d4af37', background: '#111111', card: '#1b1b1b', deep: '#000000', pop: '#d4af37' } },
]
