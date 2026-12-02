'use client';

// ============================================================
// FICHIER  : src/app/comptable-public/mandats/[id]/page.tsx
// ROUTE    : /comptable-public/mandats/:id
// RÔLE     : Dossier vu par le Comptable Public : prise en
//            charge du mandat et exécution du virement.
// ============================================================

import { DossierPage } from '@/components/depense/pages';

export default function MandatDetailPage() {
  return <DossierPage acteur="COMPTABLE_PUBLIC" back={{ href: '/comptable-public/mandats', label: 'Retour aux mandats' }} />;
}
