// ============================================================
// FICHIER  : src/constants/auth.ts
// ============================================================

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'https://gbe-8clf.onrender.com';

// ── Auth — via proxy ─────────────────────────────────────────
// Le navigateur n'appelle JAMAIS le back-end directement : un appel
// direct est soumis au CORS, qui n'autorise que certaines adresses
// (localhost:3000…). Sur Vercel, cela donnait « Failed to fetch ».
// Le proxy /api/proxy appelle le back-end de serveur à serveur.
export const AUTH_ENDPOINTS = {
  REGISTER:        '/api/proxy/auth/register',
  LOGIN:           '/api/proxy/auth/login',
  SETUP_MFA:       '/api/proxy/auth/setup-mfa',
  VERIFY_2FA:      '/api/proxy/auth/verify',
  FORGOT_PASSWORD: '/api/proxy/auth/forgot-password',
} as const;

// ── Admin — via proxy ────────────────────────────────────────
export const ADMIN_ENDPOINTS = {
  USERS:       '/api/proxy/admin/users',
  CREATE_USER: '/api/proxy/admin/users',

  USER_BY_ID:      (userId: string) => `/api/proxy/admin/users/${userId}`,
  USER_ACTIVATE:   (userId: string) => `/api/proxy/admin/users/${userId}/activate`,
  USER_DEACTIVATE: (userId: string) => `/api/proxy/admin/users/${userId}/deactivate`,
  USER_DELETE:     (userId: string) => `/api/proxy/admin/users/${userId}`,

  AGENTS:                 '/api/proxy/admin/agents',
  AGENTS_WITHOUT_ACCOUNT: '/api/proxy/admin/agents/without-account',
  CREATE_AGENT:           '/api/proxy/admin/agents',
  AGENT_BY_ID:            (agentId: string) => `/api/proxy/admin/agents/${agentId}`,
  AGENT_ACTIVATE:         (agentId: string) => `/api/proxy/admin/agents/${agentId}/reactivate`,
  AGENT_DEACTIVATE:       (agentId: string) => `/api/proxy/admin/agents/${agentId}/deactivate`,

  ROLES: '/api/proxy/admin/users/roles',
} as const;

// ── Référentiel — via proxy ──────────────────────────────────
export const REFERENTIEL_ENDPOINTS = {
  EXERCICES: '/api/proxy/referentiel/exercices',
  SECTIONS:  '/api/proxy/referentiel/sections',
  PROGRAMMES_BY_SECTION: (sectionId: string) =>
    `/api/proxy/referentiel/sections/${sectionId}/programmes`,
  ACTIONS_BY_PROGRAMME:  (programmeId: string) =>
    `/api/proxy/referentiel/programmes/${programmeId}/actions`,
  CHAPITRES_BY_SECTION:  (sectionId: string) =>
    `/api/proxy/referentiel/sections/${sectionId}/chapitres`,
  // ── Ajouts module Dépense ──
  TACHES_BY_PROGRAMME:   (programmeId: string, exerciceId?: string) =>
    `/api/proxy/referentiel/programmes/${programmeId}/taches${exerciceId ? `?exerciceId=${exerciceId}` : ''}`,
  TACHE:                 (tacheId: string) => `/api/proxy/referentiel/taches/${tacheId}`,
  NATURES_BY_EXERCICE:   (exerciceId: string) =>
    `/api/proxy/referentiel/exercice/${exerciceId}/natures-economiques`,
  NATURES:               '/api/proxy/referentiel/natures-economiques',
  MATIERES:              '/api/proxy/referentiel/matieres',
  TAXES:                 '/api/proxy/referentiel/taxes',
  ACTIONS_BY_PROGRAMME_EXERCICE: (programmeId: string, exerciceId: string) =>
    `/api/proxy/referentiel/exercice/${exerciceId}/programmes/${programmeId}/actions`,
  ACTIVITES_BY_PROGRAMME: (programmeId: string, exerciceId?: string) =>
    `/api/proxy/referentiel/programmes/${programmeId}/activites${exerciceId ? `?exerciceId=${exerciceId}` : ''}`,
  // Types de dépense (procédures) et classification fonctionnelle
  PROCEDURES:            (actives = false) => `/api/proxy/referentiel/procedures-depense${actives ? '?actives=true' : ''}`,
  PROCEDURE:             (id: string) => `/api/proxy/referentiel/procedures-depense/${id}`,
  CLASSES:               '/api/proxy/referentiel/classes-fonctionnelles',
  CLASSE:                (id: string) => `/api/proxy/referentiel/classes-fonctionnelles/${id}`,
  CLASSES_BY_EXERCICE:   (exerciceId: string) => `/api/proxy/referentiel/exercice/${exerciceId}/classes-fonctionnelles`,
} as const;

