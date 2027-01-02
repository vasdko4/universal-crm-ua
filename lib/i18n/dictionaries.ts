import type { Locale } from './config'

export type Dictionary = {
  common: {
    search: string
    searchPlaceholder: string
    catalog: string
    cart: string
    account: string
    home: string
    all: string
    categories: string
    menu: string
    close: string
    loading: string
    currency: string
    back: string
    apply: string
    reset: string
    yes: string
    no: string
    anonymous: string
    next: string
    page: string
    previousPhoto: string
    nextPhoto: string
    closeContacts: string
    contactUs: string
    phone: string
    showMore: string
    loadFailed: string
    notNowThanks: string
  }
  nav: {
    catalog: string
    allProducts: string
    goToCategory: string
    promotions: string
    menu: string
    categories: string
    articles: string
    searchPlaceholder: string
    searchNoResults: string
    searchViewAll: string
    account: string
    cart: string
  }
  articles: {
    title: string
    subtitle: string
    all: string
    readMinutes: string
    empty: string
    backToList: string
    related: string
    notFound: string
    author: string
    categoryNames: Record<string, string>
    tagNames: Record<string, string>
  }
  header: {
    login: string
    profile: string
    logout: string
    myOrders: string
    chooseLanguage: string
    chooseLanguageDesc: string
  }
  home: {
    popular: string
    newArrivals: string
    allProducts: string
    viewAll: string
    heroTitle: string
    heroSubtitle: string
    shopNow: string
  }
  catalog: {
    title: string
    filters: string
    sort: string
    sortPopular: string
    sortCheap: string
    sortExpensive: string
    sortNew: string
    sortPriceAsc: string
    sortPriceDesc: string
    view: string
    viewGrid: string
    viewList: string
    found: string
    priceFrom: string
    priceTo: string
    inStockOnly: string
    discountOnly: string
    resetFilters: string
    apply: string
    price: string
    nothingFound: string
    nothingFoundDesc: string
    showing: string
    resultsFor: string
    searchCategories: string
    searchCategoriesNoResults: string
    viewAllInCategory: string
    viewAllPromotions: string
    subcategoriesCountOne: string
    subcategoriesCountFew: string
    subcategoriesCountMany: string
    subcategoryBadge: string
  }
  product: {
    addToCart: string
    buy: string
    buyNow: string
    inStock: string
    outOfStock: string
    comingSoon: string
    preorder: string
    preorderCta: string
    description: string
    characteristics: string
    reviews: string
    questions: string
    sku: string
    relatedProducts: string
    frequentlyBoughtTogether: string
    thisItem: string
    addSelectedToCart: string
    priceFrom: string
    writeReview: string
    askQuestion: string
    noReviews: string
    addToFavorites: string
    removeFromFavorites: string
    noPhoto: string
    chooseSize: string
    popularBadge: string
    quantity: string
    decrease: string
    increase: string
    enlargePhoto: string
    inStockCount: string
    lowStockBand: string
    unitsShort: string
    purchasedOne: string
    purchasedFew: string
    purchasedMany: string
    selectVariant: string
    chooseOption: string
    outOfStockOption: string
    notAvailable: string
    addedToCart: string
    addedToCartVariant: string
    deliveryUkraine: string
    officialWarranty: string
    recentlyViewed: string
    promoTimerLabel: string
    promoCheckoutHint: string
    promoBadge: string
    promoNoEndDate: string
    cancel: string
    noDescription: string
    cm: string
    sizesTitle: string
    fitTitle: string
    fitHint: string
    fitYes: string
    fitPart: string
    fitNo: string
    rating: string
    yourName: string
    yourNamePlaceholder: string
    pros: string
    cons: string
    comment: string
    submitReview: string
    submitQuestion: string
    sending: string
    reviewSent: string
    questionSent: string
    questionLabel: string
    noReviewsYet: string
    noQuestionsYet: string
    storeReply: string
    stockAlertTitle: string
    stockAlertButton: string
    stockAlertDone: string
    verifiedPurchase: string
    reviewPhotos: string
    reviewPhotosHint: string
    reviewPhotosFailed: string
    removePhoto: string
    reviewPhotoAlt: string
    answer: string
    error: string
  }
  oneClick: {
    button: string
    title: string
    subtitle: string
    nameLabel: string
    namePlaceholder: string
    phoneLabel: string
    phonePlaceholder: string
    paymentNote: string
    submit: string
    submitting: string
    invalidName: string
    invalidPhone: string
    successTitle: string
    successOrderNumber: string
    successHint: string
    close: string
  }
  favorites: {
    title: string
    empty: string
    emptyDesc: string
    toCatalog: string
    signInHint: string
  }
  cart: {
    title: string
    unavailable: string
    removeUnavailable: string
    empty: string
    emptyDesc: string
    continueShopping: string
    total: string
    subtotal: string
    checkout: string
    remove: string
    quantity: string
    goToCatalog: string
    inStock: string
    itemsCount: string
    delivery: string
    deliveryByCarrier: string
    deliveryFree: string
    deliveryAtCheckout: string
    toPay: string
    minOrderPrefix: string
    minOrderAddMore: string
    increase: string
    decrease: string
  }
  checkout: {
    title: string
    step: string
    contactInfo: string
    firstName: string
    lastName: string
    phone: string
    email: string
    emailOptional: string
    firstNamePlaceholder: string
    lastNamePlaceholder: string
    phonePlaceholder: string
    emailPlaceholder: string
    delivery: string
    npSubtitle: string
    ukrSubtitle: string
    deliveryGeneric: string
    payment: string
    city: string
    cityPlaceholder: string
    branchType: string
    branch: string
    postomat: string
    branchPlaceholder: string
    postomatPlaceholder: string
    ukrCityPlaceholder: string
    ukrIndex: string
    ukrIndexPlaceholder: string
    indexPrefix: string
    address: string
    index: string
    codSubtitle: string
    onlineSubtitle: string
    requisitesSubtitle: string
    requisitesManagerContact: string
    comment: string
    commentPlaceholder: string
    services: string
    servicesHint: string
    placeOrder: string
    submitting: string
    terms: string
    orderSummary: string
    yourOrder: string
    itemsCount: string
    deliveryByCarrier: string
    deliveryFree: string
    deliveryAtCheckout: string
    toPay: string
    minOrderPrefix: string
    minOrderAddMore: string
    promoLabel: string
    promoPlaceholder: string
    promoApply: string
    promoRemove: string
    promoApplied: string
    discount: string
    max: string
    pcs: string
    remove: string
    increase: string
    decrease: string
    quantity: string
    emptyTitle: string
    emptyDesc: string
    toCatalog: string
    success: string
    successTitle: string
    successDesc: string
    orderNumber: string
    orderNumberLabel: string
    successContact: string
    orderComposition: string
    requisitesTitle: string
    copyRequisites: string
    requisitesCopied: string
    requisitesHint: string
    goToPayment: string
    paymentLinkCreating: string
    paymentLinkCreatingDesc: string
    goToPaymentPage: string
    myOrders: string
    continueShopping: string
    required: string
    savedAddresses: string
    selectAddress: string
    saveAddress: string
    mNovaPoshta: string
    mUkrposhta: string
    mCod: string
    mOnline: string
    mRequisites: string
    errFirstName: string
    errLastName: string
    errPhone: string
    errDelivery: string
    errCity: string
    errPostomat: string
    errBranch: string
    errUkrCity: string
    errUkrIndex: string
    mCourier: string
    mNpCourier: string
    npCourierSubtitle: string
    npCourierFixed: string
    street: string
    streetPlaceholder: string
    house: string
    errStreet: string
    errHouse: string
    zoneChecking: string
    zoneInside: string
    zoneUnknown: string
    zoneOutside: string
    zoneNpCourier: string
    zoneNpBranch: string
    mCodCourier: string
    codCourierSubtitle: string
    courierSubtitle: string
    courierPriceLater: string
    courierFlat: string
    courierCities: string
    courierFlatPlaceholder: string
    courierAddress: string
    courierAddressPlaceholder: string
    errCourierAddress: string
    errPayment: string
    noPaymentMethods: string
    cityManual: string
    errGeneric: string
    secureCheckout: string
    trustFreeShipping: string
    trustReturn: string
    trustSecurePayment: string
  }
  pay: {
    successTitle: string
    successDesc: string
    myOrders: string
    orderPaymentTitle: string
    payVia: string
    toPay: string
    goToPayment: string
    checkStatus: string
    backToCheckout: string
    gatewayNote: string
    demoNote: string
    statusFailed: string
    statusFailedRetry: string
    statusPending: string
    autoChecking: string
    orderDetails: string
  }
  footer: {
    info: string
    catalog: string
    contacts: string
    followUs: string
    rights: string
    terms: string
    privacy: string
    returns: string
    delivery: string
    about: string
    forCustomers: string
    account: string
    myOrders: string
    country: string
    workingHours: string
  }
  account: {
    title: string
    orders: string
    noOrders: string
    orderNumber: string
    status: string
    date: string
    total: string
    navProfile: string
    navOrders: string
    navFavorites: string
    navAddresses: string
    navAdmin: string
    navPromos: string
    promosTitle: string
    promosEmpty: string
    promoCopy: string
    promoCopied: string
    promoUsed: string
    promoMinOrder: string
    promoUntil: string
    promoNoExpiry: string
    promoUsesLeft: string
    logout: string
    greeting: string
    addressesTitle: string
    addressesEmpty: string
    addAddress: string
    editAddress: string
    deleteAddress: string
    addressLabel: string
    addressLabelPlaceholder: string
    firstName: string
    lastName: string
    phone: string
    deliveryMethod: string
    novaPoshta: string
    ukrposhta: string
    city: string
    branch: string
    branchType: string
    branchOption: string
    postomatOption: string
    postIndex: string
    setDefault: string
    defaultBadge: string
    save: string
    cancel: string
    saving: string
    deleteConfirm: string
    addressSaved: string
    addressDeleted: string
    genericError: string
    // Orders list & detail (app/(shop)/account/(protected)/orders/**)
    noOrdersDescription: string
    goToCatalog: string
    itemsCountUnit: string
    orderDetailsButton: string
    backToOrders: string
    orderHeading: string
    recipientAndDelivery: string
    trackingNumber: string
    notShippedYet: string
    recipientName: string
    emailShort: string
    shippedTo: string
    discount: string
    grandTotal: string
    ordersLoadError: string
    newerOrders: string
    olderOrders: string
    tryAgain: string
    ordersDescription: string
    addressesDescription: string
    promosDescription: string
    // Account dashboard (app/(shop)/account/(protected)/page.tsx)
    navDashboard: string
    statOrders: string
    statTotalSpent: string
    statActivePromos: string
    recentOrdersTitle: string
    viewAllOrders: string
    quickAccessTitle: string
    editProfile: string
    notSpecified: string
  }
  // Order receipt (components/orders/order-receipt.tsx)
  receipt: {
    sectionTitle: string
    show: string
    hide: string
    checkNumber: string
    goods: string
    discount: string
    delivery: string
    total: string
    print: string
    fiscalLabel: string
    nonFiscalLabel: string
    thankYou: string
  }
  // Personal profile form (components/shop/profile-form.tsx)
  profile: {
    sectionTitle: string
    sectionDescription: string
    nameLabel: string
    nameRequired: string
    phoneImmutableNote: string
    saveError: string
    savedLabel: string
    emailLabel: string
    googleLockedMessage: string
    newEmailLabel: string
    newEmailHint: string
    newEmailRequired: string
    codeSentTo: string
    sendCodeError: string
    codeFromEmail: string
    codeRequired: string
    confirmButton: string
    invalidCode: string
    emailChanged: string
    passwordSectionTitle: string
    passwordSectionHint: string
    googlePasswordLockedMessage: string
    sendPasswordCodeButton: string
    passwordCodeSentTo: string
    newPasswordLabel: string
    passwordTooShort: string
    confirmPasswordButton: string
    passwordChanged: string
    changeEmailButton: string
    confirmNewPasswordLabel: string
    passwordsMismatch: string
    passwordUnavailableMessage: string
    googleAccountBadge: string
    currentPasswordLabel: string
    currentPasswordHint: string
    currentPasswordRequired: string
    oldEmailCodeLabel: string
    oldEmailCodeHint: string
    sendOldEmailCodeButton: string
    oldEmailCodeRequired: string
  }
  cookieConsent: {
    message: string
    accept: string
    decline: string
  }
  // Fallback <title>/description shown when the admin hasn't filled in
  // Настройки → SEO (custom values there are a single global string and are
  // shown as-is regardless of locale, by design — only these defaults follow
  // the visitor's language). See generateMetadata() in app/layout.tsx.
  seoDefaults: {
    defaultStoreName: string
    onlineStoreSuffix: string
    defaultDescription: string
    defaultKeyword: string
  }
  // Error strings generated in server actions (app/actions/shop.ts,
  // app/actions/promotions.ts) and shown to the shopper as-is — these must be
  // resolved via getLocale() server-side since, unlike static page text, they
  // are only ever built once, at the moment of the error, not re-rendered
  // per-locale by the page.
  chat: {
    title: string
    close: string
    greeting: string
    offline: string
    name: string
    contact: string
    message: string
    send: string
    tooFast: string
    needContact: string
    failed: string
  }
  unsubscribe: {
    title: string
    text: string
    button: string
    done: string
    failed: string
    badLink: string
  }
  serverErrors: {
    rateLimitOrders: string
    rateLimitGeneric: string
    someItemsUnavailable: string
    variantUnavailable: string
    variantOutOfStock: string
    productOutOfStock: string
    orderNotFound: string
    orderPaidViaGateway: string
    paymentInvoiceFailed: string
    reviewTextRequired: string
    questionRequired: string
    promoCodeRequired: string
    cartEmpty: string
    promoNotFound: string
    promoInactive: string
    promoNotYetActive: string
    promoExpired: string
    promoUsageLimitReached: string
    promoMinOrder: string
    promoNotApplicable: string
    promoNoDiscount: string
    tooManyItems: string
    invalidCartItem: string
    invalidQuantity: string
    invalidVariant: string
    invalidPrice: string
    nameAndPhoneRequired: string
    invalidPhone: string
    invalidEmail: string
    deliveryMethodRequired: string
    deliveryPlaceRequired: string
    courierOutside: string
    paymentMethodRequired: string
    invalidDeliveryMethod: string
    invalidPaymentMethod: string
    codRequiresBranchDelivery: string
    productNotFound: string
  }
  notFoundPage: {
    title: string
    heading: string
    description: string
    homeButton: string
    catalogButton: string
  }
  auth: {
    loginTitle: string
    loginNoAccount: string
    loginRegisterLink: string
    registerTitle: string
    registerHasAccount: string
    registerLoginLink: string
    forgotTitle: string
    forgotDescription: string
    forgotBackToLogin: string
    emailLabel: string
    passwordLabel: string
    newPasswordLabel: string
    forgotPasswordLink: string
    nameLabel: string
    phoneLabel: string
    otpLabel: string
    minPasswordHint: string
    loginButton: string
    registerButton: string
    sendCodeButton: string
    resetPasswordButton: string
    resendCodeButton: string
    tooManyAttempts: string
    invalidCredentials: string
    nameRequired: string
    invalidPhoneFormat: string
    passwordTooShort: string
    phoneAlreadyRegistered: string
    userAlreadyExists: string
    registrationError: string
    codeSent: string
    couldNotSendCode: string
    otpMustBe6Digits: string
    invalidOrExpiredCode: string
    phoneRequiredTitle: string
    phoneRequiredDescription: string
    phoneSave: string
    phoneSaveError: string
    phoneExit: string
    continueWithGoogle: string
    googleFailed: string
    orDivider: string
    dialogTitle: string
    tabLogin: string
    tabRegister: string
    emailDomainError: string
    verifyEmailTitle: string
    verifyEmailDescription: string
    verifyEmailButton: string
    verifyEmailBanner: string
    verifyEmailOpen: string
    emailVerified: string
  }
  errorPage: {
    label: string
    heading: string
    description: string
    retry: string
    home: string
  }
}

