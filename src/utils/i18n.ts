import { ptBR } from "../locales/pt-BR";

export type Language = "pt-BR" | "en" | "es";

// This fork opens in Brazilian Portuguese when nothing was chosen yet and the
// browser language is not one of the supported ones.
export const DEFAULT_LANGUAGE: Language = "pt-BR";

// Order used by the language list in Settings and by the 🌐 toolbar button.
export const LANGUAGES: ReadonlyArray<{ readonly code: Language; readonly label: string }> = [
  { code: "pt-BR", label: "Português (BR)" },
  { code: "en", label: "English (EN)" },
  { code: "es", label: "Español (ES)" },
];

export const LANGUAGE_STORAGE_KEY = "iu_language";

export const translations = {
  en: {
    // Launch Screen
    localAccountAudit: "Local account audit",
    launchTitle: "Find the follows that do not follow back.",
    launchDescription: "Scan your Instagram follows, review risk signals, protect whitelisted accounts, and act only on the users you select.",
    runScan: "Run Scan",
    runsInBrowserOnly: "Runs in this browser session only",
    savedDataFor: "saved data for %s",
    loadCachedScan: "Load previous scan (%s accounts)",
    ready: "Ready",
    protected: "Protected",
    whitelist: "Whitelist",
    review: "Review",
    selectFirst: "Select first",

    // Toolbar
    scanNoticeBanner: "⚡ Fetching accounts in real time...",
    copyList: "Copy List",
    exportJson: "Export JSON",
    exportCsv: "Export CSV",
    unfollowSelected: "Unfollow Selected",
    selectPage: "Select Page",
    selectAll: "Select All",
    settings: "Settings",
    goBackConfirm: "Go back to Instagram?",
    copiedToClipboard: "List copied to clipboard!",
    unfollowDisabledPartialScan: "Unfollow disabled: the scan did not finish completely.",
    switchToSpanish: "Cambiar a Español",
    switchToEnglish: "Switch to English",
    switchToPortuguese: "Mudar para Português",

    // Scanner / Filters
    scanner: "Scanner",
    filters: "Filter",
    nonFollowers: "Non-Followers",
    followers: "Followers",
    verified: "Verified",
    private: "Private",
    withoutProfilePicture: "Without Profile Picture",
    searchPlaceholder: "Search users...",
    nonWhitelistedTab: "Non-Whitelisted",
    whitelistedTab: "Whitelisted",
    addToWhitelist: "Add to Whitelist",
    removeFromWhitelist: "Remove from Whitelist",
    noUsersFound: "No users found matching your filters.",
    page: "Page",
    of: "of",
    previous: "Previous",
    next: "Next",
    pause: "Pause",
    resume: "Resume",
    partialScanWarning: "⚠️ Incomplete scan: it was interrupted before every account was checked, so some non-followers may be missing. Mass unfollow is disabled to protect your account.",
    noPic: "No Pic",
    clear: "Clear",
    selectHeading: "Select in list",
    selectHeadingHint: "Adds every account shown that matches to the selection to unfollow",
    clearSelection: "Deselect",
    displayed: "Displayed",
    totalScanned: "Total scanned",
    scanSummary: "Scan Summary",
    unfollowCount: "Unfollow (%s)",
    unfollowConfirm: "Are you sure you want to unfollow the selected accounts?",
    scanInProgressWait: "Scan in progress: please wait until scan finishes to unfollow.",
    selectAtLeastOneUser: "Must select at least a single user to unfollow",

    // Settings
    settingsTitle: "Settings",
    language: "Language",
    theme: "Theme",
    themeDracula: "Dracula",
    themeOriginal: "Original",
    themeViolet: "Violet",
    themeGraphite: "Graphite blue",
    timeBetweenSearchCycles: "Default time between search cycles",
    timeToWaitAfterFiveCycles: "Default time to wait after five search cycles",
    timeBetweenUnfollows: "Default time between unfollows",
    timeToWaitAfterFiveUnfollows: "Default time to wait after five unfollows",
    usersPerSearchCycle: "Users fetched per request (count)",
    settingsWarning1: "WARNING: Modifying these settings can lead to your account being banned.",
    settingsWarning2: "USE IT AT YOUR OWN RISK!!!!",
    saveSettings: "Save Settings",
    cancel: "Cancel",
    close: "Close",
    save: "Save",
    warningPrefix: "WARNING:",

    // Whitelist Manager
    whitelistTitle: "Whitelist Management",
    whitelistDescription: "Manage users you want to protect from being unfollowed.",
    exportWhitelist: "Export Whitelist",
    importWhitelist: "Import Whitelist",
    clearWhitelist: "Clear Whitelist",
    clearWhitelistConfirm: "Are you sure you want to clear your whitelist?",
    whitelistExported: "Whitelist exported successfully!",
    whitelistImported: "Whitelist imported successfully!",
    whitelistCleared: "Whitelist cleared!",
    userSingular: "user",
    userPlural: "users",
    mergeWhitelist: "Merge (add to existing)",
    replaceWhitelist: "Replace (overwrite)",
    whitelistTip: "Export your whitelist to save it as a backup. You can import it later to restore your saved users.",
    pasteWhitelist: "Paste Usernames",
    pasteWhitelistPlaceholder: "Paste usernames here (separated by commas, spaces, or newlines)...",
    addPastedToWhitelist: "Add to Whitelist",
    pastedUsersAdded: "Added %s new users to whitelist!",
    noValidUsernamesFound: "No valid usernames found.",
    pastedUsersAlreadyExist: "All pasted users are already in the whitelist.",

    // Unfollowing Queue
    unfollowQueue: "Unfollow Queue",
    succeeded: "Succeeded",
    failed: "Failed",
    allDone: "All DONE!",
    unfollowed: "Unfollowed",
    failedToUnfollow: "Failed to unfollow",
    dailyUnfollowLimit: "Daily unfollow limit per account (0 = no limit)",
    accountsUnit: "(accounts)",
    dailyLimitReached: "Daily limit reached: %s unfollows today on this account. The queue stopped to protect it; continue tomorrow or raise the limit in Settings.",
    unfollowingProgress: "Unfollowing @%s (%s of %s)",
    unfollowedTodayOf: " · today %s of %s",
    historyTitle: "Unfollow history",
    historyToday: "Today",
    historyWeek: "Last 7 days",
    historyTotal: "Total",
    historyExport: "Export CSV",
    historyClear: "Clear history",
    historyClearConfirm: "Clear this account's unfollow history? Today's entries are kept, since the daily limit counts them.",
    historyNote: "Saved in this browser, per account. An unfollow is recorded when Instagram confirms it.",
    unfollowedBefore: "You unfollowed on %s",

    // Toasts & Notifications
    scanCompleted: "Scanning completed!",
    scanFailedFollowing: "Scan failed: could not load your following list from Instagram.",
    scanFailedFollowers: "Scan failed: could not load your followers list from Instagram.",
    scanAccountChanged: "Instagram account changed. Start a new scan for the current account.",
    indexingFollowersProgress: "Indexing followers (%s loaded)...",
    scanningFollowingProgress: "Checking followed accounts (%s checked)...",
    partialScanInterrupted: "Partial scan: checked %s accounts, but scan was interrupted.",
    rateLimitPause: "Instagram cooldown active. Pausing for %s seconds before retrying...",
    sleepingSafety: "Sleeping %s seconds to prevent getting temp blocked",
    loadedFromCache: "Loaded %s accounts from cache!",
    actionBlockedWarning: "⚠️ Instagram Action Block detected (feedback_required). Unfollow queue stopped to protect your account.",

    // Few in common (mutual followers)
    runMutualScan: "Find few in common",
    mutualScanNote: "Accounts you follow that %s or fewer of your follows also follow",
    fewMutuals: "Few in common",
    mutualsNone: "No one you follow follows them",
    mutualsWith: "Followed by %s",
    mutualsWithMore: "Followed by %s and %s more",
    mutualsPartial: " (first %s followers checked)",
    mutualDoubleChecking: "Double-checking %s: followers page %s...",
    loadingFollowingProgress: "Loading your following list (%s loaded)...",
    mutualChecksProgress: "Checking accounts in common: %s of %s",
    mutualSlowedDown: " (slowed down %sx: Instagram asked to wait)",
    mutualScanCompleted: "Done: all %s accounts checked.",
    mutualsMax: "In common (at most)",
    onlyNonFollowers: "Only who doesn't follow you (%s)",
    followsYou: "Follows you",
    followersLoadFailed: "Could not load your followers, so the “doesn't follow you” filter is off for this scan.",
    mutualBatchDone: "Done for now: %s accounts could not be checked. Run again later to retry them.",
    mutualBatchPause: "Batch of %s requests done. Resting to avoid a block, going on by itself in %s...",
    usingCachedFollowing: "Using your following list from %s min ago (%s accounts).",
    storageSaveFailed: "⚠️ Could not save progress in this browser (storage full?). Accounts checked from now on may be checked again next time.",
    stopScan: "Stop",
    stopScanHint: "End the scan now and keep what was checked, to review and unfollow. Run again later to continue.",
    mutualScanStoppedByUser: "Stopped: %s of %s accounts checked and kept. Run again later to continue.",
    mutualPendingBanner: "%s of %s accounts checked. Run again later to check the rest; checked accounts are kept.",
    mutualScanStopped: "Stopped: Instagram is throttling requests. Checked accounts are saved; try again later.",
    statusFollowers: "Followers",
    statusFollowing: "Following",
    statusCheckingFollowing: "Checking follows",
    statusInCommon: "In common",
    statusSlower: " · 🐢 %sx",
    statusDoubleCheck: "Checking @%s",
    statusPage: "p. %s",
    statusPause: "Safety pause",
    statusRateLimit: "Instagram asked to wait",
    statusBatchRest: "Rest between batches",
    statusUnfollowing: "Unfollow",
    statusToday: " · today %s",
  },
  es: {
    // Launch Screen
    localAccountAudit: "Auditoría local de cuenta",
    launchTitle: "Encuentra a quienes sigues pero no te siguen de vuelta.",
    launchDescription: "Escanea tus seguidos de Instagram, analiza señales de riesgo, protege cuentas en lista blanca y actúa solo sobre los usuarios seleccionados.",
    runScan: "Iniciar Escaneo",
    runsInBrowserOnly: "Se ejecuta solo en esta sesión del navegador",
    savedDataFor: "datos guardados de %s",
    loadCachedScan: "Cargar escaneo anterior (%s cuentas)",
    ready: "Listo",
    protected: "Protegido",
    whitelist: "Lista blanca",
    review: "Revisar",
    selectFirst: "Selecciona primero",

    // Toolbar
    scanNoticeBanner: "⚡ Obteniendo cuentas en tiempo real...",
    copyList: "Copiar Lista",
    exportJson: "Exportar JSON",
    exportCsv: "Exportar CSV",
    unfollowSelected: "Dejar de Seguir Seleccionados",
    selectPage: "Seleccionar Página",
    selectAll: "Seleccionar Todos",
    settings: "Ajustes",
    goBackConfirm: "¿Deseas volver a Instagram?",
    copiedToClipboard: "¡Lista copiada al portapapeles!",
    unfollowDisabledPartialScan: "Unfollow desactivado: el escaneo no finalizó por completo.",
    switchToSpanish: "Cambiar a Español",
    switchToEnglish: "Switch to English",
    switchToPortuguese: "Mudar para Português",

    // Scanner / Filters
    scanner: "Escáner",
    filters: "Filtros",
    nonFollowers: "No te siguen",
    followers: "Te siguen",
    verified: "Verificados",
    private: "Privados",
    withoutProfilePicture: "Sin foto de perfil",
    searchPlaceholder: "Buscar usuarios...",
    nonWhitelistedTab: "Fuera de Lista Blanca",
    whitelistedTab: "En Lista Blanca",
    addToWhitelist: "Añadir a Lista Blanca",
    removeFromWhitelist: "Quitar de Lista Blanca",
    noUsersFound: "No se encontraron usuarios con estos filtros.",
    page: "Página",
    of: "de",
    previous: "Anterior",
    next: "Siguiente",
    pause: "Pausar",
    resume: "Reanudar",
    partialScanWarning: "⚠️ Escaneo incompleto: se interrumpió antes de revisar todas las cuentas, por lo que pueden faltar cuentas que no te siguen. El unfollow masivo ha sido desactivado por seguridad.",
    noPic: "Sin foto",
    clear: "Limpiar",
    selectHeading: "Marcar en la lista",
    selectHeadingHint: "Agrega a la selección para dejar de seguir todas las cuentas mostradas que coinciden",
    clearSelection: "Desmarcar",
    displayed: "Mostrados",
    totalScanned: "Total escaneados",
    scanSummary: "Resumen",
    unfollowCount: "Dejar de Seguir (%s)",
    unfollowConfirm: "¿Estás seguro de dejar de seguir a las cuentas seleccionadas?",
    scanInProgressWait: "Escaneo en progreso: espera a que termine para dejar de seguir.",
    selectAtLeastOneUser: "Debes seleccionar al menos un usuario",

    // Settings
    settingsTitle: "Configuración",
    language: "Idioma",
    theme: "Tema",
    themeDracula: "Dracula",
    themeOriginal: "Original",
    themeViolet: "Violeta",
    themeGraphite: "Grafito azul",
    timeBetweenSearchCycles: "Tiempo entre ciclos de búsqueda",
    timeToWaitAfterFiveCycles: "Tiempo de espera tras cinco ciclos de búsqueda",
    timeBetweenUnfollows: "Tiempo entre cada unfollow",
    timeToWaitAfterFiveUnfollows: "Tiempo de espera tras cinco unfollows",
    usersPerSearchCycle: "Usuarios por solicitud (cantidad)",
    settingsWarning1: "ADVERTENCIA: Modificar estos valores puede provocar bloqueos en tu cuenta.",
    settingsWarning2: "¡ÚSALO BAJO TU PROPIO RIESGO!",
    saveSettings: "Guardar Ajustes",
    cancel: "Cancelar",
    close: "Cerrar",
    save: "Guardar",
    warningPrefix: "ADVERTENCIA:",

    // Whitelist Manager
    whitelistTitle: "Gestión de Lista Blanca",
    whitelistDescription: "Administra las cuentas que deseas proteger para no dejarlas de seguir.",
    exportWhitelist: "Exportar Lista Blanca",
    importWhitelist: "Importar Lista Blanca",
    clearWhitelist: "Borrar Lista Blanca",
    clearWhitelistConfirm: "¿Estás seguro de que deseas borrar tu lista blanca?",
    whitelistExported: "¡Lista blanca exportada correctamente!",
    whitelistImported: "¡Lista blanca importada correctamente!",
    whitelistCleared: "¡Lista blanca borrada!",
    userSingular: "usuario",
    userPlural: "usuarios",
    mergeWhitelist: "Combinar (añadir)",
    replaceWhitelist: "Reemplazar (sobrescribir)",
    whitelistTip: "Exporta tu lista blanca para guardarla como copia de seguridad. Puedes importarla después para restaurar tus usuarios guardados.",
    pasteWhitelist: "Pegar Usuarios",
    pasteWhitelistPlaceholder: "Pega nombres de usuario aquí (separados por comas, espacios o saltos de línea)...",
    addPastedToWhitelist: "Añadir a Lista Blanca",
    pastedUsersAdded: "¡Se añadieron %s nuevos usuarios a la lista blanca!",
    noValidUsernamesFound: "No se encontraron nombres de usuario válidos.",
    pastedUsersAlreadyExist: "Todos los usuarios pegados ya están en la lista blanca.",

    // Unfollowing Queue
    unfollowQueue: "Cola de Unfollow",
    succeeded: "Exitosos",
    failed: "Fallidos",
    allDone: "¡TODO LISTO!",
    unfollowed: "Dejó de seguir a",
    failedToUnfollow: "Error al dejar de seguir a",
    dailyUnfollowLimit: "Límite diario de unfollows por cuenta (0 = sin límite)",
    accountsUnit: "(cuentas)",
    dailyLimitReached: "Límite diario alcanzado: %s unfollows hoy en esta cuenta. La cola se detuvo para protegerla; sigue mañana o sube el límite en Ajustes.",
    unfollowingProgress: "Dejando de seguir a @%s (%s de %s)",
    unfollowedTodayOf: " · hoy %s de %s",
    historyTitle: "Historial de unfollows",
    historyToday: "Hoy",
    historyWeek: "Últimos 7 días",
    historyTotal: "Total",
    historyExport: "Exportar CSV",
    historyClear: "Borrar historial",
    historyClearConfirm: "¿Borrar el historial de unfollows de esta cuenta? Los de hoy se mantienen, porque el límite diario los cuenta.",
    historyNote: "Se guarda en este navegador, por cuenta. Cada unfollow se registra cuando Instagram lo confirma.",
    unfollowedBefore: "Dejaste de seguir el %s",

    // Toasts & Notifications
    scanCompleted: "¡Escaneo completado!",
    scanFailedFollowing: "Error en el escaneo: no se pudo cargar la lista de seguidos de Instagram.",
    scanFailedFollowers: "Error en el escaneo: no se pudo cargar la lista de seguidores de Instagram.",
    scanAccountChanged: "Cambió la cuenta de Instagram. Inicia un nuevo escaneo para la cuenta actual.",
    indexingFollowersProgress: "Indexando seguidores (%s cargados)...",
    scanningFollowingProgress: "Comprobando cuentas seguidas (%s revisadas)...",
    partialScanInterrupted: "Escaneo parcial: se revisaron %s cuentas, pero el escaneo fue interrumpido.",
    rateLimitPause: "Enfriamiento de Instagram activo. Pausando %s segundos antes de reintentar...",
    sleepingSafety: "Esperando %s segundos para prevenir bloqueos temporales",
    loadedFromCache: "¡Se cargaron %s cuentas del historial!",
    actionBlockedWarning: "⚠️ Bloqueo de acción de Instagram detectado (feedback_required). La cola se detuvo para proteger tu cuenta.",

    // Pocos en común
    runMutualScan: "Buscar pocos en común",
    mutualScanNote: "Cuentas que sigues y que %s o menos de tus seguidos también siguen",
    fewMutuals: "Pocos en común",
    mutualsNone: "Nadie que sigues la sigue",
    mutualsWith: "Seguido por %s",
    mutualsWithMore: "Seguido por %s y %s más",
    mutualsPartial: " (revisados los primeros %s seguidores)",
    mutualDoubleChecking: "Verificando %s: página de seguidores %s...",
    loadingFollowingProgress: "Cargando tus seguidos (%s cargados)...",
    mutualChecksProgress: "Revisando cuentas en común: %s de %s",
    mutualSlowedDown: " (más lento %sx: Instagram pidió esperar)",
    mutualScanCompleted: "Listo: las %s cuentas revisadas.",
    mutualsMax: "En común (como máximo)",
    onlyNonFollowers: "Solo quien no te sigue (%s)",
    followsYou: "Te sigue",
    followersLoadFailed: "No se pudieron cargar tus seguidores; el filtro “no te sigue” queda desactivado en este escaneo.",
    mutualBatchDone: "Listo por ahora: %s cuentas no se pudieron revisar. Ejecuta de nuevo más tarde para reintentarlas.",
    mutualBatchPause: "Lote de %s solicitudes listo. Descansando para evitar un bloqueo, sigue solo en %s...",
    usingCachedFollowing: "Usando tu lista de seguidos de hace %s min (%s cuentas).",
    storageSaveFailed: "⚠️ No se pudo guardar el progreso en este navegador (¿almacenamiento lleno?). Las cuentas revisadas desde ahora podrían revisarse de nuevo.",
    stopScan: "Detener",
    stopScanHint: "Termina el escaneo ahora y guarda lo revisado, para revisar y dejar de seguir. Ejecuta de nuevo más tarde para continuar.",
    mutualScanStoppedByUser: "Detenido: %s de %s cuentas revisadas y guardadas. Ejecuta de nuevo más tarde para continuar.",
    mutualPendingBanner: "%s de %s cuentas revisadas. Ejecuta de nuevo más tarde para revisar el resto; las revisadas se guardan.",
    mutualScanStopped: "Detenido: Instagram está limitando las solicitudes. Las cuentas revisadas se guardaron; intenta más tarde.",
    statusFollowers: "Seguidores",
    statusFollowing: "Seguidos",
    statusCheckingFollowing: "Revisando seguidos",
    statusInCommon: "En común",
    statusSlower: " · 🐢 %sx",
    statusDoubleCheck: "Revisando @%s",
    statusPage: "pág. %s",
    statusPause: "Pausa de seguridad",
    statusRateLimit: "Instagram pidió esperar",
    statusBatchRest: "Descanso entre lotes",
    statusUnfollowing: "Unfollow",
    statusToday: " · hoy %s",
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

// Every language must have every English key, or the build fails here.
const dictionaries: Readonly<Record<Language, Readonly<Record<TranslationKey, string>>>> = {
  ...translations,
  "pt-BR": ptBR,
};

const isLanguage = (value: string | null): value is Language => LANGUAGES.some(l => l.code === value);

export function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguage(saved)) {
      return saved;
    }
    const browserLanguage = navigator.language.toLowerCase();
    if (browserLanguage.startsWith("pt")) {
      return "pt-BR";
    }
    if (browserLanguage.startsWith("es")) {
      return "es";
    }
    if (browserLanguage.startsWith("en")) {
      return "en";
    }
  } catch {
    // fallback
  }
  return DEFAULT_LANGUAGE;
}

export function nextLanguage(lang: Language): Language {
  const index = LANGUAGES.findIndex(l => l.code === lang);
  return LANGUAGES[(index + 1) % LANGUAGES.length].code;
}

const SWITCH_TO_KEY: Readonly<Record<Language, TranslationKey>> = {
  "pt-BR": "switchToPortuguese",
  "en": "switchToEnglish",
  "es": "switchToSpanish",
};

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // ignore
  }
}

export function t(lang: Language, key: TranslationKey, ...args: (string | number)[]): string {
  const dict = dictionaries[lang] as Readonly<Record<TranslationKey, string>> | undefined;
  let text: string = dict?.[key] || translations.en[key];
  for (const arg of args) {
    text = text.replace("%s", String(arg));
  }
  return text;
}

// Tooltip of the 🌐 button: names the language a click switches to.
export function switchLanguageHint(lang: Language): string {
  return t(lang, SWITCH_TO_KEY[nextLanguage(lang)]);
}
