export type LanguageCode =
  | 'es'
  | 'en'
  | 'ca'
  | 'gl'
  | 'eu'
  | 'fr'
  | 'pt'
  | 'it'
  | 'de'
  | 'ro';

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  spanishName: string;
  englishName: string;
  regionHint: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'es',
    nativeName: 'Español',
    spanishName: 'Español',
    englishName: 'Spanish',
    regionHint: 'España / Latinoamérica',
  },
  {
    code: 'en',
    nativeName: 'English',
    spanishName: 'Inglés',
    englishName: 'English',
    regionHint: 'International',
  },
  {
    code: 'ca',
    nativeName: 'Català',
    spanishName: 'Catalán',
    englishName: 'Catalan',
    regionHint: 'Catalunya / València / Balears',
  },
  {
    code: 'gl',
    nativeName: 'Galego',
    spanishName: 'Gallego',
    englishName: 'Galician',
    regionHint: 'Galicia',
  },
  {
    code: 'eu',
    nativeName: 'Euskara',
    spanishName: 'Euskera / Vasco',
    englishName: 'Basque',
    regionHint: 'Euskal Herria',
  },
  {
    code: 'fr',
    nativeName: 'Français',
    spanishName: 'Francés',
    englishName: 'French',
    regionHint: 'France / Belgique / Suisse',
  },
  {
    code: 'pt',
    nativeName: 'Português',
    spanishName: 'Portugués',
    englishName: 'Portuguese',
    regionHint: 'Portugal / Brasil',
  },
  {
    code: 'it',
    nativeName: 'Italiano',
    spanishName: 'Italiano',
    englishName: 'Italian',
    regionHint: 'Italia',
  },
  {
    code: 'de',
    nativeName: 'Deutsch',
    spanishName: 'Alemán',
    englishName: 'German',
    regionHint: 'Deutschland / Österreich',
  },
  {
    code: 'ro',
    nativeName: 'Română',
    spanishName: 'Rumano',
    englishName: 'Romanian',
    regionHint: 'România',
  },
];

function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function filterLanguages(query: string): LanguageOption[] {
  const q = normalizeSearchText(query);
  if (!q) return SUPPORTED_LANGUAGES;
  return SUPPORTED_LANGUAGES.filter((lang) => {
    const haystack = normalizeSearchText(
      `${lang.nativeName} ${lang.spanishName} ${lang.englishName} ${lang.code} ${lang.regionHint}`
    );
    return haystack.includes(q);
  });
}

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}

export interface Messages {
  nav: {
    list: string;
    basket: string;
    offers: string;
    settings: string;
    addProduct: string;
  };
  onboarding: {
    languageTitle: string;
    languageSubtitle: string;
    searchPlaceholder: string;
    noLanguageResults: string;
    continueToTutorial: string;
    skipAll: string;
    stepOf: string;
    back: string;
    next: string;
    finish: string;
    skipTutorial: string;
    tourSteps: {
      list: { title: string; body: string };
      scanner: { title: string; body: string };
      add: { title: string; body: string };
      basket: { title: string; body: string };
      offers: { title: string; body: string };
      settings: { title: string; body: string };
    };
  };
  list: {
    title: string;
    subtitle: string;
    scanCode: string;
    scanShort: string;
    quickPricePlaceholder: string;
    addBtn: string;
    searchPlaceholder: string;
    filterAll: string;
    filterInBasket: string;
    filterUnselected: string;
    selectAll: string;
    deselectAll: string;
    productsCountOf: string;
    emptyListTitle: string;
    emptyFilteredTitle: string;
    emptyBody: string;
    edit: string;
    noticePrefix: string;
    unassignedStore: string;
    storeItemCount: string;
    addStoreHeading: string;
    addStorePlaceholder: string;
    addStoreBtn: string;
    addInStorePlaceholder: string;
    addMoreDetailsBtn: string;
    emptyStoreBody: string;
    removeEmptyStore: string;
    backToStores: string;
    enterStore: string;
    independentAccount: string;
    storeTotalLabel: string;
    storeFullListLabel: string;
    uploadPhotoQuick: string;
    changePhotoQuick: string;
    directoryHint: string;
    shareStore: string;
    shareCopied: string;
    dictateBtn: string;
    sortLabel: string;
    sortAdded: string;
    sortName: string;
    sortPrice: string;
    undoDelete: string;
    storesShort: string;
    nothingPending: string;
    pendingItemsCount: string;
    otherStorePlaceholder: string;
    openStoreBtn: string;
    viewFullListBtn: string;
    clearBoughtBtn: string;
    pendingSummary: string;
    setPriceBtn: string;
    scanOrPriceBtn: string;
    totalPriceLabel: string;
  };
  basket: {
    title: string;
    subtitle: string;
    tabToBuy: string;
    tabUpcoming: string;
    emptyTitle: string;
    emptySubtitle: string;
    remove: string;
    bought: string;
    alreadyBought: string;
    backToBasket: string;
    bySupermarket: string;
    independentAccountsTitle: string;
    independentAccountsNote: string;
    productsUnits: string;
    activeAlerts: string;
    overdue: string;
    dueNow: string;
    upcomingSoon: string;
    dateLabel: string;
    alertLabel: string;
    moveToBasket: string;
    upcomingCalendar: string;
    noUpcomingTitle: string;
    noUpcomingBody: string;
    reminderLabel: string;
    editDate: string;
    inBasket: string;
    addToBasket: string;
  };
  offers: {
    title: string;
    subtitle: string;
    aiButton: string;
    yourStores: string;
    allOffers: string;
    filterAllStores: string;
    filterMyStores: string;
    live247Badge: string;
    updatedAtLabel: string;
    yourStoreBadge: string;
    youSave: string;
    add: string;
    added: string;
    addStorePlaceholder: string;
    addStoreBtn: string;
    emptyStoresTitle: string;
    emptyStoresBody: string;
    emptyMyStoresTitle: string;
    emptyMyStoresBody: string;
  };
  settings: {
    title: string;
    subtitle: string;
    languageTitle: string;
    languageSubtitle: string;
    searchLanguagePlaceholder: string;
    noLanguageMatch: string;
    languageChangedNote: string;
    tutorialTitle: string;
    tutorialSubtitle: string;
    replayTutorial: string;
    notificationsTitle: string;
    currentStatus: string;
    statusAllowedActive: string;
    statusAllowedPaused: string;
    statusBlocked: string;
    statusInApp: string;
    statusPending: string;
    notificationsActiveBtn: string;
    allowNotificationsBtn: string;
    sendTestBtn: string;
    defaultReminderTitle: string;
    defaultReminderSubtitle: string;
    mobileTipPrefix: string;
    versionLabel: string;
    creatorLabel: string;
    reminder1Day: string;
    reminderSameDay: string;
    reminder2Days: string;
    reminder1Week: string;
    reminderNone: string;
    appearanceTitle: string;
    appearanceSubtitle: string;
    accentColorLabel: string;
    themeModeLabel: string;
    themeLight: string;
    themeDark: string;
    fontStyleLabel: string;
    fontSizeLabel: string;
    defaultSortLabel: string;
    installTitle: string;
    installSubtitle: string;
    installBtn: string;
    installedBadge: string;
    installAndroidTip: string;
    installIosTip: string;
    installDesktopTip: string;
    adminTitle: string;
    adminSubtitle: string;
    adminSetupHint: string;
    adminLoginHint: string;
    adminPasswordLabel: string;
    adminPasswordPlaceholder: string;
    adminActivateBtn: string;
    adminUnlockBtn: string;
    adminLockBtn: string;
    adminActiveBadge: string;
    adminDownloadBtn: string;
    adminDownloadingBtn: string;
    adminWhereToPutTitle: string;
    adminWhereToPutStep1: string;
    adminWhereToPutStep2: string;
    adminWhereToPutStep3: string;
  };
  modal: {
    editTitle: string;
    addTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    priceLabel: string;
    codeBtn: string;
    quantityLabel: string;
    storeLabel: string;
    storePlaceholder: string;
    categoryLabel: string;
    buyDateLabel: string;
    alertLabel: string;
    photoLabel: string;
    photoImportedHint: string;
    photoAutoAiHint: string;
    changePhoto: string;
    importPhoto: string;
    aiPreviewBtn: string;
    removePhoto: string;
    importedByBuyer: string;
    notesLabel: string;
    notesPlaceholder: string;
    cancel: string;
    saveChanges: string;
    addToList: string;
  };
  offlineBanner: string;
}

