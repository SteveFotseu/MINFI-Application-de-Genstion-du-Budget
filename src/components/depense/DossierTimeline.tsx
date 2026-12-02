'use client';

// ============================================================
// FICHIER  : src/components/depense/DossierTimeline.tsx
// RÔLE     : Frise horizontale des 12 états nominaux du cycle
//            de vie d'une dépense (diagramme d'états UML) +
//            historique vertical des événements.
// ============================================================

import React from 'react';
import type { DossierDepense } from '@/types/depense';
import { ETAPES, STATUT_DOSSIER, ACTEURS } from './config';
import { C } from './ui';
import { Icon } from './icons';
import { dateHeure } from '@/lib/depense/format';

export function DossierFrise({ dossier }: { dossier: DossierDepense }) {
  const annule = dossier.statut === 'SANS_SUITE_ANNULE';
  // Pour un dossier annulé : position = dernier état nominal atteint
  const dernierNominal = [...dossier.historique].reverse().find(h => ETAPES.includes(h.statut) && h.statut !== 'SANS_SUITE_ANNULE')?.statut;
  const idx = annule ? ETAPES.indexOf(dernierNominal ?? 'BROUILLON') : ETAPES.indexOf(dossier.statut);

  return (
    <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', minWidth: 900 }}>
        {ETAPES.map((e, i) => {
          const cfg = STATUT_DOSSIER[e];
          const done = i < idx || (i === idx && e === 'PAYE_SOLDE');
          const current = i === idx && !annule && e !== 'PAYE_SOLDE';
          const color = annule && i > idx ? '#E5E7EB' : done ? C.green : current ? cfg.dot : '#D1D8E0';
          return (
            <div key={e} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', minWidth: 72 }}>
              {i > 0 && (
                <div style={{ position: 'absolute', top: 13, right: '50%', width: '100%', height: 3, background: i <= idx && !(annule && i > idx) ? C.green : '#E5E7EB', zIndex: 0 }} />
              )}
              <div style={{
                width: 28, height: 28, borderRadius: '50%', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: done ? C.green : current ? '#fff' : '#fff',
                border: `3px solid ${color}`,
                boxShadow: current ? `0 0 0 4px ${cfg.dot}30` : 'none',
                color: done ? '#fff' : color, fontSize: '.7rem', fontWeight: 700,
              }}>
                {done ? <Icon.Check size={13} /> : i + 1}
              </div>
              <p style={{
                marginTop: 6, fontSize: '.64rem', textAlign: 'center', lineHeight: 1.25, padding: '0 2px',
                fontWeight: current ? 700 : 500, color: current ? cfg.color === '#FFFFFF' ? C.green : cfg.color : done ? C.sub : C.muted,
              }}>{cfg.court}</p>
            </div>
          );
        })}
      </div>
      {annule && (
        <div style={{ marginTop: 12, padding: '8px 14px', borderRadius: 8, background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', fontSize: '.78rem', display: 'flex', gap: 8, alignItems: 'center' }}>
          <Icon.X size={14} /> <strong>Dossier clôturé sans suite</strong> — {dossier.motifSansSuite}
        </div>
      )}
    </div>
  );
}

export function DossierHistorique({ dossier }: { dossier: DossierDepense }) {
  const events = [...dossier.historique].reverse();
  return (
    <div style={{ position: 'relative', paddingLeft: 8 }}>
      {events.map((h, i) => {
        const a = ACTEURS[h.acteur];
        return (
          <div key={i} style={{ display: 'flex', gap: 14, position: 'relative', paddingBottom: i === events.length - 1 ? 0 : 18 }}>
            {i < events.length - 1 && <div style={{ position: 'absolute', left: 13, top: 28, bottom: 0, width: 2, background: C.border }} />}
            <div style={{ width: 28, height: 28, borderRadius: '50%', background: `${a.color}15`, color: a.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, zIndex: 1, border: `2px solid #fff` }}>
              <span style={{ display: 'flex', transform: 'scale(.65)' }}>{a.icon}</span>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: '.84rem', fontWeight: 600, color: C.navy }}>{h.action}</p>
              {h.detail && <p style={{ fontSize: '.76rem', color: C.sub, marginTop: 2 }}>{h.detail}</p>}
              <p style={{ fontSize: '.7rem', color: C.muted, marginTop: 3 }}>
                <span style={{ color: a.color, fontWeight: 600 }}>{a.label}</span> · {dateHeure(h.date)} · <span style={{ color: STATUT_DOSSIER[h.statut].color === '#FFFFFF' ? C.green : STATUT_DOSSIER[h.statut].color }}>{STATUT_DOSSIER[h.statut].label}</span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
