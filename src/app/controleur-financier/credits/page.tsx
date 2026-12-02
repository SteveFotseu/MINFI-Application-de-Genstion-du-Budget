'use client';

// ============================================================
// FICHIER  : src/app/controleur-financier/credits/page.tsx
// ROUTE    : /controleur-financier/credits
// RÔLE     : Consultation (lecture seule) des lignes de crédit
//            du périmètre du CF : AE / CP, consommé, disponible.
// API      : GET /referentiel/exercices · GET /credits/exercice/{id}
// ============================================================

import React, { useCallback, useEffect, useState } from 'react';
import AppShell from '@/components/gbe/AppShell';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { CREDIT_ENDPOINTS } from '@/constants/auth';
import { ref, exerciceParDefaut } from '@/lib/gbe/referentiel';
import { getStatutConfig } from '@/lib/creditHelpers';
import { C, Card, CardHeader, KpiGrid, th, td, EmptyState, Loading, ProgressBar, Select } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, SearchBox } from '@/components/gbe/widgets';
import { fcfa } from '@/lib/depense/format';
import { useLibelleChapitre } from '@/lib/gbe/chapitres';
import type { CreditBudgetaire, Exercice } from '@/types/gbe';

export default function CfCreditsPage() {
  const session = useSession('CONTROLEUR_FINANCIER');
  const [exercices, setExercices] = useState<Exercice[]>([]);
  const [exerciceId, setExerciceId] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!session) return;
    ref.exercices().then(ex => { setExercices(ex); setExerciceId(exerciceParDefaut(ex)?.id ?? ''); }).catch(() => {});
  }, [session]);

  const loader = useCallback(() => api.get<CreditBudgetaire[]>(CREDIT_ENDPOINTS.BY_EXERCICE(exerciceId)), [exerciceId]);
  const { data, loading, error, reload } = useApi(session && exerciceId ? loader : null, [session, exerciceId, loader]);

  const libChap = useLibelleChapitre(data);
  const q = search.trim().toLowerCase();
  const rows = (data ?? []).filter(c => !q || [c.codeImputation, c.programmeLibelle, c.actionLibelle, c.chapitreLibelle, c.natureEconomiqueLibelle]
    .some(v => (v ?? '').toLowerCase().includes(q)));
  const totAE = rows.reduce((s, c) => s + (c.montantAE ?? 0), 0);
  const totDispo = rows.reduce((s, c) => s + (c.montantAEDisponible ?? 0), 0);
  const totCP = rows.reduce((s, c) => s + (c.montantCP ?? 0), 0);

  return (
    <AppShell espace="CONTROLEUR_FINANCIER" session={session} active="credits" count={rows.length}
      title="Crédits budgétaires" subtitle="Disponibilité des AE et CP de votre périmètre (lecture seule)">
      <Card style={{ marginBottom: 24 }} padding={18}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 260 }}>
            <p style={{ fontSize: '.7rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600, marginBottom: 6 }}>Exercice budgétaire</p>
            <Select value={exerciceId} onChange={e => setExerciceId(e.target.value)} style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: C.navy }}>
              {exercices.map(ex => <option key={ex.id} value={ex.id}>{ex.codeExercice} - {ex.annee}{!ex.actif ? ' (clôturé)' : ''}</option>)}
            </Select>
          </div>
          <div style={{ marginLeft: 'auto' }}><SearchBox value={search} onChange={setSearch} placeholder="Imputation, programme, nature…" /></div>
        </div>
      </Card>

      <KpiGrid kpis={[
        { label: 'Lignes de crédit',  value: rows.length,   color: C.navy,  icon: <Icon.List size={20} /> },
        { label: 'AE inscrites',      value: fcfa(totAE),   color: C.green, icon: <Icon.Wallet size={20} /> },
        { label: 'AE disponibles',    value: fcfa(totDispo), color: '#0E7490', icon: <Icon.Check size={20} />, description: totAE ? `${Math.round(totDispo / totAE * 100)} % des AE` : undefined },
        { label: 'CP inscrits',       value: fcfa(totCP),   color: C.blue,  icon: <Icon.Bank size={20} /> },
      ]} />

      <Card>
        <CardHeader title="Lignes de crédit" accent={C.green} subtitle={`${rows.length} ligne(s)`} />
        {loading && !data ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState title="Aucune ligne de crédit" text="Aucun crédit inscrit sur cet exercice dans votre périmètre." />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Imputation', 'Programme / Action', 'Nature', 'AE', 'Disponibilité AE', 'CP disponibles', 'Statut'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map(c => {
                  const st = getStatutConfig(c.statut);
                  return (
                    <tr key={c.id} style={{ borderTop: '1px solid #F0F2F5' }}>
                      <td style={td}><p style={{ fontFamily: 'monospace', fontSize: '.8rem', fontWeight: 600, color: C.navy }}>{c.codeImputation}</p><p style={{ fontSize: '.7rem', color: C.muted }}>{libChap(c)}</p></td>
                      <td style={{ ...td, maxWidth: 240 }}><p style={{ fontSize: '.8rem', fontWeight: 600 }}>{c.programmeLibelle}</p><p style={{ fontSize: '.72rem', color: C.muted }}>{c.actionLibelle}</p></td>
                      <td style={{ ...td, fontSize: '.78rem' }}>{[c.natureEconomiqueCode, c.natureEconomiqueLibelle].filter(Boolean).join(' - ') || '—'}</td>
                      <td style={{ ...td, fontFamily: 'monospace', fontSize: '.8rem', whiteSpace: 'nowrap' }}>{fcfa(c.montantAE)}</td>
                      <td style={{ ...td, minWidth: 170 }}>
                        <p style={{ fontFamily: 'monospace', fontSize: '.8rem', fontWeight: 600, color: C.green }}>{fcfa(c.montantAEDisponible)}</p>
                        <ProgressBar value={c.montantAEDisponible} max={c.montantAE} height={6} />
                      </td>
                      <td style={{ ...td, fontFamily: 'monospace', fontSize: '.8rem', whiteSpace: 'nowrap', color: C.blue }}>{fcfa(c.montantCPDisponible)}</td>
                      <td style={td}><span style={{ display: 'inline-flex', padding: '3px 10px', borderRadius: 999, fontSize: '.7rem', fontWeight: 600, background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>{st.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AppShell>
  );
}