const uk: Dictionary = {
  common: {
    search: 'Пошук',
    searchPlaceholder: 'Пошук товарів...',
    catalog: 'Каталог',
    cart: 'Кошик',
    account: 'Кабінет',
    home: 'Головна',
    all: 'Усі',
    categories: 'Категорії',
    menu: 'Меню',
    close: 'Закрити',
    loading: 'Завантаження...',
    currency: '₴',
    back: 'Назад',
    apply: 'Застосувати',
    reset: 'Скинути',
    yes: 'Так',
    no: 'Ні',
    anonymous: 'Анонім',
    next: 'Далі',
    page: 'Сторінка',
    previousPhoto: 'Попереднє фото',
    nextPhoto: 'Наступне фото',
    closeContacts: 'Закрити контакти',
    contactUs: "Зв'язатися з магазином",
    phone: 'Телефон',
    showMore: 'Показати ще',
    loadFailed: 'Не вдалося завантажити. Спробуйте ще раз.',
    notNowThanks: 'Не зараз, дякую',
  },
  nav: {
    catalog: 'Каталог',
    allProducts: 'Усі товари',
    promotions: 'Акції',
    goToCategory: 'Перейти до категорії',
    menu: 'Меню',
    categories: 'Категорії',
    articles: 'Статті',
    searchPlaceholder: 'Пошук товарів...',
    searchNoResults: 'Нічого не знайдено',
    searchViewAll: 'Показати всі результати',
    account: 'Кабінет',
    cart: 'Кошик',
  },
  articles: {
    title: 'Статті та новини',
    subtitle: 'Корисні матеріали, огляди та поради від нашої команди',
    all: 'Усі статті',
    readMinutes: 'хв читання',
    empty: 'Поки що немає опублікованих статей',
    backToList: 'Усі статті',
    related: 'Схожі статті',
    notFound: 'Статтю не знайдено',
    author: 'Автор',
    categoryNames: { news: 'Новини', reviews: 'Огляди', guides: 'Гайди' },
    tagNames: { 'навушники': 'навушники', 'гайд': 'гайд' },
  },
  header: {
    login: 'Увійти',
    profile: 'Профіль',
    logout: 'Вийти',
    myOrders: 'Мої замовлення',
    chooseLanguage: 'Оберіть мову',
    chooseLanguageDesc: 'Виберіть мову, якою зручніше користуватися магазином',
  },
  home: {
    popular: 'Популярні товари',
    newArrivals: 'Новинки',
    allProducts: 'Усі товари',
    viewAll: 'Дивитися всі',
    heroTitle: 'Техніка для вашого дому',
    heroSubtitle: 'Найкращі товари за найкращими цінами',
    shopNow: 'До покупок',
  },
  catalog: {
    title: 'Каталог товарів',
    filters: 'Фільтри',
    sort: 'Сортування',
    sortPopular: 'Популярні',
    sortCheap: 'Спочатку дешевші',
    sortExpensive: 'Спочатку дорожчі',
    sortNew: 'Новинки',
    sortPriceAsc: 'Спочатку дешевші',
    sortPriceDesc: 'Спочатку дорожчі',
    view: 'Вигляд товарів',
    viewGrid: 'Сітка',
    viewList: 'Список',
    found: 'Знайдено товарів',
    priceFrom: 'Ціна від',
    priceTo: 'Ціна до',
    inStockOnly: 'Тільки в наявності',
    discountOnly: 'Зі знижкою',
    resetFilters: 'Скинути',
    apply: 'Застосувати',
    price: 'Ціна',
    nothingFound: 'Нічого не знайдено',
    nothingFoundDesc: 'Спробуйте змінити параметри пошуку або фільтри',
    showing: 'Показано',
    resultsFor: 'Результати за запитом',
    searchCategories: 'Пошук категорії...',
    searchCategoriesNoResults: 'Категорій не знайдено',
    viewAllInCategory: 'Усі товари в категорії',
    viewAllPromotions: 'Дивитись усі акції',
    subcategoriesCountOne: 'підкатегорія',
    subcategoriesCountFew: 'підкатегорії',
    subcategoriesCountMany: 'підкатегорій',
    subcategoryBadge: 'Підкатегорія',
  },
  product: {
    addToCart: 'До кошика',
    buy: 'Купити',
    buyNow: 'Купити зараз',
    inStock: 'В наявності',
    outOfStock: 'Немає в наявності',
    comingSoon: 'Скоро в наявності',
    preorder: 'Передзамовлення',
    preorderCta: 'Замовити заздалегідь',
    description: 'Опис',
    characteristics: 'Характеристики',
    reviews: 'Відгуки',
    questions: 'Питання',
    sku: 'Артикул',
    relatedProducts: 'Схожі товари',
    frequentlyBoughtTogether: 'Часто купують разом',
    thisItem: 'Цей товар',
    addSelectedToCart: 'Додати вибране до кошика',
    priceFrom: 'від',
    writeReview: 'Написати відгук',
    askQuestion: 'Поставити питання',
    noReviews: 'Відгуків ще немає',
    addToFavorites: 'Додати в обране',
    removeFromFavorites: 'Прибрати з обраного',
    noPhoto: 'Немає фото',
    chooseSize: 'Обрати розмір',
    popularBadge: 'Хіт',
    quantity: 'Кількість:',
    decrease: 'Менше',
    increase: 'Більше',
    enlargePhoto: 'збільшити фото',
    inStockCount: 'В наявності:',
    lowStockBand: 'Залишилось менше 10 шт!',
    unitsShort: 'шт.',
    purchasedOne: 'Купили {{count}} раз',
    purchasedFew: 'Купили {{count}} рази',
    purchasedMany: 'Купили {{count}} разів',
    selectVariant: 'Оберіть варіант товару',
    chooseOption: 'Оберіть: {{name}}',
    outOfStockOption: '{{name}} — немає в наявності',
    notAvailable: 'Товару немає в наявності',
    addedToCart: 'Товар додано в кошик',
    addedToCartVariant: 'Додано в кошик',
    deliveryUkraine: 'Доставка по всій Україні',
    officialWarranty: 'Повернення протягом 14 днів',
    recentlyViewed: 'Недавно переглянуті товари',
    promoTimerLabel: 'Акція діє ще:',
    promoCheckoutHint: 'Знижка за акцією — при оформленні замовлення',
    promoBadge: 'Акція',
    promoNoEndDate: 'Акція діє безстроково',
    cancel: 'Скасувати',
    noDescription: 'Опис відсутній.',
    cm: 'см',
    sizesTitle: 'Розміри',
    fitTitle: 'Чи поміститься у вас?',
    fitHint: 'Впишіть, скільки місця маєте. Можна не все.',
    fitYes: 'Поміститься',
    fitPart: 'За вказаними розмірами поміститься',
    fitNo: 'Не поміститься, завеликі:',
    rating: 'Оцінка',
    yourName: "Ім'я",
    yourNamePlaceholder: "Ваше ім'я",
    pros: 'Переваги',
    cons: 'Недоліки',
    comment: 'Коментар',
    submitReview: 'Надіслати відгук',
    submitQuestion: 'Надіслати питання',
    sending: 'Надсилання...',
    reviewSent: 'Дякуємо! Відгук надіслано на модерацію',
    questionSent: 'Питання надіслано! Ми відповімо після перевірки',
    questionLabel: 'Питання',
    noReviewsYet: 'Відгуків поки немає. Будьте першим!',
    noQuestionsYet: 'Питань поки немає. Поставте першим!',
    storeReply: 'Відповідь магазину:',
    stockAlertTitle: 'Повідомити, коли з’явиться',
    stockAlertButton: 'Повідомити',
    stockAlertDone: 'Дякуємо! Напишемо, щойно товар з’явиться',
    verifiedPurchase: 'Покупку підтверджено',
    reviewPhotos: 'Додати фото',
    reviewPhotosHint: 'До 4 фото, до 8 МБ кожне',
    reviewPhotosFailed: 'Відгук надіслано, але не всі фото вдалося додати',
    removePhoto: 'Прибрати фото',
    reviewPhotoAlt: 'Фото з відгуку',
    answer: 'Відповідь:',
    error: 'Помилка',
  },
  oneClick: {
    button: 'Купити в 1 клік',
    title: 'Швидке замовлення',
    subtitle: "Залиште контакти — менеджер передзвонить для підтвердження",
    nameLabel: "Ім'я",
    namePlaceholder: "Ваше ім'я",
    phoneLabel: 'Телефон',
    phonePlaceholder: '+380 __ ___ __ __',
    paymentNote: 'Спосіб оплати та доставку уточнить менеджер.',
    submit: 'Замовити',
    submitting: 'Оформлення...',
    invalidName: "Вкажіть ім'я",
    invalidPhone: 'Вкажіть коректний номер телефону',
    successTitle: 'Замовлення оформлено!',
    successOrderNumber: 'Номер вашого замовлення:',
    successHint: "Дякуємо! Менеджер зв'яжеться з вами найближчим часом для підтвердження.",
    close: 'Закрити',
  },
  favorites: {
    title: 'Обране',
    empty: 'У вас немає обраних товарів',
    emptyDesc: 'Натискайте на сердечко на товарах, щоб зберегти їх тут.',
    toCatalog: 'До каталогу',
    signInHint: 'Увійдіть, щоб обране зберігалося у вашому акаунті.',
  },
  cart: {
    title: 'Кошик',
    unavailable: 'Немає в наявності',
    removeUnavailable: 'Приберіть товари, яких немає в наявності, щоб оформити замовлення.',
    empty: 'Ваш кошик порожній',
    emptyDesc: 'Додайте товари, щоб оформити замовлення',
    continueShopping: 'Продовжити покупки',
    total: 'Разом',
    subtotal: 'Сума',
    checkout: 'Оформити замовлення',
    remove: 'Видалити',
    quantity: 'Кількість',
    goToCatalog: 'До каталогу',
    inStock: 'В наявності',
    itemsCount: 'Товари',
    delivery: 'Доставка',
    deliveryByCarrier: 'за тарифами перевізника',
    deliveryFree: 'безкоштовно',
    deliveryAtCheckout: 'розрахуємо при оформленні',
    toPay: 'До сплати',
    minOrderPrefix: 'Мінімальна сума замовлення —',
    minOrderAddMore: 'Додайте товарів ще на',
    increase: 'Збільшити кількість',
    decrease: 'Зменшити кількість',
  },
  checkout: {
    title: 'Оформлення замовлення',
    step: 'Крок',
    contactInfo: 'Контактні дані',
    firstName: "Ім'я",
    lastName: 'Прізвище',
    phone: 'Телефон',
    email: 'Ел. пошта',
    emailOptional: 'Email (необов’язково)',
    firstNamePlaceholder: 'Іван',
    lastNamePlaceholder: 'Петренко',
    phonePlaceholder: '+380 XX XXX XX XX',
    emailPlaceholder: 'you@example.com',
    delivery: 'Доставка',
    npSubtitle: 'Доставка у відділення по всій Україні',
    ukrSubtitle: 'Доставка у відділення Укрпошти',
    deliveryGeneric: 'Доставка',
    payment: 'Оплата',
    city: 'Місто',
    cityPlaceholder: 'Почніть вводити місто',
    branchType: 'Тип отримання',
    branch: 'Відділення',
    postomat: 'Поштомат',
    branchPlaceholder: 'Наприклад: Відділення №5 або вулиця, будинок',
    postomatPlaceholder: 'Наприклад: Поштомат №1234',
    ukrCityPlaceholder: 'Київ',
    ukrIndex: 'Поштовий індекс відділення',
    ukrIndexPlaceholder: '01001',
    indexPrefix: 'Індекс',
    address: 'Адреса',
    index: 'Індекс',
    codSubtitle: 'Оплата при отриманні у відділенні',
    onlineSubtitle: 'Оплата карткою онлайн',
    requisitesSubtitle: 'Оплата за банківськими реквізитами',
    requisitesManagerContact: 'Менеджер звʼяжеться з вами найближчим часом, щоб уточнити деталі оплати',
    comment: 'Коментар до замовлення',
    commentPlaceholder: 'Додаткова інформація для менеджера',
    services: 'Додаткові послуги',
    servicesHint: 'До суми замовлення не входять: вартість і час підтвердить менеджер.',
    placeOrder: 'Підтвердити замовлення',
    submitting: 'Оформлюємо…',
    terms: 'Натискаючи кнопку, ви погоджуєтесь з умовами обробки замовлення',
    orderSummary: 'Разом до сплати',
    yourOrder: 'Ваше замовлення',
    itemsCount: 'Товари',
    deliveryByCarrier: 'за тарифами перевізника',
    deliveryFree: 'безкоштовно',
    deliveryAtCheckout: 'розрахуємо при оформленні',
    toPay: 'До сплати',
    minOrderPrefix: 'Мінімальна сума замовлення —',
    minOrderAddMore: 'Додайте товарів ще на',
    promoLabel: 'Промокод',
    promoPlaceholder: 'Введіть промокод',
    promoApply: 'Застосувати',
    promoRemove: 'Прибрати',
    promoApplied: 'Промокод застосовано',
    discount: 'Знижка',
    max: 'Максимум',
    pcs: 'шт.',
    remove: 'Видалити',
    increase: 'Збільшити кількість',
    decrease: 'Зменшити кількість',
    quantity: 'Кількість',
    emptyTitle: 'Кошик порожній',
    emptyDesc: 'Додайте товари, щоб оформити замовлення.',
    toCatalog: 'До каталогу',
    success: 'Замовлення оформлено!',
    successTitle: 'Замовлення оформлено!',
    successDesc: "Ми зв'яжемося з вами для підтвердження",
    orderNumber: 'Номер замовлення',
    orderNumberLabel: 'Номер вашого замовлення:',
    successContact: "Ми зв'яжемося з вами для підтвердження. Сума до сплати:",
    orderComposition: 'Склад замовлення',
    requisitesTitle: 'Реквізити для оплати',
    copyRequisites: 'Копіювати всі реквізити',
    requisitesCopied: 'Скопійовано',
    requisitesHint: 'Перекажіть суму за цими даними. Якщо вказали пошту — надішлемо їх листом.',
    goToPayment: 'Перейти до оплати',
    paymentLinkCreating: 'Створюємо посилання на оплату…',
    paymentLinkCreatingDesc: 'Замовлення вже створено. Зачекайте кілька секунд — посилання на оплату зараз формується.',
    goToPaymentPage: 'Перейти на сторінку оплати',
    myOrders: 'Мої замовлення',
    continueShopping: 'Продовжити покупки',
    required: "обов'язкове поле",
    savedAddresses: 'Збережені адреси',
    selectAddress: 'Обрати збережену адресу',
    saveAddress: 'Зберегти цю адресу в кабінеті',
    errFirstName: "Введіть ім'я",
    errLastName: 'Введіть прізвище',
    errPhone: 'Введіть коректний номер телефону',
    errDelivery: 'Оберіть спосіб доставки',
    errCity: 'Оберіть місто',
    errPostomat: 'Вкажіть поштомат',
    errBranch: 'Вкажіть відділення',
    errUkrCity: 'Введіть місто',
    errUkrIndex: 'Введіть поштовий індекс відділення',
    mCourier: "Кур'єр",
    mNpCourier: "Кур'єр Нової Пошти",
    npCourierFixed: 'За адресою по всій Україні',
    npCourierSubtitle: 'За адресою по всій Україні. Доставку оплачуєте ви за тарифом Нової Пошти',
    street: 'Вулиця',
    streetPlaceholder: 'Почніть вводити назву',
    house: 'Будинок',
    errStreet: 'Введіть вулицю',
    errHouse: 'Введіть номер будинку',
    zoneChecking: 'Перевіряємо адресу',
    zoneInside: "Наш кур'єр доставляє за цією адресою",
    zoneUnknown: "Не вдалося перевірити адресу. Менеджер уточнить, чи доставляє туди наш кур'єр",
    zoneOutside: "Наш кур'єр не доставляє за цією адресою. Виберіть доставку Новою Поштою",
    zoneNpCourier: "Доставити кур'єром Нової Пошти",
    zoneNpBranch: 'Доставити у відділення Нової Пошти',
    mCodCourier: "Оплата кур'єру",
    codCourierSubtitle: 'Коли отримаєте замовлення',
    courierSubtitle: 'Привеземо за вашою адресою',
    courierPriceLater: 'повідомить менеджер',
    courierCities: "Наш кур'єр доставляє сюди: {{cities}}",
    courierFlat: "Квартира, під'їзд, поверх",
    courierFlatPlaceholder: "кв. 12, 2 під'їзд, 5 поверх",
    courierAddress: 'Адреса доставки',
    courierAddressPlaceholder: 'Місто, вулиця, будинок',
    errCourierAddress: 'Введіть адресу для кур’єра',
    errPayment: 'Оберіть спосіб оплати',
    noPaymentMethods: 'Для цього способу доставки зараз немає способу оплати. Оберіть іншу доставку або зв’яжіться з нами.',
    cityManual: 'Немає у списку? Вказати «{{city}}»',
    errGeneric: 'Не вдалося оформити замовлення',
    secureCheckout: 'Безпечне оформлення',
    trustFreeShipping: 'Доставка Новою Поштою 1–3 дні',
    trustReturn: 'Повернення протягом 14 днів',
    trustSecurePayment: 'Безпечна оплата',
    mNovaPoshta: 'Нова Пошта',
    mUkrposhta: 'Укрпошта',
    mCod: 'Накладений платіж',
    mOnline: 'Оплата карткою онлайн',
    mRequisites: 'Оплата за реквізитами',
  },
  pay: {
    successTitle: 'Оплата пройшла успішно',
    successDesc: 'Замовлення №{orderNumber} оплачено. Дякуємо за покупку!',
    myOrders: 'Мої замовлення',
    orderPaymentTitle: 'Оплата замовлення №{orderNumber}',
    payVia: 'Оплата через {gateway}',
    toPay: 'До сплати',
    goToPayment: 'Перейти до оплати',
    checkStatus: 'Я оплатив — перевірити статус',
    backToCheckout: 'Повернутися до оформлення замовлення',
    gatewayNote:
      'Після оплати статус замовлення оновиться автоматично. Замовлення буде оформлено лише після успішної оплати.',
    demoNote: 'Демо-режим платіжного шлюзу. Замовлення оформиться після оплати.',
    statusFailed: 'Оплата не пройшла. Спробуйте сплатити ще раз.',
    statusFailedRetry: 'Оплата не пройшла або посилання застаріло. Поверніться до оформлення: кошик збережено.',
    statusPending: 'Оплата ще не надійшла. Якщо ви вже сплатили — зачекайте хвилину та перевірте знову.',
    autoChecking: 'Перевіряємо статус оплати…',
    orderDetails: 'Деталі замовлення',
  },
  footer: {
    info: 'Інформація',
    catalog: 'Каталог',
    contacts: 'Контакти',
    followUs: 'Ми в соцмережах',
    rights: 'Усі права захищено.',
    terms: 'Угода користувача',
    privacy: 'Політика конфіденційності',
    returns: 'Політика повернень',
    delivery: 'Про доставку',
    about: 'Інтернет-магазин. Доставка по всій Україні, гарантія на всі товари.',
    forCustomers: 'Покупцю',
    account: 'Особистий кабінет',
    myOrders: 'Мої замовлення',
    country: 'Україна',
    workingHours: 'Графік роботи',
  },
  account: {
    title: 'Особистий кабінет',
    orders: 'Замовлення',
    noOrders: 'У вас ще немає замовлень',
    orderNumber: 'Номер',
    status: 'Статус',
    date: 'Дата',
    total: 'Сума',
    navProfile: 'Профіль',
    navOrders: 'Мої замовлення',
    navFavorites: 'Обране',
    navAddresses: 'Мої адреси',
    navAdmin: 'Адмін-центр',
    navPromos: 'Промокоди',
    promosTitle: 'Мої промокоди',
    promosEmpty: 'Наразі доступних промокодів немає. Слідкуйте за акціями!',
    promoCopy: 'Копіювати',
    promoCopied: 'Скопійовано',
    promoUsed: 'Використано',
    promoMinOrder: 'Мін. замовлення',
    promoUntil: 'Діє до',
    promoNoExpiry: 'Без обмеження терміну',
    promoUsesLeft: 'Залишилось використань',
    logout: 'Вийти',
    greeting: 'Вітаємо, {{name}}',
    addressesTitle: 'Мої адреси',
    addressesEmpty: 'У вас ще немає збережених адрес',
    addAddress: 'Додати адресу',
    editAddress: 'Редагувати адресу',
    deleteAddress: 'Видалити',
    addressLabel: 'Назва адреси',
    addressLabelPlaceholder: 'Напр.: Дім, Робота',
    firstName: "Ім'я",
    lastName: 'Прізвище',
    phone: 'Телефон',
    deliveryMethod: 'Спосіб доставки',
    novaPoshta: 'Нова Пошта',
    ukrposhta: 'Укрпошта',
    city: 'Місто',
    branch: 'Відділення',
    branchType: 'Тип отримання',
    branchOption: 'Відділення',
    postomatOption: 'Поштомат',
    postIndex: 'Поштовий індекс',
    setDefault: 'Зробити основною',
    defaultBadge: 'Основна',
    save: 'Зберегти',
    cancel: 'Скасувати',
    saving: 'Збереження…',
    deleteConfirm: 'Видалити цю адресу?',
    addressSaved: 'Адресу збережено',
    addressDeleted: 'Адресу видалено',
    genericError: 'Сталася помилка. Спробуйте ще раз.',
    noOrdersDescription: 'Оформіть перше замовлення в каталозі.',
    goToCatalog: 'Перейти в каталог',
    itemsCountUnit: 'тов.',
    orderDetailsButton: 'Деталі замовлення',
    backToOrders: 'До всіх замовлень',
    orderHeading: 'Замовлення №',
    recipientAndDelivery: 'Отримувач і доставка',
    trackingNumber: 'Номер накладної (ТТН)',
    notShippedYet: 'Ще не відправлено',
    recipientName: "Ім'я та прізвище отримувача",
    emailShort: 'Ел. пошта',
    shippedTo: 'Куди відправлено',
    discount: 'Знижка',
    grandTotal: 'Разом',
    ordersLoadError: 'Не вдалося завантажити замовлення. Спробуйте ще раз.',
    newerOrders: 'Новіші замовлення',
    olderOrders: 'Старіші замовлення',
    tryAgain: 'Спробувати ще раз',
    ordersDescription: 'Історія ваших покупок і статус доставки.',
    addressesDescription: 'Збережені адреси для швидкого оформлення замовлень.',
    promosDescription: 'Персональні коди знижок, доступні у вашому кабінеті.',
    navDashboard: 'Головна',
    statOrders: 'Замовлення',
    statTotalSpent: 'Сума покупок',
    statActivePromos: 'Активні промокоди',
    recentOrdersTitle: 'Останні замовлення',
    viewAllOrders: 'Всі замовлення',
    quickAccessTitle: 'Швидкий доступ',
    editProfile: 'Редагувати профіль',
    notSpecified: 'Не вказано',
  },
  receipt: {
    sectionTitle: 'Чек замовлення',
    show: 'Показати',
    hide: 'Сховати',
    checkNumber: 'Чек №',
    goods: 'Товари',
    discount: 'Знижка',
    delivery: 'Доставка',
    total: 'Разом',
    print: 'Роздрукувати чек',
    fiscalLabel: 'Фіскальний чек',
    nonFiscalLabel: 'Розрахунковий документ',
    thankYou: 'Дякуємо за покупку!',
  },
  profile: {
    sectionTitle: 'Особисті дані',
    sectionDescription: 'Ці дані використовуються під час оформлення замовлень.',
    nameLabel: "Ім'я та прізвище",
    nameRequired: "Введіть ім'я",
    phoneImmutableNote: 'Телефон змінити не можна. Для зміни номера зверніться в підтримку.',
    saveError: 'Помилка збереження',
    savedLabel: 'Збережено',
    emailLabel: 'Електронна пошта',
    googleLockedMessage:
      'Ви увійшли через Google — пошта й пароль прив’язані до Google-акаунту, змінити їх тут не можна.',
    newEmailLabel: 'Новий email',
    newEmailHint: 'На нову адресу прийде лист із кодом підтвердження.',
    newEmailRequired: 'Введіть новий email',
    codeSentTo: 'Код надіслано на {{email}}. Перевірте пошту.',
    sendCodeError: 'Помилка надсилання коду',
    codeFromEmail: 'Код з листа',
    codeRequired: 'Введіть код з листа',
    confirmButton: 'Підтвердити',
    invalidCode: 'Невірний код',
    emailChanged: 'Email успішно змінено',
    passwordSectionTitle: 'Пароль',
    passwordSectionHint: 'Надішлемо код на вашу пошту. Введіть його й новий пароль.',
    googlePasswordLockedMessage:
      'Ви увійшли через Google — пароль задається в Google-акаунті, змінити його тут не можна.',
    sendPasswordCodeButton: 'Надіслати код для зміни пароля',
    passwordCodeSentTo: 'Код надіслано на {{email}}. Перевірте пошту.',
    newPasswordLabel: 'Новий пароль',
    passwordTooShort: 'Пароль має бути не коротшим за 8 символів',
    confirmPasswordButton: 'Змінити пароль',
    passwordChanged: 'Пароль успішно змінено',
    changeEmailButton: 'Змінити пошту',
    confirmNewPasswordLabel: 'Повторіть новий пароль',
    passwordsMismatch: 'Паролі не збігаються',
    passwordUnavailableMessage:
      'Для цього акаунта пароль не задано — змінити його тут неможливо.',
    googleAccountBadge: 'Google',
    currentPasswordLabel: 'Поточний пароль',
    currentPasswordHint: 'Підтвердіть, що це ви, — введіть поточний пароль.',
    currentPasswordRequired: 'Введіть поточний пароль',
    oldEmailCodeLabel: 'Код з листа на поточну пошту',
    oldEmailCodeHint: 'Надішлемо код на вашу поточну пошту — так ми переконаємось, що це ви.',
    sendOldEmailCodeButton: 'Надіслати код на поточну пошту',
    oldEmailCodeRequired: 'Введіть код з листа на поточну пошту',
  },
  cookieConsent: {
    message:
      'Ми використовуємо файли cookie для аналітики та персоналізованої реклами, щоб покращувати сайт і пропозиції.',
    accept: 'Прийняти',
    decline: 'Відхилити',
  },
  seoDefaults: {
    defaultStoreName: 'Інтернет-магазин',
    onlineStoreSuffix: '— інтернет-магазин',
    defaultDescription:
      'Якісні товари від перевірених брендів. Доставка по всій Україні та гарантія на кожен товар.',
    defaultKeyword: 'інтернет-магазин',
  },
  chat: {
    title: 'Онлайн-чат',
    close: 'Закрити чат',
    greeting: 'Вітаємо! Напишіть, і ми допоможемо з вибором.',
    offline: 'Зараз ми не на зв’язку. Залиште повідомлення, і ми відповімо в робочий час.',
    name: 'Ім’я',
    contact: 'Телефон або email',
    message: 'Ваше повідомлення',
    send: 'Надіслати',
    tooFast: 'Забагато повідомлень. Зачекайте хвилину.',
    needContact: 'Залиште телефон або email, щоб ми могли відповісти.',
    failed: 'Не надіслано. Спробуйте ще раз.',
  },
  unsubscribe: {
    title: 'Відписатися від нагадувань',
    text: 'Більше не надсилати нагадування про кошик, товари та відгуки на адресу',
    button: 'Відписатися',
    done: 'Готово. Листи про ваші замовлення надходитимуть, як і раніше.',
    failed: 'Не вдалося. Спробуйте ще раз.',
    badLink: 'Посилання недійсне. Відкрийте його з листа ще раз.',
  },
  serverErrors: {
    rateLimitOrders: 'Забагато замовлень поспіль. Спробуйте пізніше.',
    rateLimitGeneric: 'Забагато запитів, спробуйте пізніше',
    someItemsUnavailable: 'Деякі товари недоступні',
    variantUnavailable: 'Варіант товару «{{name}}» недоступний',
    variantOutOfStock: 'Недостатньо товару «{{name}}» ({{label}}) на складі',
    productOutOfStock: 'Недостатньо товару «{{name}}» на складі',
    orderNotFound: 'Замовлення не знайдено',
    orderPaidViaGateway: 'Замовлення оплачується через платіжний шлюз — скористайтесь перевіркою статусу',
    paymentInvoiceFailed: 'Не вдалося створити рахунок на оплату. Спробуйте ще раз або оберіть інший спосіб оплати.',
    reviewTextRequired: 'Введіть текст відгуку',
    questionRequired: 'Введіть запитання',
    promoCodeRequired: 'Введіть промокод',
    cartEmpty: 'Кошик порожній',
    promoNotFound: 'Промокод не знайдено',
    promoInactive: 'Промокод неактивний',
    promoNotYetActive: 'Промокод ще не діє',
    promoExpired: 'Термін дії промокоду закінчився',
    promoUsageLimitReached: 'Ліміт використання промокоду вичерпано',
    promoMinOrder: 'Мінімальна сума замовлення для промокоду — {{amount}} ₴',
    promoNotApplicable: 'Промокод не застосовується до товарів у кошику',
    promoNoDiscount: 'Промокод не дає знижки на це замовлення',
    tooManyItems: 'Забагато позицій у замовленні (максимум {{max}})',
    invalidCartItem: 'Некоректний товар у кошику',
    invalidQuantity: 'Некоректна кількість товару',
    invalidVariant: 'Некоректний варіант товару',
    invalidPrice: 'Некоректна ціна товару',
    nameAndPhoneRequired: 'Вкажіть ім\u2019я та телефон',
    invalidPhone: 'Вкажіть коректний номер телефону',
    invalidEmail: 'Вкажіть коректний email',
    deliveryMethodRequired: 'Оберіть спосіб доставки',
    deliveryPlaceRequired: 'Вкажіть місто та відділення або адресу доставки',
    courierOutside: "Наш кур'єр не доставляє за цією адресою. Виберіть доставку Новою Поштою",
    paymentMethodRequired: 'Оберіть спосіб оплати',
    invalidDeliveryMethod: 'Невідомий спосіб доставки',
    invalidPaymentMethod: 'Невідомий спосіб оплати',
    codRequiresBranchDelivery: 'Накладений платіж доступний лише для Нової Пошти та Укрпошти',
    productNotFound: 'Товар не знайдено',
  },
  notFoundPage: {
    title: 'Сторінку не знайдено',
    heading: 'Сторінку не знайдено',
    description:
      'Сторінку було видалено, переміщено або адресу введено з помилкою. Спробуйте почати з головної сторінки або загляньте в каталог товарів.',
    homeButton: 'На головну',
    catalogButton: 'Каталог товарів',
  },
  auth: {
    loginTitle: 'Вхід в акаунт',
    loginNoAccount: 'Немає акаунту?',
    loginRegisterLink: 'Зареєструватися',
    registerTitle: 'Створити акаунт',
    registerHasAccount: 'Вже є акаунт?',
    registerLoginLink: 'Увійти',
    forgotTitle: 'Відновлення пароля',
    forgotDescription: 'Введіть пошту — ми надішлемо код для скидання пароля. Код діє 15 хвилин.',
    forgotBackToLogin: 'Згадали пароль?',
    emailLabel: 'Електронна пошта',
    passwordLabel: 'Пароль',
    newPasswordLabel: 'Новий пароль',
    forgotPasswordLink: 'Забули пароль?',
    nameLabel: 'Ім\u2019я та прізвище',
    phoneLabel: 'Номер телефону',
    otpLabel: 'Код з листа',
    minPasswordHint: 'Мінімум 8 символів',
    loginButton: 'Увійти',
    registerButton: 'Зареєструватися',
    sendCodeButton: 'Надіслати код',
    resetPasswordButton: 'Скинути пароль',
    resendCodeButton: 'Надіслати код повторно',
    tooManyAttempts: 'Забагато спроб входу. Зачекайте 2 хвилини і спробуйте знову.',
    invalidCredentials: 'Невірна пошта або пароль',
    nameRequired: 'Введіть ім\u2019я',
    invalidPhoneFormat: 'Введіть коректний номер телефону (наприклад, +380 67 123 45 67)',
    passwordTooShort: 'Пароль має бути не менше 8 символів',
    phoneAlreadyRegistered: 'Цей номер телефону вже зареєстровано',
    userAlreadyExists: 'Користувач із такою поштою вже існує',
    registrationError: 'Помилка реєстрації',
    codeSent: 'Код надіслано на пошту. Перевірте вхідні (і теку «Спам»).',
    couldNotSendCode: 'Не вдалося надіслати код',
    otpMustBe6Digits: 'Код складається з 6 цифр',
    invalidOrExpiredCode: 'Невірний або прострочений код',
    phoneRequiredTitle: 'Вкажіть номер телефону',
    phoneRequiredDescription:
      'Щоб завершити реєстрацію, вкажіть номер телефону. Він потрібен для оформлення та підтвердження замовлень.',
    phoneSave: 'Зберегти',
    phoneSaveError: 'Не вдалося зберегти номер',
    phoneExit: 'Вийти',
    continueWithGoogle: 'Продовжити з Google',
    googleFailed: 'Не вдалося увійти через Google. Спробуйте ще раз або увійдіть з паролем.',
    orDivider: 'або',
    dialogTitle: 'Особистий кабінет',
    tabLogin: 'Вхід',
    tabRegister: 'Реєстрація',
    emailDomainError:
      'Вкажіть справжню електронну пошту. Одноразові скриньки не приймаються.',
    verifyEmailTitle: 'Підтвердіть пошту',
    verifyEmailDescription:
      'Ми надіслали 6-значний код на вашу пошту. Введіть його, щоб підтвердити акаунт. Перевірте також теку «Спам».',
    verifyEmailButton: 'Підтвердити',
    verifyEmailBanner: 'Підтвердіть електронну пошту: надішлемо код на вашу адресу.',
    verifyEmailOpen: 'Ввести код',
    emailVerified: 'Пошту підтверджено',
  },
  errorPage: {
    label: 'Помилка',
    heading: 'Щось пішло не так',
    description:
      'Сталася непередбачена помилка. Спробуйте оновити сторінку — якщо проблема повториться, поверніться пізніше.',
    retry: 'Спробувати знову',
    home: 'На головну',
  },
}

