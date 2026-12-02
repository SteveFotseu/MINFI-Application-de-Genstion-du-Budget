'use client';

// ============================================================
// FICHIER  : src/app/comptable/dashboard/page.tsx
// ROUTE    : /comptable/dashboard
// RÔLE     : Tableau de bord pour le Comptable.
//            Vue d'ensemble des imputations à liquider et payer.
// ============================================================

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAccessToken, getUserContext } from '@/lib/authService';
import { APP_ROUTES } from '@/constants/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { sidebarItems } from '@/components/gbe/nav';

const IconWallet  = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"/></svg>;
const IconClock   = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>;
const IconCheck   = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20,6 9,17 4,12"/></svg>;
const IconDollar  = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;
const IconArchive = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="21,8 21,21 3,21 3,8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>;
const IconChart   = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>;

export default function ComptableDashboardPage() {
  const router = useRouter();
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const token = getAccessToken();
    if (!token) { router.replace(APP_ROUTES.LOGIN); return; }
    const ctx = getUserContext();
    if (!ctx) { router.replace(APP_ROUTES.LOGIN); return; }
    if (ctx.role !== 'COMPTABLE') { router.replace(APP_ROUTES.DASHBOARD); return; }
    setUserName(`${ctx.firstName} ${ctx.lastName}`);
  }, [router]);

  const ACCENT = '#1D4ED8'; // bleu "paiement"

  return (
    <DashboardLayout
      roleLabel="Comptable"
      accentColor={ACCENT}
      userName={userName}
      userSubtitle="Comptable"
      sidebarItems={sidebarItems('COMPTABLE', 'dashboard')}
      pageTitle="Tableau de bord"
      pageSubtitle="Suivi des liquidations et paiements"
      welcomeMessage={`Bonjour ${userName.split(' ')[0] || ''} 👋`}
      contextInfo={
        <p>Votre mission : <strong>liquider et payer</strong> les dépenses budgétaires régulièrement engagées et visées par le contrôle financier.</p>
      }
      factice="les chiffres de ce tableau de bord ne sont pas reliés au back-end."
      kpis={[
        { label: 'À liquider',        value: 0, color: '#D97706', icon: <IconClock />,  description: 'Dépenses visées en attente' },
        { label: 'Liquidées',         value: 0, color: '#1D4ED8', icon: <IconCheck />,  description: 'Prêtes pour paiement' },
        { label: 'Payées ce mois',    value: 0, color: '#007A3D', icon: <IconDollar />, description: 'Paiements effectués' },
        { label: 'Montant total payé', value: '—', color: '#0D2B55', icon: <IconDollar />, description: 'FCFA payés ce mois' },
      ]}
      quickActions={[
        {
          label: 'Dépenses à liquider',
          description: 'Accéder à la liste des dépenses visées par le CF, à liquider avant paiement.',
          href: '#',
          icon: <IconWallet />,
          color: ACCENT,
          disabled: true,
        },
        {
          label: 'Effectuer un paiement',
          description: 'Enregistrer le paiement d\'une dépense liquidée (démonstration, données factices).',
          href: '/comptable-public/mandats',
          icon: <IconDollar />,
          color: '#007A3D',
        },
        {
          label: 'Archives & justificatifs',
          description: 'Consulter l\'historique complet des paiements effectués avec leurs pièces.',
          href: '/comptable-public/paiements',
          icon: <IconArchive />,
          color: '#0D2B55',
        },
        {
          label: 'Rapports comptables',
          description: 'Générer les états comptables et statistiques mensuelles.',
          href: '#',
          icon: <IconChart />,
          color: '#7C3AED',
          disabled: true,
        },
      ]}
    />
  );
}