// ── Mon compte ───────────────────────────────────────────────
export const COMPTE_ENDPOINTS = {
  MOI: '/api/proxy/users/me',
} as const;

// ── Dépense : expressions de besoin, offres, actes, visas ────
const qs = (p: Record<string, string | number | boolean | undefined | null>) => {
  const s = Object.entries(p)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return s ? `?${s}` : '';
};
export type QueryParams = Record<string, string | number | boolean | undefined | null>;

export const DEPENSE_ENDPOINTS = {
  // UC01 — Expressions de besoin (ordonnateur)
  BESOINS:            (p: QueryParams = {}) => `/api/proxy/besoins${qs(p)}`,
  BESOIN:             (id: string) => `/api/proxy/besoins/${id}`,
  BESOIN_PUBLIER:     (id: string) => `/api/proxy/besoins/${id}/publier`,
  BESOIN_CLOTURER:    (id: string) => `/api/proxy/besoins/${id}/cloturer`,
  BESOIN_ANNULER:     (id: string) => `/api/proxy/besoins/${id}/annuler`,
  BESOIN_INFRUCTUEUX: (id: string) => `/api/proxy/besoins/${id}/infructueux`,
  BESOIN_ATTRIBUER:   (id: string) => `/api/proxy/besoins/${id}/attribuer`,
  BESOIN_OFFRES:      (id: string, p: QueryParams = {}) => `/api/proxy/besoins/${id}/soumissions${qs(p)}`,
  BESOIN_OFFRE:       (id: string, soumissionId: string) => `/api/proxy/besoins/${id}/soumissions/${soumissionId}`,

  // UC02 — Besoins ouverts (public, sans compte)
  PUBLIC_BESOINS:     (p: QueryParams = {}) => `/api/proxy/public/besoins${qs(p)}`,
  PUBLIC_BESOIN:      (id: string) => `/api/proxy/public/besoins/${id}`,

  // UC03 — Soumissions du fournisseur connecté
  SOUMISSIONS:        (p: QueryParams = {}) => `/api/proxy/soumissions${qs(p)}`,
  SOUMISSION:         (id: string) => `/api/proxy/soumissions/${id}`,

  // UC04 / UC05 — Actes juridiques
  ACTES:              (p: QueryParams = {}) => `/api/proxy/actes${qs(p)}`,
  ACTE:               (id: string) => `/api/proxy/actes/${id}`,
  ACTE_SOUMETTRE:     (id: string) => `/api/proxy/actes/${id}/soumettre`,
  ACTE_SIGNER:        (id: string) => `/api/proxy/actes/${id}/signer`,
  ACTE_ANNULER:       (id: string) => `/api/proxy/actes/${id}/annuler`,

  // UC06 / UC07 / UC08 — Contrôle du CF
  ACTE_VISAS:         (id: string) => `/api/proxy/actes/${id}/visas`,

  // Crédits (lecture pour rapprochement imputation)
  CREDITS_PROGRAMME:  (programmeId: string) => `/api/proxy/credits/programme/${programmeId}`,
} as const;

// ── Espace fournisseur ───────────────────────────────────────
export const FOURNISSEUR_ENDPOINTS = {
  MOI:        '/api/proxy/fournisseurs/moi',
  MES_ACTES:  (p: QueryParams = {}) => `/api/proxy/fournisseurs/moi/actes${qs(p)}`,
  MON_ACTE:   (id: string) => `/api/proxy/fournisseurs/moi/actes/${id}`,
  MES_RIBS:   '/api/proxy/fournisseurs/moi/ribs',
  MON_RIB:    (ribId: string) => `/api/proxy/fournisseurs/moi/ribs/${ribId}`,
} as const;

