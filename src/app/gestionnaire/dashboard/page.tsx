'use client';

// ============================================================
// FICHIER  : src/app/gestionnaire/dashboard/page.tsx
// ROUTE    : /gestionnaire/dashboard
// RÔLE     : Tableau de bord pour le Gestionnaire.
//            Aide à la préparation des imputations pour les ordonnateurs.
// ============================================================

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAccessToken, getUserContext } from '@/lib/authService';
import { APP_ROUTES } from '@/constants/auth';
import DashboardLayout from '@/components/DashboardLayout';

const IconHome   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>;
const IconList   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
const IconBook   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>;
const IconClock  = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>;
const IconEdit   = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const IconCheck  = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20,6 9,17 4,12"/></svg>;
const IconSearch = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;

export default function GestionnaireDashboardPage() {
  const router = useRouter();
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const token = getAccessToken();
    if (!token) { router.replace(APP_ROUTES.LOGIN); return; }
    const ctx = getUserContext();
    if (!ctx) { router.replace(APP_ROUTES.LOGIN); return; }
    if (ctx.role !== 'GESTIONNAIRE') { router.replace(APP_ROUTES.DASHBOARD); return; }
    setUserName(`${ctx.firstName} ${ctx.lastName}`);
  }, [router]);

  const ACCENT = '#7C3AED'; // violet "support / préparation"

  return (
    <DashboardLayout
      roleLabel="Gestionnaire"
      accentColor={ACCENT}
      userName={userName}
      userSubtitle="Gestionnaire de crédits"
      sidebarItems={[
        { label: 'Tableau de bord',     href: APP_ROUTES.GESTIONNAIRE_DASHBOARD, icon: <IconHome />,  active: true },
        { label: 'Préparations',        href: '#',                                icon: <IconList /> },
        { label: 'Nomenclature',        href: '#',                                icon: <IconBook /> },
      ]}
      pageTitle="Tableau de bord"
      pageSubtitle="Préparation et suivi des imputations"
      welcomeMessage={`Bonjour ${userName.split(' ')[0] || ''} 👋`}
      contextInfo={
        <p>Votre mission : <strong>préparer les imputations budgétaires</strong> et assister les ordonnateurs dans le respect de la nomenclature budgétaire de l&apos;État.</p>
      }
      factice="les chiffres de ce tableau de bord ne sont pas reliés au back-end."
      kpis={[
        { label: 'Brouillons',          value: 0, color: '#8E9BAA', icon: <IconEdit />,  description: 'En cours de préparation' },
        { label: 'Soumis ce mois',      value: 0, color: '#D97706', icon: <IconClock />, description: 'Transmis aux ordonnateurs' },
        { label: 'Validés ce mois',     value: 0, color: '#007A3D', icon: <IconCheck />, description: 'Approuvés par l\'ordonnateur' },
        { label: 'Codes consultés',     value: 0, color: '#7C3AED', icon: <IconBook />,  description: 'Recherches nomenclature' },
      ]}
      quickActions={[
        {
          label: 'Préparer une imputation',
          description: 'Démarrer la préparation d\'une nouvelle imputation budgétaire avant transmission.',
          href: '#',
          icon: <IconEdit />,
          color: ACCENT,
          disabled: true,
        },
        {
          label: 'Mes préparations en cours',
          description: 'Consulter les imputations en cours de préparation et leur statut.',
          href: '#',
          icon: <IconList />,
          color: '#0D2B55',
          disabled: true,
        },
        {
          label: 'Consulter la nomenclature',
          description: 'Parcourir la nomenclature budgétaire de l\'État (NBE) : sections, programmes, articles.',
          href: '#',
          icon: <IconBook />,
          color: '#1D4ED8',
          disabled: true,
        },
        {
          label: 'Rechercher un code',
          description: 'Rechercher un code d\'imputation budgétaire dans la nomenclature.',
          href: '#',
          icon: <IconSearch />,
          color: '#007A3D',
          disabled: true,
        },
      ]}
    />
  );
}