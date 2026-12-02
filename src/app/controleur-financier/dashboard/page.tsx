'use client';

// ============================================================
// FICHIER  : src/app/controleur-financier/dashboard/page.tsx
// ROUTE    : /controleur-financier/dashboard
// RÔLE     : Tableau de bord pour le Contrôleur Financier.
//            Vue d'ensemble des imputations à viser/rejeter.
// ============================================================

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAccessToken, getUserContext } from '@/lib/authService';
import { APP_ROUTES } from '@/constants/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { sidebarItems } from '@/components/gbe/nav';
import { api } from '@/lib/api';
import { DEPENSE_ENDPOINTS } from '@/constants/auth';
import type { ActeJuridique, Page, StatutActe } from '@/types/gbe';

const IconInbox = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22,12 16,12 14,15 10,15 8,12 2,12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>;
const IconClock = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>;
const IconCheck = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20,6 9,17 4,12"/></svg>;
const IconX     = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const IconChart = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>;
const IconShield= () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;

export default function ControleurFinancierDashboardPage() {
  const router = useRouter();
  const [userName, setUserName] = useState('');
  const [nb, setNb] = useState<Partial<Record<StatutActe, number>>>({});
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) { router.replace(APP_ROUTES.LOGIN); return; }
    const ctx = getUserContext();
    if (!ctx) { router.replace(APP_ROUTES.LOGIN); return; }
    if (ctx.role !== 'CONTROLEUR_FINANCIER') { router.replace(APP_ROUTES.DASHBOARD); return; }
    setUserName(`${ctx.firstName} ${ctx.lastName}`);
    (['SOUMIS_CONTROLE', 'VISE_CF', 'NOTIFIE_PRESTATAIRE', 'ANNULE'] as StatutActe[]).forEach(statut =>
      api.get<Page<ActeJuridique>>(DEPENSE_ENDPOINTS.ACTES({ statut, size: 1 }))
        .then(r => setNb(n => ({ ...n, [statut]: r.totalElements }))).catch(() => setErreur(true)));
  }, [router]);

  const ACCENT = '#D97706'; // ambre "vérification / vigilance"

  return (
    <DashboardLayout
      roleLabel="Contrôleur Financier"
      accentColor={ACCENT}
      userName={userName}
      userSubtitle="Contrôleur Financier"
      sidebarItems={sidebarItems('CONTROLEUR_FINANCIER', 'dashboard')}
      pageTitle="Tableau de bord"
      pageSubtitle="Suivi du contrôle financier des actes juridiques"
      welcomeMessage={`Bonjour ${userName.split(' ')[0] || ''} 👋`}
      contextInfo={
        <p>Votre mission : <strong>contrôler la régularité</strong> des engagements de dépense soumis par les ordonnateurs et accorder ou refuser le visa préalable.{erreur && <strong style={{ color: '#CE1126' }}> Certains chiffres n&apos;ont pas pu être chargés.</strong>}</p>
      }
      kpis={[
        { label: 'À traiter',        value: nb.SOUMIS_CONTROLE ?? '—', color: '#D97706', icon: <IconClock />,  description: 'Actes en attente de visa' },
        { label: 'Visés',            value: nb.VISE_CF ?? '—', color: '#007A3D', icon: <IconCheck />,  description: 'Actes visés, à signer par l\'ordonnateur' },
        { label: 'Notifiés',         value: nb.NOTIFIE_PRESTATAIRE ?? '—', color: '#0D2B55', icon: <IconShield />, description: 'Actes signés et notifiés' },
        { label: 'Annulés',          value: nb.ANNULE ?? '—', color: '#CE1126', icon: <IconX />,      description: 'Actes annulés, AE libérées' },
      ]}
      quickActions={[
        {
          label: 'Actes juridiques à viser',
          description: 'Contrôler les actes soumis : quitus de classement, réservation des AE et visa.',
          href: APP_ROUTES.CF_ACTES,
          icon: <IconShield />,
          color: '#007A3D',
        },
        {
          label: 'Crédits budgétaires',
          description: 'Consulter la disponibilité des AE et CP de votre périmètre.',
          href: APP_ROUTES.CF_CREDITS,
          icon: <IconChart />,
          color: '#1D4ED8',
        },
        {
          label: 'Consulter la file d\'attente',
          description: 'Imputations enregistrées dans ce navigateur seulement (données factices).',
          href: APP_ROUTES.CF_IMPUTATIONS,
          icon: <IconInbox />,
          color: ACCENT,
        },
        {
          label: 'Statistiques mensuelles',
          description: 'Visualiser les volumes traités, taux de rejet et indicateurs de performance.',
          href: '#',
          icon: <IconChart />,
          color: '#0D2B55',
          disabled: true,
        },
        {
          label: 'Imputations à risque',
          description: 'Détecter les imputations nécessitant une vigilance particulière.',
          href: '#',
          icon: <IconShield />,
          color: '#CE1126',
          disabled: true,
        },
      ]}
    />
  );
}