// ── Notifications ────────────────────────────────────────────
export const NOTIFICATION_ENDPOINTS = {
  LISTE:        (p: QueryParams = {}) => `/api/proxy/notifications${qs(p)}`,
  NON_LUES:     '/api/proxy/notifications/non-lues/nombre',
  MARQUER_LUE:  (id: string) => `/api/proxy/notifications/${id}/lue`,
  TOUTES_LUES:  '/api/proxy/notifications/lues',
} as const;

// ── Administration : fournisseurs, mandats, référentiel ──────
export const ADMIN_DEPENSE_ENDPOINTS = {
  FOURNISSEURS:     '/api/proxy/admin/fournisseurs',
  FOURNISSEUR:      (id: string) => `/api/proxy/admin/fournisseurs/${id}`,
  FOURNISSEUR_RIBS: (id: string) => `/api/proxy/admin/fournisseurs/${id}/ribs`,
  FOURNISSEUR_RIB:  (id: string, ribId: string) => `/api/proxy/admin/fournisseurs/${id}/ribs/${ribId}`,
  MATIERES:         '/api/proxy/admin/matieres',
  MATIERE:          (id: string) => `/api/proxy/admin/matieres/${id}`,
  TAXE:             (code: string) => `/api/proxy/admin/taxes/${code}`,
  PROCEDURES:       '/api/proxy/admin/procedures-depense',
  PROCEDURE:        (id: string) => `/api/proxy/admin/procedures-depense/${id}`,
  CLASSES:          '/api/proxy/admin/classes-fonctionnelles',
  CLASSE:           (id: string) => `/api/proxy/admin/classes-fonctionnelles/${id}`,
  PROGRAMMES:       '/api/proxy/admin/programmes',
  PROGRAMME:        (id: string) => `/api/proxy/admin/programmes/${id}`,
  MANDATS:          (userId: string) => `/api/proxy/admin/utilisateurs/${userId}/mandats`,
  MANDAT:           (userId: string, mandatId: string) => `/api/proxy/admin/utilisateurs/${userId}/mandats/${mandatId}`,
  MANDAT_ACTIVER:   (userId: string, mandatId: string) => `/api/proxy/admin/utilisateurs/${userId}/mandats/${mandatId}/activer`,
  MANDAT_DESACTIVER:(userId: string, mandatId: string) => `/api/proxy/admin/utilisateurs/${userId}/mandats/${mandatId}/desactiver`,
} as const;

// ── Crédits — via proxy ──────────────────────────────────────
export const CREDIT_ENDPOINTS = {
  CREATE:       '/api/proxy/credits',
  BY_ID:        (creditId: string) => `/api/proxy/credits/${creditId}`,
  BY_EXERCICE:  (exerciceId: string) => `/api/proxy/credits/exercice/${exerciceId}`,
  ANNULER:      (creditId: string) => `/api/proxy/credits/${creditId}/annuler`,
  MODIFIER_AE:  (creditId: string) => `/api/proxy/credits/${creditId}/ae`,
  // ── Ajouts : cycle de vie complet d'une ligne de crédit ──
  MODIFIER_CP:  (creditId: string) => `/api/proxy/credits/${creditId}/cp`,
  CANTONNER:    (creditId: string) => `/api/proxy/credits/${creditId}/cantonner`,
  DECANTONNER:  (creditId: string) => `/api/proxy/credits/${creditId}/decantionner`,
  SUSPENDRE:    (creditId: string) => `/api/proxy/credits/${creditId}/suspendre`,
  DEBLOQUER:    (creditId: string) => `/api/proxy/credits/${creditId}/debloquer`,
} as const;

// ── Authentification : renouvellement du jeton (via proxy) ───
export const AUTH_REFRESH_ENDPOINT = '/api/proxy/auth/refresh';