const ES: Messages = {
  nav: {
    list: 'Lista',
    basket: 'Cesta',
    offers: 'Ofertas',
    settings: 'Ajustes',
    addProduct: 'Añadir producto',
  },
  onboarding: {
    languageTitle: 'Elige tu idioma',
    languageSubtitle: 'Selecciona el idioma de MiCesta. Puedes cambiarlo luego en Ajustes.',
    searchPlaceholder: 'Buscar idioma (ej. Español, English, Français...)',
    noLanguageResults: 'No encontramos ese idioma. Prueba con otro nombre.',
    continueToTutorial: 'Empezar tutorial rápido',
    skipAll: 'Saltar',
    stepOf: 'Paso {current} de {total}',
    back: 'Anterior',
    next: 'Siguiente',
    finish: 'Finalizar',
    skipTutorial: 'Saltar tutorial',
    tourSteps: {
      list: {
        title: '1. Tus sitios con cuenta independiente',
        body: 'Añade un sitio (ej. Mercadona), pulsa para entrar en su lista y lleva su cuenta por separado.',
      },
      scanner: {
        title: '2. Añadir mediante escaneo',
        body: 'Pulsa aquí para leer el QR o código de barras, ver su foto e info, poner el precio y añadirlo.',
      },
      add: {
        title: '3. Añade dentro de tu tienda',
        body: 'Entra en un supermercado o tienda para añadir productos, elegir emoji o foto y escanear.',
      },
      basket: {
        title: '4. Cesta por tienda y próximas compras',
        body: 'Revisa lo que llevas por cada supermercado (sin mezclar cuentas) y tus avisos por fecha.',
      },
      offers: {
        title: '5. Ofertas de tus sitios',
        body: 'Consulta promociones adaptadas a las tiendas donde compras habitualmente.',
      },
      settings: {
        title: '6. Ajustes, idioma y tutorial',
        body: 'Activa notificaciones, cambia el idioma con buscador o vuelve a ver este tutorial aquí.',
      },
    },
  },
  list: {
    title: '¿Dónde vas a comprar?',
    subtitle: 'Toca un sitio para entrar en su lista. Cada tienda lleva su propia cuenta independiente.',
    scanCode: 'Añadir mediante escaneo',
    scanShort: 'Añadir mediante escaneo',
    quickPricePlaceholder: 'Precio €',
    addBtn: 'Añadir',
    searchPlaceholder: 'Buscar producto o nota...',
    filterAll: 'Todos',
    filterInBasket: 'En cesta',
    filterUnselected: 'Sin marcar',
    selectAll: 'Seleccionar todos',
    deselectAll: 'Deseleccionar todos',
    productsCountOf: '{shown} de {total} productos',
    emptyListTitle: 'No hay sitios añadidos todavía',
    emptyFilteredTitle: 'No hay productos con ese filtro',
    emptyBody: 'Escribe abajo el nombre del sitio donde vas a comprar (ej. Mercadona, Lidl, Froiz...) y pulsa Abrir.',
    edit: 'Editar',
    noticePrefix: 'Aviso',
    unassignedStore: 'Sin lugar asignado',
    storeItemCount: '{count} prod.',
    addStoreHeading: 'Añadir tienda o lugar',
    addStorePlaceholder: 'Añadir sitio (ej. Mercadona, Lidl...)',
    addStoreBtn: 'Abrir',
    addInStorePlaceholder: 'Ej.: 2 patatas, huevos, leche',
    addMoreDetailsBtn: 'Detalles / foto',
    emptyStoreBody: 'Todavía no hay productos en {store}. Escríbelos arriba y se sumarán solo a la cuenta de {store}.',
    removeEmptyStore: 'Quitar sitio',
    backToStores: 'Tiendas',
    enterStore: 'Entrar',
    independentAccount: 'Cuenta independiente',
    storeTotalLabel: 'Total en {store}',
    storeFullListLabel: 'Lista completa de {store}:',
    uploadPhotoQuick: 'Subir foto',
    changePhotoQuick: 'Cambiar foto',
    directoryHint: 'Cada lugar calcula únicamente sus propios productos.',
    shareStore: 'Compartir',
    shareCopied: 'Lista de {store} copiada para compartir.',
    dictateBtn: 'Dictar por voz',
    sortLabel: 'Ordenar',
    sortAdded: 'Como lo añadí',
    sortName: 'Por nombre',
    sortPrice: 'Por precio',
    undoDelete: 'Deshacer',
    storesShort: 'Tiendas',
    nothingPending: 'Nada pendiente',
    pendingItemsCount: '{count} por comprar',
    otherStorePlaceholder: 'Otra tienda',
    openStoreBtn: 'Abrir',
    viewFullListBtn: 'Ver lista completa',
    clearBoughtBtn: 'Borrar comprados ({count})',
    pendingSummary: 'Pendiente: {count} · {total}',
    setPriceBtn: 'Poner precio',
    scanOrPriceBtn: 'Escanear o añadir con precio',
    totalPriceLabel: 'Precio Total: {total}',
  },
  basket: {
    title: 'Cesta de compra',
    subtitle: 'Cada supermercado conserva su cuenta separada. Cambia arriba a Compras próximas para ver fechas.',
    tabToBuy: 'Para comprar',
    tabUpcoming: 'Compras próximas',
    emptyTitle: 'No hay productos seleccionados para comprar',
    emptySubtitle: 'Marca la casilla de los productos dentro de tu tienda o añádelos desde Compras próximas.',
    remove: 'Sacar',
    bought: 'Comprado',
    alreadyBought: 'Ya comprados',
    backToBasket: 'Volver a cesta',
    bySupermarket: 'Cuentas por supermercado',
    independentAccountsTitle: 'Cuentas independientes',
    independentAccountsNote: 'Cada sitio suma únicamente lo que vas a comprar en esa tienda.',
    productsUnits: '{count} prod. · {units} uds.',
    activeAlerts: 'Avisos activos',
    overdue: 'Fecha pasada',
    dueNow: 'Aviso activo hoy',
    upcomingSoon: 'Próximo aviso',
    dateLabel: 'Fecha:',
    alertLabel: 'Alerta:',
    moveToBasket: 'Pasar a cesta',
    upcomingCalendar: 'Calendario de compras próximas',
    noUpcomingTitle: 'No tienes compras con fecha programada',
    noUpcomingBody: 'Edita cualquier producto y elige cuándo lo quieres comprar para verlo aquí.',
    reminderLabel: 'Recordatorio:',
    editDate: 'Editar fecha',
    inBasket: 'En la cesta',
    addToBasket: 'Añadir a cesta',
  },
  offers: {
    title: 'Ofertas de supermercados',
    subtitle: 'Promociones de todos los supermercados actualizadas en directo 24/7.',
    aiButton: 'Actualizar ahora',
    yourStores: 'Tus lugares de compra',
    allOffers: 'Todos los supermercados',
    filterAllStores: 'Todos los supermercados',
    filterMyStores: 'Solo mis sitios',
    live247Badge: 'En directo 24/7',
    updatedAtLabel: 'Actualizado',
    yourStoreBadge: 'Tu tienda',
    youSave: 'Ahorras',
    add: 'Añadir',
    added: 'En la lista',
    addStorePlaceholder: 'Añadir lugar (ej. Mercadona, Froiz...)',
    addStoreBtn: 'Añadir lugar',
    emptyStoresTitle: 'No hay ofertas para mostrar ahora',
    emptyStoresBody: 'Prueba a cambiar a Todos los supermercados o pulsa Actualizar ahora.',
    emptyMyStoresTitle: 'Todavía no has añadido tus sitios de compra',
    emptyMyStoresBody: 'Añade tiendas en la pestaña Lista o aquí arriba para filtrar solo tus supermercados.',
  },
  settings: {
    title: 'Ajustes',
    subtitle: 'Idioma, tutorial rápido, notificaciones y preferencias de compra.',
    languageTitle: 'Idioma de la aplicación',
    languageSubtitle: 'Busca y elige el idioma que prefieras en cualquier momento.',
    searchLanguagePlaceholder: 'Buscar idioma...',
    noLanguageMatch: 'No hay idiomas que coincidan con esa búsqueda.',
    languageChangedNote: 'Idioma cambiado a',
    tutorialTitle: 'Tutorial rápido de uso',
    tutorialSubtitle: 'Vuelve a ver paso a paso dónde está cada herramienta de la app.',
    replayTutorial: 'Volver a ver el tutorial',
    notificationsTitle: 'Acceso de notificaciones',
    currentStatus: 'Estado actual:',
    statusAllowedActive: 'Permitidas y activas',
    statusAllowedPaused: 'Permitidas (pausadas)',
    statusBlocked: 'Bloqueadas en ajustes del navegador',
    statusInApp: 'Modo avisos dentro de la app',
    statusPending: 'Pendiente de activar',
    notificationsActiveBtn: 'Notificaciones activas',
    allowNotificationsBtn: 'Permitir notificaciones',
    sendTestBtn: 'Enviar prueba',
    defaultReminderTitle: 'Antelación predeterminada de alertas',
    defaultReminderSubtitle: 'Se aplicará por defecto cuando pongas fecha a un nuevo producto.',
    mobileTipPrefix: 'Si usas el navegador del móvil y no llegan los avisos, revisa los permisos de notificaciones del sitio.',
    versionLabel: 'Versión',
    creatorLabel: 'Creador:',
    reminder1Day: '1 día antes',
    reminderSameDay: 'El mismo día (09:00)',
    reminder2Days: '2 días antes',
    reminder1Week: '1 semana antes',
    reminderNone: 'Sin alerta automática',
    appearanceTitle: 'Apariencia y orden',
    appearanceSubtitle: 'Personaliza el color principal, modo claro u oscuro, letra y orden de lista.',
    accentColorLabel: 'Color principal',
    themeModeLabel: 'Apariencia',
    themeLight: 'Claro',
    themeDark: 'Oscuro',
    fontStyleLabel: 'Estilo de letra',
    fontSizeLabel: 'Tamaño de letra',
    defaultSortLabel: 'Ordenar productos',
    installTitle: 'Instalar aplicación',
    installSubtitle: 'Guarda MiCesta en la pantalla de inicio de tu móvil o PC para abrirla al instante y usarla sin conexión.',
    installBtn: 'Instalar aplicación',
    installedBadge: 'Instalada en este dispositivo',
    installAndroidTip: 'En Android (Chrome o Navegador Mi), pulsa Instalar arriba o abre el menú ⋮ -> Instalar aplicación.',
    installIosTip: 'En iPhone/iPad (Safari), pulsa el botón Compartir y elige "Añadir a pantalla de inicio".',
    installDesktopTip: 'En Chrome o Edge de ordenador, pulsa el icono de instalar en la barra de direcciones o menú -> Instalar MiCesta.',
    adminTitle: 'Modo administrador',
    adminSubtitle: 'Descarga el proyecto completo para generar tu .APK de Android o subirlo a tu propio servidor.',
    adminSetupHint: 'Primer uso: escribe tu contraseña de administrador para activar y proteger este panel.',
    adminLoginHint: 'Introduce la contraseña de administrador para desbloquear la descarga del proyecto.',
    adminPasswordLabel: 'Contraseña de administrador',
    adminPasswordPlaceholder: 'Escribe la contraseña...',
    adminActivateBtn: 'Activar y entrar',
    adminUnlockBtn: 'Entrar en modo administrador',
    adminLockBtn: 'Salir de modo administrador',
    adminActiveBadge: 'Activo',
    adminDownloadBtn: 'Descargar proyecto completo (.zip)',
    adminDownloadingBtn: 'Preparando .zip...',
    adminWhereToPutTitle: '¿Dónde lo subo para sacar el .APK?',
    adminWhereToPutStep1: '1. Sube los archivos descomprimidos del ZIP a un repositorio en GitHub (incluyendo .github/workflows/build-apk.yml).',
    adminWhereToPutStep2: '2. Entra en la pestaña Actions -> Compilar APK Android MiCesta -> Run workflow.',
    adminWhereToPutStep3: '3. En unos 2 minutos descarga MiCesta-Android-APK (app-debug.apk), o ábrelo con Android Studio.',
  },
  modal: {
    editTitle: 'Editar producto',
    addTitle: 'Añadir producto',
    nameLabel: 'Nombre del producto',
    namePlaceholder: 'Ej. Aceite de oliva, Leche, Detergente...',
    priceLabel: 'Precio (€)',
    codeBtn: 'Código',
    quantityLabel: 'Cantidad',
    storeLabel: 'Lugar donde lo compras',
    storePlaceholder: 'Escribe el nombre del lugar o tienda...',
    categoryLabel: 'Categoría',
    buyDateLabel: '¿Cuándo lo compras?',
    alertLabel: 'Alerta de aviso',
    photoLabel: 'Foto del producto',
    photoImportedHint: 'Has subido tu propia foto; se respetará tal cual.',
    photoAutoAiHint: 'Toca para importar tu foto con 1 toque. Si no subes una, asignamos una foto real automáticamente.',
    changePhoto: 'Cambiar foto',
    importPhoto: 'Subir o hacer foto',
    aiPreviewBtn: 'Buscar foto real gratis',
    removePhoto: 'Quitar',
    importedByBuyer: 'Foto subida por ti',
    notesLabel: 'Notas (opcional)',
    notesPlaceholder: 'Marca, tamaño o recordatorio...',
    cancel: 'Cancelar',
    saveChanges: 'Guardar cambios',
    addToList: 'Añadir a la lista',
  },
  offlineBanner: 'Modo sin conexión · Datos guardados en tu dispositivo',
};

