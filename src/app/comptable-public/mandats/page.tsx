'use client';

// ============================================================
// FICHIER  : src/app/comptable-public/mandats/page.tsx
// ROUTE    : /comptable-public/mandats
// RÔLE     : Mandats transmis par le CF : prise en charge
//            (contrôle de régularité) et paiement.
// ============================================================

import { ListePage } from '@/components/depense/pages';
import DossiersTable, { COL } from '@/components/depense/DossiersTable';
import { Pill, C } from '@/components/depense/ui';
import { fcfa, dateCourte } from '@/lib/depense/format';

export default function MandatsPage() {
  return (
    <ListePage acteur="COMPTABLE_PUBLIC" title="Mandats à traiter" subtitle="Ordonnancements visés transmis au Trésor">
      {s => {
        const beneficiaire = (id: string) => {
          const d = s.dossiers.find(x => x.id === id)!;
          const sm = d.soumissions.find(x => x.id === d.soumissionRetenueId);
          return s.fournisseurs.find(f => f.id === sm?.fournisseurId)?.raisonSociale ?? '—';
        };
        return (
          <DossiersTable
            state={s} acteur="COMPTABLE_PUBLIC"
            dossiers={s.dossiers.filter(d => d.statut === 'ORDONNANCE_TRANSMIS_TRESOR')}
            colonnes={[
              { header: 'Mandat', render: d => <div><p style={{ fontFamily: 'monospace', fontSize: '.78rem', fontWeight: 600, color: C.navy }}>{d.ordonnancement?.numero}</p><p style={{ fontSize: '.72rem', color: C.muted }}>Reçu le {dateCourte(d.ordonnancement?.dateTransmissionTresor)}</p></div> },
              COL.objet(),
              { header: 'Bénéficiaire', render: d => <span style={{ fontSize: '.8rem' }}>{beneficiaire(d.id)}</span> },
              { header: 'Montant', align: 'right', render: d => <strong style={{ whiteSpace: 'nowrap' }}>{fcfa(d.ordonnancement?.montant)}</strong> },
              { header: 'Prise en charge', render: d => d.priseEnCharge ? <Pill color={C.green}>{d.priseEnCharge.numero}</Pill> : <Pill color={C.amber}>À faire</Pill> },
              COL.prochaine('COMPTABLE_PUBLIC'),
            ]}
            vide={{ title: 'Aucun mandat en attente', text: 'Les mandats visés par le CF et transmis au Trésor apparaissent ici.' }}
          />
        );
      }}
    </ListePage>
  );
}