// ── Administration : arborescence budgétaire ─────────────────
export const ADMIN_ARBO_ENDPOINTS = {
  ACTIONS_PROGRAMME_EXERCICE: (programmeId: string, exerciceId: string) =>
    `/api/proxy/admin/actions/programme/${programmeId}/exercice/${exerciceId}`,
  ACTIONS:           '/api/proxy/admin/actions',
  ACTION:            (id: string) => `/api/proxy/admin/actions/${id}`,
  ACTIVITES_ACTION:  (actionId: string) => `/api/proxy/referentiel/actions/${actionId}/activites`,
  ACTIVITES:         '/api/proxy/admin/activites',
  ACTIVITE:          (id: string) => `/api/proxy/admin/activites/${id}`,
  TACHES_ACTIVITE:   (activiteId: string) => `/api/proxy/referentiel/activites/${activiteId}/taches`,
  TACHES:            '/api/proxy/admin/taches',
  TACHE:             (id: string) => `/api/proxy/admin/taches/${id}`,
} as const;

// ── Imputations — via proxy ──────────────────────────────────
export const IMPUTATION_ENDPOINTS = {
  BASE:      '/api/proxy/imputations',
  BY_ID:     (id: string) => `/api/proxy/imputations/${id}`,
  SOUMETTRE: (id: string) => `/api/proxy/imputations/${id}/soumettre`,
  VALIDER:   (id: string) => `/api/proxy/imputations/${id}/valider`,
  REJETER:   (id: string) => `/api/proxy/imputations/${id}/rejeter`,
} as const;

// ── Routes de navigation ──────────────────────────────────────
export const APP_ROUTES = {
  LOGIN:           '/login',
  REGISTER:        '/register',
  REGISTER_QR:     '/register/qrcode',
  TWO_FACTOR:      '/two-factor',
  FORGOT_PASSWORD: '/forgot-password',
  DASHBOARD:       '/dashboard',

  ADMIN_DASHBOARD:    '/admin/dashboard',
  ADMIN_CREATE_USER:  '/admin/users/create',
  ADMIN_USER_DETAIL:  (userId: string) => `/admin/users/${userId}`,
  ADMIN_EDIT_USER:    (userId: string) => `/admin/users/edit/${userId}`,

  ADMIN_AGENTS:        '/admin/agents',
  ADMIN_CREATE_AGENT:  '/admin/agents/create',
  ADMIN_AGENT_DETAIL:  (agentId: string) => `/admin/agents/${agentId}`,

  MINISTRE_DASHBOARD: '/ministre/dashboard',

  ORD_PRINCIPAL_DASHBOARD: '/ordonnateur/dashboard',
  ORD_IMPUTATIONS:         '/ordonnateur/imputations',
  ORD_IMPUTATION_NOUVELLE: '/ordonnateur/imputations/nouvelle',
  ORD_IMPUTATION_DETAIL:   (id: string) => `/ordonnateur/imputations/${id}`,
  ORD_IMPUTATION_MODIFIER: (id: string) => `/ordonnateur/imputations/${id}/modifier`,

  ORD_CREDITS:         '/ordonnateur/credits',
  ORD_CREATE_CREDIT:   '/ordonnateur/credits/create',
  ORD_CREDIT_DETAIL:   (creditId: string) => `/ordonnateur/credits/${creditId}`,

  CF_DASHBOARD:   '/controleur-financier/dashboard',
  CF_IMPUTATIONS: '/controleur-financier/imputations',

  COMPTABLE_DASHBOARD: '/comptable/dashboard',

  GESTIONNAIRE_DASHBOARD: '/gestionnaire/dashboard',

  // ── Module Dépense (ordonnateur) ──
  ORD_BESOINS:         '/ordonnateur/besoins',
  ORD_BESOIN_NOUVEAU:  '/ordonnateur/besoins/nouveau',
  ORD_BESOIN_DETAIL:   (id: string) => `/ordonnateur/besoins/${id}`,
  ORD_BESOIN_MODIFIER: (id: string) => `/ordonnateur/besoins/${id}/modifier`,
  ORD_ACTES:           '/ordonnateur/actes',
  ORD_ACTE_DETAIL:     (id: string) => `/ordonnateur/actes/${id}`,
  ORD_NOTIFICATIONS:   '/ordonnateur/notifications',
  ORD_EXECUTION:       '/ordonnateur/execution',

  // ── Module Dépense (contrôleur financier) ──
  CF_ACTES:            '/controleur-financier/actes',
  CF_ACTE_DETAIL:      (id: string) => `/controleur-financier/actes/${id}`,
  CF_CREDITS:          '/controleur-financier/credits',
  CF_MANDAT:           '/controleur-financier/accreditation',
  CF_ORDONNANCEMENTS:  '/controleur-financier/ordonnancements',

  // ── Espace fournisseur ──
  FRS_DASHBOARD:       '/fournisseur/dashboard',
  FRS_BESOINS:         '/fournisseur/besoins',
  FRS_BESOIN_DETAIL:   (id: string) => `/fournisseur/besoins/${id}`,
  FRS_SOUMISSIONS:     '/fournisseur/soumissions',
  FRS_SOUMISSION:      (id: string) => `/fournisseur/soumissions/${id}`,
  FRS_ACTES:           '/fournisseur/actes',
  FRS_ACTE_DETAIL:     (id: string) => `/fournisseur/actes/${id}`,
  FRS_PROFIL:          '/fournisseur/profil',
  FRS_NOTIFICATIONS:   '/fournisseur/notifications',
  FRS_COMMANDES:       '/fournisseur/commandes',

  // ── Comptable matières ──
  CM_DASHBOARD:        '/comptable-matiere/dashboard',

  // ── Portail public ──
  PUBLIC_BESOINS:      '/besoins-ouverts',
  PUBLIC_BESOIN:       (id: string) => `/besoins-ouverts/${id}`,

  // ── Documents imprimables ──
  DOC_BCA:             (id: string) => `/documents/bca/${id}`,

  // ── Administration (ajouts) ──
  ADMIN_FOURNISSEURS:       '/admin/fournisseurs',
  ADMIN_FOURNISSEUR_CREATE: '/admin/fournisseurs/create',
  ADMIN_FOURNISSEUR_DETAIL: (id: string) => `/admin/fournisseurs/${id}`,
  ADMIN_REFERENTIEL:        '/admin/referentiel',
  ADMIN_ARBORESCENCE:       '/admin/arborescence',
  ADMIN_TYPES_DEPENSE:      '/admin/types-depense',
  ADMIN_CLASSES:            '/admin/classification-fonctionnelle',
  ADMIN_USER_MANDATS:       (userId: string) => `/admin/users/${userId}/mandats`,
} as const;

