// ============================================================
// FICHIER  : src/lib/creditHelpers.ts
// RÔLE     : Helpers partagés par les pages du module Crédits.
// ============================================================

// ─── TYPES ───────────────────────────────────────────────────
export interface Exercice {
  id:           string;
  annee:        number;
  codeExercice: number;
  libelleFr:    string | null;
  libelleEn:    string | null;
  actif:        boolean;
}

export interface Section {
  id:           string;
  codeSection:  string;
  sigle:        string;
  libelleFr:    string;
  libelleEn:    string;
}

export interface Programme {
  id:              string;
  code:            string;
  libelleFr:       string;
  libelleEn:       string;
  sectionId:       string;
  sectionLibelle:  string;
}

export interface Action {
  id:               string;
  codeAction:       string;
  libelleFr:        string;
  libelleEn:        string;
  programmeId:      string;
  programmeLibelle: string;
}

export interface Chapitre {
  id:           string;
  codeComplet:  string;
  codeChap:     string;
  libelleFr:    string;
  libelleEn:    string;
  sectionId:    string;
}

export type CreditStatut = 'CANTONNE' | 'ACTIF' | 'ANNULE' | string;

export interface Credit {
  id:                          string;
  codeImputation:              string;
  exerciceId:                  string;
  exerciceAnnee:               number;
  sectionId:                   string;
  sectionLibelle:              string;
  sectionCode:                 string;
  programmeId:                 string;
  programmeLibelle:            string;
  programmeCode:               string;
  actionId:                    string;
  actionLibelle:               string;
  chapitreId:                  string;
  chapitreLibelle:             string;
  chapitreTutelleId?:          string;
  chapitreTutelleLibelle?:     string;
  montantAE:                   number;
  montantAEConsomme:           number;
  montantAEDisponible:         number;
  montantCP:                   number;
  montantCPConsomme:           number;
  montantCPDisponible:         number;
  statut:                      CreditStatut;
  creditParentId:              string | null;
  creditParentCodeImputation:  string | null;
  createdDate:                 string;
}

export interface CreateCreditPayload {
  exerciceId:      string;
  sectionId:       string;
  programmeId:     string;
  actionId:        string;
  chapitreId:      string;
  montantAE:       number;
  montantCP:       number;
  creditParentId?: string | null;
}

// ─── FORMATAGE FCFA ──────────────────────────────────────────
/**
 * Formate un nombre en FCFA avec séparateurs d'espace (convention française).
 * Ex : 1000000 → "1 000 000 FCFA"
 */
export function formatFCFA(amount: number | string | null | undefined, withUnit = true): string {
  if (amount === null || amount === undefined || amount === '') return withUnit ? '0 FCFA' : '0';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return withUnit ? '0 FCFA' : '0';
  const formatted = new Intl.NumberFormat('fr-FR').format(num);
  return withUnit ? `${formatted} FCFA` : formatted;
}

/**
 * Parse une saisie utilisateur ("1 000 000" ou "1000000") en nombre.
 */
export function parseFCFA(input: string): number {
  if (!input) return 0;
  const cleaned = input.replace(/[\s\u00A0]/g, '').replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

// ─── COULEURS DES STATUTS ────────────────────────────────────
export const STATUT_COLORS: Record<string, { bg: string; color: string; border: string; label: string }> = {
  CANTONNE: { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE', label: 'Cantonné' },
  ACTIF:    { bg: '#F0FDF4', color: '#166534', border: '#BBF7D0', label: 'Actif' },
  DISPONIBLE: { bg: '#F0FDF4', color: '#166534', border: '#BBF7D0', label: 'Disponible' },
  SUSPENDU:   { bg: '#FFFBEB', color: '#92400E', border: '#FCD34D', label: 'Suspendu' },
  ANNULE:   { bg: '#FEF2F2', color: '#991B1B', border: '#FECACA', label: 'Annulé' },
};

export function getStatutConfig(statut: string) {
  return STATUT_COLORS[statut] ?? { bg: '#F0F2F5', color: '#4A5568', border: '#D1D8E0', label: statut };
}

// ─── CONSTRUCTION DU CODE D'IMPUTATION (aperçu côté front) ───
/**
 * Construit un aperçu indicatif du code d'imputation à partir des segments
 * sélectionnés. Le vrai code est généré côté backend.
 */
/**
 * Code court d'une action (1 caractère) : le back-end envoie un code long
 * dont les 5 premiers caractères sont retirés (ex. « 60233 2 » → « 2 »).
 * Affichage uniquement : la valeur stockée reste celle du back-end.
 */
export function codeActionCourt(code?: string | null): string {
  if (!code) return '';
  const court = code.slice(5).trim();
  return court || code.trim(); // code déjà court : affiché tel quel, sans le tronquer
}

/** Libellé d'un exercice : code d'abord (ex. « 60 — 2026 »), l'année en complément. */
export function libelleExercice(ex?: { codeExercice?: number | string | null; annee?: number | string | null } | null): string {
  if (!ex) return '—';
  if (ex.codeExercice != null && ex.codeExercice !== '') return ex.annee != null ? `${ex.codeExercice} - ${ex.annee}` : String(ex.codeExercice);
  return ex.annee != null ? String(ex.annee) : '—';
}

/**
 * Aperçu du code d'imputation d'une ligne budgétaire.
 * Le premier segment est le CODE de l'exercice (ex. 60 pour 2026), jamais l'année.
 */
export function buildImputationPreview(parts: {
  codeExercice?:   number | string;
  sectionCode?:    string;
  programmeCode?:  string;
  actionCode?:     string;
  chapitreCode?:   string;
  natureCode?:     string;
}): string {
  const segments = [
    parts.codeExercice?.toString() ?? '__',
    parts.sectionCode    ?? '__',
    parts.programmeCode  ?? '______',
    parts.actionCode     ?? '________',
    parts.chapitreCode   ?? '__',
    parts.natureCode     ?? '______',
  ];
  return segments.join(' · ');
}