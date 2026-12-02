// ============================================================
// FICHIER  : src/components/depense/config.tsx
// RÔLE     : Configuration UI du module Dépense :
//            libellés / couleurs des statuts, étapes de la
//            frise, acteurs (couleur, menu, routes).
// ============================================================

import React from 'react';
import type { ActeurDepense, StatutDossier } from '@/types/depense';
import { Icon } from './icons';

export interface StatutCfg { label: string; court: string; color: string; bg: string; border: string; dot: string; description: string }

export const STATUT_DOSSIER: Record<StatutDossier, StatutCfg> = {
  BROUILLON:                  { label: 'Brouillon',                court: 'Brouillon',     color: '#4A5568', bg: '#F0F2F5', border: '#D1D8E0', dot: '#8E9BAA', description: 'Expression créée par l\'ordonnateur' },
  PUBLIEE:                    { label: 'Publiée',                  court: 'Publiée',       color: '#1E40AF', bg: '#EFF6FF', border: '#BFDBFE', dot: '#3B82F6', description: 'Consultation ouverte aux prestataires' },
  EN_EVALUATION:              { label: 'En évaluation',            court: 'Évaluation',    color: '#5B21B6', bg: '#F5F3FF', border: '#DDD6FE', dot: '#8B5CF6', description: 'Clôture des soumissions & scoring IA' },
  ATTRIBUEE:                  { label: 'Attribuée',                court: 'Attribuée',     color: '#0E7490', bg: '#ECFEFF', border: '#A5F3FC', dot: '#06B6D4', description: 'Soumission retenue & projet d\'acte' },
  CONTROLE_PREALABLE_CF:      { label: 'Contrôle préalable CF',    court: 'Contrôle CF',   color: '#92400E', bg: '#FFFBEB', border: '#FCD34D', dot: '#D97706', description: 'Examen quitus & réservation des crédits' },
  VISE_CF:                    { label: 'Visé CF',                  court: 'Visé CF',       color: '#166534', bg: '#F0FDF4', border: '#BBF7D0', dot: '#22C55E', description: 'Visa favorable du CF accordé' },
  SIGNE_ENGAGE:               { label: 'Signé — engagé',           court: 'Engagé',        color: '#14532D', bg: '#ECFDF5', border: '#86EFAC', dot: '#16A34A', description: 'Signature ordonnateur, acte officiel émis' },
  EN_COURS_LIVRAISON:         { label: 'En cours de livraison',    court: 'Livraison',     color: '#1D4ED8', bg: '#EFF6FF', border: '#BFDBFE', dot: '#2563EB', description: 'Notification prestataire & exécution' },
  RECEPTIONNE_MATIERE:        { label: 'Réceptionné (matière)',    court: 'Réceptionné',   color: '#6B21A8', bg: '#FAF5FF', border: '#E9D5FF', dot: '#A855F7', description: 'PV de réception du comptable matières' },
  FACTURE_LIQUIDEE:           { label: 'Facture liquidée',         court: 'Liquidée',      color: '#9A3412', bg: '#FFF7ED', border: '#FED7AA', dot: '#EA580C', description: 'Dépôt facture & liquidation ordonnateur' },
  ORDONNANCE_TRANSMIS_TRESOR: { label: 'Ordonnancé — au Trésor',   court: 'Au Trésor',     color: '#0F766E', bg: '#F0FDFA', border: '#99F6E4', dot: '#14B8A6', description: 'Mandatement & visa d\'ordonnancement' },
  PAYE_SOLDE:                 { label: 'Payé — soldé',             court: 'Payé',          color: '#FFFFFF', bg: '#007A3D', border: '#007A3D', dot: '#FCD116', description: 'Virement bancaire du Trésor sur RIB' },
  SANS_SUITE_ANNULE:          { label: 'Sans suite / annulé',      court: 'Sans suite',    color: '#991B1B', bg: '#FEF2F2', border: '#FECACA', dot: '#EF4444', description: 'Clôture sans engagement financier' },
};

