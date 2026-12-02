'use client';

// ============================================================
// FICHIER  : src/app/fournisseur/dashboard/page.tsx
// ROUTE    : /fournisseur/dashboard
// RÔLE     : Tableau de bord du fournisseur (même gabarit que
//            les autres rôles : DashboardLayout).
// API      : GET /fournisseurs/moi · /soumissions · /fournisseurs/moi/actes
//            /public/besoins · /notifications/non-lues/nombre
// ============================================================

import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { sidebarItems } from '@/components/gbe/nav';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS, FOURNISSEUR_ENDPOINTS, NOTIFICATION_ENDPOINTS } from '@/constants/auth';
import { Icon } from '@/components/depense/icons';
import type { ActeJuridique, BesoinOuvert, Fournisseur, Page, Soumission } from '@/types/gbe';

interface Stats { ouverts?: number; offres?: number; retenues?: number; actes?: number; nonLues?: number; raison?: string; ribs?: number }

export default function FournisseurDashboardPage() {
  const session = useSession('FOURNISSEUR');
  const [s, setS] = useState<Stats>({});

  useEffect(() => {
    if (!session) return;
    const safe = <T,>(p: Promise<T>) => p.catch(() => null);
    Promise.all([
      safe(api.get<Fournisseur>(FOURNISSEUR_ENDPOINTS.MOI)),
      safe(api.get<Page<BesoinOuvert>>(DEPENSE_ENDPOINTS.PUBLIC_BESOINS({ size: 1 }), { publique: true })),
      safe(api.get<Page<Soumission>>(DEPENSE_ENDPOINTS.SOUMISSIONS({ size: 200 }))),
      safe(api.get<Page<ActeJuridique>>(FOURNISSEUR_ENDPOINTS.MES_ACTES({ size: 1 }))),
      safe(api.get<{ nonLues: number }>(NOTIFICATION_ENDPOINTS.NON_LUES)),
    ]).then(([f, ouv, sou, act, notif]) => setS({
      raison: f?.raisonSociale, ribs: f?.ribs.length,
      ouverts: ouv?.totalElements, offres: sou?.totalElements,
      retenues: sou?.content.filter(x => x.statut === 'RETENUE').length,
      actes: act?.totalElements, nonLues: notif?.nonLues,
    }));
  }, [session]);

  const v = (n?: number) => (typeof n === 'number' ? n : '—');
  const ACCENT = '#0E7490';

  return (
    <DashboardLayout
      roleLabel="Espace Fournisseur"
      accentColor={ACCENT}
      userName={session?.nom}
      userSubtitle={s.raison ?? 'Fournisseur'}
      sidebarItems={sidebarItems('FOURNISSEUR', 'dashboard')}
      pageTitle="Tableau de bord"
      pageSubtitle="Vos opportunités, vos offres et vos bons de commande"
      welcomeMessage={`Bonjour ${session?.ctx.firstName ?? ''} 👋`}
      contextInfo={
        <p>
          {s.raison ? <>Vous représentez <strong>{s.raison}</strong>. </> : null}
          Consultez les besoins publiés par l&apos;administration, déposez vos offres avant la date limite et suivez vos bons de commande.
          {s.ribs === 0 && <><br /><strong style={{ color: '#CE1126' }}>Aucun RIB enregistré : ajoutez-en un dans « Profil &amp; RIB » avant de soumissionner.</strong></>}
        </p>
      }
      kpis={[
        { label: 'Besoins ouverts',    value: v(s.ouverts),  color: '#1D4ED8', icon: <Icon.Megaphone size={20} />, description: 'Consultations en cours' },
        { label: 'Offres déposées',    value: v(s.offres),   color: ACCENT,    icon: <Icon.Send size={20} />,      description: 'Toutes vos soumissions' },
        { label: 'Offres retenues',    value: v(s.retenues), color: '#007A3D', icon: <Icon.Check size={20} />,     description: 'Attributions obtenues' },
        { label: 'Bons de commande',   value: v(s.actes),    color: '#0D2B55', icon: <Icon.File size={20} />,      description: 'Actes notifiés' },
      ]}
      quickActions={[
        { label: 'Consulter les besoins ouverts', description: 'Trouver une consultation et déposer votre offre.', href: APP_ROUTES.FRS_BESOINS, icon: <Icon.Megaphone size={20} />, color: '#1D4ED8' },
        { label: 'Suivre mes soumissions', description: 'Voir vos offres, vos récépissés et la décision de l\'administration.', href: APP_ROUTES.FRS_SOUMISSIONS, icon: <Icon.Send size={20} />, color: ACCENT },
        { label: 'Mes bons de commande', description: 'Consulter et imprimer les actes qui vous sont notifiés.', href: APP_ROUTES.FRS_ACTES, icon: <Icon.File size={20} />, color: '#007A3D' },
        { label: `Notifications${s.nonLues ? ` (${s.nonLues} non lue${s.nonLues > 1 ? 's' : ''})` : ''}`, description: 'Actes notifiés ou annulés par l\'administration.', href: APP_ROUTES.FRS_NOTIFICATIONS, icon: <Icon.Inbox size={20} />, color: '#CE1126' },
      ]}
    />
  );
}
