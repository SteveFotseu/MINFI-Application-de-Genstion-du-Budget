'use client';

// ============================================================
// FICHIER  : src/app/comptable-matiere/matieres/page.tsx
// ROUTE    : /comptable-matiere/matieres
// RÔLE     : Catalogue officiel des matières (biens et services).
// API      : GET /api/v1/referentiel/matieres
// ============================================================

import React, { useCallback, useState } from 'react';
import AppShell from '@/components/gbe/AppShell';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { REFERENTIEL_ENDPOINTS } from '@/constants/auth';
import { C, Card, CardHeader, th, td, EmptyState, Loading } from '@/components/depense/ui';
import { useApi, LoadError, SearchBox } from '@/components/gbe/widgets';
import type { Matiere } from '@/types/gbe';

export default function CatalogueMatieresPage() {
  const session = useSession('COMPTABLE_MATIERE');
  const [q, setQ] = useState('');
  const loader = useCallback(() => api.get<Matiere[]>(REFERENTIEL_ENDPOINTS.MATIERES), []);
  const { data, loading, error, reload } = useApi(session ? loader : null, [session, loader]);
  const s = q.trim().toLowerCase();
  const rows = (data ?? []).filter(m => !s || m.libelle.toLowerCase().includes(s) || m.reference.toLowerCase().includes(s))
    .sort((a, b) => a.reference.localeCompare(b.reference));

  return (
    <AppShell espace="COMPTABLE_MATIERE" session={session} active="matieres" count={data?.length}
      title="Catalogue des matières" subtitle="Référentiel officiel utilisé dans les expressions de besoin">
      <Card>
        <CardHeader title="Matières" accent="#7C3AED" subtitle={data ? `${rows.length} / ${data.length} matière(s)` : 'Chargement…'}
          right={<SearchBox value={q} onChange={setQ} placeholder="Référence ou libellé…" />} />
        {loading && !data ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState title={s ? 'Aucune matière trouvée' : 'Catalogue vide'} text={s ? undefined : 'Les matières sont ajoutées par l\'administrateur.'} />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Référence', 'Libellé'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map(m => (
                  <tr key={m.id} style={{ borderTop: '1px solid #F0F2F5' }}>
                    <td style={{ ...td, fontFamily: 'monospace', width: 200 }}>{m.reference}</td>
                    <td style={{ ...td, fontWeight: 600, color: C.navy }}>{m.libelle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AppShell>
  );
}