/** Ordre des étapes nominales (frise) */
export const ETAPES: StatutDossier[] = [
  'BROUILLON', 'PUBLIEE', 'EN_EVALUATION', 'ATTRIBUEE', 'CONTROLE_PREALABLE_CF', 'VISE_CF',
  'SIGNE_ENGAGE', 'EN_COURS_LIVRAISON', 'RECEPTIONNE_MATIERE', 'FACTURE_LIQUIDEE',
  'ORDONNANCE_TRANSMIS_TRESOR', 'PAYE_SOLDE',
];

/** Phases (pour regroupements / KPIs) */
export const PHASES: { key: string; label: string; statuts: StatutDossier[]; color: string }[] = [
  { key: 'besoin',     label: 'Expression du besoin', statuts: ['BROUILLON', 'PUBLIEE', 'EN_EVALUATION'], color: '#3B82F6' },
  { key: 'engagement', label: 'Engagement juridique', statuts: ['ATTRIBUEE', 'CONTROLE_PREALABLE_CF', 'VISE_CF', 'SIGNE_ENGAGE'], color: '#D97706' },
  { key: 'execution',  label: 'Exécution & réception', statuts: ['EN_COURS_LIVRAISON', 'RECEPTIONNE_MATIERE'], color: '#7C3AED' },
  { key: 'paiement',   label: 'Liquidation & paiement', statuts: ['FACTURE_LIQUIDEE', 'ORDONNANCE_TRANSMIS_TRESOR', 'PAYE_SOLDE'], color: '#007A3D' },
];

export interface MenuItem { label: string; href: string; icon: React.ReactNode }

export interface ActeurCfg {
  label:   string;
  sousTitre: string;
  color:   string;
  base:    string;
  dashboard: string;
  menu:    MenuItem[];
  mission: string;
  icon:    React.ReactNode;
}

