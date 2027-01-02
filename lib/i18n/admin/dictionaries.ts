import type { Locale } from '@/lib/i18n/config'
import type { BotStatus } from '@/lib/chat/telegram'
import type { AttentionKind } from '@/lib/orders/attention'

/**
 * Admin-center dictionary. Deliberately separate from the storefront
 * dictionary (lib/i18n/dictionaries.ts): the admin center is a different
 * surface (internal staff tool, not SEO'd, no /ru URL prefix) and only needs
 * chrome/common strings translated incrementally, page by page, without
 * risking the shop's translations.
 *
 * Coverage so far: sidebar navigation, account menu, language switcher, and a
 * "common" bucket of generic action words for reuse across admin pages.
 * Extend this dictionary (and read it from individual admin pages) as more
 * screens get localized — see lib/i18n/admin/README.md.
 */
export type AdminDictionary = {
  common: {
    secretClear: string
    secretKeep: string
    secretWillClear: string
    save: string
    cancel: string
    delete: string
    edit: string
    add: string
    search: string
    filter: string
    actions: string
    yes: string
    no: string
    loading: string
    confirm: string
    close: string
    back: string
    readOnly: string
    language: string
    presetsTitle: string
    presetSave: string
    presetNamePlaceholder: string
    presetDeleteAria: string
    bulkActions: string
    columnsLabel: string
    globalSearchTitle: string
    globalSearchPlaceholder: string
    globalSearchEmpty: string
    globalSearchSections: string
    globalSearchProducts: string
    globalSearchOrders: string
    actionFailed: string
    serverSilent: string
  }
  signIn: {
    subtitle: string
    password: string
    submit: string
    invalid: string
    tooMany: string
    bootstrapTitle: string
    bootstrapSubtitle: string
    bootstrapName: string
    bootstrapSubmit: string
    error: string
    signInError: string
    twoFactorTitle: string
    twoFactorHint: string
    twoFactorSubmit: string
  }
  staffBot: {
    title: string,
    desc: string,
    notReady: string,
    link: string,
    linkHint: string,
    open: string,
    linked: string,
    unlink: string,
    waiting: string,
    groupHint: string,
    qr: string,
  }
  twoFactor: {
    recoveryTitle: string
    recoveryHint: string
    recoveryLeft: string
    recoveryRegenerate: string
    recoveryCopy: string
    recoveryCopied: string
    codePlaceholder: string
    requireTitle: string
    requireHint: string
    requireNeedOwn: string
    requireSaved: string
    mustEnroll: string
    pageTitle: string
    pageSubtitle: string
    title: string
    enabledHint: string
    disabledHint: string
    scanHint: string
    qrManualFallback: string
    openInApp: string
    enable: string
    confirm: string
    disable: string
    enabledToast: string
    disabledToast: string
    menuItem: string
  }
  ipBans: {
    title: string
    subtitle: string
    autoBanTitle: string
    autoBanHint: string
    autoBanMinutes: string
    alertsTitle: string
    alertsHint: string
    botTitle: string
    botHint: string
    botPerMinute: string
    saved: string
    addTitle: string
    ipPlaceholder: string
    reasonPlaceholder: string
    duration: string
    duration10m: string
    duration1h: string
    duration24h: string
    durationForever: string
    add: string
    added: string
    invalidIp: string
    ownIp: string
    failed: string
    colIp: string
    colReason: string
    colSource: string
    colUntil: string
    colCreated: string
    sourceAuto: string
    sourceManual: string
    forever: string
    expired: string
    empty: string
    remove: string
    removed: string
  }
  sidebar: {
    goToSite: string
    adminCenter: string
    mainNav: string
    signOut: string
    signingOut: string
    collapseSection: string
    expandSection: string
  }
  navSections: Record<string, string>
  design: {
    planned: string
    planRemoved: string
    plans: string
    plansHint: string
    planName: string
    planFrom: string
    planTo: string
    planAdd: string
    planNow: string
    planNowHint: string
    planForever: string
    planDates: string
    planPast: string
    planFull: string
    planOpened: string
    planDelete: string
    fonts: string
    fontsHint: string
    fontAdd: string
    fontDelete: string
    fontSample: string
    pagesShop: string
    pagesCategories: string
    pagesInfo: string
    categoryHint: string
    quietHint: string
    bannerStats: string
    statsViews: string
    statsClicks: string
    statsHint: string
    lettersTitle: string
    lettersHint: string
    letterShow: string
    conflict: string
    conflictPublished: string
    conflictSomeone: string
    conflictHint: string
    conflictTheirs: string
    conflictMine: string
    tabCode: string
    tabTemplates: string
    isOn: string
    isOff: string
    offHint: string
    offConfirm: string
    switchedOff: string
    switchedOn: string
    resetPage: string
    pageHint: string
    pageNew: string
    menuTitle: string
    menuHint: string
    menuItem: string
    menuOwn: string
    barTitle: string
    codeTitle: string
    codeHint: string
    codeBraces: string
    codeImport: string
    codeOutside: string
    codeExample: string
    codeExampleNote: string
    codeNames: string
    codeMade: string
    codeNothing: string
    jsonTitle: string
    jsonHint: string
    jsonBad: string
    apply: string
    cancel: string
    ownTemplates: string
    ownTemplate: string
    ownTemplatesHint: string
    templateName: string
    templateSave: string
    templateSaved: string
    templateNotSaved: string
    templateOpened: string
    templateDelete: string
    templateOverwrite: string
    title: string
    tabBlocks: string
    tabTheme: string
    tabBar: string
    tabVersions: string
    asIs: string
    wholeCatalog: string
    clear: string
    findProduct: string
    nothingFound: string
    up: string
    down: string
    show: string
    hide: string
    copy: string
    remove: string
    addBlock: string
    addHint: string
    presets: string
    presetsHint: string
    resetBlocks: string
    allBlocks: string
    addItem: string
    look: string
    template: string
    templateHint: string
    colorSets: string
    adjusted: string
    resetTheme: string
    barHint: string
    versionsHint: string
    onSite: string
    beforeConstructor: string
    noVersions: string
    open: string
    versionOpened: string
    fileHint: string
    download: string
    upload: string
    fileOpened: string
    fileBad: string
    undo: string
    redo: string
    textLanguage: string
    saving: string
    draftSaved: string
    saveFailed: string
    saveStale: string
    saveSilent: string
    saveAccess: string
    saveDatabase: string
    saveKept: string
    saveRestored: string
    blockEmpty: string
    blockEmptyHint: string
    takeText: string
    heroSettings: string
    menuTwins: string
    discard: string
    discardConfirm: string
    publish: string
    published: string
    publishedToast: string
    settings: string
    preview: string
    device: string
    desktop: string
    tablet: string
    phone: string
    page: string
    pageHome: string
    openTab: string
  }
  navItems: Record<string, string>
  roles: Record<string, string>
  orders: {
    listTitle: string
    listSubtitle: string
    createOrder: string
    searchPlaceholder: string
    statusPlaceholder: string
    allStatuses: string
    notFoundTitle: string
    notFoundSubtitle: string
    back: string
    next: string
    pageOf: string
    statTotal: string
    statNew: string
    statActive: string
    statRevenue: string
    backToOrdersAria: string
    orderNumber: string
    packingSlip: string
    orderCompleted: string
    paidWith: string
    fiscalTitle: string
    fiscalDone: string
    fiscalPending: string
    fiscalError: string
    fiscalNone: string
    fiscalIssue: string
    fiscalRetry: string
    fiscalView: string
    fiscalIssued: string
    fiscalFailed: string
    fiscalRefundTitle: string
    fiscalRefundOldHint: string
    itemsInOrder: string
    sku: string
    units: string
    customer: string
    payment: string
    paymentNotSelected: string
    delivery: string
    method: string
    address: string
    cost: string
    trackingLabel: string
    saveTracking: string
    history: string
    total: string
    itemsCountLabel: string
    discount: string
    toPay: string
    actions: string
    writeToCustomer: string
    notes: string
    notePlaceholder: string
    save: string
    tags: string
    newOrder: string
    saveOrder: string
    addItem: string
    noItemsYet: string
    stockLabel: string
    name: string
    namePlaceholder: string
    phone: string
    phonePlaceholder: string
    emailLabel: string
    emailPlaceholder: string
    notSelectedOption: string
    changeAddress: string
    addressSaved: string
    addressEmpty: string
    doorAddress: string
    doorPlaceholder: string
    city: string
    branch: string
    tagsHint: string
    removeTagAria: string
    newTagPlaceholder: string
    searchDialogPlaceholder: string
    searching: string
    nothingFound: string
    trafficSource: string
    utmCampaign: string
    utmMedium: string
    utmTerm: string
    utmContent: string
    toastStatusUpdated: string
    toastBulkPartial: string
    toastPaymentUpdated: string
    toastTrackingSaved: string
    toastNoteSaved: string
    toastTtnCreated: string
    ttnUnpaidWarning: string
    toastRefunded: string
    createTtn: string
    ttnForceCreateTitle: string
    ttnForceCreateConfirm: string
    ttnAlreadyLinked: string
    printTtn: string
    trackTtn: string
    refundViaGateway: string
    refundPartial: string
    refundAmountLabel: string
    changeConfirmTitle: string
    changeConfirmAction: string
    changeConfirmKeep: string
    changeConfirmCancelled: string
    toastRefundDue: string
    bulkCancelWarning: string
    bulkCancelPaid: string
    changeConfirmRefunded: string
    changeConfirmPartial: string
    refundConfirmTitle: string
    refundConfirmFull: string
    refundConfirmPartial: string
    refundConfirmAction: string
    refundInvalidAmount: string
    allPayments: string
    paymentFilter: string
    missingTtn: string
    bulkStatus: string
    selectedCount: string
    printTtnBulk: string
    newOrderToast: string
    toastError: string
    toastSendError: string
    toastOpeningMessenger: string
    toastEmailSent: string
    toastNetworkError: string
    toastProductAdded: string
    toastAddAtLeastOneItem: string
    toastOrderCreated: string
    toastCreateFailed: string
    presetNew: string
    presetUnpaid: string
    presetNoTtn: string
    bulkEditTitle: string
    bulkApplyTo: string
    clearSelection: string
  }
  paymentMethods: {
    online: string
    cod: string
    prepay: string
    cash: string
  }
  deliveryMethods: {
    nova_poshta: string
    ukrposhta: string
    courier: string
    np_courier: string
    pickup: string
  }
  messengers: {
    email: string
    viber: string
    telegram: string
    whatsapp: string
    sms: string
  }
  products: {
    title: string
    countOne: string
    countFew: string
    countMany: string
    inCatalog: string
    exportCsv: string
    addProduct: string
    searchPlaceholder: string
    categoryPlaceholder: string
    allCategories: string
    statusPlaceholder: string
    allStatuses: string
    visible: string
    hidden: string
    inStock: string
    outOfStock: string
    lowStock: string
    comingSoonBadge: string
    preorderBadge: string
    popular: string
    sortPlaceholder: string
    sortNewest: string
    sortOldest: string
    priceAsc: string
    priceDesc: string
    byName: string
    selectedCount: string
    show: string
    hide: string
    toTrash: string
    colProduct: string
    colSku: string
    colCategories: string
    colPrice: string
    colViews: string
    colStock: string
    colStatus: string
    colActions: string
    notFound: string
    addFirst: string
    popularBadge: string
    noName: string
    edit: string
    duplicate: string
    pageLabel: string
    pageOf: string
    back: string
    next: string
    moveToTrashTitle: string
    moveToTrashDescSingle: string
    moveToTrashDescMany: string
    cancel: string
    toastShown: string
    toastHidden: string
    toastMovedToTrash: string
    toastCopied: string
    toastCopyError: string
    toastGenericError: string
    toastProductShown: string
    toastProductHidden: string
    bulkPrice: string
    bulkStock: string
    bulkCategory: string
    applyPrice: string
    applyStock: string
    applyCategory: string
    toastPriceSet: string
    toastStockAdjusted: string
    inlineEditHint: string
    errInvalidProduct: string
    errInvalidPrice: string
    errInvalidStock: string
    errProductNotFound: string
    errVariantMatrixPrice: string
    errVariantMatrixStock: string
    errNothingSelected: string
    errZeroDelta: string
    toastBulkSkippedVariants: string
    toastCategorySet: string
    stockHistory: string
    presetVisible: string
    presetOutOfStock: string
    presetHidden: string
    presetPopular: string
    duplicateSku: string
    bulkChooseAction: string
    bulkActionDiscount: string
    bulkDiscountLabel: string
    bulkDiscountHint: string
    toastDiscountSet: string
    exportXlsx: string
    bulkActionPrice: string
    bulkActionStock: string
    bulkActionCategory: string
    bulkActionTrash: string
    bulkActionChars: string
    bulkBrandLabel: string
    bulkBrandPlaceholder: string
    bulkCharsHint: string
    bulkCharNamePlaceholder: string
    bulkCharValuePlaceholder: string
    bulkAddChar: string
    bulkRemoveCharAria: string
    toastCharsSet: string
    errCharsEmpty: string
    bulkPriceLabel: string
    bulkStockHint: string
    bulkCategoryLabel: string
    bulkTrashWarning: string
    bulkApplyTo: string
    clearSelection: string
    invalidNumber: string
  }
  categories: {
    title: string
    countOne: string
    countFew: string
    countMany: string
    addCategory: string
    colName: string
    colImage: string
    colSlug: string
    colParent: string
    colProducts: string
    colVisibility: string
    colActions: string
    image: string
    imageHint: string
    none: string
    notFound: string
    showAria: string
    hideAria: string
    visible: string
    hidden: string
    editAria: string
    deleteAria: string
    editTitle: string
    newTitle: string
    dialogHint: string
    nameRu: string
    nameUk: string
    descriptionRu: string
    descriptionUk: string
    parentCategory: string
    cascaderHint: string
    rootPlaceholder: string
    childPlaceholder: string
    productCategoryLabel: string
    clearCategoryAria: string
    noneRoot: string
    sortOrder: string
    showOnSite: string
    cancel: string
    save: string
    create: string
    deleteTitle: string
    deleteDescription: string
    deleteWithProducts: string
    delete: string
    toastFillBothLanguages: string
    toastUpdated: string
    toastCreated: string
    toastSaveError: string
    toastDeleted: string
    toastDeleteError: string
  }
  groups: {
    title: string
    subtitle: string
    countOne: string
    countFew: string
    countMany: string
    addGroup: string
    colName: string
    colSlug: string
    colProducts: string
    colSortOrder: string
    colStatus: string
    colActions: string
    notFound: string
    deactivateAria: string
    activateAria: string
    active: string
    inactive: string
    editAria: string
    deleteAria: string
    editTitle: string
    newTitle: string
    dialogHint: string
    nameRu: string
    nameUk: string
    descriptionRu: string
    descriptionUk: string
    sortOrder: string
    isActive: string
    cancel: string
    save: string
    create: string
    deleteTitle: string
    deleteDescription: string
    delete: string
    toastFillBothLanguages: string
    toastUpdated: string
    toastCreated: string
    toastSaveError: string
    toastDeleted: string
    toastDeleteError: string
  }
  media: {
    title: string
    subtitle: string
    searchPlaceholder: string
    upload: string
    backfill: string
    backfillDone: string
    empty: string
    altUk: string
    altRu: string
    saveAlt: string
    altSaved: string
    copyUrl: string
    urlCopied: string
    delete: string
    deleted: string
    deleteConfirm: string
    inUse: string
    pickTitle: string
    pickFromLibrary: string
    pickEmpty: string
    pickMoreHint: string
    loadMore: string
  }
  trash: {
    title: string
    subtitle: string
    restore: string
    deleteForever: string
    deleteSelectedTitle: string
    deleteSelectedDescription: string
    deleteOneTitle: string
    cancel: string
    emptyTrash: string
    emptyTrashTitle: string
    emptyTrashDescription: string
    itemOne: string
    itemFew: string
    itemMany: string
    empty: string
    selectAllAria: string
    selectRowAria: string
    colName: string
    colSku: string
    colPrice: string
    colQuantity: string
    colDeletedAt: string
    colActions: string
    noName: string
    restoreAria: string
    deleteForeverAria: string
    toastRestored: string
    toastRestoreError: string
    toastDeletedForever: string
    toastDeleteError: string
    toastEmptied: string
    toastEmptyError: string
  }
  customers: {
    title: string
    countOne: string
    countFew: string
    countMany: string
    addCustomer: string
    searchPlaceholder: string
    reliabilityPlaceholder: string
    anyReliability: string
    reliabilityHigh: string
    reliabilityMedium: string
    find: string
    colCustomer: string
    colContacts: string
    colReliability: string
    colOrders: string
    colTurnover: string
    colLastOrder: string
    colActions: string
    notFound: string
    pageLabel: string
    removeTagAria: string
    actionsAria: string
    edit: string
    addTag: string
    delete: string
    pageOf: string
    back: string
    next: string
    addTagTitle: string
    tagPlaceholder: string
    cancel: string
    add: string
    deleteTitle: string
    deleteDescription: string
    toastArchived: string
    toastDeleteError: string
    toastTagAdded: string
    toastError: string
    contactViber: string
    contactSkype: string
    contactWhatsapp: string
    contactTelegram: string
    contactEmail: string
    contactPhone: string
    dialogEditTitle: string
    dialogNewTitle: string
    dialogHint: string
    firstName: string
    lastName: string
    firstNamePlaceholder: string
    lastNamePlaceholder: string
    mainPhone: string
    email: string
    reliabilityScore: string
    contactChannels: string
    addChannel: string
    noChannels: string
    channelValuePlaceholder: string
    removeChannelAria: string
    note: string
    notePlaceholder: string
    save: string
    saving: string
    create: string
    toastUpdated: string
    toastCreated: string
    toastSaveError: string
  }
  settings: {
    pageTitle: string
    pageSubtitle: string
    saveButton: string
    navGeneral: string
    navHomepage: string
    navSeo: string
    navDesign: string
    navBranding: string
    navContacts: string
    navWidget: string
    navChat: string
    chatEnabled: string
    chatEnabledDesc: string
    chatHours: string
    chatHoursDesc: string
    chatContact: string
    chatContactDesc: string
    chatGreetingUk: string
    chatGreetingRu: string
    chatOfflineUk: string
    chatOfflineRu: string
    chatTelegram: string
    chatTelegramDesc: string
    chatConnect: string
    chatOperators: string
    chatOperatorsDesc: string
    chatLinked: string
    chatNotLinked: string
    chatOperatorActive: string
    chatStaff: string
    chatOperatorRemove: string
    chatLinkLabel: string
    chatCopy: string
    chatCopied: string
    chatOperatorName: string
    chatOperatorAdd: string
    chatBot: Record<BotStatus['state'], string>
    navSocial: string
    navEmail: string
    navNotifications: string
    navAds: string
    navGoogleAuth: string
    navProm: string
    navStorage: string
    navSystem: string
    groupStore: string
    groupAppearance: string
    groupContacts: string
    groupMarketing: string
    groupIntegrations: string
    groupSystem: string
    cacheTitle: string
    cacheDesc: string
    clearCacheLabel: string
    clearCacheHint: string
    clearCacheButton: string
    toastCacheCleared: string
    toastCacheClearError: string
    storeNameLabel: string
    storeDescLabel: string
    openCartTitle: string
    openCartDesc: string
    storefrontCacheTitle: string
    storefrontCacheDesc: string
    sessionBindingTitle: string
    sessionBindingDesc: string
    minOrderTitle: string
    minOrderDesc: string
    minOrderAmountLabel: string
    heroTitle: string
    heroDesc: string
    heroSlidesTitle: string
    heroSlidesDesc: string
    localeUk: string
    localeRu: string
    heroBadgeLabel: string
    heroBadgeHint: string
    heroTitleLabel: string
    heroTextLabel: string
    heroButtonLabel: string
    heroButtonHint: string
    heroLinkLabel: string
    heroLinkHint: string
    heroImageLabel: string
    heroImageHint: string
    benefitsTitle: string
    benefitsDesc: string
    benefitTitleLabel: string
    benefitTextLabel: string
    benefitIconLabel: string
    benefitIconHint: string
    domainLabel: string
    domainHint: string
    metaTitleLabel: string
    onlineStoreSuffix: string
    charsCount: string
    metaDescLabel: string
    metaDescPlaceholder: string
    keywordsLabel: string
    keywordsPlaceholder: string
    keywordsHint: string
    gscHint: string
    gscPlaceholder: string
    indexingTitle: string
    indexingDesc: string
    templateTitle: string
    templateDesc: string
    premiumBadge: string
    nicheTemplatesTitle: string
    baseTemplatesTitle: string
    adminThemeTitle: string
    adminThemeDesc: string
    defaultLangTitle: string
    defaultLangDesc: string
    localePromptTitle: string
    localePromptDesc: string
    localePromptBrowser: string
    localePromptModal: string
    imageReplace: string
    imageChooseFile: string
    imageDelete: string
    imageReplaceAria: string
    imageUploadAria: string
    imageUrlPlaceholder: string
    imageUploadError: string
    logoLabel: string
    logoHint: string
    faviconLabel: string
    faviconHint: string
    ogImageLabel: string
    ogImageHint: string
    phonesTitle: string
    phonesDesc: string
    removePhoneAria: string
    addPhoneButton: string
    addressTitle: string
    addressOptional: string
    addressPlaceholder: string
    hoursTitle: string
    dayOff: string
    weekMon: string
    weekTue: string
    weekWed: string
    weekThu: string
    weekFri: string
    weekSat: string
    weekSun: string
    widgetTitle: string
    widgetDesc: string
    channelsLabel: string
    enableAllButton: string
    disableAllButton: string
    widgetFootnote: string
    channelPhoneLabel: string
    channelPhoneHint: string
    channelWhatsappLabel: string
    channelWhatsappHint: string
    channelTelegramLabel: string
    channelTelegramHint: string
    channelTelegramPlaceholder: string
    channelViberLabel: string
    channelViberHint: string
    channelEmailLabel: string
    channelEmailHint: string
    emailToggleTitle: string
    emailTestSaveFirst: string
    emailTestEmpty: string
    emailTestError: string
    emailTestTitle: string
    emailTestDesc: string
    emailTestButton: string
    emailToggleDesc: string
    providerLabel: string
    fromNameLabel: string
    fromEmailLabel: string
    smtpHostLabel: string
    smtpPortLabel: string
    smtpUserLabel: string
    smtpPasswordLabel: string
    smtpTip: string
    dkimTitle: string
    dkimDesc: string
    dkimSelectorLabel: string
    dkimKeyLabel: string
    dnsBoxTitle: string
    dnsSpf: string
    dnsDkim: string
    dnsDmarc: string
    dnsImportant: string
    dnsImportantLabel: string
    notifSectionTitle: string
    notifSectionDesc: string
    customerEmailTitle: string
    customerEmailDesc: string
    adminEmailTitle: string
    adminEmailDesc: string
    adminEmailLabel: string
    adminEmailPlaceholder: string
    telegramTitle: string
    telegramDesc: string
    telegramTokenLabel: string
    tgTokenSteps: string
    tgConnect: string
    tgChangeToken: string
    tgBotOn: string
    tgBadToken: string
    tgWhere: string
    tgGroup: string
    tgNobody: string
    tgUnreachable: string
    tgLinkGroup: string
    tgManual: string
    tgDone: string
    telegramChatIdLabel: string
    telegramChatIdHint: string
    telegramChatIdPlaceholder: string
    testButton: string
    remindersTitle: string
    remindersDesc: string
    remindersMailOff: string
    stockAlertTitle: string
    stockAlertDesc: string
    cartReminderTitle: string
    cartReminderDesc: string
    cartReminderLabel: string
    reviewRequestTitle: string
    reviewRequestDesc: string
    reviewRequestLabel: string
    lowStockAlertTitle: string
    lowStockAlertDesc: string
    lowStockAlertLabel: string
    toastTelegramSent: string
    toastTelegramError: string
    convTitle: string
    convDesc: string
    conversionIdLabel: string
    conversionLabelLabel: string
    gaTitle: string
    gaDesc: string
    gaMeasurementLabel: string
    gaHint: string
    gaServerHint: string
    enhancedConvTitle: string
    enhancedConvDesc: string
    merchantTitle: string
    merchantDesc: string
    merchantLocaleNote: string
    reviewsMerchantIdLabel: string
    reviewsMerchantIdHint: string
    merchantCategoryLabel: string
    merchantCategoryPlaceholder: string
    merchantCategoryHint: string
    merchantShippingPriceLabel: string
    merchantShippingPricePlaceholder: string
    merchantShippingCountryLabel: string
    copyButton: string
    toastCopied: string
    toastCopyFailed: string
    googleAuthTitle: string
    googleAuthDescPrefix: string
    googleAuthDescLink: string
    googleAuthDescSuffix: string
    googleAuthToggleTitle: string
    googleAuthToggleConfigured: string
    googleAuthToggleNotConfigured: string
    clientIdLabel: string
    clientSecretLabel: string
    showSecretAria: string
    hideSecretAria: string
    secretHint: string
    secretSavedHint: string
    redirectTitle: string
    redirectHint: string
    promTitle: string
    promDescPrefix: string
    promDescLink: string
    promDescSuffix: string
    promToggleTitle: string
    promToggleOn: string
    promToggleOff: string
    promTokenLabel: string
    promTokenHint: string
    promSyncPricesLabel: string
    promSyncPricesHint: string
    promSyncStockLabel: string
    promSyncStockHint: string
    promSyncCharacteristicsLabel: string
    promSyncCharacteristicsHint: string
    promLastSyncLabel: string
    promNeverSynced: string
    promSyncNowButton: string
    promSyncing: string
    promSyncStarted: string
    promSyncError: string
    promIntervalLabel: string
    promIntervalHint: string
    promTokenSaved: string
    promSyncDisconnected: string
    storageTitle: string
    storageDesc: string
    storageDriverLabel: string
    storageDriverLocal: string
    storageDriverS3: string
    storageEndpointLabel: string
    storageEndpointHint: string
    storageRegionLabel: string
    storageBucketLabel: string
    storageAccessKeyLabel: string
    storageSecretKeyLabel: string
    storageSecretHint: string
    storagePublicUrlLabel: string
    storagePublicUrlHint: string
    storageTestButton: string
    storageTesting: string
    storageTestOk: string
    storageTestError: string
    storageLocalInfo: string
    storageMigrateButton: string
    storageMigrating: string
    storageMigrateDone: string
    storageMigrateError: string
    storageCleanupButton: string
    storageCleanupInfo: string
    storageCleanupConfirm: string
    storageCleanupDone: string
    storageCleanupError: string
    storageSaveFirstHint: string
    navCheckbox: string
    checkboxTitle: string
    checkboxDesc: string
    checkboxEnabled: string
    checkboxEnabledHint: string
    checkboxTestMode: string
    checkboxTestModeHint: string
    checkboxLicenseLabel: string
    checkboxPinLabel: string
    checkboxSecretHint: string
    checkboxAutoShift: string
    checkboxAutoShiftHint: string
    checkboxPaymentLabelLabel: string
    checkboxTestButton: string
    checkboxTestOk: string
    checkboxShiftLabel: string
    checkboxShiftOpened: string
    checkboxShiftClosed: string
    checkboxShiftOpen: string
    checkboxShiftClose: string
    checkboxShiftRefresh: string
    checkboxError: string
    uploadErrorDefault: string
    toastSettingsSaved: string
    toastSettingsSaveError: string
    toastNeedsMigration: string
  }
  updates: {
    title: string
    subtitle: string
    currentVersionLabel: string
    latestVersionLabel: string
    upToDate: string
    updateAvailable: string
    checkErrorTitle: string
    checkErrorDesc: string
    changelogLink: string
    recheckButton: string
    updateButton: string
    updatingButton: string
    updateStartedTitle: string
    updateStartedDesc: string
    updateErrorTitle: string
    updateErrorDesc: string
    updateBackupFailed: string
    updateBackupRunning: string
    updaterNotConfigured: string
    dbSchemaTitle: string
    dbSchemaDesc: string
    dbChecking: string
    dbCheckButton: string
    dbVersionLabel: string
    dbAppliedAtLabel: string
    dbNeverApplied: string
    dbUpToDate: string
    dbUpdateAvailable: string
    dbApplyButton: string
    dbApplying: string
    dbAppliedTitle: string
    dbAppliedDesc: string
    dbCheckError: string
    dbApplyErrorTitle: string
    dbApplyErrorDesc: string
  }
  delivery: {
    pageTitle: string
    pageSubtitle: string
    npDesc: string
    npApiKeyLabel: string
    npApiKeyPlaceholder: string
    npApiKeyHintReal: string
    npApiKeyHintDemo: string
    npCheckTitle: string
    npSenderPhoneLabel: string
    npDefaultWeightLabel: string
    npCodLabel: string
    npPayerLabel: string
    priceLabel: string
    freeFromLabel: string
    priceHint: string
    npPayerSender: string
    npPayerRecipient: string
    npPayerHint: string
    npCodUnset: string
    npCodTransfer: string
    npCodControl: string
    npCodManual: string
    npCodHint: string
    npCodRequired: string
    npPullFromCabinet: string
    npSenderPulled: string
    npWeightInvalid: string
    npPullHint: string
    npCitySenderRef: string
    npSenderRef: string
    npSenderAddressRef: string
    npContactSenderRef: string
    courierTitle: string
    zoneTitle: string
    zoneAll: string
    zoneCities: string
    zoneCircle: string
    zoneArea: string
    zoneCitiesHint: string
    zoneCity: string
    zoneCityPlaceholder: string
    zoneAdd: string
    zoneRemove: string
    zoneFull: string
    zoneCircleHint: string
    zoneStreet: string
    zoneStreetPlaceholder: string
    zoneFrom: string
    zoneFromOld: string
    zoneNoPlace: string
    zoneRough: string
    zoneAreaHint: string
    zoneNote: string
    zoneCitiesInvalid: string
    zoneCircleInvalid: string
    zoneKm: string
    npCourierTitle: string
    npCourierDesc: string
    npCourierToggle: string
    npCourierToggleDesc: string
    npCourierOn: string
    npCourierOff: string
    npCourierPriceHint: string
    courierDesc: string
    courierToggle: string
    courierCash: string
    courierCashHint: string
    courierNoteUk: string
    courierNoteRu: string
    courierNoteHint: string
    courierPriceHint: string
    courierGoogle: string
    courierGoogleHint: string
    courierKey: string
    courierDaily: string
    courierDailyHint: string
    courierDailyInvalid: string
    courierCheck: string
    courierKeyWorks: string
    courierKeyAdd: string
    courierKeyRemove: string
    courierKeyUsed: string
    ukrDesc: string
    ukrToggleLabel: string
    ukrToggleDesc: string
    toastUkrEnabled: string
    toastUkrDisabled: string
    badgeActive: string
    badgeRequired: string
    badgeDisabled: string
    searchDemoBadge: string
    searchStep1Label: string
    searchCityPlaceholder: string
    searchFindButton: string
    searchRegionSuffix: string
    searchStep2LabelPrefix: string
    searchTabBranch: string
    searchTabPostomat: string
    searchWhFilterPlaceholder: string
    searchLoading: string
    searchNothingFound: string
    searchMaxWeightPrefix: string
    searchMaxWeightSuffix: string
  }
  payments: {
    pageTitle: string
    pageSubtitle: string
    tabProcessing: string
    tabMethods: string
    tabGateways: string
    statusCreated: string
    statusPending: string
    statusPaid: string
    statusPartiallyRefunded: string
    statusRefunded: string
    statusFailed: string
    statusExpired: string
    statTotal: string
    statPaid: string
    statRefunded: string
    statPending: string
    createButton: string
    colOrder: string
    colGateway: string
    colAmount: string
    colStatus: string
    colCustomer: string
    colDate: string
    colActions: string
    emptyPayments: string
    refundedPrefix: string
    refundPendingPrefix: string
    refundReturned: string
    refundNotReturned: string
    refundReturnedConfirm: string
    refundNotReturnedConfirm: string
    openPayment: string
    refreshStatus: string
    markPaid: string
    refundAction: string
    newPaymentTitle: string
    newPaymentDesc: string
    noActiveGateways: string
    gatewayLabel: string
    gatewaySelectPlaceholder: string
    currencyLabel: string
    amountLabel: string
    descLabel: string
    descPlaceholder: string
    customerLabel: string
    phoneLabel: string
    emailLabel: string
    createInvoiceButton: string
    refundDialogTitle: string
    refundDialogDescPrefix: string
    refundDialogAlreadyRefunded: string
    refundAmountLabel: string
    refundHintPrefix: string
    refundHintSuffix: string
    confirmRefundButton: string
    toastSelectGateway: string
    toastInvalidAmount: string
    toastRefundAmount: string
    wfpMerchantLoginHint: string
    wfpSecretKeyHint: string
    wfpDomainHint: string
    wfpPasswordHint: string
    monobankTokenLabel: string
    monobankTokenHint: string
    optionalLabel: string
    copiedToast: string
    copyFailedToast: string
    secretStoredHint: string
    copyAria: string
    serviceUrlLabel: string
    approvedUrlLabel: string
    webhookUrlLabel: string
    redirectUrlLabel: string
    urlsSectionTitlePrefix: string
    urlsHintPrefix: string
    urlsHintWfpSuffix: string
    urlsHintMonoSuffix: string
    urlsHintLiqpaySuffix: string
    urlsHintEnd: string
    wfpDesc: string
    monoDesc: string
    liqpayDesc: string
    liqpayPublicKeyHint: string
    liqpayPrivateKeyHint: string
    badgeActiveGateway: string
    badgeDisabledGateway: string
    badgeTestMode: string
    toastFillFields: string
    activeSwitchLabel: string
    activeSwitchDesc: string
    testSwitchLabel: string
    testSwitchDesc: string
    statusEnabled: string
    statusDisabledMethod: string
    availableAtCheckoutLabel: string
    customerCanChooseDesc: string
    codHint: string
    onlineHint: string
    activeGatewaysPrefix: string
    noActiveGatewaysHint: string
    requisitesDesc: string
    requisitesTypeLabel: string
    tabCard: string
    tabRequisites: string
    cardNumberLabel: string
    cardHolderLabel: string
    edrpouLabel: string
    recipientNameLabel: string
    ibanLabel: string
    toastCardFieldsRequired: string
    toastRequisitesFieldsRequired: string
    toastMethodEnabledSuffix: string
    toastMethodDisabledSuffix: string
    pageOfTemplate: string
    backButton: string
    forwardButton: string
  }
  promotions: {
    tabAll: string
    tabActive: string
    tabInactive: string
    searchPlaceholder: string
    emptyTitle: string
    emptyDesc: string
    addButton: string
    pageTitle: string
    pageSubtitle: string
    noResults: string
    statTotal: string
    previewBuyerTitle: string
    previewBuyerHint: string
    deleteDialogTitle: string
    deleteDialogDesc: string
    toastActivated: string
    toastDeactivated: string
    toastDeleted: string
    toastCodeCopied: string
    toastCodeCopyFailed: string
    targetAll: string
    targetGroups: string
    targetProducts: string
    noEndDate: string
    usedLabel: string
    totalDiscountLabel: string
    statusSr: string
    stateEnded: string
    stateUsed: string
    statePlanned: string
    actionsAria: string
    copyCodeAction: string
    formSubtitle: string
    backAria: string
    formTitleNew: string
    formTitleEdit: string
    saveButtonSaving: string
    saveButtonDefault: string
    sectionMainInfo: string
    typePromoTitle: string
    typePromoDesc: string
    typeDiscountTitle: string
    typeDiscountDesc: string
    nameLabel: string
    namePlaceholder: string
    discountTypeLabel: string
    discountTypePercent: string
    discountTypeFixed: string
    discountValueLabel: string
    promoCodeLabel: string
    generateButton: string
    sectionScope: string
    scopeAllTitle: string
    scopeAllDesc: string
    scopeGroupsTitle: string
    scopeGroupsDesc: string
    scopeProductsTitle: string
    scopeProductsDesc: string
    noGroups: string
    noProducts: string
    sectionLimits: string
    limitUsageTitle: string
    limitUsagePlaceholder: string
    limitMinOrderTitle: string
    limitMinOrderPlaceholder: string
    noStackingTitle: string
    excludeWholesaleTitle: string
    sectionDates: string
    startDateLabel: string
    endDateLabel: string
    setEndDateLabel: string
    sectionSummary: string
    summaryTypeLabel: string
    summaryTypePromo: string
    summaryTypeDiscount: string
    summaryNameLabel: string
    summaryDiscountLabel: string
    summaryPromoCodeLabel: string
    summaryScopeLabel: string
    summaryGroupsPrefix: string
    summaryProductsPrefix: string
    summaryLimitsLabel: string
    summaryLimitUsagePrefix: string
    summaryLimitMinOrderPrefix: string
    summaryNoStacking: string
    summaryExcludeWholesale: string
    summaryNone: string
    summaryDatesLabel: string
    summaryFromNoEnd: string
    sectionUsageStats: string
    statAppliedCount: string
    statOrdersTotal: string
    statDiscountTotal: string
    statsHint: string
    toastCreated: string
    toastCreateError: string
    toastUpdated: string
    toastUpdateError: string
  }
  statistics: {
    days7: string
    days30: string
    days90: string
    statusNew: string
    statusProcessing: string
    statusShipped: string
    statusDone: string
    statusCancelled: string
    statusPendingPayment: string
    methodNovaPoshta: string
    methodUkrposhta: string
    methodPickup: string
    methodCourier: string
    methodCod: string
    methodCard: string
    methodCash: string
    methodBankTransfer: string
    methodRequisites: string
    weekdayMon: string
    weekdayTue: string
    weekdayWed: string
    weekdayThu: string
    weekdayFri: string
    weekdaySat: string
    weekdaySun: string
    pageTitle: string
    pageSubtitle: string
    cardVisitors: string
    cardPageViews: string
    cardProductViews: string
    cardAddToCart: string
    cardOrders: string
    cardRevenuePeriod: string
    cardRevenueReceived: string
    cardCost: string
    cardNetProfit: string
    marginLabel: string
    cardAvgCheck: string
    avgItemsPerOrderPrefix: string
    avgItemsPerOrderSuffix: string
    cardAbandonedCarts: string
    potentialPrefix: string
    chartRevenueProfitTitle: string
    seriesRevenue: string
    seriesProfit: string
    seriesOrders: string
    funnelTitle: string
    funnelVisitors: string
    funnelProductViews: string
    funnelAddToCart: string
    funnelOrders: string
    funnelPaid: string
    funnelFulfilled: string
    funnelOfPrevSuffix: string
    funnelDepthLabel: string
    funnelDepthHint: string
    conversionOverallPrefix: string
    conversionCartPrefix: string
    statsApproximateNote: string
    orderStatusesTitle: string
    noOrdersPeriod: string
    topProductsTitle: string
    unitsSoldSuffix: string
    profitSuffix: string
    noSalesPeriod: string
    categorySalesTitle: string
    noDataPeriod: string
    weekdayOrdersTitle: string
    customersTitle: string
    uniqueLabel: string
    newLabel: string
    returningLabel: string
    topCustomersTitle: string
    ordersShortSuffix: string
    noData: string
    deliveryMethodsTitle: string
    paymentMethodsTitle: string
    trafficDynamicsTitle: string
    seriesViews: string
    seriesVisitors: string
    topPagesTitle: string
    trafficSourcesTitle: string
    directTraffic: string
    methodUnspecified: string
    visitorsDetailTitle: string
    humansLabel: string
    botsLabel: string
    visitorsLabel: string
    pageViewsShort: string
    topBotsTitle: string
    geoTitle: string
    geoHumansHint: string
    geoCountries: string
    geoRegions: string
    geoCities: string
    geoUnknown: string
    geoUnknownHint: string
    days1: string
    trafficAll: string
    trafficHumans: string
    exportCsv: string
    resetButton: string
    resetArmText: string
    resetConfirmButton: string
    resetCancelButton: string
    resetWorking: string
    resetDone: string
    resetFailed: string
    resetDismiss: string
    resetClearsNote: string
    profitUnknownNote: string
    qualityNote: string
  }
  analytics: {
    pageTitle: string
    pageSubtitle: string
    fromLabel: string
    toLabel: string
    applyButton: string
    roasTitle: string
    roasHint: string
    colSource: string
    colMedium: string
    colCampaign: string
    colOrders: string
    colRevenue: string
    colSpend: string
    colRoas: string
    totalRow: string
    noSpend: string
    saveSpendButton: string
    spendSaved: string
    spendSaveError: string
    spendPlaceholder: string
    emptyReport: string
    funnelTitle: string
    funnelSubtitle: string
    funnelLimitation: string
    untrackedHint: string
    stepCarts: string
    stepCheckoutVisits: string
    stepOrders: string
    stepPaid: string
    stepFulfilled: string
    untrackedContacts: string
    untrackedDelivery: string
    untrackedPayment: string
    conversionFromPrev: string
    dropOff: string
    noData: string
  }
  import: {
    pageTitle: string
    pageSubtitle: string
    uploadCardTitle: string
    uploadCardDescription: string
    chooseFileButton: string
    rowsBadgeTemplate: string
    colName: string
    colSku: string
    colPrice: string
    colQty: string
    showingFirstTemplate: string
    importButtonTemplate: string
    historyCardTitle: string
    tableFile: string
    tableType: string
    tableStatus: string
    tableTotal: string
    tableSuccess: string
    tableFailed: string
    tableDate: string
    noImportsYet: string
    logShow: string
    logHide: string
    logTitle: string
    statusCompleted: string
    statusProcessing: string
    statusFailed: string
    statusPending: string
    promCardTitle: string
    promCardDescription: string
    promUrlPlaceholder: string
    promStartButton: string
    promContinueButton: string
    promUnfinishedTitle: string
    promProcessedOfTotalTemplate: string
    promImportingSuffix: string
    promDoneSuffix: string
    promCompleteToast: string
    errorParsingFile: string
    errorGeneric: string
    errorStart: string
    promFoundTemplate: string
    promFoundCappedTemplate: string
    importedResultTemplate: string
    deleteConfirm: string
    deleteSuccess: string
    deleteTitle: string
    skipExistingLabel: string
    rozetkaCardTitle: string
    rozetkaCardDescription: string
    rozetkaUrlPlaceholder: string
    rozetkaUnfinishedTitle: string
    rozetkaCompleteToast: string
  }
  feedback: {
    pageTitle: string
    pageSubtitle: string
    statReviews: string
    statPending: string
    statQuestions: string
    statUnanswered: string
    tabReviews: string
    tabQuestions: string
    filterAllTemplate: string
    filterPendingReviewsTemplate: string
    filterApprovedTemplate: string
    filterRejectedTemplate: string
    filterUnansweredTemplate: string
    filterAnsweredTemplate: string
    verifiedPurchase: string
    removePhotoAria: string
    approveButton: string
    rejectButton: string
    deleteAria: string
    aboutProductPrefix: string
    helpfulSuffix: string
    storeReplyLabel: string
    replyPlaceholder: string
    replyButton: string
    answerPlaceholder: string
    noReviews: string
    noQuestions: string
    deleteReviewTitle: string
    deleteReviewDescription: string
    deleteQuestionTitle: string
    deleteQuestionDescription: string
    statusApproved: string
    statusRejected: string
    statusAnswered: string
    statusPending: string
    ratingAriaTemplate: string
    pageOfTemplate: string
    backButton: string
    forwardButton: string
    toastReviewApproved: string
    toastReviewRejected: string
    toastReviewPending: string
    toastReplySaved: string
    replyEditButton: string
    replyRemoveButton: string
    toastReplyRemoved: string
    toastReviewDeleted: string
    toastEnterAnswer: string
    toastAnswerPublished: string
    toastQuestionDeleted: string
    toastGenericError: string
  }
  logs: {
    pageTitle: string
    pageSubtitle: string
    searchPlaceholder: string
    sectionPlaceholder: string
    allSections: string
    actionPlaceholder: string
    allActions: string
    refreshAria: string
    clearAria: string
    clearTitle: string
    clearDescription: string
    clearButton: string
    colDate: string
    colUser: string
    colAction: string
    colSection: string
    colDetails: string
    colIp: string
    noRecords: string
    pageOfTotalTemplate: string
    backButton: string
    forwardButton: string
    actionLogin: string
    actionCreate: string
    actionUpdate: string
    actionDelete: string
    actionToggle: string
    actionSettings: string
    actionSecurity: string
    entityAuth: string
    entityProduct: string
    entityOrder: string
    entityUser: string
    entitySettings: string
    entityModalAd: string
    entityPromotion: string
    entityCategory: string
    entityLogs: string
    entityRole: string
    entityPayment: string
    entityDelivery: string
    entityArticle: string
    entityPage: string
    entityGroup: string
    entityCustomer: string
    entityReview: string
    entityMedia: string
    entitySystem: string
    entityCart: string
    entityReport: string
    entityDesign: string
    entityIpBan: string
    entityIpBanSettings: string
  }
  cron: {
    pageTitle: string
    pageSubtitle: string
    colJob: string
    colSchedule: string
    colLastRun: string
    colStatus: string
    colEnabled: string
    colActions: string
    runNow: string
    running: string
    neverRun: string
    statusOk: string
    statusError: string
    statusDisabled: string
    everyDay: string
    everyHour: string
    everyMinutes: string
    enabledLabel: string
    disabledLabel: string
    runNowTitle: string
    runNowConfirm: string
    stillRunning: string
    toggleError: string
    promManagedNote: string
    promManagedLink: string
    deliverySyncName: string
    deliverySyncDesc: string
    notificationRetryName: string
    notificationRetryDesc: string
    analyticsRetentionName: string
    analyticsRetentionDesc: string
    expirePendingName: string
    expirePendingDesc: string
    anomalyAlertName: string
    anomalyAlertDesc: string
    dbBackupName: string
    dbBackupDesc: string
    designPlansName: string
    designPlansDesc: string
    botReportName: string
    botReportDesc: string
    demoCleanupName: string
    demoCleanupDesc: string
    remindersName: string
    remindersDesc: string
    backupsTitle: string
    backupsHint: string
    backupsEmpty: string
  }
  errorLogs: {
    pageTitle: string
    pageSubtitle: string
    colTime: string
    colTag: string
    colMessage: string
    colCount: string
    colLastSeen: string
    colActions: string
    noRecords: string
    showResolved: string
    hideResolved: string
    filterByTag: string
    allTags: string
    markResolved: string
    markUnresolved: string
    clearResolved: string
    clearResolvedConfirm: string
    clearedTemplate: string
    contextTitle: string
    resolvedBadge: string
    unresolvedBadge: string
  }
  guides: {
    pageTitle: string
    pageSubtitle: string
    searchPlaceholder: string
    tocAriaLabel: string
    nothingFound: string
    openSection: string
    noResultsPrefix: string
    noResultsSuffix: string
  }
  abandonedCarts: {
    pageTitle: string
    pageSubtitle: string
    refreshButton: string
    statOpen: string
    statReminded: string
    statRecovered: string
    statPotentialRevenue: string
    filterActive: string
    filterRecovered: string
    filterAll: string
    emptyActive: string
    emptyGeneric: string
    noName: string
    orderNumberPrefix: string
    remindedAtPrefix: string
    hideButton: string
    remindButton: string
    remindNoEmailTitle: string
    statusOpen: string
    statusReminded: string
    statusRecovered: string
    itemQtyTemplate: string
    toastReminderSent: string
    errorNotFound: string
    errorClosed: string
    errorNoEmail: string
    errorSmtp: string
    errorSend: string
    timeMinutesAgo: string
    timeHoursAgo: string
    timeDaysAgo: string
  }
  notFound: {
    errorLabel: string
    title: string
    description: string
    goToAdmin: string
  }
  accessDenied: {
    errorLabel: string
    title: string
    reasonWithSection: string
    reasonGeneric: string
    contactHint: string
    goToAdmin: string
    goToSite: string
  }
  bestsellers: {
    title: string
    subtitle: string
    statRankedItems: string
    statUnitsSold: string
    statRevenue: string
    colRank: string
    colProduct: string
    colUnitsSold: string
    colOrders: string
    colRevenue: string
    colTop: string
    topAria: string
    empty: string
    toastAdded: string
    toastRemoved: string
    toastNoProduct: string
  }
  chat: {
    title: string
    subtitle: string
    empty: string
    choose: string
    visitor: string
    online: string
    offline: string
    closed: string
    back: string
    finish: string
    remove: string
    removeTitle: string
    removeText: string
    reply: string
    send: string
    newMessage: string
    open: string
  }
  attention: {
    title: string
    subtitle: string
    empty: string
    more: string
    kinds: Record<AttentionKind, { title: string; hint: string }>
  }
  dashboard: {
    welcome: string
    subtitle: string
    statOrdersTotal: string
    statOrdersActive: string
    statRevenue: string
    statViews: string
    recentOrdersTitle: string
    allOrders: string
    noOrders: string
    noName: string
    unitsSuffix: string
    funnelTitle: string
    funnelPageViews: string
    funnelProductViews: string
    funnelAddToCart: string
    funnelOrders: string
    conversionRate: string
    lowStockTitle: string
    toProducts: string
    skuLabel: string
    outOfStock: string
    remainingPrefix: string
    backupKeyWarningTitle: string
    backupKeyWarningBody: string
    queueNew: string
    queueUnpaid: string
    queueMissingTtn: string
    queueOverdue: string
    queueReviews: string
    attention: string
    loadError: string
    tryAgain: string
    onboardingTitle: string
    demoTitle: string
    demoHint: string
    demoLoadedHint: string
    demoLoad: string
    demoRemove: string
    demoRemoveConfirm: string
    onboardingSubtitle: string
    onboardingPayment: string
    onboardingDelivery: string
    onboardingProducts: string
    onboardingContacts: string
    onboardingDone: string
  }
  pages: {
    title: string
    subtitle: string
    createPage: string
    tabAll: string
    tabPublished: string
    tabDraft: string
    searchPlaceholder: string
    colTitle: string
    colUrl: string
    colStatus: string
    colInMenu: string
    empty: string
    yes: string
    published: string
    draft: string
    actionsAria: string
    edit: string
    unpublish: string
    publish: string
    delete: string
    pageOf: string
    back: string
    next: string
    deleteTitle: string
    deleteDescription: string
    cancel: string
    toastUnpublished: string
    toastPublished: string
    toastDeleted: string
    dialogTitleEdit: string
    dialogTitleCreate: string
    dialogDescription: string
    tabContent: string
    tabSettings: string
    tabSeo: string
    titleUk: string
    titleRu: string
    titleUkPlaceholder: string
    titleRuPlaceholder: string
    slugLabel: string
    langUk: string
    langRu: string
    excerptUk: string
    excerptRu: string
    excerptPlaceholder: string
    contentUk: string
    contentRu: string
    contentPlaceholder: string
    templateLabel: string
    templateDefault: string
    templateContacts: string
    templateFaq: string
    templateLanding: string
    publishLabel: string
    publishHint: string
    showInMenuLabel: string
    showInMenuHint: string
    showInFooterLabel: string
    showInFooterHint: string
    menuTitleLabel: string
    sortOrderLabel: string
    metaTitleLabel: string
    metaTitlePlaceholder: string
    metaDescLabel: string
    metaDescPlaceholder: string
    save: string
    saving: string
    create: string
    toastTitleRequired: string
    toastUpdated: string
    toastCreated: string
    toastSaveError: string
  }
  users: {
    title: string
    subtitle: string
    tabUsers: string
    tabRoles: string
    addUser: string
    newUserTitle: string
    nameLabel: string
    emailLabel: string
    passwordLabel: string
    roleLabel: string
    create: string
    toastUserCreated: string
    genericError: string
    colUser: string
    colRole: string
    colStatus: string
    colActions: string
    youSuffix: string
    toastRoleUpdated: string
    active: string
    disabled: string
    deleteUserConfirm: string
    toastUserDeleted: string
    createRole: string
    systemRole: string
    customRole: string
    accessCountLabel: string
    allSections: string
    edit: string
    deleteRoleConfirm: string
    toastRoleDeleted: string
    dialogTitleEdit: string
    dialogTitleCreate: string
    codeLabel: string
    descriptionLabel: string
    adminRoleHint: string
    sectionAccessLabel: string
    cancel: string
    save: string
    toastRoleSaved: string
    searchPlaceholder: string
    emptyUsers: string
    emptyRoles: string
    accessNone: string
    accessRead: string
    accessWrite: string
    passwordHint: string
    usersCount: string
    rolesCount: string
    adminAlreadyExists: string
    createFailed: string
    insufficientRights: string
    twoFactorRequired: string
    cannotDemoteSelf: string
    cannotDeactivateSelf: string
    cannotDeleteSelf: string
    userNotFound: string
    deleteFailed: string
    roleSaveFailed: string
    roleNameRequired: string
    roleCodeTaken: string
    cannotDeleteSystemRole: string
    roleInUse: string
    unknownRole: string
  }
  articles: {
    title: string
    subtitle: string
    newArticle: string
    tabAll: string
    tabPublished: string
    tabDraft: string
    categoryPlaceholder: string
    allCategories: string
    searchPlaceholder: string
    empty: string
    published: string
    draft: string
    featuredBadge: string
    actionsAria: string
    edit: string
    unpublish: string
    publish: string
    featuredAdd: string
    featuredRemove: string
    delete: string
    minutesSuffix: string
    pageOf: string
    back: string
    next: string
    deleteTitle: string
    deleteDescription: string
    cancel: string
    toastUnpublished: string
    toastPublished: string
    toastFeaturedAdded: string
    toastFeaturedRemoved: string
    toastDeleted: string
    dialogTitleEdit: string
    dialogTitleCreate: string
    dialogDescription: string
    tabContent: string
    tabSettings: string
    tabSeo: string
    titleLabel: string
    titlePlaceholder: string
    titleRuLabel: string
    titleRuPlaceholder: string
    slugLabel: string
    excerptLabel: string
    excerptPlaceholder: string
    excerptRuLabel: string
    excerptRuPlaceholder: string
    contentLabel: string
    contentPlaceholder: string
    contentRuLabel: string
    contentRuPlaceholder: string
    categoryLabel: string
    noCategory: string
    authorLabel: string
    coverLabel: string
    readingMinutesLabel: string
    tagsLabel: string
    tagsPlaceholder: string
    addTag: string
    removeTagAria: string
    publishLabel: string
    publishHint: string
    featuredLabel: string
    featuredHint: string
    metaTitleLabel: string
    metaDescLabel: string
    save: string
    saving: string
    create: string
    toastTitleRequired: string
    toastUpdated: string
    toastCreated: string
    toastSaveError: string
  }
  festive: {
    title: string
    subtitle: string
    open: string
    effects: string
    effectsHint: string
    effectsOn: string
    effectsOnHint: string
    mode: string
    modeAuto: string
    modeAlways: string
    amount: string
    amountLight: string
    amountNormal: string
    amountRich: string
    onPhone: string
    onPhoneHint: string
    garland: string
    garlandHint: string
    calendar: string
    calendarHint: string
    from: string
    to: string
    datesError: string
    today: string
    look: string
    previewEffect: string
    games: string
    gamesHint: string
    gameOn: string
    gameOnHint: string
    dates: string
    datesHint: string
    level: string
    levelEasy: string
    levelNormal: string
    levelHard: string
    prizes: string
    prizesHint: string
    needStars: string
    copyPrizes: string
    copied: string
    copyNone: string
    tryGame: string
    saveGame: string
    saveEffects: string
    savedOk: string
    stateOn: string
    stateOff: string
    errorFewPrizes: string
  }
  wheel: {
    title: string
    subtitle: string
    open: string
    back: string
    enabled: string
    enabledHint: string
    segments: string
    segmentsHint: string
    noPromos: string
    goPromos: string
    prize: string
    noPrize: string
    labelUk: string
    labelRu: string
    weight: string
    weightHint: string
    chance: string
    spins: string
    dead: string
    addSegment: string
    removeSegment: string
    texts: string
    textsHint: string
    titleUk: string
    titleRu: string
    textUk: string
    textRu: string
    show: string
    autoOpen: string
    autoOpenHint: string
    delay: string
    repeat: string
    repeatHint: string
    pages: string
    preview: string
    previewHint: string
    current: string
    save: string
    saved: string
    saveError: string
    errorFewSegments: string
    errorNoPrize: string
    auditOn: string
    auditOff: string
  }
  modalAds: {
    title: string
    subtitle: string
    newCampaign: string
    statCampaigns: string
    statViews: string
    statClicks: string
    statCtr: string
    searchPlaceholder: string
    tabAll: string
    tabActive: string
    tabInactive: string
    empty: string
    emptyHint: string
    createCampaign: string
    active: string
    inactive: string
    enableCampaignAria: string
    actionsAria: string
    edit: string
    resetStats: string
    delete: string
    statViewsShort: string
    statClicksShort: string
    statClosesShort: string
    paginationAria: string
    secSuffix: string
    sinceLabel: string
    untilLabel: string
    dialogTitleEdit: string
    dialogTitleCreate: string
    dialogDescription: string
    sectionContent: string
    campaignNameLabel: string
    campaignNamePlaceholder: string
    bannerTitleLabel: string
    bannerTitlePlaceholder: string
    textLabel: string
    textPlaceholder: string
    bannerImageLabel: string
    bannerImageHint: string
    windowSizeLabel: string
    sizeSmall: string
    sizeMedium: string
    sizeLarge: string
    buttonTextLabel: string
    buttonTextPlaceholder: string
    buttonUrlLabel: string
    buttonColorLabel: string
    colorTheme: string
    colorRed: string
    colorOrange: string
    colorGreen: string
    colorBlue: string
    colorBlack: string
    customColorLabel: string
    customColorAria: string
    sectionDesign: string
    themeNames: {
      classic: string
      gradient: string
      split: string
      minimal: string
      dark: string
      ticket: string
    }
    livePreviewLabel: string
    livePreviewHint: string
    previewDismiss: string
    sectionWhereToShow: string
    pageAll: string
    pageHome: string
    pageCatalog: string
    pageProduct: string
    pageCart: string
    sectionTrigger: string
    triggerDelay: string
    triggerDelayHint: string
    triggerScroll: string
    triggerScrollHint: string
    triggerExit: string
    triggerExitHint: string
    delaySecondsLabel: string
    scrollPercentLabel: string
    sectionFrequency: string
    frequencyHint: string
    freqEvery: string
    freqSession: string
    freqDays: string
    daysBetweenAria: string
    daysSuffix: string
    sectionSchedule: string
    startLabel: string
    endLabel: string
    campaignEnabledLabel: string
    cancel: string
    save: string
    create: string
    toastSaveError: string
    toastUpdated: string
    toastCreated: string
    toastDeleted: string
    toastStatsReset: string
    deleteTitle: string
    deleteDescription: string
  }
  productAnalytics: {
    title: string
    period: string
    views: string
    addToCart: string
    unitsSold: string
    revenue: string
    cartRate: string
    purchaseRate: string
  }
  productVariants: {
    axesTitle: string
    axesHint: string
    typeColor: string
    typeText: string
    removeAxisAria: string
    valuesLabel: string
    colorPlaceholder: string
    textPlaceholder: string
    colorForAria: string
    newAxisLabel: string
    newAxisPlaceholder: string
    selectText: string
    selectColor: string
    addAxis: string
    generateMatrix: string
    combinationsTitle: string
    combinationLabel: string
    removeCombinationAria: string
    priceLabel: string
    oldPriceLabel: string
    quantityLabel: string
    skuLabel: string
    variantImageLabel: string
  }
  productForm: {
    backToListAria: string
    editTitle: string
    createTitle: string
    idPrefix: string
    fillInfoHint: string
    cancel: string
    save: string
    createProduct: string
    tabMain: string
    tabPrice: string
    tabVariants: string
    tabCategories: string
    tabChars: string
    tabSeo: string
    photosTitle: string
    mainPhotoLabel: string
    mainPhotoHint: string
    galleryLabel: string
    galleryHint: string
    photoAlt: string
    deletePhotoAria: string
    uploading: string
    photo: string
    replace: string
    mainBadge: string
    moveLeftAria: string
    moveRightAria: string
    addPhoto: string
    galleryOrderHint: string
    nameSectionTitle: string
    nameRuLabel: string
    nameRuPlaceholder: string
    nameUkLabel: string
    nameUkPlaceholder: string
    descRuLabel: string
    descUkLabel: string
    notesLabel: string
    identificationTitle: string
    skuLabel: string
    barcodeLabel: string
    salesTypeLabel: string
    salesTypeRetail: string
    salesTypeWholesale: string
    salesTypeBoth: string
    visibleLabel: string
    visibleHint: string
    popularLabel: string
    popularHint: string
    purchaseCounterTitle: string
    realOrdersLabel: string
    realOrdersHint: string
    purchasesBoostLabel: string
    purchasesBoostHint: string
    shownToBuyersLabel: string
    shownToBuyersHint: string
    dimensionsTitle: string
    widthLabel: string
    heightLabel: string
    lengthLabel: string
    weightLabel: string
    pricesTitle: string
    priceLabel: string
    oldPriceLabel: string
    costPriceLabel: string
    currencyLabel: string
    priceFromLabel: string
    priceFromHint: string
    stockTitle: string
    quantityLabel: string
    quantityHint: string
    quantityHintVariants: string
    unitLabel: string
    availabilityModeLabel: string
    availabilityModeHint: string
    availabilityModeDefault: string
    availabilityModeComingSoon: string
    availabilityModePreorder: string
    preorderDaysLabel: string
    preorderDaysHint: string
    variantsActiveNotice: string
    variantsToggleLabel: string
    variantsToggleHint: string
    variantsOffHint: string
    productCategoriesTitle: string
    noCategoriesHint: string
    createCategoryLink: string
    productGroupsTitle: string
    noGroupsHint: string
    createGroupLink: string
    placementTitle: string
    siteGroupLabel: string
    notSelected: string
    marketplaceCategoryLabel: string
    charsTitle: string
    charsEmptyHint: string
    charNamePlaceholder: string
    charNameAria: string
    charValuePlaceholder: string
    charValueAria: string
    removeCharAria: string
    addChar: string
    seoTitle: string
    metaTitleRuLabel: string
    metaTitleUkLabel: string
    metaDescRuLabel: string
    metaDescUkLabel: string
    feedTitleRuLabel: string
    feedTitleUkLabel: string
    toastNameRequired: string
    toastPriceInvalid: string
    toastVariantsOutdated: string
    toastVariantPrice: string
    toastUpdated: string
    toastCreated: string
    toastSaveError: string
    saveChanges: string
  }
  auditLog: {
    recordDeleted: string
    productsPurged: string
    trashEmptied: string
    gatewayUpdated: string
    refundDone: string
    refundFailed: string
    paymentMarkedPaid: string
    methodUpdated: string
    promotionCreated: string
    promotionUpdated: string
    promotionEnabled: string
    botLinked: string
    promotionDisabled: string
    roleSaved: string
    twoFactorOn: string
    twoFactorOff: string
    twoFactorCodesRegenerated: string
    twoFactorRecoveryUsed: string
    twoFactorRequiredOn: string
    twoFactorRequiredOff: string
    cronToggled: string
    ipBanAdded: string
    ipBanRemoved: string
    ipBanSettingsSaved: string
    cronRunNow: string
    selfUpdateStarted: string
    migrationsApplied: string
    photosMigrated: string
    unusedPhotosDeleted: string
    cartReminderSent: string
    cartsHidden: string
    logsClearedOld: string
    logsClearedAll: string
    campaignCreated: string
    campaignUpdated: string
    campaignEnabled: string
    campaignDisabled: string
    campaignDeleted: string
    orderStatusChanged: string
    orderCreated: string
    paymentStatusChanged: string
    trackingCreated: string
    addressChanged: string
    productCreated: string
    productUpdated: string
    productsTrashed: string
    settingsUpdated: string
    settingsUnchanged: string
    cacheCleared: string
    userCreated: string
    userRoleChanged: string
    userActivated: string
    userDeactivated: string
    userDeleted: string
  }
}

const uk: AdminDictionary = {
  common: {
    secretClear: 'Стерти збережене значення',
    secretKeep: 'Скасувати',
    secretWillClear: 'Буде стерто після збереження.',
    save: 'Зберегти',
    cancel: 'Скасувати',
    delete: 'Видалити',
    edit: 'Редагувати',
    add: 'Додати',
    search: 'Пошук',
    filter: 'Фільтр',
    actions: 'Дії',
    yes: 'Так',
    no: 'Ні',
    loading: 'Завантаження...',
    confirm: 'Підтвердити',
    close: 'Закрити',
    back: 'Назад',
    readOnly: 'Тільки перегляд',
    language: 'Мова',
    presetsTitle: 'Швидкі фільтри',
    presetSave: 'Зберегти фільтр',
    presetNamePlaceholder: 'Назва фільтра…',
    presetDeleteAria: 'Видалити збережений фільтр',
    bulkActions: 'Масові дії',
    columnsLabel: 'Колонки',
    globalSearchTitle: 'Пошук по адмінці',
    globalSearchPlaceholder: 'Товар, замовлення або розділ…',
    globalSearchEmpty: 'Нічого не знайдено',
    globalSearchSections: 'Розділи',
    globalSearchProducts: 'Товари',
    globalSearchOrders: 'Замовлення',
    actionFailed: 'Не вдалося виконати дію',
    serverSilent: 'Сервер не відповідає. Спробуйте за хвилину',
  },
  signIn: {
    subtitle: 'Увійдіть в адмін-центр',
    password: 'Пароль',
    submit: 'Увійти',
    invalid: 'Невірний email або пароль',
    tooMany: 'Забагато спроб входу. Зачекайте 2 хвилини і спробуйте знову.',
    bootstrapTitle: 'Створення адміністратора',
    bootstrapSubtitle: 'Це перший вхід. Створіть обліковий запис адміністратора.',
    bootstrapName: "Ім'я",
    bootstrapSubmit: 'Створити і увійти',
    error: 'Помилка',
    signInError: 'Помилка входу',
    twoFactorTitle: 'Код з додатка',
    twoFactorHint: 'Введіть 6-значний код Google Authenticator / Authy або резервний код',
    twoFactorSubmit: 'Підтвердити',
  },
  staffBot: {
    title: 'Мій Telegram',
    desc: 'Керуйте магазином із бота: замовлення, чат, залишки, ціни, відгуки, промокоди, звіти. Бот має ті самі права, що й ви тут. Сповіщення й щоденний підсумок налаштовуються в самому боті.',
    notReady: 'Бота ще не підключено. Зробіть це в «Налаштування → Сповіщення → Telegram».',
    link: 'Підключити мій Telegram',
    linkHint: 'Відкрийте посилання або наведіть камеру телефона на код і натисніть «Старт». Воно діє 30 хвилин і лише один раз. Нікому його не надсилайте: за ним можна увійти від вашого імені.',
    open: 'Відкрити бота',
    linked: 'Підключено',
    unlink: 'Відключити',
    waiting: 'Чекаємо, поки натиснете «Старт». Сторінка оновиться сама.',
    groupHint: 'Відкрийте посилання й оберіть групу: бот додасться до неї сам. Посилання діє 30 хвилин і лише один раз.',
    qr: 'QR-код: наведіть камеру телефона',
  },
  twoFactor: {
    recoveryTitle: 'Резервні коди',
    recoveryHint: 'Збережіть ці коди. Кожен спрацює один раз, якщо телефона немає під рукою. Більше ми їх не покажемо.',
    recoveryLeft: 'Резервних кодів залишилось: {{count}}',
    recoveryRegenerate: 'Створити нові коди',
    recoveryCopy: 'Скопіювати',
    recoveryCopied: 'Коди скопійовано',
    codePlaceholder: 'Код або резервний код',
    requireTitle: '2FA обов’язкова для всіх співробітників',
    requireHint: 'Без увімкненої 2FA співробітник побачить лише цю сторінку.',
    requireNeedOwn: 'Спочатку увімкніть 2FA для свого акаунта',
    requireSaved: 'Збережено',
    mustEnroll: 'Власник магазину зробив 2FA обов’язковою. Увімкніть її, щоб продовжити роботу.',
    pageTitle: 'Безпека входу',
    pageSubtitle: 'Додатковий код з Authenticator при вході в адмінку',
    title: '2FA (Authenticator)',
    enabledHint: 'Увімкнено для цього акаунта. Після пароля потрібен 6-значний код.',
    disabledHint: 'Додатковий код з Authenticator при вході в адмінку.',
    scanHint: 'Відскануйте QR у Google Authenticator / Authy або введіть ключ вручну.',
    qrManualFallback: 'Не вдалося згенерувати QR — введіть ключ вручну.',
    openInApp: 'Відкрити в додатку',
    enable: 'Увімкнути',
    confirm: 'Підтвердити',
    disable: 'Вимкнути',
    enabledToast: '2FA увімкнено',
    disabledToast: '2FA вимкнено',
    menuItem: 'Безпека (2FA)',
  },
  ipBans: {
    title: 'Чорний список IP',
    subtitle: 'Автобан за спроби атак і ручні бани. Забанений IP отримує 403 на весь магазин.',
    autoBanTitle: 'Автобан за атаки',
    autoBanHint: 'Запити з атаками блокуються завжди. За пошук чужих файлів (wp-config, .env) IP баниться одразу, за підозрілий текст в адресі — з третього разу за 10 хвилин. Кожен повторний бан утричі довший, до 3 годин. Співробітників магазину не банить.',
    autoBanMinutes: 'Тривалість автобану, хвилин',
    alertsTitle: 'Сповіщення про злам',
    alertsHint: 'Вхід з нового місця, підбір пароля, хвиля атак, новий співробітник або роль, зміна реквізитів і ключів оплати, вимкнення 2FA. Надходять у Telegram, а якщо його не налаштовано — на email адміністратора (Налаштування → Сповіщення).',
    botTitle: 'Ліміт для ботів',
    botHint: 'Не дає масово копіювати каталог і ціни: зайві запити отримують відмову на хвилину, без бану. На Google, Bing та Apple не діє.',
    botPerMinute: 'Сторінок за хвилину з одного IP',
    saved: 'Збережено',
    addTitle: 'Забанити вручну',
    ipPlaceholder: 'IP-адреса, напр. 203.0.113.7',
    reasonPlaceholder: 'Причина (необов’язково)',
    duration: 'Термін',
    duration10m: '10 хвилин',
    duration1h: '1 година',
    duration24h: '24 години',
    durationForever: 'Назавжди',
    add: 'Забанити',
    added: 'IP забанено',
    invalidIp: 'Некоректна, приватна або службова IP-адреса',
    ownIp: 'Це ваша власна IP-адреса',
    failed: 'Не вдалося зберегти. Перевірте версію БД: Адмінка → Оновлення',
    colIp: 'IP',
    colReason: 'Причина',
    colSource: 'Джерело',
    colUntil: 'Бан до',
    colCreated: 'Створено',
    sourceAuto: 'Автобан',
    sourceManual: 'Вручну',
    forever: 'Назавжди',
    expired: 'Минув',
    empty: 'Банів немає',
    remove: 'Зняти бан',
    removed: 'Бан знято',
  },
  sidebar: {
    goToSite: 'Перейти на сайт',
    adminCenter: 'Адмін-центр',
    mainNav: 'Основна навігація',
    signOut: 'Вийти',
    signingOut: 'Вихід...',
    collapseSection: 'Згорнути розділ',
    expandSection: 'Розгорнути розділ',
  },
  navSections: {
    Обзор: 'Огляд',
    Продажи: 'Продажі',
    Каталог: 'Каталог',
    Маркетинг: 'Маркетинг',
    Контент: 'Контент',
    Логистика: 'Логістика',
    Система: 'Система',
  },
  design: {
    planned: 'Заплановано',
    planRemoved: 'План видалено',
    plans: 'За розкладом',
    plansHint: 'Це оформлення увімкнеться в перший день о 00:00 і саме зникне після останнього. Без останнього дня залишиться назавжди',
    planName: 'Назва, наприклад «Новий рік»',
    planFrom: 'Перший день',
    planTo: 'Останній день',
    planAdd: 'Запланувати це оформлення',
    planNow: 'зараз на сайті',
    planNowHint: 'Зараз покупці бачать оформлення за розкладом. Опубліковані зміни з’являться після нього:',
    planForever: 'залишиться',
    planDates: 'Перевірте дні: останній не може бути раніше першого',
    planPast: 'Цей час уже минув',
    planFull: 'Уже є 20 планів. Видаліть зайвий',
    planOpened: 'Оформлення відкрито як чернетку',
    planDelete: 'Видалити план',
    fonts: 'Свої шрифти',
    fontsHint: 'WOFF2, WOFF, TTF або OTF до 2 МБ. Перевірте, що в шрифті є літери і, ї, є, ґ',
    fontAdd: 'Завантажити шрифт',
    fontDelete: 'Видалити шрифт',
    fontSample: 'Ґанок, їжак, єнот 1 250 ₴',
    pagesShop: 'Магазин',
    pagesCategories: 'Окрема категорія',
    pagesInfo: 'Сторінки',
    categoryHint: 'Поки тут нічого не змінено, категорія показує блоки з «Усі категорії»',
    quietHint: 'Тут лише блоки, які не відволікають від замовлення',
    bannerStats: 'Банер',
    statsViews: 'показів',
    statsClicks: 'натискань',
    statsHint: 'Покази та натискання за 30 днів',
    lettersTitle: 'Листи покупцям',
    lettersHint: 'Листи про замовлення, коди входу та нагадування',
    letterShow: 'Показати приклад листа',
    conflict: '{who} теж змінює оформлення',
    conflictPublished: '{who} уже опублікував(-ла) інше оформлення',
    conflictSomeone: 'Інша людина або вкладка',
    conflictHint: 'Ваші останні зміни ще не збережено. Що залишити?',
    conflictTheirs: 'Взяти їхнє',
    conflictMine: 'Залишити моє',
    tabCode: 'Код',
    tabTemplates: 'Шаблони',
    isOn: 'Увімкнено',
    isOff: 'Вимкнено',
    offHint: 'Вимкнений конструктор нічого не стирає: покупці бачать чистий шаблон',
    offConfirm: 'Покупці побачать чистий шаблон без ваших змін. Усе зроблене збережеться. Вимкнути?',
    switchedOff: 'Конструктор вимкнено',
    switchedOn: 'Конструктор увімкнено',
    resetPage: 'Прибрати блоки зі сторінки',
    pageHint: 'Блоки стають над вмістом сторінки або під ним. Для акції створіть окрему сторінку:',
    pageNew: 'Сторінки',
    menuTitle: 'Меню',
    menuHint: 'Порожньо: стандартне меню. Вигляд шапки: Оформлення → Шапка',
    menuItem: 'Пункт',
    menuOwn: 'Своє меню',
    barTitle: 'Смуга над шапкою',
    codeTitle: 'CSS шаблону',
    codeHint: 'Ваші правила йдуть останніми і діють лише для цього шаблону',
    codeBraces: 'Код не працює: перевірте дужки, лапки та коментарі',
    codeImport: 'Код не працює: @import заборонено',
    codeOutside: 'Код не працює: адреси інших сайтів заборонено. Завантажте фото в медіатеку',
    codeExample: 'Вставити приклад',
    codeExampleNote: 'Рамка товару та заголовки по центру на телефоні',
    codeNames: 'Класи та кольори',
    codeMade: 'Код ваших налаштувань',
    codeNothing: 'Змін немає',
    jsonTitle: 'Усе оформлення як код',
    jsonHint: 'Блоки, меню, кольори та CSS одним текстом. Невідоме відкидається',
    jsonBad: 'Помилка в коді, нічого не змінено',
    apply: 'Застосувати',
    cancel: 'Скасувати зміни в коді',
    ownTemplates: 'Мої шаблони',
    ownTemplate: 'Свій шаблон',
    ownTemplatesHint: 'Зберігається все: блоки, кольори, меню та код. Магазин зміниться лише після публікації',
    templateName: 'Назва шаблону',
    templateSave: 'Зберегти',
    templateSaved: 'Шаблон збережено',
    templateNotSaved: 'Шаблон не знайдено або вже є 50 шаблонів',
    templateOpened: 'Шаблон відкрито як чернетку',
    templateDelete: 'Видалити шаблон',
    templateOverwrite: 'Перезаписати',
    title: 'Конструктор',
    tabBlocks: 'Блоки',
    tabTheme: 'Оформлення',
    tabBar: 'Меню',
    tabVersions: 'Версії',
    asIs: 'Як у шаблоні',
    wholeCatalog: 'Весь каталог',
    clear: 'Очистити',
    findProduct: 'Знайти товар',
    nothingFound: 'Нічого не знайдено',
    up: 'Вище',
    down: 'Нижче',
    show: 'Показати',
    hide: 'Сховати',
    copy: 'Копіювати',
    remove: 'Видалити',
    addBlock: 'Додати блок',
    addHint: 'Блок стане після вибраного або в кінець сторінки',
    presets: 'Готові сторінки',
    presetsHint: 'Блоки головної сторінки буде замінено. Скасувати можна стрілкою вгорі',
    resetBlocks: 'Повернути блоки шаблону',
    allBlocks: 'Усі блоки',
    addItem: 'Додати',
    look: 'Фон, відступи, показ',
    template: 'Шаблон',
    templateHint: 'Зміни нижче зберігаються окремо для кожного шаблону',
    colorSets: 'Готові кольори',
    adjusted: 'Щоб текст читався, колір трохи змінено:',
    resetTheme: 'Повернути оформлення шаблону',
    barHint: 'Смуга над шапкою на всіх сторінках магазину',
    versionsHint: 'Кожна публікація зберігається. Відкрийте стару версію, подивіться і опублікуйте знову',
    onSite: 'Зараз на сайті',
    beforeConstructor: 'До конструктора',
    noVersions: 'Ви ще нічого не публікували',
    open: 'Відкрити',
    versionOpened: 'Версію відкрито як чернетку',
    fileHint: 'Оформлення можна зберегти у файл і відкрити в іншому магазині',
    download: 'Зберегти у файл',
    upload: 'Відкрити файл',
    fileOpened: 'Файл відкрито',
    fileBad: 'Це не файл конструктора',
    undo: 'Скасувати',
    redo: 'Повторити',
    textLanguage: 'Мова текстів',
    saving: 'Зберігаємо…',
    draftSaved: 'Чернетку збережено',
    saveFailed: 'Не збережено, повторити',
    saveStale: 'Магазин оновився. Оновити сторінку, зміни збережуться',
    saveSilent: 'Сервер не відповідає. Пробуємо ще раз',
    saveAccess: 'Вхід завершився або немає прав. Увійдіть знову в іншій вкладці й натисніть тут',
    saveDatabase: 'База даних не прийняла запис, повторити. Код:',
    saveKept: 'Зміни збережено в цьому браузері',
    saveRestored: 'Повернули зміни, які минулого разу не збереглися',
    blockEmpty: 'Порожній: на сайті не видно',
    blockEmptyHint: 'Блоку поки немає що показати, покупці його не бачать.',
    takeText: 'Взяти цей текст і змінити',
    heroSettings: 'Слайди й тексти за замовчуванням: Налаштування → Головна сторінка',
    menuTwins: 'У меню схожі пункти: «{a}» і «{b}». Залиште один.',
    discard: 'Відкинути зміни',
    discardConfirm: 'Видалити чернетку й повернутися до того, що на сайті?',
    publish: 'Опублікувати',
    published: 'Оформлення опубліковано',
    publishedToast: 'Опубліковано, зміни вже на сайті',
    settings: 'Налаштування',
    preview: 'Перегляд',
    device: 'Пристрій',
    desktop: 'Комп’ютер',
    tablet: 'Планшет',
    phone: 'Телефон',
    page: 'Сторінка',
    pageHome: 'Головна',
    openTab: 'Відкрити окремо',
  },
  navItems: {
    dashboard: 'Дашборд',
    statistics: 'Статистика',
    analyticsNav: 'Кампанії та ROAS',
    guides: 'Інструкції',
    orders: 'Замовлення',
    abandoned_carts: 'Покинуті кошики',
    design: 'Конструктор',
    chat: 'Онлайн-чат',
    attentionNav: 'Потребує уваги',
    customers: 'Клієнти',
    products: 'Товари',
    categories: 'Категорії',
    groups: 'Групи товарів',
    import: 'Імпорт',
    mediaNav: 'Медіатека',
    promotions: 'Акції',
    modal_ads: 'Модальна реклама',
    bestsellers: 'Топ продажів',
    pages: 'Сторінки',
    articles: 'Статті',
    reviews: 'Відгуки та питання',
    delivery: 'Доставка',
    payments: 'Платежі',
    users: 'Користувачі',
    logs: 'Логи',
    errorLogsNav: 'Логи помилок',
    cronNav: 'Cron',
    ip_bans: 'Чорний список IP',
    settings: 'Налаштування',
    system_updates: 'Оновлення',
    trash: 'Смітник',
  },
  roles: {
    admin: 'Адміністратор',
    manager: 'Менеджер',
    content: 'Контент-менеджер',
  },
  orders: {
    listTitle: 'Замовлення',
    listSubtitle: 'Список замовлень',
    createOrder: 'Створити замовлення',
    searchPlaceholder: 'Пошук за номером, ім’ям, телефоном, email, накладною',
    statusPlaceholder: 'Статус',
    allStatuses: 'Всі статуси',
    notFoundTitle: 'Замовлень не знайдено',
    notFoundSubtitle: 'Змініть фільтри або створіть нове замовлення',
    back: 'Назад',
    next: 'Вперед',
    pageOf: 'з',
    statTotal: 'Всього замовлень',
    statNew: 'Нові',
    statActive: 'Активні',
    statRevenue: 'Виручка',
    backToOrdersAria: 'Назад до замовлень',
    orderNumber: 'Замовлення №',
    packingSlip: 'Пакувальний лист',
    orderCompleted: 'Замовлення виконано',
    paidWith: 'Це замовлення оплачено',
    fiscalTitle: 'Фіскальний чек (ПРРО)',
    fiscalDone: 'Чек пробито',
    fiscalPending: 'Чек обробляється',
    fiscalError: 'Помилка фіскалізації',
    fiscalNone: 'Чек ще не пробито',
    fiscalIssue: 'Пробити чек',
    fiscalRetry: 'Повторити',
    fiscalView: 'Переглянути чек у ДПС',
    fiscalIssued: 'Фіскальний чек пробито',
    fiscalFailed: 'Не вдалося пробити фіскальний чек',
    fiscalRefundTitle: 'Чек повернення на',
    fiscalRefundOldHint: 'Повернення зроблено до появи цієї функції. Якщо чек уже видали в кабінеті Checkbox, не пробивайте його вдруге.',
    itemsInOrder: 'Товари в замовленні',
    sku: 'Артикул',
    units: 'шт.',
    customer: 'Покупець',
    payment: 'Оплата',
    paymentNotSelected: 'Спосіб не обрано',
    delivery: 'Доставка',
    method: 'Спосіб',
    address: 'Адреса',
    cost: 'Вартість',
    trackingLabel: 'Номер накладної (ЕН)',
    saveTracking: 'Зберегти ЕН',
    history: 'Історія замовлення',
    total: 'Всього',
    itemsCountLabel: 'товар(ів)',
    discount: 'Знижка',
    toPay: 'До сплати',
    actions: 'Дії',
    writeToCustomer: 'Написати покупцю',
    notes: 'Примітки',
    notePlaceholder: 'Розмір, колір тощо',
    save: 'Зберегти',
    tags: 'Мітки',
    newOrder: 'Нове замовлення',
    saveOrder: 'Зберегти замовлення',
    addItem: 'Додати товар',
    noItemsYet: 'Товари ще не додано',
    stockLabel: 'залишок',
    name: 'Ім’я',
    namePlaceholder: 'ПІБ покупця',
    phone: 'Телефон',
    phonePlaceholder: '+380...',
    emailLabel: 'Email',
    emailPlaceholder: 'email@example.com',
    notSelectedOption: 'Не обрано',
    changeAddress: 'Змінити адресу',
    addressSaved: 'Адресу змінено',
    addressEmpty: 'Введіть адресу або відділення',
    doorAddress: 'Вулиця, будинок, квартира',
    doorPlaceholder: 'вул. Хрещатик, буд. 1, кв. 5',
    city: 'Місто',
    branch: 'Відділення / адреса',
    tagsHint: 'Особисті нотатки для фільтрації замовлень',
    removeTagAria: 'Видалити мітку',
    newTagPlaceholder: 'Нова мітка',
    searchDialogPlaceholder: 'Назва або артикул (мін. 2 символи)',
    searching: 'Пошук...',
    nothingFound: 'Нічого не знайдено',
    trafficSource: 'Джерело трафіку',
    utmCampaign: 'Кампанія',
    utmMedium: 'Канал',
    utmTerm: 'Ключове слово',
    utmContent: 'Контент оголошення',
    toastStatusUpdated: 'Статус оновлено',
    toastBulkPartial: 'Не оновлено замовлень',
    toastPaymentUpdated: 'Оплату оновлено',
    toastTrackingSaved: 'Накладну збережено',
    toastNoteSaved: 'Примітку збережено',
    toastTtnCreated: 'ТТН створено',
    ttnUnpaidWarning: 'Замовлення не оплачено, і в ТТН немає суми до сплати: посилку віддадуть без грошей.',
    toastRefunded: 'Повернення виконано',
    createTtn: 'Створити ТТН',
    ttnForceCreateTitle: 'Створити нову ТТН?',
    ttnForceCreateConfirm: 'Створити нову ТТН',
    ttnAlreadyLinked: 'ТТН вже прив’язана до іншого замовлення — спробуйте ще раз',
    printTtn: 'Друкувати етикетку',
    trackTtn: 'Трекінг НП',
    refundViaGateway: 'Повернути через шлюз',
    refundPartial: 'Часткове повернення',
    refundAmountLabel: 'Сума повернення, ₴',
    changeConfirmTitle: 'Змінити статус?',
    changeConfirmAction: 'Так, змінити',
    changeConfirmKeep: 'Ні, залишити',
    changeConfirmCancelled: 'Замовлення буде скасовано, а товар повернеться на склад.',
    toastRefundDue: 'Замовлення оплачене: гроші самі не повернуться, зробіть повернення в картці замовлення.',
    bulkCancelWarning: 'Замовлення будуть скасовані, а товари повернуться на склад.',
    bulkCancelPaid: 'Серед них оплачених: {n}. Гроші самі не повернуться, зробіть повернення в картці кожного замовлення.',
    changeConfirmRefunded:
      'Програма лише запише повернення: гроші покупцеві ви повертаєте самі, товар повернеться на склад. Змінити статус назад не можна.',
    changeConfirmPartial:
      'Сума часткового повернення не записується, тому звіти рахуватимуть повну суму, а чек повернення не створиться. Змінити статус назад не можна.',
    refundConfirmTitle: 'Повернути кошти?',
    refundConfirmFull: 'Повне повернення на картку покупця. Скасувати цю операцію в шлюзі буде неможливо.',
    refundConfirmPartial: 'Повернути {{amount}} ₴ на картку покупця. Скасувати цю операцію в шлюзі буде неможливо.',
    refundConfirmAction: 'Повернути',
    refundInvalidAmount: 'Вкажіть суму від 0.01 до підсумку замовлення',
    allPayments: 'Усі оплати',
    paymentFilter: 'Оплата',
    missingTtn: 'Без ТТН',
    bulkStatus: 'Статус для вибраних',
    selectedCount: 'Вибрано',
    printTtnBulk: 'Друк ТТН',
    newOrderToast: 'Нове замовлення',
    toastError: 'Помилка',
    toastSendError: 'Помилка надсилання',
    toastOpeningMessenger: 'Відкриваю месенджер',
    toastEmailSent: 'Лист надіслано покупцю',
    toastNetworkError: 'Помилка мережі',
    toastProductAdded: 'Товар додано',
    toastAddAtLeastOneItem: 'Додайте хоча б один товар',
    toastOrderCreated: 'Замовлення №{n} створено',
    toastCreateFailed: 'Не вдалося створити замовлення',
    presetNew: 'Нові',
    presetUnpaid: 'Без оплати',
    presetNoTtn: 'Без ТТН',
    bulkEditTitle: 'Масова зміна статусу',
    bulkApplyTo: 'Буде застосовано до {n} замовлень',
    clearSelection: 'Скасувати вибір',
  },
  paymentMethods: {
    online: 'Онлайн-оплата',
    cod: 'Накладений платіж',
    prepay: 'Передоплата на картку',
    cash: 'Готівка',
  },
  deliveryMethods: {
    nova_poshta: 'Нова Пошта',
    ukrposhta: 'Укрпошта',
    courier: "Кур'єр",
    np_courier: "Кур'єр Нової Пошти",
    pickup: 'Самовивіз',
  },
  messengers: {
    email: 'Email',
    viber: 'Viber',
    telegram: 'Telegram',
    whatsapp: 'WhatsApp',
    sms: 'SMS',
  },
  products: {
    title: 'Товари',
    countOne: 'товар',
    countFew: 'товари',
    countMany: 'товарів',
    inCatalog: 'у каталозі',
    exportCsv: 'Експорт CSV',
    addProduct: 'Додати товар',
    searchPlaceholder: 'Пошук за назвою або артикулом…',
    categoryPlaceholder: 'Категорія',
    allCategories: 'Всі категорії',
    statusPlaceholder: 'Статус',
    allStatuses: 'Всі статуси',
    visible: 'Видимі',
    hidden: 'Приховані',
    inStock: 'В наявності',
    outOfStock: 'Немає в наявності',
    lowStock: 'Закінчуються (до 3 шт.)',
    comingSoonBadge: 'Скоро в наявності',
    preorderBadge: 'Передзамовлення',
    popular: 'Популярні',
    sortPlaceholder: 'Сортування',
    sortNewest: 'Спочатку нові',
    sortOldest: 'Спочатку старі',
    priceAsc: 'Ціна: за зростанням',
    priceDesc: 'Ціна: за спаданням',
    byName: 'За назвою',
    selectedCount: 'Обрано',
    show: 'Показати',
    hide: 'Приховати',
    toTrash: 'До кошика',
    colProduct: 'Товар',
    colSku: 'Артикул',
    colCategories: 'Категорії',
    colPrice: 'Ціна',
    colViews: 'Перегляди',
    colStock: 'Залишок',
    colStatus: 'Статус',
    colActions: 'Дії',
    notFound: 'Товари не знайдено',
    addFirst: 'Додати перший товар',
    popularBadge: 'Популярний',
    noName: 'Без назви',
    edit: 'Редагувати',
    duplicate: 'Дублювати',
    pageLabel: 'Сторінка',
    pageOf: 'з',
    back: 'Назад',
    next: 'Вперед',
    moveToTrashTitle: 'Перемістити в кошик?',
    moveToTrashDescSingle: 'Товар буде переміщено в кошик. Його можна буде відновити.',
    moveToTrashDescMany: 'товарів будуть переміщені в кошик. Їх можна буде відновити.',
    cancel: 'Скасувати',
    toastShown: 'Товари показано',
    toastHidden: 'Товари приховано',
    toastMovedToTrash: 'Переміщено в кошик',
    toastCopied: 'Товар скопійовано',
    toastCopyError: 'Помилка копіювання',
    toastGenericError: 'Сталася помилка',
    toastProductShown: 'Товар показано',
    toastProductHidden: 'Товар приховано',
    bulkPrice: 'Ціна',
    bulkStock: '± залишок',
    bulkCategory: 'Категорія',
    applyPrice: 'Ціна',
    applyStock: 'Залишок',
    applyCategory: 'Категорія',
    toastPriceSet: 'Ціну оновлено',
    toastStockAdjusted: 'Залишок змінено',
    inlineEditHint: 'Натисніть, щоб змінити',
    errInvalidProduct: 'Некоректний товар',
    errInvalidPrice: 'Некоректна ціна',
    errInvalidStock: 'Некоректний залишок',
    errProductNotFound: 'Товар не знайдено',
    errVariantMatrixPrice: 'Ціна береться з матриці варіантів — змініть у картці товару',
    errVariantMatrixStock: 'Залишок береться з матриці варіантів — змініть у картці товару',
    errNothingSelected: 'Нічого не вибрано',
    errZeroDelta: 'Дельта не може бути 0',
    toastBulkSkippedVariants: 'Пропущено {n} з варіантами (ціна/залишок беруться з матриці варіантів)',
    toastCategorySet: 'Категорію оновлено',
    stockHistory: 'Рух складу',
    presetVisible: 'Видимі',
    presetOutOfStock: 'Немає в наявності',
    presetHidden: 'Приховані',
    presetPopular: 'Популярні',
    duplicateSku: 'Однакові артикули',
    bulkChooseAction: 'Оберіть дію',
    bulkActionDiscount: 'Знижка, %',
    bulkDiscountLabel: 'Відсоток знижки (0 — скасувати знижку)',
    bulkDiscountHint: 'Стара ціна збережеться, ціна знизиться на вказаний відсоток. 0 повертає стару ціну.',
    toastDiscountSet: 'Знижку застосовано',
    exportXlsx: 'Експорт Excel',
    bulkActionPrice: 'Встановити ціну',
    bulkActionStock: 'Змінити залишок (±)',
    bulkActionCategory: 'Змінити категорію',
    bulkActionTrash: 'Перемістити в кошик',
    bulkActionChars: 'Бренд і характеристики',
    bulkBrandLabel: 'Бренд',
    bulkBrandPlaceholder: 'Наприклад: Samsung',
    bulkCharsHint: 'Характеристика з такою назвою буде оновлена, нова — додана. Порожні значення ігноруються.',
    bulkCharNamePlaceholder: 'Назва',
    bulkCharValuePlaceholder: 'Значення',
    bulkAddChar: 'Додати характеристику',
    bulkRemoveCharAria: 'Видалити характеристику',
    toastCharsSet: 'Характеристики оновлено',
    errCharsEmpty: 'Вкажіть бренд або хоча б одну характеристику',
    bulkPriceLabel: 'Нова ціна, ₴',
    bulkStockHint: 'Наприклад: 5 — додати, -3 — списати',
    bulkCategoryLabel: 'Категорія',
    bulkTrashWarning: 'Товари буде переміщено в кошик. Їх можна буде відновити.',
    bulkApplyTo: 'Застосувати до {n} товарів',
    clearSelection: 'Скасувати вибір',
    invalidNumber: 'Вкажіть коректне число',
  },
  categories: {
    title: 'Категорії',
    countOne: 'категорія',
    countFew: 'категорії',
    countMany: 'категорій',
    addCategory: 'Додати категорію',
    colName: 'Назва',
    colImage: 'Фото',
    colSlug: 'Slug',
    colParent: 'Батьківська',
    colProducts: 'Товарів',
    colVisibility: 'Видимість',
    colActions: 'Дії',
    none: 'Немає',
    notFound: 'Категорій поки немає',
    showAria: 'Показати категорію',
    hideAria: 'Приховати категорію',
    visible: 'Видима',
    hidden: 'Прихована',
    editAria: 'Редагувати',
    deleteAria: 'Видалити',
    editTitle: 'Редагувати категорію',
    newTitle: 'Нова категорія',
    dialogHint: 'Назва заповнюється двома мовами, slug створюється автоматично.',
    image: 'Зображення категорії',
    imageHint: 'Показується на мобільній сторінці каталогу замість типової іконки.',
    nameRu: 'Назва (RU) *',
    nameUk: 'Назва (UK) *',
    descriptionRu: 'Опис (RU)',
    descriptionUk: 'Опис (UK)',
    parentCategory: 'Батьківська категорія',
    cascaderHint: 'Оберіть головну категорію, потім дочірню — до самої кінцевої.',
    rootPlaceholder: 'Головна категорія',
    childPlaceholder: 'Підкатегорія',
    productCategoryLabel: 'Категорія товару:',
    clearCategoryAria: 'Прибрати категорію',
    noneRoot: 'Немає (коренева)',
    sortOrder: 'Порядок сортування',
    showOnSite: 'Показувати на сайті',
    cancel: 'Скасувати',
    save: 'Зберегти',
    create: 'Створити',
    deleteTitle: 'Видалити категорію?',
    deleteDescription: 'буде видалена без можливості відновлення.',
    deleteWithProducts: 'Зв’язки з товарами також будуть видалені.',
    delete: 'Видалити',
    toastFillBothLanguages: 'Заповніть назву обома мовами',
    toastUpdated: 'Категорію оновлено',
    toastCreated: 'Категорію створено',
    toastSaveError: 'Помилка збереження',
    toastDeleted: 'Категорію видалено',
    toastDeleteError: 'Помилка видалення',
  },
  groups: {
    title: 'Групи товарів',
    subtitle: 'Добірки товарів для вітрин і акцій. На відміну від категорій, товар може бути у багатьох групах одночасно — наприклад «Хіти продажу» або «Подарунки до 500 грн». Якщо добірки не потрібні, розділ можна не використовувати.',
    countOne: 'група',
    countFew: 'групи',
    countMany: 'груп',
    addGroup: 'Додати групу',
    colName: 'Назва',
    colSlug: 'Slug',
    colProducts: 'Товарів',
    colSortOrder: 'Порядок',
    colStatus: 'Статус',
    colActions: 'Дії',
    notFound: 'Груп поки немає',
    deactivateAria: 'Деактивувати групу',
    activateAria: 'Активувати групу',
    active: 'Активна',
    inactive: 'Неактивна',
    editAria: 'Редагувати',
    deleteAria: 'Видалити',
    editTitle: 'Редагувати групу',
    newTitle: 'Нова група',
    dialogHint: 'Групи об’єднують товари в добірки: «Хіти продажів», «Новинки» тощо.',
    nameRu: 'Назва (RU) *',
    nameUk: 'Назва (UK) *',
    descriptionRu: 'Опис (RU)',
    descriptionUk: 'Опис (UK)',
    sortOrder: 'Порядок сортування',
    isActive: 'Активна',
    cancel: 'Скасувати',
    save: 'Зберегти',
    create: 'Створити',
    deleteTitle: 'Видалити групу?',
    deleteDescription: 'буде видалена. Товари залишаться, але зв’язки з групою будуть видалені.',
    delete: 'Видалити',
    toastFillBothLanguages: 'Заповніть назву обома мовами',
    toastUpdated: 'Групу оновлено',
    toastCreated: 'Групу створено',
    toastSaveError: 'Помилка збереження',
    toastDeleted: 'Групу видалено',
    toastDeleteError: 'Помилка видалення',
  },
  media: {
    title: 'Медіатека',
    subtitle: 'Усі фото магазину в одному місці: шукайте, додавайте alt-тексти і використовуйте повторно у товарах.',
    searchPlaceholder: 'Пошук за назвою файлу або alt-текстом',
    upload: 'Завантажити фото',
    backfill: 'Підтягнути фото товарів і категорій',
    backfillDone: 'Додано фото: {{count}}',
    empty: 'Фото ще немає. Завантажте перше або підтягніть існуючі фото товарів.',
    altUk: 'Alt-текст (укр)',
    altRu: 'Alt-текст (рус)',
    saveAlt: 'Зберегти alt',
    altSaved: 'Alt-текст збережено',
    copyUrl: 'Копіювати URL',
    urlCopied: 'URL скопійовано',
    delete: 'Видалити',
    deleted: 'Фото видалено',
    deleteConfirm: 'Видалити фото з медіатеки разом із файлом?',
    inUse: 'Фото ще використовується в товарах, статтях або налаштуваннях. Спочатку приберіть його звідти.',
    pickTitle: 'Вибрати фото з медіатеки',
    pickFromLibrary: 'З медіатеки',
    pickEmpty: 'У медіатеці ще немає фото',
    pickMoreHint: 'Показано останні фото. Старіші шукайте за назвою.',
    loadMore: 'Показати ще',
  },
  trash: {
    title: 'Смітник',
    subtitle: 'Видалені товари. Їх можна відновити або видалити назавжди.',
    restore: 'Відновити',
    deleteForever: 'Видалити назавжди',
    deleteSelectedTitle: 'Видалити вибрані товари назавжди?',
    deleteSelectedDescription: 'Ця дія незворотна. Товари та всі пов’язані дані будуть видалені з бази.',
    deleteOneTitle: 'Видалити товар назавжди?',
    cancel: 'Скасувати',
    emptyTrash: 'Очистити кошик',
    emptyTrashTitle: 'Очистити кошик повністю?',
    emptyTrashDescription: 'будуть видалені безповоротно.',
    itemOne: 'товар',
    itemFew: 'товари',
    itemMany: 'товарів',
    empty: 'Кошик порожній',
    selectAllAria: 'Вибрати всі',
    selectRowAria: 'Вибрати',
    colName: 'Назва',
    colSku: 'Артикул',
    colPrice: 'Ціна',
    colQuantity: 'К-сть',
    colDeletedAt: 'Видалено',
    colActions: 'Дії',
    noName: 'Без назви',
    restoreAria: 'Відновити',
    deleteForeverAria: 'Видалити назавжди',
    toastRestored: 'Відновлено товарів',
    toastRestoreError: 'Помилка відновлення',
    toastDeletedForever: 'Видалено назавжди',
    toastDeleteError: 'Помилка видалення',
    toastEmptied: 'Кошик очищено',
    toastEmptyError: 'Помилка очищення кошика',
  },
  customers: {
    title: 'Клієнти',
    countOne: 'запис',
    countFew: 'записи',
    countMany: 'записів',
    addCustomer: 'Додати клієнта',
    searchPlaceholder: 'Пошук за ім’ям, телефоном або email...',
    reliabilityPlaceholder: 'Надійність',
    anyReliability: 'Будь-яка надійність',
    reliabilityHigh: 'Висока (80+)',
    reliabilityMedium: 'Середня (50+)',
    find: 'Знайти',
    colCustomer: 'Клієнт',
    colContacts: 'Контакти',
    colReliability: 'Надійність',
    colOrders: 'Замовлення',
    colTurnover: 'Оборот',
    colLastOrder: 'Останнє замовлення',
    colActions: 'Дії',
    notFound: 'Клієнтів не знайдено',
    pageLabel: 'Сторінка',
    removeTagAria: 'Видалити тег',
    actionsAria: 'Дії',
    edit: 'Редагувати',
    addTag: 'Додати тег',
    delete: 'Видалити',
    pageOf: 'з',
    back: 'Назад',
    next: 'Вперед',
    addTagTitle: 'Додати тег',
    tagPlaceholder: 'Наприклад: VIP, Опт, Постійний',
    cancel: 'Скасувати',
    add: 'Додати',
    deleteTitle: 'Видалити клієнта?',
    deleteDescription: 'буде переміщений в архів (м’яке видалення). Дані збережуться в базі.',
    toastArchived: 'Клієнта переміщено в архів',
    toastDeleteError: 'Не вдалося видалити клієнта',
    toastTagAdded: 'Тег додано',
    toastError: 'Помилка',
    contactViber: 'Viber',
    contactSkype: 'Skype',
    contactWhatsapp: 'WhatsApp',
    contactTelegram: 'Telegram',
    contactEmail: 'Дод. email',
    contactPhone: 'Дод. телефон',
    dialogEditTitle: 'Редагування клієнта',
    dialogNewTitle: 'Новий клієнт',
    dialogHint: 'Основна інформація та додаткові канали зв’язку.',
    firstName: 'Ім’я *',
    lastName: 'Прізвище',
    firstNamePlaceholder: 'Олександр',
    lastNamePlaceholder: 'Коваленко',
    mainPhone: 'Основний телефон *',
    email: 'Email',
    reliabilityScore: 'Оцінка надійності (0–100)',
    contactChannels: 'Канали зв’язку',
    addChannel: 'Додати канал зв’язку',
    noChannels: 'Немає додаткових каналів зв’язку',
    channelValuePlaceholder: 'Значення',
    removeChannelAria: 'Видалити канал',
    note: 'Примітка',
    notePlaceholder: 'Коментар про клієнта...',
    save: 'Зберегти',
    saving: 'Збереження...',
    create: 'Створити клієнта',
    toastUpdated: 'Клієнта оновлено',
    toastCreated: 'Клієнта створено',
    toastSaveError: 'Помилка збереження',
  },
  settings: {
    pageTitle: 'Налаштування',
    pageSubtitle: 'Конфігурація магазину та інтеграцій',
    saveButton: 'Зберегти',
    navGeneral: 'Основне',
    navHomepage: 'Головна сторінка',
    navSeo: 'SEO',
    navDesign: 'Дизайн',
    navBranding: 'Логотип',
    navContacts: 'Контакти',
    navWidget: 'Кнопка звʼязку',
    navChat: 'Онлайн-чат',
    chatEnabled: 'Чат на сайті',
    chatEnabledDesc: 'Відкривається з кнопки зв’язку. Не забудьте натиснути «Зберегти».',
    chatHours: 'Враховувати робочі години',
    chatHoursDesc: 'Поза робочими годинами з вкладки «Контакти» чат попереджає, що відповідь буде пізніше.',
    chatContact: 'Обов’язковий контакт',
    chatContactDesc: 'Без телефону або email не можна надіслати перше повідомлення.',
    chatGreetingUk: 'Привітання (укр.)',
    chatGreetingRu: 'Привітання (рос.)',
    chatOfflineUk: 'Коли немає на зв’язку (укр.)',
    chatOfflineRu: 'Коли немає на зв’язку (рос.)',
    chatTelegram: 'Відповіді з Telegram',
    chatTelegramDesc: 'Використовується бот із вкладки «Сповіщення».',
    chatConnect: 'Підключити',
    chatOperators: 'Оператори',
    chatOperatorsDesc: 'Люди, які лише відповідають у чаті. Додайте людину й надішліть їй посилання. Вона відкриє його та натисне «Старт» у боті. Посилання одноразове. Ім’я бачить покупець.',
    chatLinked: 'Telegram підключено',
    chatNotLinked: 'Ще не відкрив посилання',
    chatOperatorActive: 'Отримує повідомлення',
    chatStaff: 'співробітник, керує магазином із бота',
    chatOperatorRemove: 'Видалити оператора',
    chatLinkLabel: 'Посилання для оператора',
    chatCopy: 'Скопіювати посилання',
    chatCopied: 'Скопійовано',
    chatOperatorName: 'Ім’я оператора',
    chatOperatorAdd: 'Додати',
    chatBot: {
      no_token: 'спочатку збережіть токен бота у вкладці «Сповіщення».',
      bad_token: 'Telegram не приймає токен бота. Перевірте його у вкладці «Сповіщення».',
      no_https: 'потрібна адреса сайту з https. Вкажіть її у вкладці SEO.',
      foreign: 'повідомлення цього бота вже отримує інша програма ({host}). Створіть для магазину окремого бота в @BotFather.',
      off: 'відповіді ще не підключено.',
      on: 'підключено, відповіді з Telegram приходять на сайт.',
      network: 'Telegram зараз не відповідає.',
    },
    navSocial: 'Соцмережі',
    navEmail: 'Email',
    navNotifications: 'Сповіщення',
    navAds: 'Google Ads / Analytics',
    navGoogleAuth: 'Вхід через Google',
    navProm: 'Prom.ua',
    navStorage: 'Сховище фото',
    navSystem: 'Система',
    groupStore: 'Магазин',
    groupAppearance: 'Зовнішній вигляд',
    groupContacts: 'Контакти',
    groupMarketing: 'Маркетинг',
    groupIntegrations: 'Інтеграції',
    groupSystem: 'Система',
    cacheTitle: 'Кеш сайту',
    cacheDesc:
      'Вітрина кешує каталог, сторінки товарів, налаштування та відгуки, щоб працювати швидко. Якщо після змін (імпорт товарів, правки напряму в базі) на сайті видно старі дані — очистіть кеш вручну.',
    clearCacheLabel: 'Очистити кеш',
    clearCacheHint: 'Скидає кеш каталогу, товарів, категорій, відгуків і налаштувань',
    clearCacheButton: 'Очистити кеш',
    toastCacheCleared: 'Кеш очищено — вітрина оновиться під час наступного відкриття сторінок',
    toastCacheClearError: 'Не вдалося очистити кеш',
    storeNameLabel: 'Назва магазину',
    storeDescLabel: 'Опис',
    openCartTitle: 'Відкривати кошик після додавання',
    openCartDesc: 'Автоматично показувати кошик при додаванні товару',
    storefrontCacheTitle: 'Кеш вітрини для слабкого VPS',
    storefrontCacheDesc:
      'Тримати відповіді каталогу, товару й категорій 1 годину. Зменшує навантаження на Postgres. Ціна й залишок можуть запізнитися до години, поки не зберете товар у адмінці. Кошик і оформлення лишаються живими.',
    sessionBindingTitle: 'Захист сесії від крадіжки (анти-стіллер)',
    sessionBindingDesc:
      "Прив'язує сесію адмінки до IP та браузера. Якщо куки вкрадуть стіллером і спробують зайти з іншого ПК — сесія згорить, треба буде увійти знову. Вимкніть, якщо у вас часто змінюється IP (мобільний інтернет).",
    minOrderTitle: 'Мінімальна сума замовлення',
    minOrderDesc: 'Заборонити оформлення замовлення, якщо сума товарів менша за поріг',
    minOrderAmountLabel: 'Мінімальна сума, ₴',
    heroTitle: 'Hero-блок головної сторінки',
    heroDesc:
      'Великий банер угорі головної сторінки: бейдж, заголовок, опис, кнопка та картинка. У стандартному шаблоні замість нього стоїть карусель, звідси береться лише текст кнопки. Порожні поля показують стандартний текст. Тексти задаються окремо для кожної мови.',
    heroSlidesTitle: 'Слайди hero-каруселі',
    heroSlidesDesc:
      'Карусель із 4 слайдів під головним банером: бейдж, заголовок, опис, кнопка та картинка. Порожні поля показують стандартний текст. Тексти задаються окремо для кожної мови.',
    localeUk: 'Українська',
    localeRu: 'Русский',
    heroBadgeLabel: 'Бейдж',
    heroBadgeHint: 'Маленький напис над заголовком.',
    heroTitleLabel: 'Заголовок',
    heroTextLabel: 'Опис',
    heroButtonLabel: 'Текст кнопки',
    heroButtonHint: 'Кнопка завжди веде до каталогу.',
    heroLinkLabel: 'Куди веде кнопка',
    heroLinkHint: 'Сторінка магазину, наприклад /category/krisla, або повна адреса з https://. Порожньо — каталог.',
    heroImageLabel: 'Картинка hero-блоку',
    heroImageHint:
      'Завантажте зображення з пристрою або вставте посилання. Порожньо — стандартна картинка. Спільна для обох мов, рекомендоване співвідношення 4:3.',
    benefitsTitle: 'Блок переваг',
    benefitsDesc:
      '4 картки під hero-блоком (доставка, гарантія, оплата, підтримка). Іконки фіксовані, тексти редагуються. Порожні поля показують стандартний текст. Порожній текст про доставку та оплату магазин складе сам зі способів, які увімкнені.',
    benefitTitleLabel: 'Заголовок',
    benefitTextLabel: 'Опис',
    benefitIconLabel: 'Іконка',
    benefitIconHint: 'Завантажте зображення з пристрою або вставте посилання. Порожньо — стандартна іконка.',
    domainLabel: 'Домен магазину',
    domainHint:
      'Канонічна адреса сайту. Використовується в sitemap.xml, robots.txt, канонічних посиланнях та Open Graph. Якщо порожньо — визначається автоматично за хостингом.',
    metaTitleLabel: 'Meta title',
    onlineStoreSuffix: '— інтернет-магазин',
    charsCount: 'символів',
    metaDescLabel: 'Meta description',
    metaDescPlaceholder: 'Опис магазину для результатів пошуку Google',
    keywordsLabel: 'Ключові слова',
    keywordsPlaceholder: 'електроніка, смартфони, навушники',
    keywordsHint: 'Через кому.',
    gscHint: 'Значення content із meta-тегу підтвердження власності сайту.',
    gscPlaceholder: 'Код підтвердження (google-site-verification)',
    indexingTitle: 'Індексація в пошукових системах',
    indexingDesc: 'Вимкніть, щоб приховати сайт від Google (noindex) до запуску',
    templateTitle: 'Шаблон вітрини',
    templateDesc: 'Виберіть оформлення магазину. Зміни застосовуються до всієї вітрини після збереження.',
    premiumBadge: 'Преміум',
    nicheTemplatesTitle: 'Нішеві теми',
    baseTemplatesTitle: 'Базові теми',
    adminThemeTitle: 'Тема адмін-панелі',
    adminThemeDesc: 'Кольорове оформлення самої адмін-панелі. Застосовується одразу після збереження.',
    defaultLangTitle: 'Мова за замовчуванням',
    defaultLangDesc: 'Мова, яка пропонується новим відвідувачам під час першого входу.',
    localePromptTitle: 'Перший вибір мови',
    localePromptDesc: 'Модальне вікно запитує мову. Або магазин сам ставить мову браузера (українська / російська) і більше не показує попап.',
    localePromptBrowser: 'Автоматично за мовою браузера',
    localePromptModal: 'Показувати модальне вікно',
    imageReplace: 'Замінити',
    imageChooseFile: 'Обрати файл',
    imageDelete: 'Видалити',
    imageReplaceAria: 'Замінити',
    imageUploadAria: 'Завантажити',
    imageUrlPlaceholder: 'або вставте посилання https://...',
    imageUploadError: 'Помилка завантаження',
    logoLabel: 'Логотип',
    logoHint:
      'Завантажте зображення з пристрою або вставте посилання. Відображається в шапці адмін-центру та магазину.',
    faviconLabel: 'Favicon',
    faviconHint: 'Значок сайту у вкладці браузера й у меню адмін-центру (квадрат, від 64×64). Завантажте файл або вставте посилання.',
    ogImageLabel: 'Картинка для посилання (Open Graph)',
    ogImageHint:
      'Показується у прев\u2019ю, коли посилання на сайт надсилають у Telegram, Viber, Instagram, Slack тощо (1200×630). Якщо не завантажено — використовується стандартна картинка.',
    phonesTitle: 'Телефони',
    phonesDesc: 'Можна додати до 3 номерів. Відображаються у футері магазину.',
    removePhoneAria: 'Видалити номер',
    addPhoneButton: 'Додати номер',
    addressTitle: 'Адреса магазину',
    addressOptional: '(необовʼязково)',
    addressPlaceholder: 'м. Київ, вул. Хрещатик, 1',
    hoursTitle: 'Час роботи',
    dayOff: 'Вихідний',
    weekMon: 'Понеділок',
    weekTue: 'Вівторок',
    weekWed: 'Середа',
    weekThu: 'Четвер',
    weekFri: "П'ятниця",
    weekSat: 'Субота',
    weekSun: 'Неділя',
    widgetTitle: 'Плаваюча кнопка звʼязку',
    widgetDesc: 'Кнопка у правому нижньому куті магазину зі швидкими контактами',
    channelsLabel: 'Канали:',
    enableAllButton: 'Увімкнути всі',
    disableAllButton: 'Вимкнути всі',
    widgetFootnote:
      'Кнопка з’являється на вітрині лише якщо увімкнено загальний перемикач і є хоча б один активний канал із заповненим значенням.',
    channelPhoneLabel: 'Телефон',
    channelPhoneHint: 'Дзвінок відкриється в застосунку телефону',
    channelWhatsappLabel: 'WhatsApp',
    channelWhatsappHint: 'Номер у міжнародному форматі',
    channelTelegramLabel: 'Telegram',
    channelTelegramHint: 'Ім’я користувача або повне посилання t.me',
    channelTelegramPlaceholder: '@username або посилання',
    channelViberLabel: 'Viber',
    channelViberHint: 'Номер телефону Viber',
    channelEmailLabel: 'Email',
    channelEmailHint: 'Відкриється поштовий клієнт',
    emailTestSaveFirst: 'Спочатку збережіть налаштування: лист надсилається зі збереженими.',
    emailTestEmpty: 'Вкажіть email для тесту',
    emailTestError: 'Помилка відправки',
    emailTestTitle: 'Тестовий лист',
    emailTestDesc: 'Відправити тестовий лист через збережені SMTP-налаштування',
    emailTestButton: 'Надіслати',
    emailToggleTitle: 'Email-сповіщення',
    emailToggleDesc: 'Надсилати листи клієнтам про замовлення',
    providerLabel: 'Провайдер',
    fromNameLabel: "Ім'я відправника",
    fromEmailLabel: 'Email відправника',
    smtpHostLabel: 'SMTP хост',
    smtpPortLabel: 'SMTP порт',
    smtpUserLabel: 'SMTP логін',
    smtpPasswordLabel: 'SMTP пароль',
    smtpTip:
      'Порада: для безпеки зберігайте пароль SMTP у змінній середовища SMTP_PASSWORD. Тоді листи надсилатимуться автоматично.',
    dkimTitle: 'DKIM-підпис (антиспам)',
    dkimDesc:
      'Потрібно лише якщо ваш SMTP-сервер сам не підписує листи. Gmail і SendGrid підписують автоматично — залиште поля порожніми.',
    dkimSelectorLabel: 'DKIM селектор',
    dkimKeyLabel: 'DKIM приватний ключ (PEM)',
    dnsBoxTitle: 'Щоб листи не потрапляли у спам — налаштуйте DNS домену відправника:',
    dnsSpf: 'TXT-запис: v=spf1 include:_spf.google.com ~all (для Gmail; для іншого SMTP — include вашого провайдера)',
    dnsDkim:
      'увімкніть підпис у провайдера (Gmail: Admin console → Apps → Google Workspace → Gmail → Authenticate email) і додайте видану TXT-запис',
    dnsDmarc: 'TXT-запис _dmarc.ваш-домен: v=DMARC1; p=quarantine; rua=mailto:admin@ваш-домен',
    dnsImportant:
      '«Email відправника» має збігатися з SMTP-логіном, інакше лист піде від імені логіна (інше значення стане адресою для відповідей)',
    dnsImportantLabel: 'Важливо',
    notifSectionTitle: 'Сповіщення про нові замовлення',
    notifSectionDesc:
      'Кому і як повідомляти, коли покупець оформив замовлення. Для листів має бути налаштована вкладка Email (SMTP).',
    customerEmailTitle: 'Лист покупцю',
    customerEmailDesc: 'Підтвердження замовлення на email покупця (якщо він його вказав)',
    adminEmailTitle: 'Лист адміністратору',
    adminEmailDesc: 'Сповіщення про кожне нове замовлення',
    adminEmailLabel: 'Email адміністратора',
    adminEmailPlaceholder: 'Порожньо = адреса з налаштувань SMTP',
    telegramTitle: 'Telegram адміністратору',
    telegramDesc: 'Миттєве повідомлення про замовлення в особисті або групу',
    telegramTokenLabel: 'Токен бота',
    tgTokenSteps: 'Напишіть /newbot і скопіюйте сюди токен, який дасть',
    tgConnect: 'Підключити бота',
    tgChangeToken: 'Замінити бота',
    tgBotOn: 'бота підключено.',
    tgBadToken: 'Telegram не приймає збережений токен. Вставте новий.',
    tgWhere: 'Куди приходять замовлення й попередження',
    tgGroup: 'Група',
    tgNobody: 'Ще нікуди. Підключіть свій Telegram або групу.',
    tgUnreachable: 'Бот не може писати в збережений чат. Підключіть його знову.',
    tgLinkGroup: 'Підключити групу',
    tgManual: 'Канал, Chat ID вручну, заміна бота',
    tgDone: 'Готово! Сповіщення приходитимуть сюди.',
    telegramChatIdLabel: 'Chat ID',
    telegramChatIdHint:
      'Потрібен лише для каналу: додайте бота адміністратором і впишіть @назву каналу. Потім натисніть «Зберегти».',
    telegramChatIdPlaceholder: '@my_channel або -100123456789',
    testButton: 'Надіслати тест',
    remindersTitle: 'Автоматичні повідомлення',
    remindersDesc: 'Магазин надсилає їх сам, перевірка кожні 15 хвилин. У кожному листі є посилання «не отримувати».',
    remindersMailOff: 'Листи вимкнено у вкладці Email, тому покупцям нічого не надсилається.',
    stockAlertTitle: 'Товар знову в наявності',
    stockAlertDesc: 'Форма «Повідомити, коли з’явиться» на товарі, якого немає, і лист після надходження',
    cartReminderTitle: 'Нагадування про кошик',
    cartReminderDesc: 'Один лист на тиждень тому, хто залишив email і не оформив замовлення. Лише вдень',
    cartReminderLabel: 'Через скільки годин',
    reviewRequestTitle: 'Прохання про відгук',
    reviewRequestDesc: 'Лист після виконаного замовлення. Відгук із листа отримує позначку «Покупку підтверджено»',
    reviewRequestLabel: 'Через скільки днів',
    lowStockAlertTitle: 'Низькі залишки в Telegram',
    lowStockAlertDesc: 'Про кожен товар один раз, доки його не поповнять. Потрібен увімкнений Telegram вище',
    lowStockAlertLabel: 'Повідомляти, коли залишилось штук',
    toastTelegramSent: 'Тестове повідомлення надіслано в Telegram',
    toastTelegramError: 'Помилка надсилання',
    convTitle: 'Відстеження конверсій',
    convDesc: 'Google Ads conversion tracking',
    conversionIdLabel: 'Conversion ID',
    conversionLabelLabel: 'Conversion Label',
    gaTitle: 'Google Analytics (GA4)',
    gaDesc: 'Перегляди сторінок, товарів, додавання в кошик, покупки — воронка продажів прямо в GA4',
    gaMeasurementLabel: 'Measurement ID',
    gaHint: 'Знайдіть у Google Analytics: Адміністратор → Потоки даних → ваш веб-потік.',
    gaServerHint:
      'Якщо на сервері задано GA4_MEASUREMENT_ID з таким самим ID, покупки надсилає лише сайт: сервер мовчить, щоб вони не рахувалися двічі.',
    enhancedConvTitle: 'Enhanced Conversions',
    enhancedConvDesc:
      'Надсилає захешований email/телефон покупця разом із конверсією покупки — Google точніше зіставляє конверсії з обліковими записами та краще оптимізує ставки. Працює лише разом із конверсією вище.',
    merchantTitle: 'Google Merchant Center',
    merchantDesc:
      'Товарний фід для Google Shopping/Merchant Center. Додайте це посилання в Merchant Center (Продукти → Фіди → «Заданий час отримання»), воно оновлюється автоматично:',
    merchantLocaleNote: 'Для окремого фіда російською додайте ?locale=ru до посилання.',
    reviewsMerchantIdLabel: 'ID Merchant Center для відгуків покупців',
    reviewsMerchantIdHint: 'Після замовлення Google запропонує покупцеві оцінити магазин. Спершу увімкніть Customer Reviews у Merchant Center. Порожньо — вимкнено.',
    merchantCategoryLabel: 'Категорія товару Google (google_product_category)',
    merchantCategoryPlaceholder: 'Наприклад: Electronics > Communications > Telephony > Mobile Phones',
    merchantCategoryHint:
      'Без категорії Google часто обмежує покази або відхиляє товари в Shopping. Список категорій: google.com/basepages/producttype/taxonomy-with-ids.uk-UA.txt',
    merchantShippingPriceLabel: 'Фіксована вартість доставки у фіді',
    merchantShippingPricePlaceholder: 'Наприклад: 80.00 UAH',
    merchantShippingCountryLabel: 'Країна доставки (ISO, напр. UA)',
    copyButton: 'Копіювати',
    toastCopied: 'Скопійовано',
    toastCopyFailed: 'Не вдалося скопіювати: виділіть адресу й скопіюйте вручну',
    googleAuthTitle: 'Вхід через Google (OAuth 2.0)',
    googleAuthDescPrefix: 'Ключі створюються в',
    googleAuthDescLink: 'Google Cloud Console',
    googleAuthDescSuffix:
      '(APIs & Services → Credentials → OAuth client ID, тип «Web application»). Зберігаються в базі даних магазину і застосовуються без перезапуску сервера.',
    googleAuthToggleTitle: 'Кнопка «Увійти через Google»',
    googleAuthToggleConfigured: 'Показувати кнопку у вікні входу та реєстрації',
    googleAuthToggleNotConfigured: 'Заповніть Client ID і Client Secret, щоб увімкнути',
    clientIdLabel: 'Client ID',
    clientSecretLabel: 'Client Secret',
    showSecretAria: 'Показати секрет',
    hideSecretAria: 'Приховати секрет',
    secretHint: 'Секрет зберігається в базі даних. Не передавайте його третім особам.',
    secretSavedHint: 'Секрет уже збережено. Залиште поле порожнім, щоб не змінювати його.',
    redirectTitle: 'Redirect URI для Google Console',
    redirectHint: 'Додайте цю адресу до «Authorized redirect URIs» вашого OAuth-клієнта.',
    promTitle: 'Інтеграція з Prom.ua',
    promDescPrefix: 'Персональний API-токен створюється в',
    promDescLink: 'кабінеті продавця Prom',
    promDescSuffix:
      '(Налаштування → Керування API-ключами). Ціни, наявність і характеристики тягнуться з Prom і оновлюють товари на сайті. Зіставлення товарів — по Prom ID.',
    promToggleTitle: 'Синхронізація з Prom',
    promToggleOn: 'Увімкнено — дані оновлюються за розкладом',
    promToggleOff: 'Вставте API-токен, щоб увімкнути',
    promTokenLabel: 'API-токен',
    promTokenHint: 'Токен зберігається зашифрованим у базі даних. Не передавайте його третім особам.',
    promSyncPricesLabel: 'Ціни',
    promSyncPricesHint: 'Оновлювати ціну товару з Prom',
    promSyncStockLabel: 'Наявність',
    promSyncStockHint: 'Оновлювати залишок і статус наявності з Prom',
    promSyncCharacteristicsLabel: 'Характеристики',
    promSyncCharacteristicsHint: 'Доповнювати порожні або биті характеристики даними з Prom (заповнені не чіпаємо)',
    promLastSyncLabel: 'Остання синхронізація',
    promNeverSynced: 'Ще не виконувалась',
    promSyncNowButton: 'Синхронізувати зараз',
    promSyncing: 'Синхронізація…',
    promSyncStarted: 'Синхронізацію запущено',
    promSyncError: 'Помилка синхронізації',
    promIntervalLabel: 'Інтервал автосинхронізації',
    promIntervalHint: 'Як часто оновлювати дані з Prom автоматично. Працює одразу після увімкнення — без налаштувань на сервері.',
    promTokenSaved: 'Токен збережено — поле показується порожнім з міркувань безпеки.',
    promSyncDisconnected: 'Зʼєднання перервано (таймаут), але синхронізація продовжується на сервері. Зачекайте хвилину, оновіть сторінку і перевірте «Останню синхронізацію».',
    storageTitle: 'Сховище фото товарів',
    storageDesc: 'Де зберігаються фото товарів. Локально — на диску сервера (або Vercel Blob). S3 — у зовнішньому бакеті: Cloudflare R2 (рекомендовано, 10 ГБ безкоштовно і безкоштовна віддача), Backblaze B2 або AWS S3.',
    storageDriverLabel: 'Сховище',
    storageDriverLocal: 'Локально на сервері',
    storageDriverS3: 'S3-сумісний бакет (R2 / B2 / S3)',
    storageEndpointLabel: 'Endpoint',
    storageEndpointHint: 'Для R2: https://<account-id>.r2.cloudflarestorage.com',
    storageRegionLabel: 'Регіон',
    storageBucketLabel: 'Bucket',
    storageAccessKeyLabel: 'Access Key ID',
    storageSecretKeyLabel: 'Secret Access Key',
    storageSecretHint: 'Зберігається зашифровано. Порожнє поле — залишити збережений ключ.',
    storagePublicUrlLabel: 'Публічний URL',
    storagePublicUrlHint: 'Звідки вітрина вантажить фото: публічний URL бакета R2 або власний домен, напр. https://img.example.com',
    storageTestButton: 'Перевірити підключення',
    storageTesting: 'Перевірка…',
    storageTestOk: 'Підключення до бакета працює',
    storageTestError: 'Не вдалося підключитися до бакета',
    storageLocalInfo: 'На диску сервера зараз файлів фото: {{count}} ({{size}})',
    storageMigrateButton: 'Перенести фото з диска в бакет',
    storageMigrating: 'Перенесення…',
    storageMigrateDone: 'Скопійовано файлів: {{copied}}, оновлено посилань: {{rewritten}}. Файли на диску збережено.',
    storageMigrateError: 'Помилка перенесення фото',
    storageCleanupButton: 'Видалити невикористані фото',
    storageCleanupInfo: 'Невикористаних файлів: {{count}} ({{size}}). Використовується: {{used}}.',
    storageCleanupConfirm: 'Видалити {{count}} невикористаних файлів фото ({{size}})? Файли, на які посилається магазин, не чіпаються. Дію не можна скасувати.',
    storageCleanupDone: 'Видалено невикористаних файлів: {{count}}',
    storageCleanupError: 'Помилка очищення фото',
    storageSaveFirstHint: 'Спочатку збережіть налаштування кнопкою «Зберегти» вгорі, потім переносьте фото.',
    navCheckbox: 'ПРРО Checkbox',
    checkboxTitle: 'ПРРО Checkbox',
    checkboxDesc: 'Фіскальні чеки через програмний РРО Checkbox. Чек пробивається лише після успішної оплати замовлення: автоматично після підтвердженої онлайн-оплати, а для накладеного платежу — кнопкою в картці замовлення після позначки «оплачено». Після повернення коштів автоматично пробивається чек повернення.',
    checkboxEnabled: 'Фіскалізація увімкнена',
    checkboxEnabledHint: 'Вимкнено — чеки не пробиваються, замовлення працюють як раніше.',
    checkboxTestMode: 'Тестове середовище',
    checkboxTestModeHint: 'api.checkbox.in.ua замість бойового api.checkbox.ua. Для перевірки з тестовою касою.',
    checkboxLicenseLabel: 'Ключ ліцензії каси',
    checkboxPinLabel: 'PIN касира',
    checkboxSecretHint: 'Зберігається зашифровано. Порожнє поле — залишити збережене значення.',
    checkboxAutoShift: 'Відкривати зміну автоматично',
    checkboxAutoShiftHint: 'Якщо зміна закрита, відкрити її перед пробиттям чека.',
    checkboxPaymentLabelLabel: 'Мітка оплати на чеку',
    checkboxTestButton: 'Перевірити підключення',
    checkboxTestOk: 'Підключення до Checkbox працює',
    checkboxShiftLabel: 'Зміна',
    checkboxShiftOpened: 'відкрита',
    checkboxShiftClosed: 'закрита',
    checkboxShiftOpen: 'Відкрити зміну',
    checkboxShiftClose: 'Закрити зміну (Z-звіт)',
    checkboxShiftRefresh: 'Оновити статус',
    checkboxError: 'Помилка Checkbox',
    uploadErrorDefault: 'Помилка завантаження',
    toastSettingsSaved: 'Налаштування збережено',
    toastSettingsSaveError: 'Помилка збереження',
    toastNeedsMigration: 'Спочатку оновіть базу даних: Адмінка → Оновлення → «Перевірити версію БД», потім збережіть ще раз.',
  },
  updates: {
    title: 'Оновлення',
    subtitle: 'Поточна версія системи та перевірка нових релізів',
    currentVersionLabel: 'Поточна версія',
    latestVersionLabel: 'Остання версія',
    upToDate: 'Встановлена остання версія',
    updateAvailable: 'Доступне оновлення',
    checkErrorTitle: 'Не вдалося перевірити оновлення',
    checkErrorDesc: 'Перевірте підключення до інтернету та спробуйте ще раз.',
    changelogLink: 'Що нового',
    recheckButton: 'Перевірити ще раз',
    updateButton: 'Оновити',
    updatingButton: 'Оновлення…',
    updateStartedTitle: 'Оновлення запущено',
    updateStartedDesc:
      'Система завантажує нову версію та перезапуститься автоматично — це займе близько хвилини. Сторінка стане недоступна на короткий час.',
    updateErrorTitle: 'Не вдалося запустити оновлення',
    updateErrorDesc: 'Спробуйте ще раз або оновіть вручну на сервері.',
    updateBackupFailed: 'Не вдалося зробити резервну копію бази, тому оновлення не запущено. Деталі в журналі помилок.',
    updateBackupRunning: 'Зараз створюється резервна копія бази. Запустіть оновлення через кілька хвилин.',
    updaterNotConfigured: 'Оновлення одним кліком працює лише на Docker-сервері (sidecar UPDATER_URL). На Vercel деплой іде з GitHub — підтягніть main і зачекайте білд, або оновіть вручну.',
    dbSchemaTitle: 'База даних',
    dbSchemaDesc: 'Перевірте та застосуйте актуальну схему бази даних.',
    dbChecking: 'Перевірка версії бази даних…',
    dbCheckButton: 'Перевірити версію БД',
    dbVersionLabel: 'Версія в застосунку',
    dbAppliedAtLabel: 'Останнє застосування',
    dbNeverApplied: 'Ще не застосовано через адмінку',
    dbUpToDate: 'Схема бази даних актуальна',
    dbUpdateAvailable: 'Доступна міграція бази даних',
    dbApplyButton: 'Застосувати міграцію',
    dbApplying: 'Застосування…',
    dbAppliedTitle: 'Міграцію застосовано',
    dbAppliedDesc: 'Схему бази даних оновлено.',
    dbCheckError: 'Не вдалося перевірити схему бази даних.',
    dbApplyErrorTitle: 'Не вдалося застосувати міграцію',
    dbApplyErrorDesc: 'Перевірте підключення до бази даних і спробуйте ще раз.',
  },
  delivery: {
    pageTitle: 'Методи доставки',
    pageSubtitle: 'Налаштування служб доставки для інтернет-магазину',
    npDesc: 'Пошук відділень і поштоматів через API',
    npApiKeyLabel: 'API-ключ Нова Пошта',
    npApiKeyPlaceholder: 'Введіть ключ з особистого кабінету',
    npApiKeyHintReal: 'Пошук виконується через реальний API Нова Пошта.',
    npApiKeyHintDemo: 'Без ключа доступний демо-режим із прикладами відділень.',
    npCheckTitle: 'Перевірка отримання: відділення і поштомати',
    npSenderPhoneLabel: 'Телефон відправника',
    npDefaultWeightLabel: 'Вага за замовч. (кг)',
    npCodLabel: 'Післяплата в ТТН',
    npPayerLabel: 'Хто платить за доставку',
    priceLabel: 'Ціна доставки для покупця, ₴',
    freeFromLabel: 'Безкоштовно від суми, ₴',
    priceHint: 'Ціна додається до суми замовлення, а в ТТН платником стає продавець. Порожньо — покупець платить за тарифами перевізника.',
    npPayerSender: 'Продавець',
    npPayerRecipient: 'Отримувач',
    npPayerHint: 'Покупцеві на сайті показано «за тарифами перевізника». Якщо доставку оплачує він, виберіть «Отримувач». Для окремого замовлення це можна змінити перед створенням ТТН.',
    npCodUnset: 'Не вибрано',
    npCodTransfer: 'Грошовий переказ',
    npCodControl: 'Контроль оплати (за договором з НП)',
    npCodManual: 'Не додавати, оформлюю сам',
    npCodHint:
      'Як Нова Пошта забирає гроші за неоплачені замовлення з післяплатою. Сума в ТТН дорівнює сумі замовлення, округленій до гривні.',
    npCodRequired:
      'Замовлення з післяплатою: спершу виберіть у «Доставка → Нова Пошта», як забирати гроші. Без суми в ТТН посилку віддадуть безкоштовно.',
    npPullFromCabinet: 'Підтягнути з кабінету',
    npSenderPulled: 'Реквізити відправника підтягнуто',
    npWeightInvalid: 'Вкажіть вагу числом більшим за нуль, наприклад 0.5',
    npPullHint:
      '«Підтягнути з кабінету» одразу збирає Ref-и. ТТН з картки теж підтягне й збереже їх, якщо поля порожні. Вага береться з карток товарів, інакше — значення нижче.',
    npCitySenderRef: 'Ref міста відправника',
    npSenderRef: 'Ref відправника',
    npSenderAddressRef: 'Ref адреси відправника',
    npContactSenderRef: 'Ref контакту відправника',
    courierTitle: "Кур'єр",
    zoneTitle: "Куди доставляє кур'єр",
    zoneAll: 'Будь-куди',
    zoneCities: 'Вибрані міста',
    zoneCircle: 'Відстань від адреси',
    zoneArea: 'Область, намальована раніше',
    zoneCitiesHint: 'Впишіть місто або село й натисніть «Додати». Підказки можна не вибирати, назва збережеться так, як ви її ввели.',
    zoneCity: 'Місто або село',
    zoneCityPlaceholder: 'Наприклад, Бровари',
    zoneAdd: 'Додати',
    zoneRemove: 'Прибрати {city}',
    zoneFull: 'Забагато міст. Приберіть зайві або задайте відстань від адреси',
    zoneCircleHint: "Вкажіть вулицю, звідки їде кур'єр, і на яку відстань він доставляє.",
    zoneStreet: 'Вулиця',
    zoneStreetPlaceholder: 'Почніть вводити назву',
    zoneFrom: "Звідки їде кур'єр: {address}",
    zoneFromOld: "Звідки їде кур'єр: точка, поставлена раніше на карті",
    zoneNoPlace: 'Не вдалося визначити місце. Виберіть місто зі списку підказок і спробуйте ще раз',
    zoneRough: 'У довіднику немає точки цієї вулиці, тому відстань рахуємо від центру міста.',
    zoneAreaHint: 'Ця область діє й далі. Щоб змінити її, виберіть міста або відстань від адреси.',
    zoneNote: 'За межами цієї зони сайт запропонує Нову Пошту.',
    zoneCitiesInvalid: 'Додайте хоча б одне місто',
    zoneCircleInvalid: 'Вкажіть місто, вулицю й відстань у кілометрах',
    zoneKm: 'Відстань, км',
    npCourierTitle: "Кур'єр Нової Пошти",
    npCourierDesc: 'Додому по всій Україні',
    npCourierToggle: "Показувати кур'єра Нової Пошти",
    npCourierToggleDesc: 'ТТН для таких замовлень сайт не створює: оформіть її самі й впишіть номер у замовлення.',
    npCourierOn: "Кур'єра Нової Пошти увімкнено",
    npCourierOff: "Кур'єра Нової Пошти вимкнено",
    npCourierPriceHint: 'Порожньо: покупець платить Новій Пошті за її тарифом.',
    courierDesc: "Ваш кур'єр або служба доставки за адресою покупця",
    courierToggle: "Показувати кур'єра при оформленні",
    courierCash: "Оплата кур'єру при отриманні",
    courierCashHint: 'Працює, якщо в «Платежі» увімкнено накладений платіж.',
    courierNoteUk: 'Де й коли возить, українською',
    courierNoteRu: 'Те саме російською',
    courierNoteHint: 'Покупець бачить це під назвою способу. Наприклад: «Київ, щодня з 10 до 20».',
    courierPriceHint: 'Порожньо: покупець бачить, що ціну доставки повідомить менеджер.',
    courierGoogle: 'Підказки адрес Google',
    courierGoogleHint: 'Покупець починає вводити вулицю й вибирає адресу зі списку. Потрібен ключ з увімкненим Places API (New) і платіжним акаунтом. Обмежте ключ цим API та IP-адресою сервера. Без ключа адресу вводять вручну.',
    courierKey: 'Ключ Google',
    courierDaily: 'Запитів на добу, не більше',
    courierDailyHint: 'Ключі працюють по черзі: коли в одного скінчився ліміт або Google його не приймає, береться наступний. 0 вимикає ключ. Google дає 10 000 безкоштовних запитів на місяць на один платіжний акаунт, а не на ключ: для ключів одного акаунта тримайте разом до 300 на добу.',
    courierDailyInvalid: 'Вкажіть кількість запитів цілим числом',
    courierCheck: 'Перевірити ключ',
    courierKeyWorks: 'Ключ працює: {address}',
    courierKeyAdd: 'Додати ключ',
    courierKeyRemove: 'Прибрати',
    courierKeyUsed: 'За добу використано: {used}',
    ukrDesc: 'Доставка поштовими відділеннями Укрпошти',
    ukrToggleLabel: 'Доставка Укрпоштою',
    ukrToggleDesc: 'Клієнти зможуть обрати доставку Укрпоштою під час оформлення',
    toastUkrEnabled: 'Укрпошту увімкнено',
    toastUkrDisabled: 'Укрпошту вимкнено',
    badgeActive: 'Активна',
    badgeRequired: 'Обов\'язкова',
    badgeDisabled: 'Вимкнена',
    searchDemoBadge: 'Демо-режим (вкажіть API-ключ для реальних даних)',
    searchStep1Label: '1. Місто отримання',
    searchCityPlaceholder: 'Почніть вводити місто, наприклад Київ',
    searchFindButton: 'Знайти',
    searchRegionSuffix: 'обл.',
    searchStep2LabelPrefix: '2. Пункт видачі в місті',
    searchTabBranch: 'Відділення',
    searchTabPostomat: 'Поштомати',
    searchWhFilterPlaceholder: 'Фільтр за номером або адресою',
    searchLoading: 'Завантаження...',
    searchNothingFound: 'Нічого не знайдено',
    searchMaxWeightPrefix: 'до',
    searchMaxWeightSuffix: 'кг',
  },
  payments: {
    pageTitle: 'Платежі',
    pageSubtitle: 'Приймання оплат і повернення коштів через WayForPay, Monobank і LiqPay',
    tabProcessing: 'Обробка',
    tabMethods: 'Способи оплати',
    tabGateways: 'Шлюзи',
    statusCreated: 'Створено',
    statusPending: 'Очікує оплати',
    statusPaid: 'Оплачено',
    statusPartiallyRefunded: 'Часткове повернення',
    statusRefunded: 'Повернуто',
    statusFailed: 'Помилка',
    statusExpired: 'Прострочено',
    statTotal: 'Усього платежів',
    statPaid: 'Оплачено',
    statRefunded: 'Повернуто',
    statPending: 'В очікуванні',
    createButton: 'Створити платіж',
    colOrder: 'Замовлення',
    colGateway: 'Шлюз',
    colAmount: 'Сума',
    colStatus: 'Статус',
    colCustomer: 'Клієнт',
    colDate: 'Дата',
    colActions: 'Дії',
    emptyPayments: 'Платежів поки немає',
    refundedPrefix: 'повернення',
    refundPendingPrefix: 'очікується повернення',
    refundReturned: 'Гроші повернуто',
    refundNotReturned: 'Гроші не повернуто',
    refundReturnedConfirm: 'У кабінеті платіжної системи видно, що гроші повернуто?',
    refundNotReturnedConfirm: 'У кабінеті платіжної системи цього повернення немає? Якщо воно є, покупець може отримати гроші двічі.',
    openPayment: 'Відкрити оплату',
    refreshStatus: 'Оновити статус',
    markPaid: 'Позначити оплаченим',
    refundAction: 'Повернення коштів',
    newPaymentTitle: 'Новий платіж',
    newPaymentDesc: 'Створюється рахунок у вибраному шлюзі та формується посилання на оплату.',
    noActiveGateways: 'Немає активних шлюзів. Активуйте WayForPay або Monobank на вкладці «Шлюзи».',
    gatewayLabel: 'Шлюз *',
    gatewaySelectPlaceholder: 'Виберіть шлюз',
    currencyLabel: 'Валюта',
    amountLabel: 'Сума *',
    descLabel: 'Призначення платежу',
    descPlaceholder: 'Оплата замовлення №...',
    customerLabel: 'Клієнт',
    phoneLabel: 'Телефон',
    emailLabel: 'Email',
    createInvoiceButton: 'Створити рахунок',
    refundDialogTitle: 'Повернення коштів',
    refundDialogDescPrefix: 'Платіж',
    refundDialogAlreadyRefunded: 'Уже повернуто',
    refundAmountLabel: 'Сума повернення',
    refundHintPrefix: 'Повернення виконується через API',
    refundHintSuffix: 'Можливе часткове повернення.',
    confirmRefundButton: 'Повернути кошти',
    toastSelectGateway: 'Виберіть платіжний шлюз',
    toastInvalidAmount: 'Вкажіть коректну суму',
    toastRefundAmount: 'Вкажіть суму повернення',
    wfpMerchantLoginHint: 'Логін мерчанта з особистого кабінету WayForPay (напр. test_skycrms_pp_ua)',
    wfpSecretKeyHint: 'Секретний ключ для підпису запитів (HMAC-MD5)',
    wfpDomainHint: 'Домен сайту, наприклад shop.example.com',
    wfpPasswordHint: 'Необов\'язково. Пароль мерчанта з кабінету — для операцій, де він потрібен. У підписі платіжного API не використовується.',
    monobankTokenLabel: 'Токен еквайрингу (X-Token)',
    monobankTokenHint: 'Токен з кабінету Monobank Acquiring',
    optionalLabel: '(необов\'язково)',
    copiedToast: 'Скопійовано',
    copyFailedToast: 'Не вдалося скопіювати',
    secretStoredHint: 'Секрет збережено. Залиште порожнім, щоб не змінювати.',
    copyAria: 'Скопіювати',
    serviceUrlLabel: 'Service URL (сповіщення про платежі)',
    approvedUrlLabel: 'approvedUrl / declinedUrl (повернення клієнта)',
    webhookUrlLabel: 'Webhook URL (сповіщення про платежі)',
    redirectUrlLabel: 'Redirect URL (повернення клієнта)',
    urlsSectionTitlePrefix: 'Посилання для особистого кабінету',
    urlsHintPrefix: 'Заповнювати необов\'язково: магазин передає ці адреси автоматично з кожним платежем. Вкажіть їх у кабінеті',
    urlsHintWfpSuffix: 'WayForPay (розділ «Сповіщення»)',
    urlsHintMonoSuffix: 'Monobank',
    urlsHintLiqpaySuffix: 'LiqPay',
    urlsHintEnd: 'як запасний варіант.',
    wfpDesc: 'Оплата карткою, Apple Pay, Google Pay',
    monoDesc: 'Еквайринг Monobank для бізнесу',
    liqpayDesc: 'Оплата карткою, Apple Pay, Google Pay через LiqPay (ПриватБанк)',
    liqpayPublicKeyHint: 'Публічний ключ з кабінету LiqPay (Налаштування → API)',
    liqpayPrivateKeyHint: 'Приватний ключ з кабінету LiqPay. Зберігається зашифровано.',
    badgeActiveGateway: 'Активний',
    badgeDisabledGateway: 'Вимкнений',
    badgeTestMode: 'Тест',
    toastFillFields: 'Заповніть усі поля перед активацією шлюзу',
    activeSwitchLabel: 'Активний',
    activeSwitchDesc: 'Доступний для приймання оплат',
    testSwitchLabel: 'Тестовий режим',
    testSwitchDesc: 'Дозволити ручну позначку оплати',
    statusEnabled: 'Увімкнено',
    statusDisabledMethod: 'Вимкнено',
    availableAtCheckoutLabel: 'Доступний під час оформлення',
    customerCanChooseDesc: 'Клієнт зможе обрати цей спосіб',
    codHint: 'Оплата під час отримання товару',
    onlineHint: 'Оплата через підключені платіжні шлюзи',
    activeGatewaysPrefix: 'Активні шлюзи:',
    noActiveGatewaysHint: 'Немає активних шлюзів — увімкніть їх на вкладці «Шлюзи».',
    requisitesDesc: 'Оплата на картку або за банківськими реквізитами',
    requisitesTypeLabel: 'Тип реквізитів',
    tabCard: 'Оплата на картку',
    tabRequisites: 'За реквізитами',
    cardNumberLabel: 'Номер картки',
    cardHolderLabel: 'ПІБ отримувача',
    edrpouLabel: 'ЄДРПОУ або РНОКПП',
    recipientNameLabel: 'Назва отримувача',
    ibanLabel: 'Рахунок IBAN',
    toastCardFieldsRequired: 'Вкажіть номер картки і ПІБ отримувача',
    toastRequisitesFieldsRequired: 'Заповніть ЄДРПОУ/РНОКПП, отримувача та IBAN',
    toastMethodEnabledSuffix: 'увімкнено',
    toastMethodDisabledSuffix: 'вимкнено',
    pageOfTemplate: 'Сторінка {page} з {total}',
    backButton: 'Назад',
    forwardButton: 'Вперед',
  },
  promotions: {
    tabAll: 'Усі',
    tabActive: 'Активні',
    tabInactive: 'Неактивні',
    searchPlaceholder: 'Пошук за назвою…',
    emptyTitle: 'Тут поки що нічого немає',
    emptyDesc: 'Створіть першу акцію або промокод, щоб залучати покупців та збільшувати продажі.',
    addButton: 'Додати акцію',
    pageTitle: 'Акції та промокоди',
    pageSubtitle: 'Керування знижками, промокодами та таргетингом',
    noResults: 'За вашим запитом нічого не знайдено.',
    statTotal: 'Усього акцій',
    previewBuyerTitle: 'Як побачить покупець',
    previewBuyerHint: 'Бейдж знижки у картці товару та кошику',
    deleteDialogTitle: 'Видалити акцію?',
    deleteDialogDesc: 'Дію не можна скасувати. Статистику використання також буде видалено.',
    toastActivated: 'Акцію активовано',
    toastDeactivated: 'Акцію вимкнено',
    toastDeleted: 'Акцію видалено',
    toastCodeCopied: 'Промокод скопійовано',
    toastCodeCopyFailed: 'Не вдалося скопіювати промокод',
    targetAll: 'Усі товари',
    targetGroups: 'Обрані групи',
    targetProducts: 'Конкретні позиції',
    noEndDate: 'безстроково',
    usedLabel: 'Використано',
    totalDiscountLabel: 'Сума знижок',
    statusSr: 'Статус акції',
    stateEnded: 'Завершилась',
    stateUsed: 'Ліміт вичерпано',
    statePlanned: 'Ще не почалась',
    actionsAria: 'Дії',
    copyCodeAction: 'Копіювати код',
    formSubtitle: 'Налаштуйте знижку, таргетинг та обмеження',
    backAria: 'Назад',
    formTitleNew: 'Нова акція',
    formTitleEdit: 'Редагувати акцію',
    saveButtonSaving: 'Збереження…',
    saveButtonDefault: 'Зберегти акцію',
    sectionMainInfo: 'Основна інформація',
    typePromoTitle: 'Промокод',
    typePromoDesc: 'Код для покупця',
    typeDiscountTitle: 'Знижка',
    typeDiscountDesc: 'Автоматична',
    nameLabel: 'Назва акції',
    namePlaceholder: 'Наприклад, Весняний розпродаж',
    discountTypeLabel: 'Тип знижки',
    discountTypePercent: 'Відсоток %',
    discountTypeFixed: 'Сума ₴',
    discountValueLabel: 'Розмір знижки',
    promoCodeLabel: 'Промокод',
    generateButton: 'Згенерувати',
    sectionScope: 'Область дії',
    scopeAllTitle: 'На всі товари',
    scopeAllDesc: 'Акція застосовується до всього каталогу',
    scopeGroupsTitle: 'На обрані групи',
    scopeGroupsDesc: 'Тільки товари вказаних груп',
    scopeProductsTitle: 'На конкретні позиції',
    scopeProductsDesc: 'Тільки обрані товари',
    noGroups: 'Немає груп товарів',
    noProducts: 'Немає товарів',
    sectionLimits: 'Обмеження',
    limitUsageTitle: 'Ліміт на кількість використань',
    limitUsagePlaceholder: 'Наприклад, 500',
    limitMinOrderTitle: 'Мінімальна сума замовлення',
    limitMinOrderPlaceholder: 'Наприклад, 1000',
    noStackingTitle: 'Заборонити поєднання з іншими знижками',
    excludeWholesaleTitle: 'Не застосовувати до оптових цін',
    sectionDates: 'Строк дії',
    startDateLabel: 'Дата старту',
    endDateLabel: 'Дата завершення',
    setEndDateLabel: 'Задати дату завершення',
    sectionSummary: 'Резюме акції',
    summaryTypeLabel: 'Тип',
    summaryTypePromo: 'Промокод',
    summaryTypeDiscount: 'Знижка',
    summaryNameLabel: 'Назва',
    summaryDiscountLabel: 'Знижка',
    summaryPromoCodeLabel: 'Промокод',
    summaryScopeLabel: 'Область дії',
    summaryGroupsPrefix: 'Групи',
    summaryProductsPrefix: 'Позиції',
    summaryLimitsLabel: 'Обмеження',
    summaryLimitUsagePrefix: 'ліміт',
    summaryLimitMinOrderPrefix: 'від',
    summaryNoStacking: 'без стекінгу',
    summaryExcludeWholesale: 'без опту',
    summaryNone: 'немає',
    summaryDatesLabel: 'Строки',
    summaryFromNoEnd: 'з {date}, безстроково',
    sectionUsageStats: 'Статистика використання',
    statAppliedCount: 'Застосовано разів',
    statOrdersTotal: 'Сума замовлень',
    statDiscountTotal: 'Сума знижок',
    statsHint: 'Статистика почне заповнюватися після першого застосування акції.',
    toastCreated: 'Акцію створено',
    toastCreateError: 'Не вдалося зберегти акцію',
    toastUpdated: 'Акцію оновлено',
    toastUpdateError: 'Не вдалося оновити акцію',
  },
  statistics: {
    days7: '7 днів',
    days30: '30 днів',
    days90: '90 днів',
    statusNew: 'Новий',
    statusProcessing: 'В обробці',
    statusShipped: 'Відправлено',
    statusDone: 'Виконано',
    statusCancelled: 'Скасовано',
    statusPendingPayment: 'Очікує оплати',
    methodNovaPoshta: 'Нова Пошта',
    methodUkrposhta: 'Укрпошта',
    methodPickup: 'Самовивіз',
    methodCourier: 'Кур\'єр',
    methodCod: 'Накладений платіж',
    methodCard: 'Картка онлайн',
    methodCash: 'Готівка',
    methodBankTransfer: 'Банківський переказ',
    methodRequisites: 'За реквізитами',
    weekdayMon: 'Пн',
    weekdayTue: 'Вт',
    weekdayWed: 'Ср',
    weekdayThu: 'Чт',
    weekdayFri: 'Пт',
    weekdaySat: 'Сб',
    weekdaySun: 'Нд',
    pageTitle: 'Статистика',
    pageSubtitle: 'Трафік, продажі, клієнти та ефективність магазину',
    cardVisitors: 'Унікальні відвідувачі',
    cardPageViews: 'Перегляди сторінок',
    cardProductViews: 'Перегляди товарів',
    cardAddToCart: 'У кошик',
    cardOrders: 'Замовлення',
    cardRevenuePeriod: 'Виручка за період',
    cardRevenueReceived: 'з них отримано: {sum}',
    cardCost: 'Закупівля (собівартість)',
    cardNetProfit: 'Чистий прибуток',
    marginLabel: 'Маржа',
    cardAvgCheck: 'Середній чек',
    avgItemsPerOrderPrefix: 'У середньому',
    avgItemsPerOrderSuffix: 'тов./замовлення',
    cardAbandonedCarts: 'Покинуті кошики',
    potentialPrefix: 'Потенційно',
    chartRevenueProfitTitle: 'Виручка і прибуток за днями',
    seriesRevenue: 'Виручка',
    seriesProfit: 'Прибуток',
    seriesOrders: 'Замовлення',
    funnelTitle: 'Воронка продажів',
    funnelVisitors: 'Унікальні відвідувачі',
    funnelProductViews: 'Перегляди товарів',
    funnelAddToCart: 'Додали в кошик',
    funnelOrders: 'Оформили замовлення',
    funnelPaid: 'Сплачені замовлення',
    funnelFulfilled: 'Відправлені / виконані',
    funnelOfPrevSuffix: 'від попереднього кроку',
    funnelDepthLabel: 'Переглядів товару на відвідувача',
    funnelDepthHint: 'Глибина перегляду, а не конверсія',
    conversionOverallPrefix: 'Загальна конверсія відвідувача в сплачене замовлення',
    conversionCartPrefix: 'Конверсія кошика в замовлення',
    statsApproximateNote:
      'Орієнтовно: трафік, воронка та конверсія рахуються з подій браузера і не є перевіреними даними.',
    orderStatusesTitle: 'Статуси замовлень',
    noOrdersPeriod: 'Немає замовлень за період',
    topProductsTitle: 'Топ товарів за період',
    unitsSoldSuffix: 'шт · прибуток',
    profitSuffix: 'прибуток',
    noSalesPeriod: 'Немає продажів за обраний період',
    categorySalesTitle: 'Продажі за категоріями',
    noDataPeriod: 'Немає даних за обраний період',
    weekdayOrdersTitle: 'Замовлення за днями тижня',
    customersTitle: 'Клієнти',
    uniqueLabel: 'Унікальних',
    newLabel: 'Нових',
    returningLabel: 'Повторні покупці',
    topCustomersTitle: 'Топ покупців',
    ordersShortSuffix: 'зам.',
    noData: 'Немає даних',
    deliveryMethodsTitle: 'Способи доставки',
    paymentMethodsTitle: 'Способи оплати',
    trafficDynamicsTitle: 'Динаміка переглядів і замовлень',
    seriesViews: 'Перегляди',
    seriesVisitors: 'Відвідувачі',
    topPagesTitle: 'Популярні сторінки',
    trafficSourcesTitle: 'Джерела трафіку',
    directTraffic: 'Прямі заходи',
    methodUnspecified: 'Не вказано',
    visitorsDetailTitle: 'Хто заходить: люди і боти',
    humansLabel: 'Люди',
    botsLabel: 'Боти',
    visitorsLabel: 'Відвідувачі',
    pageViewsShort: 'Перегляди',
    topBotsTitle: 'Найактивніші боти',
    geoTitle: 'Географія відвідувачів',
    geoHumansHint: 'Тільки люди, без ботів',
    geoCountries: 'Країни',
    geoRegions: 'Області',
    geoCities: 'Міста',
    geoUnknown: 'Невідомо',
    geoUnknownHint: 'події, записані до ввімкнення гео',
    days1: 'Сьогодні',
    trafficAll: 'Весь трафік',
    trafficHumans: 'Тільки люди',
    exportCsv: 'Скачати CSV',
    resetButton: 'Скинути статистику',
    resetArmText: 'Скинути весь зібраний трафік? Замовлення, виручка і клієнти залишаться.',
    resetConfirmButton: 'Так, скинути',
    resetCancelButton: 'Скасувати',
    resetWorking: 'Скидання…',
    resetDone: 'Статистику трафіку скинуто: {events} подій, {geo} записів гео, {products} лічильників товарів обнулено.',
    resetFailed: 'Не вдалося скинути статистику',
    resetDismiss: 'Сховати',
    resetClearsNote: 'Скидання видаляє події трафіку, гео-кеш і лічильники переглядів товарів. Замовлення, виручка, прибуток і клієнти НЕ видаляються.',
    profitUnknownNote: 'Прибуток пораховано без {count} поз. без збереженої собівартості',
    qualityNote: 'Як рахуються цифри: період — календарні дні за Києвом (Europe/Kyiv), однакові для всіх блоків. Трафік — події, надіслані браузером покупця (без JS трафік не фіксується); боти відокремлені за User-Agent, а перемикач «Тільки люди» прибирає їх з усіх блоків трафіку. Трафік старше 90 днів автоматично видаляється, тому порівняння з попереднім періодом для 90 днів не показується. Прибуток рахується тільки за позиціями зі збереженою собівартістю на момент замовлення.',
  },
  analytics: {
    pageTitle: 'Кампанії та ROAS',
    pageSubtitle: 'Атрибуція замовлень за UTM-мітками (last-touch) і воронка чекаута',
    fromLabel: 'З дати',
    toLabel: 'По дату',
    applyButton: 'Застосувати',
    roasTitle: 'Кампанії → замовлення → ROAS',
    roasHint:
      'Виручка — лише отримані гроші: оплачені замовлення та виконані з післяплатою. Витрати вводяться вручну за вибраний період і рівномірно діляться на його дні.',
    colSource: 'Джерело',
    colMedium: 'Канал',
    colCampaign: 'Кампанія',
    colOrders: 'Замовлення',
    colRevenue: 'Виручка',
    colSpend: 'Витрати, ₴',
    colRoas: 'ROAS',
    totalRow: 'Разом',
    noSpend: '—',
    saveSpendButton: 'Зберегти витрати',
    spendSaved: 'Витрати збережено',
    spendSaveError: 'Не вдалося зберегти витрати',
    spendPlaceholder: '0.00',
    emptyReport: 'За цей період замовлень з UTM-мітками немає',
    funnelTitle: 'Воронка чекаута',
    funnelSubtitle: 'Тільки вимірювані кроки — за подіями аналітики та замовленнями',
    funnelLimitation:
      'Чекаут — одна сторінка (/checkout): кроки «контакти», «доставка» та «оплата» не мають окремих подій аналітики, тому їх конверсія не вимірюється. Нижче — кроки, для яких дані реально існують.',
    untrackedHint: 'Немає даних: крок не трекається',
    stepCarts: 'Кошик',
    stepCheckoutVisits: 'Сторінка чекаута',
    stepOrders: 'Замовлення створено',
    stepPaid: 'Оплачено',
    stepFulfilled: 'Виконано',
    untrackedContacts: 'Контакти',
    untrackedDelivery: 'Доставка',
    untrackedPayment: 'Оплата',
    conversionFromPrev: 'конверсія з попереднього кроку',
    dropOff: 'втрачено',
    noData: 'Немає даних',
  },
  import: {
    pageTitle: 'Імпорт товарів',
    pageSubtitle: 'Завантажте CSV або XML файл із товарами. Підтримуються колонки: name_ru, name_uk, sku, price, old_price, quantity, description_ru, description_uk, unit — або ті самі дані з російськими заголовками з кнопки «Експорт» на сторінці товарів (Назва (рос), Артикул, Ціна, Залишок тощо). Роздільник ("," або ";") визначається автоматично. Товари з указаним артикулом (sku), який вже є в каталозі, будуть оновлені (ціна/залишок/назва/опис), а не задубльовані — товари без артикулу завжди створюються заново.',
    uploadCardTitle: 'Завантаження файлу',
    uploadCardDescription: 'CSV із заголовками (Артикул, Назва, Ціна, Кількість) або XML / YML з елементами product / item / offer',
    chooseFileButton: 'Обрати файл',
    rowsBadgeTemplate: '{n} товарів',
    colName: 'Назва (RU)',
    colSku: 'Артикул',
    colPrice: 'Ціна',
    colQty: 'К-сть',
    showingFirstTemplate: 'Показані перші {shown} з {total} рядків',
    importButtonTemplate: 'Імпортувати {n} товарів',
    historyCardTitle: 'Історія імпорту',
    tableFile: 'Файл',
    tableType: 'Тип',
    tableStatus: 'Статус',
    tableTotal: 'Всього',
    tableSuccess: 'Успішно',
    tableFailed: 'Помилок',
    tableDate: 'Дата',
    noImportsYet: 'Імпортів ще не було',
    logShow: 'Показати журнал',
    logHide: 'Сховати журнал',
    logTitle: 'Журнал імпорту',
    statusCompleted: 'Завершено',
    statusProcessing: 'Обробка',
    statusFailed: 'Помилка',
    statusPending: 'Очікування',
    promCardTitle: 'Імпорт з Prom.ua',
    promCardDescription: 'Вставте посилання на сторінку магазину на Prom.ua — всі товари, фото, описи та категорії будуть імпортовані у ваш каталог. Товари з артикулом, що вже існує, оновляться, а не задубляться.',
    promUrlPlaceholder: 'https://prom.ua/example.html',
    promStartButton: 'Почати імпорт',
    promContinueButton: 'Продовжити',
    promUnfinishedTitle: 'Незавершені імпорти з Prom.ua',
    promProcessedOfTotalTemplate: '{processed} з {total} товарів',
    promImportingSuffix: ' — триває імпорт, не закривайте сторінку',
    promDoneSuffix: ' — готово',
    promCompleteToast: 'Імпорт з Prom.ua завершено',
    errorParsingFile: 'Не вдалося розпізнати товари у файлі. Перевірте формат.',
    errorGeneric: 'Помилка імпорту',
    errorStart: 'Не вдалося почати імпорт',
    promFoundTemplate: 'Знайдено {total} товарів, починаю імпорт',
    promFoundCappedTemplate: 'Знайдено {shopTotal} товарів, будуть імпортовані перші {total}',
    importedResultTemplate: 'Імпортовано: {imported}, помилок: {failed}',
    deleteConfirm: 'Видалити цей запис з історії імпорту?',
    deleteSuccess: 'Запис видалено',
    deleteTitle: 'Видалити запис',
    skipExistingLabel: 'Пропускати товари, які вже є в каталозі (швидше)',
    rozetkaCardTitle: 'Імпорт з Rozetka',
    rozetkaCardDescription: 'Вставте посилання на сторінку товарів продавця на Rozetka (rozetka.com.ua/ua/seller/…/goods/) — товари, фото, описи, ціни та наявність будуть імпортовані у ваш каталог. Товари, які вже імпортувалися, оновляться, а не задублюються.',
    rozetkaUrlPlaceholder: 'https://rozetka.com.ua/ua/seller/example/goods/',
    rozetkaUnfinishedTitle: 'Незавершені імпорти з Rozetka',
    rozetkaCompleteToast: 'Імпорт з Rozetka завершено',
  },
  feedback: {
    pageTitle: 'Відгуки та запитання',
    pageSubtitle: 'Модерація зворотного зв\'язку щодо товарів',
    statReviews: 'Відгуки',
    statPending: 'На модерації',
    statQuestions: 'Запитання',
    statUnanswered: 'Без відповіді',
    tabReviews: 'Відгуки',
    tabQuestions: 'Запитання',
    filterAllTemplate: 'Всі ({n})',
    filterPendingReviewsTemplate: 'На модерації ({n})',
    filterApprovedTemplate: 'Схвалені ({n})',
    filterRejectedTemplate: 'Відхилені ({n})',
    filterUnansweredTemplate: 'Без відповіді ({n})',
    filterAnsweredTemplate: 'Відповідені ({n})',
    verifiedPurchase: 'Перевірена покупка',
    removePhotoAria: 'Прибрати фото',
    approveButton: 'Схвалити',
    rejectButton: 'Відхилити',
    deleteAria: 'Видалити',
    aboutProductPrefix: 'про товар:',
    helpfulSuffix: 'корисно',
    storeReplyLabel: 'Відповідь магазину',
    replyPlaceholder: 'Відповісти на відгук...',
    replyButton: 'Відповісти',
    answerPlaceholder: 'Написати відповідь...',
    noReviews: 'Відгуків немає',
    noQuestions: 'Запитань немає',
    deleteReviewTitle: 'Видалити відгук?',
    deleteReviewDescription: 'Відгук буде видалено безповоротно.',
    deleteQuestionTitle: 'Видалити запитання?',
    deleteQuestionDescription: 'Запитання буде видалено безповоротно.',
    statusApproved: 'Схвалено',
    statusRejected: 'Відхилено',
    statusAnswered: 'Відповідь надано',
    statusPending: 'На модерації',
    ratingAriaTemplate: 'Оцінка {value} з 5',
    pageOfTemplate: 'Сторінка {page} з {total}',
    backButton: 'Назад',
    forwardButton: 'Вперед',
    toastReviewApproved: 'Відгук схвалено',
    toastReviewRejected: 'Відгук відхилено',
    toastReviewPending: 'Повернено на модерацію',
    toastReplySaved: 'Відповідь збережено',
    replyEditButton: 'Змінити',
    replyRemoveButton: 'Прибрати відповідь',
    toastReplyRemoved: 'Відповідь прибрано',
    toastReviewDeleted: 'Відгук видалено',
    toastEnterAnswer: 'Введіть відповідь',
    toastAnswerPublished: 'Відповідь опубліковано',
    toastQuestionDeleted: 'Запитання видалено',
    toastGenericError: 'Помилка',
  },
  logs: {
    pageTitle: 'Логи',
    pageSubtitle: 'Журнал дій в адмін-центрі: входи, зміни товарів, замовлень і налаштувань',
    searchPlaceholder: 'Пошук за користувачем, email, деталями…',
    sectionPlaceholder: 'Розділ',
    allSections: 'Всі розділи',
    actionPlaceholder: 'Дія',
    allActions: 'Всі дії',
    refreshAria: 'Оновити',
    clearAria: 'Очистити логи',
    clearTitle: 'Очистити журнал?',
    clearDescription: 'Будуть видалені записи старші за 90 днів. Свіжі записи залишаться.',
    clearButton: 'Очистити',
    colDate: 'Дата',
    colUser: 'Користувач',
    colAction: 'Дія',
    colSection: 'Розділ',
    colDetails: 'Деталі',
    colIp: 'IP',
    noRecords: 'Записів поки немає. Дії адміністраторів будуть з\'являтись тут.',
    pageOfTotalTemplate: 'Стр. {page} з {total} · всього {count}',
    backButton: 'Назад',
    forwardButton: 'Вперед',
    actionLogin: 'Вхід',
    actionCreate: 'Створення',
    actionUpdate: 'Зміна',
    actionDelete: 'Видалення',
    actionToggle: 'Увімк/вимк',
    actionSettings: 'Налаштування',
    actionSecurity: 'Безпека',
    entityAuth: 'Авторизація',
    entityProduct: 'Товар',
    entityOrder: 'Замовлення',
    entityUser: 'Користувач',
    entitySettings: 'Налаштування',
    entityModalAd: 'Реклама',
    entityPromotion: 'Акція',
    entityCategory: 'Категорія',
    entityLogs: 'Логи',
    entityRole: 'Роль',
    entityPayment: 'Оплати',
    entityDelivery: 'Доставка',
    entityArticle: 'Статті',
    entityPage: 'Сторінки',
    entityGroup: 'Групи товарів',
    entityCustomer: 'Клієнти',
    entityReview: 'Відгуки',
    entityMedia: 'Медіа',
    entitySystem: 'Система',
    entityCart: 'Покинуті кошики',
    entityReport: 'Звіт',
    entityDesign: 'Конструктор',
    entityIpBan: 'Чорний список IP',
    entityIpBanSettings: 'Захист від атак',
  },
  cron: {
    pageTitle: 'Cron-завдання',
    pageSubtitle: 'Фонові завдання движка: увімкнення, вимкнення і ручний запуск',
    colJob: 'Завдання',
    colSchedule: 'Розклад',
    colLastRun: 'Останній запуск',
    colStatus: 'Статус',
    colEnabled: 'Увімкнено',
    colActions: 'Дії',
    runNow: 'Запустити зараз',
    running: 'Виконується…',
    neverRun: 'Ще не запускалось',
    statusOk: 'OK',
    statusError: 'Помилка',
    statusDisabled: 'Вимкнено',
    everyDay: 'Щодня',
    everyHour: 'Щогодини',
    everyMinutes: 'Кожні {n} хв',
    enabledLabel: 'Увімкнено',
    disabledLabel: 'Вимкнено',
    runNowTitle: 'Запустити завдання вручну?',
    runNowConfirm: 'Запустити',
    stillRunning: 'Завдання ще виконується. Результат з’явиться в таблиці після оновлення сторінки.',
    toggleError: 'Не вдалося змінити стан',
    promManagedNote: 'Керується в',
    promManagedLink: 'Налаштування → Prom.ua',
    deliverySyncName: 'Синхронізація доставки',
    deliverySyncDesc: 'Оновлення статусів Нова Пошта для активних замовлень',
    notificationRetryName: 'Повтор сповіщень',
    notificationRetryDesc: 'Повторна відправка сповіщень про замовлення, що не дійшли',
    analyticsRetentionName: 'Очищення аналітики',
    analyticsRetentionDesc: 'Видалення старої аналітики, покинутих кошиків (180 днів), журналу дій (рік), подій оплат (3 роки) і прострочених сесій',
    expirePendingName: 'Прострочені замовлення',
    expirePendingDesc: 'Скасування неоплачених замовлень із вичерпаним терміном',
    anomalyAlertName: 'Алерти аномалій',
    anomalyAlertDesc: 'Перевірка аномалій у продажах і сповіщення',
    dbBackupName: 'Бекап бази даних',
    dbBackupDesc: 'Щоденне резервне копіювання PostgreSQL',
    designPlansName: 'Оформлення за розкладом',
    designPlansDesc: 'Публікує заплановане в конструкторі оформлення без останнього дня і прибирає плани, що завершилися',
    botReportName: 'Щоденний підсумок у Telegram',
    botReportDesc: 'Надсилає співробітникам, які підключили бота, підсумок дня в обраний ними час',
    demoCleanupName: 'Видалення демо-даних',
    demoCleanupDesc: 'Коли в магазині є свої товари, видаляє незмінені демо-товари, порожні демо-категорії та картинки, які ніде не використовуються',
    remindersName: 'Листи та нагадування',
    remindersDesc: 'Листи «товар знову в наявності», покинуті кошики, прохання про відгук і повідомлення про низькі залишки в Telegram. Що саме надсилати — у Налаштування → Сповіщення',
    backupsTitle: 'Резервні копії бази',
    backupsHint: 'Копії на цьому сервері. Старші за 10 днів видаляються автоматично.',
    backupsEmpty: 'Копій, створених цим завданням, на сервері немає. Копії системного таймера VPS тут не показуються.',
  },
  errorLogs: {
    pageTitle: 'Логи помилок движка',
    pageSubtitle: 'Збої у фонових завданнях, оплаті, доставці та інтеграціях',
    colTime: 'Час',
    colTag: 'Тег',
    colMessage: 'Тип',
    colCount: 'Разів',
    colLastSeen: 'Востаннє',
    colActions: 'Дії',
    noRecords: 'Помилок не зафіксовано',
    showResolved: 'Показати вирішені',
    hideResolved: 'Приховати вирішені',
    filterByTag: 'Фільтр за тегом',
    allTags: 'Усі теги',
    markResolved: 'Позначити вирішеною',
    markUnresolved: 'Повернути в роботу',
    clearResolved: 'Очистити вирішені',
    clearResolvedConfirm: 'Видалити всі вирішені записи?',
    clearedTemplate: 'Видалено: {n}',
    contextTitle: 'Контекст',
    resolvedBadge: 'Вирішено',
    unresolvedBadge: 'Активна',
  },
  guides: {
    pageTitle: 'Інструкції',
    pageSubtitle: 'Покрокові гайди з налаштування та керування магазином через адмін-центр',
    searchPlaceholder: 'Пошук за інструкціями',
    tocAriaLabel: 'Зміст інструкцій',
    nothingFound: 'Нічого не знайдено',
    openSection: 'Відкрити розділ',
    noResultsPrefix: 'За запитом ',
    noResultsSuffix: ' нічого не знайдено. Спробуйте інше слово.',
  },
  abandonedCarts: {
    pageTitle: 'Покинуті кошики',
    pageSubtitle: 'Відвідувачі, які почали оформлення, але не завершили замовлення',
    refreshButton: 'Оновити',
    statOpen: 'Відкриті',
    statReminded: 'З нагадуванням',
    statRecovered: 'Повернулись і купили',
    statPotentialRevenue: 'Потенційний дохід',
    filterActive: 'Активні',
    filterRecovered: 'Відновлені',
    filterAll: 'Всі',
    emptyActive: 'Активних покинутих кошиків немає. Кошик потрапляє сюди, коли відвідувач ввів контакти на оформленні, але не завершив замовлення протягом 30 хвилин.',
    emptyGeneric: 'Список порожній',
    noName: 'Без імені',
    orderNumberPrefix: 'замовлення №',
    remindedAtPrefix: 'нагадування:',
    hideButton: 'Приховати',
    remindButton: 'Нагадати листом',
    remindNoEmailTitle: 'Немає email — зв\'яжіться телефоном',
    statusOpen: 'Не завершено',
    statusReminded: 'Нагадали',
    statusRecovered: 'Купив',
    itemQtyTemplate: '{qty} шт. × {price}',
    toastReminderSent: 'Нагадування надіслано',
    errorNotFound: 'Кошик не знайдено',
    errorClosed: 'Кошик уже закрито: замовлення оформлено або кошик приховано',
    errorNoEmail: 'У покупця немає email — зв’яжіться по телефону',
    errorSmtp: 'SMTP не налаштований — лист не пішов, налаштуйте Email у налаштуваннях',
    errorSend: 'Лист не надіслано: поштовий сервер відхилив його. Перевірте Email у налаштуваннях',
    timeMinutesAgo: '{n} хв тому',
    timeHoursAgo: '{n} год тому',
    timeDaysAgo: '{n} дн тому',
  },
  notFound: {
    errorLabel: 'Помилка 404',
    title: 'Запис не знайдено',
    description: 'Такої сторінки або запису немає — можливо, її було видалено або посилання застаріло.',
    goToAdmin: 'До адмін-центру',
  },
  accessDenied: {
    errorLabel: 'Помилка 403',
    title: 'Доступ заборонено',
    reasonWithSection: 'Ваша роль не має доступу до розділу «{section}».',
    reasonGeneric: 'Ваша роль не має доступу до цього розділу.',
    contactHint:
      'Якщо доступ потрібен для роботи — зверніться до адміністратора магазину, щоб він видав дозвіл у розділі «Користувачі».',
    goToAdmin: 'До адмін-центру',
    goToSite: 'На сайт',
  },
  bestsellers: {
    title: 'Топ продажів',
    subtitle: 'Рейтинг товарів за продажами. Позначайте хіти для вітрини магазину.',
    statRankedItems: 'Позицій у рейтингу',
    statUnitsSold: 'Продано одиниць',
    statRevenue: 'Виручка',
    colRank: '#',
    colProduct: 'Товар',
    colUnitsSold: 'Продано',
    colOrders: 'Замовлень',
    colRevenue: 'Виручка',
    colTop: 'Топ продажів',
    topAria: 'Топ продажів',
    empty: 'Поки немає продажів для формування рейтингу',
    toastAdded: 'Додано в топ продажів',
    toastRemoved: 'Прибрано з топу',
    toastNoProduct: "Товар не пов'язаний з каталогом",
  },
  chat: {
    title: 'Онлайн-чат',
    subtitle: 'Повідомлення з вітрини. Відповідати можна тут або з Telegram.',
    empty: 'Поки що ніхто не писав',
    choose: 'Оберіть діалог',
    visitor: 'Відвідувач',
    online: 'на сайті',
    offline: 'не на сайті',
    closed: 'завершено',
    back: 'До списку',
    finish: 'Завершити',
    remove: 'Видалити',
    removeTitle: 'Видалити діалог?',
    removeText: 'Переписку буде видалено назавжди.',
    reply: 'Ваша відповідь',
    send: 'Надіслати',
    newMessage: 'Нове повідомлення в чаті',
    open: 'Відкрити чат',
  },
  attention: {
    title: 'Потребує уваги',
    subtitle: 'Замовлення, з якими треба щось зробити. Зникають зі списку самі, коли проблему вирішено.',
    empty: 'Усе гаразд, проблемних замовлень немає.',
    more: '…та ще {n}',
    kinds: {
      paidCancelled: { title: 'Скасовано, але гроші отримано', hint: 'Поверніть гроші покупцю або відновіть замовлення.' },
      wrongAmount: { title: 'Оплата не збіглася із сумою', hint: 'Шлюз повідомив іншу суму або валюту. Перевірте платіж у кабінеті шлюзу.' },
      refundStuck: { title: 'Повернення не завершено', hint: 'Шлюз не підтвердив повернення понад годину. Перевірте його статус у замовленні.' },
      receiptFailed: { title: 'Не пробито чек', hint: 'Відкрийте замовлення й повторіть чек Checkbox.' },
      parcelReturning: { title: 'Посилка повертається', hint: 'Покупець не забрав. Коли посилка буде у вас, скасуйте замовлення — товар повернеться на склад.' },
      notStarted: { title: 'Нові замовлення старші за добу', hint: 'Їх ще ніхто не взяв у роботу.' },
      noTtn: { title: 'Немає ТТН понад 3 дні', hint: 'Замовлення прийнято, але не відправлено.' },
      stuckInTransit: { title: 'У дорозі понад 7 днів', hint: 'Статус не змінювався тиждень. Перевірте посилку й нагадайте покупцю.' },
      unpaidRequisites: { title: 'Чекають оплати за реквізитами', hint: 'Понад 3 дні без оплати. Зателефонуйте покупцю або скасуйте.' },
      letterFailed: { title: 'Не доставлено сповіщення', hint: 'Лист або повідомлення не відправилося після 5 спроб. Зв’яжіться з покупцем самостійно.' },
    },
  },
  dashboard: {
    welcome: 'Ласкаво просимо, {name}',
    subtitle: 'Зведення по вашому магазину',
    statOrdersTotal: 'Замовлень всього',
    statOrdersActive: 'Активні замовлення',
    statRevenue: 'Виручка (оплачено)',
    statViews: 'Перегляди (30 дн.)',
    recentOrdersTitle: 'Останні замовлення',
    allOrders: 'Усі замовлення',
    noOrders: 'Замовлень поки немає',
    noName: 'Без імені',
    unitsSuffix: 'шт.',
    funnelTitle: 'Воронка (30 днів)',
    funnelPageViews: 'Перегляди сторінок',
    funnelProductViews: 'Перегляди товарів',
    funnelAddToCart: 'Додавання в кошик',
    funnelOrders: 'Замовлення',
    conversionRate: 'Конверсія в замовлення',
    lowStockTitle: 'Закінчуються на складі',
    toProducts: 'До товарів',
    skuLabel: 'Артикул',
    outOfStock: 'Немає в наявності',
    remainingPrefix: 'Залишилось',
    backupKeyWarningTitle: 'Немає ключа шифрування резервних копій',
    backupKeyWarningBody: 'Змінна BACKUP_ENCRYPTION_KEY не задана — нічні резервні копії бази не створюються. Згенеруйте ключ командою openssl rand -base64 32, задайте його в оточенні застосунку та перезапустіть застосунок. Докладніше — docs/db-backup.md.',
    queueNew: 'Нові',
    queueUnpaid: 'Не оплачені',
    queueMissingTtn: 'Без ТТН',
    queueOverdue: 'Давно в дорозі',
    queueReviews: 'Відгуки',
    attention: 'Потребує уваги',
    loadError: 'Не вдалося завантажити дані дашборда. Спробуйте ще раз.',
    tryAgain: 'Спробувати ще раз',
    onboardingTitle: 'Запуск магазину',
    demoTitle: 'Демо-каталог',
    demoHint: 'Завантажте демонстраційні товари, щоб побачити вітрину, чекаут і фіди в роботі. Видаляються однією кнопкою.',
    demoLoadedHint: 'Демо-товари завантажено. Коли додасте свій товар, вони разом із картинками видаляться самі протягом години. Змінені вами залишаться.',
    demoLoad: 'Завантажити демо',
    demoRemove: 'Видалити демо',
    demoRemoveConfirm: 'Буде видалено назавжди демо-товарів: {{count}}. Ваші власні товари не зміняться.',
    onboardingSubtitle: 'Кілька кроків, щоб магазин був готовий до продажів',
    onboardingPayment: 'Підключіть оплату (WayForPay або Monobank)',
    onboardingDelivery: 'Налаштуйте доставку (Нова Пошта)',
    onboardingProducts: 'Додайте товари',
    onboardingContacts: 'Заповніть контакти магазину',
    onboardingDone: 'Готово',
  },
  pages: {
    title: 'Сторінки',
    subtitle: 'Інформаційні сторінки магазину',
    createPage: 'Створити сторінку',
    tabAll: 'Усі',
    tabPublished: 'Опубліковані',
    tabDraft: 'Чернетки',
    searchPlaceholder: 'Пошук за заголовком...',
    colTitle: 'Заголовок',
    colUrl: 'URL',
    colStatus: 'Статус',
    colInMenu: 'У меню',
    empty: 'Сторінок поки немає',
    yes: 'Так',
    published: 'Опубліковано',
    draft: 'Чернетка',
    actionsAria: 'Дії',
    edit: 'Редагувати',
    unpublish: 'Зняти з публікації',
    publish: 'Опублікувати',
    delete: 'Видалити',
    pageOf: 'Сторінка {page} з {total}',
    back: 'Назад',
    next: 'Далі',
    deleteTitle: 'Видалити сторінку?',
    deleteDescription: 'Сторінка «{title}» буде видалена безповоротно.',
    cancel: 'Скасувати',
    toastUnpublished: 'Сторінку знято з публікації',
    toastPublished: 'Сторінку опубліковано',
    toastDeleted: 'Сторінку видалено',
    dialogTitleEdit: 'Редагування сторінки',
    dialogTitleCreate: 'Нова сторінка',
    dialogDescription: 'Заповніть вміст і налаштування відображення.',
    tabContent: 'Вміст',
    tabSettings: 'Налаштування',
    tabSeo: 'SEO',
    titleUk: 'Заголовок (Укр)',
    titleRu: 'Заголовок (Рус)',
    titleUkPlaceholder: 'Наприклад: Про компанію',
    titleRuPlaceholder: 'Наприклад: О компании',
    slugLabel: 'URL (slug)',
    langUk: 'Українська',
    langRu: 'Русский',
    excerptUk: 'Короткий опис (Укр)',
    excerptRu: 'Короткий опис (Рус)',
    excerptPlaceholder: 'Короткий анонс сторінки',
    contentUk: 'Вміст, Укр (HTML)',
    contentRu: 'Вміст, Рус (HTML)',
    contentPlaceholder: '<h2>Заголовок</h2><p>Текст...</p>',
    templateLabel: 'Шаблон',
    templateDefault: 'Звичайна сторінка',
    templateContacts: 'Контакти',
    templateFaq: 'Питання-відповідь (FAQ)',
    templateLanding: 'Лендинг',
    publishLabel: 'Опублікувати',
    publishHint: 'Сторінка буде видима на сайті',
    showInMenuLabel: 'Показувати в меню',
    showInMenuHint: 'Додати посилання в навігацію',
    showInFooterLabel: 'Показувати у футері',
    showInFooterHint: 'Посилання у блоці «Покупцю»',
    menuTitleLabel: 'Назва в меню',
    sortOrderLabel: 'Порядок',
    metaTitleLabel: 'Meta Title',
    metaTitlePlaceholder: 'Заголовок для пошукових систем',
    metaDescLabel: 'Meta Description',
    metaDescPlaceholder: 'Опис для сніпета в пошуку',
    save: 'Зберегти',
    saving: 'Збереження...',
    create: 'Створити',
    toastTitleRequired: 'Введіть заголовок сторінки',
    toastUpdated: 'Сторінку оновлено',
    toastCreated: 'Сторінку створено',
    toastSaveError: 'Помилка збереження',
  },
  users: {
    title: 'Користувачі та ролі',
    subtitle: 'Керування доступом співробітників до розділів адмін-центру',
    tabUsers: 'Користувачі',
    tabRoles: 'Ролі',
    addUser: 'Додати користувача',
    newUserTitle: 'Новий користувач',
    nameLabel: "Ім'я",
    emailLabel: 'Email',
    passwordLabel: 'Пароль',
    roleLabel: 'Роль',
    create: 'Створити',
    toastUserCreated: 'Користувача створено',
    genericError: 'Помилка',
    colUser: 'Користувач',
    colRole: 'Роль',
    colStatus: 'Статус',
    colActions: 'Дії',
    youSuffix: '(ви)',
    toastRoleUpdated: 'Роль оновлено',
    active: 'Активний',
    disabled: 'Відключений',
    deleteUserConfirm: 'Видалити користувача {name}?',
    toastUserDeleted: 'Користувача видалено',
    createRole: 'Створити роль',
    systemRole: 'Системна',
    customRole: 'Користувацька',
    accessCountLabel: 'Доступів:',
    allSections: 'всі розділи',
    edit: 'Змінити',
    deleteRoleConfirm: 'Видалити роль {name}?',
    toastRoleDeleted: 'Роль видалено',
    dialogTitleEdit: 'Редагування ролі',
    dialogTitleCreate: 'Нова роль',
    codeLabel: 'Код',
    descriptionLabel: 'Опис',
    adminRoleHint: 'Роль адміністратора завжди має повний доступ до всіх розділів.',
    sectionAccessLabel: 'Доступ до розділів',
    cancel: 'Скасувати',
    save: 'Зберегти',
    toastRoleSaved: 'Роль збережено',
    searchPlaceholder: 'Пошук за іменем або email',
    emptyUsers: 'Користувачів ще немає',
    emptyRoles: 'Ролей ще немає',
    accessNone: 'Немає',
    accessRead: 'Читання',
    accessWrite: 'Запис',
    passwordHint: 'Мінімум 8 символів',
    usersCount: 'користувачів',
    rolesCount: 'ролей',
    adminAlreadyExists: 'Адміністратор уже існує',
    createFailed: 'Помилка створення',
    insufficientRights: 'Недостатньо прав',
    twoFactorRequired: 'Потрібен код 2FA',
    cannotDemoteSelf: 'Не можна позбавити самого себе прав адміністратора',
    cannotDeactivateSelf: 'Не можна деактивувати самого себе',
    cannotDeleteSelf: 'Не можна видалити самого себе',
    userNotFound: 'Користувача не знайдено',
    deleteFailed: 'Не вдалося видалити користувача. Спробуйте ще раз.',
    roleSaveFailed: 'Помилка збереження ролі',
    roleNameRequired: 'Вкажіть назву ролі',
    roleCodeTaken: 'Роль із таким кодом уже є',
    cannotDeleteSystemRole: 'Системну роль не можна видалити',
    roleInUse: 'Роль призначена користувачам',
    unknownRole: 'Невідома роль',
  },
  articles: {
    title: 'Статті та блог',
    subtitle: 'Публікації магазину',
    newArticle: 'Нова стаття',
    tabAll: 'Усі',
    tabPublished: 'Опубліковані',
    tabDraft: 'Чернетки',
    categoryPlaceholder: 'Категорія',
    allCategories: 'Усі категорії',
    searchPlaceholder: 'Пошук статей...',
    empty: 'Статей поки немає',
    published: 'Опубліковано',
    draft: 'Чернетка',
    featuredBadge: 'Топ',
    actionsAria: 'Дії',
    edit: 'Редагувати',
    unpublish: 'Зняти з публікації',
    publish: 'Опублікувати',
    featuredAdd: 'У топ',
    featuredRemove: 'Прибрати з топу',
    delete: 'Видалити',
    minutesSuffix: 'хв',
    pageOf: 'Сторінка {page} з {total}',
    back: 'Назад',
    next: 'Далі',
    deleteTitle: 'Видалити статтю?',
    deleteDescription: 'Стаття «{title}» буде видалена безповоротно.',
    cancel: 'Скасувати',
    toastUnpublished: 'Знято з публікації',
    toastPublished: 'Опубліковано',
    toastFeaturedAdded: 'Додано в рекомендовані',
    toastFeaturedRemoved: 'Прибрано з рекомендованих',
    toastDeleted: 'Статтю видалено',
    dialogTitleEdit: 'Редагування статті',
    dialogTitleCreate: 'Нова стаття',
    dialogDescription: 'Напишіть матеріал і налаштуйте публікацію.',
    tabContent: 'Вміст',
    tabSettings: 'Налаштування',
    tabSeo: 'SEO',
    titleLabel: 'Заголовок (UK)',
    titlePlaceholder: 'Заголовок статті',
    titleRuLabel: 'Заголовок (RU)',
    titleRuPlaceholder: 'Заголовок російською',
    slugLabel: 'URL (slug)',
    excerptLabel: 'Короткий опис (UK)',
    excerptPlaceholder: 'Анонс статті для картки і списків',
    excerptRuLabel: 'Короткий опис (RU)',
    excerptRuPlaceholder: 'Анонс російською',
    contentLabel: 'Вміст (HTML, UK)',
    contentPlaceholder: '<p>Текст статті...</p>',
    contentRuLabel: 'Вміст (HTML, RU)',
    contentRuPlaceholder: '<p>Текст статті російською...</p>',
    categoryLabel: 'Категорія',
    noCategory: 'Без категорії',
    authorLabel: 'Автор',
    coverLabel: 'Посилання на обкладинку',
    readingMinutesLabel: 'Час читання (хв)',
    tagsLabel: 'Теги',
    tagsPlaceholder: 'Додати тег і Enter',
    addTag: 'Додати',
    removeTagAria: 'Видалити тег',
    publishLabel: 'Опублікувати',
    publishHint: 'Стаття буде видима на сайті',
    featuredLabel: 'Рекомендована',
    featuredHint: 'Показувати в блоці «Топ»',
    metaTitleLabel: 'Meta Title',
    metaDescLabel: 'Meta Description',
    save: 'Зберегти',
    saving: 'Збереження...',
    create: 'Створити',
    toastTitleRequired: 'Введіть заголовок статті',
    toastUpdated: 'Статтю оновлено',
    toastCreated: 'Статтю створено',
    toastSaveError: 'Помилка збереження',
  },
  festive: {
    title: 'Свята і сезони',
    subtitle: 'Прикраси вітрини та ігри з призами. Вмикаються самі за календарем або вручну',
    open: 'Свята та ігри',
    effects: 'Святкові ефекти',
    effectsHint: 'Сніг, листя, пелюстки та гірлянди поверх сторінок магазину. На оформленні замовлення й в особистому кабінеті їх немає. Покупець може вимкнути їх унизу сайту',
    effectsOn: 'Показувати ефекти',
    effectsOnHint: 'Вимикає всі прикраси одразу',
    mode: 'Що показувати',
    modeAuto: 'За календарем',
    modeAlways: 'Завжди:',
    amount: 'Скільки',
    amountLight: 'Мало',
    amountNormal: 'Середньо',
    amountRich: 'Багато',
    onPhone: 'Показувати на телефоні',
    onPhoneHint: 'На телефоні прикрас удвічі менше',
    garland: 'Гірлянда під шапкою',
    garlandHint: 'Лампочки, прапорці або сердечка — залежно від свята',
    calendar: 'Календар',
    calendarHint: 'Свято важливіше за пору року. Порожні дати — звичайні дні свята; Великдень, День матері та Чорна п’ятниця рахуються щороку самі',
    from: 'З',
    to: 'По',
    datesError: 'Впишіть обидві дати, наприклад 25.12. Поки діють звичайні дні',
    today: 'Сьогодні',
    look: 'Переглянути',
    previewEffect: 'Вигляд у вашому шаблоні',
    games: 'Святкові ігри',
    gamesHint: 'Покупець виграє раунд і отримує промокод за вашими шансами. Одночасно видно одну гру; поки вона йде, рулетка схована',
    gameOn: 'Гру ввімкнено',
    gameOnHint: 'Перемикач одразу зберігає всі зміни в цій грі',
    dates: 'Коли показувати',
    datesHint: 'Формат: день.місяць. Порожньо — звичайні дні цього свята',
    level: 'Складність',
    levelEasy: 'Легко',
    levelNormal: 'Середньо',
    levelHard: 'Складно',
    prizes: 'Призи',
    prizesHint: 'Приз — промокод із розділу «Промоакції». Один код отримують усі, кому він випав, тож обмежте його кількістю використань або строком. Гра дає від однієї до трьох зірок: дорожчий приз можна віддати лише за дві чи три',
    needStars: 'За скільки',
    copyPrizes: 'Скопіювати призи в ігри, де їх ще немає',
    copied: 'Призи скопійовано в інші ігри',
    copyNone: 'В усіх іграх уже є призи',
    tryGame: 'Спробувати гру',
    saveGame: 'Зберегти гру',
    saveEffects: 'Зберегти ефекти',
    savedOk: 'Збережено',
    stateOn: 'увімкнено',
    stateOff: 'вимкнено',
    errorFewPrizes: 'Щоб увімкнути гру, додайте щонайменше два варіанти: промокод і, наприклад, «Без призу»',
  },
  wheel: {
    title: 'Рулетка знижок',
    subtitle: 'Покупець крутить колесо і отримує ваш промокод. Кольори, шрифти й форма беруться з шаблону вітрини',
    open: 'Рулетка знижок',
    back: 'До модальної реклами',
    enabled: 'Показувати на вітрині',
    enabledHint: 'Увімкніть, коли додасте призи. Якщо всі промокоди закінчаться, колесо сховається саме',
    segments: 'Сектори',
    segmentsHint: 'Приз сектора — промокод із розділу «Промоакції». Один код отримують усі, кому випав цей сектор, тож обмежте його кількістю використань або строком',
    noPromos: 'Промокодів ще немає. Створіть їх у розділі «Промоакції»',
    goPromos: 'Відкрити промоакції',
    prize: 'Приз',
    noPrize: 'Без призу',
    labelUk: 'Напис українською',
    labelRu: 'Напис російською',
    weight: 'Шанс',
    weightHint: 'Чим більше число, тим частіше випадає приз',
    chance: 'Випадає',
    spins: 'Випало',
    dead: 'Промокод не діє: цей приз не розігрується',
    addSegment: 'Додати приз',
    removeSegment: 'Видалити приз',
    texts: 'Тексти',
    textsHint: 'У порожнє поле підставляється готовий текст',
    titleUk: 'Заголовок українською',
    titleRu: 'Заголовок російською',
    textUk: 'Текст українською',
    textRu: 'Текст російською',
    show: 'Показ',
    autoOpen: 'Відкривати вікно автоматично',
    autoOpenHint: 'Не частіше ніж раз на 14 днів і не разом з іншою рекламою. Кнопка на сторінці є завжди',
    delay: 'Через скільки секунд',
    repeat: 'Новий приз через, днів',
    repeatHint: '0 — лише один раз',
    pages: 'Сторінки',
    preview: 'Перегляд у шаблоні',
    previewHint: 'Кольори й форма як на вітрині, шрифти тут — адмін-панелі',
    current: '(зараз на вітрині)',
    save: 'Зберегти',
    saved: 'Рулетку збережено',
    saveError: 'Не вдалося зберегти',
    errorFewSegments: 'Додайте щонайменше два сектори',
    errorNoPrize: 'Потрібен хоча б один чинний промокод і ще один варіант, наприклад «Без призу»',
    auditOn: 'Рулетку знижок збережено (увімкнена)',
    auditOff: 'Рулетку знижок збережено (вимкнена)',
  },
  modalAds: {
    title: 'Модальна реклама',
    subtitle: 'Спливаючі банери на вітрині: акції, підписки, промо',
    newCampaign: 'Нова кампанія',
    statCampaigns: 'Кампаній',
    statViews: 'Покази',
    statClicks: 'Кліки',
    statCtr: 'CTR',
    searchPlaceholder: 'Пошук за назвою або заголовком…',
    tabAll: 'Усі',
    tabActive: 'Активні',
    tabInactive: 'Неактивні',
    empty: 'Кампаній поки немає',
    emptyHint: 'Створіть першу модальну рекламу — наприклад, попап зі знижкою для нових відвідувачів',
    createCampaign: 'Створити кампанію',
    active: 'Активна',
    inactive: 'Вимкнена',
    enableCampaignAria: 'Увімкнути кампанію',
    actionsAria: 'Дії',
    edit: 'Редагувати',
    resetStats: 'Скинути статистику',
    delete: 'Видалити',
    statViewsShort: 'Покази',
    statClicksShort: 'Кліки',
    statClosesShort: 'Закриття',
    paginationAria: 'Пагінація',
    secSuffix: 'сек',
    sinceLabel: 'з',
    untilLabel: 'по',
    dialogTitleEdit: 'Редагувати кампанію',
    dialogTitleCreate: 'Нова кампанія',
    dialogDescription: 'Налаштуйте вміст банера, умови показу і розклад',
    sectionContent: 'Вміст',
    campaignNameLabel: 'Назва кампанії',
    campaignNamePlaceholder: 'Знижка новим клієнтам',
    bannerTitleLabel: 'Заголовок банера',
    bannerTitlePlaceholder: '−10% на перше замовлення',
    textLabel: 'Текст',
    textPlaceholder: 'Підпишіться і отримайте промокод на знижку',
    bannerImageLabel: 'Зображення банера',
    bannerImageHint: 'Рекомендована пропорція 16:9. Стискається у WebP автоматично.',
    windowSizeLabel: 'Розмір вікна',
    sizeSmall: 'Маленький',
    sizeMedium: 'Середній',
    sizeLarge: 'Великий',
    buttonTextLabel: 'Текст кнопки',
    buttonTextPlaceholder: 'Перейти в каталог',
    buttonUrlLabel: 'Посилання кнопки',
    buttonColorLabel: 'Колір кнопки',
    colorTheme: 'Тема магазину',
    colorRed: 'Червоний',
    colorOrange: 'Оранжевий',
    colorGreen: 'Зелений',
    colorBlue: 'Синій',
    colorBlack: 'Чорний',
    customColorLabel: 'Свій колір',
    customColorAria: 'Свій колір кнопки',
    sectionDesign: 'Дизайн',
    themeNames: {
      classic: 'Класика',
      gradient: 'Градієнт',
      split: 'Спліт',
      minimal: 'Мінімалізм',
      dark: 'Темна',
      ticket: 'Купон',
    },
    livePreviewLabel: 'Живий перегляд',
    livePreviewHint: 'Так банер виглядатиме на вітрині',
    previewDismiss: 'Не зараз, дякую',
    sectionWhereToShow: 'Де показувати',
    pageAll: 'Усі сторінки',
    pageHome: 'Головна',
    pageCatalog: 'Каталог',
    pageProduct: 'Картка товару',
    pageCart: 'Кошик',
    sectionTrigger: 'Умова показу',
    triggerDelay: 'За затримкою',
    triggerDelayHint: 'Через N секунд після відкриття сторінки',
    triggerScroll: 'За прокруткою',
    triggerScrollHint: 'Коли відвідувач прокрутив N% сторінки',
    triggerExit: 'При виході',
    triggerExitHint: 'Коли курсор прямує до закриття вкладки',
    delaySecondsLabel: 'Затримка, сек',
    scrollPercentLabel: 'Прокрутка, %',
    sectionFrequency: 'Частота показу',
    frequencyHint:
      'Вітрина все одно показує не більше одного вікна на день і ніколи на оформленні замовлення.',
    freqEvery: 'Кожен візит',
    freqSession: 'Раз за сесію',
    freqDays: 'Раз на N днів',
    daysBetweenAria: 'Днів між показами',
    daysSuffix: 'днів',
    sectionSchedule: 'Розклад',
    startLabel: 'Початок',
    endLabel: 'Завершення (необов\u2019язково)',
    campaignEnabledLabel: 'Кампанію увімкнено',
    cancel: 'Скасувати',
    save: 'Зберегти',
    create: 'Створити',
    toastSaveError: 'Не вдалося зберегти',
    toastUpdated: 'Кампанію оновлено',
    toastCreated: 'Кампанію створено',
    toastDeleted: 'Кампанію видалено',
    toastStatsReset: 'Статистику скинуто',
    deleteTitle: 'Видалити кампанію?',
    deleteDescription: 'Кампанія та її статистика будуть видалені безповоротно.',
  },
  productAnalytics: {
    title: 'Аналітика товару',
    period: 'за 30 днів',
    views: 'Перегляди',
    addToCart: 'У кошик',
    unitsSold: 'Продано, шт',
    revenue: 'Виручка',
    cartRate: 'Конверсія в кошик',
    purchaseRate: 'Конверсія в замовлення',
  },
  productVariants: {
    axesTitle: 'Осі вибору',
    axesHint:
      'Додайте осі (наприклад «Розмір», або «Колір» + «Пам\u2019ять»). Значення вказуйте через кому. Потім натисніть «Згенерувати комбінації».',
    typeColor: 'колір',
    typeText: 'текст',
    removeAxisAria: 'Видалити вісь',
    valuesLabel: 'Значення (через кому)',
    colorPlaceholder: 'Black, Blue, Silver',
    textPlaceholder: '39, 40, 41, 42',
    colorForAria: 'Колір для',
    newAxisLabel: 'Нова вісь',
    newAxisPlaceholder: 'Колір',
    selectText: 'Текст',
    selectColor: 'Колір',
    addAxis: 'Додати вісь',
    generateMatrix: 'Згенерувати комбінації',
    combinationsTitle: 'Комбінації',
    combinationLabel: 'Комбінація',
    removeCombinationAria: 'Видалити комбінацію',
    priceLabel: 'Ціна',
    oldPriceLabel: 'Стара ціна',
    quantityLabel: 'Залишок',
    skuLabel: 'SKU',
    variantImageLabel: 'Фото варіанту (для вибору кольору)',
  },
  productForm: {
    backToListAria: 'Назад до списку товарів',
    editTitle: 'Редагування товару',
    createTitle: 'Новий товар',
    idPrefix: 'ID',
    fillInfoHint: 'Заповніть інформацію про товар',
    cancel: 'Скасувати',
    save: 'Зберегти',
    createProduct: 'Створити товар',
    tabMain: 'Основне',
    tabPrice: 'Ціна та залишки',
    tabVariants: 'Варіанти',
    tabCategories: 'Категорії та групи',
    tabChars: 'Характеристики',
    tabSeo: 'SEO',
    photosTitle: 'Фотографії',
    mainPhotoLabel: 'Головне фото',
    mainPhotoHint: 'Відображається в каталозі і картці товару.',
    galleryLabel: 'Галерея товару',
    galleryHint: 'Додаткові фото товару. Можна завантажити декілька одразу.',
    photoAlt: 'Фото',
    deletePhotoAria: 'Видалити фото',
    uploading: 'Завантаження',
    photo: 'Фото',
    replace: 'Замінити',
    mainBadge: 'Головне',
    moveLeftAria: 'Перемістити ліворуч',
    moveRightAria: 'Перемістити праворуч',
    addPhoto: 'Додати',
    galleryOrderHint: 'Перше фото — головне в галереї. Порядок можна змінити перетягуванням або стрілками.',
    nameSectionTitle: 'Назва і опис',
    nameRuLabel: 'Назва (RU)',
    nameRuPlaceholder: 'Бездротові навушники…',
    nameUkLabel: 'Назва (UK)',
    nameUkPlaceholder: 'Бездротові навушники…',
    descRuLabel: 'Опис (RU)',
    descUkLabel: 'Опис (UK)',
    notesLabel: 'Приватні нотатки (видно лише адміністраторам)',
    identificationTitle: 'Ідентифікація і статус',
    skuLabel: 'Артикул (SKU)',
    barcodeLabel: 'Штрихкод',
    salesTypeLabel: 'Тип продажів',
    salesTypeRetail: 'Роздріб',
    salesTypeWholesale: 'Опт',
    salesTypeBoth: 'Роздріб і опт',
    visibleLabel: 'Показувати на сайті',
    visibleHint: 'Товар видно покупцям',
    popularLabel: 'Популярний товар',
    popularHint: 'Показується в блоці «Популярні товари»',
    purchaseCounterTitle: 'Лічильник покупок',
    realOrdersLabel: 'Реальні покупки',
    realOrdersHint: 'Рахується автоматично за замовленнями',
    purchasesBoostLabel: 'Пріоритет у списках',
    purchasesBoostHint: 'Впливає лише на порядок товарів у популярному, НЕ додається до показаного лічильника покупок',
    shownToBuyersLabel: 'Показується покупцям',
    shownToBuyersHint: '«Купили N разів» на картці товару',
    dimensionsTitle: 'Габарити і вага',
    widthLabel: 'Ширина, см',
    heightLabel: 'Висота, см',
    lengthLabel: 'Довжина, см',
    weightLabel: 'Вага, кг',
    pricesTitle: 'Ціни',
    priceLabel: 'Ціна продажу *',
    oldPriceLabel: 'Стара ціна (для знижки)',
    costPriceLabel: 'Ціна закупівлі',
    currencyLabel: 'Валюта',
    priceFromLabel: 'Ціна «від»',
    priceFromHint: 'Відображати як мінімальну ціну',
    stockTitle: 'Наявність',
    quantityLabel: 'Кількість на складі',
    quantityHint: 'При нулі статус автоматично стане «Немає в наявності»',
    quantityHintVariants: 'Сума залишків усіх комбінацій на вкладці «Варіанти»',
    unitLabel: 'Одиниця виміру',
    availabilityModeLabel: 'Статус при нульовому залишку',
    availabilityModeHint:
      'Діє лише поки кількість на складі дорівнює нулю; передзамовлення вмикається саме, коли товар розкуплять. «Скоро в наявності» показує товар з міткою, але без можливості купити. «Передзамовлення» дозволяє оформити замовлення заздалегідь і передається в Google Merchant як preorder.',
    availabilityModeDefault: 'Звичайний (просто немає в наявності)',
    availabilityModeComingSoon: 'Скоро в наявності',
    availabilityModePreorder: 'Передзамовлення',
    preorderDaysLabel: 'Термін виготовлення, днів',
    preorderDaysHint: 'Покупець побачить його на товарі, у кошику й у листі. Порожньо: загальний термін з Конструктора (сторінка товару).',
    variantsActiveNotice:
      'Увімкнено варіанти товару — ціна та залишок нижче розраховуються автоматично за вкладкою «Варіанти» (мінімальна ціна серед комбінацій, сумарний залишок) і недоступні для ручного редагування. Щоб задавати їх вручну тут, вимкніть варіанти на вкладці «Варіанти».',
    variantsToggleLabel: 'Увімкнути варіанти товару',
    variantsToggleHint:
      'Вибір за кольором, розміром тощо. Поки вимкнено — покупець бачить один товар з ціною та залишком з вкладки «Ціна та залишки»; нижче налаштовані комбінації не застосовуються (і дані не втрачаються).',
    variantsOffHint:
      'Увімкніть перемикач вище, щоб налаштувати осі вибору (колір, розмір тощо) і ціну/залишок для кожної комбінації.',
    productCategoriesTitle: 'Категорії товару',
    noCategoriesHint: 'Категорій поки немає.',
    createCategoryLink: 'Створити категорію',
    productGroupsTitle: 'Групи товарів',
    noGroupsHint: 'Груп поки немає.',
    createGroupLink: 'Створити групу',
    placementTitle: 'Розміщення',
    siteGroupLabel: 'Група на сайті',
    notSelected: 'Не обрано',
    marketplaceCategoryLabel: 'Категорія маркетплейсу',
    charsTitle: 'Характеристики товару',
    charsEmptyHint: 'Характеристики не додані. Наприклад: «Колір — чорний», «Матеріал — метал».',
    charNamePlaceholder: 'Назва (Колір)',
    charNameAria: 'Назва характеристики',
    charValuePlaceholder: 'Значення (Чорний)',
    charValueAria: 'Значення характеристики',
    removeCharAria: 'Видалити характеристику',
    addChar: 'Додати характеристику',
    seoTitle: 'SEO-налаштування',
    metaTitleRuLabel: 'Meta Title (RU)',
    metaTitleUkLabel: 'Meta Title (UK)',
    metaDescRuLabel: 'Meta Description (RU)',
    metaDescUkLabel: 'Meta Description (UK)',
    feedTitleRuLabel: 'Заголовок у фіді Google (RU)',
    feedTitleUkLabel: 'Заголовок у фіді Google (UK)',
    toastNameRequired: 'Вкажіть назву товару хоча б однією мовою',
    toastPriceInvalid: 'Вкажіть коректну ціну',
    toastVariantsOutdated: 'Осі вибору змінено. На вкладці «Варіанти» натисніть «Згенерувати комбінації».',
    toastVariantPrice: 'Вкажіть ціну кожної комбінації на вкладці «Варіанти» або видаліть зайві.',
    toastUpdated: 'Товар оновлено',
    toastCreated: 'Товар створено',
    toastSaveError: 'Помилка збереження',
    saveChanges: 'Зберегти зміни',
  },
  auditLog: {
    recordDeleted: 'Видалено: {{name}}',
    productsPurged: 'Видалено назавжди товарів: {{count}} (id: {{ids}})',
    trashEmptied: 'Кошик товарів очищено',
    gatewayUpdated: 'Змінено шлюз {{code}}: увімкнено — {{active}}, тестовий режим — {{test}}, змінені поля: {{keys}}',
    refundDone: 'Повернення {{amount}} {{currency}} за замовленням {{order}}',
    refundFailed: 'Спроба повернення {{amount}} {{currency}} за замовленням {{order}} не підтверджена: {{reason}}',
    paymentMarkedPaid: 'Оплату {{order}} позначено вручну (тестовий режим)',
    methodUpdated: 'Змінено спосіб {{code}}: увімкнено — {{active}}, поля: {{keys}}',
    promotionCreated: 'Створено акцію «{{name}}»',
    promotionUpdated: 'Змінено акцію «{{name}}»',
    promotionEnabled: 'Акцію увімкнено',
    botLinked: 'Підключено Telegram {{name}} для керування магазином',
    promotionDisabled: 'Акцію вимкнено',
    roleSaved: 'Збережено роль «{{name}}», права: {{permissions}}',
    twoFactorOn: '2FA увімкнено',
    twoFactorOff: '2FA вимкнено',
    twoFactorCodesRegenerated: 'Створено нові резервні коди 2FA',
    twoFactorRecoveryUsed: 'Вхід за резервним кодом 2FA, залишилось: {{left}}',
    twoFactorRequiredOn: '2FA стала обов’язковою для всіх співробітників',
    twoFactorRequiredOff: '2FA більше не обов’язкова',
    cronToggled: 'Завдання {{id}}: увімкнено — {{enabled}}',
    ipBanAdded: 'IP {{ip}} забанено вручну ({{duration}})',
    ipBanRemoved: 'Бан IP {{ip}} знято',
    ipBanSettingsSaved: 'Автобан за атаки: увімкнено — {{enabled}}, тривалість — {{minutes}} хв; сповіщення — {{alerts}}; ліміт сторінок — {{bots}}',
    cronRunNow: 'Завдання {{id}} запущено вручну',
    selfUpdateStarted: 'Запущено оновлення системи',
    migrationsApplied: 'Застосовано оновлення бази даних',
    photosMigrated: 'Фото перенесено в S3: {{count}}',
    unusedPhotosDeleted: 'Видалено невикористаних фото: {{count}}',
    cartReminderSent: 'Надіслано нагадування на {{email}}',
    cartsHidden: 'Приховано кошиків: {{count}}',
    logsClearedOld: 'Очищення логів старіших за {{days}} дн. ({{count}})',
    logsClearedAll: 'Повне очищення логів ({{count}})',
    campaignCreated: 'Створено кампанію «{{name}}»',
    campaignUpdated: 'Змінено кампанію «{{name}}»',
    campaignEnabled: 'Кампанію увімкнено',
    campaignDisabled: 'Кампанію вимкнено',
    campaignDeleted: 'Кампанію видалено',
    orderStatusChanged: 'Статус замовлення: «{{label}}»',
    orderCreated: 'Замовлення створено (№{{number}})',
    paymentStatusChanged: 'Оплата: {{label}}',
    trackingCreated: 'Створено ЕН {{number}}',
    addressChanged: 'Адресу доставки змінено: {{address}}',
    productCreated: 'Створено товар «{{name}}»',
    productUpdated: 'Змінено товар «{{name}}»',
    productsTrashed: 'Товари переміщено в кошик: {{ids}}',
    settingsUpdated: 'Оновлено налаштування: {{keys}}',
    settingsUnchanged: 'Налаштування збережено (без змін)',
    cacheCleared: 'Очищено кеш сайту',
    userCreated: 'Створено користувача {{email}} (роль: {{role}})',
    userRoleChanged: 'Зміна ролі користувача {{email}} на «{{role}}»',
    userActivated: 'Користувача активовано',
    userDeactivated: 'Користувача деактивовано',
    userDeleted: 'Користувача видалено',
  },
}

const ru: AdminDictionary = {
  common: {
    secretClear: 'Стереть сохранённое значение',
    secretKeep: 'Отменить',
    secretWillClear: 'Будет стёрто после сохранения.',
    save: 'Сохранить',
    cancel: 'Отменить',
    delete: 'Удалить',
    edit: 'Редактировать',
    add: 'Добавить',
    search: 'Поиск',
    filter: 'Фильтр',
    actions: 'Действия',
    yes: 'Да',
    no: 'Нет',
    loading: 'Загрузка...',
    confirm: 'Подтвердить',
    close: 'Закрыть',
    back: 'Назад',
    readOnly: 'Только просмотр',
    language: 'Язык',
    presetsTitle: 'Быстрые фильтры',
    presetSave: 'Сохранить фильтр',
    presetNamePlaceholder: 'Название фильтра…',
    presetDeleteAria: 'Удалить сохранённый фильтр',
    bulkActions: 'Массовые действия',
    columnsLabel: 'Колонки',
    globalSearchTitle: 'Поиск по админке',
    globalSearchPlaceholder: 'Товар, заказ или раздел…',
    globalSearchEmpty: 'Ничего не найдено',
    globalSearchSections: 'Разделы',
    globalSearchProducts: 'Товары',
    globalSearchOrders: 'Заказы',
    actionFailed: 'Не удалось выполнить действие',
    serverSilent: 'Сервер не отвечает. Попробуйте через минуту',
  },
  signIn: {
    subtitle: 'Войдите в админ-центр',
    password: 'Пароль',
    submit: 'Войти',
    invalid: 'Неверный email или пароль',
    tooMany: 'Слишком много попыток входа. Подождите 2 минуты и попробуйте снова.',
    bootstrapTitle: 'Создание администратора',
    bootstrapSubtitle: 'Это первый вход. Создайте учётную запись администратора.',
    bootstrapName: 'Имя',
    bootstrapSubmit: 'Создать и войти',
    error: 'Ошибка',
    signInError: 'Ошибка входа',
    twoFactorTitle: 'Код из приложения',
    twoFactorHint: 'Введите 6-значный код Google Authenticator / Authy',
    twoFactorSubmit: 'Подтвердить',
  },
  staffBot: {
    title: 'Мой Telegram',
    desc: 'Управляйте магазином из бота: заказы, чат, остатки, цены, отзывы, промокоды, отчёты. У бота те же права, что и у вас здесь. Уведомления и ежедневный итог настраиваются в самом боте.',
    notReady: 'Бот ещё не подключён. Сделайте это в «Настройки → Уведомления → Telegram».',
    link: 'Подключить мой Telegram',
    linkHint: 'Откройте ссылку или наведите камеру телефона на код и нажмите «Старт». Она действует 30 минут и только один раз. Никому её не отправляйте: по ней можно войти от вашего имени.',
    open: 'Открыть бота',
    linked: 'Подключено',
    unlink: 'Отключить',
    waiting: 'Ждём, пока нажмёте «Старт». Страница обновится сама.',
    groupHint: 'Откройте ссылку и выберите группу: бот добавится в неё сам. Ссылка действует 30 минут и только один раз.',
    qr: 'QR-код: наведите камеру телефона',
  },
  twoFactor: {
    recoveryTitle: 'Резервные коды',
    recoveryHint: 'Сохраните эти коды. Каждый сработает один раз, если телефона нет под рукой. Больше мы их не покажем.',
    recoveryLeft: 'Резервных кодов осталось: {{count}}',
    recoveryRegenerate: 'Создать новые коды',
    recoveryCopy: 'Скопировать',
    recoveryCopied: 'Коды скопированы',
    codePlaceholder: 'Код или резервный код',
    requireTitle: '2FA обязательна для всех сотрудников',
    requireHint: 'Без включённой 2FA сотрудник увидит только эту страницу.',
    requireNeedOwn: 'Сначала включите 2FA для своего аккаунта',
    requireSaved: 'Сохранено',
    mustEnroll: 'Владелец магазина сделал 2FA обязательной. Включите её, чтобы продолжить работу.',
    pageTitle: 'Безопасность входа',
    pageSubtitle: 'Дополнительный код из Authenticator при входе в админку',
    title: '2FA (Authenticator)',
    enabledHint: 'Включено для этого аккаунта. После пароля нужен 6-значный код.',
    disabledHint: 'Дополнительный код из Authenticator при входе в админку.',
    scanHint: 'Отсканируйте QR в Google Authenticator / Authy или введите ключ вручную.',
    qrManualFallback: 'Не удалось сгенерировать QR — введите ключ вручную.',
    openInApp: 'Открыть в приложении',
    enable: 'Включить',
    confirm: 'Подтвердить',
    disable: 'Выключить',
    enabledToast: '2FA включено',
    disabledToast: '2FA выключено',
    menuItem: 'Безопасность (2FA)',
  },
  ipBans: {
    title: 'Чёрный список IP',
    subtitle: 'Автобан за попытки атак и ручные баны. Забаненный IP получает 403 на весь магазин.',
    autoBanTitle: 'Автобан за атаки',
    autoBanHint: 'Запросы с атаками блокируются всегда. За поиск чужих файлов (wp-config, .env) IP банится сразу, за подозрительный текст в адресе — с третьего раза за 10 минут. Каждый повторный бан втрое дольше, до 3 часов. Сотрудников магазина не банит.',
    autoBanMinutes: 'Длительность автобана, минут',
    alertsTitle: 'Уведомления о взломе',
    alertsHint: 'Вход с нового места, подбор пароля, волна атак, новый сотрудник или роль, смена реквизитов и ключей оплаты, отключение 2FA. Приходят в Telegram, а если он не настроен — на email администратора (Настройки → Уведомления).',
    botTitle: 'Лимит для ботов',
    botHint: 'Не даёт массово копировать каталог и цены: лишние запросы получают отказ на минуту, без бана. На Google, Bing и Apple не действует.',
    botPerMinute: 'Страниц в минуту с одного IP',
    saved: 'Сохранено',
    addTitle: 'Забанить вручную',
    ipPlaceholder: 'IP-адрес, напр. 203.0.113.7',
    reasonPlaceholder: 'Причина (необязательно)',
    duration: 'Срок',
    duration10m: '10 минут',
    duration1h: '1 час',
    duration24h: '24 часа',
    durationForever: 'Навсегда',
    add: 'Забанить',
    added: 'IP забанен',
    invalidIp: 'Некорректный, приватный или служебный IP-адрес',
    ownIp: 'Это ваш собственный IP-адрес',
    failed: 'Не удалось сохранить. Проверьте версию БД: Админка → Обновления',
    colIp: 'IP',
    colReason: 'Причина',
    colSource: 'Источник',
    colUntil: 'Бан до',
    colCreated: 'Создан',
    sourceAuto: 'Автобан',
    sourceManual: 'Вручную',
    forever: 'Навсегда',
    expired: 'Истёк',
    empty: 'Банов нет',
    remove: 'Снять бан',
    removed: 'Бан снят',
  },
  sidebar: {
    goToSite: 'Перейти на сайт',
    adminCenter: 'Админ-центр',
    mainNav: 'Основная навигация',
    signOut: 'Выйти',
    signingOut: 'Выход...',
    collapseSection: 'Свернуть раздел',
    expandSection: 'Развернуть раздел',
  },
  navSections: {
    Обзор: 'Обзор',
    Продажи: 'Продажи',
    Каталог: 'Каталог',
    Маркетинг: 'Маркетинг',
    Контент: 'Контент',
    Логистика: 'Логистика',
    Система: 'Система',
  },
  design: {
    planned: 'Запланировано',
    planRemoved: 'План удалён',
    plans: 'По расписанию',
    plansHint: 'Это оформление включится в первый день в 00:00 и само исчезнет после последнего. Без последнего дня останется навсегда',
    planName: 'Название, например «Новый год»',
    planFrom: 'Первый день',
    planTo: 'Последний день',
    planAdd: 'Запланировать это оформление',
    planNow: 'сейчас на сайте',
    planNowHint: 'Сейчас покупатели видят оформление по расписанию. Опубликованные изменения появятся после него:',
    planForever: 'останется',
    planDates: 'Проверьте дни: последний не может быть раньше первого',
    planPast: 'Это время уже прошло',
    planFull: 'Уже есть 20 планов. Удалите лишний',
    planOpened: 'Оформление открыто как черновик',
    planDelete: 'Удалить план',
    fonts: 'Свои шрифты',
    fontsHint: 'WOFF2, WOFF, TTF или OTF до 2 МБ. Проверьте, что в шрифте есть буквы і, ї, є, ґ',
    fontAdd: 'Загрузить шрифт',
    fontDelete: 'Удалить шрифт',
    fontSample: 'Ґанок, їжак, єнот 1 250 ₴',
    pagesShop: 'Магазин',
    pagesCategories: 'Отдельная категория',
    pagesInfo: 'Страницы',
    categoryHint: 'Пока здесь ничего не изменено, категория показывает блоки из «Все категории»',
    quietHint: 'Здесь только блоки, которые не отвлекают от заказа',
    bannerStats: 'Баннер',
    statsViews: 'показов',
    statsClicks: 'нажатий',
    statsHint: 'Показы и нажатия за 30 дней',
    lettersTitle: 'Письма покупателям',
    lettersHint: 'Письма о заказе, коды входа и напоминания',
    letterShow: 'Показать пример письма',
    conflict: '{who} тоже меняет оформление',
    conflictPublished: '{who} уже опубликовал(а) другое оформление',
    conflictSomeone: 'Другой человек или вкладка',
    conflictHint: 'Ваши последние изменения ещё не сохранены. Что оставить?',
    conflictTheirs: 'Взять их вариант',
    conflictMine: 'Оставить мой',
    tabCode: 'Код',
    tabTemplates: 'Шаблоны',
    isOn: 'Включён',
    isOff: 'Выключен',
    offHint: 'Выключенный конструктор ничего не стирает: покупатели видят чистый шаблон',
    offConfirm: 'Покупатели увидят чистый шаблон без ваших изменений. Всё сделанное сохранится. Выключить?',
    switchedOff: 'Конструктор выключен',
    switchedOn: 'Конструктор включён',
    resetPage: 'Убрать блоки со страницы',
    pageHint: 'Блоки встают над содержимым страницы или под ним. Для акции создайте отдельную страницу:',
    pageNew: 'Страницы',
    menuTitle: 'Меню',
    menuHint: 'Пусто: стандартное меню. Вид шапки: Оформление → Шапка',
    menuItem: 'Пункт',
    menuOwn: 'Своё меню',
    barTitle: 'Полоса над шапкой',
    codeTitle: 'CSS шаблона',
    codeHint: 'Ваши правила идут последними и действуют только для этого шаблона',
    codeBraces: 'Код не работает: проверьте скобки, кавычки и комментарии',
    codeImport: 'Код не работает: @import запрещён',
    codeOutside: 'Код не работает: адреса других сайтов запрещены. Загрузите фото в медиатеку',
    codeExample: 'Вставить пример',
    codeExampleNote: 'Рамка товара и заголовки по центру на телефоне',
    codeNames: 'Классы и цвета',
    codeMade: 'Код ваших настроек',
    codeNothing: 'Изменений нет',
    jsonTitle: 'Всё оформление как код',
    jsonHint: 'Блоки, меню, цвета и CSS одним текстом. Неизвестное отбрасывается',
    jsonBad: 'Ошибка в коде, ничего не изменено',
    apply: 'Применить',
    cancel: 'Отменить изменения в коде',
    ownTemplates: 'Мои шаблоны',
    ownTemplate: 'Свой шаблон',
    ownTemplatesHint: 'Сохраняется всё: блоки, цвета, меню и код. Магазин изменится только после публикации',
    templateName: 'Название шаблона',
    templateSave: 'Сохранить',
    templateSaved: 'Шаблон сохранён',
    templateNotSaved: 'Шаблон не найден или уже есть 50 шаблонов',
    templateOpened: 'Шаблон открыт как черновик',
    templateDelete: 'Удалить шаблон',
    templateOverwrite: 'Перезаписать',
    title: 'Конструктор',
    tabBlocks: 'Блоки',
    tabTheme: 'Оформление',
    tabBar: 'Меню',
    tabVersions: 'Версии',
    asIs: 'Как в шаблоне',
    wholeCatalog: 'Весь каталог',
    clear: 'Очистить',
    findProduct: 'Найти товар',
    nothingFound: 'Ничего не найдено',
    up: 'Выше',
    down: 'Ниже',
    show: 'Показать',
    hide: 'Скрыть',
    copy: 'Копировать',
    remove: 'Удалить',
    addBlock: 'Добавить блок',
    addHint: 'Блок встанет после выбранного или в конец страницы',
    presets: 'Готовые страницы',
    presetsHint: 'Блоки главной страницы будут заменены. Отменить можно стрелкой вверху',
    resetBlocks: 'Вернуть блоки шаблона',
    allBlocks: 'Все блоки',
    addItem: 'Добавить',
    look: 'Фон, отступы, показ',
    template: 'Шаблон',
    templateHint: 'Изменения ниже хранятся отдельно для каждого шаблона',
    colorSets: 'Готовые цвета',
    adjusted: 'Чтобы текст читался, цвет немного изменён:',
    resetTheme: 'Вернуть оформление шаблона',
    barHint: 'Полоса над шапкой на всех страницах магазина',
    versionsHint: 'Каждая публикация сохраняется. Откройте старую версию, посмотрите и опубликуйте снова',
    onSite: 'Сейчас на сайте',
    beforeConstructor: 'До конструктора',
    noVersions: 'Вы ещё ничего не публиковали',
    open: 'Открыть',
    versionOpened: 'Версия открыта как черновик',
    fileHint: 'Оформление можно сохранить в файл и открыть в другом магазине',
    download: 'Сохранить в файл',
    upload: 'Открыть файл',
    fileOpened: 'Файл открыт',
    fileBad: 'Это не файл конструктора',
    undo: 'Отменить',
    redo: 'Повторить',
    textLanguage: 'Язык текстов',
    saving: 'Сохраняем…',
    draftSaved: 'Черновик сохранён',
    saveFailed: 'Не сохранено, повторить',
    saveStale: 'Магазин обновился. Обновить страницу, изменения сохранятся',
    saveSilent: 'Сервер не отвечает. Пробуем ещё раз',
    saveAccess: 'Вход закончился или нет прав. Войдите снова в другой вкладке и нажмите здесь',
    saveDatabase: 'База данных не приняла запись, повторить. Код:',
    saveKept: 'Изменения сохранены в этом браузере',
    saveRestored: 'Вернули изменения, которые в прошлый раз не сохранились',
    blockEmpty: 'Пустой: на сайте не виден',
    blockEmptyHint: 'Блоку пока нечего показать, покупатели его не видят.',
    takeText: 'Взять этот текст и изменить',
    heroSettings: 'Слайды и тексты по умолчанию: Настройки → Главная страница',
    menuTwins: 'В меню похожие пункты: «{a}» и «{b}». Оставьте один.',
    discard: 'Отменить изменения',
    discardConfirm: 'Удалить черновик и вернуться к тому, что на сайте?',
    publish: 'Опубликовать',
    published: 'Оформление опубликовано',
    publishedToast: 'Опубликовано, изменения уже на сайте',
    settings: 'Настройки',
    preview: 'Просмотр',
    device: 'Устройство',
    desktop: 'Компьютер',
    tablet: 'Планшет',
    phone: 'Телефон',
    page: 'Страница',
    pageHome: 'Главная',
    openTab: 'Открыть отдельно',
  },
  navItems: {
    dashboard: 'Дашборд',
    statistics: 'Статистика',
    analyticsNav: 'Кампании и ROAS',
    guides: 'Инструкции',
    orders: 'Заказы',
    abandoned_carts: 'Брошенные корзины',
    design: 'Конструктор',
    chat: 'Онлайн-чат',
    attentionNav: 'Требует внимания',
    customers: 'Клиенты',
    products: 'Товары',
    categories: 'Категории',
    groups: 'Группы товаров',
    import: 'Импорт',
    mediaNav: 'Медиатека',
    promotions: 'Акции',
    modal_ads: 'Модальная реклама',
    bestsellers: 'Топ продаж',
    pages: 'Страницы',
    articles: 'Статьи',
    reviews: 'Отзывы и вопросы',
    delivery: 'Доставка',
    payments: 'Платежи',
    users: 'Пользователи',
    logs: 'Логи',
    errorLogsNav: 'Логи ошибок',
    cronNav: 'Cron',
    ip_bans: 'Чёрный список IP',
    settings: 'Настройки',
    system_updates: 'Обновления',
    trash: 'Корзина',
  },
  roles: {
    admin: 'Администратор',
    manager: 'Менеджер',
    content: 'Контент-менеджер',
  },
  orders: {
    listTitle: 'Заказы',
    listSubtitle: 'Список заказов',
    createOrder: 'Создать заказ',
    searchPlaceholder: 'Поиск по номеру, имени, телефону, email, накладной',
    statusPlaceholder: 'Статус',
    allStatuses: 'Все статусы',
    notFoundTitle: 'Заказов не найдено',
    notFoundSubtitle: 'Измените фильтры или создайте новый заказ',
    back: 'Назад',
    next: 'Вперёд',
    pageOf: 'из',
    statTotal: 'Всего заказов',
    statNew: 'Новые',
    statActive: 'Активные',
    statRevenue: 'Выручка',
    backToOrdersAria: 'Назад к заказам',
    orderNumber: 'Заказ №',
    packingSlip: 'Упаковочный лист',
    orderCompleted: 'Заказ выполнен',
    paidWith: 'Этот заказ оплачен',
    fiscalTitle: 'Фискальный чек (ПРРО)',
    fiscalDone: 'Чек пробит',
    fiscalPending: 'Чек обрабатывается',
    fiscalError: 'Ошибка фискализации',
    fiscalNone: 'Чек ещё не пробит',
    fiscalIssue: 'Пробить чек',
    fiscalRetry: 'Повторить',
    fiscalView: 'Посмотреть чек в ГНС',
    fiscalIssued: 'Фискальный чек пробит',
    fiscalFailed: 'Не удалось пробить фискальный чек',
    fiscalRefundTitle: 'Чек возврата на',
    fiscalRefundOldHint: 'Возврат сделан до появления этой функции. Если чек уже выдали в кабинете Checkbox, не пробивайте его второй раз.',
    itemsInOrder: 'Товары в заказе',
    sku: 'Артикул',
    units: 'шт.',
    customer: 'Покупатель',
    payment: 'Оплата',
    paymentNotSelected: 'Способ не выбран',
    delivery: 'Доставка',
    method: 'Способ',
    address: 'Адрес',
    cost: 'Стоимость',
    trackingLabel: 'Номер накладной (ЕН)',
    saveTracking: 'Сохранить ЕН',
    history: 'История заказа',
    total: 'Всего',
    itemsCountLabel: 'товар(ов)',
    discount: 'Скидка',
    toPay: 'К оплате',
    actions: 'Действия',
    writeToCustomer: 'Написать покупателю',
    notes: 'Примечания',
    notePlaceholder: 'Размер, цвет и т.д.',
    save: 'Сохранить',
    tags: 'Метки',
    newOrder: 'Новый заказ',
    saveOrder: 'Сохранить заказ',
    addItem: 'Добавить товар',
    noItemsYet: 'Товары ещё не добавлены',
    stockLabel: 'остаток',
    name: 'Имя',
    namePlaceholder: 'ФИО покупателя',
    phone: 'Телефон',
    phonePlaceholder: '+380...',
    emailLabel: 'Email',
    emailPlaceholder: 'email@example.com',
    notSelectedOption: 'Не выбрано',
    changeAddress: 'Изменить адрес',
    addressSaved: 'Адрес изменён',
    addressEmpty: 'Введите адрес или отделение',
    doorAddress: 'Улица, дом, квартира',
    doorPlaceholder: 'ул. Крещатик, д. 1, кв. 5',
    city: 'Город',
    branch: 'Отделение / адрес',
    tagsHint: 'Личные заметки для фильтрации заказов',
    removeTagAria: 'Удалить метку',
    newTagPlaceholder: 'Новая метка',
    searchDialogPlaceholder: 'Название или артикул (мин. 2 символа)',
    searching: 'Поиск...',
    nothingFound: 'Ничего не найдено',
    trafficSource: 'Источник трафика',
    utmCampaign: 'Кампания',
    utmMedium: 'Канал',
    utmTerm: 'Ключевое слово',
    utmContent: 'Контент объявления',
    toastStatusUpdated: 'Статус обновлён',
    toastBulkPartial: 'Не обновлено заказов',
    toastPaymentUpdated: 'Оплата обновлена',
    toastTrackingSaved: 'Накладная сохранена',
    toastNoteSaved: 'Примечание сохранено',
    toastTtnCreated: 'ТТН создана',
    ttnUnpaidWarning: 'Заказ не оплачен, и в ТТН нет суммы к оплате: посылку отдадут без денег.',
    toastRefunded: 'Возврат выполнен',
    createTtn: 'Создать ТТН',
    ttnForceCreateTitle: 'Создать новую ТТН?',
    ttnForceCreateConfirm: 'Создать новую ТТН',
    ttnAlreadyLinked: 'ТТН уже привязана к другому заказу — попробуйте ещё раз',
    printTtn: 'Печать этикетки',
    trackTtn: 'Трекинг НП',
    refundViaGateway: 'Вернуть через шлюз',
    refundPartial: 'Частичный возврат',
    refundAmountLabel: 'Сумма возврата, ₴',
    changeConfirmTitle: 'Изменить статус?',
    changeConfirmAction: 'Да, изменить',
    changeConfirmKeep: 'Нет, оставить',
    changeConfirmCancelled: 'Заказ будет отменён, а товар вернётся на склад.',
    toastRefundDue: 'Заказ оплачен: деньги сами не вернутся, сделайте возврат в карточке заказа.',
    bulkCancelWarning: 'Заказы будут отменены, а товары вернутся на склад.',
    bulkCancelPaid: 'Среди них оплаченных: {n}. Деньги сами не вернутся, сделайте возврат в карточке каждого заказа.',
    changeConfirmRefunded:
      'Программа только запишет возврат: деньги покупателю вы возвращаете сами, товар вернётся на склад. Изменить статус обратно нельзя.',
    changeConfirmPartial:
      'Сумма частичного возврата не записывается, поэтому отчёты будут считать полную сумму, а чек возврата не создастся. Изменить статус обратно нельзя.',
    refundConfirmTitle: 'Вернуть средства?',
    refundConfirmFull: 'Полный возврат на карту покупателя. Отменить эту операцию в шлюзе будет невозможно.',
    refundConfirmPartial: 'Вернуть {{amount}} ₴ на карту покупателя. Отменить эту операцию в шлюзе будет невозможно.',
    refundConfirmAction: 'Вернуть',
    refundInvalidAmount: 'Укажите сумму от 0.01 до итога заказа',
    allPayments: 'Все оплаты',
    paymentFilter: 'Оплата',
    missingTtn: 'Без ТТН',
    bulkStatus: 'Статус для выбранных',
    selectedCount: 'Выбрано',
    printTtnBulk: 'Печать ТТН',
    newOrderToast: 'Новый заказ',
    toastError: 'Ошибка',
    toastSendError: 'Ошибка отправки',
    toastOpeningMessenger: 'Открываю мессенджер',
    toastEmailSent: 'Письмо отправлено покупателю',
    toastNetworkError: 'Ошибка сети',
    toastProductAdded: 'Товар добавлен',
    toastAddAtLeastOneItem: 'Добавьте хотя бы один товар',
    toastOrderCreated: 'Заказ №{n} создан',
    toastCreateFailed: 'Не удалось создать заказ',
    presetNew: 'Новые',
    presetUnpaid: 'Без оплаты',
    presetNoTtn: 'Без ТТН',
    bulkEditTitle: 'Массовое изменение статуса',
    bulkApplyTo: 'Будет применено к {n} заказов',
    clearSelection: 'Снять выбор',
  },
  paymentMethods: {
    online: 'Онлайн-оплата',
    cod: 'Наложенный платёж',
    prepay: 'Предоплата на карту',
    cash: 'Наличные',
  },
  deliveryMethods: {
    nova_poshta: 'Нова Пошта',
    ukrposhta: 'Укрпошта',
    courier: 'Курьер',
    np_courier: 'Курьер Новой Почты',
    pickup: 'Самовывоз',
  },
  messengers: {
    email: 'Email',
    viber: 'Viber',
    telegram: 'Telegram',
    whatsapp: 'WhatsApp',
    sms: 'SMS',
  },
  products: {
    title: 'Товары',
    countOne: 'товар',
    countFew: 'товара',
    countMany: 'товаров',
    inCatalog: 'в каталоге',
    exportCsv: 'Экспорт CSV',
    addProduct: 'Добавить товар',
    searchPlaceholder: 'Поиск по названию или артикулу…',
    categoryPlaceholder: 'Категория',
    allCategories: 'Все категории',
    statusPlaceholder: 'Статус',
    allStatuses: 'Все статусы',
    visible: 'Видимые',
    hidden: 'Скрытые',
    inStock: 'В наличии',
    outOfStock: 'Нет в наличии',
    lowStock: 'Заканчиваются (до 3 шт.)',
    comingSoonBadge: 'Скоро в наличии',
    preorderBadge: 'Предзаказ',
    popular: 'Популярные',
    sortPlaceholder: 'Сортировка',
    sortNewest: 'Сначала новые',
    sortOldest: 'Сначала старые',
    priceAsc: 'Цена: по возрастанию',
    priceDesc: 'Цена: по убыванию',
    byName: 'По названию',
    selectedCount: 'Выбрано',
    show: 'Показать',
    hide: 'Скрыть',
    toTrash: 'В корзину',
    colProduct: 'Товар',
    colSku: 'Артикул',
    colCategories: 'Категории',
    colPrice: 'Цена',
    colViews: 'Просмотры',
    colStock: 'Остаток',
    colStatus: 'Статус',
    colActions: 'Действия',
    notFound: 'Товары не найдены',
    addFirst: 'Добавить первый товар',
    popularBadge: 'Популярный',
    noName: 'Без названия',
    edit: 'Редактировать',
    duplicate: 'Дублировать',
    pageLabel: 'Страница',
    pageOf: 'из',
    back: 'Назад',
    next: 'Вперёд',
    moveToTrashTitle: 'Переместить в корзину?',
    moveToTrashDescSingle: 'Товар будет перемещён в корзину. Его можно будет восстановить.',
    moveToTrashDescMany: 'товаров будут перемещены в корзину. Их можно будет восстановить.',
    cancel: 'Отмена',
    toastShown: 'Товары показаны',
    toastHidden: 'Товары скрыты',
    toastMovedToTrash: 'Перемещено в корзину',
    toastCopied: 'Товар скопирован',
    toastCopyError: 'Ошибка копирования',
    toastGenericError: 'Произошла ошибка',
    toastProductShown: 'Товар показан',
    toastProductHidden: 'Товар скрыт',
    bulkPrice: 'Цена',
    bulkStock: '± остаток',
    bulkCategory: 'Категория',
    applyPrice: 'Цена',
    applyStock: 'Остаток',
    applyCategory: 'Категория',
    toastPriceSet: 'Цена обновлена',
    toastStockAdjusted: 'Остаток изменён',
    inlineEditHint: 'Нажмите, чтобы изменить',
    errInvalidProduct: 'Некорректный товар',
    errInvalidPrice: 'Некорректная цена',
    errInvalidStock: 'Некорректный остаток',
    errProductNotFound: 'Товар не найден',
    errVariantMatrixPrice: 'Цена берётся из матрицы вариантов — измените в карточке товара',
    errVariantMatrixStock: 'Остаток берётся из матрицы вариантов — измените в карточке товара',
    errNothingSelected: 'Ничего не выбрано',
    errZeroDelta: 'Дельта не может быть 0',
    toastBulkSkippedVariants: 'Пропущено {n} с вариантами (цена/остаток берутся из матрицы вариантов)',
    toastCategorySet: 'Категория обновлена',
    stockHistory: 'Движение склада',
    presetVisible: 'Видимые',
    presetOutOfStock: 'Нет в наличии',
    presetHidden: 'Скрытые',
    presetPopular: 'Популярные',
    duplicateSku: 'Одинаковые артикулы',
    bulkChooseAction: 'Выберите действие',
    bulkActionDiscount: 'Скидка, %',
    bulkDiscountLabel: 'Процент скидки (0 — отменить скидку)',
    bulkDiscountHint: 'Старая цена сохранится, цена снизится на указанный процент. 0 возвращает старую цену.',
    toastDiscountSet: 'Скидка применена',
    exportXlsx: 'Экспорт Excel',
    bulkActionPrice: 'Установить цену',
    bulkActionStock: 'Изменить остаток (±)',
    bulkActionCategory: 'Изменить категорию',
    bulkActionTrash: 'Переместить в корзину',
    bulkActionChars: 'Бренд и характеристики',
    bulkBrandLabel: 'Бренд',
    bulkBrandPlaceholder: 'Например: Samsung',
    bulkCharsHint: 'Характеристика с таким названием будет обновлена, новая — добавлена. Пустые значения игнорируются.',
    bulkCharNamePlaceholder: 'Название',
    bulkCharValuePlaceholder: 'Значение',
    bulkAddChar: 'Добавить характеристику',
    bulkRemoveCharAria: 'Удалить характеристику',
    toastCharsSet: 'Характеристики обновлены',
    errCharsEmpty: 'Укажите бренд или хотя бы одну характеристику',
    bulkPriceLabel: 'Новая цена, ₴',
    bulkStockHint: 'Например: 5 — добавить, -3 — списать',
    bulkCategoryLabel: 'Категория',
    bulkTrashWarning: 'Товары будут перемещены в корзину. Их можно будет восстановить.',
    bulkApplyTo: 'Применить к {n} товаров',
    clearSelection: 'Снять выбор',
    invalidNumber: 'Укажите корректное число',
  },
  categories: {
    title: 'Категории',
    countOne: 'категория',
    countFew: 'категории',
    countMany: 'категорий',
    addCategory: 'Добавить категорию',
    colName: 'Название',
    colImage: 'Фото',
    colSlug: 'Slug',
    colParent: 'Родитель',
    colProducts: 'Товаров',
    colVisibility: 'Видимость',
    colActions: 'Действия',
    none: 'Нет',
    notFound: 'Категорий пока нет',
    showAria: 'Показать категорию',
    hideAria: 'Скрыть категорию',
    visible: 'Видима',
    hidden: 'Скрыта',
    editAria: 'Редактировать',
    deleteAria: 'Удалить',
    editTitle: 'Редактировать категорию',
    newTitle: 'Новая категория',
    dialogHint: 'Название заполняется на двух языках, slug создаётся автоматически.',
    image: 'Изображение категории',
    imageHint: 'Показывается на мобильной странице каталога вместо стандартной иконки.',
    nameRu: 'Название (RU) *',
    nameUk: 'Название (UK) *',
    descriptionRu: 'Описание (RU)',
    descriptionUk: 'Описание (UK)',
    parentCategory: 'Родительская категория',
    cascaderHint: 'Выберите главную категорию, затем дочернюю — до самой конечной.',
    rootPlaceholder: 'Главная категория',
    childPlaceholder: 'Подкатегория',
    productCategoryLabel: 'Категория товара:',
    clearCategoryAria: 'Убрать категорию',
    noneRoot: 'Нет (корневая)',
    sortOrder: 'Порядок сортировки',
    showOnSite: 'Показывать на сайте',
    cancel: 'Отмена',
    save: 'Сохранить',
    create: 'Создать',
    deleteTitle: 'Удалить категорию?',
    deleteDescription: 'будет удалена без возможности восстановления.',
    deleteWithProducts: 'Связи с товарами также будут удалены.',
    delete: 'Удалить',
    toastFillBothLanguages: 'Заполните название на обоих языках',
    toastUpdated: 'Категория обновлена',
    toastCreated: 'Категория создана',
    toastSaveError: 'Ошибка сохранения',
    toastDeleted: 'Категория удалена',
    toastDeleteError: 'Ошибка удаления',
  },
  groups: {
    title: 'Группы товаров',
    subtitle: 'Подборки товаров для витрин и акций. В отличие от категорий, товар может быть во многих группах одновременно — например «Хиты продаж» или «Подарки до 500 грн». Если подборки не нужны, раздел можно не использовать.',
    countOne: 'группа',
    countFew: 'группы',
    countMany: 'групп',
    addGroup: 'Добавить группу',
    colName: 'Название',
    colSlug: 'Slug',
    colProducts: 'Товаров',
    colSortOrder: 'Порядок',
    colStatus: 'Статус',
    colActions: 'Действия',
    notFound: 'Групп пока нет',
    deactivateAria: 'Деактивировать группу',
    activateAria: 'Активировать группу',
    active: 'Активна',
    inactive: 'Неактивна',
    editAria: 'Редактировать',
    deleteAria: 'Удалить',
    editTitle: 'Редактировать группу',
    newTitle: 'Новая группа',
    dialogHint: 'Группы объединяют товары в подборки: «Хиты продаж», «Новинки» и т.д.',
    nameRu: 'Название (RU) *',
    nameUk: 'Название (UK) *',
    descriptionRu: 'Описание (RU)',
    descriptionUk: 'Описание (UK)',
    sortOrder: 'Порядок сортировки',
    isActive: 'Активна',
    cancel: 'Отмена',
    save: 'Сохранить',
    create: 'Создать',
    deleteTitle: 'Удалить группу?',
    deleteDescription: 'будет удалена. Товары останутся, но связи с группой будут удалены.',
    delete: 'Удалить',
    toastFillBothLanguages: 'Заполните название на обоих языках',
    toastUpdated: 'Группа обновлена',
    toastCreated: 'Группа создана',
    toastSaveError: 'Ошибка сохранения',
    toastDeleted: 'Группа удалена',
    toastDeleteError: 'Ошибка удаления',
  },
  media: {
    title: 'Медиатека',
    subtitle: 'Все фото магазина в одном месте: ищите, добавляйте alt-тексты и используйте повторно в товарах.',
    searchPlaceholder: 'Поиск по имени файла или alt-тексту',
    upload: 'Загрузить фото',
    backfill: 'Подтянуть фото товаров и категорий',
    backfillDone: 'Добавлено фото: {{count}}',
    empty: 'Фото ещё нет. Загрузите первое или подтяните существующие фото товаров.',
    altUk: 'Alt-текст (укр)',
    altRu: 'Alt-текст (рус)',
    saveAlt: 'Сохранить alt',
    altSaved: 'Alt-текст сохранён',
    copyUrl: 'Копировать URL',
    urlCopied: 'URL скопирован',
    delete: 'Удалить',
    deleted: 'Фото удалено',
    deleteConfirm: 'Удалить фото из медиатеки вместе с файлом?',
    inUse: 'Фото ещё используется в товарах, статьях или настройках. Сначала уберите его оттуда.',
    pickTitle: 'Выбрать фото из медиатеки',
    pickFromLibrary: 'Из медиатеки',
    pickEmpty: 'В медиатеке ещё нет фото',
    pickMoreHint: 'Показаны последние фото. Более старые ищите по названию.',
    loadMore: 'Показать ещё',
  },
  trash: {
    title: 'Корзина',
    subtitle: 'Удалённые товары. Их можно восстановить или удалить навсегда.',
    restore: 'Восстановить',
    deleteForever: 'Удалить навсегда',
    deleteSelectedTitle: 'Удалить выбранные товары навсегда?',
    deleteSelectedDescription: 'Это действие необратимо. Товары и все связанные данные будут удалены из базы.',
    deleteOneTitle: 'Удалить товар навсегда?',
    cancel: 'Отмена',
    emptyTrash: 'Очистить корзину',
    emptyTrashTitle: 'Очистить корзину полностью?',
    emptyTrashDescription: 'будут удалены безвозвратно.',
    itemOne: 'товар',
    itemFew: 'товара',
    itemMany: 'товаров',
    empty: 'Корзина пуста',
    selectAllAria: 'Выбрать все',
    selectRowAria: 'Выбрать',
    colName: 'Название',
    colSku: 'Артикул',
    colPrice: 'Цена',
    colQuantity: 'Кол-во',
    colDeletedAt: 'Удалён',
    colActions: 'Действия',
    noName: 'Без названия',
    restoreAria: 'Восстановить',
    deleteForeverAria: 'Удалить навсегда',
    toastRestored: 'Восстановлено товаров',
    toastRestoreError: 'Ошибка восстановления',
    toastDeletedForever: 'Удалено навсегда',
    toastDeleteError: 'Ошибка удаления',
    toastEmptied: 'Корзина очищена',
    toastEmptyError: 'Ошибка очистки корзины',
  },
  customers: {
    title: 'Клиенты',
    countOne: 'запись',
    countFew: 'записи',
    countMany: 'записей',
    addCustomer: 'Добавить клиента',
    searchPlaceholder: 'Поиск по имени, телефону или email...',
    reliabilityPlaceholder: 'Надежность',
    anyReliability: 'Любая надежность',
    reliabilityHigh: 'Высокая (80+)',
    reliabilityMedium: 'Средняя (50+)',
    find: 'Найти',
    colCustomer: 'Клиент',
    colContacts: 'Контакты',
    colReliability: 'Надежность',
    colOrders: 'Заказы',
    colTurnover: 'Оборот',
    colLastOrder: 'Последний заказ',
    colActions: 'Действия',
    notFound: 'Клиенты не найдены',
    pageLabel: 'Страница',
    removeTagAria: 'Удалить тег',
    actionsAria: 'Действия',
    edit: 'Редактировать',
    addTag: 'Добавить тег',
    delete: 'Удалить',
    pageOf: 'из',
    back: 'Назад',
    next: 'Вперёд',
    addTagTitle: 'Добавить тег',
    tagPlaceholder: 'Например: VIP, Опт, Постоянный',
    cancel: 'Отмена',
    add: 'Добавить',
    deleteTitle: 'Удалить клиента?',
    deleteDescription: 'будет перемещён в архив (мягкое удаление). Данные сохранятся в базе.',
    toastArchived: 'Клиент перемещён в архив',
    toastDeleteError: 'Не удалось удалить клиента',
    toastTagAdded: 'Тег добавлен',
    toastError: 'Ошибка',
    contactViber: 'Viber',
    contactSkype: 'Skype',
    contactWhatsapp: 'WhatsApp',
    contactTelegram: 'Telegram',
    contactEmail: 'Доп. email',
    contactPhone: 'Доп. телефон',
    dialogEditTitle: 'Редактирование клиента',
    dialogNewTitle: 'Новый клиент',
    dialogHint: 'Основная информация и дополнительные каналы связи.',
    firstName: 'Имя *',
    lastName: 'Фамилия',
    firstNamePlaceholder: 'Олександр',
    lastNamePlaceholder: 'Коваленко',
    mainPhone: 'Основной телефон *',
    email: 'Email',
    reliabilityScore: 'Оценка надежности (0–100)',
    contactChannels: 'Каналы связи',
    addChannel: 'Добавить канал связи',
    noChannels: 'Нет дополнительных каналов связи',
    channelValuePlaceholder: 'Значение',
    removeChannelAria: 'Удалить канал',
    note: 'Заметка',
    notePlaceholder: 'Комментарий о клиенте...',
    save: 'Сохранить',
    saving: 'Сохранение...',
    create: 'Создать клиента',
    toastUpdated: 'Клиент обновлён',
    toastCreated: 'Клиент создан',
    toastSaveError: 'Ошибка сохранения',
  },
  settings: {
    pageTitle: 'Настройки',
    pageSubtitle: 'Конфигурация магазина и интеграций',
    saveButton: 'Сохранить',
    navGeneral: 'Основные',
    navHomepage: 'Главная страница',
    navSeo: 'SEO',
    navDesign: 'Дизайн',
    navBranding: 'Логотип',
    navContacts: 'Контакты',
    navWidget: 'Кнопка связи',
    navChat: 'Онлайн-чат',
    chatEnabled: 'Чат на сайте',
    chatEnabledDesc: 'Открывается из кнопки связи. Не забудьте нажать «Сохранить».',
    chatHours: 'Учитывать рабочие часы',
    chatHoursDesc: 'Вне рабочих часов из вкладки «Контакты» чат предупреждает, что ответ будет позже.',
    chatContact: 'Обязательный контакт',
    chatContactDesc: 'Без телефона или email нельзя отправить первое сообщение.',
    chatGreetingUk: 'Приветствие (укр.)',
    chatGreetingRu: 'Приветствие (рус.)',
    chatOfflineUk: 'Когда нет на связи (укр.)',
    chatOfflineRu: 'Когда нет на связи (рус.)',
    chatTelegram: 'Ответы из Telegram',
    chatTelegramDesc: 'Используется бот из вкладки «Уведомления».',
    chatConnect: 'Подключить',
    chatOperators: 'Операторы',
    chatOperatorsDesc: 'Люди, которые только отвечают в чате. Добавьте человека и отправьте ему ссылку. Он откроет её и нажмёт «Старт» в боте. Ссылка одноразовая. Имя видит покупатель.',
    chatLinked: 'Telegram подключён',
    chatNotLinked: 'Ещё не открыл ссылку',
    chatOperatorActive: 'Получает сообщения',
    chatStaff: 'сотрудник, управляет магазином из бота',
    chatOperatorRemove: 'Удалить оператора',
    chatLinkLabel: 'Ссылка для оператора',
    chatCopy: 'Скопировать ссылку',
    chatCopied: 'Скопировано',
    chatOperatorName: 'Имя оператора',
    chatOperatorAdd: 'Добавить',
    chatBot: {
      no_token: 'сначала сохраните токен бота во вкладке «Уведомления».',
      bad_token: 'Telegram не принимает токен бота. Проверьте его во вкладке «Уведомления».',
      no_https: 'нужен адрес сайта с https. Укажите его во вкладке SEO.',
      foreign: 'сообщения этого бота уже получает другая программа ({host}). Создайте для магазина отдельного бота в @BotFather.',
      off: 'ответы ещё не подключены.',
      on: 'подключено, ответы из Telegram приходят на сайт.',
      network: 'Telegram сейчас не отвечает.',
    },
    navSocial: 'Соцсети',
    navEmail: 'Email',
    navNotifications: 'Уведомления',
    navAds: 'Google Ads / Analytics',
    navGoogleAuth: 'Вход через Google',
    navProm: 'Prom.ua',
    navStorage: 'Хранилище фото',
    navSystem: 'Система',
    groupStore: 'Магазин',
    groupAppearance: 'Внешний вид',
    groupContacts: 'Контакты',
    groupMarketing: 'Маркетинг',
    groupIntegrations: 'Интеграции',
    groupSystem: 'Система',
    cacheTitle: 'Кеш сайта',
    cacheDesc:
      'Витрина кеширует каталог, страницы товаров, настройки и отзывы, чтобы работать быстро. Если после изменений (импорт товаров, правки напрямую в базе) на сайте видны старые данные — очистите кеш вручную.',
    clearCacheLabel: 'Очистить кеш',
    clearCacheHint: 'Сбрасывает кеш каталога, товаров, категорий, отзывов и настроек',
    clearCacheButton: 'Очистить кеш',
    toastCacheCleared: 'Кеш очищен — витрина обновится при следующем открытии страниц',
    toastCacheClearError: 'Не удалось очистить кеш',
    storeNameLabel: 'Название магазина',
    storeDescLabel: 'Описание',
    openCartTitle: 'Открывать корзину после добавления',
    openCartDesc: 'Автоматически показывать корзину при добавлении товара',
    storefrontCacheTitle: 'Кэш витрины для слабого VPS',
    storefrontCacheDesc:
      'Держать ответы каталога, товара и категорий 1 час. Снижает нагрузку на Postgres. Цена и остаток могут отставать до часа, пока не сохраните товар в админке. Корзина и оформление остаются живыми.',
    sessionBindingTitle: 'Защита сессии от кражи (анти-стиллер)',
    sessionBindingDesc:
      'Привязывает сессию админки к IP и браузеру. Если куки украдут стиллером и попробуют зайти с другого ПК — сессия сгорит, нужно будет войти заново. Отключите, если у вас часто меняется IP (мобильный интернет).',
    minOrderTitle: 'Минимальная сумма заказа',
    minOrderDesc: 'Запретить оформление заказа, если сумма товаров меньше порога',
    minOrderAmountLabel: 'Минимальная сумма, ₴',
    heroTitle: 'Hero-блок главной страницы',
    heroDesc:
      'Большой баннер вверху главной страницы: бейдж, заголовок, описание, кнопка и картинка. В стандартном шаблоне вместо него стоит карусель, отсюда берётся только текст кнопки. Пустые поля показывают стандартный текст. Тексты задаются отдельно для каждого языка.',
    heroSlidesTitle: 'Слайды hero-карусели',
    heroSlidesDesc:
      'Карусель из 4 слайдов под главным баннером: бейдж, заголовок, описание, кнопка и картинка. Пустые поля показывают стандартный текст. Тексты задаются отдельно для каждого языка.',
    localeUk: 'Українська',
    localeRu: 'Русский',
    heroBadgeLabel: 'Бейдж',
    heroBadgeHint: 'Маленькая надпись над заголовком.',
    heroTitleLabel: 'Заголовок',
    heroTextLabel: 'Описание',
    heroButtonLabel: 'Текст кнопки',
    heroButtonHint: 'Кнопка всегда ведёт в каталог.',
    heroLinkLabel: 'Куда ведёт кнопка',
    heroLinkHint: 'Страница магазина, например /category/kresla, или полный адрес с https://. Пусто — каталог.',
    heroImageLabel: 'Картинка hero-блока',
    heroImageHint:
      'Загрузите изображение с устройства или вставьте ссылку. Пусто — стандартная картинка. Общая для обоих языков, рекомендуемое соотношение 4:3.',
    benefitsTitle: 'Блок преимуществ',
    benefitsDesc:
      '4 карточки под hero-блоком (доставка, гарантия, оплата, поддержка). Иконки фиксированы, тексты редактируются. Пустые поля показывают стандартный текст. Пустой текст о доставке и оплате магазин составит сам из включённых способов.',
    benefitTitleLabel: 'Заголовок',
    benefitTextLabel: 'Описание',
    benefitIconLabel: 'Иконка',
    benefitIconHint: 'Загрузите изображение с устройства или вставьте ссылку. Пусто — стандартная иконка.',
    domainLabel: 'Домен магазина',
    domainHint:
      'Канонический адрес сайта. Используется в sitemap.xml, robots.txt, канонических ссылках и Open Graph. Если пусто — определяется автоматически по хостингу.',
    metaTitleLabel: 'Meta title',
    onlineStoreSuffix: '— интернет-магазин',
    charsCount: 'символов',
    metaDescLabel: 'Meta description',
    metaDescPlaceholder: 'Описание магазина для результатов поиска Google',
    keywordsLabel: 'Ключевые слова',
    keywordsPlaceholder: 'электроника, смартфоны, наушники',
    keywordsHint: 'Через запятую.',
    gscHint: 'Значение content из meta-тега подтверждения владения сайтом.',
    gscPlaceholder: 'Код подтверждения (google-site-verification)',
    indexingTitle: 'Индексация в поисковых системах',
    indexingDesc: 'Выключите, чтобы скрыть сайт из Google (noindex) до запуска',
    templateTitle: 'Шаблон витрины',
    templateDesc: 'Выберите оформление магазина. Изменения применяются ко всей витрине после сохранения.',
    premiumBadge: 'Премиум',
    nicheTemplatesTitle: 'Нишевые темы',
    baseTemplatesTitle: 'Базовые темы',
    adminThemeTitle: 'Тема админ-панели',
    adminThemeDesc: 'Цветовое оформление самой админ-панели. Применяется сразу после сохранения.',
    defaultLangTitle: 'Язык по умолчанию',
    defaultLangDesc: 'Язык, предлагаемый новым посетителям при первом входе.',
    localePromptTitle: 'Первый выбор языка',
    localePromptDesc: 'Модальное окно спрашивает язык. Либо магазин сам ставит язык браузера (украинский / русский) и больше не показывает попап.',
    localePromptBrowser: 'Автоматически по языку браузера',
    localePromptModal: 'Показывать модальное окно',
    imageReplace: 'Заменить',
    imageChooseFile: 'Выбрать файл',
    imageDelete: 'Удалить',
    imageReplaceAria: 'Заменить',
    imageUploadAria: 'Загрузить',
    imageUrlPlaceholder: 'или вставьте ссылку https://...',
    imageUploadError: 'Ошибка загрузки',
    logoLabel: 'Логотип',
    logoHint:
      'Загрузите изображение с устройства или вставьте ссылку. Отображается в шапке админ-центра и магазина.',
    faviconLabel: 'Favicon',
    faviconHint: 'Значок сайта во вкладке браузера и в меню админ-центра (квадрат, от 64×64). Загрузите файл или вставьте ссылку.',
    ogImageLabel: 'Картинка для ссылки (Open Graph)',
    ogImageHint:
      'Показывается в превью, когда ссылку на сайт отправляют в Telegram, Viber, Instagram, Slack и т.п. (1200×630). Если не загружено — используется картинка по умолчанию.',
    phonesTitle: 'Телефоны',
    phonesDesc: 'Можно добавить до 3 номеров. Отображаются в футере магазина.',
    removePhoneAria: 'Удалить номер',
    addPhoneButton: 'Добавить номер',
    addressTitle: 'Адрес магазина',
    addressOptional: '(необязательно)',
    addressPlaceholder: 'г. Киев, ул. Крещатик, 1',
    hoursTitle: 'Время работы',
    dayOff: 'Выходной',
    weekMon: 'Понедельник',
    weekTue: 'Вторник',
    weekWed: 'Среда',
    weekThu: 'Четверг',
    weekFri: 'Пятница',
    weekSat: 'Суббота',
    weekSun: 'Воскресенье',
    widgetTitle: 'Плавающая кнопка связи',
    widgetDesc: 'Кнопка в правом нижнем углу магазина с быстрыми контактами',
    channelsLabel: 'Каналы:',
    enableAllButton: 'Включить все',
    disableAllButton: 'Отключить все',
    widgetFootnote:
      'Кнопка появляется на витрине только если включён общий переключатель и есть хотя бы один активный канал с заполненным значением.',
    channelPhoneLabel: 'Телефон',
    channelPhoneHint: 'Звонок откроется в приложении телефона',
    channelWhatsappLabel: 'WhatsApp',
    channelWhatsappHint: 'Номер в международном формате',
    channelTelegramLabel: 'Telegram',
    channelTelegramHint: 'Имя пользователя или полная ссылка t.me',
    channelTelegramPlaceholder: '@username или ссылка',
    channelViberLabel: 'Viber',
    channelViberHint: 'Номер телефона Viber',
    channelEmailLabel: 'Email',
    channelEmailHint: 'Откроется почтовый клиент',
    emailTestSaveFirst: 'Сначала сохраните настройки: письмо отправляется с сохранёнными.',
    emailTestEmpty: 'Укажите email для теста',
    emailTestError: 'Ошибка отправки',
    emailTestTitle: 'Тестовое письмо',
    emailTestDesc: 'Отправить тестовое письмо через сохранённые SMTP-настройки',
    emailTestButton: 'Отправить',
    emailToggleTitle: 'Email-уведомления',
    emailToggleDesc: 'Отправлять письма клиентам о заказах',
    providerLabel: 'Провайдер',
    fromNameLabel: 'Имя отправителя',
    fromEmailLabel: 'Email отправителя',
    smtpHostLabel: 'SMTP хост',
    smtpPortLabel: 'SMTP порт',
    smtpUserLabel: 'SMTP логин',
    smtpPasswordLabel: 'SMTP пароль',
    smtpTip:
      'Совет: для безопасности храните пароль SMTP в переменной окружения SMTP_PASSWORD. Тогда письма будут отправляться автоматически.',
    dkimTitle: 'DKIM-подпись (антиспам)',
    dkimDesc:
      'Нужна только если ваш SMTP-сервер сам не подписывает письма. Gmail и SendGrid подписывают автоматически — оставьте поля пустыми.',
    dkimSelectorLabel: 'DKIM селектор',
    dkimKeyLabel: 'DKIM приватный ключ (PEM)',
    dnsBoxTitle: 'Чтобы письма не попадали в спам — настройте DNS домена отправителя:',
    dnsSpf: 'TXT-запись: v=spf1 include:_spf.google.com ~all (для Gmail; для другого SMTP — include вашего провайдера)',
    dnsDkim:
      'включите подпись у провайдера (Gmail: Admin console → Apps → Google Workspace → Gmail → Authenticate email) и добавьте выданную TXT-запись',
    dnsDmarc: 'TXT-запись _dmarc.ваш-домен: v=DMARC1; p=quarantine; rua=mailto:admin@ваш-домен',
    dnsImportant:
      '«Email отправителя» должен совпадать с SMTP-логином, иначе письмо уйдёт от имени логина (иное значение станет адресом для ответов)',
    dnsImportantLabel: 'Важно',
    notifSectionTitle: 'Уведомления о новых заказах',
    notifSectionDesc:
      'Кому и как сообщать, когда покупатель оформил заказ. Для писем должна быть настроена вкладка Email (SMTP).',
    customerEmailTitle: 'Письмо покупателю',
    customerEmailDesc: 'Подтверждение заказа на email покупателя (если он его указал)',
    adminEmailTitle: 'Письмо администратору',
    adminEmailDesc: 'Оповещение о каждом новом заказе',
    adminEmailLabel: 'Email администратора',
    adminEmailPlaceholder: 'Пусто = адрес из настроек SMTP',
    telegramTitle: 'Telegram администратору',
    telegramDesc: 'Мгновенное сообщение о заказе в личку или группу',
    telegramTokenLabel: 'Токен бота',
    tgTokenSteps: 'Напишите /newbot и скопируйте сюда токен, который даст',
    tgConnect: 'Подключить бота',
    tgChangeToken: 'Заменить бота',
    tgBotOn: 'бот подключён.',
    tgBadToken: 'Telegram не принимает сохранённый токен. Вставьте новый.',
    tgWhere: 'Куда приходят заказы и предупреждения',
    tgGroup: 'Группа',
    tgNobody: 'Пока никуда. Подключите свой Telegram или группу.',
    tgUnreachable: 'Бот не может писать в сохранённый чат. Подключите его снова.',
    tgLinkGroup: 'Подключить группу',
    tgManual: 'Канал, Chat ID вручную, замена бота',
    tgDone: 'Готово! Уведомления будут приходить сюда.',
    telegramChatIdLabel: 'Chat ID',
    telegramChatIdHint:
      'Нужен только для канала: добавьте бота администратором и впишите @название канала. Затем нажмите «Сохранить».',
    telegramChatIdPlaceholder: '@my_channel или -100123456789',
    testButton: 'Отправить тест',
    remindersTitle: 'Автоматические сообщения',
    remindersDesc: 'Магазин отправляет их сам, проверка каждые 15 минут. В каждом письме есть ссылка «не получать».',
    remindersMailOff: 'Письма отключены во вкладке Email, поэтому покупателям ничего не отправляется.',
    stockAlertTitle: 'Товар снова в наличии',
    stockAlertDesc: 'Форма «Сообщить, когда появится» на товаре, которого нет, и письмо после поступления',
    cartReminderTitle: 'Напоминание о корзине',
    cartReminderDesc: 'Одно письмо в неделю тому, кто оставил email и не оформил заказ. Только днём',
    cartReminderLabel: 'Через сколько часов',
    reviewRequestTitle: 'Просьба об отзыве',
    reviewRequestDesc: 'Письмо после выполненного заказа. Отзыв из письма получает отметку «Покупка подтверждена»',
    reviewRequestLabel: 'Через сколько дней',
    lowStockAlertTitle: 'Низкие остатки в Telegram',
    lowStockAlertDesc: 'О каждом товаре один раз, пока его не пополнят. Нужен включённый Telegram выше',
    lowStockAlertLabel: 'Сообщать, когда осталось штук',
    toastTelegramSent: 'Тестовое сообщение отправлено в Telegram',
    toastTelegramError: 'Ошибка отправки',
    convTitle: 'Отслеживание конверсий',
    convDesc: 'Google Ads conversion tracking',
    conversionIdLabel: 'Conversion ID',
    conversionLabelLabel: 'Conversion Label',
    gaTitle: 'Google Analytics (GA4)',
    gaDesc: 'Просмотры страниц, товаров, добавления в корзину, покупки — воронка продаж прямо в GA4',
    gaMeasurementLabel: 'Measurement ID',
    gaHint: 'Найдите в Google Analytics: Администратор → Потоки данных → ваш веб-поток.',
    gaServerHint:
      'Если на сервере задан GA4_MEASUREMENT_ID с таким же ID, покупки отправляет только сайт: сервер молчит, чтобы они не считались дважды.',
    enhancedConvTitle: 'Enhanced Conversions',
    enhancedConvDesc:
      'Отправляет захешированный email/телефон покупателя вместе с конверсией покупки — Google точнее сопоставляет конверсии с аккаунтами и лучше оптимизирует ставки. Работает только вместе с конверсией выше.',
    merchantTitle: 'Google Merchant Center',
    merchantDesc:
      'Товарный фид для Google Shopping/Merchant Center. Добавьте эту ссылку в Merchant Center (Продукты → Фиды → «Заданное время получения»), она обновляется автоматически:',
    merchantLocaleNote: 'Для отдельного фида на русском добавьте ?locale=ru к ссылке.',
    reviewsMerchantIdLabel: 'ID Merchant Center для отзывов покупателей',
    reviewsMerchantIdHint: 'После заказа Google предложит покупателю оценить магазин. Сначала включите Customer Reviews в Merchant Center. Пусто — выключено.',
    merchantCategoryLabel: 'Категория товара Google (google_product_category)',
    merchantCategoryPlaceholder: 'Например: Electronics > Communications > Telephony > Mobile Phones',
    merchantCategoryHint:
      'Без категории Google часто ограничивает показы или отклоняет товары в Shopping. Список категорий: google.com/basepages/producttype/taxonomy-with-ids.ru-RU.txt',
    merchantShippingPriceLabel: 'Фиксированная стоимость доставки в фиде',
    merchantShippingPricePlaceholder: 'Например: 80.00 UAH',
    merchantShippingCountryLabel: 'Страна доставки (ISO, напр. UA)',
    copyButton: 'Копировать',
    toastCopied: 'Скопировано',
    toastCopyFailed: 'Не удалось скопировать: выделите адрес и скопируйте вручную',
    googleAuthTitle: 'Вход через Google (OAuth 2.0)',
    googleAuthDescPrefix: 'Ключи создаются в',
    googleAuthDescLink: 'Google Cloud Console',
    googleAuthDescSuffix:
      '(APIs & Services → Credentials → OAuth client ID, тип «Web application»). Хранятся в базе данных магазина и применяются без перезапуска сервера.',
    googleAuthToggleTitle: 'Кнопка «Войти через Google»',
    googleAuthToggleConfigured: 'Показывать кнопку в окне входа и регистрации',
    googleAuthToggleNotConfigured: 'Заполните Client ID и Client Secret, чтобы включить',
    clientIdLabel: 'Client ID',
    clientSecretLabel: 'Client Secret',
    showSecretAria: 'Показать секрет',
    hideSecretAria: 'Скрыть секрет',
    secretHint: 'Секрет хранится в базе данных. Не передавайте его третьим лицам.',
    secretSavedHint: 'Секрет уже сохранён. Оставьте поле пустым, чтобы не менять его.',
    redirectTitle: 'Redirect URI для Google Console',
    redirectHint: 'Добавьте этот адрес в «Authorized redirect URIs» вашего OAuth-клиента.',
    promTitle: 'Интеграция с Prom.ua',
    promDescPrefix: 'Персональный API-токен создаётся в',
    promDescLink: 'кабинете продавца Prom',
    promDescSuffix:
      '(Настройки → Управление API-ключами). Цены, наличие и характеристики тянутся из Prom и обновляют товары на сайте. Сопоставление товаров — по Prom ID.',
    promToggleTitle: 'Синхронизация с Prom',
    promToggleOn: 'Включено — данные обновляются по расписанию',
    promToggleOff: 'Вставьте API-токен, чтобы включить',
    promTokenLabel: 'API-токен',
    promTokenHint: 'Токен хранится зашифрованным в базе данных. Не передавайте его третьим лицам.',
    promSyncPricesLabel: 'Цены',
    promSyncPricesHint: 'Обновлять цену товара из Prom',
    promSyncStockLabel: 'Наличие',
    promSyncStockHint: 'Обновлять остаток и статус наличия из Prom',
    promSyncCharacteristicsLabel: 'Характеристики',
    promSyncCharacteristicsHint: 'Дополнять пустые или битые характеристики данными из Prom (заполненные не трогаем)',
    promLastSyncLabel: 'Последняя синхронизация',
    promNeverSynced: 'Ещё не выполнялась',
    promSyncNowButton: 'Синхронизировать сейчас',
    promSyncing: 'Синхронизация…',
    promSyncStarted: 'Синхронизация запущена',
    promSyncError: 'Ошибка синхронизации',
    promIntervalLabel: 'Интервал автосинхронизации',
    promIntervalHint: 'Как часто обновлять данные из Prom автоматически. Работает сразу после включения — без настроек на сервере.',
    promTokenSaved: 'Токен сохранён — поле показывается пустым из соображений безопасности.',
    promSyncDisconnected: 'Соединение прервано (таймаут), но синхронизация продолжается на сервере. Подождите минуту, обновите страницу и проверьте «Последнюю синхронизацию».',
    storageTitle: 'Хранилище фото товаров',
    storageDesc: 'Где хранятся фото товаров. Локально — на диске сервера (или Vercel Blob). S3 — во внешнем бакете: Cloudflare R2 (рекомендуется, 10 ГБ бесплатно и бесплатная отдача), Backblaze B2 или AWS S3.',
    storageDriverLabel: 'Хранилище',
    storageDriverLocal: 'Локально на сервере',
    storageDriverS3: 'S3-совместимый бакет (R2 / B2 / S3)',
    storageEndpointLabel: 'Endpoint',
    storageEndpointHint: 'Для R2: https://<account-id>.r2.cloudflarestorage.com',
    storageRegionLabel: 'Регион',
    storageBucketLabel: 'Bucket',
    storageAccessKeyLabel: 'Access Key ID',
    storageSecretKeyLabel: 'Secret Access Key',
    storageSecretHint: 'Хранится зашифровано. Пустое поле — оставить сохранённый ключ.',
    storagePublicUrlLabel: 'Публичный URL',
    storagePublicUrlHint: 'Откуда витрина грузит фото: публичный URL бакета R2 или собственный домен, напр. https://img.example.com',
    storageTestButton: 'Проверить подключение',
    storageTesting: 'Проверка…',
    storageTestOk: 'Подключение к бакету работает',
    storageTestError: 'Не удалось подключиться к бакету',
    storageLocalInfo: 'На диске сервера сейчас файлов фото: {{count}} ({{size}})',
    storageMigrateButton: 'Перенести фото с диска в бакет',
    storageMigrating: 'Перенос…',
    storageMigrateDone: 'Скопировано файлов: {{copied}}, обновлено ссылок: {{rewritten}}. Файлы на диске сохранены.',
    storageMigrateError: 'Ошибка переноса фото',
    storageCleanupButton: 'Удалить неиспользуемые фото',
    storageCleanupInfo: 'Неиспользуемых файлов: {{count}} ({{size}}). Используется: {{used}}.',
    storageCleanupConfirm: 'Удалить {{count}} неиспользуемых файлов фото ({{size}})? Файлы, на которые ссылается магазин, не трогаются. Действие нельзя отменить.',
    storageCleanupDone: 'Удалено неиспользуемых файлов: {{count}}',
    storageCleanupError: 'Ошибка очистки фото',
    storageSaveFirstHint: 'Сначала сохраните настройки кнопкой «Сохранить» вверху, затем переносите фото.',
    navCheckbox: 'ПРРО Checkbox',
    checkboxTitle: 'ПРРО Checkbox',
    checkboxDesc: 'Фискальные чеки через программный РРО Checkbox. Чек пробивается только после успешной оплаты заказа: автоматически после подтверждённой онлайн-оплаты, а для наложенного платежа — кнопкой в карточке заказа после отметки «оплачено». После возврата денег автоматически пробивается чек возврата.',
    checkboxEnabled: 'Фискализация включена',
    checkboxEnabledHint: 'Выключено — чеки не пробиваются, заказы работают как раньше.',
    checkboxTestMode: 'Тестовая среда',
    checkboxTestModeHint: 'api.checkbox.in.ua вместо боевого api.checkbox.ua. Для проверки с тестовой кассой.',
    checkboxLicenseLabel: 'Ключ лицензии кассы',
    checkboxPinLabel: 'PIN кассира',
    checkboxSecretHint: 'Хранится зашифровано. Пустое поле — оставить сохранённое значение.',
    checkboxAutoShift: 'Открывать смену автоматически',
    checkboxAutoShiftHint: 'Если смена закрыта, открыть её перед пробитием чека.',
    checkboxPaymentLabelLabel: 'Метка оплаты на чеке',
    checkboxTestButton: 'Проверить подключение',
    checkboxTestOk: 'Подключение к Checkbox работает',
    checkboxShiftLabel: 'Смена',
    checkboxShiftOpened: 'открыта',
    checkboxShiftClosed: 'закрыта',
    checkboxShiftOpen: 'Открыть смену',
    checkboxShiftClose: 'Закрыть смену (Z-отчёт)',
    checkboxShiftRefresh: 'Обновить статус',
    checkboxError: 'Ошибка Checkbox',
    uploadErrorDefault: 'Ошибка загрузки',
    toastSettingsSaved: 'Настройки сохранены',
    toastSettingsSaveError: 'Ошибка сохранения',
    toastNeedsMigration: 'Сначала обновите базу данных: Админка → Обновления → «Проверить версию БД», затем сохраните ещё раз.',
  },
  updates: {
    title: 'Обновления',
    subtitle: 'Текущая версия системы и проверка новых релизов',
    currentVersionLabel: 'Текущая версия',
    latestVersionLabel: 'Последняя версия',
    upToDate: 'Установлена последняя версия',
    updateAvailable: 'Доступно обновление',
    checkErrorTitle: 'Не удалось проверить обновления',
    checkErrorDesc: 'Проверьте подключение к интернету и попробуйте снова.',
    changelogLink: 'Что нового',
    recheckButton: 'Проверить снова',
    updateButton: 'Обновить',
    updatingButton: 'Обновление…',
    updateStartedTitle: 'Обновление запущено',
    updateStartedDesc:
      'Система загружает новую версию и перезапустится автоматически — это займёт около минуты. Страница будет недоступна короткое время.',
    updateErrorTitle: 'Не удалось запустить обновление',
    updateErrorDesc: 'Попробуйте ещё раз или обновите вручную на сервере.',
    updateBackupFailed: 'Не удалось сделать резервную копию базы, поэтому обновление не запущено. Подробности в журнале ошибок.',
    updateBackupRunning: 'Сейчас создаётся резервная копия базы. Запустите обновление через несколько минут.',
    updaterNotConfigured: 'Обновление одним кликом работает только на Docker-сервере (sidecar UPDATER_URL). На Vercel деплой идёт с GitHub — подтяните main и дождитесь сборки, или обновите вручную.',
    dbSchemaTitle: 'База данных',
    dbSchemaDesc: 'Проверьте и примените актуальную схему базы данных.',
    dbChecking: 'Проверка версии базы данных…',
    dbCheckButton: 'Проверить версию БД',
    dbVersionLabel: 'Версия в приложении',
    dbAppliedAtLabel: 'Последнее применение',
    dbNeverApplied: 'Ещё не применено через админку',
    dbUpToDate: 'Схема базы данных актуальна',
    dbUpdateAvailable: 'Доступна миграция базы данных',
    dbApplyButton: 'Применить миграцию',
    dbApplying: 'Применение…',
    dbAppliedTitle: 'Миграция применена',
    dbAppliedDesc: 'Схема базы данных обновлена.',
    dbCheckError: 'Не удалось проверить схему базы данных.',
    dbApplyErrorTitle: 'Не удалось применить миграцию',
    dbApplyErrorDesc: 'Проверьте подключение к базе данных и попробуйте снова.',
  },
  delivery: {
    pageTitle: 'Методы доставки',
    pageSubtitle: 'Настройка служб доставки для интернет-магазина',
    npDesc: 'Поиск отделений и почтоматов через API',
    npApiKeyLabel: 'API-ключ Нова Пошта',
    npApiKeyPlaceholder: 'Введите ключ из личного кабинета',
    npApiKeyHintReal: 'Поиск выполняется через реальный API Нова Пошта.',
    npApiKeyHintDemo: 'Без ключа доступен демо-режим с примерами отделений.',
    npCheckTitle: 'Проверка получения: отделения и почтоматы',
    npSenderPhoneLabel: 'Телефон отправителя',
    npDefaultWeightLabel: 'Вес по умолч. (кг)',
    npCodLabel: 'Наложенный платёж в ТТН',
    npPayerLabel: 'Кто платит за доставку',
    priceLabel: 'Цена доставки для покупателя, ₴',
    freeFromLabel: 'Бесплатно от суммы, ₴',
    priceHint: 'Цена добавляется к сумме заказа, а в ТТН плательщиком становится продавец. Пусто — покупатель платит по тарифам перевозчика.',
    npPayerSender: 'Продавец',
    npPayerRecipient: 'Получатель',
    npPayerHint: 'Покупателю на сайте показано «по тарифам перевозчика». Если доставку оплачивает он, выберите «Получатель». Для отдельного заказа это можно изменить перед созданием ТТН.',
    npCodUnset: 'Не выбрано',
    npCodTransfer: 'Денежный перевод',
    npCodControl: 'Контроль оплаты (по договору с НП)',
    npCodManual: 'Не добавлять, оформляю сам',
    npCodHint:
      'Как Новая Почта забирает деньги за неоплаченные заказы с наложенным платежом. Сумма в ТТН равна сумме заказа, округлённой до гривны.',
    npCodRequired:
      'Заказ с наложенным платежом: сначала выберите в «Доставка → Нова Пошта», как забирать деньги. Без суммы в ТТН посылку отдадут бесплатно.',
    npPullFromCabinet: 'Подтянуть из кабинета',
    npSenderPulled: 'Реквизиты отправителя подтянуты',
    npWeightInvalid: 'Укажите вес числом больше нуля, например 0.5',
    npPullHint:
      '«Подтянуть из кабинета» сразу собирает Ref-ы. ТТН с карточки тоже подтянет и сохранит их, если поля пустые. Вес берётся из карточек товаров, иначе — значение ниже.',
    npCitySenderRef: 'Ref города отправителя',
    npSenderRef: 'Ref отправителя',
    npSenderAddressRef: 'Ref адреса отправителя',
    npContactSenderRef: 'Ref контакта отправителя',
    courierTitle: 'Курьер',
    zoneTitle: 'Куда доставляет курьер',
    zoneAll: 'Куда угодно',
    zoneCities: 'Выбранные города',
    zoneCircle: 'Расстояние от адреса',
    zoneArea: 'Область, нарисованная раньше',
    zoneCitiesHint: 'Впишите город или село и нажмите «Добавить». Подсказки можно не выбирать, название сохранится так, как вы его ввели.',
    zoneCity: 'Город или село',
    zoneCityPlaceholder: 'Например, Бровары',
    zoneAdd: 'Добавить',
    zoneRemove: 'Убрать {city}',
    zoneFull: 'Слишком много городов. Уберите лишние или задайте расстояние от адреса',
    zoneCircleHint: 'Укажите улицу, откуда едет курьер, и на какое расстояние он доставляет.',
    zoneStreet: 'Улица',
    zoneStreetPlaceholder: 'Начните вводить название',
    zoneFrom: 'Откуда едет курьер: {address}',
    zoneFromOld: 'Откуда едет курьер: точка, поставленная раньше на карте',
    zoneNoPlace: 'Не удалось определить место. Выберите город из списка подсказок и попробуйте ещё раз',
    zoneRough: 'В справочнике нет точки этой улицы, поэтому расстояние считаем от центра города.',
    zoneAreaHint: 'Эта область продолжает действовать. Чтобы изменить её, выберите города или расстояние от адреса.',
    zoneNote: 'За пределами этой зоны сайт предложит Новую Почту.',
    zoneCitiesInvalid: 'Добавьте хотя бы один город',
    zoneCircleInvalid: 'Укажите город, улицу и расстояние в километрах',
    zoneKm: 'Расстояние, км',
    npCourierTitle: 'Курьер Новой Почты',
    npCourierDesc: 'На дом по всей Украине',
    npCourierToggle: 'Показывать курьера Новой Почты',
    npCourierToggleDesc: 'ТТН для таких заказов сайт не создаёт: оформите её сами и впишите номер в заказ.',
    npCourierOn: 'Курьер Новой Почты включён',
    npCourierOff: 'Курьер Новой Почты выключен',
    npCourierPriceHint: 'Пусто: покупатель платит Новой Почте по её тарифу.',
    courierDesc: 'Ваш курьер или служба доставки по адресу покупателя',
    courierToggle: 'Показывать курьера при оформлении',
    courierCash: 'Оплата курьеру при получении',
    courierCashHint: 'Работает, если в «Платежи» включён наложенный платёж.',
    courierNoteUk: 'Где и когда возит, на украинском',
    courierNoteRu: 'То же на русском',
    courierNoteHint: 'Покупатель видит это под названием способа. Например: «Киев, ежедневно с 10 до 20».',
    courierPriceHint: 'Пусто: покупатель видит, что цену доставки сообщит менеджер.',
    courierGoogle: 'Подсказки адресов Google',
    courierGoogleHint: 'Покупатель начинает вводить улицу и выбирает адрес из списка. Нужен ключ с включённым Places API (New) и платёжным аккаунтом. Ограничьте ключ этим API и IP-адресом сервера. Без ключа адрес вводят вручную.',
    courierKey: 'Ключ Google',
    courierDaily: 'Запросов в сутки, не больше',
    courierDailyHint: 'Ключи работают по очереди: когда у одного закончился лимит или Google его не принимает, берётся следующий. 0 выключает ключ. Google даёт 10 000 бесплатных запросов в месяц на один платёжный аккаунт, а не на ключ: для ключей одного аккаунта держите вместе до 300 в сутки.',
    courierDailyInvalid: 'Укажите количество запросов целым числом',
    courierCheck: 'Проверить ключ',
    courierKeyWorks: 'Ключ работает: {address}',
    courierKeyAdd: 'Добавить ключ',
    courierKeyRemove: 'Убрать',
    courierKeyUsed: 'За сутки использовано: {used}',
    ukrDesc: 'Доставка почтовыми отделениями Укрпошты',
    ukrToggleLabel: 'Доставка Укрпоштой',
    ukrToggleDesc: 'Клиенты смогут выбрать доставку Укрпоштой при оформлении',
    toastUkrEnabled: 'Укрпошта включена',
    toastUkrDisabled: 'Укрпошта отключена',
    badgeActive: 'Активна',
    badgeRequired: 'Обязательная',
    badgeDisabled: 'Отключена',
    searchDemoBadge: 'Демо-режим (укажите API-ключ для реальных данных)',
    searchStep1Label: '1. Город получения',
    searchCityPlaceholder: 'Начните вводить город, например Київ',
    searchFindButton: 'Найти',
    searchRegionSuffix: 'обл.',
    searchStep2LabelPrefix: '2. Пункт выдачи в городе',
    searchTabBranch: 'Отделения',
    searchTabPostomat: 'Почтоматы',
    searchWhFilterPlaceholder: 'Фильтр по номеру или адресу',
    searchLoading: 'Загрузка...',
    searchNothingFound: 'Ничего не найдено',
    searchMaxWeightPrefix: 'до',
    searchMaxWeightSuffix: 'кг',
  },
  payments: {
    pageTitle: 'Платежи',
    pageSubtitle: 'Приём оплат и возврат средств через WayForPay, Monobank и LiqPay',
    tabProcessing: 'Обработка',
    tabMethods: 'Способы оплаты',
    tabGateways: 'Шлюзы',
    statusCreated: 'Создан',
    statusPending: 'Ожидает оплаты',
    statusPaid: 'Оплачен',
    statusPartiallyRefunded: 'Частичный возврат',
    statusRefunded: 'Возвращён',
    statusFailed: 'Ошибка',
    statusExpired: 'Истёк',
    statTotal: 'Всего платежей',
    statPaid: 'Оплачено',
    statRefunded: 'Возвращено',
    statPending: 'В ожидании',
    createButton: 'Создать платёж',
    colOrder: 'Заказ',
    colGateway: 'Шлюз',
    colAmount: 'Сумма',
    colStatus: 'Статус',
    colCustomer: 'Клиент',
    colDate: 'Дата',
    colActions: 'Действия',
    emptyPayments: 'Платежей пока нет',
    refundedPrefix: 'возврат',
    refundPendingPrefix: 'ожидается возврат',
    refundReturned: 'Деньги возвращены',
    refundNotReturned: 'Деньги не возвращены',
    refundReturnedConfirm: 'В кабинете платёжной системы видно, что деньги возвращены?',
    refundNotReturnedConfirm: 'В кабинете платёжной системы этого возврата нет? Если он есть, покупатель может получить деньги дважды.',
    openPayment: 'Открыть оплату',
    refreshStatus: 'Обновить статус',
    markPaid: 'Отметить оплаченным',
    refundAction: 'Возврат средств',
    newPaymentTitle: 'Новый платёж',
    newPaymentDesc: 'Создаётся счёт в выбранном шлюзе и формируется ссылка на оплату.',
    noActiveGateways: 'Нет активных шлюзов. Активируйте WayForPay или Monobank во вкладке «Шлюзы».',
    gatewayLabel: 'Шлюз *',
    gatewaySelectPlaceholder: 'Выберите шлюз',
    currencyLabel: 'Валюта',
    amountLabel: 'Сумма *',
    descLabel: 'Назначение платежа',
    descPlaceholder: 'Оплата заказа №...',
    customerLabel: 'Клиент',
    phoneLabel: 'Телефон',
    emailLabel: 'Email',
    createInvoiceButton: 'Создать счёт',
    refundDialogTitle: 'Возврат средств',
    refundDialogDescPrefix: 'Платёж',
    refundDialogAlreadyRefunded: 'Уже возвращено',
    refundAmountLabel: 'Сумма возврата',
    refundHintPrefix: 'Возврат выполняется через API',
    refundHintSuffix: 'Возможен частичный возврат.',
    confirmRefundButton: 'Вернуть средства',
    toastSelectGateway: 'Выберите платёжный шлюз',
    toastInvalidAmount: 'Укажите корректную сумму',
    toastRefundAmount: 'Укажите сумму возврата',
    wfpMerchantLoginHint: 'Логин мерчанта из личного кабинета WayForPay (напр. test_skycrms_pp_ua)',
    wfpSecretKeyHint: 'Секретный ключ для подписи запросов (HMAC-MD5)',
    wfpDomainHint: 'Домен сайта, например shop.example.com',
    wfpPasswordHint: 'Необязательно. Пароль мерчанта из кабинета — для операций, где он требуется. В подписи платёжного API не используется.',
    monobankTokenLabel: 'Токен эквайринга (X-Token)',
    monobankTokenHint: 'Токен из кабинета Monobank Acquiring',
    optionalLabel: '(необязательно)',
    copiedToast: 'Скопировано',
    copyFailedToast: 'Не удалось скопировать',
    secretStoredHint: 'Секрет сохранён. Оставьте пустым, чтобы не менять.',
    copyAria: 'Скопировать',
    serviceUrlLabel: 'Service URL (уведомления о платежах)',
    approvedUrlLabel: 'approvedUrl / declinedUrl (возврат клиента)',
    webhookUrlLabel: 'Webhook URL (уведомления о платежах)',
    redirectUrlLabel: 'Redirect URL (возврат клиента)',
    urlsSectionTitlePrefix: 'Ссылки для личного кабинета',
    urlsHintPrefix: 'Заполнять необязательно: магазин передаёт эти адреса автоматически с каждым платежом. Укажите их в кабинете',
    urlsHintWfpSuffix: 'WayForPay (раздел «Уведомления»)',
    urlsHintMonoSuffix: 'Monobank',
    urlsHintLiqpaySuffix: 'LiqPay',
    urlsHintEnd: 'как запасной вариант.',
    wfpDesc: 'Оплата картой, Apple Pay, Google Pay',
    monoDesc: 'Эквайринг Monobank для бизнеса',
    liqpayDesc: 'Оплата картой, Apple Pay, Google Pay через LiqPay (ПриватБанк)',
    liqpayPublicKeyHint: 'Публичный ключ из кабинета LiqPay (Настройки → API)',
    liqpayPrivateKeyHint: 'Приватный ключ из кабинета LiqPay. Хранится зашифровано.',
    badgeActiveGateway: 'Активен',
    badgeDisabledGateway: 'Отключён',
    badgeTestMode: 'Тест',
    toastFillFields: 'Заполните все поля перед активацией шлюза',
    activeSwitchLabel: 'Активен',
    activeSwitchDesc: 'Доступен для приёма оплат',
    testSwitchLabel: 'Тестовый режим',
    testSwitchDesc: 'Разрешить ручную отметку оплаты',
    statusEnabled: 'Включён',
    statusDisabledMethod: 'Отключён',
    availableAtCheckoutLabel: 'Доступен при оформлении',
    customerCanChooseDesc: 'Клиент сможет выбрать этот способ',
    codHint: 'Оплата при получении товара',
    onlineHint: 'Оплата через подключённые платёжные шлюзы',
    activeGatewaysPrefix: 'Активные шлюзы:',
    noActiveGatewaysHint: 'Нет активных шлюзов — включите их на вкладке «Шлюзы».',
    requisitesDesc: 'Оплата на карту или по банковским реквизитам',
    requisitesTypeLabel: 'Тип реквизитов',
    tabCard: 'Оплата на карту',
    tabRequisites: 'По реквизитам',
    cardNumberLabel: 'Номер карты',
    cardHolderLabel: 'ФИО получателя',
    edrpouLabel: 'ЕГРПОУ или РНУКПН',
    recipientNameLabel: 'Название получателя',
    ibanLabel: 'Счёт IBAN',
    toastCardFieldsRequired: 'Укажите номер карты и ФИО получателя',
    toastRequisitesFieldsRequired: 'Заполните ЕГРПОУ/РНУКПН, получателя и IBAN',
    toastMethodEnabledSuffix: 'включён',
    toastMethodDisabledSuffix: 'отключён',
    pageOfTemplate: 'Страница {page} из {total}',
    backButton: 'Назад',
    forwardButton: 'Вперёд',
  },
  promotions: {
    tabAll: 'Все',
    tabActive: 'Активные',
    tabInactive: 'Неактивные',
    searchPlaceholder: 'Поиск по названию…',
    emptyTitle: 'Тут пока ничего нет',
    emptyDesc: 'Создайте первую акцию или промокод, чтобы привлекать покупателей и увеличивать продажи.',
    addButton: 'Добавить акцию',
    pageTitle: 'Акции и промокоды',
    pageSubtitle: 'Управление скидками, промокодами и таргетингом',
    noResults: 'По вашему запросу ничего не найдено.',
    statTotal: 'Всего акций',
    previewBuyerTitle: 'Как увидит покупатель',
    previewBuyerHint: 'Бейдж скидки в карточке товара и корзине',
    deleteDialogTitle: 'Удалить акцию?',
    deleteDialogDesc: 'Действие нельзя отменить. Статистика использования также будет удалена.',
    toastActivated: 'Акция активирована',
    toastDeactivated: 'Акция отключена',
    toastDeleted: 'Акция удалена',
    toastCodeCopied: 'Промокод скопирован',
    toastCodeCopyFailed: 'Не удалось скопировать промокод',
    targetAll: 'Все товары',
    targetGroups: 'Выбранные группы',
    targetProducts: 'Конкретные позиции',
    noEndDate: 'бессрочно',
    usedLabel: 'Использовано',
    totalDiscountLabel: 'Сумма скидок',
    statusSr: 'Статус акции',
    stateEnded: 'Завершилась',
    stateUsed: 'Лимит исчерпан',
    statePlanned: 'Ещё не началась',
    actionsAria: 'Действия',
    copyCodeAction: 'Копировать код',
    formSubtitle: 'Настройте скидку, таргетинг и ограничения',
    backAria: 'Назад',
    formTitleNew: 'Новая акция',
    formTitleEdit: 'Редактировать акцию',
    saveButtonSaving: 'Сохранение…',
    saveButtonDefault: 'Сохранить акцию',
    sectionMainInfo: 'Основная информация',
    typePromoTitle: 'Промокод',
    typePromoDesc: 'Код для покупателя',
    typeDiscountTitle: 'Скидка',
    typeDiscountDesc: 'Автоматическая',
    nameLabel: 'Название акции',
    namePlaceholder: 'Например, Весенний розпродаж',
    discountTypeLabel: 'Тип скидки',
    discountTypePercent: 'Процент %',
    discountTypeFixed: 'Сумма ₴',
    discountValueLabel: 'Размер скидки',
    promoCodeLabel: 'Промокод',
    generateButton: 'Сгенерировать',
    sectionScope: 'Область действия',
    scopeAllTitle: 'На все товары',
    scopeAllDesc: 'Акция применяется ко всему каталогу',
    scopeGroupsTitle: 'На выбранные группы',
    scopeGroupsDesc: 'Только товары указанных групп',
    scopeProductsTitle: 'На конкретные позиции',
    scopeProductsDesc: 'Только выбранные товары',
    noGroups: 'Нет групп товаров',
    noProducts: 'Нет товаров',
    sectionLimits: 'Ограничения',
    limitUsageTitle: 'Лимит на количество использований',
    limitUsagePlaceholder: 'Например, 500',
    limitMinOrderTitle: 'Минимальная сумма заказа',
    limitMinOrderPlaceholder: 'Например, 1000',
    noStackingTitle: 'Запретить совмещение с другими скидками',
    excludeWholesaleTitle: 'Не применять к оптовым ценам',
    sectionDates: 'Сроки действия',
    startDateLabel: 'Дата старта',
    endDateLabel: 'Дата окончания',
    setEndDateLabel: 'Задать дату окончания',
    sectionSummary: 'Резюме акции',
    summaryTypeLabel: 'Тип',
    summaryTypePromo: 'Промокод',
    summaryTypeDiscount: 'Скидка',
    summaryNameLabel: 'Название',
    summaryDiscountLabel: 'Скидка',
    summaryPromoCodeLabel: 'Промокод',
    summaryScopeLabel: 'Область действия',
    summaryGroupsPrefix: 'Группы',
    summaryProductsPrefix: 'Позиции',
    summaryLimitsLabel: 'Ограничения',
    summaryLimitUsagePrefix: 'лимит',
    summaryLimitMinOrderPrefix: 'от',
    summaryNoStacking: 'без стекинга',
    summaryExcludeWholesale: 'без опта',
    summaryNone: 'нет',
    summaryDatesLabel: 'Сроки',
    summaryFromNoEnd: 'с {date}, бессрочно',
    sectionUsageStats: 'Статистика использования',
    statAppliedCount: 'Применено раз',
    statOrdersTotal: 'Сумма заказов',
    statDiscountTotal: 'Сумма скидок',
    statsHint: 'Статистика начнёт заполняться после первого применения акции.',
    toastCreated: 'Акция создана',
    toastCreateError: 'Не удалось сохранить акцию',
    toastUpdated: 'Акция обновлена',
    toastUpdateError: 'Не удалось обновить акцию',
  },
  statistics: {
    days7: '7 дней',
    days30: '30 дней',
    days90: '90 дней',
    statusNew: 'Новый',
    statusProcessing: 'В обработке',
    statusShipped: 'Отправлен',
    statusDone: 'Выполнен',
    statusCancelled: 'Отменён',
    statusPendingPayment: 'Ждёт оплаты',
    methodNovaPoshta: 'Нова Пошта',
    methodUkrposhta: 'Укрпошта',
    methodPickup: 'Самовывоз',
    methodCourier: 'Курьер',
    methodCod: 'Наложенный платёж',
    methodCard: 'Карта онлайн',
    methodCash: 'Наличные',
    methodBankTransfer: 'Банковский перевод',
    methodRequisites: 'По реквизитам',
    weekdayMon: 'Пн',
    weekdayTue: 'Вт',
    weekdayWed: 'Ср',
    weekdayThu: 'Чт',
    weekdayFri: 'Пт',
    weekdaySat: 'Сб',
    weekdaySun: 'Вс',
    pageTitle: 'Статистика',
    pageSubtitle: 'Трафик, продажи, клиенты и эффективность магазина',
    cardVisitors: 'Уникальные посетители',
    cardPageViews: 'Просмотры страниц',
    cardProductViews: 'Просмотры товаров',
    cardAddToCart: 'В корзину',
    cardOrders: 'Заказы',
    cardRevenuePeriod: 'Выручка за период',
    cardRevenueReceived: 'из них получено: {sum}',
    cardCost: 'Закупка (себестоимость)',
    cardNetProfit: 'Чистая прибыль',
    marginLabel: 'Маржа',
    cardAvgCheck: 'Средний чек',
    avgItemsPerOrderPrefix: 'В среднем',
    avgItemsPerOrderSuffix: 'тов./заказ',
    cardAbandonedCarts: 'Брошенные корзины',
    potentialPrefix: 'Потенциально',
    chartRevenueProfitTitle: 'Выручка и прибыль по дням',
    seriesRevenue: 'Выручка',
    seriesProfit: 'Прибыль',
    seriesOrders: 'Заказы',
    funnelTitle: 'Воронка продаж',
    funnelVisitors: 'Уникальные посетители',
    funnelProductViews: 'Просмотры товаров',
    funnelAddToCart: 'Добавили в корзину',
    funnelOrders: 'Оформили заказ',
    funnelPaid: 'Оплаченные заказы',
    funnelFulfilled: 'Отправленные / выполненные',
    funnelOfPrevSuffix: 'от предыдущего шага',
    funnelDepthLabel: 'Просмотров товара на посетителя',
    funnelDepthHint: 'Глубина просмотра, а не конверсия',
    conversionOverallPrefix: 'Общая конверсия посетителя в оплаченный заказ',
    conversionCartPrefix: 'Конверсия корзины в заказ',
    statsApproximateNote:
      'Ориентировочно: трафик, воронка и конверсия считаются по событиям браузера и не являются проверенными данными.',
    orderStatusesTitle: 'Статусы заказов',
    noOrdersPeriod: 'Нет заказов за период',
    topProductsTitle: 'Топ товаров за период',
    unitsSoldSuffix: 'шт · прибыль',
    profitSuffix: 'прибыль',
    noSalesPeriod: 'Нет продаж за выбранный период',
    categorySalesTitle: 'Продажи по категориям',
    noDataPeriod: 'Нет данных за выбранный период',
    weekdayOrdersTitle: 'Заказы по дням недели',
    customersTitle: 'Клиенты',
    uniqueLabel: 'Уникальных',
    newLabel: 'Новых',
    returningLabel: 'Повторные покупатели',
    topCustomersTitle: 'Топ покупателей',
    ordersShortSuffix: 'зак.',
    noData: 'Нет данных',
    deliveryMethodsTitle: 'Способы доставки',
    paymentMethodsTitle: 'Способы оплаты',
    trafficDynamicsTitle: 'Динамика просмотров и заказов',
    seriesViews: 'Просмотры',
    seriesVisitors: 'Посетители',
    topPagesTitle: 'Популярные страницы',
    trafficSourcesTitle: 'Источники трафика',
    directTraffic: 'Прямые заходы',
    methodUnspecified: 'Не указано',
    visitorsDetailTitle: 'Кто заходит: люди и боты',
    humansLabel: 'Люди',
    botsLabel: 'Боты',
    visitorsLabel: 'Посетители',
    pageViewsShort: 'Просмотры',
    topBotsTitle: 'Самые активные боты',
    geoTitle: 'География посетителей',
    geoHumansHint: 'Только люди, без ботов',
    geoCountries: 'Страны',
    geoRegions: 'Области',
    geoCities: 'Города',
    geoUnknown: 'Неизвестно',
    geoUnknownHint: 'события, записанные до включения гео',
    days1: 'Сегодня',
    trafficAll: 'Весь трафик',
    trafficHumans: 'Только люди',
    exportCsv: 'Скачать CSV',
    resetButton: 'Сбросить статистику',
    resetArmText: 'Сбросить весь собранный трафик? Заказы, выручка и клиенты останутся.',
    resetConfirmButton: 'Да, сбросить',
    resetCancelButton: 'Отмена',
    resetWorking: 'Сброс…',
    resetDone: 'Статистика трафика сброшена: {events} событий, {geo} записей гео, {products} счётчиков товаров обнулено.',
    resetFailed: 'Не удалось сбросить статистику',
    resetDismiss: 'Скрыть',
    resetClearsNote: 'Сброс удаляет события трафика, гео-кеш и счётчики просмотров товаров. Заказы, выручка, прибыль и клиенты НЕ удаляются.',
    profitUnknownNote: 'Прибыль посчитана без {count} поз. без сохранённой себестоимости',
    qualityNote: 'Как считаются цифры: период — календарные дни по Киеву (Europe/Kyiv), одинаковые для всех блоков. Трафик — события, отправленные браузером покупателя (без JS трафик не фиксируется); боты отделены по User-Agent, а переключатель «Только люди» убирает их из всех блоков трафика. Трафик старше 90 дней удаляется автоматически, поэтому сравнение с предыдущим периодом для 90 дней не показывается. Прибыль считается только по позициям с сохранённой себестоимостью на момент заказа.',
  },
  analytics: {
    pageTitle: 'Кампании и ROAS',
    pageSubtitle: 'Атрибуция заказов по UTM-меткам (last-touch) и воронка чекаута',
    fromLabel: 'С даты',
    toLabel: 'По дату',
    applyButton: 'Применить',
    roasTitle: 'Кампании → заказы → ROAS',
    roasHint:
      'Выручка — только полученные деньги: оплаченные заказы и выполненные с наложенным платежом. Расходы вводятся вручную за выбранный период и равномерно делятся на его дни.',
    colSource: 'Источник',
    colMedium: 'Канал',
    colCampaign: 'Кампания',
    colOrders: 'Заказы',
    colRevenue: 'Выручка',
    colSpend: 'Расходы, ₴',
    colRoas: 'ROAS',
    totalRow: 'Итого',
    noSpend: '—',
    saveSpendButton: 'Сохранить расходы',
    spendSaved: 'Расходы сохранены',
    spendSaveError: 'Не удалось сохранить расходы',
    spendPlaceholder: '0.00',
    emptyReport: 'За этот период заказов с UTM-метками нет',
    funnelTitle: 'Воронка чекаута',
    funnelSubtitle: 'Только измеримые шаги — по событиям аналитики и заказам',
    funnelLimitation:
      'Чекаут — одна страница (/checkout): шаги «контакты», «доставка» и «оплата» не имеют отдельных событий аналитики, поэтому их конверсия не измеряется. Ниже — шаги, для которых данные реально существуют.',
    untrackedHint: 'Нет данных: шаг не трекается',
    stepCarts: 'Корзина',
    stepCheckoutVisits: 'Страница чекаута',
    stepOrders: 'Заказ создан',
    stepPaid: 'Оплачено',
    stepFulfilled: 'Выполнено',
    untrackedContacts: 'Контакты',
    untrackedDelivery: 'Доставка',
    untrackedPayment: 'Оплата',
    conversionFromPrev: 'конверсия с предыдущего шага',
    dropOff: 'потеряно',
    noData: 'Нет данных',
  },
  import: {
    pageTitle: 'Импорт товаров',
    pageSubtitle: 'Загрузите CSV или XML файл с товарами. Поддерживаются колонки: name_ru, name_uk, sku, price, old_price, quantity, description_ru, description_uk, unit — либо те же данные с русскими заголовками из кнопки «Экспорт» на странице товаров (Название (рус), Артикул, Цена, Остаток и т.д.). Разделитель ("," или ";") определяется автоматически. Товары с указанным артикулом (sku), который уже есть в каталоге, будут обновлены (цена/остаток/название/описание), а не задублированы — товары без артикула всегда создаются заново.',
    uploadCardTitle: 'Загрузка файла',
    uploadCardDescription: 'CSV с заголовками (Артикул, Название (укр), Цена, Остаток) или XML / YML с элементами product / item / offer',
    chooseFileButton: 'Выбрать файл',
    rowsBadgeTemplate: '{n} товаров',
    colName: 'Название (RU)',
    colSku: 'Артикул',
    colPrice: 'Цена',
    colQty: 'Кол-во',
    showingFirstTemplate: 'Показаны первые {shown} из {total} строк',
    importButtonTemplate: 'Импортировать {n} товаров',
    historyCardTitle: 'История импорта',
    tableFile: 'Файл',
    tableType: 'Тип',
    tableStatus: 'Статус',
    tableTotal: 'Всего',
    tableSuccess: 'Успешно',
    tableFailed: 'Ошибок',
    tableDate: 'Дата',
    noImportsYet: 'Импортов ещё не было',
    logShow: 'Показать журнал',
    logHide: 'Скрыть журнал',
    logTitle: 'Журнал импорта',
    statusCompleted: 'Завершён',
    statusProcessing: 'Обработка',
    statusFailed: 'Ошибка',
    statusPending: 'Ожидание',
    promCardTitle: 'Импорт с Prom.ua',
    promCardDescription: 'Вставьте ссылку на страницу магазина на Prom.ua — все товары, фото, описания и категории будут импортированы в ваш каталог. Товары с уже существующим артикулом обновятся, а не задублируются.',
    promUrlPlaceholder: 'https://prom.ua/example.html',
    promStartButton: 'Начать импорт',
    promContinueButton: 'Продолжить',
    promUnfinishedTitle: 'Незавершённые импорты с Prom.ua',
    promProcessedOfTotalTemplate: '{processed} из {total} товаров',
    promImportingSuffix: ' — идёт импорт, не закрывайте страницу',
    promDoneSuffix: ' — готово',
    promCompleteToast: 'Импорт с Prom.ua завершён',
    errorParsingFile: 'Не удалось распознать товары в файле. Проверьте формат.',
    errorGeneric: 'Ошибка импорта',
    errorStart: 'Не удалось начать импорт',
    promFoundTemplate: 'Найдено {total} товаров, начинаю импорт',
    promFoundCappedTemplate: 'Найдено {shopTotal} товаров, будут импортированы первые {total}',
    importedResultTemplate: 'Импортировано: {imported}, ошибок: {failed}',
    deleteConfirm: 'Удалить эту запись из истории импорта?',
    deleteSuccess: 'Запись удалена',
    deleteTitle: 'Удалить запись',
    skipExistingLabel: 'Пропускать товары, которые уже есть в каталоге (быстрее)',
    rozetkaCardTitle: 'Импорт с Rozetka',
    rozetkaCardDescription: 'Вставьте ссылку на страницу товаров продавца на Rozetka (rozetka.com.ua/ua/seller/…/goods/) — товары, фото, описания, цены и наличие будут импортированы в ваш каталог. Товары, которые уже импортировались, обновятся, а не задублируются.',
    rozetkaUrlPlaceholder: 'https://rozetka.com.ua/ua/seller/example/goods/',
    rozetkaUnfinishedTitle: 'Незавершённые импорты с Rozetka',
    rozetkaCompleteToast: 'Импорт с Rozetka завершён',
  },
  feedback: {
    pageTitle: 'Отзывы и вопросы',
    pageSubtitle: 'Модерация обратной связи по товарам',
    statReviews: 'Отзывы',
    statPending: 'На модерации',
    statQuestions: 'Вопросы',
    statUnanswered: 'Без ответа',
    tabReviews: 'Отзывы',
    tabQuestions: 'Вопросы',
    filterAllTemplate: 'Все ({n})',
    filterPendingReviewsTemplate: 'На модерации ({n})',
    filterApprovedTemplate: 'Одобренные ({n})',
    filterRejectedTemplate: 'Отклонённые ({n})',
    filterUnansweredTemplate: 'Без ответа ({n})',
    filterAnsweredTemplate: 'Отвеченные ({n})',
    verifiedPurchase: 'Проверенная покупка',
    removePhotoAria: 'Убрать фото',
    approveButton: 'Одобрить',
    rejectButton: 'Отклонить',
    deleteAria: 'Удалить',
    aboutProductPrefix: 'о товаре:',
    helpfulSuffix: 'полезно',
    storeReplyLabel: 'Ответ магазина',
    replyPlaceholder: 'Ответить на отзыв...',
    replyButton: 'Ответить',
    answerPlaceholder: 'Написать ответ...',
    noReviews: 'Отзывов нет',
    noQuestions: 'Вопросов нет',
    deleteReviewTitle: 'Удалить отзыв?',
    deleteReviewDescription: 'Отзыв будет удалён безвозвратно.',
    deleteQuestionTitle: 'Удалить вопрос?',
    deleteQuestionDescription: 'Вопрос будет удалён безвозвратно.',
    statusApproved: 'Одобрен',
    statusRejected: 'Отклонён',
    statusAnswered: 'Отвечен',
    statusPending: 'На модерации',
    ratingAriaTemplate: 'Оценка {value} из 5',
    pageOfTemplate: 'Страница {page} из {total}',
    backButton: 'Назад',
    forwardButton: 'Вперёд',
    toastReviewApproved: 'Отзыв одобрен',
    toastReviewRejected: 'Отзыв отклонён',
    toastReviewPending: 'Возвращён на модерацию',
    toastReplySaved: 'Ответ сохранён',
    replyEditButton: 'Изменить',
    replyRemoveButton: 'Убрать ответ',
    toastReplyRemoved: 'Ответ убран',
    toastReviewDeleted: 'Отзыв удалён',
    toastEnterAnswer: 'Введите ответ',
    toastAnswerPublished: 'Ответ опубликован',
    toastQuestionDeleted: 'Вопрос удалён',
    toastGenericError: 'Ошибка',
  },
  logs: {
    pageTitle: 'Логи',
    pageSubtitle: 'Журнал действий в админ-центре: входы, изменения товаров, заказов и настроек',
    searchPlaceholder: 'Поиск по пользователю, email, деталям…',
    sectionPlaceholder: 'Раздел',
    allSections: 'Все разделы',
    actionPlaceholder: 'Действие',
    allActions: 'Все действия',
    refreshAria: 'Обновить',
    clearAria: 'Очистить логи',
    clearTitle: 'Очистить журнал?',
    clearDescription: 'Будут удалены записи старше 90 дней. Свежие записи останутся.',
    clearButton: 'Очистить',
    colDate: 'Дата',
    colUser: 'Пользователь',
    colAction: 'Действие',
    colSection: 'Раздел',
    colDetails: 'Детали',
    colIp: 'IP',
    noRecords: 'Записей пока нет. Действия администраторов будут появляться здесь.',
    pageOfTotalTemplate: 'Стр. {page} из {total} · всего {count}',
    backButton: 'Назад',
    forwardButton: 'Вперёд',
    actionLogin: 'Вход',
    actionCreate: 'Создание',
    actionUpdate: 'Изменение',
    actionDelete: 'Удаление',
    actionToggle: 'Вкл/выкл',
    actionSettings: 'Настройки',
    actionSecurity: 'Безопасность',
    entityAuth: 'Авторизация',
    entityProduct: 'Товар',
    entityOrder: 'Заказ',
    entityUser: 'Пользователь',
    entitySettings: 'Настройки',
    entityModalAd: 'Реклама',
    entityPromotion: 'Акция',
    entityCategory: 'Категория',
    entityLogs: 'Логи',
    entityRole: 'Роль',
    entityPayment: 'Оплаты',
    entityDelivery: 'Доставка',
    entityArticle: 'Статьи',
    entityPage: 'Страницы',
    entityGroup: 'Группы товаров',
    entityCustomer: 'Клиенты',
    entityReview: 'Отзывы',
    entityMedia: 'Медиа',
    entitySystem: 'Система',
    entityCart: 'Брошенные корзины',
    entityReport: 'Отчёт',
    entityDesign: 'Конструктор',
    entityIpBan: 'Чёрный список IP',
    entityIpBanSettings: 'Защита от атак',
  },
  cron: {
    pageTitle: 'Cron-задачи',
    pageSubtitle: 'Фоновые задачи движка: включение, выключение и ручной запуск',
    colJob: 'Задача',
    colSchedule: 'Расписание',
    colLastRun: 'Последний запуск',
    colStatus: 'Статус',
    colEnabled: 'Включено',
    colActions: 'Действия',
    runNow: 'Запустить сейчас',
    running: 'Выполняется…',
    neverRun: 'Ещё не запускалась',
    statusOk: 'OK',
    statusError: 'Ошибка',
    statusDisabled: 'Выключено',
    everyDay: 'Ежедневно',
    everyHour: 'Каждый час',
    everyMinutes: 'Каждые {n} мин',
    enabledLabel: 'Включено',
    disabledLabel: 'Выключено',
    runNowTitle: 'Запустить задачу вручную?',
    runNowConfirm: 'Запустить',
    stillRunning: 'Задача ещё выполняется. Результат появится в таблице после обновления страницы.',
    toggleError: 'Не удалось изменить состояние',
    promManagedNote: 'Управляется в',
    promManagedLink: 'Настройки → Prom.ua',
    deliverySyncName: 'Синхронизация доставки',
    deliverySyncDesc: 'Обновление статусов Нова Пошта для активных заказов',
    notificationRetryName: 'Повтор уведомлений',
    notificationRetryDesc: 'Повторная отправка уведомлений о заказах, которые не дошли',
    analyticsRetentionName: 'Очистка аналитики',
    analyticsRetentionDesc: 'Удаление старой аналитики, брошенных корзин (180 дней), журнала действий (год), событий оплат (3 года) и просроченных сессий',
    expirePendingName: 'Просроченные заказы',
    expirePendingDesc: 'Отмена неоплаченных заказов с истекшим сроком',
    anomalyAlertName: 'Алерты аномалий',
    anomalyAlertDesc: 'Проверка аномалий в продажах и уведомления',
    dbBackupName: 'Бекап базы данных',
    dbBackupDesc: 'Ежедневное резервное копирование PostgreSQL',
    designPlansName: 'Оформление по расписанию',
    designPlansDesc: 'Публикует запланированное в конструкторе оформление без последнего дня и убирает завершённые планы',
    botReportName: 'Ежедневный итог в Telegram',
    botReportDesc: 'Отправляет сотрудникам, которые подключили бота, итог дня в выбранное ими время',
    demoCleanupName: 'Удаление демо-данных',
    demoCleanupDesc: 'Когда в магазине есть свои товары, удаляет неизменённые демо-товары, пустые демо-категории и картинки, которые нигде не используются',
    remindersName: 'Письма и напоминания',
    remindersDesc: 'Письма «товар снова в наличии», брошенные корзины, просьба об отзыве и сообщение о низких остатках в Telegram. Что именно отправлять — в Настройки → Уведомления',
    backupsTitle: 'Резервные копии базы',
    backupsHint: 'Копии на этом сервере. Старше 10 дней удаляются автоматически.',
    backupsEmpty: 'Копий, созданных этим заданием, на сервере нет. Копии системного таймера VPS здесь не показываются.',
  },
  errorLogs: {
    pageTitle: 'Логи ошибок движка',
    pageSubtitle: 'Сбои в фоновых задачах, оплате, доставке и интеграциях',
    colTime: 'Время',
    colTag: 'Тег',
    colMessage: 'Тип',
    colCount: 'Раз',
    colLastSeen: 'В последний раз',
    colActions: 'Действия',
    noRecords: 'Ошибок не зафиксировано',
    showResolved: 'Показать решённые',
    hideResolved: 'Скрыть решённые',
    filterByTag: 'Фильтр по тегу',
    allTags: 'Все теги',
    markResolved: 'Отметить решённой',
    markUnresolved: 'Вернуть в работу',
    clearResolved: 'Очистить решённые',
    clearResolvedConfirm: 'Удалить все решённые записи?',
    clearedTemplate: 'Удалено: {n}',
    contextTitle: 'Контекст',
    resolvedBadge: 'Решено',
    unresolvedBadge: 'Активна',
  },
  guides: {
    pageTitle: 'Инструкции',
    pageSubtitle: 'Пошаговые гайды по настройке и управлению магазином через админ-центр',
    searchPlaceholder: 'Поиск по инструкциям',
    tocAriaLabel: 'Оглавление инструкций',
    nothingFound: 'Ничего не найдено',
    openSection: 'Открыть раздел',
    noResultsPrefix: 'По запросу ',
    noResultsSuffix: ' ничего не найдено. Попробуйте другое слово.',
  },
  abandonedCarts: {
    pageTitle: 'Брошенные корзины',
    pageSubtitle: 'Посетители, которые начали оформление, но не завершили заказ',
    refreshButton: 'Обновить',
    statOpen: 'Открытые',
    statReminded: 'С напоминанием',
    statRecovered: 'Вернулись и купили',
    statPotentialRevenue: 'Потенциальная выручка',
    filterActive: 'Активные',
    filterRecovered: 'Восстановленные',
    filterAll: 'Все',
    emptyActive: 'Активных брошенных корзин нет. Корзина попадает сюда, когда посетитель ввёл контакты на оформлении, но не завершил заказ в течение 30 минут.',
    emptyGeneric: 'Список пуст',
    noName: 'Без имени',
    orderNumberPrefix: 'заказ №',
    remindedAtPrefix: 'напоминание:',
    hideButton: 'Скрыть',
    remindButton: 'Напомнить письмом',
    remindNoEmailTitle: 'Нет email — свяжитесь по телефону',
    statusOpen: 'Не завершена',
    statusReminded: 'Напомнили',
    statusRecovered: 'Купил',
    itemQtyTemplate: '{qty} шт. × {price}',
    toastReminderSent: 'Напоминание отправлено',
    errorNotFound: 'Корзина не найдена',
    errorClosed: 'Корзина уже закрыта: заказ оформлен или корзина скрыта',
    errorNoEmail: 'У покупателя нет email — свяжитесь по телефону',
    errorSmtp: 'SMTP не настроен — письмо не ушло, настройте Email в настройках',
    errorSend: 'Письмо не отправлено: почтовый сервер отклонил его. Проверьте Email в настройках',
    timeMinutesAgo: '{n} мин назад',
    timeHoursAgo: '{n} ч назад',
    timeDaysAgo: '{n} дн назад',
  },
  notFound: {
    errorLabel: 'Ошибка 404',
    title: 'Запись не найдена',
    description: 'Такой страницы или записи нет — возможно, она была удалена или ссылка устарела.',
    goToAdmin: 'В админ-центр',
  },
  accessDenied: {
    errorLabel: 'Ошибка 403',
    title: 'Доступ запрещён',
    reasonWithSection: 'У вашей роли нет доступа к разделу «{section}».',
    reasonGeneric: 'У вашей роли нет доступа к этому разделу.',
    contactHint:
      'Если доступ нужен для работы — обратитесь к администратору магазина, чтобы он выдал разрешение в разделе «Пользователи».',
    goToAdmin: 'В админ-центр',
    goToSite: 'На сайт',
  },
  bestsellers: {
    title: 'Топ продаж',
    subtitle: 'Рейтинг товаров по продажам. Отмечайте хиты для витрины магазина.',
    statRankedItems: 'Позиций в рейтинге',
    statUnitsSold: 'Продано единиц',
    statRevenue: 'Выручка',
    colRank: '#',
    colProduct: 'Товар',
    colUnitsSold: 'Продано',
    colOrders: 'Заказов',
    colRevenue: 'Выручка',
    colTop: 'Топ продаж',
    topAria: 'Топ продаж',
    empty: 'Пока нет продаж для формирования рейтинга',
    toastAdded: 'Добавлено в топ продаж',
    toastRemoved: 'Убрано из топа',
    toastNoProduct: 'Товар не связан с каталогом',
  },
  chat: {
    title: 'Онлайн-чат',
    subtitle: 'Сообщения с витрины. Отвечать можно здесь или из Telegram.',
    empty: 'Пока никто не писал',
    choose: 'Выберите диалог',
    visitor: 'Посетитель',
    online: 'на сайте',
    offline: 'не на сайте',
    closed: 'завершён',
    back: 'К списку',
    finish: 'Завершить',
    remove: 'Удалить',
    removeTitle: 'Удалить диалог?',
    removeText: 'Переписка удалится навсегда.',
    reply: 'Ваш ответ',
    send: 'Отправить',
    newMessage: 'Новое сообщение в чате',
    open: 'Открыть чат',
  },
  attention: {
    title: 'Требует внимания',
    subtitle: 'Заказы, с которыми нужно что-то сделать. Исчезают из списка сами, когда проблема решена.',
    empty: 'Всё в порядке, проблемных заказов нет.',
    more: '…и ещё {n}',
    kinds: {
      paidCancelled: { title: 'Отменён, но деньги получены', hint: 'Верните деньги покупателю или восстановите заказ.' },
      wrongAmount: { title: 'Оплата не совпала с суммой', hint: 'Шлюз сообщил другую сумму или валюту. Проверьте платёж в кабинете шлюза.' },
      refundStuck: { title: 'Возврат не завершён', hint: 'Шлюз не подтвердил возврат больше часа. Проверьте его статус в заказе.' },
      receiptFailed: { title: 'Не пробит чек', hint: 'Откройте заказ и повторите чек Checkbox.' },
      parcelReturning: { title: 'Посылка возвращается', hint: 'Покупатель не забрал. Когда посылка будет у вас, отмените заказ — товар вернётся на склад.' },
      notStarted: { title: 'Новые заказы старше суток', hint: 'Их ещё никто не взял в работу.' },
      noTtn: { title: 'Нет ТТН больше 3 дней', hint: 'Заказ принят, но не отправлен.' },
      stuckInTransit: { title: 'В пути больше 7 дней', hint: 'Статус не менялся неделю. Проверьте посылку и напомните покупателю.' },
      unpaidRequisites: { title: 'Ждут оплаты по реквизитам', hint: 'Больше 3 дней без оплаты. Позвоните покупателю или отмените.' },
      letterFailed: { title: 'Не доставлено уведомление', hint: 'Письмо или сообщение не отправилось после 5 попыток. Свяжитесь с покупателем сами.' },
    },
  },
  dashboard: {
    welcome: 'Добро пожаловать, {name}',
    subtitle: 'Сводка по вашему магазину',
    statOrdersTotal: 'Заказов всего',
    statOrdersActive: 'Активные заказы',
    statRevenue: 'Выручка (оплачено)',
    statViews: 'Просмотры (30 дн.)',
    recentOrdersTitle: 'Последние заказы',
    allOrders: 'Все заказы',
    noOrders: 'Заказов пока нет',
    noName: 'Без имени',
    unitsSuffix: 'шт.',
    funnelTitle: 'Воронка (30 дней)',
    funnelPageViews: 'Просмотры страниц',
    funnelProductViews: 'Просмотры товаров',
    funnelAddToCart: 'Добавления в корзину',
    funnelOrders: 'Заказы',
    conversionRate: 'Конверсия в заказ',
    lowStockTitle: 'Заканчиваются на складе',
    toProducts: 'К товарам',
    skuLabel: 'Артикул',
    outOfStock: 'Нет в наличии',
    remainingPrefix: 'Осталось',
    backupKeyWarningTitle: 'Нет ключа шифрования резервных копий',
    backupKeyWarningBody: 'Переменная BACKUP_ENCRYPTION_KEY не задана — ночные резервные копии базы не создаются. Сгенерируйте ключ командой openssl rand -base64 32, задайте его в окружении приложения и перезапустите приложение. Подробнее — docs/db-backup.md.',
    queueNew: 'Новые',
    queueUnpaid: 'Не оплачены',
    queueMissingTtn: 'Без ТТН',
    queueOverdue: 'Давно в пути',
    queueReviews: 'Отзывы',
    attention: 'Требует внимания',
    loadError: 'Не удалось загрузить данные дашборда. Попробуйте ещё раз.',
    tryAgain: 'Попробовать ещё раз',
    onboardingTitle: 'Запуск магазина',
    demoTitle: 'Демо-каталог',
    demoHint: 'Загрузите демонстрационные товары, чтобы увидеть витрину, чекаут и фиды в работе. Удаляются одной кнопкой.',
    demoLoadedHint: 'Демо-товары загружены. Когда добавите свой товар, они вместе с картинками удалятся сами в течение часа. Изменённые вами останутся.',
    demoLoad: 'Загрузить демо',
    demoRemove: 'Удалить демо',
    demoRemoveConfirm: 'Будет удалено навсегда демо-товаров: {{count}}. Ваши собственные товары не изменятся.',
    onboardingSubtitle: 'Несколько шагов, чтобы магазин был готов к продажам',
    onboardingPayment: 'Подключите оплату (WayForPay или Monobank)',
    onboardingDelivery: 'Настройте доставку (Новая Почта)',
    onboardingProducts: 'Добавьте товары',
    onboardingContacts: 'Заполните контакты магазина',
    onboardingDone: 'Готово',
  },
  pages: {
    title: 'Страницы',
    subtitle: 'Информационные страницы магазина',
    createPage: 'Создать страницу',
    tabAll: 'Все',
    tabPublished: 'Опубликованные',
    tabDraft: 'Черновики',
    searchPlaceholder: 'Поиск по заголовку...',
    colTitle: 'Заголовок',
    colUrl: 'URL',
    colStatus: 'Статус',
    colInMenu: 'В меню',
    empty: 'Страниц пока нет',
    yes: 'Да',
    published: 'Опубликовано',
    draft: 'Черновик',
    actionsAria: 'Действия',
    edit: 'Редактировать',
    unpublish: 'Снять с публикации',
    publish: 'Опубликовать',
    delete: 'Удалить',
    pageOf: 'Страница {page} из {total}',
    back: 'Назад',
    next: 'Вперёд',
    deleteTitle: 'Удалить страницу?',
    deleteDescription: 'Страница «{title}» будет удалена безвозвратно.',
    cancel: 'Отмена',
    toastUnpublished: 'Страница снята с публикации',
    toastPublished: 'Страница опубликована',
    toastDeleted: 'Страница удалена',
    dialogTitleEdit: 'Редактирование страницы',
    dialogTitleCreate: 'Новая страница',
    dialogDescription: 'Заполните содержимое и настройки отображения.',
    tabContent: 'Содержимое',
    tabSettings: 'Настройки',
    tabSeo: 'SEO',
    titleUk: 'Заголовок (Укр)',
    titleRu: 'Заголовок (Рус)',
    titleUkPlaceholder: 'Наприклад: Про компанію',
    titleRuPlaceholder: 'Например: О компании',
    slugLabel: 'URL (slug)',
    langUk: 'Українська',
    langRu: 'Русский',
    excerptUk: 'Краткое описание (Укр)',
    excerptRu: 'Краткое описание (Рус)',
    excerptPlaceholder: 'Короткий анонс страницы',
    contentUk: 'Содержимое, Укр (HTML)',
    contentRu: 'Содержимое, Рус (HTML)',
    contentPlaceholder: '<h2>Заголовок</h2><p>Текст...</p>',
    templateLabel: 'Шаблон',
    templateDefault: 'Обычная страница',
    templateContacts: 'Контакты',
    templateFaq: 'Вопрос-ответ (FAQ)',
    templateLanding: 'Лендинг',
    publishLabel: 'Опубликовать',
    publishHint: 'Страница будет видна на сайте',
    showInMenuLabel: 'Показывать в меню',
    showInMenuHint: 'Добавить ссылку в навигацию',
    showInFooterLabel: 'Показывать в футере',
    showInFooterHint: 'Ссылка в блоке «Покупателю»',
    menuTitleLabel: 'Название в меню',
    sortOrderLabel: 'Порядок',
    metaTitleLabel: 'Meta Title',
    metaTitlePlaceholder: 'Заголовок для поисковых систем',
    metaDescLabel: 'Meta Description',
    metaDescPlaceholder: 'Описание для сниппета в поиске',
    save: 'Сохранить',
    saving: 'Сохранение...',
    create: 'Создать',
    toastTitleRequired: 'Введите заголовок страницы',
    toastUpdated: 'Страница обновлена',
    toastCreated: 'Страница создана',
    toastSaveError: 'Ошибка сохранения',
  },
  users: {
    title: 'Пользователи и роли',
    subtitle: 'Управление доступом сотрудников к разделам админ-центра',
    tabUsers: 'Пользователи',
    tabRoles: 'Роли',
    addUser: 'Добавить пользователя',
    newUserTitle: 'Новый пользователь',
    nameLabel: 'Имя',
    emailLabel: 'Email',
    passwordLabel: 'Пароль',
    roleLabel: 'Роль',
    create: 'Создать',
    toastUserCreated: 'Пользователь создан',
    genericError: 'Ошибка',
    colUser: 'Пользователь',
    colRole: 'Роль',
    colStatus: 'Статус',
    colActions: 'Действия',
    youSuffix: '(вы)',
    toastRoleUpdated: 'Роль обновлена',
    active: 'Активен',
    disabled: 'Отключён',
    deleteUserConfirm: 'Удалить пользователя {name}?',
    toastUserDeleted: 'Пользователь удалён',
    createRole: 'Создать роль',
    systemRole: 'Системная',
    customRole: 'Пользовательская',
    accessCountLabel: 'Доступов:',
    allSections: 'все разделы',
    edit: 'Изменить',
    deleteRoleConfirm: 'Удалить роль {name}?',
    toastRoleDeleted: 'Роль удалена',
    dialogTitleEdit: 'Редактирование роли',
    dialogTitleCreate: 'Новая роль',
    codeLabel: 'Код',
    descriptionLabel: 'Описание',
    adminRoleHint: 'Роль администратора всегда имеет полный доступ ко всем разделам.',
    sectionAccessLabel: 'Доступ к разделам',
    cancel: 'Отмена',
    save: 'Сохранить',
    toastRoleSaved: 'Роль сохранена',
    searchPlaceholder: 'Поиск по имени или email',
    emptyUsers: 'Пользователей ещё нет',
    emptyRoles: 'Ролей ещё нет',
    accessNone: 'Нет',
    accessRead: 'Чтение',
    accessWrite: 'Запись',
    passwordHint: 'Минимум 8 символов',
    usersCount: 'пользователей',
    rolesCount: 'ролей',
    adminAlreadyExists: 'Администратор уже существует',
    createFailed: 'Ошибка создания',
    insufficientRights: 'Недостаточно прав',
    twoFactorRequired: 'Нужен код 2FA',
    cannotDemoteSelf: 'Нельзя лишить самого себя прав администратора',
    cannotDeactivateSelf: 'Нельзя деактивировать самого себя',
    cannotDeleteSelf: 'Нельзя удалить самого себя',
    userNotFound: 'Пользователь не найден',
    deleteFailed: 'Не удалось удалить пользователя. Попробуйте ещё раз.',
    roleSaveFailed: 'Ошибка сохранения роли',
    roleNameRequired: 'Укажите название роли',
    roleCodeTaken: 'Роль с таким кодом уже есть',
    cannotDeleteSystemRole: 'Системную роль нельзя удалить',
    roleInUse: 'Роль назначена пользователям',
    unknownRole: 'Неизвестная роль',
  },
  articles: {
    title: 'Статьи и блог',
    subtitle: 'Публикации магазина',
    newArticle: 'Новая статья',
    tabAll: 'Все',
    tabPublished: 'Опубликованные',
    tabDraft: 'Черновики',
    categoryPlaceholder: 'Категория',
    allCategories: 'Все категории',
    searchPlaceholder: 'Поиск статей...',
    empty: 'Статей пока нет',
    published: 'Опубликовано',
    draft: 'Черновик',
    featuredBadge: 'Топ',
    actionsAria: 'Действия',
    edit: 'Редактировать',
    unpublish: 'Снять с публикации',
    publish: 'Опубликовать',
    featuredAdd: 'В топ',
    featuredRemove: 'Убрать из топа',
    delete: 'Удалить',
    minutesSuffix: 'мин',
    pageOf: 'Страница {page} из {total}',
    back: 'Назад',
    next: 'Вперёд',
    deleteTitle: 'Удалить статью?',
    deleteDescription: 'Статья «{title}» будет удалена безвозвратно.',
    cancel: 'Отмена',
    toastUnpublished: 'Снято с публикации',
    toastPublished: 'Опубликовано',
    toastFeaturedAdded: 'Добавлено в рекомендованные',
    toastFeaturedRemoved: 'Убрано из рекомендованных',
    toastDeleted: 'Статья удалена',
    dialogTitleEdit: 'Редактирование статьи',
    dialogTitleCreate: 'Новая статья',
    dialogDescription: 'Напишите материал и настройте публикацию.',
    tabContent: 'Содержимое',
    tabSettings: 'Настройки',
    tabSeo: 'SEO',
    titleLabel: 'Заголовок (UK)',
    titlePlaceholder: 'Заголовок статьи',
    titleRuLabel: 'Заголовок (RU)',
    titleRuPlaceholder: 'Заголовок на русском',
    slugLabel: 'URL (slug)',
    excerptLabel: 'Краткое описание (UK)',
    excerptPlaceholder: 'Анонс статьи для карточки и списков',
    excerptRuLabel: 'Краткое описание (RU)',
    excerptRuPlaceholder: 'Анонс на русском',
    contentLabel: 'Содержимое (HTML, UK)',
    contentPlaceholder: '<p>Текст статьи...</p>',
    contentRuLabel: 'Содержимое (HTML, RU)',
    contentRuPlaceholder: '<p>Текст статьи на русском...</p>',
    categoryLabel: 'Категория',
    noCategory: 'Без категории',
    authorLabel: 'Автор',
    coverLabel: 'Ссылка на обложку',
    readingMinutesLabel: 'Время чтения (мин)',
    tagsLabel: 'Теги',
    tagsPlaceholder: 'Добавить тег и Enter',
    addTag: 'Добавить',
    removeTagAria: 'Удалить тег',
    publishLabel: 'Опубликовать',
    publishHint: 'Статья будет видна на сайте',
    featuredLabel: 'Рекомендованная',
    featuredHint: 'Показывать в блоке «Топ»',
    metaTitleLabel: 'Meta Title',
    metaDescLabel: 'Meta Description',
    save: 'Сохранить',
    saving: 'Сохранение...',
    create: 'Создать',
    toastTitleRequired: 'Введите заголовок статьи',
    toastUpdated: 'Статья обновлена',
    toastCreated: 'Статья создана',
    toastSaveError: 'Ошибка сохранения',
  },
  festive: {
    title: 'Праздники и сезоны',
    subtitle: 'Украшения витрины и игры с призами. Включаются сами по календарю или вручную',
    open: 'Праздники и игры',
    effects: 'Праздничные эффекты',
    effectsHint: 'Снег, листья, лепестки и гирлянды поверх страниц магазина. На оформлении заказа и в личном кабинете их нет. Покупатель может отключить их внизу сайта',
    effectsOn: 'Показывать эффекты',
    effectsOnHint: 'Выключает все украшения сразу',
    mode: 'Что показывать',
    modeAuto: 'По календарю',
    modeAlways: 'Всегда:',
    amount: 'Сколько',
    amountLight: 'Мало',
    amountNormal: 'Средне',
    amountRich: 'Много',
    onPhone: 'Показывать на телефоне',
    onPhoneHint: 'На телефоне украшений вдвое меньше',
    garland: 'Гирлянда под шапкой',
    garlandHint: 'Лампочки, флажки или сердечки — в зависимости от праздника',
    calendar: 'Календарь',
    calendarHint: 'Праздник важнее времени года. Пустые даты — обычные дни праздника; Пасха, День матери и Чёрная пятница считаются каждый год сами',
    from: 'С',
    to: 'По',
    datesError: 'Впишите обе даты, например 25.12. Пока действуют обычные дни',
    today: 'Сегодня',
    look: 'Посмотреть',
    previewEffect: 'Вид в вашем шаблоне',
    games: 'Праздничные игры',
    gamesHint: 'Покупатель выигрывает раунд и получает промокод по вашим шансам. Одновременно видна одна игра; пока она идёт, рулетка скрыта',
    gameOn: 'Игра включена',
    gameOnHint: 'Переключатель сразу сохраняет все изменения в этой игре',
    dates: 'Когда показывать',
    datesHint: 'Формат: день.месяц. Пусто — обычные дни этого праздника',
    level: 'Сложность',
    levelEasy: 'Легко',
    levelNormal: 'Средне',
    levelHard: 'Сложно',
    prizes: 'Призы',
    prizesHint: 'Приз — промокод из раздела «Промоакции». Один код получают все, кому он выпал, поэтому ограничьте его количеством использований или сроком. Игра даёт от одной до трёх звёзд: приз подороже можно отдать только за две или три',
    needStars: 'За сколько',
    copyPrizes: 'Скопировать призы в игры, где их ещё нет',
    copied: 'Призы скопированы в другие игры',
    copyNone: 'Во всех играх уже есть призы',
    tryGame: 'Попробовать игру',
    saveGame: 'Сохранить игру',
    saveEffects: 'Сохранить эффекты',
    savedOk: 'Сохранено',
    stateOn: 'включено',
    stateOff: 'выключено',
    errorFewPrizes: 'Чтобы включить игру, добавьте минимум два варианта: промокод и, например, «Без приза»',
  },
  wheel: {
    title: 'Рулетка скидок',
    subtitle: 'Покупатель крутит колесо и получает ваш промокод. Цвета, шрифты и форма берутся из шаблона витрины',
    open: 'Рулетка скидок',
    back: 'К модальной рекламе',
    enabled: 'Показывать на витрине',
    enabledHint: 'Включите, когда добавите призы. Если все промокоды закончатся, колесо скроется само',
    segments: 'Секторы',
    segmentsHint: 'Приз сектора — промокод из раздела «Промоакции». Один код получают все, кому выпал этот сектор, поэтому ограничьте его количеством использований или сроком',
    noPromos: 'Промокодов ещё нет. Создайте их в разделе «Промоакции»',
    goPromos: 'Открыть промоакции',
    prize: 'Приз',
    noPrize: 'Без приза',
    labelUk: 'Надпись на украинском',
    labelRu: 'Надпись на русском',
    weight: 'Шанс',
    weightHint: 'Чем больше число, тем чаще выпадает приз',
    chance: 'Выпадает',
    spins: 'Выпало',
    dead: 'Промокод не действует: этот приз не разыгрывается',
    addSegment: 'Добавить приз',
    removeSegment: 'Удалить приз',
    texts: 'Тексты',
    textsHint: 'В пустое поле подставляется готовый текст',
    titleUk: 'Заголовок на украинском',
    titleRu: 'Заголовок на русском',
    textUk: 'Текст на украинском',
    textRu: 'Текст на русском',
    show: 'Показ',
    autoOpen: 'Открывать окно автоматически',
    autoOpenHint: 'Не чаще раза в 14 дней и не вместе с другой рекламой. Кнопка на странице есть всегда',
    delay: 'Через сколько секунд',
    repeat: 'Новый приз через, дней',
    repeatHint: '0 — только один раз',
    pages: 'Страницы',
    preview: 'Просмотр в шаблоне',
    previewHint: 'Цвета и форма как на витрине, шрифты здесь — админ-панели',
    current: '(сейчас на витрине)',
    save: 'Сохранить',
    saved: 'Рулетка сохранена',
    saveError: 'Не удалось сохранить',
    errorFewSegments: 'Добавьте минимум два сектора',
    errorNoPrize: 'Нужен хотя бы один действующий промокод и ещё один вариант, например «Без приза»',
    auditOn: 'Рулетка скидок сохранена (включена)',
    auditOff: 'Рулетка скидок сохранена (выключена)',
  },
  modalAds: {
    title: 'Модальная реклама',
    subtitle: 'Всплывающие баннеры на витрине: акции, подписки, промо',
    newCampaign: 'Новая кампания',
    statCampaigns: 'Кампаний',
    statViews: 'Показы',
    statClicks: 'Клики',
    statCtr: 'CTR',
    searchPlaceholder: 'Поиск по названию или заголовку…',
    tabAll: 'Все',
    tabActive: 'Активные',
    tabInactive: 'Неактивные',
    empty: 'Кампаний пока нет',
    emptyHint: 'Создайте первую модальную рекламу — например, попап со скидкой для новых посетителей',
    createCampaign: 'Создать кампанию',
    active: 'Активна',
    inactive: 'Выключена',
    enableCampaignAria: 'Включить кампанию',
    actionsAria: 'Действия',
    edit: 'Редактировать',
    resetStats: 'Сбросить статистику',
    delete: 'Удалить',
    statViewsShort: 'Показы',
    statClicksShort: 'Клики',
    statClosesShort: 'Закрытия',
    paginationAria: 'Пагинация',
    secSuffix: 'сек',
    sinceLabel: 'с',
    untilLabel: 'по',
    dialogTitleEdit: 'Редактировать кампанию',
    dialogTitleCreate: 'Новая кампания',
    dialogDescription: 'Настройте содержимое баннера, условия показа и расписание',
    sectionContent: 'Содержимое',
    campaignNameLabel: 'Название кампании',
    campaignNamePlaceholder: 'Скидка новым клиентам',
    bannerTitleLabel: 'Заголовок баннера',
    bannerTitlePlaceholder: '−10% на первый заказ',
    textLabel: 'Текст',
    textPlaceholder: 'Подпишитесь и получите промокод на скидку',
    bannerImageLabel: 'Изображение баннера',
    bannerImageHint: 'Рекомендуемая пропорция 16:9. Сжимается в WebP автоматически.',
    windowSizeLabel: 'Размер окна',
    sizeSmall: 'Маленький',
    sizeMedium: 'Средний',
    sizeLarge: 'Большой',
    buttonTextLabel: 'Текст кнопки',
    buttonTextPlaceholder: 'Перейти в каталог',
    buttonUrlLabel: 'Ссылка кнопки',
    buttonColorLabel: 'Цвет кнопки',
    colorTheme: 'Тема магазина',
    colorRed: 'Красный',
    colorOrange: 'Оранжевый',
    colorGreen: 'Зелёный',
    colorBlue: 'Синий',
    colorBlack: 'Чёрный',
    customColorLabel: 'Свой цвет',
    customColorAria: 'Свой цвет кнопки',
    sectionDesign: 'Дизайн',
    themeNames: {
      classic: 'Классика',
      gradient: 'Градиент',
      split: 'Сплит',
      minimal: 'Минимализм',
      dark: 'Тёмная',
      ticket: 'Купон',
    },
    livePreviewLabel: 'Живой предпросмотр',
    livePreviewHint: 'Так баннер будет выглядеть на витрине',
    previewDismiss: 'Не сейчас, спасибо',
    sectionWhereToShow: 'Где показывать',
    pageAll: 'Все страницы',
    pageHome: 'Главная',
    pageCatalog: 'Каталог',
    pageProduct: 'Карточка товара',
    pageCart: 'Корзина',
    sectionTrigger: 'Условие показа',
    triggerDelay: 'По задержке',
    triggerDelayHint: 'Через N секунд после открытия страницы',
    triggerScroll: 'По прокрутке',
    triggerScrollHint: 'Когда посетитель прокрутил N% страницы',
    triggerExit: 'При уходе',
    triggerExitHint: 'Когда курсор уходит к закрытию вкладки',
    delaySecondsLabel: 'Задержка, сек',
    scrollPercentLabel: 'Прокрутка, %',
    sectionFrequency: 'Частота показа',
    frequencyHint:
      'Витрина всё равно показывает не больше одного окна в день и никогда на оформлении заказа.',
    freqEvery: 'Каждый визит',
    freqSession: 'Раз за сессию',
    freqDays: 'Раз в N дней',
    daysBetweenAria: 'Дней между показами',
    daysSuffix: 'дней',
    sectionSchedule: 'Расписание',
    startLabel: 'Начало',
    endLabel: 'Окончание (необязательно)',
    campaignEnabledLabel: 'Кампания включена',
    cancel: 'Отмена',
    save: 'Сохранить',
    create: 'Создать',
    toastSaveError: 'Не удалось сохранить',
    toastUpdated: 'Кампания обновлена',
    toastCreated: 'Кампания создана',
    toastDeleted: 'Кампания удалена',
    toastStatsReset: 'Статистика сброшена',
    deleteTitle: 'Удалить кампанию?',
    deleteDescription: 'Кампания и её статистика будут удалены безвозвратно.',
  },
  productAnalytics: {
    title: 'Аналитика товара',
    period: 'за 30 дней',
    views: 'Просмотры',
    addToCart: 'В корзину',
    unitsSold: 'Продано, шт',
    revenue: 'Выручка',
    cartRate: 'Конверсия в корзину',
    purchaseRate: 'Конверсия в заказ',
  },
  productVariants: {
    axesTitle: 'Оси выбора',
    axesHint:
      'Добавьте оси (например «Размер», или «Цвет» + «Память»). Значения указывайте через запятую. Затем нажмите «Сгенерировать комбинации».',
    typeColor: 'цвет',
    typeText: 'текст',
    removeAxisAria: 'Удалить ось',
    valuesLabel: 'Значения (через запятую)',
    colorPlaceholder: 'Black, Blue, Silver',
    textPlaceholder: '39, 40, 41, 42',
    colorForAria: 'Цвет для',
    newAxisLabel: 'Новая ось',
    newAxisPlaceholder: 'Цвет',
    selectText: 'Текст',
    selectColor: 'Цвет',
    addAxis: 'Добавить ось',
    generateMatrix: 'Сгенерировать комбинации',
    combinationsTitle: 'Комбинации',
    combinationLabel: 'Комбинация',
    removeCombinationAria: 'Удалить комбинацию',
    priceLabel: 'Цена',
    oldPriceLabel: 'Старая цена',
    quantityLabel: 'Остаток',
    skuLabel: 'SKU',
    variantImageLabel: 'Фото варианта (для выбора цвета)',
  },
  productForm: {
    backToListAria: 'Назад к списку товаров',
    editTitle: 'Редактирование товара',
    createTitle: 'Новый товар',
    idPrefix: 'ID',
    fillInfoHint: 'Заполните информацию о товаре',
    cancel: 'Отмена',
    save: 'Сохранить',
    createProduct: 'Создать товар',
    tabMain: 'Основное',
    tabPrice: 'Цена и остатки',
    tabVariants: 'Варианты',
    tabCategories: 'Категории и группы',
    tabChars: 'Характеристики',
    tabSeo: 'SEO',
    photosTitle: 'Фотографии',
    mainPhotoLabel: 'Главное фото',
    mainPhotoHint: 'Отображается в каталоге и карточке товара.',
    galleryLabel: 'Галерея товара',
    galleryHint: 'Дополнительные фото товара. Можно загрузить несколько сразу.',
    photoAlt: 'Фото',
    deletePhotoAria: 'Удалить фото',
    uploading: 'Загрузка',
    photo: 'Фото',
    replace: 'Заменить',
    mainBadge: 'Главное',
    moveLeftAria: 'Переместить влево',
    moveRightAria: 'Переместить вправо',
    addPhoto: 'Добавить',
    galleryOrderHint: 'Первое фото — главное в галерее. Порядок можно изменить перетаскиванием или стрелками.',
    nameSectionTitle: 'Название и описание',
    nameRuLabel: 'Название (RU)',
    nameRuPlaceholder: 'Беспроводные наушники…',
    nameUkLabel: 'Название (UK)',
    nameUkPlaceholder: 'Бездротові навушники…',
    descRuLabel: 'Описание (RU)',
    descUkLabel: 'Описание (UK)',
    notesLabel: 'Приватные заметки (видны только администраторам)',
    identificationTitle: 'Идентификация и статус',
    skuLabel: 'Артикул (SKU)',
    barcodeLabel: 'Штрихкод',
    salesTypeLabel: 'Тип продаж',
    salesTypeRetail: 'Розница',
    salesTypeWholesale: 'Опт',
    salesTypeBoth: 'Розница и опт',
    visibleLabel: 'Показывать на сайте',
    visibleHint: 'Товар виден покупателям',
    popularLabel: 'Популярный товар',
    popularHint: 'Показывается в блоке «Популярные товары»',
    purchaseCounterTitle: 'Счётчик покупок',
    realOrdersLabel: 'Реальные покупки',
    realOrdersHint: 'Считается автоматически по заказам',
    purchasesBoostLabel: 'Приоритет в списках',
    purchasesBoostHint: 'Влияет только на порядок товаров в популярном, НЕ добавляется к показанному счётчику покупок',
    shownToBuyersLabel: 'Показывается покупателям',
    shownToBuyersHint: '«Купили N раз» на карточке товара',
    dimensionsTitle: 'Габариты и вес',
    widthLabel: 'Ширина, см',
    heightLabel: 'Высота, см',
    lengthLabel: 'Длина, см',
    weightLabel: 'Вес, кг',
    pricesTitle: 'Цены',
    priceLabel: 'Цена продажи *',
    oldPriceLabel: 'Старая цена (для скидки)',
    costPriceLabel: 'Цена закупки',
    currencyLabel: 'Валюта',
    priceFromLabel: 'Цена «от»',
    priceFromHint: 'Отображать как минимальную цену',
    stockTitle: 'Наличие',
    quantityLabel: 'Количество на складе',
    quantityHint: 'При нуле статус автоматически станет «Нет в наличии»',
    quantityHintVariants: 'Сумма остатков всех комбинаций во вкладке «Варианты»',
    unitLabel: 'Единица измерения',
    availabilityModeLabel: 'Статус при нулевом остатке',
    availabilityModeHint:
      'Действует только пока количество на складе равно нулю; предзаказ включается сам, когда товар раскупят. «Скоро в наличии» показывает товар с меткой, но без возможности купить. «Предзаказ» позволяет оформить заказ заранее и передаётся в Google Merchant как preorder.',
    availabilityModeDefault: 'Обычный (просто нет в наличии)',
    availabilityModeComingSoon: 'Скоро в наличии',
    availabilityModePreorder: 'Предзаказ',
    preorderDaysLabel: 'Срок изготовления, дней',
    preorderDaysHint: 'Покупатель увидит его на товаре, в корзине и в письме. Пусто: общий срок из Конструктора (страница товара).',
    variantsActiveNotice:
      'Включены варианты товара — цена и остаток ниже рассчитываются автоматически по вкладке «Варианты» (минимальная цена среди комбинаций, суммарный остаток) и недоступны для ручного редактирования. Чтобы задавать их вручную здесь, выключите варианты на вкладке «Варианты».',
    variantsToggleLabel: 'Включить варианты товара',
    variantsToggleHint:
      'Выбор по цвету, размеру и т.д. Пока выключено — покупатель видит один товар с ценой и остатком с вкладки «Цена и остатки»; ниже настроенные комбинации не применяются (и данные не теряются).',
    variantsOffHint:
      'Включите переключатель выше, чтобы настроить оси выбора (цвет, размер и т.д.) и цену/остаток для каждой комбинации.',
    productCategoriesTitle: 'Категории товара',
    noCategoriesHint: 'Категорий пока нет.',
    createCategoryLink: 'Создать категорию',
    productGroupsTitle: 'Группы товаров',
    noGroupsHint: 'Групп пока нет.',
    createGroupLink: 'Создать группу',
    placementTitle: 'Размещение',
    siteGroupLabel: 'Группа на сайте',
    notSelected: 'Не выбрано',
    marketplaceCategoryLabel: 'Категория маркетплейса',
    charsTitle: 'Характеристики товара',
    charsEmptyHint: 'Характеристики не добавлены. Например: «Цвет — чёрный», «Материал — металл».',
    charNamePlaceholder: 'Название (Цвет)',
    charNameAria: 'Название характеристики',
    charValuePlaceholder: 'Значение (Чёрный)',
    charValueAria: 'Значение характеристики',
    removeCharAria: 'Удалить характеристику',
    addChar: 'Добавить характеристику',
    seoTitle: 'SEO-настройки',
    metaTitleRuLabel: 'Meta Title (RU)',
    metaTitleUkLabel: 'Meta Title (UK)',
    metaDescRuLabel: 'Meta Description (RU)',
    metaDescUkLabel: 'Meta Description (UK)',
    feedTitleRuLabel: 'Заголовок в фиде Google (RU)',
    feedTitleUkLabel: 'Заголовок в фиде Google (UK)',
    toastNameRequired: 'Укажите название товара хотя бы на одном языке',
    toastPriceInvalid: 'Укажите корректную цену',
    toastVariantsOutdated: 'Оси выбора изменены. На вкладке «Варианты» нажмите «Сгенерировать комбинации».',
    toastVariantPrice: 'Укажите цену каждой комбинации на вкладке «Варианты» или удалите лишние.',
    toastUpdated: 'Товар обновлён',
    toastCreated: 'Товар создан',
    toastSaveError: 'Ошибка сохранения',
    saveChanges: 'Сохранить изменения',
  },
  auditLog: {
    recordDeleted: 'Удалено: {{name}}',
    productsPurged: 'Удалено навсегда товаров: {{count}} (id: {{ids}})',
    trashEmptied: 'Корзина товаров очищена',
    gatewayUpdated: 'Изменён шлюз {{code}}: включён — {{active}}, тестовый режим — {{test}}, изменённые поля: {{keys}}',
    refundDone: 'Возврат {{amount}} {{currency}} по заказу {{order}}',
    refundFailed: 'Попытка возврата {{amount}} {{currency}} по заказу {{order}} не подтверждена: {{reason}}',
    paymentMarkedPaid: 'Оплата {{order}} отмечена вручную (тестовый режим)',
    methodUpdated: 'Изменён способ {{code}}: включён — {{active}}, поля: {{keys}}',
    promotionCreated: 'Создана акция «{{name}}»',
    promotionUpdated: 'Изменена акция «{{name}}»',
    promotionEnabled: 'Акция включена',
    botLinked: 'Подключён Telegram {{name}} для управления магазином',
    promotionDisabled: 'Акция выключена',
    roleSaved: 'Сохранена роль «{{name}}», права: {{permissions}}',
    twoFactorOn: '2FA включена',
    twoFactorOff: '2FA выключена',
    twoFactorCodesRegenerated: 'Созданы новые резервные коды 2FA',
    twoFactorRecoveryUsed: 'Вход по резервному коду 2FA, осталось: {{left}}',
    twoFactorRequiredOn: '2FA стала обязательной для всех сотрудников',
    twoFactorRequiredOff: '2FA больше не обязательна',
    cronToggled: 'Задача {{id}}: включена — {{enabled}}',
    ipBanAdded: 'IP {{ip}} забанен вручную ({{duration}})',
    ipBanRemoved: 'Бан IP {{ip}} снят',
    ipBanSettingsSaved: 'Автобан за атаки: включён — {{enabled}}, длительность — {{minutes}} мин; уведомления — {{alerts}}; лимит страниц — {{bots}}',
    cronRunNow: 'Задача {{id}} запущена вручную',
    selfUpdateStarted: 'Запущено обновление системы',
    migrationsApplied: 'Применены обновления базы данных',
    photosMigrated: 'Фото перенесены в S3: {{count}}',
    unusedPhotosDeleted: 'Удалено неиспользуемых фото: {{count}}',
    cartReminderSent: 'Отправлено напоминание на {{email}}',
    cartsHidden: 'Скрыто корзин: {{count}}',
    logsClearedOld: 'Очистка логов старше {{days}} дн. ({{count}})',
    logsClearedAll: 'Полная очистка логов ({{count}})',
    campaignCreated: 'Создана кампания «{{name}}»',
    campaignUpdated: 'Изменена кампания «{{name}}»',
    campaignEnabled: 'Кампания включена',
    campaignDisabled: 'Кампания выключена',
    campaignDeleted: 'Кампания удалена',
    orderStatusChanged: 'Статус заказа: «{{label}}»',
    orderCreated: 'Заказ создан (№{{number}})',
    paymentStatusChanged: 'Оплата: {{label}}',
    trackingCreated: 'Создана ЭН {{number}}',
    addressChanged: 'Адрес доставки изменён: {{address}}',
    productCreated: 'Создан товар «{{name}}»',
    productUpdated: 'Изменён товар «{{name}}»',
    productsTrashed: 'Товары перемещены в корзину: {{ids}}',
    settingsUpdated: 'Обновлены настройки: {{keys}}',
    settingsUnchanged: 'Настройки сохранены (без изменений)',
    cacheCleared: 'Очищен кеш сайта',
    userCreated: 'Создан пользователь {{email}} (роль: {{role}})',
    userRoleChanged: 'Смена роли пользователя {{email}} на «{{role}}»',
    userActivated: 'Пользователь активирован',
    userDeactivated: 'Пользователь деактивирован',
    userDeleted: 'Пользователь удалён',
  },
}

const dictionaries: Record<Locale, AdminDictionary> = { uk, ru }

export function getAdminDictionary(locale: Locale): AdminDictionary {
  return dictionaries[locale]
}
