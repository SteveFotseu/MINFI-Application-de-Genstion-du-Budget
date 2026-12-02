'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/besoins/nouveau/page.tsx
// ROUTE    : /ordonnateur/besoins/nouveau
// RÔLE     : Exprimer un nouveau besoin (UC01) — POST /besoins
// ============================================================

import React from 'react';
import AppShell from '@/components/gbe/AppShell';
import BesoinForm from '@/components/gbe/BesoinForm';
import { useSession } from '@/lib/gbe/session';
import { APP_ROUTES } from '@/constants/auth';

export default function NouveauBesoinPage() {
  const session = useSession('ORDONNATEUR');
  return (
    <AppShell espace="ORDONNATEUR" session={session} active="besoins"
      title="Exprimer un besoin"
      subtitle="Le besoin est enregistré en brouillon (référence EB-année-n°) ; publiez-le pour ouvrir la consultation"
      back={{ href: APP_ROUTES.ORD_BESOINS, label: 'Retour aux expressions de besoin' }}
      notifHref={APP_ROUTES.ORD_NOTIFICATIONS}>
      {session && <BesoinForm session={session} />}
    </AppShell>
  );
}
