'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/besoins/page.tsx
// ROUTE    : /ordonnateur/besoins
// RÔLE     : Expressions de besoin du périmètre de l'ordonnateur
//            (UC01) avec filtres par statut et pagination.
// API      : GET /api/v1/besoins?statut=&page=&size=&sort=
// ============================================================

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/gbe/AppShell';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS } from '@/constants/auth';
import { STATUT_BESOIN } from '@/lib/gbe/statuts';
import { C, Card, CardHeader, Btn, KpiGrid, th, td, EmptyState, Loading, IconBtn } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { StatusPill, useApi, LoadError, Pagination, FilterChips, SearchBox, Echeance, rowHover } from '@/components/gbe/widgets';
import { dateCourte } from '@/lib/depense/format';
import type { ExpressionBesoin, Page, StatutBesoin } from '@/types/gbe';

const STATUTS: StatutBesoin[] = ['BROUILLON', 'PUBLIEE', 'EN_EVALUATION', 'ATTRIBUEE', 'ANNULEE', 'INFRUCTUEUSE'];

export default function BesoinsPage() {
  const router = useRouter();
  const session = useSession('ORDONNATEUR');
  const [statut, setStatut] = useState<StatutBesoin | ''>('');
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [compteurs, setCompteurs] = useState<Partial<Record<StatutBesoin | 'ALL', number>>>({});

  const loader = useCallback(
    () => api.get<Page<ExpressionBesoin>>(DEPENSE_ENDPOINTS.BESOINS({ statut, page, size: 15, sort: 'reference,desc' })),
    [statut, page],
  );
  const { data, loading, error, reload } = useApi(session ? loader : null, [session, loader]);

  // Compteurs par statut (une requête légère par statut)
  useEffect(() => {
    if (!session) return;
    let alive = true;
    Promise.all([
      api.get<Page<ExpressionBesoin>>(DEPENSE_ENDPOINTS.BESOINS({ size: 1 })).then(r => ['ALL', r.totalElements] as const),
      ...STATUTS.map(s => api.get<Page<ExpressionBesoin>>(DEPENSE_ENDPOINTS.BESOINS({ statut: s, size: 1 })).then(r => [s, r.totalElements] as const)),
    ]).then(rs => { if (alive) setCompteurs(Object.fromEntries(rs)); }).catch(() => {});
    return () => { alive = false; };
  }, [session]);

  const q = search.trim().toLowerCase();
  const rows = (data?.content ?? []).filter(b => !q ||
    b.reference.toLowerCase().includes(q) || b.objet.toLowerCase().includes(q) ||
    (b.tacheLibelle ?? '').toLowerCase().includes(q) || (b.natureEconomiqueLibelle ?? '').toLowerCase().includes(q));

  const canCreate = session?.peut('EXPRIMER_BESOIN') ?? false;

  return (
    <AppShell espace="ORDONNATEUR" session={session} active="besoins" count={compteurs.ALL}
      title="Expressions de besoin"
      subtitle="Exprimez vos besoins, publiez-les et suivez les offres des fournisseurs"
      notifHref={APP_ROUTES.ORD_NOTIFICATIONS}
      actions={<>
        <Btn variant="ghost" icon={<Icon.Refresh size={15} />} onClick={reload}>Rafraîchir</Btn>
        {canCreate && <Btn variant="success" icon={<Icon.Plus size={15} />} href={APP_ROUTES.ORD_BESOIN_NOUVEAU}>Nouveau besoin</Btn>}
      </>}>

      <KpiGrid kpis={[
        { label: 'Brouillons',     value: compteurs.BROUILLON ?? '—',     color: '#8E9BAA', icon: <Icon.Edit size={20} />,      description: 'À compléter puis publier' },
        { label: 'Publiés',        value: compteurs.PUBLIEE ?? '—',       color: '#1D4ED8', icon: <Icon.Megaphone size={20} />, description: 'Ouverts aux soumissions' },
        { label: 'En évaluation',  value: compteurs.EN_EVALUATION ?? '—', color: '#7C3AED', icon: <Icon.Sparkles size={20} />,  description: 'Offres à départager' },
        { label: 'Attribués',      value: compteurs.ATTRIBUEE ?? '—',     color: '#007A3D', icon: <Icon.Check size={20} />,     description: 'Acte juridique à préparer' },
      ]} />

      <Card>
        <CardHeader title="Mes expressions de besoin" accent={C.green}
          subtitle={data ? `${data.totalElements} besoin${data.totalElements > 1 ? 's' : ''}${statut ? ` · ${STATUT_BESOIN[statut].label.toLowerCase()}` : ''}` : 'Chargement…'}
          right={<SearchBox value={search} onChange={setSearch} placeholder="Référence, objet, tâche…" width={260} />} />
        <div style={{ padding: '14px 24px', borderBottom: `1px solid ${C.border}` }}>
          <FilterChips<StatutBesoin>
            value={statut}
            onChange={k => { setStatut(k); setPage(0); }}
            options={[
              { key: '', label: 'Tous', count: compteurs.ALL },
              ...STATUTS.map(s => ({ key: s, label: STATUT_BESOIN[s].label, color: STATUT_BESOIN[s].dot, count: compteurs[s] })),
            ]} />
        </div>

        {loading && !data ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState
            title={q ? 'Aucun résultat pour cette recherche' : statut ? `Aucun besoin « ${STATUT_BESOIN[statut].label.toLowerCase()} »` : 'Aucune expression de besoin'}
            text={!q && !statut ? 'Commencez par exprimer votre premier besoin : objet, imputation et lignes de matières.' : undefined}
            action={!q && !statut && canCreate ? <Btn variant="success" icon={<Icon.Plus size={14} />} href={APP_ROUTES.ORD_BESOIN_NOUVEAU}>Exprimer un besoin</Btn> : undefined} />
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['Référence', 'Objet', 'Type de dépense', 'Nature économique', 'Date limite', 'Lignes', 'Statut', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {rows.map(b => (
                    <tr key={b.id} {...rowHover} onClick={() => router.push(APP_ROUTES.ORD_BESOIN_DETAIL(b.id))}
                      style={{ borderTop: '1px solid #F0F2F5', cursor: 'pointer', transition: 'background .15s' }}>
                      <td style={td}>
                        <p style={{ fontFamily: 'monospace', fontWeight: 700, color: C.navy, fontSize: '.84rem' }}>{b.reference}</p>
                        <p style={{ fontSize: '.7rem', color: C.muted, marginTop: 2 }}>{dateCourte(b.dateExpression)}</p>
                      </td>
                      <td style={{ ...td, maxWidth: 320 }}>
                        <p style={{ fontWeight: 600, color: C.navy }}>{b.objet}</p>
                        <p style={{ fontSize: '.72rem', color: C.muted, marginTop: 2 }}>
                          {b.tacheCode && <code style={{ background: '#F0F2F5', padding: '1px 5px', borderRadius: 3, fontSize: '.68rem' }}>{b.tacheCode}</code>} {b.tacheLibelle}
                        </p>
                      </td>
                      <td style={{ ...td, fontSize: '.78rem', color: C.sub }}>{[b.procedureCode, b.procedureLibelle].filter(Boolean).join(' - ') || '—'}</td>
                      <td style={{ ...td, fontSize: '.78rem', color: C.sub, maxWidth: 220 }}>
                        {[b.natureEconomiqueCode, b.natureEconomiqueLibelle].filter(Boolean).join(' - ') || '—'}
                      </td>
                      <td style={{ ...td, fontSize: '.78rem', whiteSpace: 'nowrap' }}>
                        {b.statut === 'PUBLIEE' ? <Echeance iso={b.dateClotureSoumission} /> : dateCourte(b.dateClotureSoumission)}
                      </td>
                      <td style={{ ...td, textAlign: 'center' }}>{b.lignes?.length ?? '—'}</td>
                      <td style={td}><StatusPill s={STATUT_BESOIN[b.statut]} small /></td>
                      <td style={td} onClick={e => e.stopPropagation()}>
                        <IconBtn title="Ouvrir le dossier" href={APP_ROUTES.ORD_BESOIN_DETAIL(b.id)}><Icon.Eye size={13} /></IconBtn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} onChange={setPage} />}
          </>
        )}
      </Card>
    </AppShell>
  );
}
