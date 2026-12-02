// ============================================================
// FICHIER  : src/lib/gbe/statuts.ts
// RÔLE     : Libellés, couleurs et explications des statuts
//            renvoyés par le back-end (besoin, offre, acte,
//            visa, crédit) — une seule source pour tout l'UI.
// ============================================================

import type { StatutBesoin, StatutSoumission, StatutActe, DecisionVisa, TypeActe, TypeNotification } from '@/types/gbe';

export interface StatutStyle { label: string; color: string; bg: string; border: string; dot: string; aide?: string }

const S = (label: string, color: string, bg: string, border: string, dot: string, aide?: string): StatutStyle =>
  ({ label, color, bg, border, dot, aide });

export const STATUT_BESOIN: Record<StatutBesoin, StatutStyle> = {
  BROUILLON:     S('Brouillon',      '#4A5568', '#F0F2F5', '#D1D8E0', '#8E9BAA', 'Visible par vous seul. Complétez-le puis publiez-le.'),
  PUBLIEE:       S('Publié',         '#1E40AF', '#EFF6FF', '#BFDBFE', '#3B82F6', 'Ouvert aux soumissions des fournisseurs jusqu\'à la date limite.'),
  EN_EVALUATION: S('En évaluation',  '#5B21B6', '#F5F3FF', '#DDD6FE', '#8B5CF6', 'Soumissions closes : comparez les offres et retenez-en une.'),
  ATTRIBUEE:     S('Attribué',       '#0E7490', '#ECFEFF', '#A5F3FC', '#06B6D4', 'Offre retenue : préparez l\'acte juridique.'),
  ANNULEE:       S('Annulé',         '#991B1B', '#FEF2F2', '#FECACA', '#EF4444', 'Besoin publié puis annulé.'),
  INFRUCTUEUSE:  S('Infructueux',    '#9A3412', '#FFF7ED', '#FED7AA', '#EA580C', 'Aucune offre retenue : clôture sans engagement.'),
};

export const STATUT_SOUMISSION: Record<StatutSoumission, StatutStyle> = {
  DEPOSEE:     S('Déposée',      '#1E40AF', '#EFF6FF', '#BFDBFE', '#3B82F6'),
  RECEVABLE:   S('Recevable',    '#0E7490', '#ECFEFF', '#A5F3FC', '#06B6D4'),
  EN_EXAMEN:   S('En examen',    '#5B21B6', '#F5F3FF', '#DDD6FE', '#8B5CF6'),
  RETENUE:     S('Retenue',      '#166534', '#F0FDF4', '#BBF7D0', '#22C55E'),
  NON_RETENUE: S('Non retenue',  '#4A5568', '#F0F2F5', '#D1D8E0', '#8E9BAA'),
  REJETEE:     S('Rejetée',      '#991B1B', '#FEF2F2', '#FECACA', '#EF4444'),
};

export const STATUT_ACTE: Record<StatutActe, StatutStyle> = {
  PROJET:              S('Projet',                 '#4A5568', '#F0F2F5', '#D1D8E0', '#8E9BAA', 'Projet modifiable par l\'ordonnateur, à soumettre au CF.'),
  SOUMIS_CONTROLE:     S('Au contrôle du CF',      '#92400E', '#FFFBEB', '#FCD34D', '#D97706', 'En attente de la décision du Contrôleur financier.'),
  VISE_CF:             S('Visé par le CF',         '#166534', '#F0FDF4', '#BBF7D0', '#22C55E', 'Visa favorable : crédits réservés, l\'ordonnateur peut signer.'),
  SIGNE_ORDONNATEUR:   S('Signé',                  '#14532D', '#ECFDF5', '#86EFAC', '#16A34A', 'Signé par l\'ordonnateur.'),
  NOTIFIE_PRESTATAIRE: S('Notifié au fournisseur', '#FFFFFF', '#007A3D', '#007A3D', '#FCD116', 'Engagement juridique constitué : la livraison peut commencer.'),
  REJETE:              S('Rejeté',                 '#991B1B', '#FEF2F2', '#FECACA', '#EF4444'),
  ANNULE:              S('Annulé',                 '#991B1B', '#FEF2F2', '#FECACA', '#EF4444', 'Acte annulé : les AE réservées ont été libérées.'),
};

export const DECISION_VISA: Record<DecisionVisa, StatutStyle> = {
  FAVORABLE:          S('Visa favorable',          '#166534', '#F0FDF4', '#BBF7D0', '#22C55E', 'Quitus de classement accordé, AE réservées pour le TTC, acte visé.'),
  DEFAVORABLE_REJET:  S('Rejet (défavorable)',     '#991B1B', '#FEF2F2', '#FECACA', '#EF4444', 'L\'acte revient en projet chez l\'ordonnateur pour correction. Rien n\'est réservé.'),
  SUSPENDU_RESERVES:  S('Suspendu avec réserves',  '#92400E', '#FFFBEB', '#FCD34D', '#D97706', 'L\'acte reste au contrôle en attente de compléments.'),
};

export const TYPE_ACTE: Record<TypeActe, { label: string; court: string; seuil: string; disponible: boolean }> = {
  BON_DE_COMMANDE: { label: 'Bon de commande administratif', court: 'BCA',  seuil: 'TTC < 5 000 000 FCFA',  disponible: true },
  LETTRE_COMMANDE: { label: 'Lettre-commande',               court: 'LC',   seuil: 'TTC < 50 000 000 FCFA', disponible: false },
  MARCHE_PUBLIC:   { label: 'Marché public',                 court: 'MP',   seuil: 'TTC ≥ 50 000 000 FCFA', disponible: false },
  CONVENTION_BAIL: { label: 'Convention de bail',            court: 'BAIL', seuil: 'Locations',             disponible: false },
};

/** Seuils de forme d'acte appliqués par le serveur (montant TTC) */
export const SEUIL_BCA = 5_000_000;
export const SEUIL_LC  = 50_000_000;

export function formeMinimale(ttc: number): TypeActe {
  if (ttc < SEUIL_BCA) return 'BON_DE_COMMANDE';
  if (ttc < SEUIL_LC)  return 'LETTRE_COMMANDE';
  return 'MARCHE_PUBLIC';
}

export const TYPE_NOTIFICATION: Record<TypeNotification, { label: string; color: string }> = {
  ACTE_NOTIFIE: { label: 'Acte notifié',     color: '#007A3D' },
  ACTE_ANNULE:  { label: 'Acte annulé',      color: '#CE1126' },
  DECISION_CF:  { label: 'Décision du CF',   color: '#D97706' },
};

/** Étapes du circuit d'un besoin (frise) */
export const ETAPES_BESOIN: { key: string; label: string }[] = [
  { key: 'BROUILLON',     label: 'Expression' },
  { key: 'PUBLIEE',       label: 'Publication' },
  { key: 'EN_EVALUATION', label: 'Évaluation' },
  { key: 'ATTRIBUEE',     label: 'Attribution' },
  { key: 'ACTE',          label: 'Acte juridique' },
  { key: 'VISA',          label: 'Visa CF' },
  { key: 'NOTIFIE',       label: 'Notification' },
];
