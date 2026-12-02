'use client';

// ============================================================
// FICHIER  : src/app/fournisseur/commandes/page.tsx
// ROUTE    : /fournisseur/commandes
// RÔLE     : Marchés / commandes obtenus : réception de la
//            notification, livraison, demande de paiement,
//            constat du règlement.
// ============================================================

import { ListePage, estTitulaire } from '@/components/depense/pages';
import DossiersTable, { COL } from '@/components/depense/DossiersTable';

export default function MesCommandesPage() {
  return (
    <ListePage acteur="FOURNISSEUR" title="Livraisons & paiements" subtitle="Exécution de vos bons de commande : livraison, demande de paiement, règlement">
      {s => (
        <DossiersTable
          state={s} acteur="FOURNISSEUR"
          dossiers={s.dossiers.filter(d => d.acte && estTitulaire(s, d))}
          colonnes={[COL.acte(), COL.objet(), COL.montant(), COL.statut(), COL.prochaine('FOURNISSEUR')]}
          lien={d => `/fournisseur/dossiers/${d.id}`}
          vide={{ title: 'Aucune commande', text: 'Vos commandes apparaîtront ici lorsque l\'une de vos offres sera retenue.' }}
        />
      )}
    </ListePage>
  );
}
