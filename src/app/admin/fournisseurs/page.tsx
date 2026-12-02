'use client';

// ============================================================
// FICHIER  : src/app/admin/fournisseurs/page.tsx
// ROUTE    : /admin/fournisseurs
// RÔLE     : Liste des fournisseurs (compte ROLE_FOURNISSEUR)
//            et de leurs RIB.
// API      : GET /api/v1/admin/fournisseurs
// ============================================================

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/gbe/AdminShell';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { APP_ROUTES, ADMIN_DEPENSE_ENDPOINTS } from '@/constants/auth';
import { C, Card, CardHeader, Btn, th, td, EmptyState, Loading, Pill, IconBtn, KpiGrid } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, SearchBox, rowHover } from '@/components/gbe/widgets';
import type { Fournisseur } from '@/types/gbe';

export default function AdminFournisseursPage() {
  const router = useRouter();
  const session = useSession('ADMIN');
  const [q, setQ] = useState('');
  const loader = useCallback(() => api.get<Fournisseur[]>(ADMIN_DEPENSE_ENDPOINTS.FOURNISSEURS), []);
  const { data, loading, error, reload } = useApi(session ? loader : null, [session, loader]);

  const s = q.trim().toLowerCase();
  const rows = (data ?? []).filter(f => !s || [f.raisonSociale, f.niu, f.email, f.nomRepresentant, f.prenomRepresentant].some(v => (v ?? '').toLowerCase().includes(s)));

  return (
    <AdminShell session={session} active="fournisseurs" title="Fournisseurs" subtitle="Entreprises habilitées à soumissionner et leurs coordonnées bancaires"
      actions={<Btn variant="success" icon={<Icon.Plus size={15} />} href={APP_ROUTES.ADMIN_FOURNISSEUR_CREATE}>Nouveau fournisseur</Btn>}>
      <KpiGrid kpis={[
        { label: 'Fournisseurs', value: data?.length ?? '—', color: C.navy, icon: <Icon.Truck size={20} /> },
        { label: 'Actifs', value: data ? data.filter(f => f.actif !== false).length : '—', color: C.green, icon: <Icon.Check size={20} /> },
        { label: 'Sans RIB', value: data ? data.filter(f => f.ribs.length === 0).length : '—', color: C.red, icon: <Icon.Alert size={20} />, description: 'Ne peuvent pas soumissionner' },
      ]} />
      <Card>
        <CardHeader title="Annuaire des fournisseurs" accent="#0E7490" subtitle={data ? `${rows.length} fournisseur(s)` : 'Chargement…'}
          right={<SearchBox value={q} onChange={setQ} placeholder="Raison sociale, NIU, e-mail…" />} />
        {loading && !data ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState title={s ? 'Aucun résultat' : 'Aucun fournisseur'} text={s ? undefined : 'Créez le premier fournisseur : son compte de connexion est créé en même temps.'}
            action={!s ? <Btn variant="success" icon={<Icon.Plus size={14} />} href={APP_ROUTES.ADMIN_FOURNISSEUR_CREATE}>Créer un fournisseur</Btn> : undefined} />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Raison sociale', 'NIU', 'Représentant', 'Contact', 'RIB', 'Statut', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map(f => (
                  <tr key={f.id} {...rowHover} onClick={() => router.push(APP_ROUTES.ADMIN_FOURNISSEUR_DETAIL(f.id))} style={{ borderTop: '1px solid #F0F2F5', cursor: 'pointer' }}>
                    <td style={td}><p style={{ fontWeight: 700, color: C.navy }}>{f.raisonSociale}</p><p style={{ fontSize: '.7rem', color: C.muted }}>{f.adresse}</p></td>
                    <td style={{ ...td, fontFamily: 'monospace', fontSize: '.8rem' }}>{f.niu}</td>
                    <td style={{ ...td, fontSize: '.82rem' }}>{f.prenomRepresentant} {f.nomRepresentant}</td>
                    <td style={{ ...td, fontSize: '.78rem' }}><p>{f.email}</p><p style={{ color: C.muted }}>{f.telephone}</p></td>
                    <td style={td}><Pill color={f.ribs.length ? C.green : C.red}>{f.ribs.length} RIB</Pill></td>
                    <td style={td}><Pill color={f.actif === false ? C.red : C.green}>{f.actif === false ? 'Inactif' : 'Actif'}</Pill></td>
                    <td style={td} onClick={e => e.stopPropagation()}><IconBtn title="Ouvrir" href={APP_ROUTES.ADMIN_FOURNISSEUR_DETAIL(f.id)}><Icon.Eye size={13} /></IconBtn></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AdminShell>
  );
}
