import type { Language } from '../types';

export interface Translations {
  brandName: string;
  amigo100Button: string;
  entryCivil: string;
  entryPro: string;
  emailLabel: string;
  proOnlyNotice: string;
  switchToPro: string;
  backToFeed: string;
  countryLabel: string;
  regionLabel: string;
  cityLabel: string;
  neighborhoodLabel: string;
  allNeighborhoods: string;
  allRegions: string;
  allCities: string;
  geoLoading: string;
  searchNeighborhoodOption: string;
  searchNeighborhoodPlaceholder: string;
  customPlaceToggle: string;
  postalCodeLabel: string;
  postalCodePlaceholder: string;
  postalPickCity: string;
  postalNoMatch: string;
  postalModeCode: string;
  postalModeCity: string;
  postalCityPlaceholder: string;
  postalPickPostal: string;
  postalCityNoMatch: string;
  customPlaceCancel: string;
  customPlaceApply: string;
  customPlaceTitle: string;
  leftColumnTitle: string;
  rightColumnTitle: string;
  searchPlaceholder: string;
  clearSearch: string;
  tabSearch: string;
  tabPublish: string;
  tabAdmins: string;
  adminDirTitle: string;
  adminDirSelectLabel: string;
  adminDirFilterPlaceholder: string;
  adminDirEmailLabel: string;
  adminDirNotListed: string;
  adminDirEmpty: string;
  adminDirPickCityHint: string;
  // Auth & Profile
  authHeading: string;
  authSubheading: string;
  continueWithGoogle: string;
  signOut: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  saveProfile: string;
  profileSaved: string;
  profileIncompleteNotice: string;
  editProfile: string;
  hideProfile: string;
  guestUser: string;
  // Composer
  publishTitle: string;
  editPostTitle: string;
  newPostButton: string;
  closeForm: string;
  categoryLabel: string;
  postHeadlineLabel: string;
  postHeadlinePlaceholder: string;
  postDescLabel: string;
  postDescPlaceholder: string;
  sourceLabel: string;
  sourcePlaceholder: string;
  addressLabel: string;
  addressPlaceholder: string;
  priceLabel: string;
  pricePlaceholder: string;
  sharePhoneNote: string;
  publishSubmit: string;
  updateSubmit: string;
  publishing: string;
  signInToPublish: string;
  completeProfileToPublish: string;
  // Feed
  feedCountOne: string;
  feedCountMany: string;
  emptyTitle: string;
  emptyDesc: string;
  emptyResetFilters: string;
  loadSampleButton: string;
  loadSampleLoading: string;
  loadSampleDone: string;
  callButton: string;
  copyPhone: string;
  phoneCopied: string;
  editButton: string;
  deleteButton: string;
  confirmDelete: string;
  cancelButton: string;
  postedBy: string;
  allCitiesToggle: string;
  selectedCityOnly: string;
  // Validation / Feedback
  errNameRequired: string;
  errPhoneInvalid: string;
  errTitleShort: string;
  errDescShort: string;
  errAuthPopup: string;
  errGeneric: string;
  postPublished: string;
  postUpdated: string;
  postDeleted: string;
  loadingFeed: string;
  // Error boundary
  errorBoundaryTitle: string;
  errorBoundaryBody: string;
  errorBoundaryRetry: string;
  // AMIGO 100
  amigo100Title: string;
  amigo100Subtitle: string;
  amigo100EmergencyTitle: string;
  amigo100StatsCity: string;
  amigo100StatsGlobal: string;
  amigo100StatsArtisans: string;
  amigo100QuickTitle: string;
  amigo100CharterTitle: string;
  amigo100Charter1: string;
  amigo100Charter2: string;
  amigo100Charter3: string;
  justNow: string;
  // Custom Categories
  addCategoryButton: string;
  addCategoryLeftTitle: string;
  addCategoryRightTitle: string;
  customCategoryNameLabel: string;
  customCategoryNamePlaceholder: string;
  customCategoryColorLabel: string;
  customCategoryIconLabel: string;
  customCategorySave: string;
  customCategorySaving: string;
  customCategoryCreated: string;
  customCategoryDeleted: string;
  restoreHiddenCategories: string;
  customCategoryErrName: string;
  customCategorySignInHint: string;
  // Anti-fraud verification
  siretLabelFrance: string;
  siretLabelGlobal: string;
  siretPlaceholderFrance: string;
  siretPlaceholderGlobal: string;
  siretValidBadge: string;
  errSiretFrance: string;
  errSiretGlobal: string;
  verifiedCompanyBadge: string;
  officialBadge: string;
  officialAgencyLabel: string;
  officialAgencyPlaceholder: string;
  errOfficialAgencyRequired: string;
  officialAuthorizedHint: string;
  officialNotAuthorizedTitle: string;
  officialNotAuthorizedBody: string;
  schoolBadge: string;
  schoolNameLabel: string;
  schoolNamePlaceholder: string;
  schoolNotAuthorizedBody: string;
  pharmacyBadge: string;
  doctorBadge: string;
  healthRoleLabel: string;
  pharmacyRoleOption: string;
  doctorRoleOption: string;
  pharmacyNamePlaceholder: string;
  doctorNameLabel: string;
  doctorNamePlaceholder: string;
  doctorNotAuthorizedBody: string;
  healthNotAuthorizedBody: string;
  healthGardeFilterAll: string;
  composerPlaceholderFacebook: string;
  composerDetailsOptional: string;
  actionAddPhoto: string;
  actionPickLocation: string;
  actionTagAdmin: string;
  removePhoto: string;
  errPhotoInvalid: string;
  errPhotoTooLarge: string;
  tagAdminPlaceholder: string;
  taggedPrefix: string;
  addToPostLabel: string;
  pickCategoryFirstTitle: string;
  pickCategoryFirstPro: string;
  pickCategoryFirstCivil: string;
  sidebarPickHint: string;
  selectedFieldLabel: string;
  changeFieldHint: string;
  civilHashtagNoticeTitle: string;
  civilHashtagNoticeBody: string;
  civilHashtagPlaceholder: string;
  contactProsTab: string;
  contactAdminsTab: string;
  proDirTitle: string;
  proDirFilterPlaceholder: string;
  proDirEmpty: string;
  proDirCountOne: string;
  proDirCountMany: string;
  proDirUnknownNeighborhood: string;
  proDirPublishedHeading: string;
  proDirRegistryHeading: string;
  proDirNotListed: string;
  proDirRegistryNote: string;
  catalogsTitle: string;
  catalogsSearchPlaceholder: string;
  catalogLinkLabel: string;
  websiteLinkLabel: string;
  appLinkLabel: string;
  findAddressesLabel: string;
  hideAddressesLabel: string;
  noStoreAddressFound: string;
  sectorAll: string;
  sectorSupermarket: string;
  sectorClothing: string;
  sectorHome: string;
  sectorSport: string;
  sectorTech: string;
  sectorBeauty: string;
  searchStoresMatchTitle: string;
  searchTargetLabel: string;
  searchTargetAll: string;
  searchTargetPro: string;
  searchTargetAdmin: string;
  searchTargetArtisan: string;
  searchTopPlaceholder: string;
  viewPostsTab: string;
  viewPostsHint: string;
  publishPostTab: string;
  publishPostHint: string;
  askRoleTitle: string;
  askRoleSubtitle: string;
  civilChoiceDesc: string;
  proChoiceDesc: string;
  allCategoriesTitle: string;
  searchDirPlaceholder: string;
  searchPostsPlaceholder: string;
  searchDirLabel: string;
  searchPostsLabel: string;
  dirSearchTitle: string;
  dirSearchPortalsHeading: string;
  dirSearchAdminsHeading: string;
  dirSearchStoresHeading: string;
  dirSearchBizHeading: string;
  dirSearchPublishedHeading: string;
  dirSearchDirectLink: string;
  dirSearchEmpty: string;
  geminiButton: string;
  geminiTitle: string;
  geminiSubtitle: string;
  geminiWelcome: string;
  geminiPlaceholder: string;
  geminiSend: string;
  geminiThinking: string;
  geminiSourcesLabel: string;
  geminiClear: string;
  geminiSuggestion1: string;
  geminiSuggestion2: string;
  geminiSuggestion3: string;
  geminiErrorFallback: string;
  voiceSearchStart: string;
  voiceSearchStop: string;
  voiceSearchErrMic: string;
  voiceSearchErrEmpty: string;
  whereAreYouGoing: string;
  whereAreYouGoingTitle: string;
  // Registration, safety charter, reporting & post domain
  postalAddressLabel: string;
  postalAddressPlaceholder: string;
  errPostalAddressRequired: string;
  legalWarningText: string;
  acceptCharterLabel: string;
  errAcceptCharter: string;
  reportButton: string;
  reportModalTitle: string;
  reportModalSubtitle: string;
  reportReasonLabel: string;
  reportReasonIllegalViolence: string;
  reportReasonFraudSiret: string;
  reportReasonMinorProtection: string;
  reportReasonOther: string;
  reportDetailsLabel: string;
  reportDetailsPlaceholder: string;
  reportSubmit: string;
  reportSubmitting: string;
  reportSubmitted: string;
  reportSignInRequired: string;
  postDomainLabel: string;
  postDomainHint: string;
  postDomainNone: string;
  dailyQuotaRemaining: string;
  dailyQuotaReachedTitle: string;
  dailyQuotaReachedBody: string;
  adminCodeLabel: string;
  adminCodePlaceholder: string;
  adminCodeValidBadge: string;
  errAdminCodeInvalid: string;
  verifiedAdminCodeBadge: string;
  remindersButton: string;
  remindersTitle: string;
  remindersPlaceholder: string;
  remindersDateTimeLabel: string;
  remindersAddButton: string;
  remindersEmpty: string;
  remindersSignInHint: string;
  remindersSpeakLabel: string;
  remindersDeleteLabel: string;
  remindersMarkDoneLabel: string;
  remindersDuePrefix: string;
  remindersSavedToast: string;
  remindersAdvanceNoticeLabel: string;
  remindersAdvanceExact: string;
  remindersAdvance15m: string;
  remindersAdvance30m: string;
  remindersAdvance1h: string;
  remindersAdvance2h: string;
  remindersAdvance1d: string;
  remindersTestAlarmBtn: string;
  remindersAlarmActiveTitle: string;
  remindersStopAlarmBtn: string;
  remindersSnooze5mBtn: string;
  remindersEnableNotifBtn: string;
  remindersNotifEnabledBadge: string;
  remindersBadgeAdvanceNotice: string;
  remindersAddToCalendarBtn: string;
  remindersGoogleCalendarBtn: string;
  remindersCalendarExportToast: string;
  cityAdminsButton: string;
  cityAdminsTitle: string;
  cityAdminsFilterPlaceholder: string;
  cityAdminsLoading: string;
  cityAdminsEmpty: string;
  cityAdminsSelectCity: string;
  cityAdminsDirections: string;
  electricityGasPrice: string;
  internetPrice: string;
  fuelPrice: string;
  toggleLocationVertical: string;
  emergencyButton: string;
  emergencyTitle: string;
  emergencySubtitle: string;
  emergencyCallNow: string;
  helpNumbersTitle: string;
  helpNumbersSubtitle: string;
  waterElectricEmergency: string;
  plumberLocksmith: string;
  helpPlumbing: string;
  helpElectricity: string;
  helpWater: string;
  helpGas: string;
  contactButton: string;
  contactTitle: string;
  contactPhoneTab: string;
  contactEmailTab: string;
  contactPhonePlaceholder: string;
  contactEmailPlaceholder: string;
  contactPaste: string;
  contactSendEmail: string;
  contactAppEmailHint: string;
  restoreAllBoxes: string;
  hideBoxLabel: string;
  reelHeaderButton: string;
  reelHeaderTitle: string;
  actionAddReel: string;
  reelUrlLabel: string;
  reelUrlPlaceholder: string;
  reelInvalidUrl: string;
  reelStripTitle: string;
  reelPublishButton: string;
  reelWatchExternal: string;
  reelPrev: string;
  reelNext: string;
  reelEmptyHint: string;
  videoSlotLabel: string;
  videoSlotTitle: string;
  residenceCountryLabel: string;
  residenceRegionLabel: string;
  residenceCityLabel: string;
  errResidenceCityRequired: string;
  publishResidentOnlyTitle: string;
  publishResidentOnlyBody: string;
  publishSelectCityBody: string;
  goToMyCityButton: string;
  regionAdminAllowedBadge: string;
  securitySystemTitle: string;
  securityRequirementsHeader: string;
  securityRequirementsDesc: string;
  firstNameLabel: string;
  lastNameLabel: string;
  simCardNumberLabel: string;
  simCardNumberPlaceholder: string;
  phoneVerifyCodeLabel: string;
  phoneVerifyCodePlaceholder: string;
  sendPhoneCodeButton: string;
  verifyPhoneCodeButton: string;
  deviceVerifiedBadge: string;
  netLineCodeLabel: string;
  netLineCodePlaceholder: string;
  verifyNetLineButton: string;
  netLineVerifiedBadge: string;
  phoneCodeSentToast: string;
  netLinePairedToast: string;
  errFirstNameRequired: string;
  errLastNameRequired: string;
  errSimCardRequired: string;
  errPhoneCodeRequired: string;
  errNetLineRequired: string;
  likeReaction: string;
  loveReaction: string;
  sadReaction: string;
  scaredReaction: string;
  freeReadCityNotice: string;
  activityLogTab: string;
  profileTab: string;
  myPostsCount: string;
  myReactionsCount: string;
  myRemindersCount: string;
  noUserPostsYet: string;
  activitySummaryTitle: string;
  securityLogTitle: string;
  recentPostsTitle: string;
  servicesButton: string;
  servicesDrawerTitle: string;
  servicesDrawerSubtitle: string;
  servicesSearchPlaceholder: string;
  servicesSecMobility: string;
  servicesSecShopping: string;
  servicesSecPublic: string;
  servicesSecStay: string;
  servicesSecTech: string;
  servicesDeliveryTitle: string;
  servicesDeliveryDesc: string;
  servicesVtcTitle: string;
  servicesVtcDesc: string;
  servicesHotelsTitle: string;
  servicesHotelsDesc: string;
  servicesAdminsTitle: string;
  servicesAdminsDesc: string;
  servicesRestaurantsTitle: string;
  servicesRestaurantsDesc: string;
  servicesGroceriesTitle: string;
  servicesGroceriesDesc: string;
  servicesSupermarketsTitle: string;
  servicesSupermarketsDesc: string;
  servicesEmergencyTitle: string;
  servicesEmergencyDesc: string;
  servicesCraftsmenTitle: string;
  servicesCraftsmenDesc: string;
  servicesEnergyTitle: string;
  servicesEnergyDesc: string;
  servicesGeminiTitle: string;
  servicesGeminiDesc: string;
  servicesMapsTitle: string;
  servicesMapsDesc: string;
  servicesReelsTitle: string;
  servicesReelsDesc: string;
  servicesContactTitle: string;
  servicesContactDesc: string;
  servicesClose: string;
  repeatCountBadge: string;
  repeatCountSingle: string;
  viewDuplicateSources: string;
  hideDuplicateSources: string;
  reportedByOthers: string;
  hideCategories: string;
  showCategories: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  fr: {
    brandName: 'Vie&Ville',
    amigo100Button: 'Vie&Ville',
    entryCivil: 'Particulier',
    entryPro: 'Pro',
    emailLabel: 'Email',
    proOnlyNotice: 'Consultation seule — seuls les comptes Pro peuvent publier dans cette rubrique.',
    switchToPro: 'Passer en Pro',
    backToFeed: 'Retour au fil',
    countryLabel: 'Pays',
    regionLabel: 'Région / Dép.',
    cityLabel: 'Ville',
    neighborhoodLabel: 'Quartier',
    allNeighborhoods: 'Tous les quartiers',
    allRegions: 'Toutes les régions',
    allCities: 'Toutes les villes',
    geoLoading: 'Chargement...',
    searchNeighborhoodOption: 'Autre quartier (rechercher)...',
    searchNeighborhoodPlaceholder: 'Tapez le nom réel d’un quartier...',
    customPlaceToggle: 'Rue / Boulevard',
    postalCodeLabel: 'Code postal',
    postalCodePlaceholder: 'Ex: 78130',
    postalPickCity: 'Villes trouvées pour ce code postal :',
    postalNoMatch: 'Aucune ville trouvée pour ce code postal.',
    postalModeCode: 'Numéro',
    postalModeCity: 'Nom de ville',
    postalCityPlaceholder: 'Ex: Les Mureaux, Paris...',
    postalPickPostal: 'Codes postaux trouvés :',
    postalCityNoMatch: 'Aucun code postal trouvé pour cette ville.',
    customPlaceCancel: 'Fermer',
    customPlaceApply: 'Appliquer',
    customPlaceTitle: 'Ex: Rue Paul Doumer, Boulevard Carnot...',
    leftColumnTitle: 'Rubriques',
    rightColumnTitle: 'Économie, Commerces & Métiers',
    searchPlaceholder: 'Rechercher (ex: électricien, cordonnier, pharmacie, promo...)',
    clearSearch: 'Effacer',
    tabSearch: 'Rechercher',
    tabPublish: 'Publier',
    tabAdmins: 'Contact',
    adminDirTitle: 'Contacter les administrations',
    adminDirSelectLabel: 'Choisir une administration',
    adminDirFilterPlaceholder: 'Filtrer (mairie, impôts, police...)',
    adminDirEmailLabel: 'E-mail officiel',
    adminDirNotListed: 'Non communiqué dans l’annuaire officiel',
    adminDirEmpty: 'Aucune administration trouvée pour cette ville.',
    adminDirPickCityHint: 'Choisissez une ville (ou un code postal) en haut pour afficher les administrations.',
    authHeading: 'Connexion rapide & Profil',
    authSubheading: 'Consultez librement toute ville. Connectez-vous pour publier ou contacter.',
    continueWithGoogle: 'Continuer avec Google',
    signOut: 'Déconnexion',
    fullNameLabel: 'Nom complet *',
    fullNamePlaceholder: 'Ex: Karim Benali',
    phoneLabel: 'Numéro de téléphone *',
    phonePlaceholder: 'Ex: 06 12 34 56 78',
    saveProfile: 'Enregistrer le profil',
    profileSaved: 'Profil enregistré pour cette session.',
    profileIncompleteNotice: 'Complétez votre nom complet, votre téléphone et votre adresse postale pour publier.',
    editProfile: 'Modifier le profil',
    hideProfile: 'Masquer',
    guestUser: 'Visiteur',
    publishTitle: 'Publier à',
    editPostTitle: 'Modifier la publication',
    newPostButton: 'Publier',
    closeForm: 'Fermer',
    categoryLabel: 'Catégorie',
    postHeadlineLabel: 'Titre *',
    postHeadlinePlaceholder: 'Titre *',
    postDescLabel: 'Détails *',
    postDescPlaceholder: 'Horaires, services proposés, validité de la promo, contact...',
    sourceLabel: 'Métier / Enseigne / Service',
    sourcePlaceholder: 'Ex: Leclerc, Cordonnerie, Mairie',
    addressLabel: 'Adresse ou point de repère',
    addressPlaceholder: 'Ex: 14 Rue Paul Doumer',
    priceLabel: 'Tarif / Promo / Salaire',
    pricePlaceholder: 'Ex: -30%, Dès 40€, CDI',
    sharePhoneNote: 'Afficher mon téléphone sur cette annonce pour être contacté',
    publishSubmit: 'Publier dans cette ville',
    updateSubmit: 'Enregistrer les modifications',
    publishing: 'Enregistrement...',
    signInToPublish: 'Connectez-vous avec Google ci-dessus pour publier une annonce.',
    completeProfileToPublish: 'Renseignez votre nom complet et téléphone ci-dessus pour publier.',
    feedCountOne: 'publication',
    feedCountMany: 'publications',
    emptyTitle: 'Aucune publication trouvée',
    emptyDesc: 'Soyez le premier à partager une info utile, un commerce ou une promo pour ce secteur.',
    emptyResetFilters: 'Réinitialiser les filtres',
    loadSampleButton: 'Charger 8 exemples locaux (Les Mureaux)',
    loadSampleLoading: 'Chargement des exemples...',
    loadSampleDone: '8 annonces d’exemple ajoutées au fil.',
    callButton: 'Appeler',
    copyPhone: 'Copier',
    phoneCopied: 'Copié',
    editButton: 'Modifier',
    deleteButton: 'Supprimer',
    confirmDelete: 'Confirmer',
    cancelButton: 'Annuler',
    postedBy: 'Par',
    allCitiesToggle: 'Toutes les villes',
    selectedCityOnly: 'Cette ville',
    errNameRequired: 'Veuillez saisir un nom complet (au moins 2 caractères).',
    errPhoneInvalid: 'Veuillez saisir un numéro de téléphone valide (chiffres, +, espaces).',
    errTitleShort: 'Le titre doit contenir au moins 3 caractères.',
    errDescShort: 'Les détails doivent contenir au moins 5 caractères.',
    errAuthPopup: 'Connexion Google interrompue. Veuillez réessayer.',
    errGeneric: 'Une erreur est survenue. Veuillez réessayer.',
    postPublished: 'Publication ajoutée avec succès.',
    postUpdated: 'Publication mise à jour.',
    postDeleted: 'Publication supprimée.',
    loadingFeed: 'Chargement du fil local...',
    errorBoundaryTitle: 'Problème de chargement des données',
    errorBoundaryBody: 'Une erreur de connexion ou de permissions est survenue.',
    errorBoundaryRetry: 'Recharger',
    amigo100Title: 'AMIGO 100 — 100% Local & Solidaire',
    amigo100Subtitle: 'Repères civiques, urgences officielles et raccourcis utiles pour',
    amigo100EmergencyTitle: 'Numéros d’urgence officiels',
    amigo100StatsCity: 'Annonces dans cette ville',
    amigo100StatsGlobal: 'Annonces au total',
    amigo100StatsArtisans: 'Artisans & Commerces',
    amigo100QuickTitle: 'Accès directs par rubrique',
    amigo100CharterTitle: 'Les 3 engagements AMIGO 100',
    amigo100Charter1: 'Information claire, directe et sans publicité intrusive.',
    amigo100Charter2: 'Visibilité équitable pour les artisans, commerçants de proximité et services publics.',
    amigo100Charter3: 'Solidarité entre voisins et accès libre depuis n’importe quelle ville du monde.',
    justNow: 'À l’instant',
    addCategoryButton: '+ Ajouter',
    addCategoryLeftTitle: 'Nouvelle rubrique locale',
    addCategoryRightTitle: 'Nouvelle rubrique économique / métier',
    customCategoryNameLabel: 'Nom de la rubrique *',
    customCategoryNamePlaceholder: 'Ex: Associations, Transport, Garage, Couture...',
    customCategoryColorLabel: 'Couleur',
    customCategoryIconLabel: 'Icône',
    customCategorySave: 'Créer la rubrique',
    customCategorySaving: 'Création...',
    customCategoryCreated: 'Rubrique ajoutée et sauvegardée.',
    customCategoryDeleted: 'Rubrique supprimée.',
    restoreHiddenCategories: 'Afficher masquées',
    customCategoryErrName: 'Veuillez saisir un nom (entre 2 et 40 caractères).',
    customCategorySignInHint: 'Connectez-vous avec Google pour créer et sauvegarder une rubrique personnalisée.',
    siretLabelFrance: 'Numéro SIRET (14 chiffres) *',
    siretLabelGlobal: 'Numéro de registre officiel (RC / ICE / Tax ID) *',
    siretPlaceholderFrance: 'Ex: 528 419 302 00018',
    siretPlaceholderGlobal: 'Ex: RC-123456',
    siretValidBadge: 'Format SIRET valide',
    errSiretFrance: 'Pour publier une offre d’emploi en France, un numéro SIRET de 14 chiffres est obligatoire.',
    errSiretGlobal: 'Un numéro de registre officiel (6 à 30 caractères) est obligatoire pour publier un emploi.',
    verifiedCompanyBadge: 'Entreprise vérifiée (SIRET)',
    officialBadge: 'Administration officielle vérifiée',
    officialAgencyLabel: 'Nom de l’administration / service *',
    officialAgencyPlaceholder: 'Ex: Mairie, CAF, Préfecture, France Travail...',
    errOfficialAgencyRequired: 'Indiquez le nom de l’organisme officiel (au moins 2 caractères).',
    officialAuthorizedHint: 'Votre compte est habilité à publier avec le badge « Administration officielle vérifiée ».',
    officialNotAuthorizedTitle: 'Publication réservée aux administrations vérifiées',
    officialNotAuthorizedBody: 'Pour empêcher toute usurpation (Mairie / Services publics), seule une adresse officielle (.gouv.fr, mairie-*.fr, .gov, .gov.ma) ou un compte autorisé peut publier dans Admin.',
    schoolBadge: 'Direction d’école vérifiée',
    schoolNameLabel: 'Nom de l’établissement scolaire *',
    schoolNamePlaceholder: 'Ex: École Élémentaire Jean Jaurès',
    schoolNotAuthorizedBody: 'Seul le directeur d’école vérifié (email académique/éducation ou compte autorisé) peut publier des annonces dans Écoles.',
    pharmacyBadge: 'Pharmacie de garde',
    doctorBadge: 'Médecin de garde',
    healthRoleLabel: 'Type de garde (Médecin ou Pharmacie)',
    pharmacyRoleOption: 'Pharmacie de garde',
    doctorRoleOption: 'Médecin de garde',
    pharmacyNamePlaceholder: 'Ex: Pharmacie Centrale, Pharmacie de la Gare...',
    doctorNameLabel: 'Nom du médecin ou cabinet de garde *',
    doctorNamePlaceholder: 'Ex: Cabinet Dr. Martin',
    doctorNotAuthorizedBody: 'Seul un médecin vérifié (email professionnel ou compte autorisé) peut publier avec le badge officiel.',
    healthNotAuthorizedBody: 'Seule une pharmacie ou un médecin vérifié peut publier avec le badge officiel.',
    healthGardeFilterAll: 'Tout (Médecins & Pharmacies)',
    composerPlaceholderFacebook: 'Quoi de neuf à {city} ? Écrivez ici...',
    composerDetailsOptional: 'Ajouter enseigne ou tarif (optionnel)',
    actionAddPhoto: 'Photo',
    actionPickLocation: 'Lieu',
    actionTagAdmin: 'Administration',
    removePhoto: 'Retirer la photo',
    errPhotoInvalid: 'Format d’image non pris en charge (JPG, PNG ou WebP).',
    errPhotoTooLarge: 'Image trop lourde même après compression. Choisissez une image plus légère.',
    tagAdminPlaceholder: 'Ex: Mairie, Police municipale, Hôpital, CAF...',
    taggedPrefix: 'Administration signalée :',
    addToPostLabel: 'Ajouter à votre publication',
    pickCategoryFirstTitle: 'Choisissez d’abord votre rubrique à gauche',
    pickCategoryFirstPro: 'Avant de rédiger une annonce Pro, cliquez dans la colonne de gauche sur le domaine qui correspond à votre activité (ex : Santé & Pharmacies, Artisans, Commerçants, Emploi…).',
    pickCategoryFirstCivil: 'Avant de rédiger et publier, cliquez dans la colonne de gauche sur la rubrique qui correspond à votre sujet (ex : Actualités, Entraide, Alertes, Emploi…).',
    sidebarPickHint: 'Cliquez ici pour choisir',
    selectedFieldLabel: 'Rubrique sélectionnée :',
    changeFieldHint: 'Cliquez à gauche pour changer',
    civilHashtagNoticeTitle: 'Annonce citoyenne avec hashtag (non officielle)',
    civilHashtagNoticeBody: 'Vous publiez comme citoyen — pas au nom de la santé, de la mairie ni de l’école. Votre message sera simplement accompagné du hashtag ci-dessous (ex : « Quelle pharmacie est ouverte cette nuit ? »). Les professionnels publient via le mode Pro avec SIRET.',
    civilHashtagPlaceholder: 'Ex: Quelle pharmacie de garde est ouverte cette nuit ?',
    contactProsTab: 'Pros par quartier',
    contactAdminsTab: 'Administrations',
    proDirTitle: 'Tous les Pros de la ville (par quartier)',
    proDirFilterPlaceholder: 'Rechercher un pro, métier, commerce, quartier...',
    proDirEmpty: 'Aucun professionnel publié dans cette ville pour le moment.',
    proDirCountOne: 'pro',
    proDirCountMany: 'pros',
    proDirUnknownNeighborhood: 'Quartier non précisé',
    proDirPublishedHeading: 'Professionnels actifs sur 100s',
    proDirRegistryHeading: 'Entreprises & commerces de la ville',
    proDirNotListed: 'Non communiqué',
    proDirRegistryNote: 'Registre public officiel (les pros publient leur téléphone et e-mail dans leur fiche).',
    catalogsTitle: 'Catalogues, Sites & Applis des commerces',
    catalogsSearchPlaceholder: 'Filtrer une enseigne (Auchan, Lidl, Carrefour, vêtements...)',
    catalogLinkLabel: 'Promos / Catalogue',
    websiteLinkLabel: 'Site officiel',
    appLinkLabel: 'Appli',
    findAddressesLabel: 'Adresses ici',
    hideAddressesLabel: 'Masquer',
    noStoreAddressFound: 'Aucune adresse trouvée dans cette ville.',
    sectorAll: 'Tout',
    sectorSupermarket: 'Supermarchés',
    sectorClothing: 'Vêtements',
    sectorHome: 'Maison',
    sectorSport: 'Sport',
    sectorTech: 'High-Tech',
    sectorBeauty: 'Beauté',
    searchStoresMatchTitle: 'Sites & applications correspondants :',
    searchTargetLabel: 'Type de recherche',
    searchTargetAll: 'Tout',
    searchTargetPro: 'Pro',
    searchTargetAdmin: 'Admin.',
    searchTargetArtisan: 'Artisan',
    searchTopPlaceholder: 'Rechercher pro, admin., artisan, magasin...',
    viewPostsTab: 'Voir les publications',
    viewPostsHint: 'Consulter toutes les rubriques de la ville',
    publishPostTab: 'Publier une annonce',
    publishPostHint: 'Choisir Particulier ou Pro pour publier',
    askRoleTitle: 'Êtes-vous Particulier ou Pro ?',
    askRoleSubtitle: 'Sélectionnez votre profil pour ouvrir la colonne correspondante.',
    civilChoiceDesc: 'Habitants, entraide, faits divers, immobilier & annonces entre particuliers',
    proChoiceDesc: 'Publications administratives, santé, écoles, artisans, commerçants, agences immo, emploi & annonces pro',
    allCategoriesTitle: 'Toutes les rubriques',
    searchDirPlaceholder: 'Adresses, tél. & liens : admin., commerces, artisans (CAF, Lidl...)',
    searchPostsPlaceholder: 'Rechercher dans les publications et auteurs...',
    searchDirLabel: 'Adresses & Annuaire',
    searchPostsLabel: 'Publications & Auteurs',
    dirSearchTitle: 'Annuaire : Adresses, Téléphones & Liens directs',
    dirSearchPortalsHeading: 'Liens officiels directs',
    dirSearchAdminsHeading: 'Administrations (Adresse, Tél., Email & Site)',
    dirSearchStoresHeading: 'Enseignes, Sites & Catalogues',
    dirSearchBizHeading: 'Adresses locales, Sociétés & Artisans',
    dirSearchPublishedHeading: 'Annonces Pro & Administrations sur 100s',
    dirSearchDirectLink: 'Accéder au site officiel',
    dirSearchEmpty: 'Aucun résultat trouvé dans l’annuaire pour cette recherche.',
    geminiButton: 'Google Gemini',
    geminiTitle: 'Assistant intelligent Gemini',
    geminiSubtitle: 'Posez vos questions sur la ville, les démarches ou rédigez une annonce',
    geminiWelcome: 'Bonjour ! Je suis votre assistant intelligent Gemini sur 100s. Comment puis-je vous aider dans votre ville ?',
    geminiPlaceholder: 'Posez une question (CAF, mairie, horaires, rédiger une annonce...)',
    geminiSend: 'Envoyer',
    geminiThinking: 'Gemini réfléchit...',
    geminiSourcesLabel: 'Sources web :',
    geminiClear: 'Nouvelle discussion',
    geminiSuggestion1: 'Quelles démarches ou adresse pour la CAF dans cette ville ?',
    geminiSuggestion2: 'Aide-moi à rédiger une annonce claire pour un service local',
    geminiSuggestion3: 'Quels numéros utiles et services publics connaître ici ?',
    geminiErrorFallback: 'Impossible de contacter Gemini pour le moment.',
    voiceSearchStart: 'Recherche vocale',
    voiceSearchStop: 'Arrêter l’enregistrement',
    voiceSearchErrMic: 'Veuillez autoriser l’accès au microphone pour la recherche vocale.',
    voiceSearchErrEmpty: 'Aucune parole détectée. Veuillez réessayer.',
    whereAreYouGoing: 'Où allez-vous ?',
    whereAreYouGoingTitle: 'Ouvrir Google Maps — Où allez-vous ?',
    postalAddressLabel: 'Adresse postale complète *',
    postalAddressPlaceholder: 'Ex: 12 Rue de la République, 78130 Les Mureaux',
    errPostalAddressRequired: 'Veuillez saisir votre adresse postale complète (min. 3 caractères).',
    legalWarningText:
      "⚠️ Règles strictes et avertissement légal : Il est formellement interdit de publier tout contenu violent, illégal, immoral, lié aux jeux d'argent, aux activités dangereuses ou nuisibles à la sécurité et à la protection des mineurs. Toute falsification de données, utilisation frauduleuse d'un numéro SIRET, usurpation d'identité d'une entreprise/administration ou diffusion de contenu illicite entraînera la suppression immédiate du compte et exposera son auteur à des poursuites judiciaires.",
    acceptCharterLabel: "J'accepte la charte de sécurité et certifie l'exactitude de mes informations.",
    errAcceptCharter: "Veuillez accepter la charte de sécurité et certifier l'exactitude de vos informations avant de continuer.",
    reportButton: 'Signaler',
    reportModalTitle: 'Signaler cette publication',
    reportModalSubtitle: 'Aidez-nous à maintenir un espace local sûr et conforme à la loi.',
    reportReasonLabel: 'Motif du signalement *',
    reportReasonIllegalViolence: 'Contenu illégal, violent, immoral ou jeux d’argent',
    reportReasonFraudSiret: 'Fraude, faux numéro SIRET ou usurpation d’identité',
    reportReasonMinorProtection: 'Danger pour la sécurité ou la protection des mineurs',
    reportReasonOther: 'Autre contenu non conforme à la charte',
    reportDetailsLabel: 'Précisions (optionnel)',
    reportDetailsPlaceholder: 'Décrivez brièvement le problème constaté...',
    reportSubmit: 'Envoyer le signalement',
    reportSubmitting: 'Envoi...',
    reportSubmitted: 'Merci — votre signalement a bien été enregistré.',
    reportSignInRequired: 'Connectez-vous avec Google pour envoyer un signalement.',
    postDomainLabel: 'Domaine',
    postDomainHint: 'Choisir...',
    postDomainNone: 'Aucun',
    dailyQuotaRemaining: 'Particulier : {n}/2 restantes aujourd\'hui',
    dailyQuotaReachedTitle: 'Limite quotidienne atteinte (2/2)',
    dailyQuotaReachedBody:
      'Les particuliers peuvent publier au maximum 2 annonces par jour. Revenez demain ou publiez en tant que Professionnel (SIRET).',
    adminCodeLabel: 'Code officiel Administration (14 chiffres) *',
    adminCodePlaceholder: '14 chiffres (ex: 01234567890123)',
    adminCodeValidBadge: 'Code valide (14 chiffres)',
    errAdminCodeInvalid:
      "Veuillez saisir un code officiel d'administration valide (exactement 14 chiffres).",
    verifiedAdminCodeBadge: 'Code Admin',
    remindersButton: 'Rappel RDV',
    remindersTitle: 'Rappels & Rendez-vous',
    remindersPlaceholder: 'Écrire ou dicter un rendez-vous...',
    remindersDateTimeLabel: 'Date et heure (optionnel)',
    remindersAddButton: 'Ajouter',
    remindersEmpty: 'Aucun rendez-vous enregistré.',
    remindersSignInHint: 'Connectez-vous avec Google pour enregistrer vos rappels par texte ou voix.',
    remindersSpeakLabel: 'Écouter le rappel',
    remindersDeleteLabel: 'Supprimer',
    remindersMarkDoneLabel: 'Marquer comme fait',
    remindersDuePrefix: 'Rappel :',
    remindersSavedToast: 'Rappel enregistré.',
    remindersAdvanceNoticeLabel: 'Moment de l’alerte (sonnerie & message)',
    remindersAdvanceExact: 'À l’heure exacte du rendez-vous',
    remindersAdvance15m: '15 minutes avant le rendez-vous',
    remindersAdvance30m: '30 minutes avant (une demi-heure)',
    remindersAdvance1h: '1 heure avant le rendez-vous',
    remindersAdvance2h: '2 heures avant le rendez-vous',
    remindersAdvance1d: '1 jour avant (24 heures)',
    remindersTestAlarmBtn: 'Tester la sonnerie du téléphone',
    remindersAlarmActiveTitle: '⏰ Rendez-vous imminent !',
    remindersStopAlarmBtn: 'Arrêter la sonnerie',
    remindersSnooze5mBtn: 'Rappeler dans 5 min',
    remindersEnableNotifBtn: 'Activer la sonnerie & notifications',
    remindersNotifEnabledBadge: 'Notifications & sonnerie actives ✓',
    remindersBadgeAdvanceNotice: 'Alerte :',
    remindersAddToCalendarBtn: 'Ajouter au réveil & calendrier du téléphone (.ics)',
    remindersGoogleCalendarBtn: 'Ajouter à Google Calendar',
    remindersCalendarExportToast: 'Rendez-vous ajouté au calendrier avec alarme sonore.',
    cityAdminsButton: 'Administrations',
    cityAdminsTitle: 'Administrations & adresses',
    cityAdminsFilterPlaceholder: 'Filtrer (mairie, police, CAF...)',
    cityAdminsLoading: 'Chargement des administrations...',
    cityAdminsEmpty: 'Aucune administration trouvée pour cette ville.',
    cityAdminsSelectCity:
      'Sélectionnez une ville précise pour afficher ses administrations et adresses.',
    cityAdminsDirections: 'Itinéraire',
    electricityGasPrice: 'Électricité & Gaz (Prix / kWh)',
    internetPrice: 'Box Internet & Fibre',
    fuelPrice: 'Carburant (Gazole / SP95)',
    toggleLocationVertical: 'Choisir la France / Localisation verticale',
    emergencyButton: 'Urgences',
    emergencyTitle: "Numéros d'urgence",
    emergencySubtitle: 'Appuyez sur un numéro pour appeler immédiatement.',
    emergencyCallNow: 'Appeler',
    helpNumbersTitle: 'Assistance & Dépannage',
    helpNumbersSubtitle: 'Électricité, plomberie, serrurerie et urgences techniques',
    waterElectricEmergency: 'Urgences Eau & Électricité',
    plumberLocksmith: 'Plombiers & Serruriers',
    helpPlumbing: 'Plomberie d’urgence',
    helpElectricity: 'Électricité & Dépannage',
    helpWater: 'Régie des eaux (Fuite / Panne)',
    helpGas: 'Urgence Gaz & Sécurité',
    contactButton: 'Contact',
    contactTitle: 'Contact rapide (Tél / E-mail)',
    contactPhoneTab: 'Téléphone',
    contactEmailTab: 'E-mail',
    contactPhonePlaceholder: 'Coller ou saisir le numéro...',
    contactEmailPlaceholder: "Coller ou saisir l'adresse e-mail...",
    contactPaste: 'Coller',
    contactSendEmail: 'Envoyer e-mail',
    contactAppEmailHint: 'Support 100s :',
    restoreAllBoxes: 'Restaurer',
    hideBoxLabel: 'Supprimer cette case',
    reelHeaderButton: 'Reel',
    reelHeaderTitle: 'Reel — Vidéos et bandes locales courtes',
    actionAddReel: 'Reel / Vidéo',
    reelUrlLabel: 'Vidéo réelle de votre ville (.mp4, .webm, .mov — YouTube/TikTok interdits)',
    reelUrlPlaceholder: 'https://exemple.fr/ma-video-locale.mp4',
    reelInvalidUrl: 'Seuls les fichiers vidéo directs HTTPS (.mp4, .webm, .mov, .m4v, .ogg) filmés localement sont autorisés. Les liens YouTube, TikTok, Instagram ou Facebook sont interdits.',
    reelStripTitle: 'Reel — Bandes vidéo locales',
    reelPublishButton: '+ Publier un Reel',
    reelWatchExternal: 'Voir le Reel',
    reelPrev: 'Précédent',
    reelNext: 'Suivant',
    reelEmptyHint: 'Aucun Reel publié pour le moment. Soyez le premier à partager une courte vidéo locale !',
    videoSlotLabel: 'Vidéo',
    videoSlotTitle: 'Vidéos & Reels locaux',
    residenceCountryLabel: 'Pays de résidence *',
    residenceRegionLabel: 'Région / Département de résidence *',
    residenceCityLabel: 'Ville de résidence *',
    errResidenceCityRequired: 'Veuillez sélectionner votre pays, région et ville de résidence exacte.',
    publishResidentOnlyTitle: 'Publication réservée aux habitants de cette ville',
    publishResidentOnlyBody: 'Seuls les habitants de {city} ou l’administration contrôlant la région ({region}) peuvent publier sur cette page. Votre ville de résidence enregistrée est : {residence}.',
    publishSelectCityBody: 'Sélectionnez une ville précise pour publier (ou revenez à votre ville de résidence : {residence}).',
    goToMyCityButton: 'Aller à ma ville ({residence})',
    regionAdminAllowedBadge: 'Administration contrôlant la région ({region}) — Publication autorisée',
    securitySystemTitle: 'Système de Sécurité & Identification Certifiée',
    securityRequirementsHeader: 'Vérification de sécurité obligatoire',
    securityRequirementsDesc: 'Pour garantir la sécurité et la conformité, le profil exige le nom, le prénom, l’email, l’adresse, le numéro de carte SIM, la présence du téléphone avec code de liaison, et le code de la ligne Internet.',
    firstNameLabel: 'Prénom *',
    lastNameLabel: 'Nom de famille ( النسب ) *',
    simCardNumberLabel: 'Numéro de carte SIM (ICCID) *',
    simCardNumberPlaceholder: 'Ex: 8933... (19-20 chiffres ou ID puce SIM)',
    phoneVerifyCodeLabel: 'Code de liaison du téléphone (associé à la ligne) *',
    phoneVerifyCodePlaceholder: 'Ex: 749215',
    sendPhoneCodeButton: 'Envoyer code téléphone',
    verifyPhoneCodeButton: 'Vérifier la liaison téléphone',
    deviceVerifiedBadge: 'Téléphone présent & lié à la ligne',
    netLineCodeLabel: 'Code de la ligne Internet (associé au réseau) *',
    netLineCodePlaceholder: 'Ex: BOX-NET-7801 (code ligne Fibre/ADSL/4G)',
    verifyNetLineButton: 'Vérifier la ligne Net',
    netLineVerifiedBadge: 'Ligne Internet liée & certifiée',
    phoneCodeSentToast: 'Code de liaison généré : {code}. Saisissez-le pour certifier votre téléphone.',
    netLinePairedToast: 'Ligne Internet vérifiée et liée avec succès.',
    errFirstNameRequired: 'Veuillez saisir votre prénom.',
    errLastNameRequired: 'Veuillez saisir votre nom de famille (النسب).',
    errSimCardRequired: 'Veuillez renseigner un numéro de carte SIM valide (min. 6 caractères).',
    errPhoneCodeRequired: 'Veuillez valider le code de liaison téléphone pour attester de la présence du téléphone.',
    errNetLineRequired: 'Veuillez renseigner et certifier le code de votre ligne Internet.',
    likeReaction: 'J’aime',
    loveReaction: 'Cœur',
    sadReaction: 'Triste',
    scaredReaction: 'Effrayé',
    freeReadCityNotice: 'Consultation libre : Tout le monde peut voir et lire cette page — La publication est réservée aux résidents de cette ville.',
    activityLogTab: 'Mon activité',
    profileTab: 'Profil & Sécurité',
    myPostsCount: 'Mes annonces',
    myReactionsCount: 'Mes réactions',
    myRemindersCount: 'Mes rappels',
    noUserPostsYet: 'Vous n’avez publié aucune annonce pour le moment.',
    activitySummaryTitle: 'Résumé de votre activité locale',
    securityLogTitle: 'Journal de sécurité & jumelage',
    recentPostsTitle: 'Historique de mes annonces publiées',
    servicesButton: 'Services',
    servicesDrawerTitle: 'Services de la Ville',
    servicesDrawerSubtitle: 'Tous vos services quotidiens en un clic',
    servicesSearchPlaceholder: 'Rechercher un service (livraison, taxi, hôtel, mairie...)',
    servicesSecMobility: 'Mobilité, Transports & Livraison',
    servicesSecShopping: 'Alimentation & Courses',
    servicesSecPublic: 'Services Publics & Urgences',
    servicesSecStay: 'Hébergement & Découverte',
    servicesSecTech: 'IA & Outils Utiles',
    servicesDeliveryTitle: 'Livraison à domicile',
    servicesDeliveryDesc: 'Glovo, Uber Eats, Deliveroo & coursiers locaux',
    servicesVtcTitle: 'Taxis & VTC',
    servicesVtcDesc: 'Uber, Bolt, Heetch, Careem & stations de taxis locales',
    servicesHotelsTitle: 'Hôtels & Hébergements',
    servicesHotelsDesc: 'Réservations Booking, Airbnb et séjours dans la ville',
    servicesAdminsTitle: 'Administrations & Démarches',
    servicesAdminsDesc: 'Mairie, CAF, Préfecture, Police & services publics',
    servicesRestaurantsTitle: 'Restaurants & Cafés',
    servicesRestaurantsDesc: 'Adresses gourmandes, menus du jour et terrasses',
    servicesGroceriesTitle: 'Épiceries de quartier',
    servicesGroceriesDesc: 'Commerces de proximité, primeurs et alimentation générale',
    servicesSupermarketsTitle: 'Supermarchés & Promos',
    servicesSupermarketsDesc: 'Catalogues, promotions et hypermarchés de la zone',
    servicesEmergencyTitle: 'Urgences & Secours',
    servicesEmergencyDesc: 'Samu, Pompiers, Police & numéros d’urgence vitaux',
    servicesCraftsmenTitle: 'Dépannage & Artisans',
    servicesCraftsmenDesc: 'Électriciens, plombiers, serruriers et artisans certifiés',
    servicesEnergyTitle: 'Énergie & Télécoms',
    servicesEnergyDesc: 'Tarifs électricité, gaz, forfaits mobiles et box internet',
    servicesGeminiTitle: 'Assistant IA Google Gemini',
    servicesGeminiDesc: 'Posez toutes vos questions à l’intelligence artificielle',
    servicesMapsTitle: 'Où allez-vous ? (Google Maps)',
    servicesMapsDesc: 'Itinéraires, trafic en direct et navigation GPS',
    servicesReelsTitle: 'Vidéos & Reels locaux',
    servicesReelsDesc: 'Actualités en courtes vidéos immersives de la ville',
    servicesContactTitle: 'Contact & Support',
    servicesContactDesc: 'Assistance téléphonique et support de la plateforme',
    servicesClose: 'Fermer',
    repeatCountBadge: 'Répété {count} fois',
    repeatCountSingle: 'Unique',
    viewDuplicateSources: 'Voir les {count} signalements groupés',
    hideDuplicateSources: 'Masquer les signalements',
    reportedByOthers: 'Signalé également par d’autres résidents :',
    hideCategories: 'Masquer les rubriques',
    showCategories: 'Afficher les rubriques',
  },
  ar: {
    brandName: 'الحياة في المدينة',
    amigo100Button: 'الحياة في المدينة',
    entryCivil: 'بارتيكيلاغ',
    entryPro: 'مهني',
    emailLabel: 'الايمايل',
    proOnlyNotice: 'للمشاهدة فقط — يحق لحسابات Pro فقط النشر في هذا القسم.',
    switchToPro: 'الانتقال إلى Pro',
    backToFeed: 'العودة إلى الأخبار',
    countryLabel: 'البلد',
    regionLabel: 'الجهة / الإقليم',
    cityLabel: 'المدينة',
    neighborhoodLabel: 'الحي',
    allNeighborhoods: 'جميع الأحياء',
    allRegions: 'جميع الأقاليم',
    allCities: 'جميع المدن',
    geoLoading: 'جارٍ التحميل...',
    searchNeighborhoodOption: 'حي آخر (بحث)...',
    searchNeighborhoodPlaceholder: 'اكتب اسم الحي الحقيقي للبحث...',
    customPlaceToggle: 'شارع / جادة',
    postalCodeLabel: 'رقم البريد',
    postalCodePlaceholder: 'مثال: 78130',
    postalPickCity: 'المدن المطابقة لهذا الرقم البريدي:',
    postalNoMatch: 'لا توجد مدينة مطابقة لهذا الرقم البريدي.',
    postalModeCode: 'الرقم',
    postalModeCity: 'اسم المدينة',
    postalCityPlaceholder: 'مثال: Paris أو Les Mureaux أو الرباط...',
    postalPickPostal: 'الأرقام البريدية المطابقة:',
    postalCityNoMatch: 'لا يوجد رقم بريدي مطابق لهذه المدينة.',
    customPlaceCancel: 'إغلاق',
    customPlaceApply: 'تطبيق',
    customPlaceTitle: 'مثال: شارع محمد الخامس، جادة الحسن الثاني...',
    leftColumnTitle: 'الأقسام',
    rightColumnTitle: 'الاقتصاد والتجارة والحرف',
    searchPlaceholder: 'بحث سريع (كهربائي، إسكافي، صيدلية، عروض...)',
    clearSearch: 'مسح',
    tabSearch: 'بحث',
    tabPublish: 'نشر',
    tabAdmins: 'تواصل',
    adminDirTitle: 'التواصل مع الإدارات',
    adminDirSelectLabel: 'اختر الإدارة',
    adminDirFilterPlaceholder: 'ابحث (البلدية، الضرائب، الشرطة...)',
    adminDirEmailLabel: 'البريد الإلكتروني',
    adminDirNotListed: 'غير متوفر في الدليل الرسمي',
    adminDirEmpty: 'لم يتم العثور على إدارات في هذه المدينة.',
    adminDirPickCityHint: 'اختر مدينة أو رقم بريدي في الأعلى لعرض الإدارات وعناوينها.',
    authHeading: 'تسجيل الدخول والملف الشخصي',
    authSubheading: 'تصفح أي مدينة بحرية. سجل الدخول للنشر أو التواصل.',
    continueWithGoogle: 'المتابعة باستخدام Google',
    signOut: 'تسجيل الخروج',
    fullNameLabel: 'الاسم الكامل *',
    fullNamePlaceholder: 'مثال: كريم بنعلي',
    phoneLabel: 'رقم الهاتف *',
    phonePlaceholder: 'مثال: 06 12 34 56 78',
    saveProfile: 'حفظ الملف الشخصي',
    profileSaved: 'تم حفظ بياناتك بنجاح.',
    profileIncompleteNotice: 'أكمل الاسم الكامل ورقم الهاتف والعنوان البريدي للنشر.',
    editProfile: 'تعديل الملف',
    hideProfile: 'إخفاء',
    guestUser: 'زائر',
    publishTitle: 'نشر في',
    editPostTitle: 'تعديل الإعلان',
    newPostButton: 'نشر إعلان',
    closeForm: 'إغلاق',
    categoryLabel: 'الفئة',
    postHeadlineLabel: 'العنوان *',
    postHeadlinePlaceholder: 'العنوان *',
    postDescLabel: 'التفاصيل *',
    postDescPlaceholder: 'الأوقات، الخدمات المقدمة، مدة العرض، طريقة التواصل...',
    sourceLabel: 'الحرفة / المتجر / المصلحة',
    sourcePlaceholder: 'مثال: صيدلية، متجر، بلدية',
    addressLabel: 'العنوان أو المعلم',
    addressPlaceholder: 'مثال: شارع محمد الخامس',
    priceLabel: 'السعر / العرض / الراتب',
    pricePlaceholder: 'مثال: -30%، ابتداءً من 40€',
    sharePhoneNote: 'عرض رقم هاتفي في هذا الإعلان للتواصل المباشر',
    publishSubmit: 'نشر في هذه المدينة',
    updateSubmit: 'حفظ التعديلات',
    publishing: 'جارٍ الحفظ...',
    signInToPublish: 'سجل الدخول عبر Google أعلاه لنشر إعلان.',
    completeProfileToPublish: 'أدخل الاسم الكامل ورقم الهاتف أعلاه للنشر.',
    feedCountOne: 'منشور',
    feedCountMany: 'منشورات',
    emptyTitle: 'لا توجد نتائج حالياً',
    emptyDesc: 'كن أول من يشارك معلومة مفيدة أو خدمة أو عرضاً في هذه المنطقة.',
    emptyResetFilters: 'إعادة ضبط البحث',
    loadSampleButton: 'تحميل 8 أمثلة محلية (Les Mureaux)',
    loadSampleLoading: 'جارٍ تحميل الأمثلة...',
    loadSampleDone: 'تمت إضافة 8 منشورات تجريبية.',
    callButton: 'اتصال',
    copyPhone: 'نسخ',
    phoneCopied: 'تم النسخ',
    editButton: 'تعديل',
    deleteButton: 'حذف',
    confirmDelete: 'تأكيد',
    cancelButton: 'إلغاء',
    postedBy: 'بواسطة',
    allCitiesToggle: 'كل المدن',
    selectedCityOnly: 'هذه المدينة',
    errNameRequired: 'الرجاء إدخال الاسم الكامل (حرفان على الأقل).',
    errPhoneInvalid: 'الرجاء إدخال رقم هاتف صحيح.',
    errTitleShort: 'يجب أن يحتوي العنوان على 3 أحرف على الأقل.',
    errDescShort: 'يجب أن تحتوي التفاصيل على 5 أحرف على الأقل.',
    errAuthPopup: 'تم إلغاء تسجيل الدخول عبر Google. حاول مجدداً.',
    errGeneric: 'حدث خطأ ما. الرجاء المحاولة مرة أخرى.',
    postPublished: 'تم نشر الإعلان بنجاح.',
    postUpdated: 'تم تحديث الإعلان.',
    postDeleted: 'تم حذف الإعلان.',
    loadingFeed: 'جارٍ تحميل المنشورات المحلية...',
    errorBoundaryTitle: 'تعذر تحميل البيانات',
    errorBoundaryBody: 'حدث خطأ في الاتصال أو الصلاحيات.',
    errorBoundaryRetry: 'إعادة المحاولة',
    amigo100Title: 'AMIGO 100 — محلي 100% وتضامني',
    amigo100Subtitle: 'أرقام الطوارئ الرسمية وروابط سريعة لـ',
    amigo100EmergencyTitle: 'أرقام الطوارئ الرسمية',
    amigo100StatsCity: 'منشورات هذه المدينة',
    amigo100StatsGlobal: 'إجمالي المنشورات',
    amigo100StatsArtisans: 'الحرفيون والتجار',
    amigo100QuickTitle: 'دخول سريع حسب الفئة',
    amigo100CharterTitle: 'التزامات AMIGO 100 الثلاثة',
    amigo100Charter1: 'معلومة واضحة ومباشرة دون تشويش إعلاني.',
    amigo100Charter2: 'دعم متكافئ للحرفيين والتجار المحليين والخدمات العمومية.',
    amigo100Charter3: 'تضامن بين الجيران وتصفح حر لأي مدينة في العالم.',
    justNow: 'الآن',
    addCategoryButton: '+ إضافة',
    addCategoryLeftTitle: 'فئة محلية جديدة',
    addCategoryRightTitle: 'فئة اقتصادية / حرفة جديدة',
    customCategoryNameLabel: 'اسم الفئة *',
    customCategoryNamePlaceholder: 'مثال: جمعيات، نقل، خياطة، مطاعم...',
    customCategoryColorLabel: 'اللون',
    customCategoryIconLabel: 'الأيقونة',
    customCategorySave: 'إنشاء الفئة',
    customCategorySaving: 'جارٍ الحفظ...',
    customCategoryCreated: 'تمت إضافة الفئة وحفظها بنجاح.',
    customCategoryDeleted: 'تم حذف الفئة.',
    restoreHiddenCategories: 'إظهار المحذوفة',
    customCategoryErrName: 'يرجى إدخال اسم (بين 2 و40 حرفاً).',
    customCategorySignInHint: 'سجل الدخول عبر Google لإضافة فئة مخصصة وحفظها.',
    siretLabelFrance: 'رقم SIRET (14 رقماً) *',
    siretLabelGlobal: 'رقم السجل التجاري / الرسمي *',
    siretPlaceholderFrance: 'مثال: 528 419 302 00018',
    siretPlaceholderGlobal: 'مثال: RC-123456',
    siretValidBadge: 'صيغة SIRET صحيحة',
    errSiretFrance: 'رقم SIRET مكون من 14 رقماً إلزامي لنشر عرض عمل في فرنسا.',
    errSiretGlobal: 'رقم السجل الرسمي (6 إلى 30 حرفاً) إلزامي لنشر عرض عمل.',
    verifiedCompanyBadge: 'شركة موثقة (SIRET)',
    officialBadge: 'إدارة رسمية موثقة',
    officialAgencyLabel: 'اسم الإدارة / المصلحة *',
    officialAgencyPlaceholder: 'مثال: البلدية، لاكاف، الولاية، الضمان الاجتماعي...',
    errOfficialAgencyRequired: 'يرجى كتابة اسم الإدارة الرسمية.',
    officialAuthorizedHint: 'حسابك مخول للنشر بشارة « إدارة رسمية موثقة ».',
    officialNotAuthorizedTitle: 'النشر مخصص للإدارات الرسمية الموثقة فقط',
    officialNotAuthorizedBody: 'لمنع أي انتحال صفة، لا يمكن النشر في قسم الإدارة إلا عبر مدير البلدية / بريد رسمي معتمد أو حساب مخول.',
    schoolBadge: 'إدارة مدرسة موثقة',
    schoolNameLabel: 'اسم المؤسسة التعليمية *',
    schoolNamePlaceholder: 'مثال: مدرسة جان جوريس الابتدائية',
    schoolNotAuthorizedBody: 'يحق فقط لمدير المدرسة الموثّق (بريد تعليمي رسمي أو حساب مخوّل) نشر إعلانات المدارس.',
    pharmacyBadge: 'صيدلية الحراسة',
    doctorBadge: 'طبيب الحراسة',
    healthRoleLabel: 'نوع المداومة (طبيب أو صيدلية)',
    pharmacyRoleOption: 'صيدلية الحراسة',
    doctorRoleOption: 'طبيب الحراسة',
    pharmacyNamePlaceholder: 'مثال: صيدلية الأمل، المركزية...',
    doctorNameLabel: 'اسم طبيب الحراسة أو العيادة *',
    doctorNamePlaceholder: 'مثال: عيادة د. كريم',
    doctorNotAuthorizedBody: 'يحق فقط للطبيب الموثّق (بريد طبي رسمي أو حساب مخوّل) النشر بالخاتم الرسمي.',
    healthNotAuthorizedBody: 'يحق فقط للصيدلية أو الطبيب الموثّق النشر بالخاتم الرسمي.',
    healthGardeFilterAll: 'الكل (أطباء وصيدليات الحراسة)',
    composerPlaceholderFacebook: 'بم تفكر في {city}؟ اكتب منشورك هنا...',
    composerDetailsOptional: 'إضافة متجر أو سعر (اختياري)',
    actionAddPhoto: 'إضافة صورة',
    actionPickLocation: 'اختيار المكان',
    actionTagAdmin: 'إشارة إلى إدارة',
    removePhoto: 'إزالة الصورة',
    errPhotoInvalid: 'صيغة الصورة غير مدعومة (JPG أو PNG أو WebP).',
    errPhotoTooLarge: 'حجم الصورة كبير جداً. يرجى اختيار صورة أصغر.',
    tagAdminPlaceholder: 'مثال: البلدية، الشرطة، المستشفى، المصلحة التقنية...',
    taggedPrefix: 'إشارة إلى إدارة:',
    addToPostLabel: 'إضافة إلى منشورك',
    pickCategoryFirstTitle: 'اختر مجالك أولاً من العمود اليساري',
    pickCategoryFirstPro: 'قبل كتابة أي إعلان، اضغط في العمود اليساري على المجال الذي تنتمي إليه (مثال: الصحة والصيدليات، الحرفيون، التجار، المدارس، التوظيف…) ليفتح لك مكان النشر.',
    pickCategoryFirstCivil: 'قبل الكتابة والنشر، اضغط في العمود اليساري على المجال الذي يهمه موضوعك (مثال: الأخبار، التضامن، التنبيهات، الأسرة…) ليفتح لك مكان النشر.',
    sidebarPickHint: 'اضغط هنا للاختيار أولاً',
    selectedFieldLabel: 'المجال المختار:',
    changeFieldHint: 'اضغط في اليسار للتغيير',
    civilHashtagNoticeTitle: 'إعلان مدني مرفق بهاشتاغ (ليس باسم الجهة الرسمية)',
    civilHashtagNoticeBody: 'أنت تنشر كمدني ولا تنشر باسم الصحة أو البلدية أو المدرسة. سيظهر أسفل منشورك هاشتاغ المجال فقط (مثال: «ما هي الصيدلية المفتوحة الليلة؟»). الصيدلي أو المسؤول ينشر عبر حساب Pro برقم SIRET.',
    civilHashtagPlaceholder: 'مثال: ما هي الصيدلية المفتوحة الليلة في هذا الحي؟',
    contactProsTab: 'المهنيون حسب الحي',
    contactAdminsTab: 'الإدارات الرسمية',
    proDirTitle: 'جميع المهنيين (Pro) في المدينة حسب الحي',
    proDirFilterPlaceholder: 'ابحث عن مهني، حرفة، متجر، أو حي...',
    proDirEmpty: 'لا يوجد مهنيون مسجلون في هذه المدينة حالياً.',
    proDirCountOne: 'مهني',
    proDirCountMany: 'مهنيين',
    proDirUnknownNeighborhood: 'حي غير محدد',
    proDirPublishedHeading: 'المهنيون النشطون على 100s',
    proDirRegistryHeading: 'المشاريع التجارية والمتاجر المسجلة في المدينة',
    proDirNotListed: 'غير متوفر في السجل الرسمي',
    proDirRegistryNote: 'بيانات من السجل الرسمي العام (يمكن لصاحب المشروع نشر الهاتف والبريد عبر حساب Pro).',
    catalogsTitle: 'كتالوجات ومواقع وتطبيقات المتاجر في المدينة',
    catalogsSearchPlaceholder: 'ابحث عن متجر (Auchan، Lidl، Carrefour، ملابس...)',
    catalogLinkLabel: 'العروض / الكتالوج',
    websiteLinkLabel: 'الموقع الرسمي',
    appLinkLabel: 'التطبيق',
    findAddressesLabel: 'العناوين هنا',
    hideAddressesLabel: 'إخفاء',
    noStoreAddressFound: 'لم يتم العثور على عنوان لهذا المتجر في هذه المدينة.',
    sectorAll: 'الكل',
    sectorSupermarket: 'سوبرماركت',
    sectorClothing: 'ملابس',
    sectorHome: 'منزل',
    sectorSport: 'رياضة',
    sectorTech: 'إلكترونيات',
    sectorBeauty: 'تجميل',
    searchStoresMatchTitle: 'مواقع وتطبيقات التجارة المطابقة:',
    searchTargetLabel: 'نوع البحث',
    searchTargetAll: 'الكل',
    searchTargetPro: 'برو',
    searchTargetAdmin: 'إدارات',
    searchTargetArtisan: 'حرفي',
    searchTopPlaceholder: 'ابحث عن برو، إدارة، حرفي، متجر...',
    viewPostsTab: 'رؤية المنشورات',
    viewPostsHint: 'تصفح جميع أقسام المدينة وإداراتها',
    publishPostTab: 'نشر منشور',
    publishPostHint: 'اختر بارتيكيلاغ أو برو ثم القسم المناسب',
    askRoleTitle: 'هل أنت بارتيكيلاغ أم برو؟',
    askRoleSubtitle: 'اختر صفتك لفتح العمود الخاص بك ونشر منشورك.',
    civilChoiceDesc: 'السكان، التضامن، حوادث المدينة، عقار وإعلانات الخواص',
    proChoiceDesc: 'منشور إداري، طبيب وصيدلية الحراسة، المدارس، الحرفيون، التجار، الوكالات العقارية، التوظيف وإعلانات برو',
    allCategoriesTitle: 'كل الخانات',
    searchDirPlaceholder: 'عناوين وأرقام وروابط: إدارات، متاجر، شركات، حرفيين (لاكاف، ليدل...)',
    searchPostsPlaceholder: 'ابحث في المنشورات والناشرين...',
    searchDirLabel: 'العناوين والروابط',
    searchPostsLabel: 'المنشورات والناشرون',
    dirSearchTitle: 'البحث عن عناوين الإدارات والتجار والشركات والحرفيين',
    dirSearchPortalsHeading: 'روابط إدارية مباشرة',
    dirSearchAdminsHeading: 'الإدارات (العنوان، الهاتف، البريد والموقع)',
    dirSearchStoresHeading: 'المتاجر والروابط المباشرة والعروض',
    dirSearchBizHeading: 'عناوين الشركات والمتاجر والحرفيين في المدينة',
    dirSearchPublishedHeading: 'المنشورات المهنية والإدارية على 100s',
    dirSearchDirectLink: 'الرابط المباشر للموقع',
    dirSearchEmpty: 'لم يتم العثور على نتائج مطابقة في الدليل.',
    geminiButton: 'تواصل مع جيميني جوجل',
    geminiTitle: 'المساعد الذكي جيميني',
    geminiSubtitle: 'اسأل عن الإدارات والخدمات في مدينتك أو اطلب صياغة منشور',
    geminiWelcome: 'مرحباً! أنا المساعد الذكي جيميني في منصة 100s. كيف يمكنني مساعدتك اليوم في مدينتك؟',
    geminiPlaceholder: 'اكتب سؤالك هنا (لاكاف، البلدية، ليدل، صياغة إعلان...)',
    geminiSend: 'إرسال',
    geminiThinking: 'جيميني يفكر...',
    geminiSourcesLabel: 'مصادر من الويب:',
    geminiClear: 'محادثة جديدة',
    geminiSuggestion1: 'ما هي إجراءات وعنوان لاكاف (CAF) في هذه المدينة؟',
    geminiSuggestion2: 'ساعدني في كتابة منشور واضح واحترافي',
    geminiSuggestion3: 'ما هي أهم المصالح والإدارات والأرقام المفيدة هنا؟',
    geminiErrorFallback: 'تعذر الاتصال بالمساعد جيميني حالياً.',
    voiceSearchStart: 'البحث الصوتي',
    voiceSearchStop: 'إيقاف التسجيل',
    voiceSearchErrMic: 'يرجى السماح بالوصول إلى الميكروفون لاستخدام البحث الصوتي.',
    voiceSearchErrEmpty: 'لم يتم التقاط صوت واضح، يرجى المحاولة مرة أخرى.',
    whereAreYouGoing: 'أين تذهب؟',
    whereAreYouGoingTitle: 'فتح خرائط جوجل — أين تذهب؟',
    postalAddressLabel: 'العنوان البريدي الكامل *',
    postalAddressPlaceholder: 'مثال: 12 شارع الجمهورية، الرمز البريدي والمدينة',
    errPostalAddressRequired: 'يرجى إدخال العنوان البريدي الكامل (3 أحرف على الأقل).',
    legalWarningText:
      '⚠️ قواعد صارمة وتحذير قانوني: يُمنع منعاً باتاً نشر أي محتوى عنيف أو غير قانوني أو غير أخلاقي أو مرتبط بألعاب القمار أو الأنشطة الخطيرة أو الضارة بأمن وحماية القاصرين. أي تزوير للبيانات أو استخدام احتيالي لرقم SIRET أو انتحال صفة شركة/إدارة أو نشر محتوى غير مشروع سيؤدي إلى الحذف الفوري للحساب ويعرّض صاحبه للمتابعة القضائية.',
    acceptCharterLabel: 'أوافق على ميثاق الأمان وأشهد بصحة ودقة معلوماتي.',
    errAcceptCharter: 'يرجى الموافقة على ميثاق الأمان والتأكيد على صحة معلوماتك قبل المتابعة.',
    reportButton: 'إبلاغ',
    reportModalTitle: 'الإبلاغ عن هذا المنشور',
    reportModalSubtitle: 'ساعدنا في الحفاظ على فضاء محلي آمن ومتوافق مع القانون.',
    reportReasonLabel: 'سبب الإبلاغ *',
    reportReasonIllegalViolence: 'محتوى غير قانوني أو عنيف أو غير أخلاقي أو قمار',
    reportReasonFraudSiret: 'احتيال أو رقم SIRET مزور أو انتحال صفة',
    reportReasonMinorProtection: 'خطر على أمن وحماية القاصرين',
    reportReasonOther: 'محتوى آخر مخالف للميثاق',
    reportDetailsLabel: 'تفاصيل إضافية (اختياري)',
    reportDetailsPlaceholder: 'اشرح باختصار سبب الإبلاغ...',
    reportSubmit: 'إرسال الإبلاغ',
    reportSubmitting: 'جارٍ الإرسال...',
    reportSubmitted: 'شكراً — تم تسجيل بلاغك بنجاح.',
    reportSignInRequired: 'يرجى تسجيل الدخول بحساب Google لإرسال إبلاغ.',
    postDomainLabel: 'المجال',
    postDomainHint: 'اختر...',
    postDomainNone: 'بدون',
    dailyQuotaRemaining: 'أفراد: متبقي {n} من 2 إعلانات اليوم',
    dailyQuotaReachedTitle: 'تم بلوغ الحد اليومي (2/2)',
    dailyQuotaReachedBody:
      'يحق للأفراد نشر إعلانين فقط في اليوم. يمكنك النشر مجدداً غداً أو عبر حساب مهني (SIRET).',
    adminCodeLabel: 'رمز الإدارة الخاص (14 رقماً) *',
    adminCodePlaceholder: '14 رقماً (مثال: 01234567890123)',
    adminCodeValidBadge: 'رمز صالح (14 رقماً)',
    errAdminCodeInvalid:
      'يرجى إدخال رمز إدارة خاص صالح مكوّن من 14 رقماً بالضبط.',
    verifiedAdminCodeBadge: 'رمز الإدارة',
    remindersButton: 'تذكير المواعيد',
    remindersTitle: 'تذكير المواعيد والملاحظات',
    remindersPlaceholder: 'اكتب أو سجّل موعدك بالصوت...',
    remindersDateTimeLabel: 'التاريخ والوقت (اختياري)',
    remindersAddButton: 'إضافة',
    remindersEmpty: 'لا توجد مواعيد محفوظة بعد.',
    remindersSignInHint: 'سجّل الدخول بحساب Google لحفظ مواعيدك كتابة وبالصوت.',
    remindersSpeakLabel: 'استماع للتذكير',
    remindersDeleteLabel: 'حذف',
    remindersMarkDoneLabel: 'تحديد كمنجز',
    remindersDuePrefix: 'تذكير:',
    remindersSavedToast: 'تم حفظ التذكير.',
    remindersAdvanceNoticeLabel: 'وقت رنين الهاتف وإرسال التنبيه',
    remindersAdvanceExact: 'في نفس وقت الموعد بالضبط (0 دقيقة)',
    remindersAdvance15m: 'قبل الموعد بـ 15 دقيقة',
    remindersAdvance30m: 'قبل الموعد بنصف ساعة (30 دقيقة)',
    remindersAdvance1h: 'قبل الموعد بساعة واحدة (60 دقيقة)',
    remindersAdvance2h: 'قبل الموعد بساعتين',
    remindersAdvance1d: 'قبل الموعد بيوم واحد (24 ساعة)',
    remindersTestAlarmBtn: 'تجربة رنين الهاتف والمنبّه',
    remindersAlarmActiveTitle: '⏰ اقترب موعدك الآن!',
    remindersStopAlarmBtn: 'إيقاف الرنين',
    remindersSnooze5mBtn: 'تذكير بعد 5 دقائق (غفوة)',
    remindersEnableNotifBtn: 'تفعيل رنين وإشعارات الهاتف',
    remindersNotifEnabledBadge: 'رنين وإشعارات الهاتف مفعّلة ✓',
    remindersBadgeAdvanceNotice: 'تنبيه مسبق:',
    remindersAddToCalendarBtn: 'إضافة لمنبّه وتقويم الهاتف ليرن وهو مغلق (.ics)',
    remindersGoogleCalendarBtn: 'إضافة إلى تقويم Google',
    remindersCalendarExportToast: 'تم تنزيل الموعد لضبط منبّه الهاتف ليرن حتى والتطبيق مغلق.',
    cityAdminsButton: 'إدارات المدينة',
    cityAdminsTitle: 'أسماء إدارات المدينة وعناوينها',
    cityAdminsFilterPlaceholder: 'تصفية (بلدية، شرطة، بريد...)',
    cityAdminsLoading: 'جارٍ تحميل إدارات المدينة...',
    cityAdminsEmpty: 'لم يتم العثور على إدارات لهذه المدينة.',
    cityAdminsSelectCity: 'اختر مدينة محددة لعرض أسماء إداراتها وعناوينها.',
    cityAdminsDirections: 'الاتجاهات',
    electricityGasPrice: 'أسعار الكهرباء والغاز',
    internetPrice: 'عروض إنترنت الألياف والباکس',
    fuelPrice: 'أسعار الوقود (مازوت وبنزين)',
    toggleLocationVertical: 'اختيار فرنسا / إظهار القائمة عمودياً',
    emergencyButton: 'طوارئ',
    emergencyTitle: 'أرقام الطوارئ',
    emergencySubtitle: 'اضغط على الرقم للاتصال فوراً.',
    emergencyCallNow: 'اتصال',
    helpNumbersTitle: 'المساعدة والخدمات التقنية',
    helpNumbersSubtitle: 'أرقام أعطال الكهرباء، الماء، السباكة والأقفال',
    waterElectricEmergency: 'طوارئ الماء والكهرباء',
    plumberLocksmith: 'السباكون والأقفال',
    helpPlumbing: 'خدمات السباكة العاجلة',
    helpElectricity: 'إصلاح الكهرباء والطوارئ',
    helpWater: 'مكتب الماء والكهرباء (أعطال التسرب)',
    helpGas: 'طوارئ الغاز والسلامة',
    contactButton: 'تواصل',
    contactTitle: 'تواصل سريع (هاتف / إيميل)',
    contactPhoneTab: 'الهاتف',
    contactEmailTab: 'الإيميل',
    contactPhonePlaceholder: 'انقل أو الصق رقم الهاتف هنا...',
    contactEmailPlaceholder: 'انقل أو الصق عنوان البريد هنا...',
    contactPaste: 'لصق',
    contactSendEmail: 'إرسال إيميل',
    contactAppEmailHint: 'بريد الموقع:',
    restoreAllBoxes: 'استرجاع المحذوف',
    hideBoxLabel: 'حذف هذه الخانة',
    reelHeaderButton: 'Reel الشرائط',
    reelHeaderTitle: 'شرائط الفيديو القصيرة (Reel)',
    actionAddReel: 'شريط Reel',
    reelUrlLabel: 'فيديو حقيقي من مدينتك (.mp4، .webm، .mov — يُمنع يوتيوب وتيك توك)',
    reelUrlPlaceholder: 'https://example.com/local-video.mp4',
    reelInvalidUrl: 'يُسمح فقط بملفات فيديو مباشرة بصيغة HTTPS (.mp4، .webm، .mov، .m4v، .ogg) من تصوير السكان أو التجار. يُمنع نسخ روابط يوتيوب أو تيك توك أو إنستغرام أو فيسبوك.',
    reelStripTitle: 'الشرائط (Reel) المحلية',
    reelPublishButton: '+ نشر شريط Reel',
    reelWatchExternal: 'مشاهدة الشريط',
    reelPrev: 'السابق',
    reelNext: 'التالي',
    reelEmptyHint: 'لا توجد شرائط Reel منشورة بعد. كن أول من يشارك شريط فيديو محلي قصير!',
    videoSlotLabel: 'فيديو',
    videoSlotTitle: 'مقاطع الفيديو والشرائط المحلية',
    residenceCountryLabel: 'بلد الإقامة *',
    residenceRegionLabel: 'الجهة / الإقليم *',
    residenceCityLabel: 'مدينة الإقامة *',
    errResidenceCityRequired: 'يرجى تحديد بلد وإقليم ومدينة إقامتك بشكل دقيق.',
    publishResidentOnlyTitle: 'النشر مقتصر على سكان هذه الصفحة',
    publishResidentOnlyBody: 'لا يُسمح بالنشر في صفحة {city} إلا لمن يسكن فيها أو للإدارة التي تتحكم في الإقليم ({region}). مدينة إقامتك المسجلة هي: {residence}.',
    publishSelectCityBody: 'يرجى اختيار مدينة محددة للنشر (أو الانتقال إلى مدينة إقامتك: {residence}).',
    goToMyCityButton: 'الانتقال إلى مدينتي ({residence})',
    regionAdminAllowedBadge: 'إدارة متحكمة في الإقليم ({region}) — النشر مسموح',
    securitySystemTitle: 'نظام الأمان والتوثيق المتكامل',
    securityRequirementsHeader: 'شروط الأمان وتأكيد الهوية الإلزامية',
    securityRequirementsDesc: 'يشترط نظام الأمان التحقق الإلزامي من: الاسم والنسب، الإيميل، العنوان، رقم الهاتف، رقم كارت سيم (SIM)، وجود الهاتف وكود الهاتف المقرون به، وكود النت المقرون بخط النت.',
    firstNameLabel: 'الاسم الشخصي *',
    lastNameLabel: 'النسب (الاسم العائلي) *',
    simCardNumberLabel: 'رقم كارت سيم (SIM / ICCID) *',
    simCardNumberPlaceholder: 'مثال: 8933... (رقم شريحة السيم)',
    phoneVerifyCodeLabel: 'كود الهاتف المقرون برقم الهاتف *',
    phoneVerifyCodePlaceholder: 'مثال: 749215',
    sendPhoneCodeButton: 'طلب كود الهاتف',
    verifyPhoneCodeButton: 'تأكيد اقتران الهاتف',
    deviceVerifiedBadge: 'وجود هاتف مؤكد ومقرون بالخط',
    netLineCodeLabel: 'كود النت المقرون بخط النت *',
    netLineCodePlaceholder: 'مثال: FIBRE-NET-7801 (رمز خط الألياف أو ADSL أو 4G/5G)',
    verifyNetLineButton: 'تأكيد خط النت',
    netLineVerifiedBadge: 'خط النت مقرون ومؤكد بنجاح',
    phoneCodeSentToast: 'تم توليد كود ربط الهاتف: {code}. أدخله لتأكيد اقتران الهاتف.',
    netLinePairedToast: 'تم تأكيد اقتران خط النت بنجاح.',
    errFirstNameRequired: 'يرجى إدخال الاسم الشخصي.',
    errLastNameRequired: 'يرجى إدخال النسب (الاسم العائلي).',
    errSimCardRequired: 'يرجى إدخال رقم كارت سيم صالح (6 رموز على الأقل).',
    errPhoneCodeRequired: 'يرجى تأكيد كود الهاتف للتحقق من وجود الهاتف واقترانه بالخط.',
    errNetLineRequired: 'يرجى إدخال كود النت المقرون بخط النت وتأكيده.',
    likeReaction: 'أعجبني',
    loveReaction: 'قلب',
    sadReaction: 'أحزنني',
    scaredReaction: 'أخافني',
    freeReadCityNotice: 'تصفح وقراءة حرة للجميع — النشر مقتصر على أصحاب وسكان هذه المدينة.',
    activityLogTab: 'سجل نشاطي',
    profileTab: 'الملف والأمان',
    myPostsCount: 'منشوراتي',
    myReactionsCount: 'تفاعلاتي',
    myRemindersCount: 'تذكيراتي',
    noUserPostsYet: 'لم تقم بنشر أي إعلان بعد في مدينتك.',
    activitySummaryTitle: 'ملخص نشاط الحساب في المدينة',
    securityLogTitle: 'سجل الأمان والاقتران الموثق',
    recentPostsTitle: 'سجل منشوراتي وإعلاناتي المنشورة',
    servicesButton: 'الخدمات',
    servicesDrawerTitle: 'خدمات المدينة',
    servicesDrawerSubtitle: 'كل الخدمات اليومية التي تحتاجها في مكان واحد',
    servicesSearchPlaceholder: 'ابحث عن خدمة (توصيل، تاكسي، فندق، بلدية، مطعم...)',
    servicesSecMobility: 'التنقل، النقل والتوصيل',
    servicesSecShopping: 'التسوق والتغذية والتموين',
    servicesSecPublic: 'الخدمات العامة والطوارئ والإدارات',
    servicesSecStay: 'الفنادق والإقامة والسياحة',
    servicesSecTech: 'الذكاء الاصطناعي والتواصل',
    servicesDeliveryTitle: 'توصيل الطلبات (Delivery)',
    servicesDeliveryDesc: 'تطبيقات التوصيل السريع للمنازل (Glovo, Uber Eats, Deliveroo)',
    servicesVtcTitle: 'تطبيقات النقل VTC والتاكسي',
    servicesVtcDesc: 'حجز سيارات وسائقين وتاكسي محلي (Uber, Bolt, Careem, Heetch)',
    servicesHotelsTitle: 'فنادق وإقامة وسياحة',
    servicesHotelsDesc: 'حجوزات الفنادق والشقق السياحية (Booking.com, Airbnb)',
    servicesAdminsTitle: 'إدارات ومصالح عمومية',
    servicesAdminsDesc: 'البلدية، المقاطعة، العمالة، الشرطة والمصالح الحكومية',
    servicesRestaurantsTitle: 'مطاعم ومقاهي',
    servicesRestaurantsDesc: 'دليل المطاعم، المقاهي، الوجبات السريعة وعروض القوائم',
    servicesGroceriesTitle: 'بقالة ومحلات الحي',
    servicesGroceriesDesc: 'محلات البقالة، الخضار والفواكه والتجارة اليومية القريبة',
    servicesSupermarketsTitle: 'سوبرماركت وهايبرماركت',
    servicesSupermarketsDesc: 'عروض وتخفيضات الكتالوجات (مرجان، كارفور، أسواق السلام، أوشان)',
    servicesEmergencyTitle: 'طوارئ وإسعاف فوري',
    servicesEmergencyDesc: 'الإسعاف والوقاية المدنية والشرطة وأرقام النجدة الحيوية',
    servicesCraftsmenTitle: 'صيانة طارئة وحرفيون',
    servicesCraftsmenDesc: 'كهربائي، سباك، نجار، قفال ومصلحون معتمدون',
    servicesEnergyTitle: 'أسعار الطاقة والاتصالات',
    servicesEnergyDesc: 'فواتير وأسعار الكهرباء، الماء، الغاز والإنترنت',
    servicesGeminiTitle: 'المساعد الذكي Gemini',
    servicesGeminiDesc: 'اطرح أي سؤال أو استفسار محلي على ذكاء Google Gemini',
    servicesMapsTitle: 'خرائط جوجل والتنقل (Google Maps)',
    servicesMapsDesc: 'تحديد المسار والاتجاهات ومعلومات المرور المباشرة',
    servicesReelsTitle: 'ريلز وفيديوهات المدينة',
    servicesReelsDesc: 'فيديوهات قصيرة وحية لأجواء ومعالم وأخبار المدينة',
    servicesContactTitle: 'تواصل مع إدارة المنصة',
    servicesContactDesc: 'الدعم الفني، الاستفسارات وأرقام الاتصال المباشرة',
    servicesClose: 'إغلاق',
    repeatCountBadge: 'مكرر {count} مرات',
    repeatCountSingle: 'خبر فريد',
    viewDuplicateSources: 'عرض {count} مصادر مكررة لهذا الخبر',
    hideDuplicateSources: 'إخفاء المصادر المكررة',
    reportedByOthers: 'نُشر وتكرر أيضاً من قِبل هؤلاء الأشخاص أو المصادر:',
    hideCategories: 'إخفاء الأقسام',
    showCategories: 'عرض الأقسام',
  },
  en: {
    brandName: 'Vie&Ville',
    amigo100Button: 'Vie&Ville',
    entryCivil: 'Private',
    entryPro: 'Pro',
    emailLabel: 'Email',
    proOnlyNotice: 'View only — only Pro accounts can publish in this category.',
    switchToPro: 'Switch to Pro',
    backToFeed: 'Back to feed',
    countryLabel: 'Country',
    regionLabel: 'Region / Dept.',
    cityLabel: 'City',
    neighborhoodLabel: 'Neighborhood',
    allNeighborhoods: 'All neighborhoods',
    allRegions: 'All regions',
    allCities: 'All cities',
    geoLoading: 'Loading...',
    searchNeighborhoodOption: 'Other neighborhood (search)...',
    searchNeighborhoodPlaceholder: 'Type a real neighborhood name...',
    customPlaceToggle: 'Street / Blvd',
    postalCodeLabel: 'Postal code',
    postalCodePlaceholder: 'e.g. 78130',
    postalPickCity: 'Cities matching this postal code:',
    postalNoMatch: 'No city found for this postal code.',
    postalModeCode: 'Number',
    postalModeCity: 'City name',
    postalCityPlaceholder: 'e.g. Les Mureaux, Paris...',
    postalPickPostal: 'Postal codes found:',
    postalCityNoMatch: 'No postal code found for this city.',
    customPlaceCancel: 'Close',
    customPlaceApply: 'Apply',
    customPlaceTitle: 'e.g. Rue Paul Doumer, Main Boulevard...',
    leftColumnTitle: 'Categories',
    rightColumnTitle: 'Economy, Shops & Trades',
    searchPlaceholder: 'Search (electrician, shoemaker, pharmacy, promo...)',
    clearSearch: 'Clear',
    tabSearch: 'Search',
    tabPublish: 'Publish',
    tabAdmins: 'Contact',
    adminDirTitle: 'Contact Administrations',
    adminDirSelectLabel: 'Select an administration',
    adminDirFilterPlaceholder: 'Filter (city hall, tax, police...)',
    adminDirEmailLabel: 'Official email',
    adminDirNotListed: 'Not listed in the official directory',
    adminDirEmpty: 'No administrations found for this city.',
    adminDirPickCityHint: 'Select a city (or postal code) above to view local administrations.',
    authHeading: 'Quick Sign-In & Profile',
    authSubheading: 'Browse any city freely. Sign in to publish or contact.',
    continueWithGoogle: 'Continue with Google',
    signOut: 'Sign out',
    fullNameLabel: 'Full name *',
    fullNamePlaceholder: 'e.g. Karim Benali',
    phoneLabel: 'Phone number *',
    phonePlaceholder: 'e.g. +33 6 12 34 56 78',
    saveProfile: 'Save profile',
    profileSaved: 'Profile saved for this session.',
    profileIncompleteNotice: 'Complete your full name, phone number, and postal address to publish.',
    editProfile: 'Edit profile',
    hideProfile: 'Hide',
    guestUser: 'Guest',
    publishTitle: 'Post in',
    editPostTitle: 'Edit listing',
    newPostButton: 'Publish',
    closeForm: 'Close',
    categoryLabel: 'Category',
    postHeadlineLabel: 'Title *',
    postHeadlinePlaceholder: 'Title *',
    postDescLabel: 'Details *',
    postDescPlaceholder: 'Opening hours, services offered, promo validity, contact info...',
    sourceLabel: 'Trade / Store / Office',
    sourcePlaceholder: 'e.g. Leclerc, Shoemaker, City Hall',
    addressLabel: 'Address or landmark',
    addressPlaceholder: 'e.g. 14 Rue Paul Doumer',
    priceLabel: 'Price / Promo / Salary',
    pricePlaceholder: 'e.g. -30%, From €40, Full-time',
    sharePhoneNote: 'Display my phone number on this listing so neighbors can reach me',
    publishSubmit: 'Publish in this city',
    updateSubmit: 'Save changes',
    publishing: 'Saving...',
    signInToPublish: 'Sign in with Google above to publish a listing.',
    completeProfileToPublish: 'Fill in your full name and phone number above to publish.',
    feedCountOne: 'listing',
    feedCountMany: 'listings',
    emptyTitle: 'No listings found',
    emptyDesc: 'Be the first to share a useful civic notice, local shop, trade, or promo here.',
    emptyResetFilters: 'Reset filters',
    loadSampleButton: 'Load 8 local sample listings (Les Mureaux)',
    loadSampleLoading: 'Loading samples...',
    loadSampleDone: '8 sample listings added to the feed.',
    callButton: 'Call',
    copyPhone: 'Copy',
    phoneCopied: 'Copied',
    editButton: 'Edit',
    deleteButton: 'Delete',
    confirmDelete: 'Confirm',
    cancelButton: 'Cancel',
    postedBy: 'By',
    allCitiesToggle: 'All cities',
    selectedCityOnly: 'This city',
    errNameRequired: 'Please enter a full name (at least 2 characters).',
    errPhoneInvalid: 'Please enter a valid phone number.',
    errTitleShort: 'Title must be at least 3 characters.',
    errDescShort: 'Details must be at least 5 characters.',
    errAuthPopup: 'Google sign-in was cancelled. Please try again.',
    errGeneric: 'Something went wrong. Please try again.',
    postPublished: 'Listing published successfully.',
    postUpdated: 'Listing updated.',
    postDeleted: 'Listing deleted.',
    loadingFeed: 'Loading local feed...',
    errorBoundaryTitle: 'Unable to load data',
    errorBoundaryBody: 'A connection or permission error occurred.',
    errorBoundaryRetry: 'Reload',
    amigo100Title: 'AMIGO 100 — 100% Local & Civic',
    amigo100Subtitle: 'Official emergency contacts and quick links for',
    amigo100EmergencyTitle: 'Official Emergency Numbers',
    amigo100StatsCity: 'Listings in this city',
    amigo100StatsGlobal: 'Total listings',
    amigo100StatsArtisans: 'Artisans & Shops',
    amigo100QuickTitle: 'Quick Category Shortcuts',
    amigo100CharterTitle: '3 AMIGO 100 Commitments',
    amigo100Charter1: 'Clear, direct neighborhood information without intrusive ads.',
    amigo100Charter2: 'Fair visibility for local artisans, shops, and civic services.',
    amigo100Charter3: 'Neighbor-to-neighbor solidarity with open global browsing.',
    justNow: 'Just now',
    addCategoryButton: '+ Add',
    addCategoryLeftTitle: 'New local category',
    addCategoryRightTitle: 'New economy / trade category',
    customCategoryNameLabel: 'Category name *',
    customCategoryNamePlaceholder: 'e.g. Associations, Transport, Bakery, Tailoring...',
    customCategoryColorLabel: 'Color',
    customCategoryIconLabel: 'Icon',
    customCategorySave: 'Create category',
    customCategorySaving: 'Saving...',
    customCategoryCreated: 'Category added and saved.',
    customCategoryDeleted: 'Category removed.',
    restoreHiddenCategories: 'Show hidden',
    customCategoryErrName: 'Please enter a name (2 to 40 characters).',
    customCategorySignInHint: 'Sign in with Google to create and save a custom category.',
    siretLabelFrance: 'SIRET number (14 digits) *',
    siretLabelGlobal: 'Official registry number *',
    siretPlaceholderFrance: 'e.g. 528 419 302 00018',
    siretPlaceholderGlobal: 'e.g. REG-123456',
    siretValidBadge: 'Valid SIRET format',
    errSiretFrance: 'A valid 14-digit SIRET number is mandatory for job postings in France.',
    errSiretGlobal: 'An official registry number (6 to 30 characters) is mandatory for job postings.',
    verifiedCompanyBadge: 'Verified Company (SIRET)',
    officialBadge: 'Verified Official Administration',
    officialAgencyLabel: 'Administration / Public office name *',
    officialAgencyPlaceholder: 'e.g. City Hall, CAF, Prefecture, Tax Office...',
    errOfficialAgencyRequired: 'Please enter the official institution name.',
    officialAuthorizedHint: 'Your account is authorized to publish with the "Verified Official Administration" badge.',
    officialNotAuthorizedTitle: 'Restricted to verified public administrations',
    officialNotAuthorizedBody: 'To prevent impersonation, only a verified City Hall director (.gouv.fr, mairie-*.fr, .gov, .gov.ma) or approved account can publish in Admin.',
    schoolBadge: 'Verified School Direction',
    schoolNameLabel: 'School name *',
    schoolNamePlaceholder: 'e.g. Jean Jaurès Elementary School',
    schoolNotAuthorizedBody: 'Only a verified school director (education email or approved account) can publish school announcements.',
    pharmacyBadge: 'Duty Pharmacy',
    doctorBadge: 'On-call Doctor',
    healthRoleLabel: 'Duty care type (Doctor or Pharmacy)',
    pharmacyRoleOption: 'Duty Pharmacy',
    doctorRoleOption: 'On-call Doctor',
    pharmacyNamePlaceholder: 'e.g. Central Pharmacy, Station Pharmacy...',
    doctorNameLabel: 'On-call doctor or clinic name *',
    doctorNamePlaceholder: 'e.g. Dr. Martin Clinic',
    doctorNotAuthorizedBody: 'Only a verified doctor (medical email or approved account) can publish with the official badge.',
    healthNotAuthorizedBody: 'Only a verified pharmacy or doctor can publish with the official badge.',
    healthGardeFilterAll: 'All (Doctors & Pharmacies)',
    composerPlaceholderFacebook: "What's on your mind in {city}? Write here...",
    composerDetailsOptional: 'Add store or price (optional)',
    actionAddPhoto: 'Photo',
    actionPickLocation: 'Location',
    actionTagAdmin: 'Tag office',
    removePhoto: 'Remove photo',
    errPhotoInvalid: 'Unsupported image format (JPG, PNG, or WebP).',
    errPhotoTooLarge: 'Image is too large even after compression. Please pick a smaller image.',
    tagAdminPlaceholder: 'e.g. City Hall, Police, Hospital, Public Works...',
    taggedPrefix: 'Tagged office:',
    addToPostLabel: 'Add to your post',
    pickCategoryFirstTitle: 'Select your category on the left first',
    pickCategoryFirstPro: 'Before writing a Pro announcement, click your field in the left column (e.g. Health & Pharmacies, Artisans, Local Shops, Schools, Jobs…) to open the composer.',
    pickCategoryFirstCivil: 'Before writing and publishing, click the topic category in the left column (e.g. News, Mutual Aid, Alerts, Family…) to unlock the composer.',
    sidebarPickHint: 'Click here to choose first',
    selectedFieldLabel: 'Selected category:',
    changeFieldHint: 'Click on the left to change',
    civilHashtagNoticeTitle: 'Citizen post with hashtag (not official)',
    civilHashtagNoticeBody: 'You are posting as a citizen — not in the name of Health, City Hall, or a School. Your post will carry the hashtag underneath (e.g. "Which pharmacy is open tonight?"). Verified pros publish via Pro mode with SIRET.',
    civilHashtagPlaceholder: 'e.g. Which pharmacy is open tonight near here?',
    contactProsTab: 'Pros by neighborhood',
    contactAdminsTab: 'Administrations',
    proDirTitle: 'All city Pros (sorted by neighborhood)',
    proDirFilterPlaceholder: 'Search a pro, trade, shop, or neighborhood...',
    proDirEmpty: 'No professionals listed in this city yet.',
    proDirCountOne: 'pro',
    proDirCountMany: 'pros',
    proDirUnknownNeighborhood: 'Unspecified neighborhood',
    proDirPublishedHeading: 'Active Pros on 100s',
    proDirRegistryHeading: 'Registered businesses & shops in this city',
    proDirNotListed: 'Not listed publicly',
    proDirRegistryNote: 'Data from the official public registry (business owners can share phone & email via Pro).',
    catalogsTitle: 'Store Catalogs, Websites & Apps',
    catalogsSearchPlaceholder: 'Filter a store (Auchan, Lidl, Carrefour, clothing...)',
    catalogLinkLabel: 'Promos / Catalog',
    websiteLinkLabel: 'Website',
    appLinkLabel: 'App',
    findAddressesLabel: 'Local addresses',
    hideAddressesLabel: 'Hide',
    noStoreAddressFound: 'No store address found in this city.',
    sectorAll: 'All',
    sectorSupermarket: 'Supermarkets',
    sectorClothing: 'Clothing',
    sectorHome: 'Home',
    sectorSport: 'Sport',
    sectorTech: 'Tech',
    sectorBeauty: 'Beauty',
    searchStoresMatchTitle: 'Matching store websites & apps:',
    searchTargetLabel: 'Search target',
    searchTargetAll: 'All',
    searchTargetPro: 'Pro',
    searchTargetAdmin: 'Admin.',
    searchTargetArtisan: 'Artisan',
    searchTopPlaceholder: 'Search pro, admin., artisan, store...',
    viewPostsTab: 'View Posts',
    viewPostsHint: 'Browse all city categories & services',
    publishPostTab: 'Publish a Post',
    publishPostHint: 'Choose Private or Pro to publish',
    askRoleTitle: 'Are you Private or Pro?',
    askRoleSubtitle: 'Select your profile to open the matching column.',
    civilChoiceDesc: 'Residents, mutual aid, incidents, private real estate & classifieds',
    proChoiceDesc: 'Administrative posts, health, schools, artisans, shops, agencies, jobs & pro classifieds',
    allCategoriesTitle: 'All Categories',
    searchDirPlaceholder: 'Addresses, phones & links: admin., shops, artisans (CAF, Lidl...)',
    searchPostsPlaceholder: 'Search in posts & publishers...',
    searchDirLabel: 'Addresses & Links',
    searchPostsLabel: 'Posts & Publishers',
    dirSearchTitle: 'Directory: Addresses, Phones & Direct Links',
    dirSearchPortalsHeading: 'Official Direct Links',
    dirSearchAdminsHeading: 'Administrations (Address, Phone, Email & Website)',
    dirSearchStoresHeading: 'Stores, Direct Links & Flyers',
    dirSearchBizHeading: 'Local Businesses, Shops & Artisans',
    dirSearchPublishedHeading: 'Pro & Administration Listings on 100s',
    dirSearchDirectLink: 'Open official website',
    dirSearchEmpty: 'No directory results found for this search.',
    geminiButton: 'Google Gemini',
    geminiTitle: 'Gemini Smart Assistant',
    geminiSubtitle: 'Ask about local services, procedures, or draft an announcement',
    geminiWelcome: 'Hello! I am your Gemini smart assistant on 100s. How can I help you in your city today?',
    geminiPlaceholder: 'Ask anything (CAF, city hall, stores, draft a post...)',
    geminiSend: 'Send',
    geminiThinking: 'Gemini is thinking...',
    geminiSourcesLabel: 'Web sources:',
    geminiClear: 'New chat',
    geminiSuggestion1: 'What are the steps and office info for CAF / public aid here?',
    geminiSuggestion2: 'Help me write a clear local announcement',
    geminiSuggestion3: 'What key public services and emergency contacts apply here?',
    geminiErrorFallback: 'Unable to reach Gemini right now.',
    voiceSearchStart: 'Voice search',
    voiceSearchStop: 'Stop recording',
    voiceSearchErrMic: 'Please allow microphone access to use voice search.',
    voiceSearchErrEmpty: 'No clear speech detected. Please try again.',
    whereAreYouGoing: 'Where to?',
    whereAreYouGoingTitle: 'Open Google Maps — Where are you going?',
    postalAddressLabel: 'Full postal address *',
    postalAddressPlaceholder: 'e.g. 12 Republic Street, 78130 Les Mureaux',
    errPostalAddressRequired: 'Please enter your full postal address (min. 3 characters).',
    legalWarningText:
      '⚠️ Strict rules and legal warning: It is strictly forbidden to publish any violent, illegal, immoral, gambling-related, dangerous, or harmful content affecting the safety and protection of minors. Any falsification of data, fraudulent use of a SIRET number, impersonation of a company/administration, or distribution of illicit content will result in immediate account deletion and expose the author to legal prosecution.',
    acceptCharterLabel: 'I accept the safety charter and certify the accuracy of my information.',
    errAcceptCharter: 'Please accept the safety charter and certify your information before continuing.',
    reportButton: 'Report',
    reportModalTitle: 'Report this post',
    reportModalSubtitle: 'Help keep this local space safe and compliant with the law.',
    reportReasonLabel: 'Reason for report *',
    reportReasonIllegalViolence: 'Illegal, violent, immoral, or gambling content',
    reportReasonFraudSiret: 'Fraud, fake SIRET number, or impersonation',
    reportReasonMinorProtection: 'Risk to safety or protection of minors',
    reportReasonOther: 'Other policy violation',
    reportDetailsLabel: 'Details (optional)',
    reportDetailsPlaceholder: 'Briefly explain the issue...',
    reportSubmit: 'Submit report',
    reportSubmitting: 'Submitting...',
    reportSubmitted: 'Thank you — your report has been recorded.',
    reportSignInRequired: 'Please sign in with Google to submit a report.',
    postDomainLabel: 'Domain',
    postDomainHint: 'Choose...',
    postDomainNone: 'None',
    dailyQuotaRemaining: 'Personal: {n}/2 posts left today',
    dailyQuotaReachedTitle: 'Daily limit reached (2/2)',
    dailyQuotaReachedBody:
      'Personal accounts can publish up to 2 posts per day. Come back tomorrow or post as a Business (SIRET).',
    adminCodeLabel: 'Official Administration Code (14 digits) *',
    adminCodePlaceholder: '14 digits (e.g. 01234567890123)',
    adminCodeValidBadge: 'Valid code (14 digits)',
    errAdminCodeInvalid:
      'Please enter a valid official administration code (exact 14 digits).',
    verifiedAdminCodeBadge: 'Admin Code',
    remindersButton: 'Reminders',
    remindersTitle: 'Appointments & Reminders',
    remindersPlaceholder: 'Type or dictate an appointment...',
    remindersDateTimeLabel: 'Date & time (optional)',
    remindersAddButton: 'Add',
    remindersEmpty: 'No saved reminders yet.',
    remindersSignInHint: 'Sign in with Google to save typed or voice reminders.',
    remindersSpeakLabel: 'Listen to reminder',
    remindersDeleteLabel: 'Delete',
    remindersMarkDoneLabel: 'Mark done',
    remindersDuePrefix: 'Reminder:',
    remindersSavedToast: 'Reminder saved.',
    remindersAdvanceNoticeLabel: 'Alert & Ring Time (before appointment)',
    remindersAdvanceExact: 'At exact appointment time (0 min)',
    remindersAdvance15m: '15 minutes before appointment',
    remindersAdvance30m: '30 minutes before (half an hour)',
    remindersAdvance1h: '1 hour before appointment',
    remindersAdvance2h: '2 hours before appointment',
    remindersAdvance1d: '1 day before (24 hours)',
    remindersTestAlarmBtn: 'Test phone ringtone',
    remindersAlarmActiveTitle: '⏰ Upcoming Appointment Now!',
    remindersStopAlarmBtn: 'Stop Ringing',
    remindersSnooze5mBtn: 'Snooze 5 min',
    remindersEnableNotifBtn: 'Enable phone ring & notifications',
    remindersNotifEnabledBadge: 'Phone ring & notifications active ✓',
    remindersBadgeAdvanceNotice: 'Advance alert:',
    remindersAddToCalendarBtn: 'Add to phone calendar & alarm (rings when closed)',
    remindersGoogleCalendarBtn: 'Add to Google Calendar',
    remindersCalendarExportToast: 'Appointment exported with phone alarm sound.',
    cityAdminsButton: 'City offices',
    cityAdminsTitle: 'City administrations & addresses',
    cityAdminsFilterPlaceholder: 'Filter (city hall, police...)',
    cityAdminsLoading: 'Loading city offices...',
    cityAdminsEmpty: 'No city administrations found for this city.',
    cityAdminsSelectCity: 'Select a specific city to view its offices and addresses.',
    cityAdminsDirections: 'Directions',
    electricityGasPrice: 'Electricity & Gas Rates',
    internetPrice: 'Internet & Fiber Plans',
    fuelPrice: 'Fuel Prices (Gasoline/Diesel)',
    toggleLocationVertical: 'Select France / Vertical Menu',
    emergencyButton: 'Emergency',
    emergencyTitle: 'Emergency Numbers',
    emergencySubtitle: 'Tap a number to call immediately.',
    emergencyCallNow: 'Call',
    helpNumbersTitle: 'Assistance & Repairs',
    helpNumbersSubtitle: 'Electricity, plumbing, locksmith & utility numbers',
    waterElectricEmergency: 'Water & Electric Emergency',
    plumberLocksmith: 'Plumbers & Locksmiths',
    helpPlumbing: 'Emergency Plumbing',
    helpElectricity: 'Electrical Repairs',
    helpWater: 'Water Utility (Leak / Outage)',
    helpGas: 'Gas Emergency & Safety',
    contactButton: 'Contact',
    contactTitle: 'Quick Contact (Phone / Email)',
    contactPhoneTab: 'Phone',
    contactEmailTab: 'Email',
    contactPhonePlaceholder: 'Paste or type phone number...',
    contactEmailPlaceholder: 'Paste or type email address...',
    contactPaste: 'Paste',
    contactSendEmail: 'Send email',
    contactAppEmailHint: 'App email:',
    restoreAllBoxes: 'Restore',
    hideBoxLabel: 'Delete box',
    reelHeaderButton: 'Reels',
    reelHeaderTitle: 'Reels — Short local video strips',
    actionAddReel: 'Reel / Video',
    reelUrlLabel: 'Real local video file (.mp4, .webm, .mov — no YouTube/TikTok)',
    reelUrlPlaceholder: 'https://example.com/my-local-video.mp4',
    reelInvalidUrl: 'Only direct HTTPS video files (.mp4, .webm, .mov, .m4v, .ogg) recorded locally are allowed. YouTube, TikTok, Instagram, and Facebook links are forbidden.',
    reelStripTitle: 'Local Reels',
    reelPublishButton: '+ Post a Reel',
    reelWatchExternal: 'Watch Reel',
    reelPrev: 'Previous',
    reelNext: 'Next',
    reelEmptyHint: 'No Reels posted yet. Be the first to share a short local video!',
    videoSlotLabel: 'Video',
    videoSlotTitle: 'Local Videos & Reels',
    residenceCountryLabel: 'Country of residence *',
    residenceRegionLabel: 'Region / Province of residence *',
    residenceCityLabel: 'City of residence *',
    errResidenceCityRequired: 'Please select your exact country, region, and city of residence.',
    publishResidentOnlyTitle: 'Publishing restricted to local residents',
    publishResidentOnlyBody: 'Only residents living in {city} or the administration controlling the region ({region}) can publish on this page. Your registered city is: {residence}.',
    publishSelectCityBody: 'Please select a specific city to publish on (or switch to your home city: {residence}).',
    goToMyCityButton: 'Go to my city ({residence})',
    regionAdminAllowedBadge: 'Region-controlling administration ({region}) — Publishing allowed',
    securitySystemTitle: 'Integrated Certified Security System',
    securityRequirementsHeader: 'Mandatory Security & Identity Verification',
    securityRequirementsDesc: 'The security system strictly requires: First & Last name, Email, Address, Phone number, SIM card number, Phone presence & pairing code, and Internet line pairing code.',
    firstNameLabel: 'First Name *',
    lastNameLabel: 'Last Name ( النسب ) *',
    simCardNumberLabel: 'SIM Card Number (ICCID) *',
    simCardNumberPlaceholder: 'E.g.: 8933... (SIM card ID or chip number)',
    phoneVerifyCodeLabel: 'Phone Pairing Code (Tied to Phone Line) *',
    phoneVerifyCodePlaceholder: 'E.g.: 749215',
    sendPhoneCodeButton: 'Request phone code',
    verifyPhoneCodeButton: 'Verify phone pairing',
    deviceVerifiedBadge: 'Active phone present & paired to line',
    netLineCodeLabel: 'Internet Line Code (Tied to Network Line) *',
    netLineCodePlaceholder: 'E.g.: FIBER-NET-7801 (Fiber/ADSL/4G line code)',
    verifyNetLineButton: 'Verify Internet line',
    netLineVerifiedBadge: 'Internet line paired & verified',
    phoneCodeSentToast: 'Phone pairing code: {code}. Enter it to certify phone presence.',
    netLinePairedToast: 'Internet line verified and paired successfully.',
    errFirstNameRequired: 'Please enter your first name.',
    errLastNameRequired: 'Please enter your last name.',
    errSimCardRequired: 'Please enter a valid SIM card number (min. 6 characters).',
    errPhoneCodeRequired: 'Please enter and verify the phone pairing code.',
    errNetLineRequired: 'Please enter and verify your Internet line code.',
    likeReaction: 'Like',
    loveReaction: 'Heart',
    sadReaction: 'Sad',
    scaredReaction: 'Scared',
    freeReadCityNotice: 'Open reading for all — Publishing is exclusive to residents of this city.',
    activityLogTab: 'Activity Log',
    profileTab: 'Profile & Security',
    myPostsCount: 'My Posts',
    myReactionsCount: 'My Reactions',
    myRemindersCount: 'My Reminders',
    noUserPostsYet: 'You haven\'t published any posts yet.',
    activitySummaryTitle: 'Account Activity Summary',
    securityLogTitle: 'Security & Pairing Log',
    recentPostsTitle: 'My Published Posts History',
    servicesButton: 'Services',
    servicesDrawerTitle: 'City Services',
    servicesDrawerSubtitle: 'All daily essential services in one place',
    servicesSearchPlaceholder: 'Search services (delivery, taxi, hotel, admin, grocery...)',
    servicesSecMobility: 'Mobility, Transport & Delivery',
    servicesSecShopping: 'Food, Groceries & Shopping',
    servicesSecPublic: 'Public Administrations & Emergencies',
    servicesSecStay: 'Lodging & Discoveries',
    servicesSecTech: 'AI & Useful Tools',
    servicesDeliveryTitle: 'Home Delivery',
    servicesDeliveryDesc: 'Glovo, Uber Eats, Deliveroo & express local couriers',
    servicesVtcTitle: 'Taxis & VTC Ride-Hailing',
    servicesVtcDesc: 'Uber, Bolt, Heetch, Careem & local city taxi stands',
    servicesHotelsTitle: 'Hotels & Accommodations',
    servicesHotelsDesc: 'Booking.com, Airbnb and local stays in the city',
    servicesAdminsTitle: 'Public Administrations',
    servicesAdminsDesc: 'City Hall, CAF, Prefecture, Police & civic offices',
    servicesRestaurantsTitle: 'Restaurants & Cafés',
    servicesRestaurantsDesc: 'Local gastronomy, daily menus and city terraces',
    servicesGroceriesTitle: 'Neighborhood Groceries',
    servicesGroceriesDesc: 'Local food stores, fruit markets & corner shops',
    servicesSupermarketsTitle: 'Supermarkets & Deals',
    servicesSupermarketsDesc: 'Flyers, catalogs and hypermarkets in the area',
    servicesEmergencyTitle: 'Emergency & Urgent Aid',
    servicesEmergencyDesc: 'Ambulance, Firefighters, Police & vital hotlines',
    servicesCraftsmenTitle: 'Urgent Repairs & Craftsmen',
    servicesCraftsmenDesc: 'Electricians, plumbers, locksmiths & certified pros',
    servicesEnergyTitle: 'Energy & Internet Rates',
    servicesEnergyDesc: 'Electricity, gas, water, mobile & home broadband bills',
    servicesGeminiTitle: 'Google Gemini AI Assistant',
    servicesGeminiDesc: 'Ask questions and get instant local intelligence',
    servicesMapsTitle: 'Where are you going? (Google Maps)',
    servicesMapsDesc: 'GPS directions, transit routing and real-time traffic',
    servicesReelsTitle: 'Local Reels & Short Videos',
    servicesReelsDesc: 'Short immersive video highlights and news from the city',
    servicesContactTitle: 'Contact & Support',
    servicesContactDesc: 'Direct phone and email platform assistance',
    servicesClose: 'Close',
    repeatCountBadge: 'Repeated {count} times',
    repeatCountSingle: 'Unique',
    viewDuplicateSources: 'View {count} repeated reports',
    hideDuplicateSources: 'Hide repeated reports',
    reportedByOthers: 'Also reported by other residents:',
    hideCategories: 'Hide categories',
    showCategories: 'Show categories',
  },
};
