// ============================================================
// FICHIER  : src/lib/api.ts
// RÔLE     : Client HTTP unique vers le back-end GBE (via le
//            proxy Next /api/proxy/... qui contourne CORS).
//
//   - ajoute automatiquement le jeton Bearer ;
//   - traduit les erreurs métier ({ code, message,
//     validationsErros }) en messages lisibles en français ;
//   - session expirée (401) → retour à la page de connexion.
//
// USAGE :
//   const besoins = await api.get<Page<ExpressionBesoin>>(DEPENSE_ENDPOINTS.BESOINS());
//   await api.patch(DEPENSE_ENDPOINTS.BESOIN_PUBLIER(id));
// ============================================================

import { getAccessToken, clearTokens, getRefreshToken, saveAccessToken, saveRefreshToken } from '@/lib/authService';
import { APP_ROUTES, AUTH_REFRESH_ENDPOINT } from '@/constants/auth';

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Codes d'erreur métier du back-end → message français clair */
const MESSAGES: Record<string, string> = {
  TRANSITION_STATUT_INVALIDE:          'Cette action n\'est pas possible dans l\'état actuel du dossier.',
  BESOIN_NON_MODIFIABLE:               'Ce besoin ne peut plus être modifié (offre déjà reçue ou date limite atteinte).',
  BESOIN_CLOTURE_PREMATUREE:           'Le serveur refuse la clôture avant la date limite des soumissions (règle du back-end). La clôture anticipée doit être autorisée côté serveur.',
  BESOIN_NON_ATTRIBUE:                 'Le besoin doit d\'abord être attribué à une offre.',
  SOUMISSION_NON_MODIFIABLE:           'La date limite est atteinte : votre offre ne peut plus être modifiée.',
  SOUMISSION_DEJA_DEPOSEE:             'Vous avez déjà déposé une offre sur ce besoin. Modifiez-la depuis « Mes soumissions ».',
  ACTE_NON_MODIFIABLE:                 'L\'acte n\'est plus un projet : il ne peut plus être modifié.',
  ACTE_DEJA_CREE:                      'Un acte juridique existe déjà pour ce besoin.',
  FORME_ACTE_INELIGIBLE:               'Cette forme d\'acte est inférieure à celle exigée par le montant.',
  FORME_ACTE_REQUISE_NON_DISPONIBLE:   'Le montant (≥ 5 000 000 FCFA) exige une lettre-commande ou un marché, forme pas encore disponible.',
  FORME_ACTE_NON_DISPONIBLE:           'Seul le bon de commande administratif (BCA) est disponible pour l\'instant.',
  CREDIT_IMPUTATION_INTROUVABLE:       'Aucune ligne de crédit n\'existe pour l\'imputation de ce besoin : l\'acte ne peut pas être soumis au CF.',
  CREDIT_NON_CONSOMMABLE:              'La ligne de crédit est bloquée (cantonnée, suspendue ou annulée).',
  MONTANT_AE_INSUFFISANT:              'Les autorisations d\'engagement disponibles sont insuffisantes.',
  CREDIT_ANNULATION_CREDITS_CONSOMMES: 'Annulation impossible : des AE ou des CP de cette ligne sont déjà consommés.',
  REFRESH_TOKEN_INVALIDE:              'Votre session a expiré. Veuillez vous reconnecter.',
  VISA_MOTIF_OBLIGATOIRE:              'Le motif est obligatoire pour un rejet ou des réserves.',
  RIB_UTILISE:                         'Ce RIB est utilisé par une soumission : il ne peut pas être retiré.',
  MATIERE_UTILISEE:                    'Cette matière est utilisée par une expression de besoin : elle ne peut pas être supprimée.',
  PROGRAMME_ALREADY_EXISTS:            'Ce code de programme existe déjà pour l\'exercice.',
  PROGRAMME_UTILISE:                   'Ce programme est utilisé (actions, crédits, besoins ou mandats) : seuls ses libellés peuvent changer et il ne peut pas être supprimé.',
  PROCEDURE_UTILISEE:                  'Ce type de dépense est utilisé par un besoin : seuls ses libellés et son activité peuvent changer. Désactivez-le au lieu de le supprimer.',
  BAD_CREDENTIALS:                     'E-mail ou mot de passe incorrect.',
  ERR_USER_DISABLED:                   'Ce compte est désactivé.',
  ERR_USER_LOCKED:                     'Ce compte est verrouillé.',
  ERR_CREDENTIALS_EXPIRED:             'Votre mot de passe a expiré.',
  TRI_INVALIDE:                        'Critère de tri non autorisé.',
  NOTIFICATION_NOT_FOUND:              'Notification introuvable.',
  ACTE_NOT_FOUND:                      'Acte introuvable.',
  ACTIVITE_A_DES_TACHES:               'Cette activité a des tâches.',
  ACTION_A_DES_ACTIVITES:              'Cette action a des activités.',
  FOURNISSEUR_LIE_AU_COMPTE:           'Ce compte est rattaché à un fournisseur.',
  ROLE_EXTERNE_SANS_MANDAT:            'Un fournisseur ne peut pas recevoir de mandat.',
};