const EN: Messages = {
  nav: {
    list: 'List',
    basket: 'Basket',
    offers: 'Offers',
    settings: 'Settings',
    addProduct: 'Add product',
  },
  onboarding: {
    languageTitle: 'Choose your language',
    languageSubtitle: 'Select your preferred language for MiCesta. You can change it later in Settings.',
    searchPlaceholder: 'Search language (e.g. English, Español, Français...)',
    noLanguageResults: 'No matching language found. Try another term.',
    continueToTutorial: 'Start quick tour',
    skipAll: 'Skip',
    stepOf: 'Step {current} of {total}',
    back: 'Back',
    next: 'Next',
    finish: 'Finish',
    skipTutorial: 'Skip tour',
    tourSteps: {
      list: {
        title: '1. Your stores with separate accounts',
        body: 'Add a store once (e.g. Mercadona), tap it to enter its list, and track its total independently.',
      },
      scanner: {
        title: '2. Camera barcode price scan',
        body: 'Tap here to scan a barcode and auto-fill the product and price.',
      },
      add: {
        title: '3. Real product photo & reminders',
        body: 'Upload your own photo in one tap. If you skip uploading, a realistic product photo is assigned automatically.',
      },
      basket: {
        title: '4. Per-store basket & upcoming purchases',
        body: 'Review each store basket separately without mixing totals, or manage upcoming alerts.',
      },
      offers: {
        title: '5. Store-matched offers',
        body: 'Browse deals prioritized for the stores where you actually shop.',
      },
      settings: {
        title: '6. Settings, language & tutorial',
        body: 'Manage notification permissions, search languages, or replay this tour anytime.',
      },
    },
  },
  list: {
    title: 'Where are you shopping?',
    subtitle: 'Tap a store to open its list. Every place keeps its own independent account.',
    scanCode: 'Add via scan',
    scanShort: 'Add via scan',
    quickPricePlaceholder: 'Price €',
    addBtn: 'Add',
    searchPlaceholder: 'Search product or note...',
    filterAll: 'All',
    filterInBasket: 'In basket',
    filterUnselected: 'Unchecked',
    selectAll: 'Select all',
    deselectAll: 'Deselect all',
    productsCountOf: '{shown} of {total} items',
    emptyListTitle: 'No shopping places yet',
    emptyFilteredTitle: 'No items match this filter',
    emptyBody: 'Type your first store name below (e.g. Mercadona, Aldi...) and tap Open.',
    edit: 'Edit',
    noticePrefix: 'Alert',
    unassignedStore: 'No store set',
    storeItemCount: '{count} items',
    addStoreHeading: 'Add store',
    addStorePlaceholder: 'Add store (e.g. Mercadona, Aldi...)',
    addStoreBtn: 'Open',
    addInStorePlaceholder: 'E.g. 2 potatoes, eggs, milk',
    addMoreDetailsBtn: 'Photo / pack',
    emptyStoreBody: 'No items in {store} yet. Add them above and they will count only toward {store}.',
    removeEmptyStore: 'Remove place',
    backToStores: 'Stores',
    enterStore: 'Open',
    independentAccount: 'Independent account',
    storeTotalLabel: 'Total at {store}',
    storeFullListLabel: 'Full {store} list:',
    uploadPhotoQuick: 'Upload photo',
    changePhotoQuick: 'Change photo',
    directoryHint: 'Each store totals only its own products.',
    shareStore: 'Share',
    shareCopied: '{store} list copied to clipboard.',
    dictateBtn: 'Voice dictate',
    sortLabel: 'Sort',
    sortAdded: 'As added',
    sortName: 'By name',
    sortPrice: 'By price',
    undoDelete: 'Undo',
    storesShort: 'Stores',
    nothingPending: 'Nothing yet',
    pendingItemsCount: '{count} to buy',
    otherStorePlaceholder: 'Another store',
    openStoreBtn: 'Open',
    viewFullListBtn: 'View full list',
    clearBoughtBtn: 'Clear bought ({count})',
    pendingSummary: 'To buy: {count} · {total}',
    setPriceBtn: 'Set price',
    scanOrPriceBtn: 'Scan or add with price',
    totalPriceLabel: 'Total Price: {total}',
  },
  basket: {
    title: 'Shopping basket',
    subtitle: 'Every store keeps a separate total. Switch above to Upcoming to view scheduled dates.',
    tabToBuy: 'To buy',
    tabUpcoming: 'Upcoming',
    emptyTitle: 'No items selected to buy',
    emptySubtitle: 'Check items inside a store or add them from Upcoming purchases.',
    remove: 'Remove',
    bought: 'Bought',
    alreadyBought: 'Already bought',
    backToBasket: 'Back to basket',
    bySupermarket: 'Accounts by store',
    independentAccountsTitle: 'Independent accounts',
    independentAccountsNote: 'Each store counts only the items you are buying there.',
    productsUnits: '{count} items · {units} units',
    activeAlerts: 'Active alerts',
    overdue: 'Overdue',
    dueNow: 'Due today',
    upcomingSoon: 'Upcoming alert',
    dateLabel: 'Date:',
    alertLabel: 'Alert:',
    moveToBasket: 'Move to basket',
    upcomingCalendar: 'Upcoming schedule',
    noUpcomingTitle: 'No scheduled purchases yet',
    noUpcomingBody: 'Edit any item and pick a purchase date to see it listed here.',
    reminderLabel: 'Reminder:',
    editDate: 'Edit date',
    inBasket: 'In basket',
    addToBasket: 'Add to basket',
  },
  offers: {
    title: 'Supermarket offers',
    subtitle: 'Live promotions across all supermarkets updated 24/7.',
    aiButton: 'Refresh now',
    yourStores: 'Your shopping places',
    allOffers: 'All supermarkets',
    filterAllStores: 'All supermarkets',
    filterMyStores: 'Only my stores',
    live247Badge: 'Live 24/7',
    updatedAtLabel: 'Updated',
    yourStoreBadge: 'Your store',
    youSave: 'Save',
    add: 'Add',
    added: 'In list',
    addStorePlaceholder: 'Add a shopping place...',
    addStoreBtn: 'Add place',
    emptyStoresTitle: 'No offers to show right now',
    emptyStoresBody: 'Switch to All supermarkets or tap Refresh now.',
    emptyMyStoresTitle: 'You have not added any stores yet',
    emptyMyStoresBody: 'Add stores in List or above to filter offers only for your stores.',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Language, quick tutorial, notifications, and shopping preferences.',
    languageTitle: 'App language',
    languageSubtitle: 'Search and pick your preferred language at any time.',
    searchLanguagePlaceholder: 'Search language...',
    noLanguageMatch: 'No languages match your search.',
    languageChangedNote: 'Language changed to',
    tutorialTitle: 'Quick guided tour',
    tutorialSubtitle: 'Replay the step-by-step walkthrough pointing to every app feature.',
    replayTutorial: 'Watch tutorial again',
    notificationsTitle: 'Notification access',
    currentStatus: 'Current status:',
    statusAllowedActive: 'Allowed and active',
    statusAllowedPaused: 'Allowed (paused)',
    statusBlocked: 'Blocked in browser settings',
    statusInApp: 'In-app alerts mode',
    statusPending: 'Pending permission',
    notificationsActiveBtn: 'Notifications active',
    allowNotificationsBtn: 'Allow notifications',
    sendTestBtn: 'Send test',
    defaultReminderTitle: 'Default alert timing',
    defaultReminderSubtitle: 'Applied by default whenever you set a buy date on a new item.',
    mobileTipPrefix: 'If alerts do not arrive in your mobile browser, check site notification permissions in your browser settings.',
    versionLabel: 'Version',
    creatorLabel: 'Creator:',
    reminder1Day: '1 day before',
    reminderSameDay: 'Same day (09:00)',
    reminder2Days: '2 days before',
    reminder1Week: '1 week before',
    reminderNone: 'No automatic alert',
    appearanceTitle: 'Appearance & sorting',
    appearanceSubtitle: 'Customize accent color, light/dark mode, typography, and default list order.',
    accentColorLabel: 'Accent color',
    themeModeLabel: 'Theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    fontStyleLabel: 'Font style',
    fontSizeLabel: 'Font size',
    defaultSortLabel: 'Sort products',
    installTitle: 'Install app',
    installSubtitle: 'Add MiCesta directly to your home screen for quick launch and offline access.',
    installBtn: 'Install app',
    installedBadge: 'Installed on this device',
    installAndroidTip: 'On Android Chrome or Mi Browser, tap Install above or open menu ⋮ -> Install app.',
    installIosTip: 'On iPhone/iPad Safari, tap Share -> Add to Home Screen.',
    installDesktopTip: 'In Chrome or Edge desktop, click the install icon in the address bar or menu -> Install MiCesta.',
    adminTitle: 'Admin mode',
    adminSubtitle: 'Download the full project package to generate your Android APK or host it.',
    adminSetupHint: 'First-time setup: enter your chosen admin passcode once to activate and lock this panel.',
    adminLoginHint: 'Enter the admin passcode to unlock full project download.',
    adminPasswordLabel: 'Admin passcode',
    adminPasswordPlaceholder: 'Enter passcode...',
    adminActivateBtn: 'Activate & unlock',
    adminUnlockBtn: 'Unlock admin mode',
    adminLockBtn: 'Exit admin mode',
    adminActiveBadge: 'Active',
    adminDownloadBtn: 'Download full project (.zip)',
    adminDownloadingBtn: 'Preparing .zip...',
    adminWhereToPutTitle: 'Where do I upload it to build the .APK?',
    adminWhereToPutStep1: '1. Upload the extracted ZIP contents to a GitHub repository (including .github/workflows/build-apk.yml).',
    adminWhereToPutStep2: '2. Open the Actions tab -> Compilar APK Android MiCesta -> Run workflow.',
    adminWhereToPutStep3: '3. After ~2 minutes, download MiCesta-Android-APK (app-debug.apk), or open it in Android Studio.',
  },
  modal: {
    editTitle: 'Edit product',
    addTitle: 'Add product',
    nameLabel: 'Product name',
    namePlaceholder: 'e.g. Olive oil, Milk, Detergent...',
    priceLabel: 'Price (€)',
    codeBtn: 'Scan',
    quantityLabel: 'Quantity',
    storeLabel: 'Store where you buy it',
    storePlaceholder: 'Enter store or shopping place...',
    categoryLabel: 'Category',
    buyDateLabel: 'When do you need to buy it?',
    alertLabel: 'Reminder alert',
    photoLabel: 'Product photo',
    photoImportedHint: 'You uploaded your own photo; it will stay unchanged.',
    photoAutoAiHint: 'Tap to upload your photo in one click. Otherwise, a realistic photo is fetched automatically.',
    changePhoto: 'Change photo',
    importPhoto: 'Upload or take photo',
    aiPreviewBtn: 'Find real photo free',
    removePhoto: 'Remove',
    importedByBuyer: 'Photo uploaded by shopper',
    notesLabel: 'Notes (optional)',
    notesPlaceholder: 'Brand, aisle, size, or deal note...',
    cancel: 'Cancel',
    saveChanges: 'Save changes',
    addToList: 'Add to list',
  },
  offlineBanner: 'Offline mode · Data saved on your device',
};

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

