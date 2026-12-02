'use client';

// ============================================================
// FICHIER  : src/app/comptable-matiere/dossiers/[id]/page.tsx
// ROUTE    : /comptable-matiere/dossiers/:id
// RÔLE     : Dossier vu par le Comptable matières :
//            vérification du besoin, constat de livraison, PV.
// ============================================================

import { DossierPage } from '@/components/depense/pages';

export default function ComptableMatiereDossierPage() {
  return <DossierPage acteur="COMPTABLE_MATIERE" back={{ href: '/comptable-matiere/receptions', label: 'Retour aux réceptions' }} />;
}