function messageParDefaut(status: number): string {
  if (status === 400) return 'Données invalides. Vérifiez le formulaire.';
  if (status === 403) return 'Accès refusé : cette action ne fait pas partie de vos permissions ou de votre périmètre.';
  if (status === 404) return 'Élément introuvable.';
  if (status === 409) return 'Conflit : cet élément existe déjà.';
  if (status >= 500) return 'Le serveur a rencontré une erreur. Réessayez dans un instant.';
  return `Erreur HTTP ${status}.`;
}

interface ErrorBody {
  code?: string;
  message?: string;
  validationsErros?: { field?: string; code?: string; message?: string }[];
}

function extraireMessage(status: number, body: ErrorBody | null): { message: string; code?: string } {
  if (!body) return { message: messageParDefaut(status) };
  const code = body.code;
  // 1) Code métier connu
  if (code && MESSAGES[code]) return { message: MESSAGES[code], code };
  // 2) Le message porte lui-même un code (ex. "BESOIN_NON_MODIFIABLE")
  if (body.message && MESSAGES[body.message]) return { message: MESSAGES[body.message], code: body.message };
  // 3) Erreurs de validation champ par champ
  if (body.validationsErros?.length) {
    const lignes = body.validationsErros.map(v => [v.field, v.message ?? v.code].filter(Boolean).join(' : '));
    return { message: `Données invalides — ${lignes.join(' ; ')}`, code };
  }
  // 4) Message brut du serveur
  if (body.message) return { message: body.message, code };
  return { message: messageParDefaut(status), code };
}

let redirectionEnCours = false;

/**
 * Renouvelle le jeton d'accès avec le jeton de rafraîchissement
 * (POST /auth/refresh). Un seul appel à la fois : les requêtes
 * concurrentes attendent le même renouvellement.
 */
let renouvellement: Promise<boolean> | null = null;
function renouvelerJeton(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return Promise.resolve(false);
  if (!renouvellement) {
    renouvellement = fetch(AUTH_REFRESH_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async r => {
        if (!r.ok) return false;
        const d = await r.json().catch(() => null) as { accessToken?: string; refreshToken?: string } | null;
        if (!d?.accessToken) return false;
        saveAccessToken(d.accessToken);
        saveRefreshToken(d.refreshToken);
        return true;
      })
      .catch(() => false)
      .finally(() => { setTimeout(() => { renouvellement = null; }, 0); });
  }
  return renouvellement;
}

async function request<T>(method: string, url: string, body?: unknown, opts: { publique?: boolean; dejaRenouvele?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = getAccessToken();
  if (token && !opts.publique) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError('Impossible de joindre le serveur. Vérifiez votre connexion internet.', 0);
  }

  if (res.status === 204 || res.status === 205) return undefined as T;

  const text = await res.text();
  let data: unknown = null;
  if (text) { try { data = JSON.parse(text); } catch { data = null; } }

  if (!res.ok) {
    // Jeton expiré (401, ou 403 sans corps renvoyé par Spring Security) :
    // on tente un renouvellement silencieux puis on rejoue la requête une fois.
    const jetonRefuse = res.status === 401 || (res.status === 403 && !text);
    if (jetonRefuse && token && !opts.publique && !opts.dejaRenouvele && await renouvelerJeton()) {
      return request<T>(method, url, body, { ...opts, dejaRenouvele: true });
    }
    // Session expirée → reconnexion
    if (res.status === 401 && !opts.publique && typeof window !== 'undefined' && !redirectionEnCours) {
      redirectionEnCours = true;
      clearTokens();
      window.location.href = `${APP_ROUTES.LOGIN}?expired=1`;
    }
    // 403 sans corps = jeton absent/expiré côté Spring Security
    if (res.status === 403 && !text && !token && !opts.publique) {
      throw new ApiError('Votre session a expiré. Veuillez vous reconnecter.', 403);
    }
    const { message, code } = extraireMessage(res.status, data as ErrorBody | null);
    throw new ApiError(message, res.status, code);
  }
  return data as T;
}

export const api = {
  get:    <T>(url: string, opts?: { publique?: boolean }) => request<T>('GET', url, undefined, opts),
  post:   <T>(url: string, body?: unknown) => request<T>('POST', url, body),
  put:    <T>(url: string, body?: unknown) => request<T>('PUT', url, body),
  patch:  <T>(url: string, body?: unknown) => request<T>('PATCH', url, body),
  delete: <T>(url: string) => request<T>('DELETE', url),
};

/** Traduit un code d'erreur du back-end (undefined si inconnu) */
export const messageDuCode = (code?: string): string | undefined => (code ? MESSAGES[code] : undefined);

/** Charge toutes les pages d'une liste paginée (tri et filtres fixés par l'appelant). */
export async function toutesLesPages<T>(url: (page: number) => string): Promise<T[]> {
  const out: T[] = [];
  for (let page = 0; ; page++) {
    const r = await request<{ content: T[]; totalPages: number }>('GET', url(page));
    out.push(...r.content);
    if (page + 1 >= r.totalPages) return out;
  }
}

/** Message d'erreur affichable, quel que soit le type d'exception */
export function errMsg(e: unknown, fallback = 'Une erreur est survenue.'): string {
  return e instanceof Error ? e.message : fallback;
}
