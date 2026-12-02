'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/execution/[id]/page.tsx
// ROUTE    : /ordonnateur/execution/{id}
// RÔLE     : Dossier d'exécution côté Ordonnateur (démo).
// ============================================================

import { DossierPage } from '@/components/depense/pages';

export default function OrdonnateurExecutionDossierPage() {
  return <DossierPage acteur="ORDONNATEUR" back={{ href: '/ordonnateur/liquidations', label: 'Retour à la liquidation' }} />;
}
