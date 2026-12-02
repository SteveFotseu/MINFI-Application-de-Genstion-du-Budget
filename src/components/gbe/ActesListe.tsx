'use client';

// ============================================================
// FICHIER  : src/components/gbe/ActesListe.tsx
// RÔLE     : Tableau paginé des actes juridiques avec filtres
//            par statut (GET /actes?statut=…). Utilisé par
//            l'Ordonnateur et le Contrôleur financier.
// ============================================================

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { DEPENSE_ENDPOINTS } from '@/constants/auth';
import { STATUT_ACTE, TYPE_ACTE } from '@/lib/gbe/statuts';
import { C, Card, CardHeader, th, td, EmptyState, Loading, IconBtn, KpiGrid, type Kpi } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { StatusPill, useApi, LoadError, Pagination, FilterChips, SearchBox, rowHover } from './widgets';
import { dateCourte, fcfa } from '@/lib/depense/format';
import type { ActeJuridique, Page, StatutActe } from '@/types/gbe';

const STATUTS: StatutActe[] = ['PROJET', 'SOUMIS_CONTROLE', 'VISE_CF', 'SIGNE_ORDONNATEUR', 'NOTIFIE_PRESTATAIRE', 'ANNULE'];

interface Props {
  enabled:     boolean;
  statutInitial?: StatutActe | '';
  lienDetail:  (id: string) => string;
  titre:       string;
  /** Construit les KPI à partir des compteurs par statut */
  kpis?:       (c: Partial<Record<StatutActe | 'ALL', number>>) => Kpi[];
  onCount?:    (n: number) => void;
  vide?:       { titre: string; texte?: string };
}

export default function ActesListe({ enabled, statutInitial = '', lienDetail, titre, kpis, onCount, vide }: Props) {
  const router = useRouter();
  const [statut, setStatut] = useState<StatutActe | ''>(statutInitial);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [compteurs, setCompteurs] = useState<Partial<Record<StatutActe | 'ALL', number>>>({});

  const loader = useCallback(
    () => api.get<Page<ActeJuridique>>(DEPENSE_ENDPOINTS.ACTES({ statut, page, size: 15, sort: 'numero,desc' })),
    [statut, page],
  );
  const { data, loading, error, reload } = useApi(enabled ? loader : null, [enabled, loader]);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    Promise.all([
      api.get<Page<ActeJuridique>>(DEPENSE_ENDPOINTS.ACTES({ size: 1 })).then(r => ['ALL', r.totalElements] as const),
      ...STATUTS.map(s => api.get<Page<ActeJuridique>>(DEPENSE_ENDPOINTS.ACTES({ statut: s, size: 1 })).then(r => [s, r.totalElements] as const)),
    ]).then(rs => {
      if (!alive) return;
      const c = Object.fromEntries(rs) as Partial<Record<StatutActe | 'ALL', number>>;
      setCompteurs(c);
      onCount?.(statutInitial ? c[statutInitial] ?? 0 : c.ALL ?? 0);
    }).catch(() => {});
    return () => { alive = false; };
  }, [enabled, onCount, statutInitial]);

  const q = search.trim().toLowerCase();
  const rows = (data?.content ?? []).filter(a => !q ||
    a.numero.toLowerCase().includes(q) || a.objet.toLowerCase().includes(q) ||
    (a.fournisseurRaisonSociale ?? '').toLowerCase().includes(q) || (a.besoinReference ?? '').toLowerCase().includes(q));

  return (
    <>
      {kpis && <KpiGrid kpis={kpis(compteurs)} />}
      <Card>
        <CardHeader title={titre} accent={C.navy}
          subtitle={data ? `${data.totalElements} acte${data.totalElements > 1 ? 's' : ''}${statut ? ` · ${STATUT_ACTE[statut].label.toLowerCase()}` : ''}` : 'Chargement…'}
          right={<SearchBox value={search} onChange={setSearch} placeholder="N°, objet, fournisseur…" width={240} />} />
        <div style={{ padding: '14px 24px', borderBottom: `1px solid ${C.border}` }}>
          <FilterChips<StatutActe> value={statut} onChange={k => { setStatut(k); setPage(0); }}
            options={[{ key: '', label: 'Tous', count: compteurs.ALL }, ...STATUTS.map(s => ({ key: s, label: STATUT_ACTE[s].label, color: STATUT_ACTE[s].dot === '#FCD116' ? C.green : STATUT_ACTE[s].dot, count: compteurs[s] }))]} />
        </div>
        {loading && !data ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState title={q ? 'Aucun résultat pour cette recherche' : vide?.titre ?? 'Aucun acte juridique'} text={q ? undefined : vide?.texte} />
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['N° de l\'acte', 'Objet', 'Fournisseur', 'Montant TTC', 'Émis le', 'Statut', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {rows.map(a => (
                    <tr key={a.id} {...rowHover} onClick={() => router.push(lienDetail(a.id))} style={{ borderTop: '1px solid #F0F2F5', cursor: 'pointer' }}>
                      <td style={td}>
                        <p style={{ fontFamily: 'monospace', fontWeight: 700, color: C.navy, fontSize: '.82rem' }}>{a.numero}</p>
                        <p style={{ fontSize: '.7rem', color: C.muted, marginTop: 2 }}>{TYPE_ACTE[a.type]?.court} · {a.besoinReference}</p>
                      </td>
                      <td style={{ ...td, maxWidth: 300 }}><p style={{ fontWeight: 600, color: C.navy }}>{a.objet}</p></td>
                      <td style={{ ...td, fontSize: '.8rem' }}>{a.fournisseurRaisonSociale ?? '—'}</td>
                      <td style={{ ...td, fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>{fcfa(a.montantTTC)}</td>
                      <td style={{ ...td, fontSize: '.78rem', whiteSpace: 'nowrap' }}>{dateCourte(a.dateEmission)}</td>
                      <td style={td}><StatusPill s={STATUT_ACTE[a.statut]} small /></td>
                      <td style={td} onClick={e => e.stopPropagation()}><IconBtn title="Ouvrir" href={lienDetail(a.id)}><Icon.Eye size={13} /></IconBtn></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} onChange={setPage} />}
          </>
        )}
      </Card>
    </>
  );
}
