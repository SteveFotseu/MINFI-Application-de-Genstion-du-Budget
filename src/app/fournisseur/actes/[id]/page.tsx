'use client';

// ============================================================
// FICHIER  : src/app/fournisseur/actes/[id]/page.tsx
// ROUTE    : /fournisseur/actes/{id}
// RÔLE     : Contenu du bon de commande notifié (sans la ligne
//            de crédit ni la réservation).
// API      : GET /api/v1/fournisseurs/moi/actes/{id}
// ============================================================

import React, { useCallback } from 'react';
import { useParams } from 'next/navigation';
import AppShell from '@/components/gbe/AppShell';
import ActeVue, { ActeEntete } from '@/components/gbe/ActeVue';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { APP_ROUTES, FOURNISSEUR_ENDPOINTS } from '@/constants/auth';
import { Btn, Loading, Alert, Card } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError } from '@/components/gbe/widgets';
import type { ActeJuridique } from '@/types/gbe';

export default function MonActePage() {
  const { id } = useParams<{ id: string }>();
  const session = useSession('FOURNISSEUR');
  const loader = useCallback(() => api.get<ActeJuridique>(FOURNISSEUR_ENDPOINTS.MON_ACTE(id)), [id]);
  const { data: a, loading, error, reload } = useApi(session ? loader : null, [session, loader]);

  return (
    <AppShell espace="FOURNISSEUR" session={session} active="actes"
      title={a ? `Bon de commande ${a.numero}` : 'Bon de commande'} subtitle={a?.objet}
      back={{ href: APP_ROUTES.FRS_ACTES, label: 'Retour à mes bons de commande' }}
      notifHref={APP_ROUTES.FRS_NOTIFICATIONS}
      actions={a && <Btn variant="ghost" icon={<Icon.Printer size={15} />} href={APP_ROUTES.DOC_BCA(a.id)}>Imprimer</Btn>}>
      {loading && !a ? <Loading /> : error ? <Card><LoadError message={error} onRetry={reload} /></Card> : a && (
        <>
          <ActeEntete a={a} />
          {a.statut === 'ANNULE'
            ? <div style={{ marginBottom: 20 }}><Alert type="error" title="Bon de commande annulé">{a.motifAnnulation}</Alert></div>
            : <div style={{ marginBottom: 20 }}><Alert type="success" title="Vous pouvez exécuter la commande">Livrez dans un délai de {a.delaiLivraisonMois ?? '—'} mois. Le paiement sera effectué sur le RIB indiqué après réception et liquidation.</Alert></div>}
          <ActeVue a={a} vueFournisseur />
        </>
      )}
    </AppShell>
  );
}
