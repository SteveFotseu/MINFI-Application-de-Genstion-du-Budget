'use client';

// ============================================================
// FICHIER  : src/app/fournisseur/dossiers/[id]/page.tsx
// ROUTE    : /fournisseur/dossiers/:id
// RÔLE     : Dossier vu par le Fournisseur : soumissionner,
//            accuser réception, livrer, demander le paiement,
//            constater le règlement.
// ============================================================

import { DossierPage } from '@/components/depense/pages';

export default function FournisseurDossierPage() {
  return <DossierPage acteur="FOURNISSEUR" back={{ href: '/fournisseur/commandes', label: 'Retour aux livraisons & paiements' }} />;
}