function mergeMessages(base: Messages, patch: DeepPartial<Messages>): Messages {
  return {
    nav: { ...base.nav, ...(patch.nav as Partial<Messages['nav']>) },
    onboarding: {
      ...base.onboarding,
      ...(patch.onboarding as Partial<Messages['onboarding']>),
      tourSteps: {
        list: { ...base.onboarding.tourSteps.list, ...(patch.onboarding?.tourSteps?.list || {}) },
        scanner: { ...base.onboarding.tourSteps.scanner, ...(patch.onboarding?.tourSteps?.scanner || {}) },
        add: { ...base.onboarding.tourSteps.add, ...(patch.onboarding?.tourSteps?.add || {}) },
        basket: { ...base.onboarding.tourSteps.basket, ...(patch.onboarding?.tourSteps?.basket || {}) },
        offers: { ...base.onboarding.tourSteps.offers, ...(patch.onboarding?.tourSteps?.offers || {}) },
        settings: { ...base.onboarding.tourSteps.settings, ...(patch.onboarding?.tourSteps?.settings || {}) },
      },
    },
    list: { ...base.list, ...(patch.list as Partial<Messages['list']>) },
    basket: { ...base.basket, ...(patch.basket as Partial<Messages['basket']>) },
    offers: { ...base.offers, ...(patch.offers as Partial<Messages['offers']>) },
    settings: { ...base.settings, ...(patch.settings as Partial<Messages['settings']>) },
    modal: { ...base.modal, ...(patch.modal as Partial<Messages['modal']>) },
    offlineBanner: patch.offlineBanner || base.offlineBanner,
  };
}

