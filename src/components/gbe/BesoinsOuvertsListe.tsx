'use client';

// ============================================================
// FICHIER  : src/components/gbe/BesoinsOuvertsListe.tsx
// RÔLE     : Besoins ouverts aux soumissions (UC02), accessibles
//            sans compte. Partagé par le portail public et
//            l'espace fournisseur.
// API      : GET /public/besoins?motCle=&dateLimiteAvant=&page=
// ============================================================

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { DEPENSE_ENDPOINTS } from '@/constants/auth';
import { C, Card, Btn, EmptyState, Loading, Pill } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, Pagination, SearchBox, Echeance } from './widgets';
import { dateCourte } from '@/lib/depense/format';
import type { BesoinOuvert, Page } from '@/types/gbe';

export default function BesoinsOuvertsListe({ lienDetail, mesOffres, cta = 'Consulter et soumissionner' }: {
  lienDetail: (id: string) => string;
  /** besoinId → soumissionId (offres déjà déposées par le fournisseur) */
  mesOffres?: Map<string, string>;
  cta?: string;
}) {
  const [saisie, setSaisie] = useState('');
  const [motCle, setMotCle] = useState('');
  const [page, setPage] = useState(0);

  // Recherche différée (300 ms) pour ne pas appeler l'API à chaque frappe
  useEffect(() => {
    const t = setTimeout(() => { setMotCle(saisie.trim()); setPage(0); }, 300);
    return () => clearTimeout(t);
  }, [saisie]);

  const loader = useCallback(
    () => api.get<Page<BesoinOuvert>>(DEPENSE_ENDPOINTS.PUBLIC_BESOINS({ motCle, page, size: 12, sort: 'dateClotureSoumission,asc' }), { publique: true }),
    [motCle, page],
  );
  const { data, loading, error, reload } = useApi(loader, [loader]);

  return (
    <div>
      <Card style={{ marginBottom: 20 }} padding="16px 20px">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <div>
            <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: C.navy }}>
              {data ? `${data.totalElements} besoin${data.totalElements > 1 ? 's' : ''} ouvert${data.totalElements > 1 ? 's' : ''}` : 'Besoins ouverts'}
            </p>
            <p style={{ fontSize: '.74rem', color: C.muted }}>Classés par date limite la plus proche</p>
          </div>
          <SearchBox value={saisie} onChange={setSaisie} placeholder="Mot-clé : objet, matière, référence…" width={320} />
        </div>
      </Card>

      {loading && !data ? <Card><Loading /></Card> : error ? <Card><LoadError message={error} onRetry={reload} /></Card> : !data || data.content.length === 0 ? (
        <Card><EmptyState title={motCle ? `Aucun besoin ouvert pour « ${motCle} »` : 'Aucun besoin ouvert pour le moment'} text="Les nouvelles consultations publiées par les administrations apparaîtront ici." /></Card>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
            {data.content.map(b => {
              const offre = mesOffres?.get(b.id);
              return (
                <div key={b.id} style={{ background: '#fff', borderRadius: 14, border: `1px solid ${offre ? '#A5F3FC' : C.border}`, boxShadow: '0 2px 12px rgba(0,0,0,.05)', display: 'flex', flexDirection: 'column', overflow: 'hidden', transition: 'box-shadow .15s, transform .15s' }}
                  onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 24px rgba(13,43,85,.12)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,.05)'; e.currentTarget.style.transform = 'none'; }}>
                  <div style={{ height: 4, background: offre ? '#0E7490' : 'linear-gradient(90deg, #007A3D, #CE1126, #FCD116)' }} />
                  <div style={{ padding: 18, flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                      <code style={{ fontSize: '.74rem', fontWeight: 700, color: C.navy }}>{b.reference}</code>
                      {offre ? <Pill color="#0E7490"><Icon.Check size={12} /> Offre déposée</Pill> : <span style={{ fontSize: '.7rem', color: C.muted }}>publié le {dateCourte(b.datePublication)}</span>}
                    </div>
                    <Link href={lienDetail(b.id)} style={{ textDecoration: 'none' }}>
                      <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: C.navy, fontSize: '1rem', lineHeight: 1.35 }}>{b.objet}</p>
                    </Link>
                    <p style={{ fontSize: '.76rem', color: C.sub }}>{b.structureEmettrice ?? b.sectionLibelle}{b.beneficiaire && b.beneficiaire !== b.structureEmettrice ? ` · au profit de ${b.beneficiaire}` : ''}</p>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {b.natureEconomiqueCode && <Pill color={C.amber}>{b.natureEconomiqueCode} - {b.natureEconomiqueLibelle}</Pill>}
                      <Pill color={C.blue}>{b.lignes?.length ?? 0} ligne{(b.lignes?.length ?? 0) > 1 ? 's' : ''}</Pill>
                    </div>
                    <p style={{ fontSize: '.74rem', color: C.muted, lineHeight: 1.5 }}>
                      {(b.lignes ?? []).slice(0, 3).map(l => l.matiereLibelle).join(' · ')}{(b.lignes?.length ?? 0) > 3 ? '…' : ''}
                    </p>
                    <div style={{ marginTop: 'auto', paddingTop: 10, borderTop: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '.74rem', color: C.sub }}>Limite : <Echeance iso={b.dateClotureSoumission} /></span>
                    </div>
                    <Btn full small variant={offre ? 'outline' : 'success'} icon={offre ? <Icon.Eye size={13} /> : <Icon.Send size={13} />} href={lienDetail(b.id)}>
                      {offre ? 'Voir le besoin et mon offre' : cta}
                    </Btn>
                  </div>
                </div>
              );
            })}
          </div>
          {data.totalPages > 1 && <Card style={{ marginTop: 16 }}><Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} onChange={setPage} /></Card>}
        </>
      )}
    </div>
  );
}