export const ACTEURS: Record<ActeurDepense, ActeurCfg> = {
  ORDONNATEUR: {
    label: 'Ordonnateur', sousTitre: 'Service émetteur', color: '#007A3D', base: '/ordonnateur',
    dashboard: '/ordonnateur/execution',
    icon: <Icon.Pen size={22} />,
    mission: 'Exprimer les besoins, évaluer les offres, préparer et signer les actes, liquider la dépense et émettre l\'ordonnancement.',
    menu: [
      { label: 'Tableau de bord',          href: '/ordonnateur/depenses',            icon: <Icon.Home /> },
      { label: 'Expressions de besoin',    href: '/ordonnateur/besoins',             icon: <Icon.Clipboard /> },
      { label: 'Actes juridiques',         href: '/ordonnateur/actes',               icon: <Icon.File /> },
      { label: 'Liquidation & mandats',    href: '/ordonnateur/liquidations',        icon: <Icon.Wallet /> },
      { label: 'Lignes budgétaires',       href: '/ordonnateur/lignes-budgetaires',  icon: <Icon.Chart /> },
    ],
  },
  FOURNISSEUR: {
    label: 'Fournisseur', sousTitre: 'Prestataire / soumissionnaire', color: '#1D4ED8', base: '/fournisseur',
    dashboard: '/fournisseur/dashboard',
    icon: <Icon.Truck size={22} />,
    mission: 'Consulter les besoins ouverts, soumissionner, exécuter les commandes et introduire les demandes de paiement.',
    menu: [
      { label: 'Tableau de bord',     href: '/fournisseur/dashboard',    icon: <Icon.Home /> },
      { label: 'Besoins ouverts',     href: '/fournisseur/besoins',      icon: <Icon.Megaphone /> },
      { label: 'Mes soumissions',     href: '/fournisseur/soumissions',  icon: <Icon.Send /> },
      { label: 'Mes commandes',       href: '/fournisseur/commandes',    icon: <Icon.Package /> },
      { label: 'Profil & RIB',        href: '/fournisseur/profil',       icon: <Icon.Bank /> },
    ],
  },
  COMPTABLE_MATIERE: {
    label: 'Comptable matières', sousTitre: 'Réception', color: '#7C3AED', base: '/comptable-matiere',
    dashboard: '/comptable-matiere/dashboard',
    icon: <Icon.Box size={22} />,
    mission: 'Vérifier les besoins et classer les matières, constater les livraisons et dresser les procès-verbaux de réception.',
    menu: [
      { label: 'Tableau de bord',       href: '/comptable-matiere/dashboard',  icon: <Icon.Home /> },
      { label: 'Besoins à vérifier',    href: '/comptable-matiere/besoins',    icon: <Icon.Clipboard /> },
      { label: 'Réceptions & PV',       href: '/comptable-matiere/receptions', icon: <Icon.Package /> },
      { label: 'Référentiel matières',  href: '/comptable-matiere/matieres',   icon: <Icon.List /> },
    ],
  },
  CONTROLEUR_FINANCIER: {
    label: 'Contrôleur financier', sousTitre: 'Visa préalable & contrôle budgétaire', color: '#D97706', base: '/controleur-financier',
    dashboard: '/controleur-financier/ordonnancements',
    icon: <Icon.Shield size={22} />,
    mission: 'Donner le quitus de classement, réserver les crédits, viser les actes et les ordonnancements, transmettre au Trésor.',
    menu: [
      { label: 'Tableau de bord',     href: '/controleur-financier/depenses',            icon: <Icon.Home /> },
      { label: 'Actes à viser',       href: '/controleur-financier/actes',               icon: <Icon.Stamp /> },
      { label: 'Ordonnancements',     href: '/controleur-financier/ordonnancements',     icon: <Icon.File /> },
      { label: 'Lignes budgétaires',  href: '/controleur-financier/lignes-budgetaires',  icon: <Icon.Chart /> },
      { label: 'Fiche d\'accréditation', href: '/controleur-financier/accreditation',    icon: <Icon.Badge /> },
    ],
  },
  COMPTABLE_PUBLIC: {
    label: 'Comptable public', sousTitre: 'Trésorier-Payeur Général', color: '#0F766E', base: '/comptable-public',
    dashboard: '/comptable-public/dashboard',
    icon: <Icon.Bank size={22} />,
    mission: 'Prendre en charge les mandats après contrôle de régularité et exécuter les virements bancaires.',
    menu: [
      { label: 'Tableau de bord',     href: '/comptable-public/dashboard', icon: <Icon.Home /> },
      { label: 'Mandats à traiter',   href: '/comptable-public/mandats',   icon: <Icon.Inbox /> },
      { label: 'Paiements effectués', href: '/comptable-public/paiements', icon: <Icon.Check /> },
    ],
  },
};

/**
 * Statuts couverts par le mode démonstration : la phase
 * d'exécution, en aval de la notification de l'acte (le reste
 * du circuit est servi par le back-end).
 */
export const STATUTS_EXECUTION: StatutDossier[] = [
  'EN_COURS_LIVRAISON', 'RECEPTIONNE_MATIERE', 'FACTURE_LIQUIDEE', 'ORDONNANCE_TRANSMIS_TRESOR', 'PAYE_SOLDE',
];

/** Route du détail d'un dossier (démo) selon l'acteur */
export function routeDossier(acteur: ActeurDepense, id: string): string {
  switch (acteur) {
    case 'ORDONNATEUR':          return `/ordonnateur/execution/${id}`;
    case 'FOURNISSEUR':          return `/fournisseur/dossiers/${id}`;
    case 'COMPTABLE_MATIERE':    return `/comptable-matiere/dossiers/${id}`;
    case 'CONTROLEUR_FINANCIER': return `/controleur-financier/dossiers/${id}`;
    case 'COMPTABLE_PUBLIC':     return `/comptable-public/mandats/${id}`;
  }
}