const TRANSLATIONS: Record<LanguageCode, Messages> = {
  es: ES,
  en: EN,
  ca: mergeMessages(ES, {
    nav: { list: 'Llista', basket: 'Cistella', offers: 'Ofertes', settings: 'Configuració', addProduct: 'Afegir producte' },
    onboarding: {
      languageTitle: 'Tria el teu idioma',
      languageSubtitle: 'Selecciona l’idioma de MiCesta. El pots canviar després a Configuració.',
      searchPlaceholder: 'Cercar idioma...',
      continueToTutorial: 'Començar tutorial ràpid',
      skipAll: 'Saltar',
      back: 'Anterior',
      next: 'Següent',
      finish: 'Finalitzar',
      skipTutorial: 'Saltar tutorial',
    },
    list: { title: 'Els teus llocs de compra', backToStores: 'Tornar als llocs', scanCode: 'Escanejar codi', addBtn: 'Afegir', shareStore: 'Compartir' },
    basket: { title: 'Cistella de compra', tabToBuy: 'Per comprar', tabUpcoming: 'Compres properes' },
    offers: { title: 'Ofertes de les teves botigues' },
    settings: { title: 'Configuració', languageTitle: 'Idioma de l’aplicació', tutorialTitle: 'Tutorial ràpid d’ús', replayTutorial: 'Tornar a veure el tutorial', notificationsTitle: 'Accés a notificacions', versionLabel: 'Versió', creatorLabel: 'Creador:' },
  }),
  gl: mergeMessages(ES, {
    nav: { list: 'Lista', basket: 'Cesta', offers: 'Ofertas', settings: 'Axustes', addProduct: 'Engadir produto' },
    onboarding: { languageTitle: 'Escolle o teu idioma', continueToTutorial: 'Comezar titorial rápido', skipAll: 'Saltar', back: 'Anterior', next: 'Seguinte', finish: 'Rematar' },
    list: { title: 'Os teus sitios de compra', backToStores: 'Volver aos sitios', scanCode: 'Escanear código', addBtn: 'Engadir' },
    settings: { title: 'Axustes', languageTitle: 'Idioma da aplicación', replayTutorial: 'Volver ver o titorial', versionLabel: 'Versión', creatorLabel: 'Creador:' },
  }),
  eu: mergeMessages(ES, {
    nav: { list: 'Zerrenda', basket: 'Saskia', offers: 'Eskaintzak', settings: 'Ezarpenak', addProduct: 'Produktua gehitu' },
    onboarding: { languageTitle: 'Aukeratu zure hizkuntza', searchPlaceholder: 'Bilatu hizkuntza...', continueToTutorial: 'Hasi gida azkarra', skipAll: 'Saltatu', back: 'Aurrekoa', next: 'Hurrengoa', finish: 'Amaitu' },
    list: { title: 'Zure erosketa-lekuak', backToStores: 'Itzuli lekuetara', scanCode: 'Kodea eskaneatu', addBtn: 'Gehitu' },
    basket: { title: 'Erosketa-saskia', tabToBuy: 'Erosteko', tabUpcoming: 'Hurrengo erosketak' },
    offers: { title: 'Zure dendetako eskaintzak' },
    settings: { title: 'Ezarpenak', languageTitle: 'Aplikazioaren hizkuntza', replayTutorial: 'Ikusi gida berriro', notificationsTitle: 'Jakinarazpenen sarbidea', versionLabel: 'Bertsioa', creatorLabel: 'Sortzailea:' },
  }),
  fr: mergeMessages(EN, {
    nav: { list: 'Liste', basket: 'Panier', offers: 'Offres', settings: 'Paramètres', addProduct: 'Ajouter un produit' },
    onboarding: {
      languageTitle: 'Choisissez votre langue',
      languageSubtitle: 'Sélectionnez la langue de MiCesta. Modifiable à tout moment dans Paramètres.',
      searchPlaceholder: 'Rechercher une langue...',
      continueToTutorial: 'Démarrer le tutoriel rapide',
      skipAll: 'Passer',
      stepOf: 'Étape {current} sur {total}',
      back: 'Précédent',
      next: 'Suivant',
      finish: 'Terminer',
      skipTutorial: 'Passer le tutoriel',
    },
    list: { title: 'Vos lieux d’achat', backToStores: 'Retour aux magasins', scanCode: 'Scanner le code', scanShort: 'Scanner', addBtn: 'Ajouter', shareStore: 'Partager' },
    basket: { title: 'Panier d’achats', tabToBuy: 'À acheter', tabUpcoming: 'Achats à venir', bought: 'Acheté', remove: 'Retirer' },
    offers: { title: 'Offres de vos magasins', add: 'Ajouter' },
    settings: {
      title: 'Paramètres',
      languageTitle: 'Langue de l’application',
      searchLanguagePlaceholder: 'Rechercher une langue...',
      tutorialTitle: 'Tutoriel rapide',
      replayTutorial: 'Revoir le tutoriel',
      notificationsTitle: 'Accès aux notifications',
      versionLabel: 'Version',
      creatorLabel: 'Créateur :',
    },
  }),
  pt: mergeMessages(EN, {
    nav: { list: 'Lista', basket: 'Cesta', offers: 'Ofertas', settings: 'Definições', addProduct: 'Adicionar produto' },
    onboarding: {
      languageTitle: 'Escolha o seu idioma',
      languageSubtitle: 'Selecione o idioma do MiCesta. Pode alterar depois nas Definições.',
      searchPlaceholder: 'Pesquisar idioma...',
      continueToTutorial: 'Iniciar tutorial rápido',
      skipAll: 'Saltar',
      stepOf: 'Passo {current} de {total}',
      back: 'Anterior',
      next: 'Seguinte',
      finish: 'Concluir',
      skipTutorial: 'Saltar tutorial',
    },
    list: { title: 'Os seus locais de compra', backToStores: 'Voltar aos locais', scanCode: 'Ler código', scanShort: 'Ler', addBtn: 'Adicionar', shareStore: 'Partilhar' },
    basket: { title: 'Cesta de compras', tabToBuy: 'Para comprar', tabUpcoming: 'Próximas compras', bought: 'Comprado', remove: 'Remover' },
    offers: { title: 'Ofertas das suas lojas', add: 'Adicionar' },
    settings: { title: 'Definições', languageTitle: 'Idioma da aplicação', searchLanguagePlaceholder: 'Pesquisar idioma...', tutorialTitle: 'Tutorial rápido', replayTutorial: 'Rever tutorial', notificationsTitle: 'Acesso às notificações', versionLabel: 'Versão', creatorLabel: 'Criador:' },
  }),
  it: mergeMessages(EN, {
    nav: { list: 'Lista', basket: 'Carrello', offers: 'Offerte', settings: 'Impostazioni', addProduct: 'Aggiungi prodotto' },
    onboarding: {
      languageTitle: 'Scegli la tua lingua',
      languageSubtitle: 'Seleziona la lingua di MiCesta. Puoi cambiarla in qualsiasi momento nelle Impostazioni.',
      searchPlaceholder: 'Cerca lingua...',
      continueToTutorial: 'Inizia tutorial rapido',
      skipAll: 'Salta',
      stepOf: 'Passo {current} di {total}',
      back: 'Indietro',
      next: 'Avanti',
      finish: 'Fine',
      skipTutorial: 'Salta tutorial',
    },
    list: { title: 'I tuoi negozi', backToStores: 'Torna ai negozi', scanCode: 'Scansiona codice', scanShort: 'Scansiona', addBtn: 'Aggiungi', shareStore: 'Condividi' },
    basket: { title: 'Carrello della spesa', tabToBuy: 'Da comprare', tabUpcoming: 'Prossimi acquisti', bought: 'Acquistato', remove: 'Rimuovi' },
    offers: { title: 'Offerte dei tuoi negozi', add: 'Aggiungi' },
    settings: { title: 'Impostazioni', languageTitle: 'Lingua dell’app', searchLanguagePlaceholder: 'Cerca lingua...', tutorialTitle: 'Tutorial rapido', replayTutorial: 'Rivedi tutorial', notificationsTitle: 'Accesso notifiche', versionLabel: 'Versione', creatorLabel: 'Creatore:' },
  }),
  de: mergeMessages(EN, {
    nav: { list: 'Liste', basket: 'Korb', offers: 'Angebote', settings: 'Einstellungen', addProduct: 'Produkt hinzufügen' },
    onboarding: {
      languageTitle: 'Sprache auswählen',
      languageSubtitle: 'Wähle die Sprache für MiCesta. Du kannst sie jederzeit in den Einstellungen ändern.',
      searchPlaceholder: 'Sprache suchen...',
      continueToTutorial: 'Kurzanleitung starten',
      skipAll: 'Überspringen',
      stepOf: 'Schritt {current} von {total}',
      back: 'Zurück',
      next: 'Weiter',
      finish: 'Fertig',
      skipTutorial: 'Anleitung überspringen',
    },
    list: { title: 'Deine Einkaufsorte', backToStores: 'Zurück zu den Orten', scanCode: 'Barcode scannen', scanShort: 'Scannen', addBtn: 'Hinzufügen', shareStore: 'Teilen' },
    basket: { title: 'Einkaufskorb', tabToBuy: 'Zu kaufen', tabUpcoming: 'Nächste Einkäufe', bought: 'Gekauft', remove: 'Entfernen' },
    offers: { title: 'Angebote deiner Märkte', add: 'Hinzufügen' },
    settings: { title: 'Einstellungen', languageTitle: 'App-Sprache', searchLanguagePlaceholder: 'Sprache suchen...', tutorialTitle: 'Kurzanleitung', replayTutorial: 'Anleitung erneut ansehen', notificationsTitle: 'Benachrichtigungen', versionLabel: 'Version', creatorLabel: 'Ersteller:' },
  }),
  ro: mergeMessages(EN, {
    nav: { list: 'Listă', basket: 'Coș', offers: 'Oferte', settings: 'Setări', addProduct: 'Adaugă produs' },
    onboarding: {
      languageTitle: 'Alege limba',
      languageSubtitle: 'Selectează limba pentru MiCesta. O poți schimba oricând din Setări.',
      searchPlaceholder: 'Caută limba...',
      continueToTutorial: 'Începe ghidul rapid',
      skipAll: 'Sari peste',
      stepOf: 'Pasul {current} din {total}',
      back: 'Înapoi',
      next: 'Următorul',
      finish: 'Finalizează',
      skipTutorial: 'Sari peste ghid',
    },
    list: { title: 'Locurile tale de cumpărături', backToStores: 'Înapoi la magazine', scanCode: 'Scanează cod', scanShort: 'Scanează', addBtn: 'Adaugă', shareStore: 'Distribuie' },
    basket: { title: 'Coș de cumpărături', tabToBuy: 'De cumpărat', tabUpcoming: 'Cumpărături viitoare', bought: 'Cumpărat', remove: 'Scoate' },
    offers: { title: 'Oferte din magazinele tale', add: 'Adaugă' },
    settings: { title: 'Setări', languageTitle: 'Limba aplicației', searchLanguagePlaceholder: 'Caută limba...', tutorialTitle: 'Ghid rapid', replayTutorial: 'Vezi ghidul din nou', notificationsTitle: 'Acces notificări', versionLabel: 'Versiune', creatorLabel: 'Creator:' },
  }),
};

export function getMessages(code: LanguageCode): Messages {
  return TRANSLATIONS[code] || TRANSLATIONS.es;
}

export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template
  );
}
