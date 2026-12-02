'use client';

// ============================================================
// FICHIER  : src/app/fournisseur/besoins/page.tsx
// ROUTE    : /fournisseur/besoins
// RÔLE     : Besoins ouverts aux soumissions (UC02), avec
//            repérage des besoins où une offre est déjà déposée.
// API      : GET /public/besoins · GET /soumissions
// ============================================================

import React, { useCallback, useMemo } from 'react';
import AppShell from '@/components/gbe/AppShell';
import BesoinsOuvertsListe from '@/components/gbe/BesoinsOuvertsListe';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS } from '@/constants/auth';
import { useApi } from '@/components/gbe/widgets';
import type { Page, Soumission } from '@/types/gbe';

export default function FournisseurBesoinsPage() {
  const session = useSession('FOURNISSEUR');
  const loader = useCallback(() => api.get<Page<Soumission>>(DEPENSE_ENDPOINTS.SOUMISSIONS({ size: 200 })), []);
  const { data } = useApi(session ? loader : null, [session, loader]);
  const mesOffres = useMemo(() => new Map((data?.content ?? []).map(s => [s.besoinId, s.id])), [data]);

  return (
    <AppShell espace="FOURNISSEUR" session={session} active="besoins"
      title="Besoins ouverts" subtitle="Consultations en cours des administrations — déposez votre offre avant la date limite"
      notifHref={APP_ROUTES.FRS_NOTIFICATIONS}>
      <BesoinsOuvertsListe lienDetail={APP_ROUTES.FRS_BESOIN_DETAIL} mesOffres={mesOffres} />
    </AppShell>
  );
}
