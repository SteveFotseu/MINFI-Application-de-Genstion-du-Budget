'use client';

// ============================================================
// FICHIER  : src/app/ministre/dashboard/page.tsx
// ROUTE    : /ministre/dashboard
// RÔLE     : Tableau de bord stratégique pour le Ministre.
//            Vision macro sur l'exécution budgétaire.
// ============================================================

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAccessToken, getUserContext } from '@/lib/authService';
import { APP_ROUTES } from '@/constants/auth';
import DashboardLayout from '@/components/DashboardLayout';

const IconHome   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>;
const IconGrid   = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>;
const IconChart  = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>;
const IconTrend  = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23,6 13.5,15.5 8.5,10.5 1,18"/><polyline points="17,6 23,6 23,12"/></svg>;
const IconUsers  = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const IconFile   = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/></svg>;
const IconShield = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;

export default function MinistreDashboardPage() {
  const router = useRouter();
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const token = getAccessToken();
    if (!token) { router.replace(APP_ROUTES.LOGIN); return; }
    const ctx = getUserContext();
    if (!ctx) { router.replace(APP_ROUTES.LOGIN); return; }
    if (ctx.role !== 'MINISTRE') { router.replace(APP_ROUTES.DASHBOARD); return; }
    setUserName(`${ctx.firstName} ${ctx.lastName}`);
  }, [router]);

  const ACCENT = '#C9A227'; // or "autorité ministérielle"

  return (
    <DashboardLayout
      roleLabel="Cabinet du Ministre"
      accentColor={ACCENT}
      userName={userName}
      userSubtitle="Ministre des Finances"
      sidebarItems={[
        { label: 'Tableau de bord', href: APP_ROUTES.MINISTRE_DASHBOARD, icon: <IconHome />, active: true },
        { label: 'Vue d\'ensemble',  href: '#', icon: <IconGrid /> },
        { label: 'Rapports',         href: '#', icon: <IconFile /> },
      ]}
      pageTitle="Tableau de bord ministériel"
      pageSubtitle="Pilotage stratégique de l'exécution budgétaire"
      welcomeMessage={`Monsieur le Ministre, bienvenue 🇨🇲`}
      contextInfo={
        <p>Vue consolidée de l&apos;exécution budgétaire de l&apos;ensemble des sections ministérielles.</p>
      }
      factice="les chiffres de ce tableau de bord ne sont pas reliés au back-end."
      kpis={[
        { label: 'Budget alloué',     value: '—', color: '#0D2B55', icon: <IconChart />, description: 'FCFA · Exercice en cours' },
        { label: 'Engagé',            value: '—', color: '#D97706', icon: <IconTrend />, description: 'Imputations enregistrées' },
        { label: 'Payé',              value: '—', color: '#007A3D', icon: <IconChart />, description: 'Décaissements effectués' },
        { label: 'Taux d\'exécution', value: '—', color: '#C9A227', icon: <IconTrend />, description: 'Réalisé / Alloué' },
      ]}
      quickActions={[
        {
          label: 'Vue d\'ensemble par section',
          description: 'Consulter l\'exécution budgétaire détaillée par section ministérielle et programme.',
          href: '#',
          icon: <IconGrid />,
          color: ACCENT,
          disabled: true,
        },
        {
          label: 'Indicateurs de performance',
          description: 'Suivre les KPIs clés : taux d\'engagement, délais moyens, taux de rejet.',
          href: '#',
          icon: <IconChart />,
          color: '#0D2B55',
          disabled: true,
        },
        {
          label: 'Rapports stratégiques',
          description: 'Générer et consulter les rapports mensuels et trimestriels d\'exécution.',
          href: '#',
          icon: <IconFile />,
          color: '#7C3AED',
          disabled: true,
        },
        {
          label: 'Vue agents & utilisateurs',
          description: 'Consulter les agents et utilisateurs du système GBE.',
          href: APP_ROUTES.ADMIN_DASHBOARD,
          icon: <IconUsers />,
          color: '#1D4ED8',
        },
        {
          label: 'Audit & conformité',
          description: 'Vérifier la conformité aux textes : Loi 2018/012 et Décret 2019/3187/PM.',
          href: '#',
          icon: <IconShield />,
          color: '#CE1126',
          disabled: true,
        },
      ]}
    />
  );
}