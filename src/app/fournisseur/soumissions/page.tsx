'use client';

// ============================================================
// FICHIER  : src/app/fournisseur/soumissions/page.tsx
// ROUTE    : /fournisseur/soumissions
// RÔLE     : Offres du fournisseur connecté et leur statut.
// API      : GET /api/v1/soumissions?page=&size=&sort=
// ============================================================

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/gbe/AppShell';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS } from '@/constants/auth';
import { STATUT_SOUMISSION } from '@/lib/gbe/statuts';
import { C, Card, CardHeader, Btn, th, td, EmptyState, Loading, IconBtn } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { StatusPill, useApi, LoadError, Pagination, Echeance, rowHover } from '@/components/gbe/widgets';
import { dateHeure, fcfa } from '@/lib/depense/format';
import type { Page, Soumission } from '@/types/gbe';
import { estEchu } from '@/lib/gbe/temps';

export default function MesSoumissionsPage() {
  const router = useRouter();
  const session = useSession('FOURNISSEUR');
  const [page, setPage] = useState(0);
  const loader = useCallback(() => api.get<Page<Soumission>>(DEPENSE_ENDPOINTS.SOUMISSIONS({ page, size: 15, sort: 'dateSoumission,desc' })), [page]);
  const { data, loading, error, reload } = useApi(session ? loader : null, [session, loader]);

  return (
    <AppShell espace="FOURNISSEUR" session={session} active="soumissions" count={data?.totalElements}
      title="Mes soumissions" subtitle="Vos offres, leurs récépissés et la décision de l'administration"
      notifHref={APP_ROUTES.FRS_NOTIFICATIONS}
      actions={<Btn variant="success" icon={<Icon.Megaphone size={15} />} href={APP_ROUTES.FRS_BESOINS}>Besoins ouverts</Btn>}>
      <Card>
        <CardHeader title="Offres déposées" accent="#0E7490" subtitle={data ? `${data.totalElements} offre(s)` : 'Chargement…'} />
        {loading && !data ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : !data || data.content.length === 0 ? (
          <EmptyState title="Aucune offre déposée" text="Parcourez les besoins ouverts et déposez votre première offre."
            action={<Btn variant="success" icon={<Icon.Megaphone size={14} />} href={APP_ROUTES.FRS_BESOINS}>Voir les besoins ouverts</Btn>} />
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['N° d\'offre', 'Besoin', 'Déposée le', 'Montant TTC', 'Délai', 'Date limite', 'Statut', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {data.content.map(s => {
                    const ouvert = !!s.dateClotureSoumission && !estEchu(s.dateClotureSoumission);
                    return (
                      <tr key={s.id} {...rowHover} onClick={() => router.push(APP_ROUTES.FRS_SOUMISSION(s.id))} style={{ borderTop: '1px solid #F0F2F5', cursor: 'pointer' }}>
                        <td style={td}><code style={{ fontWeight: 700, color: C.navy }}>{s.numero}</code></td>
                        <td style={{ ...td, maxWidth: 300 }}>
                          <p style={{ fontWeight: 600, color: C.navy }}>{s.besoinObjet}</p>
                          <p style={{ fontSize: '.7rem', color: C.muted }}>{s.besoinReference}</p>
                        </td>
                        <td style={{ ...td, fontSize: '.78rem', whiteSpace: 'nowrap' }}>{dateHeure(s.dateSoumission)}</td>
                        <td style={{ ...td, fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>{fcfa(s.montantProposeTTC)}</td>
                        <td style={{ ...td, whiteSpace: 'nowrap' }}>{s.delaiProposeJours} j</td>
                        <td style={{ ...td, fontSize: '.76rem', whiteSpace: 'nowrap' }}>{ouvert ? <Echeance iso={s.dateClotureSoumission} /> : <span style={{ color: C.muted }}>Clôturée</span>}</td>
                        <td style={td}><StatusPill s={STATUT_SOUMISSION[s.statut]} small /></td>
                        <td style={td} onClick={e => e.stopPropagation()}><IconBtn title="Ouvrir" href={APP_ROUTES.FRS_SOUMISSION(s.id)}><Icon.Eye size={13} /></IconBtn></td>
                      </tr>
                    );
                  })}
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
