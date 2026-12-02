'use client';

// ============================================================
// FICHIER  : src/components/gbe/VisasHistorique.tsx
// RÔLE     : Historique des décisions du Contrôleur financier
//            sur un acte (GET /actes/{id}/visas) : rejets,
//            réserves, visa favorable — du plus ancien au plus
//            récent.
// ============================================================

import React from 'react';
import { C, Card, CardHeader, Loading } from '@/components/depense/ui';
import { DECISION_VISA } from '@/lib/gbe/statuts';
import { dateHeure } from '@/lib/depense/format';
import { StatusPill } from './widgets';
import type { Visa } from '@/types/gbe';

export default function VisasHistorique({ visas, loading }: { visas: Visa[] | null; loading?: boolean }) {
  return (
    <Card>
      <CardHeader title="Décisions du Contrôleur financier" accent={C.amber} subtitle="Quitus, réservation des crédits et visa — historique complet" />
      {loading && !visas ? <Loading /> : !visas || visas.length === 0 ? (
        <p style={{ padding: '24px', fontSize: '.84rem', color: C.muted }}>Aucune décision pour le moment.</p>
      ) : (
        <div style={{ padding: '18px 24px' }}>
          {visas.map((v, i) => {
            const d = DECISION_VISA[v.decision];
            return (
              <div key={v.id} style={{ display: 'flex', gap: 14, paddingBottom: i < visas.length - 1 ? 18 : 0 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: d.dot, border: `3px solid ${d.bg}`, boxShadow: `0 0 0 1px ${d.border}`, marginTop: 4 }} />
                  {i < visas.length - 1 && <span style={{ flex: 1, width: 2, background: C.border, marginTop: 4 }} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <StatusPill s={d} small />
                    <code style={{ fontSize: '.74rem', color: C.sub }}>{v.numero}</code>
                    <span style={{ fontSize: '.74rem', color: C.muted }}>{dateHeure(v.dateVisa)}</span>
                  </div>
                  {v.observations && <p style={{ fontSize: '.84rem', color: C.text, marginTop: 6, lineHeight: 1.5 }}>« {v.observations} »</p>}
                  <p style={{ fontSize: '.72rem', color: C.muted, marginTop: 4 }}>
                    {v.controleur ? `Par ${v.controleur}` : ''}{v.referenceQuitus ? ` · Quitus ${v.referenceQuitus}` : ''}{v.dateReception ? ` · reçu le ${dateHeure(v.dateReception)}` : ''}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
