'use client';

// ============================================================
// FICHIER  : src/app/fournisseur/actes/page.tsx
// ROUTE    : /fournisseur/actes
// RÔLE     : Bons de commande signés et notifiés au fournisseur
//            connecté (y compris ceux annulés ensuite).
// API      : GET /api/v1/fournisseurs/moi/actes
// ============================================================

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/gbe/AppShell';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { APP_ROUTES, FOURNISSEUR_ENDPOINTS } from '@/constants/auth';
import { STATUT_ACTE, TYPE_ACTE } from '@/lib/gbe/statuts';
import { C, Card, CardHeader, Btn, th, td, EmptyState, Loading, IconBtn } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { StatusPill, useApi, LoadError, Pagination, rowHover } from '@/components/gbe/widgets';
import { dateHeure, fcfa } from '@/lib/depense/format';
import type { ActeJuridique, Page } from '@/types/gbe';

export default function MesActesPage() {
  const router = useRouter();
  const session = useSession('FOURNISSEUR');
  const [page, setPage] = useState(0);
  const loader = useCallback(() => api.get<Page<ActeJuridique>>(FOURNISSEUR_ENDPOINTS.MES_ACTES({ page, size: 15, sort: 'dateNotification,desc' })), [page]);
  const { data, loading, error, reload } = useApi(session ? loader : null, [session, loader]);

  return (
    <AppShell espace="FOURNISSEUR" session={session} active="actes" count={data?.totalElements}
      title="Mes bons de commande" subtitle="Actes signés et notifiés par l'administration : l'exécution peut commencer"
      notifHref={APP_ROUTES.FRS_NOTIFICATIONS}>
      <Card>
        <CardHeader title="Actes notifiés" accent={C.green} subtitle={data ? `${data.totalElements} acte(s)` : 'Chargement…'} />
        {loading && !data ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : !data || data.content.length === 0 ? (
          <EmptyState title="Aucun bon de commande pour le moment" text="Lorsqu'une de vos offres est retenue, visée par le CF puis signée, le bon de commande apparaît ici."
            action={<Btn variant="outline" icon={<Icon.Send size={14} />} href={APP_ROUTES.FRS_SOUMISSIONS}>Mes soumissions</Btn>} />
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['N° de l\'acte', 'Objet', 'Administration', 'Montant TTC', 'Net à payer', 'Notifié le', 'Statut', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {data.content.map(a => (
                    <tr key={a.id} {...rowHover} onClick={() => router.push(APP_ROUTES.FRS_ACTE_DETAIL(a.id))} style={{ borderTop: '1px solid #F0F2F5', cursor: 'pointer' }}>
                      <td style={td}><code style={{ fontWeight: 700, color: C.navy }}>{a.numero}</code><p style={{ fontSize: '.7rem', color: C.muted }}>{TYPE_ACTE[a.type]?.court}</p></td>
                      <td style={{ ...td, maxWidth: 280 }}><p style={{ fontWeight: 600, color: C.navy }}>{a.objet}</p></td>
                      <td style={{ ...td, fontSize: '.78rem' }}>{a.structureEmettriceLibelle ?? '—'}</td>
                      <td style={{ ...td, fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>{fcfa(a.montantTTC)}</td>
                      <td style={{ ...td, fontFamily: 'monospace', whiteSpace: 'nowrap', color: C.green }}>{fcfa(a.montantNetAPayer)}</td>
                      <td style={{ ...td, fontSize: '.78rem', whiteSpace: 'nowrap' }}>{dateHeure(a.dateNotification)}</td>
                      <td style={td}><StatusPill s={STATUT_ACTE[a.statut]} small /></td>
                      <td style={td} onClick={e => e.stopPropagation()}><IconBtn title="Ouvrir" href={APP_ROUTES.FRS_ACTE_DETAIL(a.id)}><Icon.Eye size={13} /></IconBtn></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} onChange={setPage} />
          </>
        )}
      </Card>
    </AppShell>
  );
}
