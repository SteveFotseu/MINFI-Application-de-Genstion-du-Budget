'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/besoins/[id]/modifier/page.tsx
// ROUTE    : /ordonnateur/besoins/{id}/modifier
// RÔLE     : Modifier un besoin (PUT /besoins/{id}) — possible
//            en BROUILLON, ou PUBLIEE sans offre et avant la
//            date limite.
// ============================================================

import React, { useCallback } from 'react';
import { useParams } from 'next/navigation';
import AppShell from '@/components/gbe/AppShell';
import BesoinForm from '@/components/gbe/BesoinForm';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS } from '@/constants/auth';
import { Loading, Alert, Btn } from '@/components/depense/ui';
import { useApi, LoadError } from '@/components/gbe/widgets';
import type { ExpressionBesoin } from '@/types/gbe';

export default function ModifierBesoinPage() {
  const { id } = useParams<{ id: string }>();
  const session = useSession('ORDONNATEUR');
  const loader = useCallback(() => api.get<ExpressionBesoin>(DEPENSE_ENDPOINTS.BESOIN(id)), [id]);
  const { data: b, loading, error, reload } = useApi(session ? loader : null, [session, loader]);

  const modifiable = b && (b.statut === 'BROUILLON' || b.statut === 'PUBLIEE');

  return (
    <AppShell espace="ORDONNATEUR" session={session} active="besoins"
      title={b ? `Modifier ${b.reference}` : 'Modifier le besoin'}
      subtitle={b?.objet}
      back={{ href: APP_ROUTES.ORD_BESOIN_DETAIL(id), label: 'Retour au dossier' }}
      notifHref={APP_ROUTES.ORD_NOTIFICATIONS}>
      {loading && !b ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : b && session && (
        modifiable
          ? <BesoinForm session={session} existant={b} />
          : <Alert type="warning" title="Ce besoin n'est plus modifiable">
              Seuls les brouillons, ou les besoins publiés sans offre et avant la date limite, peuvent être modifiés.
              <div style={{ marginTop: 10 }}><Btn small variant="outline" href={APP_ROUTES.ORD_BESOIN_DETAIL(id)}>Retour au dossier</Btn></div>
            </Alert>
      )}
    </AppShell>
  );
}