const ru: Dictionary = {
  common: {
    search: 'Поиск',
    searchPlaceholder: 'Поиск товаров...',
    catalog: 'Каталог',
    cart: 'Корзина',
    account: 'Кабинет',
    home: 'Главная',
    all: 'Все',
    categories: 'Категории',
    menu: 'Меню',
    close: 'Закрыть',
    loading: 'Загрузка...',
    currency: '₴',
    back: 'Назад',
    apply: 'Применить',
    reset: 'Сбросить',
    yes: 'Да',
    no: 'Нет',
    anonymous: 'Аноним',
    next: 'Далее',
    page: 'Страница',
    previousPhoto: 'Предыдущее фото',
    nextPhoto: 'Следующее фото',
    closeContacts: 'Закрыть контакты',
    contactUs: 'Связаться с магазином',
    phone: 'Телефон',
    showMore: 'Показать ещё',
    loadFailed: 'Не удалось загрузить. Попробуйте ещё раз.',
    notNowThanks: 'Не сейчас, спасибо',
  },
  nav: {
    catalog: 'Каталог',
    allProducts: 'Все товары',
    goToCategory: 'Перейти в категорию',
    promotions: 'Акции',
    menu: 'Меню',
    categories: 'Категории',
    articles: 'Статьи',
    searchPlaceholder: 'Поиск товаров...',
    searchNoResults: 'Ничего не найдено',
    searchViewAll: 'Показать все результаты',
    account: 'Кабинет',
    cart: 'Корзина',
  },
  articles: {
    title: 'Статьи и новости',
    subtitle: 'Полезные материалы, обзоры и советы от нашей команды',
    all: 'Все статьи',
    readMinutes: 'мин чтения',
    empty: 'Пока нет опубликованных статей',
    backToList: 'Все статьи',
    related: 'Похожие статьи',
    notFound: 'Статья не найдена',
    author: 'Автор',
    categoryNames: { news: 'Новости', reviews: 'Обзоры', guides: 'Гайды' },
    tagNames: { 'навушники': 'наушники', 'гайд': 'гайд' },
  },
  header: {
    login: 'Войти',
    profile: 'Профиль',
    logout: 'Выйти',
    myOrders: 'Мои заказы',
    chooseLanguage: 'Выберите язык',
    chooseLanguageDesc: 'Выберите язык, на котором удобнее пользоваться магазином',
  },
  home: {
    popular: 'Популярные товары',
    newArrivals: 'Новинки',
    allProducts: 'Все товары',
    viewAll: 'Смотреть все',
    heroTitle: 'Техника для вашего дома',
    heroSubtitle: 'Лучшие товары по лучшим ценам',
    shopNow: 'За покупками',
  },
  catalog: {
    title: 'Каталог товаров',
    filters: 'Фильтры',
    sort: 'Сортировка',
    sortPopular: 'Популярные',
    sortCheap: 'Сначала дешевле',
    sortExpensive: 'Сначала дороже',
    sortNew: 'Новинки',
    sortPriceAsc: 'Сначала дешёвые',
    sortPriceDesc: 'Сначала дорогие',
    view: 'Вид товаров',
    viewGrid: 'Сетка',
    viewList: 'Список',
    found: 'Найдено товаров',
    priceFrom: 'Цена от',
    priceTo: 'Цена до',
    inStockOnly: 'Только в наличии',
    discountOnly: 'Со скидкой',
    resetFilters: 'Сбросить',
    apply: 'Применить',
    price: 'Цена',
    nothingFound: 'Ничего не найдено',
    nothingFoundDesc: 'Попробуйте изменить параметры поиска или фильтры',
    showing: 'Показано',
    resultsFor: 'Результаты по запросу',
    searchCategories: 'Поиск категории...',
    searchCategoriesNoResults: 'Категории не найдены',
    viewAllInCategory: 'Все товары в категории',
    viewAllPromotions: 'Смотреть все акции',
    subcategoriesCountOne: 'подкатегория',
    subcategoriesCountFew: 'подкатегории',
    subcategoriesCountMany: 'подкатегорий',
    subcategoryBadge: 'Подкатегория',
  },
  product: {
    addToCart: 'В корзину',
    buy: 'Купить',
    buyNow: 'Купить сейчас',
    inStock: 'В наличии',
    outOfStock: 'Нет в наличии',
    comingSoon: 'Скоро в наличии',
    preorder: 'Предзаказ',
    preorderCta: 'Заказать заранее',
    description: 'Описание',
    characteristics: 'Характеристики',
    reviews: 'Отзывы',
    questions: 'Вопросы',
    sku: 'Артикул',
    relatedProducts: 'Похожие товары',
    frequentlyBoughtTogether: 'Часто покупают вместе',
    thisItem: 'Этот товар',
    addSelectedToCart: 'Добавить выбранное в корзину',
    priceFrom: 'от',
    writeReview: 'Написать отзыв',
    askQuestion: 'Задать вопрос',
    noReviews: 'Отзывов пока нет',
    addToFavorites: 'Добавить в избранное',
    removeFromFavorites: 'Убрать из избранного',
    noPhoto: 'Нет фото',
    chooseSize: 'Выбрать размер',
    popularBadge: 'Хит',
    quantity: 'Количество:',
    decrease: 'Меньше',
    increase: 'Больше',
    enlargePhoto: 'увеличить фото',
    inStockCount: 'В наличии:',
    lowStockBand: 'Осталось меньше 10 шт!',
    unitsShort: 'шт.',
    purchasedOne: 'Купили {{count}} раз',
    purchasedFew: 'Купили {{count}} раза',
    purchasedMany: 'Купили {{count}} раз',
    selectVariant: 'Выберите вариант товара',
    chooseOption: 'Выберите: {{name}}',
    outOfStockOption: '{{name}} — нет в наличии',
    notAvailable: 'Товара нет в наличии',
    addedToCart: 'Товар добавлен в корзину',
    addedToCartVariant: 'Добавлено в корзину',
    deliveryUkraine: 'Доставка по всей Украине',
    officialWarranty: 'Возврат в течение 14 дней',
    recentlyViewed: 'Недавно просмотренные товары',
    promoTimerLabel: 'Акция действует ещё:',
    promoCheckoutHint: 'Скидка по акции — при оформлении заказа',
    promoBadge: 'Акция',
    promoNoEndDate: 'Акция действует бессрочно',
    cancel: 'Отмена',
    noDescription: 'Описание отсутствует.',
    cm: 'см',
    sizesTitle: 'Размеры',
    fitTitle: 'Поместится ли у вас?',
    fitHint: 'Впишите, сколько места есть. Можно не всё.',
    fitYes: 'Поместится',
    fitPart: 'По указанным размерам поместится',
    fitNo: 'Не поместится, слишком большие:',
    rating: 'Оценка',
    yourName: 'Имя',
    yourNamePlaceholder: 'Ваше имя',
    pros: 'Достоинства',
    cons: 'Недостатки',
    comment: 'Комментарий',
    submitReview: 'Отправить отзыв',
    submitQuestion: 'Отправить вопрос',
    sending: 'Отправка...',
    reviewSent: 'Спасибо! Отзыв отправлен на модерацию',
    questionSent: 'Вопрос отправлен! Мы ответим после проверки',
    questionLabel: 'Вопрос',
    noReviewsYet: 'Отзывов пока нет. Будьте первым!',
    noQuestionsYet: 'Вопросов пока нет. Задайте первым!',
    storeReply: 'Ответ магазина:',
    stockAlertTitle: 'Сообщить, когда появится',
    stockAlertButton: 'Сообщить',
    stockAlertDone: 'Спасибо! Напишем, как только товар появится',
    verifiedPurchase: 'Покупка подтверждена',
    reviewPhotos: 'Добавить фото',
    reviewPhotosHint: 'До 4 фото, до 8 МБ каждое',
    reviewPhotosFailed: 'Отзыв отправлен, но не все фото удалось добавить',
    removePhoto: 'Убрать фото',
    reviewPhotoAlt: 'Фото из отзыва',
    answer: 'Ответ:',
    error: 'Ошибка',
  },
  oneClick: {
    button: 'Купить в 1 клик',
    title: 'Быстрый заказ',
    subtitle: 'Оставьте контакты — менеджер перезвонит для подтверждения',
    nameLabel: 'Имя',
    namePlaceholder: 'Ваше имя',
    phoneLabel: 'Телефон',
    phonePlaceholder: '+380 __ ___ __ __',
    paymentNote: 'Способ оплаты и доставку уточнит менеджер.',
    submit: 'Заказать',
    submitting: 'Оформление...',
    invalidName: 'Укажите имя',
    invalidPhone: 'Укажите корректный номер телефона',
    successTitle: 'Заказ оформлен!',
    successOrderNumber: 'Номер вашего заказа:',
    successHint: 'Спасибо! Менеджер свяжется с вами в ближайшее время для подтверждения.',
    close: 'Закрыть',
  },
  favorites: {
    title: 'Избранное',
    empty: 'У вас нет избранных товаров',
    emptyDesc: 'Нажимайте на сердечко на товарах, чтобы сохранить их здесь.',
    toCatalog: 'В каталог',
    signInHint: 'Войдите, чтобы избранное сохранялось в вашем аккаунте.',
  },
  cart: {
    title: 'Корзина',
    unavailable: 'Нет в наличии',
    removeUnavailable: 'Уберите товары, которых нет в наличии, чтобы оформить заказ.',
    empty: 'Ваша корзина пуста',
    emptyDesc: 'Добавьте товары, чтобы оформить заказ',
    continueShopping: 'Продолжить покупки',
    total: 'Итого',
    subtotal: 'Сумма',
    checkout: 'Оформить заказ',
    remove: 'Удалить',
    quantity: 'Количество',
    goToCatalog: 'В каталог',
    inStock: 'В наличии',
    itemsCount: 'Товары',
    delivery: 'Доставка',
    deliveryByCarrier: 'по тарифам перевозчика',
    deliveryFree: 'бесплатно',
    deliveryAtCheckout: 'рассчитаем при оформлении',
    toPay: 'К оплате',
    minOrderPrefix: 'Минимальная сумма заказа —',
    minOrderAddMore: 'Добавьте товаров ещё на',
    increase: 'Увеличить количество',
    decrease: 'Уменьшить количество',
  },
  checkout: {
    title: 'Оформление заказа',
    step: 'Шаг',
    contactInfo: 'Контактные данные',
    firstName: 'Имя',
    lastName: 'Фамилия',
    phone: 'Телефон',
    email: 'Эл. почта',
    emailOptional: 'Email (необязательно)',
    firstNamePlaceholder: 'Иван',
    lastNamePlaceholder: 'Петренко',
    phonePlaceholder: '+380 XX XXX XX XX',
    emailPlaceholder: 'you@example.com',
    delivery: 'Доставка',
    npSubtitle: 'Доставка в отделение по всей Украине',
    ukrSubtitle: 'Доставка в отделение Укрпочты',
    deliveryGeneric: 'Доставка',
    payment: 'Оплата',
    city: 'Город',
    cityPlaceholder: 'Начните вводить город',
    branchType: 'Тип получения',
    branch: 'Отделение',
    postomat: 'Почтомат',
    branchPlaceholder: 'Например: Отделение №5 или улица, дом',
    postomatPlaceholder: 'Например: Почтомат №1234',
    ukrCityPlaceholder: 'Киев',
    ukrIndex: 'Почтовый индекс отделения',
    ukrIndexPlaceholder: '01001',
    indexPrefix: 'Индекс',
    address: 'Адрес',
    index: 'Индекс',
    codSubtitle: 'Оплата при получении в отделении',
    onlineSubtitle: 'Оплата картой онлайн',
    requisitesSubtitle: 'Оплата по банковским реквизитам',
    requisitesManagerContact: 'Менеджер свяжется с вами в ближайшее время, чтобы уточнить детали оплаты',
    comment: 'Комментарий к заказу',
    commentPlaceholder: 'Дополнительная информация для менеджера',
    services: 'Дополнительные услуги',
    servicesHint: 'В сумму заказа не входят: стоимость и время подтвердит менеджер.',
    placeOrder: 'Подтвердить заказ',
    submitting: 'Оформляем…',
    terms: 'Нажимая кнопку, вы соглашаетесь с условиями обработки заказа',
    orderSummary: 'Итого к оплате',
    yourOrder: 'Ваш заказ',
    itemsCount: 'Товары',
    deliveryByCarrier: 'по тарифам перевозчика',
    deliveryFree: 'бесплатно',
    deliveryAtCheckout: 'рассчитаем при оформлении',
    toPay: 'К оплате',
    minOrderPrefix: 'Минимальная сумма заказа —',
    minOrderAddMore: 'Добавьте товаров ещё на',
    promoLabel: 'Промокод',
    promoPlaceholder: 'Введите промокод',
    promoApply: 'Применить',
    promoRemove: 'Убрать',
    promoApplied: 'Промокод применён',
    discount: 'Скидка',
    max: 'Максимум',
    pcs: 'шт.',
    remove: 'Удалить',
    increase: 'Увеличить количество',
    decrease: 'Уменьшить количество',
    quantity: 'Количество',
    emptyTitle: 'Корзина пуста',
    emptyDesc: 'Добавьте товары, чтобы оформить заказ.',
    toCatalog: 'В каталог',
    success: 'Заказ оформлен!',
    successTitle: 'Заказ оформлен!',
    successDesc: 'Мы свяжемся с вами для подтверждения',
    orderNumber: 'Номер заказа',
    orderNumberLabel: 'Номер вашего заказа:',
    successContact: 'Мы свяжемся с вами для подтверждения. Сумма к оплате:',
    orderComposition: 'Состав заказа',
    requisitesTitle: 'Реквизиты для оплаты',
    copyRequisites: 'Скопировать все реквизиты',
    requisitesCopied: 'Скопировано',
    requisitesHint: 'Переведите сумму по этим данным. Если указали почту — отправим их письмом.',
    goToPayment: 'Перейти к оплате',
    paymentLinkCreating: 'Создаём ссылку на оплату…',
    paymentLinkCreatingDesc: 'Заказ уже создан. Подождите несколько секунд — ссылка на оплату сейчас формируется.',
    goToPaymentPage: 'Перейти на страницу оплаты',
    myOrders: 'Мои заказы',
    continueShopping: 'Продолжить покупки',
    required: 'обязательное поле',
    savedAddresses: 'Сохранённые адреса',
    selectAddress: 'Выбрать сохранённый адрес',
    saveAddress: 'Сохранить этот адрес в кабинете',
    errFirstName: 'Введите имя',
    errLastName: 'Введите фамилию',
    errPhone: 'Введите корректный номер телефона',
    errDelivery: 'Выберите способ доставки',
    errCity: 'Выберите город',
    errPostomat: 'Укажите почтомат',
    errBranch: 'Укажите отделение',
    errUkrCity: 'Введите город',
    errUkrIndex: 'Введите почтовый индекс отделения',
    mCourier: 'Курьер',
    mNpCourier: 'Курьер Новой Почты',
    npCourierFixed: 'По адресу по всей Украине',
    npCourierSubtitle: 'По адресу по всей Украине. Доставку оплачиваете вы по тарифу Новой Почты',
    street: 'Улица',
    streetPlaceholder: 'Начните вводить название',
    house: 'Дом',
    errStreet: 'Введите улицу',
    errHouse: 'Введите номер дома',
    zoneChecking: 'Проверяем адрес',
    zoneInside: 'Наш курьер доставляет по этому адресу',
    zoneUnknown: 'Не удалось проверить адрес. Менеджер уточнит, доставляет ли туда наш курьер',
    zoneOutside: 'Наш курьер не доставляет по этому адресу. Выберите доставку Новой Почтой',
    zoneNpCourier: 'Доставить курьером Новой Почты',
    zoneNpBranch: 'Доставить в отделение Новой Почты',
    mCodCourier: 'Оплата курьеру',
    codCourierSubtitle: 'Когда получите заказ',
    courierSubtitle: 'Привезём по вашему адресу',
    courierPriceLater: 'сообщит менеджер',
    courierCities: 'Наш курьер доставляет сюда: {{cities}}',
    courierFlat: 'Квартира, подъезд, этаж',
    courierFlatPlaceholder: 'кв. 12, 2 подъезд, 5 этаж',
    courierAddress: 'Адрес доставки',
    courierAddressPlaceholder: 'Город, улица, дом',
    errCourierAddress: 'Введите адрес для курьера',
    errPayment: 'Выберите способ оплаты',
    noPaymentMethods: 'Для этого способа доставки сейчас нет способа оплаты. Выберите другую доставку или свяжитесь с нами.',
    cityManual: 'Нет в списке? Указать «{{city}}»',
    errGeneric: 'Не удалось оформить заказ',
    secureCheckout: 'Безопасное оформление',
    trustFreeShipping: 'Доставка Новой Почтой 1–3 дня',
    trustReturn: 'Возврат в течение 14 дней',
    trustSecurePayment: 'Безопасная оплата',
    mNovaPoshta: 'Новая Почта',
    mUkrposhta: 'Укрпочта',
    mCod: 'Наложенный платёж',
    mOnline: 'Оплата картой онлайн',
    mRequisites: 'Оплата по реквизитам',
  },
  pay: {
    successTitle: 'Оплата прошла успешно',
    successDesc: 'Заказ №{orderNumber} оплачен. Спасибо за покупку!',
    myOrders: 'Мои заказы',
    orderPaymentTitle: 'Оплата заказа №{orderNumber}',
    payVia: 'Оплата через {gateway}',
    toPay: 'К оплате',
    goToPayment: 'Перейти к оплате',
    checkStatus: 'Я оплатил — проверить статус',
    backToCheckout: 'Вернуться к оформлению заказа',
    gatewayNote:
      'После оплаты статус заказа обновится автоматически. Заказ будет оформлен только после успешной оплаты.',
    demoNote: 'Демо-режим платёжного шлюза. Заказ оформится после оплаты.',
    statusFailed: 'Оплата не прошла. Попробуйте оплатить ещё раз.',
    statusFailedRetry: 'Оплата не прошла или ссылка устарела. Вернитесь к оформлению: корзина сохранена.',
    statusPending: 'Оплата ещё не поступила. Если вы уже оплатили — подождите минуту и проверьте снова.',
    autoChecking: 'Проверяем статус оплаты…',
    orderDetails: 'Детали заказа',
  },
  footer: {
    info: 'Информация',
    catalog: 'Каталог',
    contacts: 'Контакты',
    followUs: 'Мы в соцсетях',
    rights: 'Все права защищены.',
    terms: 'Пользовательское соглашение',
    privacy: 'Политика конфиденциальности',
    returns: 'Политика возвратов',
    delivery: 'О доставке',
    about: 'Интернет-магазин. Доставка по всей Украине, гарантия на все товары.',
    forCustomers: 'Покупателю',
    account: 'Личный кабинет',
    myOrders: 'Мои заказы',
    country: 'Украина',
    workingHours: 'График работы',
  },
  account: {
    title: 'Личный кабинет',
    orders: 'Заказы',
    noOrders: 'У вас ещё нет заказов',
    orderNumber: 'Номер',
    status: 'Статус',
    date: 'Дата',
    total: 'Сумма',
    navProfile: 'Профиль',
    navOrders: 'Мои заказы',
    navFavorites: 'Избранное',
    navAddresses: 'Мои адреса',
    navAdmin: 'Админ-центр',
    navPromos: 'Промокоды',
    promosTitle: 'Мои промокоды',
    promosEmpty: 'Сейчас доступных промокодов нет. Следите за акциями!',
    promoCopy: 'Копировать',
    promoCopied: 'Скопировано',
    promoUsed: 'Использован',
    promoMinOrder: 'Мин. заказ',
    promoUntil: 'Действует до',
    promoNoExpiry: 'Без ограничения срока',
    promoUsesLeft: 'Осталось использований',
    logout: 'Выйти',
    greeting: 'Здравствуйте, {{name}}',
    addressesTitle: 'Мои адреса',
    addressesEmpty: 'У вас ещё нет сохранённых адресов',
    addAddress: 'Добавить адрес',
    editAddress: 'Редактировать адрес',
    deleteAddress: 'Удалить',
    addressLabel: 'Название адреса',
    addressLabelPlaceholder: 'Напр.: Дом, Работа',
    firstName: 'Имя',
    lastName: 'Фамилия',
    phone: 'Телефон',
    deliveryMethod: 'Способ доставки',
    novaPoshta: 'Новая Почта',
    ukrposhta: 'Укрпочта',
    city: 'Город',
    branch: 'Отделение',
    branchType: 'Тип получения',
    branchOption: 'Отделение',
    postomatOption: 'Почтомат',
    postIndex: 'Почтовый индекс',
    setDefault: 'Сделать основным',
    defaultBadge: 'Основной',
    save: 'Сохранить',
    cancel: 'Отмена',
    saving: 'Сохранение…',
    deleteConfirm: 'Удалить этот адрес?',
    addressSaved: 'Адрес сохранён',
    addressDeleted: 'Адрес удалён',
    genericError: 'Произошла ошибка. Попробуйте ещё раз.',
    noOrdersDescription: 'Оформите первый заказ в каталоге.',
    goToCatalog: 'Перейти в каталог',
    itemsCountUnit: 'тов.',
    orderDetailsButton: 'Детали заказа',
    backToOrders: 'Ко всем заказам',
    orderHeading: 'Заказ №',
    recipientAndDelivery: 'Получатель и доставка',
    trackingNumber: 'Номер накладной (ТТН)',
    notShippedYet: 'Ещё не отправлено',
    recipientName: 'Имя и фамилия получателя',
    emailShort: 'Эл. почта',
    shippedTo: 'Куда отправлено',
    discount: 'Скидка',
    grandTotal: 'Итого',
    ordersLoadError: 'Не удалось загрузить заказы. Попробуйте ещё раз.',
    newerOrders: 'Более новые заказы',
    olderOrders: 'Более старые заказы',
    tryAgain: 'Попробовать ещё раз',
    ordersDescription: 'История ваших покупок и статус доставки.',
    addressesDescription: 'Сохранённые адреса для быстрого оформления заказов.',
    promosDescription: 'Персональные коды скидок, доступные в вашем кабинете.',
    navDashboard: 'Главная',
    statOrders: 'Заказы',
    statTotalSpent: 'Сумма покупок',
    statActivePromos: 'Активные промокоды',
    recentOrdersTitle: 'Последние заказы',
    viewAllOrders: 'Все заказы',
    quickAccessTitle: 'Быстрый доступ',
    editProfile: 'Редактировать профиль',
    notSpecified: 'Не указано',
  },
  receipt: {
    sectionTitle: 'Чек заказа',
    show: 'Показать',
    hide: 'Скрыть',
    checkNumber: 'Чек №',
    goods: 'Товары',
    discount: 'Скидка',
    delivery: 'Доставка',
    total: 'Итого',
    print: 'Распечатать чек',
    fiscalLabel: 'Фискальный чек',
    nonFiscalLabel: 'Расчётный документ',
    thankYou: 'Благодарим за покупку!',
  },
  profile: {
    sectionTitle: 'Личные данные',
    sectionDescription: 'Эти данные используются при оформлении заказов.',
    nameLabel: 'Имя и фамилия',
    nameRequired: 'Введите имя',
    phoneImmutableNote: 'Телефон изменить нельзя. Для смены номера обратитесь в поддержку.',
    saveError: 'Ошибка сохранения',
    savedLabel: 'Сохранено',
    emailLabel: 'Электронная почта',
    googleLockedMessage:
      'Вы вошли через Google — почта и пароль привязаны к Google-аккаунту, изменить их здесь нельзя.',
    newEmailLabel: 'Новый email',
    newEmailHint: 'На новый адрес придёт письмо с кодом подтверждения.',
    newEmailRequired: 'Введите новый email',
    codeSentTo: 'Код отправлен на {{email}}. Проверьте почту.',
    sendCodeError: 'Ошибка отправки кода',
    codeFromEmail: 'Код из письма',
    codeRequired: 'Введите код из письма',
    confirmButton: 'Подтвердить',
    invalidCode: 'Неверный код',
    emailChanged: 'Email успешно изменён',
    passwordSectionTitle: 'Пароль',
    passwordSectionHint: 'Отправим код на вашу почту. Введите его и новый пароль.',
    googlePasswordLockedMessage:
      'Вы вошли через Google — пароль задаётся в Google-аккаунте, изменить его здесь нельзя.',
    sendPasswordCodeButton: 'Отправить код для смены пароля',
    passwordCodeSentTo: 'Код отправлен на {{email}}. Проверьте почту.',
    newPasswordLabel: 'Новый пароль',
    passwordTooShort: 'Пароль должен быть не короче 8 символов',
    confirmPasswordButton: 'Сменить пароль',
    passwordChanged: 'Пароль успешно изменён',
    changeEmailButton: 'Сменить почту',
    confirmNewPasswordLabel: 'Повторите новый пароль',
    passwordsMismatch: 'Пароли не совпадают',
    passwordUnavailableMessage:
      'Для этого аккаунта пароль не задан — изменить его здесь нельзя.',
    googleAccountBadge: 'Google',
    currentPasswordLabel: 'Текущий пароль',
    currentPasswordHint: 'Подтвердите, что это вы, — введите текущий пароль.',
    currentPasswordRequired: 'Введите текущий пароль',
    oldEmailCodeLabel: 'Код из письма на текущую почту',
    oldEmailCodeHint: 'Отправим код на вашу текущую почту — так мы убедимся, что это вы.',
    sendOldEmailCodeButton: 'Отправить код на текущую почту',
    oldEmailCodeRequired: 'Введите код из письма на текущую почту',
  },
  cookieConsent: {
    message:
      'Мы используем файлы cookie для аналитики и персонализированной рекламы, чтобы улучшать сайт и предложения.',
    accept: 'Принять',
    decline: 'Отклонить',
  },
  seoDefaults: {
    defaultStoreName: 'Интернет-магазин',
    onlineStoreSuffix: '— интернет-магазин',
    defaultDescription:
      'Качественные товары от проверенных брендов. Доставка по всей Украине и гарантия на каждый товар.',
    defaultKeyword: 'интернет-магазин',
  },
  chat: {
    title: 'Онлайн-чат',
    close: 'Закрыть чат',
    greeting: 'Здравствуйте! Напишите, и мы поможем с выбором.',
    offline: 'Сейчас мы не на связи. Оставьте сообщение, и мы ответим в рабочее время.',
    name: 'Имя',
    contact: 'Телефон или email',
    message: 'Ваше сообщение',
    send: 'Отправить',
    tooFast: 'Слишком много сообщений. Подождите минуту.',
    needContact: 'Оставьте телефон или email, чтобы мы могли ответить.',
    failed: 'Не отправлено. Попробуйте ещё раз.',
  },
  unsubscribe: {
    title: 'Отписаться от напоминаний',
    text: 'Больше не присылать напоминания о корзине, товарах и отзывах на адрес',
    button: 'Отписаться',
    done: 'Готово. Письма о ваших заказах будут приходить, как и раньше.',
    failed: 'Не получилось. Попробуйте ещё раз.',
    badLink: 'Ссылка недействительна. Откройте её из письма ещё раз.',
  },
  serverErrors: {
    rateLimitOrders: 'Слишком много заказов подряд. Попробуйте позже.',
    rateLimitGeneric: 'Слишком много запросов, попробуйте позже',
    someItemsUnavailable: 'Некоторые товары недоступны',
    variantUnavailable: 'Вариант товара «{{name}}» недоступен',
    variantOutOfStock: 'Недостаточно товара «{{name}}» ({{label}}) на складе',
    productOutOfStock: 'Недостаточно товара «{{name}}» на складе',
    orderNotFound: 'Заказ не найден',
    orderPaidViaGateway: 'Заказ оплачивается через платёжный шлюз — используйте проверку статуса',
    paymentInvoiceFailed: 'Не удалось создать счёт на оплату. Попробуйте ещё раз или выберите другой способ оплаты.',
    reviewTextRequired: 'Введите текст отзыва',
    questionRequired: 'Введите вопрос',
    promoCodeRequired: 'Введите промокод',
    cartEmpty: 'Корзина пуста',
    promoNotFound: 'Промокод не найден',
    promoInactive: 'Промокод неактивен',
    promoNotYetActive: 'Промокод ещё не действует',
    promoExpired: 'Срок действия промокода истёк',
    promoUsageLimitReached: 'Лимит использования промокода исчерпан',
    promoMinOrder: 'Минимальная сумма заказа для промокода — {{amount}} ₴',
    promoNotApplicable: 'Промокод не применяется к товарам в корзине',
    promoNoDiscount: 'Промокод не даёт скидки на этот заказ',
    tooManyItems: 'Слишком много позиций в заказе (максимум {{max}})',
    invalidCartItem: 'Некорректный товар в корзине',
    invalidQuantity: 'Некорректное количество товара',
    invalidVariant: 'Некорректный вариант товара',
    invalidPrice: 'Некорректная цена товара',
    nameAndPhoneRequired: 'Укажите имя и телефон',
    invalidPhone: 'Укажите корректный номер телефона',
    invalidEmail: 'Укажите корректный email',
    deliveryMethodRequired: 'Выберите способ доставки',
    deliveryPlaceRequired: 'Укажите город и отделение или адрес доставки',
    courierOutside: 'Наш курьер не доставляет по этому адресу. Выберите доставку Новой Почтой',
    paymentMethodRequired: 'Выберите способ оплаты',
    invalidDeliveryMethod: 'Неизвестный способ доставки',
    invalidPaymentMethod: 'Неизвестный способ оплаты',
    codRequiresBranchDelivery: 'Наложенный платёж доступен только для Новой Почты и Укрпочты',
    productNotFound: 'Товар не найден',
  },
  notFoundPage: {
    title: 'Страница не найдена',
    heading: 'Страница не найдена',
    description:
      'Страница была удалена, перемещена или адрес введён с ошибкой. Попробуйте начать с главной страницы или загляните в каталог товаров.',
    homeButton: 'На главную',
    catalogButton: 'Каталог товаров',
  },
  auth: {
    loginTitle: 'Вход в аккаунт',
    loginNoAccount: 'Нет аккаунта?',
    loginRegisterLink: 'Зарегистрироваться',
    registerTitle: 'Создать аккаунт',
    registerHasAccount: 'Уже есть аккаунт?',
    registerLoginLink: 'Войти',
    forgotTitle: 'Восстановление пароля',
    forgotDescription: 'Введите почту — мы отправим код для сброса пароля. Код действует 15 минут.',
    forgotBackToLogin: 'Вспомнили пароль?',
    emailLabel: 'Электронная почта',
    passwordLabel: 'Пароль',
    newPasswordLabel: 'Новый пароль',
    forgotPasswordLink: 'Забыли пароль?',
    nameLabel: 'Имя и фамилия',
    phoneLabel: 'Номер телефона',
    otpLabel: 'Код из письма',
    minPasswordHint: 'Минимум 8 символов',
    loginButton: 'Войти',
    registerButton: 'Зарегистрироваться',
    sendCodeButton: 'Отправить код',
    resetPasswordButton: 'Сбросить пароль',
    resendCodeButton: 'Отправить код повторно',
    tooManyAttempts: 'Слишком много попыток входа. Подождите 2 минуты и попробуйте снова.',
    invalidCredentials: 'Неверная почта или пароль',
    nameRequired: 'Введите имя',
    invalidPhoneFormat: 'Введите корректный номер телефона (например, +380 67 123 45 67)',
    passwordTooShort: 'Пароль должен быть не менее 8 символов',
    phoneAlreadyRegistered: 'Этот номер телефона уже зарегистрирован',
    userAlreadyExists: 'Пользователь с такой почтой уже существует',
    registrationError: 'Ошибка регистрации',
    codeSent: 'Код отправлен на почту. Проверьте входящие (и папку «Спам»).',
    couldNotSendCode: 'Не удалось отправить код',
    otpMustBe6Digits: 'Код состоит из 6 цифр',
    invalidOrExpiredCode: 'Неверный или просроченный код',
    phoneRequiredTitle: 'Укажите номер телефона',
    phoneRequiredDescription:
      'Для завершения регистрации укажите ваш номер телефона. Он нужен для оформления и подтверждения заказов.',
    phoneSave: 'Сохранить',
    phoneSaveError: 'Не удалось сохранить номер',
    phoneExit: 'Выйти',
    continueWithGoogle: 'Продолжить с Google',
    googleFailed: 'Не удалось войти через Google. Попробуйте ещё раз или войдите с паролем.',
    orDivider: 'или',
    dialogTitle: 'Личный кабинет',
    tabLogin: 'Вход',
    tabRegister: 'Регистрация',
    emailDomainError:
      'Укажите настоящую электронную почту. Одноразовые ящики не принимаются.',
    verifyEmailTitle: 'Подтвердите почту',
    verifyEmailDescription:
      'Мы отправили 6-значный код на вашу почту. Введите его, чтобы подтвердить аккаунт. Проверьте также папку «Спам».',
    verifyEmailButton: 'Подтвердить',
    verifyEmailBanner: 'Подтвердите электронную почту: отправим код на ваш адрес.',
    verifyEmailOpen: 'Ввести код',
    emailVerified: 'Почта подтверждена',
  },
  errorPage: {
    label: 'Ошибка',
    heading: 'Что-то пошло не так',
    description:
      'Произошла непредвиденная ошибка. Попробуйте обновить страницу — если проблема повторяется, вернитесь позже.',
    retry: 'Попробовать снова',
    home: 'На главную',
  },
}

export const dictionaries: Record<Locale, Dictionary> = { uk, ru }

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? uk
}

/**
 * Fills `{{name}}`-style placeholders in a dictionary string, e.g.
 * `fillTemplate(t.serverErrors.productOutOfStock, { name: p.name })`. Used by
 * server actions that build a dynamic, locale-dependent error message instead
 * of returning a static dictionary string as-is.
 */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => String(values[key] ?? ''))
}
