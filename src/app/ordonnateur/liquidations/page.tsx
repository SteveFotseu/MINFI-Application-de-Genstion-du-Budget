'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/liquidations/page.tsx
// ROUTE    : /ordonnateur/liquidations
// RÔLE     : Liquidation des dépenses (service fait) et
//            génération / signature / transmission des
//            ordonnancements.
// ============================================================

import { ListePage } from '@/components/depense/pages';
import DossiersTable, { COL } from '@/components/depense/DossiersTable';
import { Pill, C } from '@/components/depense/ui';
import { fcfa } from '@/lib/depense/format';

export default function LiquidationsPage() {
  return (
    <ListePage acteur="ORDONNATEUR" title="Liquidation & ordonnancement" subtitle="Demandes de paiement reçues, liquidations et mandats">
      {s => (
        <DossiersTable
          state={s} acteur="ORDONNATEUR"
          dossiers={s.dossiers.filter(d => ['RECEPTIONNE_MATIERE', 'FACTURE_LIQUIDEE', 'ORDONNANCE_TRANSMIS_TRESOR', 'PAYE_SOLDE'].includes(d.statut))}
          colonnes={[
            COL.objet(),
            {
              header: 'Demande de paiement',
              render: d => d.demandePaiement
                ? <div><p style={{ fontFamily: 'monospace', fontSize: '.76rem' }}>{d.demandePaiement.numero}</p><Pill color={d.demandePaiement.statut === 'REJETEE' ? C.red : d.demandePaiement.statut === 'LIQUIDEE' ? C.green : C.blue}>{d.demandePaiement.statut.toLowerCase()}</Pill></div>
                : <span style={{ color: C.muted, fontSize: '.78rem' }}>Non reçue</span>,
            },
            {
              header: 'Mandat',
              render: d => d.ordonnancement
                ? <div><p style={{ fontFamily: 'monospace', fontSize: '.76rem' }}>{d.ordonnancement.numero}</p><p style={{ fontSize: '.72rem', color: C.muted }}>{fcfa(d.ordonnancement.montant)} · {d.ordonnancement.statut.toLowerCase().replace(/_/g, ' ')}</p></div>
                : <span style={{ color: C.muted }}>—</span>,
            },
            COL.statut(), COL.prochaine('ORDONNATEUR'),
          ]}
          vide={{ title: 'Aucune dépense à liquider', text: 'Les dossiers apparaissent ici après le PV de réception du comptable matières.' }}
        />
      )}
    </ListePage>
  );
}
