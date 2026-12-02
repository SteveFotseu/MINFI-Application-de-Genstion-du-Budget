'use client';

// ============================================================
// FICHIER  : src/app/controleur-financier/ordonnancements/page.tsx
// ROUTE    : /controleur-financier/ordonnancements
// RÔLE     : Contrôle des projets d'ordonnancement (visa) et
//            transmission des dossiers au Trésor.
// ============================================================

import { ListePage } from '@/components/depense/pages';
import DossiersTable, { COL } from '@/components/depense/DossiersTable';
import { Pill, C } from '@/components/depense/ui';
import { fcfa } from '@/lib/depense/format';

export default function CFOrdonnancementsPage() {
  return (
    <ListePage acteur="CONTROLEUR_FINANCIER" title="Ordonnancements" subtitle="Visa des mandats et transmission au Comptable Public">
      {s => (
        <DossiersTable
          state={s} acteur="CONTROLEUR_FINANCIER"
          dossiers={s.dossiers.filter(d => d.ordonnancement?.dateTransmissionCF)}
          colonnes={[
            {
              header: 'Mandat',
              render: d => <div><p style={{ fontFamily: 'monospace', fontSize: '.78rem', fontWeight: 600, color: C.navy }}>{d.ordonnancement!.numero}</p><p style={{ fontSize: '.72rem', color: C.muted }}>{d.ordonnancement!.statut.toLowerCase().replace(/_/g, ' ')}</p></div>,
            },
            COL.objet(),
            { header: 'Liquidation', render: d => <div style={{ fontSize: '.78rem' }}><p>TTC {fcfa(d.liquidation?.montantLiquide)}</p><p style={{ color: C.muted }}>AIR {fcfa(d.liquidation?.retenues)}</p></div> },
            { header: 'Net', align: 'right', render: d => <strong>{fcfa(d.ordonnancement!.montant)}</strong> },
            { header: 'Visa', render: d => d.visaOrdonnancement ? <Pill color={d.visaOrdonnancement.decision === 'ACCORDE' ? C.green : C.red}>{d.visaOrdonnancement.decision.toLowerCase()}</Pill> : <Pill color={C.amber}>À viser</Pill> },
            COL.prochaine('CONTROLEUR_FINANCIER'),
          ]}
          vide={{ title: 'Aucun ordonnancement transmis' }}
        />
      )}
    </ListePage>
  );
}
