'use client';

// ============================================================
// FICHIER  : src/components/depense/DossiersTable.tsx
// RÔLE     : Tableau générique de dossiers de dépense avec
//            filtres par statut, recherche et colonne
//            « Prochaine étape » (qui doit agir).
// ============================================================

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ActeurDepense, DossierDepense, StatutDossier } from '@/types/depense';
import type { DepenseState } from '@/lib/depense/workflow';
import { actionAttendue } from '@/lib/depense/workflow';
import { fcfa, dateCourte } from '@/lib/depense/format';
import { STATUT_DOSSIER, ACTEURS, routeDossier, ETAPES } from './config';
import { Card, StatutBadge, EmptyState, th, td, C, Pill, IconBtn } from './ui';
import { Icon } from './icons';

export interface Colonne {
  header: string;
  render: (d: DossierDepense, s: DepenseState) => React.ReactNode;
  align?: 'left' | 'right';
}

export const COL = {
  objet: (): Colonne => ({
    header: 'Référence · Objet',
    render: d => (
      <div style={{ maxWidth: 300 }}>
        <p style={{ fontSize: '.72rem', fontFamily: 'monospace', color: C.muted }}>{d.reference}</p>
        <p style={{ fontWeight: 600, color: C.navy, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={d.objet}>{d.objet}</p>
        <p style={{ fontSize: '.72rem', color: C.muted, marginTop: 1 }}>{d.structureEmettrice}</p>
      </div>
    ),
  }),
  imputation: (): Colonne => ({
    header: 'Imputation',
    render: (d, s) => {
      const l = s.lignes.find(x => x.id === d.ligneBudgetaireId);
      return (
        <div>
          <code style={{ fontSize: '.7rem', background: '#F0F2F5', color: C.sub, padding: '2px 7px', borderRadius: 4, whiteSpace: 'nowrap' }}>{l?.code}</code>
          <p style={{ fontSize: '.72rem', color: C.muted, marginTop: 3 }}>{l?.libelle}</p>
        </div>
      );
    },
  }),
  montant: (): Colonne => ({
    header: 'Montant', align: 'right',
    render: d => (
      <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
        <p style={{ fontWeight: 700, color: C.navy }}>{fcfa(d.acte?.montantTTC ?? d.montantEstime)}</p>
        <p style={{ fontSize: '.68rem', color: C.muted }}>{d.acte ? 'TTC — acte' : 'HT — estimé'}</p>
      </div>
    ),
  }),
  acte: (): Colonne => ({
    header: 'Acte juridique',
    render: d => d.acte ? (
      <div>
        <p style={{ fontFamily: 'monospace', fontSize: '.76rem', color: C.navy, fontWeight: 600 }}>{d.acte.numero}</p>
        <p style={{ fontSize: '.72rem', color: C.muted }}>{d.acte.type.replace('_', ' ').toLowerCase()}</p>
      </div>
    ) : <span style={{ color: C.muted }}>—</span>,
  }),
  offres: (): Colonne => ({
    header: 'Offres',
    render: d => <Pill color={d.soumissions.length ? C.blue : C.muted}>{d.soumissions.length} offre{d.soumissions.length > 1 ? 's' : ''}</Pill>,
  }),
  statut: (): Colonne => ({ header: 'Statut', render: d => <StatutBadge statut={d.statut} small /> }),
  prochaine: (acteur?: ActeurDepense): Colonne => ({
    header: 'Prochaine étape',
    render: d => {
      const a = actionAttendue(d);
      if (!a) return <span style={{ fontSize: '.76rem', color: C.muted }}>Dossier clôturé</span>;
      const moi = a.acteur === acteur;
      return (
        <div style={{ maxWidth: 230 }}>
          <p style={{ fontSize: '.78rem', fontWeight: moi ? 700 : 500, color: moi ? C.red : C.sub }}>{moi && '● '}{a.libelle}</p>
          <p style={{ fontSize: '.68rem', color: ACTEURS[a.acteur].color, fontWeight: 600, marginTop: 2 }}>{ACTEURS[a.acteur].label}</p>
        </div>
      );
    },
  }),
  maj: (): Colonne => ({ header: 'Mise à jour', render: d => <span style={{ fontSize: '.76rem', color: C.muted, whiteSpace: 'nowrap' }}>{dateCourte(d.updatedAt)}</span> }),
};

interface Props {
  state:     DepenseState;
  dossiers:  DossierDepense[];
  acteur:    ActeurDepense;
  colonnes?: Colonne[];
  vide?:     { title: string; text?: string; action?: React.ReactNode };
  filtres?:  boolean;
  lien?:     (d: DossierDepense) => string;
}

export default function DossiersTable({ state, dossiers, acteur, colonnes, vide, filtres = true, lien }: Props) {
  const [filtre, setFiltre] = useState<StatutDossier | 'TOUS' | 'A_TRAITER'>('TOUS');
  const [q, setQ] = useState('');

  const cols = colonnes ?? [COL.objet(), COL.imputation(), COL.montant(), COL.statut(), COL.prochaine(acteur), COL.maj()];

  const counts = useMemo(() => dossiers.reduce<Record<string, number>>((acc, d) => {
    acc[d.statut] = (acc[d.statut] ?? 0) + 1; return acc;
  }, {}), [dossiers]);
  const nbATraiter = dossiers.filter(d => actionAttendue(d)?.acteur === acteur).length;

  const shown = dossiers.filter(d => {
    if (filtre === 'A_TRAITER' && actionAttendue(d)?.acteur !== acteur) return false;
    if (filtre !== 'TOUS' && filtre !== 'A_TRAITER' && d.statut !== filtre) return false;
    if (q.trim()) {
      const t = q.toLowerCase();
      return d.objet.toLowerCase().includes(t) || d.reference.toLowerCase().includes(t) || (d.acte?.numero.toLowerCase().includes(t) ?? false);
    }
    return true;
  });

  const statutsPresents = [...ETAPES, 'SANS_SUITE_ANNULE' as const].filter(s => counts[s]);

  const chip = (key: typeof filtre, label: string, count: number, dot?: string, bg?: string, border?: string, color?: string) => {
    const active = filtre === key;
    return (
      <button key={key} onClick={() => setFiltre(key)} style={{
        display: 'flex', alignItems: 'center', gap: 6, padding: '6px 13px', borderRadius: 999, cursor: 'pointer',
        border: `1.5px solid ${active ? (border ?? C.navy) : C.border}`, background: active ? (bg ?? 'rgba(13,43,85,.06)') : '#fff',
        fontFamily: 'var(--font-body)', fontSize: '.76rem', fontWeight: active ? 600 : 400, color: active ? (color ?? C.navy) : C.sub,
      }}>
        {dot && <span style={{ width: 7, height: 7, borderRadius: '50%', background: dot }} />}
        {label} <span style={{ fontSize: '.7rem', opacity: .75 }}>({count})</span>
      </button>
    );
  };

  return (
    <>
      {filtres && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '.78rem', color: C.muted, marginRight: 4 }}><Icon.Filter size={14} /> Filtrer :</span>
          {chip('TOUS', 'Tous', dossiers.length)}
          {nbATraiter > 0 && chip('A_TRAITER', 'À traiter', nbATraiter, C.red, '#FEF2F2', '#FECACA', '#991B1B')}
          {statutsPresents.map(s => {
            const c = STATUT_DOSSIER[s];
            return chip(s, c.court, counts[s], c.dot, c.bg === '#007A3D' ? '#F0FDF4' : c.bg, c.border, c.color === '#FFFFFF' ? C.green : c.color);
          })}
          <input
            value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher (objet, référence, n° d'acte)…"
            style={{ marginLeft: 'auto', minWidth: 240, padding: '8px 12px', border: `1.5px solid ${C.border}`, borderRadius: 8, fontFamily: 'var(--font-body)', fontSize: '.8rem', outline: 'none' }}
          />
        </div>
      )}

      <Card>
        {shown.length === 0 ? (
          <EmptyState title={vide?.title ?? 'Aucun dossier'} text={vide?.text} action={vide?.action} />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {cols.map(c => <th key={c.header} style={{ ...th, textAlign: c.align ?? 'left' }}>{c.header}</th>)}
                  <th style={{ ...th, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((d, i) => {
                  const href = lien ? lien(d) : routeDossier(acteur, d.id);
                  return (
                    <tr key={d.id}
                      style={{ borderBottom: i < shown.length - 1 ? '1px solid #F0F2F5' : 'none', transition: 'background .15s' }}
                      onMouseEnter={e => { e.currentTarget.style.background = C.light; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                    >
                      {cols.map(c => <td key={c.header} style={{ ...td, textAlign: c.align ?? 'left' }}>{c.render(d, state)}</td>)}
                      <td style={{ ...td, textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex' }}>
                          <IconBtn title="Ouvrir le dossier" href={href}><Icon.Eye size={14} /></IconBtn>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {shown.length > 0 && (
        <p style={{ fontSize: '.74rem', color: C.muted, marginTop: 10 }}>
          {shown.length} dossier{shown.length > 1 ? 's' : ''} affiché{shown.length > 1 ? 's' : ''} · <span style={{ color: C.red }}>●</span> = action attendue de votre part · <Link href="/depenses" style={{ color: C.navy }}>voir le circuit complet</Link>
        </p>
      )}
    </>
  );
}
