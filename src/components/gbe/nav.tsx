'use client';

// ============================================================
// FICHIER  : src/components/gbe/nav.tsx
// RÔLE     : Menus latéraux (RoleSidebar) de chaque espace du
//            module Dépense. Une seule définition par rôle pour
//            que toutes les pages d'un espace aient le même menu.
//            L'Ordonnateur garde sa sidebar dédiée
//            (OrdonnateurSidebar).
// ============================================================

import React from 'react';
import { APP_ROUTES } from '@/constants/auth';
import type { RoleSidebarItem } from '@/components/RoleSidebar';
import { Icon } from '@/components/depense/icons';
import type { Espace } from '@/lib/gbe/session';

export interface EspaceCfg {
  roleLabel: string;
  accent:    string;
  items:     { key: string; label: string; href: string; icon: React.ReactNode }[];
}

const Bell = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>;

export const ESPACES: Record<Exclude<Espace, 'ORDONNATEUR' | 'ADMIN'>, EspaceCfg> = {
  CONTROLEUR_FINANCIER: {
    roleLabel: 'Contrôleur Financier',
    accent: '#D97706',
    items: [
      { key: 'dashboard',       label: 'Tableau de bord',     href: APP_ROUTES.CF_DASHBOARD,       icon: <Icon.Home /> },
      { key: 'imputations',     label: 'File d\'attente',      href: APP_ROUTES.CF_IMPUTATIONS,     icon: <Icon.Inbox /> },
      { key: 'actes',           label: 'Actes à viser',        href: APP_ROUTES.CF_ACTES,           icon: <Icon.Stamp /> },
      { key: 'credits',         label: 'Crédits budgétaires',  href: APP_ROUTES.CF_CREDITS,         icon: <Icon.Wallet /> },
      { key: 'ordonnancements', label: 'Ordonnancements',      href: APP_ROUTES.CF_ORDONNANCEMENTS, icon: <Icon.File /> },
      { key: 'mandat',          label: 'Mon mandat',           href: APP_ROUTES.CF_MANDAT,          icon: <Icon.Badge /> },
    ],
  },
  FOURNISSEUR: {
    roleLabel: 'Espace Fournisseur',
    accent: '#0E7490',
    items: [
      { key: 'dashboard',     label: 'Tableau de bord',   href: APP_ROUTES.FRS_DASHBOARD,     icon: <Icon.Home /> },
      { key: 'besoins',       label: 'Besoins ouverts',   href: APP_ROUTES.FRS_BESOINS,       icon: <Icon.Megaphone /> },
      { key: 'soumissions',   label: 'Mes soumissions',   href: APP_ROUTES.FRS_SOUMISSIONS,   icon: <Icon.Send /> },
      { key: 'actes',         label: 'Mes bons de commande', href: APP_ROUTES.FRS_ACTES,      icon: <Icon.File /> },
      { key: 'commandes',     label: 'Livraisons & paiements', href: APP_ROUTES.FRS_COMMANDES, icon: <Icon.Truck /> },
      { key: 'notifications', label: 'Notifications',     href: APP_ROUTES.FRS_NOTIFICATIONS, icon: <Bell /> },
      { key: 'profil',        label: 'Profil & RIB',      href: APP_ROUTES.FRS_PROFIL,        icon: <Icon.Bank /> },
    ],
  },
  COMPTABLE_MATIERE: {
    roleLabel: 'Comptable matières',
    accent: '#7C3AED',
    items: [
      { key: 'dashboard',  label: 'Tableau de bord',      href: APP_ROUTES.CM_DASHBOARD,         icon: <Icon.Home /> },
      { key: 'receptions', label: 'Réceptions & PV',      href: '/comptable-matiere/receptions', icon: <Icon.Package /> },
      { key: 'matieres',   label: 'Catalogue des matières', href: '/comptable-matiere/matieres', icon: <Icon.List /> },
    ],
  },
  COMPTABLE: {
    roleLabel: 'Comptable',
    accent: '#1D4ED8',
    items: [
      { key: 'dashboard', label: 'Tableau de bord',     href: APP_ROUTES.COMPTABLE_DASHBOARD, icon: <Icon.Home /> },
      { key: 'mandats',   label: 'Mandats à payer',     href: '/comptable-public/mandats',    icon: <Icon.Inbox /> },
      { key: 'paiements', label: 'Paiements effectués', href: '/comptable-public/paiements',  icon: <Icon.Check /> },
    ],
  },
};

/** Items prêts pour <RoleSidebar items={...} /> */
export function sidebarItems(espace: keyof typeof ESPACES, active: string, count?: number): RoleSidebarItem[] {
  return ESPACES[espace].items.map(it => ({
    label: it.label, href: it.href, icon: it.icon,
    active: it.key === active,
    count: it.key === active ? count : undefined,
  }));
}
