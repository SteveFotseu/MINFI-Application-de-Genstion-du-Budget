'use client';

// ============================================================
// FICHIER  : src/app/comptable-public/paiements/page.tsx
// ROUTE    : /comptable-public/paiements
// RÔLE     : Historique des virements exécutés.
// ============================================================

import { ListePage } from '@/components/depense/pages';
import DossiersTable, { COL } from '@/components/depense/DossiersTable';
import { Pill, C } from '@/components/depense/ui';
import { fcfa, dateCourte } from '@/lib/depense/format';

export default function PaiementsPage() {
  return (
    <ListePage acteur="COMPTABLE_PUBLIC" title="Paiements effectués" subtitle="Virements bancaires exécutés par le Trésor">
      {s => (
        <DossiersTable
          state={s} acteur="COMPTABLE_PUBLIC" filtres={false}
          dossiers={s.dossiers.filter(d => d.statut === 'PAYE_SOLDE')}
          colonnes={[
            { header: 'Référence virement', render: d => <span style={{ fontFamily: 'monospace', fontSize: '.78rem', fontWeight: 600, color: C.navy }}>{d.paiement?.reference}</span> },
            COL.objet(),
            { header: 'Banque · IBAN', render: d => <div style={{ fontSize: '.76rem' }}><p>{d.paiement?.banque}</p><p style={{ fontFamily: 'monospace', color: C.muted }}>{d.paiement?.iban}</p></div> },
            { header: 'Montant', align: 'right', render: d => <strong style={{ whiteSpace: 'nowrap' }}>{fcfa(d.paiement?.montant)}</strong> },
            { header: 'Date', render: d => <span style={{ fontSize: '.78rem' }}>{dateCourte(d.paiement?.datePaiement)}</span> },
            { header: 'Constat fournisseur', render: d => d.paiement?.dateConstatFournisseur ? <Pill color={C.green}>Constaté</Pill> : <Pill color={C.muted}>En attente</Pill> },
          ]}
          lien={d => `/comptable-public/mandats/${d.id}`}
          vide={{ title: 'Aucun paiement effectué' }}
        />
      )}
    </ListePage>
  );
}