export const ROLE_ROUTES: Record<string, string> = {
  'ADMIN':                  '/admin/dashboard',
  'MINISTRE':               '/ministre/dashboard',
  'ORDONNATEUR_PRINCIPAL':  '/ordonnateur/dashboard',
  'ORDONNATEUR_SECONDAIRE': '/ordonnateur/dashboard',
  'ORDONNATEUR_DELEGUE':    '/ordonnateur/dashboard',
  'ORDONNATEUR':            '/ordonnateur/dashboard',
  'CONTROLEUR_FINANCIER':   '/controleur-financier/dashboard',
  'COMPTABLE':              '/comptable/dashboard',
  'GESTIONNAIRE':           '/gestionnaire/dashboard',
  'AGENT':                  '/dashboard',
  'FOURNISSEUR':            '/fournisseur/dashboard',
  'COMPTABLE_MATIERE':      '/comptable-matiere/dashboard',
};

export const TWO_FACTOR_CODE_LENGTH = 6;

// ── Helpers : rôles ordonnateur ──────────────────────────────
/** Vrai si le rôle appartient à la famille "ordonnateur". */
export function isOrdonnateurRole(role?: string): boolean {
  if (!role) return false;
  return role === 'ORDONNATEUR' || role.startsWith('ORDONNATEUR_');
}

/**
 * Vrai si le rôle peut CRÉER/ANNULER/MODIFIER des crédits.
 * 🔄 Inclut maintenant ORDONNATEUR (simple) ET ORDONNATEUR_PRINCIPAL.
 * Les rôles SECONDAIRE / DELEGUE restent en lecture seule.
 */
export function canManageCredits(role?: string): boolean {
  return role === 'ORDONNATEUR' || role === 'ORDONNATEUR_PRINCIPAL';
}